from pathlib import Path
import os,sys,collections,stat
BASE=Path(os.getenv("FIS_VAULT", Path.home()/"Documents"/"Obsidian"))
NAMES=""".APICALLS
01_MASTER_EQUATION_CORE
Apologetics
Cross-Domain Coherence Project
DUALITY_PROJECT
ENGINE_ADJACENT
Fruits
Glossary
HAWKING_DAVID_RESPONSE_CASE_2026-08-13
IsomorphismAudit
MIM
Moral_Decline_Series_Substack
Tangents
The_Watcher""".splitlines()

import vault_postgres as pg
import re,json,datetime,shutil
from concurrent.futures import ThreadPoolExecutor
from psycopg2.extras import execute_values
from contextlib import closing
DB='theophysics_corpus'
VAULT=str(BASE)
LABEL='Weekly research folders'
STATE=Path(os.environ['LOCALAPPDATA'])/'FIS-RiverData'/'weekly.json'
EXT={'.md'}
secret=re.compile(r"""(?i)(?:-----BEGIN [\w ]*PRIVATE KEY-----|(?:sk-|gh[pousr]_|github_pat_|xox[baprs]-|AIza)[A-Za-z0-9_\-]{18,}|AKIA[A-Z0-9]{16}|(?:password|passwd|api[_ -]?key|access[_ -]?token|client[_ -]?secret|authorization|secret[_ -]?key|auth[_ -]?token|refresh[_ -]?token|bearer|cookie)["']?\s*[:= ]\s*["']?(?:bearer\s+)?[^\s"'<>]{8,}|://[^/\s:@]+:[^/\s@]+@)""")
def files(folder):
    if pg.linked(folder.lstat()):raise ValueError('link')
    with os.scandir(folder) as entries:
        for e in entries:
            if e.name.startswith('.') or e.name.lower() in pg.SKIP|{'venv','site-packages'}:continue
            st=e.stat(follow_symlinks=False)
            if pg.linked(st):continue
            if stat.S_ISDIR(st.st_mode):yield from files(Path(e.path))
            elif stat.S_ISREG(st.st_mode) and Path(e.name).suffix.lower() in EXT:
                yield Path(e.path).relative_to(BASE).as_posix(),pg.stamp(st)
def read(item):
    path,meta=item
    if meta[0]>pg.LIMIT:return 'large',None
    try:
        digest,body=pg.read(BASE,path,meta)
        if secret.search(body) or re.search(r'(?i)(?:passwords?|credentials?|api[_ -]?keys?|secrets?)(?:\.|/|$)',path):return 'screened',None
        return 'ok',(VAULT,path,*meta,digest,body)
    except ValueError:return 'encoding',None
    except (OSError,pg.Changed):return 'retry',None
def now():return datetime.datetime.now().astimezone().isoformat(timespec='seconds')
def run():
    STATE.parent.mkdir(exist_ok=True)
    status=dict(start=now(),folders={},state='running',extensions=sorted(EXT))
    def save():
        tmp=STATE.with_suffix('.tmp')
        tmp.write_text(json.dumps(status),'utf8')
        tmp.replace(STATE)
    with closing(pg.connect(pg.connection_info(DB))) as db, db.cursor() as cur:
        cur.execute('select pg_try_advisory_lock(921941437)')
        if not cur.fetchone()[0]:return
        save()
        try:
            cur.execute("""CREATE TABLE IF NOT EXISTS public.research_vault_notes (
             vault text NOT NULL,path text NOT NULL,size_bytes bigint NOT NULL,
             mtime_ns bigint NOT NULL,sha256 text NOT NULL,markdown text NOT NULL,
             synced_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(vault,path))""")
            db.commit()
            for name in NAMES:
                counts=collections.Counter()
                status['folders'][name]=counts
                try:
                    items=list(files(BASE/name))
                    counts['found']=len(items)
                    cur.execute("SELECT path,size_bytes,mtime_ns,sha256 FROM public.research_vault_notes WHERE vault=%s AND split_part(path,'/',1)=%s",(VAULT,name))
                    old={p:(s,m,h) for p,s,m,h in cur}
                    db.commit()
                    counts['retained']=len(old.keys()-{x[0] for x in items})
                    batch=[]
                    def push():
                        if not batch:return
                        execute_values(cur,"""INSERT INTO public.research_vault_notes AS a
                         (vault,path,size_bytes,mtime_ns,sha256,markdown) VALUES %s
                         ON CONFLICT(vault,path) DO UPDATE SET size_bytes=excluded.size_bytes,mtime_ns=excluded.mtime_ns,
                         sha256=excluded.sha256,markdown=excluded.markdown,synced_at=now()
                         WHERE a.mtime_ns<=excluded.mtime_ns RETURNING path""",batch)
                        saved=[r[0] for r in cur]
                        db.commit()
                        counts['new']+=sum(x not in old for x in saved)
                        counts['updated']+=sum(x in old for x in saved)
                        counts['older']+=len(batch)-len(saved)
                        batch.clear()
                    with ThreadPoolExecutor(12) as pool:
                        for i in range(0,len(items),96):
                            for kind,row in pool.map(read,items[i:i+96]):
                                if kind!='ok':counts[kind]+=1;continue
                                if old.get(row[1])==row[2:5]:counts['same']+=1;continue
                                batch.append(row)
                                if sum(r[2] for r in batch)>4000000:push()
                            push()
                            save()
                except Exception as exc:
                    db.rollback()
                    counts['error']=type(exc).__name__
                print(name,dict(counts),flush=True)
                save()
            status['state']='partial' if any(c.get('error') or c.get('retry') for c in status['folders'].values()) else 'complete'
        except Exception as exc:
            status['state']=type(exc).__name__
            raise
        finally:
            status['end']=now()
            save()
        return int(status['state']!='complete')
if __name__=='__main__':
    try:
        sys.exit(run())
    except Exception as exc:
        # Surface failures even when the database is offline before the lock.
        if STATE.exists():
            shutil.copyfile(STATE,STATE.with_suffix('.previous.json'))
        ts=now()
        STATE.write_text(json.dumps(dict(state='Failed - '+type(exc).__name__,folders={},extensions=sorted(EXT),start=ts,end=ts)),'utf8')
        raise
