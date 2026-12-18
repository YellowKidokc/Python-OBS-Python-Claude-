from pathlib import Path
import os,sys,collections,stat
BASE=Path(os.getenv("FIS_VAULT", Path.home()/"Documents"/"Obsidian"))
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
from paper_scope import exclusions,blocked
def files(folder,deny=None):
    if deny is None:deny=exclusions()
    if blocked(folder,deny):return
    if pg.linked(folder.lstat()):raise ValueError('link')
    with os.scandir(folder) as entries:
        for e in entries:
            if e.name.startswith('.') or e.name.lower() in pg.SKIP|{'venv','site-packages'}:continue
            st=e.stat(follow_symlinks=False)
            if pg.linked(st):continue
            if stat.S_ISDIR(st.st_mode):yield from files(Path(e.path),deny)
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
    from vault_search import sync
    return sync()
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
