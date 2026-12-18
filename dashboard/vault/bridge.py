"""FIS subprocess. The browser receives neither credentials nor writable file paths."""
import json
import os
import secrets
import sys
import time
from pathlib import Path
from contextlib import closing
import vault_postgres as pg

ROOTS = [os.getenv("FIS_VAULT", str(Path.home() / "Documents" / "Obsidian"))]
DATABASES = ["theophysics_corpus", "crawlab_data"]
pending = None


def handle(req):
    global pending
    action = req["action"]
    if action == "options":
        registry = None
        try:
            with closing(pg.connect(pg.connection_info("theophysics_corpus"))) as db:
                db.set_session(readonly=True)
                with db.cursor() as cur:
                    cur.execute("""SELECT count(*),count(*) FILTER (WHERE ext='.md'),
                       count(*) FILTER (WHERE ext='.lean'),(SELECT count(*) FROM public.locations),
                       max(first_seen) FROM public.files""")
                    total,md,lean,locations,last=cur.fetchone()
                    registry=dict(total=total,md=md,lean=lean,locations=locations,
                                  last=last.isoformat() if last else None)
        except Exception:
            pass
        return dict(roots=ROOTS, databases=DATABASES, registry=registry)
    root, database = req["root"], req["database"]
    if root not in ROOTS or database not in DATABASES:
        raise ValueError()
    if action == "approve":
        if not pending or pending[:3] != (req["id"], root, database) or time.monotonic()>pending[3]:
            raise pg.Changed()
        _, _, _, _, plan, info = pending
        pending = None
        pg.apply(plan, info)
        return dict(saved=len(plan.changes))
    info = pg.connection_info(database)
    if action == "check":
        pending = None
        plan = pg.check(root, info)
        rid = secrets.token_urlsafe(24)
        if plan.changes:
            pending = (rid, root, database, time.monotonic()+900, plan, info)
        added = sum(v[0] is None for v in plan.changes.values())
        return dict(id=rid, checked=plan.seen, skipped=plan.skipped, missing=plan.missing,
                    added=added, updated=len(plan.changes)-added, existing=plan.existing,
                    paths=list(plan.changes), host=str(info["host"])+":"+str(info["port"]))
    if action not in ("list","note"):
        raise ValueError()
    with closing(pg.connect(info)) as db:
        db.set_session(readonly=True)
        with db.cursor() as cur:
            cur.execute("SELECT to_regclass(%s)",(pg.TABLE,))
            if not cur.fetchone()[0]:
                return dict(notes=[])
            if action=="list":
                cur.execute(f"""SELECT path,synced_at FROM {pg.TABLE} WHERE vault=%s
                    AND strpos(lower(path),lower(%s))>0 ORDER BY synced_at DESC,path LIMIT 100""",
                            (root,req.get("query","")[:200]))
                return dict(notes=[dict(path=r[0],time=r[1].isoformat()) for r in cur])
            cur.execute(f"SELECT markdown,sha256 FROM {pg.TABLE} WHERE vault=%s AND path=%s",
                        (root,req["path"]))
            row=cur.fetchone()
            if not row:
                raise pg.Changed()
            return dict(text=row[0],sha=row[1])


if __name__=="__main__":
    for line in sys.stdin:
        try:
            response=handle(json.loads(line))
        except pg.Changed:
            response=dict(error="The source or approval changed or expired. Check again.")
        except FileNotFoundError:
            response=dict(error="Vault or workspace .env unavailable. Check the H: drive and PostgreSQL workspace.")
        except PermissionError:
            response=dict(error="Access denied. Check folder permissions.")
        except Exception as exc:
            response=dict(error=f"{type(exc).__name__}. Check the database, vault and Python environment.")
        print(json.dumps(response),flush=True)
