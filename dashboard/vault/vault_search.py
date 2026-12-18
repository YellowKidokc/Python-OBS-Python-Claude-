"""Whole Obsidian scan. Keep the old registry untouched and isolate live paths."""
import os,re,stat,hashlib,datetime,collections,sys,json
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from psycopg2.extras import execute_values
from paper_scope import blocked,exclusions
import weekly as w
import vault_postgres as pg
SKIP=pg.SKIP|{'.git','.obsidian','.trash','.venv','venv','site-packages','.cache','.pytest_cache','.lake'}
TEXT={'.md','.markdown','.txt','.lean','.tex','.html','.htm','.csv','.tsv','.org','.rst','.canvas','.srt','.vtt'}
SECRET=re.compile(r'(?i)(?:^|/)(?:\.env|credentials?|passwords?|api[_ -]?keys?|secrets?|private[_ -]?keys?|\.ssh|\.aws)(?:[./_-]|$)')
def sync():
    base=w.BASE
    if not base.is_dir() or pg.linked(base.lstat()):raise FileNotFoundError()
    resolved=base.resolve()
    deny=exclusions()
    start=w.now()
    report=dict(start=start,folders={},state='running',extensions=sorted(TEXT),scope='All Obsidian')
    w.STATE.parent.mkdir(exist_ok=True)
    def save():
        tmp=w.STATE.with_suffix('.tmp')
        tmp.write_text(json.dumps(report),'utf8');tmp.replace(w.STATE)
    with closing(pg.connect(pg.connection_info(w.DB))) as db, db.cursor() as q:
        q.execute('select pg_try_advisory_lock(921941437)')
        if not q.fetchone()[0]:return 1
        q.execute("""CREATE SCHEMA IF NOT EXISTS fis_obsidian;
        CREATE TABLE IF NOT EXISTS fis_obsidian.paths(
        vault text,path text,bytes bigint,mtime bigint,state text,seen timestamptz,
        PRIMARY KEY(vault,path));
        CREATE TABLE IF NOT EXISTS public.research_vault_notes (
        vault text NOT NULL,path text NOT NULL,size_bytes bigint NOT NULL,
        mtime_ns bigint NOT NULL,sha256 text NOT NULL,markdown text NOT NULL,
        synced_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(vault,path))""")
        q.execute("select path,size_bytes,mtime_ns from public.research_vault_notes where vault=%s",(w.VAULT,))
        old={p:(n,t) for p,n,t in q}
        db.commit();save()
        now=datetime.datetime.now(datetime.timezone.utc)
        def listing(folder):
            dirs=[];files=[];errors=0
            try:
                with os.scandir(folder) as it:
                    for e in it:
                        if e.name.casefold() in SKIP:continue
                        rel=Path(e.path).relative_to(base).as_posix()
                        if SECRET.search(rel):continue
                        try:
                            st=e.stat(follow_symlinks=False)
                            if pg.linked(st):continue
                            if stat.S_ISDIR(st.st_mode):
                                if not blocked(e.name,deny):dirs.append(Path(e.path))
                            elif stat.S_ISREG(st.st_mode):files.append((rel,pg.stamp(st)))
                        except OSError:errors+=1
            except OSError:errors+=1
            return dirs,files,errors
        def load(item):
            rel,meta=item
            if Path(rel).suffix.lower() not in TEXT:return 'path',None
            if old.get(rel)==meta:return 'same',None
            if meta[0]>pg.LIMIT:return 'large',None
            try:
                path=base/rel
                if pg.linked(path.lstat()) or not path.resolve().is_relative_to(resolved):return 'retry',None
                with path.open('rb') as f:raw=f.read(pg.LIMIT+1)
                if len(raw)!=meta[0] or pg.stamp(path.stat())!=meta:return 'retry',None
                text=raw.decode('utf-8-sig')
                if '\x00' in text:return 'encoding',None
                if w.secret.search(text):return 'screened',None
                return ('updated' if rel in old else 'new'),(w.VAULT,rel,*meta,hashlib.sha256(raw).hexdigest(),text)
            except UnicodeError:return 'encoding',None
            except OSError:return 'retry',None
        def push(items,count,pool):
            paths=[];notes=[];size=0
            for (rel,meta),(state,row) in zip(items,pool.map(load,items)):
                count['found']+=1;count[state]+=1
                if row:notes.append(row);size+=meta[0]
                paths.append((w.VAULT,rel,*meta,'text' if state in ('same','updated','new') else state,now))
                if size>4000000:write(notes);notes=[];size=0
            if notes:write(notes)
            execute_values(q,"""INSERT INTO fis_obsidian.paths VALUES %s ON CONFLICT(vault,path)
            DO UPDATE SET bytes=excluded.bytes,mtime=excluded.mtime,state=excluded.state,seen=excluded.seen""",paths)
            db.commit()
        def write(notes):
            execute_values(q,"""INSERT INTO public.research_vault_notes AS n
            (vault,path,size_bytes,mtime_ns,sha256,markdown) VALUES %s ON CONFLICT(vault,path)
            DO UPDATE SET size_bytes=excluded.size_bytes,mtime_ns=excluded.mtime_ns,sha256=excluded.sha256,
            markdown=excluded.markdown,synced_at=now() WHERE n.mtime_ns<=excluded.mtime_ns""",notes)
        try:
            roots,loose,errors=listing(base)
            if errors or not roots:raise OSError('Incomplete root')
            roots.sort(key=lambda p:({'Axiom':0,'Definitions':1,'MIM':2}.get(p.name,3),p.name))
            with ThreadPoolExecutor(12) as pool:
                for folder in [base]+roots:
                    count=collections.Counter()
                    name=folder.name if folder!=base else '(root)'
                    report['folders'][name]=count
                    dirs=[folder] if folder!=base else []
                    files=[] if dirs else loose
                    while dirs or files:
                        if dirs and len(files)<256:
                            batch=dirs[:40];dirs=dirs[40:]
                            for sub,items,err in pool.map(listing,batch):
                                dirs.extend(sub);files.extend(items);count['errors']+=err
                            if folder.name=='Axiom' and folder in batch:
                                dirs.sort(key=lambda p:p.name!='GOD IS')
                        if files:
                            push(files[:256],count,pool);files=files[256:]
                        save()
                    print(name,dict(count),flush=True)
            if not any(c['errors'] for c in report['folders'].values()):
                q.execute("update fis_obsidian.paths set state='retained' where vault=%s and seen<%s and state!='retained'",(w.VAULT,now))
                report['retained']=q.rowcount;db.commit()
            try:
                from series_desk import refresh
                report['series_index']=refresh()
            except Exception as exc:report['series_index']={'error':type(exc).__name__}
            report['state']='partial' if report['series_index'].get('error') or any(c['errors'] or c['retry'] for c in report['folders'].values()) else 'complete'
        except Exception as e:
            report['state']='Failed - '+type(e).__name__
            raise
        finally:
            report['end']=w.now();save()
    return int(report['state']!='complete')
if __name__=='__main__':sys.exit(sync())


