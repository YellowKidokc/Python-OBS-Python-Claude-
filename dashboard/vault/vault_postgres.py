"""One-way sync of Markdown into a dedicated PostgreSQL table."""
import hashlib
import os
import stat
from contextlib import closing
from dataclasses import dataclass
from pathlib import Path

ENV = Path(os.getenv("FIS_DB_ENV", str(Path.home() / ".fis" / ".env")))
TABLE = "public.research_vault_notes"
SKIP = {"node_modules", "__pycache__", "$recycle.bin", "system volume information"}
LIMIT = 16 * 1024 * 1024


class Changed(Exception):
    pass


def connection_info(database):
    from dotenv import dotenv_values
    v = dotenv_values(ENV, interpolate=False)
    return dict(dbname=database, **{k:v["POSTGRES_"+k.upper()]
                                 for k in ("host","port","user","password")})


def connect(info):
    import psycopg2
    return psycopg2.connect(**info, application_name="Research Desk", connect_timeout=6,
                            options="-c statement_timeout=30000 -c lock_timeout=5000")


def linked(st):
    return stat.S_ISLNK(st.st_mode) or getattr(st,"st_file_attributes",0) & 1024


def stamp(st):
    return st.st_size, st.st_mtime_ns


def read(root, rel, expected):
    path = root / rel
    for part in (path, *path.parents):
        if linked(part.lstat()):
            raise Changed()
        if part == root:
            break
    with path.open("rb") as stream:
        raw = stream.read(LIMIT+1)
    if len(raw) != expected[0] or stamp(path.stat()) != expected:
        raise Changed()
    body = raw.decode("utf-8-sig")
    if "\0" in body:
        raise ValueError("Binary content")
    return hashlib.sha256(raw).hexdigest(), body


@dataclass
class Plan:
    root: Path
    changes: dict
    seen: int
    skipped: int
    missing: int
    existing: bool


def check(root, info, progress=lambda n:None, cancelled=lambda:False):
    root = Path(root).absolute()
    if not root.is_dir() or linked(root.lstat()):
        raise FileNotFoundError()
    with closing(connect(info)) as db:
        db.set_session(readonly=True)
        with db.cursor() as cur:
            cur.execute("SELECT to_regclass(%s)",(TABLE,))
            exists = bool(cur.fetchone()[0])
            old = {}
            if exists:
                cur.execute(f"SELECT path, size_bytes, mtime_ns, sha256 FROM {TABLE} WHERE vault=%s",
                            (str(root),))
                old = {path:(size,mtime,digest) for path,size,mtime,digest in cur}
    changes = {}
    seen = skipped = 0
    from paper_scope import exclusions,blocked
    deny=exclusions()
    if blocked(root,deny):raise PermissionError()
    stack = [root]
    while stack:
        if cancelled():
            raise InterruptedError()
        folder = stack.pop()
        with os.scandir(folder) as entries:
            for item in entries:
                if cancelled():
                    raise InterruptedError()
                if blocked(item.name,deny):continue
                if item.name.startswith(".") or item.name.casefold() in SKIP:
                    continue
                st = item.stat(follow_symlinks=False)
                if linked(st):
                    continue
                if stat.S_ISDIR(st.st_mode):
                    stack.append(Path(item.path))
                    continue
                if not stat.S_ISREG(st.st_mode) or not item.name.lower().endswith(".md"):
                    continue
                seen += 1
                if seen % 250 == 0:
                    progress(seen)
                rel = Path(item.path).relative_to(root).as_posix()
                previous = old.pop(rel,None)
                meta = stamp(st)
                if previous and previous[:2] == meta:
                    continue
                if st.st_size > LIMIT:
                    skipped += 1
                    continue
                try:
                    digest, _ = read(root, rel, meta)
                except ValueError:
                    skipped += 1
                    continue
                changes[rel] = (previous, meta, digest)
    return Plan(root,changes,seen,skipped,len(old),exists)


def apply(plan, info, progress=lambda n:None):
    if not plan.changes:
        return
    from psycopg2.extras import execute_values
    with closing(connect(info)) as db, db, db.cursor() as cur:
        if not plan.existing:
            cur.execute(f"""CREATE TABLE {TABLE} (
                vault text NOT NULL, path text NOT NULL, size_bytes bigint NOT NULL,
                mtime_ns bigint NOT NULL, sha256 text NOT NULL, markdown text NOT NULL,
                synced_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(vault,path))""")
        cur.execute(f"LOCK TABLE {TABLE} IN SHARE ROW EXCLUSIVE MODE")
        cur.execute(f"SELECT path,size_bytes,mtime_ns,sha256 FROM {TABLE} WHERE vault=%s",
                    (str(plan.root),))
        current = {p:(s,m,h) for p,s,m,h in cur}
        batch = []
        size = 0
        for n,(path,(before,meta,digest)) in enumerate(plan.changes.items(),1):
            if current.get(path) != before:
                raise Changed()
            actual, body = read(plan.root,path,meta)
            if digest != actual:
                raise Changed()
            batch.append((str(plan.root),path,*meta,digest,body))
            size += meta[0]
            if len(batch)>=100 or size>=4000000 or n==len(plan.changes):
                execute_values(cur,f"""INSERT INTO {TABLE}
                    (vault,path,size_bytes,mtime_ns,sha256,markdown) VALUES %s
                    ON CONFLICT (vault,path) DO UPDATE SET size_bytes=excluded.size_bytes,
                    mtime_ns=excluded.mtime_ns,sha256=excluded.sha256,
                    markdown=excluded.markdown,synced_at=now()""",batch)
                batch.clear()
                size = 0
                progress(n)
