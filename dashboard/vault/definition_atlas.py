"""Local Atlas. Reads synced mentions. Only explicitly confirmed Atlas-owned Markdown is writable."""
import hashlib,os,re,uuid,datetime,contextlib
from pathlib import Path
from urllib.parse import quote
import weekly as w
BASE=w.BASE
REL='ENGINE_ADJACENT/Atlas Definitions'
STORE=Path(os.environ['LOCALAPPDATA'])/'FIS-RiverData'/'atlas-history'
def search(req):
    term=req['term'].strip()
    if not 2<=len(term)<=90 or '\n' in term:raise ValueError()
    pos=max(0,min(int(req.get('offset',0)),50000))
    with contextlib.closing(w.pg.connect(w.pg.connection_info(w.DB))) as db, db.cursor() as c:
        db.set_session(readonly=True)
        c.execute("SET LOCAL statement_timeout=75000")
        c.execute("""SELECT path,substring(markdown from greatest(1,i-100) for 275),synced_at FROM (
          SELECT path,markdown,synced_at,strpos(lower(markdown),lower(%s)) AS i FROM public.research_vault_notes
          WHERE vault=%s AND split_part(path,'/',1)=ANY(%s)
        ) s WHERE i>0 ORDER BY path LIMIT 31 OFFSET %s""",(term,w.VAULT,w.NAMES,pos))
        rows=c.fetchall()
    return dict(more=len(rows)>30,items=[dict(path=p,snippet=s,when=t.isoformat(),url=uri(p)) for p,s,t in rows[:30]])
def uri(p):return 'obsidian://open?vault=Obsidian&file='+quote(p,safe='')
def check(path):
    if path.is_symlink() or path.is_junction():raise ValueError()
    if path.is_file() and path.stat().st_nlink!=1:raise ValueError()
def digest(b):return hashlib.sha256(b).hexdigest()
def handle(req):
    if req['mode']=='search':return search(req)
    ident=req['id']
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]{1,71}',ident):raise ValueError()
    parent=BASE/'ENGINE_ADJACENT'
    root=BASE/REL
    p=root/('atlas-'+ident+'.md')
    for part in (parent,root,p):check(part)
    head='<!-- definition-atlas:'+ident+' -->\n'
    raw=p.read_bytes() if p.exists() else b''
    if p.exists() and not raw.startswith(head.encode()):return dict(error='That file is managed outside the Atlas. Choose another ID.')
    version=digest(raw)
    if req['mode']=='save':
        if req.get('confirm') is not True or version!=req.get('version'):return dict(error='Record changed. Reload before saving.')
        body=req['body'].strip()
        if not body or len(body)>12000 or '\x00' in body or w.secret.search(body):return dict(error='Use 1–12,000 characters without credentials.')
        if not parent.is_dir():raise FileNotFoundError()
        root.mkdir(exist_ok=True)
        check(root)
        STORE.mkdir(parents=True,exist_ok=True)
        if raw:
            backup=STORE/(ident+'-'+version+'.md')
            if not backup.exists():
                with backup.open('xb') as b:b.write(raw)
            if backup.read_bytes()!=raw:raise ValueError()
        new=(head+body+'\n').encode('utf8')
        tmp=root/('.'+uuid.uuid4().hex+'.tmp')
        try:
            with tmp.open('xb') as f:f.write(new)
            check(p)
            if raw:
                if p.read_bytes()!=raw:return dict(error='Record changed. Reload before saving.')
                os.replace(tmp,p)
            else:tmp.rename(p)
        finally:
            if tmp.exists():tmp.unlink()
        raw=new
    return dict(body=raw.decode('utf8')[len(head):],version=digest(raw),embed='![['+REL+'/'+p.stem+']]',url=uri(REL+'/'+p.name))
