"""Saved research formats, candidate passages and approval records."""
import re,os,sys,sqlite3,contextlib,subprocess,json,time,hashlib
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote
from datetime import datetime
from definitions import ROOT,LOCAL,lookup,detail,drafts
from bs4 import BeautifulSoup
VAULT=ROOT.parent
GLOSS=VAULT/'Glossary'
GRACE=ROOT/'GRACE'
DOS=GRACE/'02 Working'/'Grace Dossier'
SCOPE={'Definitions + Glossary':[ROOT,GLOSS],'Grace dossier and sources':[GRACE],'Glossary only':[GLOSS],'Whole Obsidian folder':[VAULT]}
PROVIDERS=['Free Dictionary','Wikipedia','Crossref']
def files():
    groups={}
    for p in GLOSS.glob('*.md'):
        if p.is_symlink():continue
        name=re.sub('_Canonical$','',p.stem,flags=re.I).strip()
        if name:groups.setdefault(name.casefold(),[]).append(p)
    return groups

def md(p):return p.read_text(encoding='utf-8-sig')
def headings(text):
    return [re.sub(r'^\d+[a-z]?[.)]\s*','',h.replace('**','')).strip()
            for h in re.findall(r'^##[ \t]+(.+)$',text,re.M)][:60]

def starter(term):
    result=[];docs=[]
    def add(name,parts,source):
        if parts:result.append(dict(name=name,headings=parts,source=source))
    add('Story first',['The story','Definition','Scripture','Mathematics','Connections in the vault','External comparison','Open questions'],'Editable starting point')
    first=next(GRACE.glob('*v1*.md'),None)
    second=next(GRACE.glob('*v2*.html'),None)
    if first:add('Grace · Definition v1',headings(md(first)),first.name)
    if second:
        soup=BeautifulSoup(md(second),'html.parser')
        add('Grace · Definitive v2',[re.sub(r'^\d+\s*','',h.get_text(' ',strip=True)) for h in soup.select('h2')],second.name)
    add('Grace · Research dossier',[p.stem[3:] for p in sorted(DOS.glob('[0-9][0-9] *.md'))],str(DOS))
    group=files()
    apct=next((p for p in group.get('apct',[]) if p.stem.endswith('_Canonical')),None)
    if apct:add('Canonical · 12 sections',headings(md(apct))[:12],apct.name)
    for p in sorted(group.get(term.casefold(),[])):
        t=md(p)
        s=re.search(r'^status:\s*([^\n]+)',t,re.M)
        docs.append(dict(name=p.name,status=s[1].strip('"\' ') if s else 'Unspecified',path=str(p),size=len(t),preview=t[:1800]))
        add('From '+p.name,headings(t),p.name)
    return result,docs

def now():return datetime.now().isoformat(timespec='seconds')
def database():
    c=sqlite3.connect(LOCAL/'outlines.sqlite',timeout=15)
    c.row_factory=sqlite3.Row
    c.executescript("""
    create table if not exists formats(id integer primary key,name text,body text,created text);
    create table if not exists runs(id integer primary key,term text,fmt integer,phase text,created text,stats text,updated real,approved integer);
    create table if not exists clips(id integer primary key,run integer,kind text,section integer,source text,url text,body text,lead text,tail text,keep integer default 0,b integer,a integer);
    create index if not exists clips_lookup on clips(run,section);
    """)
    return c

def clip(c,rid,kind,section,source,body,url='',lead=None,tail=None):
    if body.strip():
        c.execute("insert into clips(run,kind,section,source,url,body,lead,tail) values(?,?,?,?,?,?,?,?)",
                  (rid,kind,section,source,url,body,json.dumps(lead or []),json.dumps(tail or [])))

def cleaned(s):return re.sub(r'\W+',' ',s.lower()).strip()
groups=['story narrative testimony experience human analogy example','definition statement meaning wording conceptual defined glossary',
 'scripture scriptural biblical bible verse','equation math mathematical formula mathematics derivation',
 'axioms axiom','connections relationships related links vault','implications theology theological',
 'limitations falsification falsify failure challenge objection test','functions function does operations',
 'traditions catholic reformed tradition','questions open unknown','proofs formal proof',
 'evidence empirical data research','sources source references external comparison archive',
 'usage context appears mentions passages','words etymology lexical language',
 'scope receives recipient','mapping domains bridge','audit review','insight conclusion result']
def route(parts,heading,body='',fallback=0):
    stop=set('a is an the of and how for to it in what this on do'.split())
    words=set(cleaned(heading).split())-stop
    scores=[]
    for i,part in enumerate(parts):
        keys=set(cleaned(part).split())-stop
        family=any(keys.intersection(g.split()) and words.intersection(g.split()) for g in groups)
        scores.append((100*(cleaned(part)==cleaned(heading))+5*len(keys&words)+4*family+min(3,len(keys&set(cleaned(body[:450]).split()))),-i))
    s,i=max(scores)
    return -i if s else fallback

def passages(text):
    out=[]
    for line in re.finditer(r'[^\r\n]+',text):
        s=line[0];start=0
        for m in re.finditer(r"""[.!?]+["'’”)\]]*(?=\s|$)""",s):
            if re.search(r'\b(?:Mr|Prof|Mrs|Dr|St|e\.g|i\.e|vs|[A-Z])\.$',s[start:m.end()]):continue
            if s[start:m.end()].strip():out.append((line.start()+start,s[start:m.end()].strip()))
            start=m.end()
        if s[start:].strip():out.append((line.start()+start,s[start:].strip()))
    return out


def collect(c,rid):
    run=c.execute('select * from runs where id=?',(rid,)).fetchone()
    f=json.loads(c.execute('select body from formats where id=?',(run['fmt'],)).fetchone()[0])
    parts=f['headings'];term=run['term']
    stats=dict(files=0,matched=0,mentions=0,skipped=0,web={})
    def save(phase):
        c.execute("update runs set phase=?,stats=?,updated=? where id=? and phase!='Cancelled'",(phase,json.dumps(stats),time.time(),rid))
        c.commit()
    save('Collecting')
    query=f['query'].replace('{term}',term)[:180]
    pool=ThreadPoolExecutor(3)
    jobs={p:pool.submit(lookup,p,query) for p in f['providers']}
    default=route(parts,'usage context connections')
    def add(h,text,src,url=''):
        clip(c,rid,'Source',route(parts,h,text,default),src,text,url)
    data=detail(term)
    for item in data['entries']:
        add('Definition',item['definition'] or item['original'],'glossary_registry.json · '+item['section'])
        if item['equation']:add('Mathematics',item['equation'],'glossary_registry.json · '+item['section'])
    for p in data['parts']:add(p['name'],p['value'],data['source']+' · '+p['name']+' (review)')
    for row in data['roles']:add('definition',' · '.join(row),'CANONICAL_DEFINITIONS_LOCKED.md')
    def uri(p):return 'obsidian://open?path='+quote(str(p),safe='')
    def sections(p):
        text=md(p)
        if p.suffix=='.html':text=BeautifulSoup(text,'html.parser').get_text('\n',strip=True)
        for match in re.finditer(r'^(#{1,3})[ \t]+(.+?)\n([\s\S]*?)(?=^#{1,3} |\Z)',text,re.M):
            heading=match[2].strip('* ')
            val=match[3].strip()
            if val and len(val)<12000:
                add(heading,val,p.name+' · '+heading,uri(p))
    for p in files().get(term.casefold(),[]):sections(p)
    if term.casefold()=='grace':
        for p in list(DOS.glob('[0-9][0-9] *.md'))+list(GRACE.glob('*v1*.md')):sections(p)
        for p in GRACE.glob('*v2*.html'):
            soup=BeautifulSoup(md(p),'html.parser')
            for h in soup.select('h2'):
                title=re.sub(r'^\d+\s*','',h.get_text(' ',strip=True))
                lines=[]
                for elem in h.find_all_next(['h2','p','li','blockquote']):
                    if elem.name=='h2':break
                    lines.append(elem.get_text(' ',strip=True))
                add(title,'\n\n'.join(lines),p.name+' · '+title,uri(p))
    save('Collecting')
    for provider,task in jobs.items():
        items=task.result()
        stats['web'][provider]=len(items) if items is not None else 'Unavailable'
        for r in items or []:
            h={'Crossref':'evidence external research','Wikipedia':'external comparison','Free Dictionary':'definition words'}[provider]
            clip(c,rid,'Web',route(parts,h,r['title'],default),provider+' · '+r['title']+' · '+now()[:10],r['body'] or r['title'],r['url'])
    pool.shutdown()
    if f.get("deep") and "Crossref" in f["providers"]:
        for idx,title in enumerate(parts):
            if c.execute("select phase from runs where id=?",(rid,)).fetchone()[0]=="Cancelled":return
            topic=title.replace("{term}",term)
            papers=lookup("Crossref",query+" "+topic)
            stats["web"][str(idx+1)+" "+topic]=min(len(papers),3) if papers is not None else "Unavailable"
            for item in (papers or [])[:3]:
                clip(c,rid,"Web",idx,"Crossref · "+item["title"]+" · "+now()[:10],item["body"] or item["title"],item["url"])
            save("Collecting")
            time.sleep(1)
    save('Scanning')
    names=[term]+[x.strip() for x in f.get('aliases','').split('|') if x.strip()]
    regex=re.compile(r'(?<!\w)(?:'+'|'.join(map(re.escape,names))+r')(?!\w)',re.I)
    def skip(*_):stats['skipped']+=1
    def linked(p):return p.is_symlink() or getattr(p,'is_junction',lambda:False)()
    for root in SCOPE[f['scope']]:
        for path,dirs,paths in os.walk(root,onerror=skip):
            dirs[:]=sorted(d for d in dirs if not d.startswith('.') and d.lower() not in {'node_modules','__pycache__'} and not linked(Path(path)/d))
            for name in sorted(paths):
                p=Path(path)/name
                if p.suffix.lower()!='.md' or name.startswith('.'):continue
                if stats['files']%20==0:
                    save('Scanning')
                    if c.execute('select phase from runs where id=?',(rid,)).fetchone()[0]=='Cancelled':return
                try:
                    if linked(p) or p.stat().st_size>16777216:skip();continue
                    text=md(p)
                except (OSError,UnicodeError):skip();continue
                stats['files']+=1
                if not regex.search(text):continue
                stats['matched']+=1
                sentences=passages(text)
                headings_in_file=iter(re.finditer(r'^#{1,6} (.*)$',text,re.M))
                nxt=next(headings_in_file,None);h=''
                line=1;prev=0
                for i,(pos,body) in enumerate(sentences):
                    hits=len(regex.findall(body))
                    if not hits:continue
                    stats['mentions']+=hits
                    while nxt and nxt.start()<=pos:
                        h=nxt[1];nxt=next(headings_in_file,None)
                    line+=text.count('\n',prev,pos);prev=pos
                    label=p.relative_to(VAULT).as_posix()+f' · L{line}'
                    clip(c,rid,'Passage',route(parts,h or p.stem,body,default),label,body,uri(p),
                         [v for _,v in sentences[max(0,i-10):i]],[v for _,v in sentences[i+1:i+11]])
    save('Ready')

def rows(cur):return [dict(r) for r in cur]
def request(req):
    with contextlib.closing(database()) as c,c:
        action=req['action'];term=req.get('term','').strip()[:180]
        if action=='library':
            defaults,docs=starter(term)
            versions=rows(c.execute('select * from formats order by id desc'))
            runs=rows(c.execute('select id,fmt,created,phase,approved from runs where term=? order by id desc',(term,)))
            return dict(defaults=defaults,docs=docs,versions=versions,runs=runs,scopes=list(SCOPE))
        if action=='saveFormat':
            f=req['format']
            assert f['scope'] in SCOPE and set(f['providers'])<=set(PROVIDERS) and 1<=len(f['headings'])<=60 and all(s.strip() for s in f['headings'])
            return dict(id=c.execute('insert into formats(name,body,created) values(?,?,?)',(f['name'],json.dumps(f),now())).lastrowid)
        if action=='collect' and term:
            fmt=int(req['fmt'])
            f=json.loads(c.execute('select body from formats where id=?',(fmt,)).fetchone()[0])
            if f['providers'] and not req.get('web'):raise ValueError()
            rid=c.execute("insert into runs(term,fmt,created,phase,stats,updated) values(?,?,?,'Starting','{}',?)",(term,fmt,now(),time.time())).lastrowid
            c.commit()
            subprocess.Popen([sys.executable,'-B',str(Path(__file__).resolve()),str(rid)],stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=subprocess.CREATE_NO_WINDOW)
            return dict(id=rid)

        rid=int(req['rid'])
        run=dict(c.execute('select * from runs where id=?',(rid,)).fetchone())
        f=json.loads(c.execute('select body from formats where id=?',(run['fmt'],)).fetchone()[0])
        if action=='cancel':
            c.execute("update runs set phase='Cancelled' where id=? and phase in ('Collecting','Scanning','Starting')",(rid,))
            return dict(ok=True)
        if action=='choose':
            if run['phase']!='Ready' or run['approved']:raise ValueError()
            sec=int(req['section'])
            if not 0<=sec<len(f['headings']):raise ValueError()
            c.execute('update clips set keep=?,section=?,b=?,a=? where id=? and run=?',
              (int(bool(req['keep'])),sec,int(req['b']),int(req['a']),int(req['id']),rid))
        if action=='approve':
            if run['phase']!='Ready' or run['approved'] or not req['body'].strip():raise ValueError()
            c.execute("update runs set phase='Approved' where id=? and phase='Ready'",(rid,))
            if c.execute("select changes()").fetchone()[0]!=1:raise ValueError()
            with contextlib.closing(drafts()) as db,db:
                did=db.execute('insert into drafts(term,body,created) values(?,?,?)',(run['term'],req['body'],now())).lastrowid
            c.execute('update runs set approved=? where id=?',(did,rid))
            return dict(id=did)
        if action=='preview':
            if run['approved']:
                with contextlib.closing(drafts()) as db:
                    return dict(body=db.execute('select body from drafts where id=?',(run['approved'],)).fetchone()[0])
            lines=[]
            for i,title in enumerate(f['headings']):
                lines.append('## '+title.replace('{term}',run['term']))
                selected=c.execute('select * from clips where run=? and keep=1 and section=? order by id',(rid,i)).fetchall()
                if not selected:lines.append('_[Open — add wording or evidence]_')
                for row in selected:
                    lead=json.loads(row['lead']);tail=json.loads(row['tail'])
                    b=row['b'];a=row['a']
                    excerpt=' '.join((lead[-b:] if b else [])+[row['body']]+tail[:a])
                    source=row['source']
                    if row['url']:source='['+source+'](<'+row['url']+'>)'
                    lines.extend([excerpt,'Source — '+source])
            return dict(body='\n\n'.join(lines))
        args=[rid];where='run=?'
        if req.get('kind')=='Selected':where+=' and keep=1'
        elif req.get('kind'):where+=' and kind=?';args.append(req['kind'])
        if int(req.get('sectionFilter',-1))>=0:where+=' and section=?';args.append(int(req['sectionFilter']))
        if req.get('search'):
            where+=" and instr(lower(source||' '||body),lower(?))>0";args.append(req['search'][:180])
        summary=rows(c.execute('select section,count(*) as n,sum(keep) as k from clips where run=? group by section',(rid,)))
        count=c.execute('select count(*) from clips where '+where,args).fetchone()[0]
        offset=min(max(0,int(req.get('page',0))),max(0,(count-1)//10))*10
        results=rows(c.execute('select * from clips where '+where+' order by id limit 10 offset ?',args+[offset]))
        run['stats']=json.loads(run['stats'])
        if run['phase'] in ('Collecting','Starting','Scanning') and time.time()-run['updated']>900:run['phase']='Interrupted'
        return dict(run=run,format=f,summary=summary,count=count,page=offset//10,items=results)

if __name__=='__main__':
    rid=int(sys.argv[1])
    with contextlib.closing(database()) as db:
        try:collect(db,rid)
        except Exception as exc:
            db.rollback()
            db.execute("update runs set phase=? where id=? and phase!='Cancelled'",('Failed · '+type(exc).__name__,rid))
            db.commit()
