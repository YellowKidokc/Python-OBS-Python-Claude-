"""Read-only Obsidian sources. Separate, versioned local embedding index."""
import os,re,json,hashlib,csv,sys,datetime,collections
from pathlib import Path
from contextlib import closing
import requests
import vault_postgres as pg
import weekly as w
from paper_scope import exclusions,blocked,configure
ROOT=w.BASE
GOD='Axiom/GOD IS/00_GOD_IS_SERIES'
MDA='Moral_Decline_Series_Substack/10_Substack_Series'
MODEL='nomic-embed-text:latest'
API='http://127.0.0.1:11434/api/'
DB='theophysics_corpus'
def connect():
    return pg.connect(pg.connection_info(DB))
def safe(p):
    for part in p.relative_to(ROOT).parts:
        if part in ('..','.') or ':' in part:raise ValueError()
    return not any(pg.linked(x.lstat()) for x in [p,*list(p.parents)[:len(p.relative_to(ROOT).parts)-1]])
from paper_scope import SETTINGS
CHOICES=SETTINGS.with_name('paper-choices.json')
def selected():
    return json.loads(CHOICES.read_text('utf8')) if CHOICES.exists() else {}
REGISTRY=SETTINGS.with_name('series-folders.json')
def registry():
    return json.loads(REGISTRY.read_text('utf8')) if REGISTRY.exists() else {}
def custom_root(rel):
    path=Path(rel)
    if not path.parts or path.anchor or any(x.startswith(('.', '_')) or ':' in x for x in path.parts):
        raise ValueError('Use an Obsidian-relative folder')
    folder=ROOT/path
    if not safe(folder) or not folder.is_dir():raise ValueError()
    return folder
def register(code,rel):
    reg=registry()
    if not re.fullmatch('[A-Z][A-Z0-9]{1,9}',code) or code in {'MIM','GOD','MDA'} or code in reg:raise ValueError('Choose a new series code')
    folder=custom_root(rel)
    name=folder.relative_to(ROOT).as_posix()
    if blocked(name) or name.casefold() in {x.casefold() for x in [GOD,MDA,'MIM',*reg.values()]}:raise ValueError('Excluded or already registered')
    reg[code]=name
    REGISTRY.parent.mkdir(exist_ok=True)
    tmp=REGISTRY.with_suffix('.tmp');tmp.write_text(json.dumps(reg),'utf8');tmp.replace(REGISTRY)
def manifest():
    names=exclusions()
    from concurrent.futures import ThreadPoolExecutor
    jobs=[]
    directory=ROOT/GOD/'00_PAPER_DIRECTORY.md'
    linked={}
    if not blocked(GOD,names) and directory.exists() and safe(directory):
        for filename,num in re.findall(r'\[Full text\]\(\.\./(AX_GI_(\d\d)_FL_[\w-]+\.md)\)',directory.read_text('utf-8-sig')):
            linked[num]=directory.parent.parent/filename
    choices=selected()

    def add(series,num,folder,files):
        files=[p for p in files if not blocked(p.relative_to(ROOT),names)]
        item=dict(series=series,id=f'{series}.{num}',folder=folder.relative_to(ROOT).as_posix(),state='Missing main paper',candidates=[p.name for p in files])
        if len(files)>1:
            item['state']='Review candidates'
            files=[p for p in files if p.name==choices.get(item['id'])]
        source='Direct'
        if not item['candidates'] and blocked(folder,names):return item
        if series=='GOD' and num in linked and linked[num].is_file():
            alt=linked[num]
            item['directoryLink']=alt.relative_to(ROOT).as_posix()
            if not files and not item['candidates'] and not blocked(alt.relative_to(ROOT),names):
                source='Linked only'
                files=[alt]
            elif len(files)==1 and safe(alt):
                item['alternativeHash']=hashlib.sha256(alt.read_bytes()).hexdigest()

        if len(files)==1:
            p=files[0]
            rel=p.relative_to(ROOT).as_posix()
            if safe(p) and p.is_file() and 0<p.stat().st_size<=2_000_000:
                state,row=w.read((rel,pg.stamp(p.stat())))
                if state=='ok' and row[-1].strip():
                    item.update(path=rel,sha=row[-2],text=row[-1],state=source)
                else:item['state']='Skipped · '+state
        return item
    for series,base,pattern in [('GOD',GOD,r'^(\d\d)_'),('MIM','MIM',r'^MIM\.(\d\d)_')]:
        root=ROOT/base
        if blocked(base,names) or not root.exists() or not safe(root):continue
        for folder in sorted(root.iterdir()):
            m=re.match(pattern,folder.name)
            if not m or (series=='GOD' and m[1]=='00') or blocked(folder.relative_to(ROOT),names) or not safe(folder) or not folder.is_dir():continue
            pat=rf'MIM\.{m[1]}\.[\w-]+\.md' if series=='MIM' else r'(?!00_|FAQ|README|AI_|Operators|[._]).+\.md'
            jobs.append((series,m[1],folder,[p for p in folder.iterdir() if re.fullmatch(pat,p.name,re.I)]))
    root=ROOT/MDA
    if not blocked(MDA,names) and root.exists() and safe(root):
        candidates=collections.defaultdict(list)
        for p in root.iterdir():
            match=re.fullmatch(r'(\d\d)_10_.+\.md',p.name,re.I)
            if match and match[1]!='00':candidates[match[1]].append(p)
        for num,files in sorted(candidates.items()):jobs.append(('MDA',num,root,sorted(files)))
    for code,rel in registry().items():
        if blocked(rel,names):continue
        try:root=custom_root(rel)
        except (OSError,ValueError):continue
        for folder in sorted(root.iterdir()):
            m=re.match(r'^(?:[A-Za-z]+[._-])?(\d{1,3})(?:[._ -]|$)',folder.name)
            if not m or not int(m[1]) or blocked(folder,names) or not safe(folder) or not folder.is_dir():continue
            candidates=[p for p in folder.iterdir() if re.fullmatch(r'(?!00_|FAQ|README|AI_|Operators|[._]).+\.(md|txt)',p.name,re.I) and p.is_file()]
            jobs.append((code,m[1].zfill(2),folder,sorted(candidates)))
    counts=collections.Counter((x[0],x[1]) for x in jobs)
    jobs=[(c,n if counts[c,n]==1 else n+'-'+hashlib.sha256(str(f).encode()).hexdigest()[:8],f,ps) for c,n,f,ps in jobs]
    with ThreadPoolExecutor(8) as pool:return list(pool.map(lambda args:add(*args),jobs))

def embed(texts):
    r=requests.post(API+'embed',json={'model':MODEL,'input':texts,'truncate':False,'keep_alive':'15m'},timeout=80)
    r.raise_for_status()
    vs=r.json()['embeddings']
    if len(vs)!=len(texts) or any(len(v)!=768 for v in vs):raise ValueError('Embedding dimensions')
    return vs
def model_id():
    return MODEL+'@'+next(m['digest'] for m in requests.get(API+'tags',timeout=5).json()['models'] if m['name']==MODEL)
def chunks(text):
    start=0
    while start<len(text):
        end=min(start+1600,len(text))
        if end<len(text):
            cut=text.rfind('\n',start+900,end)
            if cut>start:end=cut
        yield (start,text[start:end])
        if end>=len(text):break
        start=end-180

def refresh(rows=None,limit=None):
    rows=manifest() if rows is None else rows
    model=model_id()
    with closing(connect()) as db,db.cursor() as cur:
        cur.execute('SELECT pg_try_advisory_lock(84791154)')
        if not cur.fetchone()[0]:raise RuntimeError('Already indexing')
        cur.execute('''CREATE SCHEMA IF NOT EXISTS fis_series;
         CREATE TABLE IF NOT EXISTS fis_series.papers(
         path text, sha text, model text, paper text, indexed timestamptz default now(),
         passages jsonb NOT NULL, vectors real[][] NOT NULL, PRIMARY KEY(path,sha,model))''')
        db.commit()
        updated=0
        for item in rows:
            if 'text' not in item:continue
            key=(item['path'],item['sha'],model)
            cur.execute('SELECT 1 FROM fis_series.papers WHERE path=%s AND sha=%s AND model=%s',key)
            done=cur.fetchone()
            db.commit()
            if done:continue
            if limit and updated>=limit:break
            parts=list(chunks(item['text']))
            vectors=[]
            for i in range(0,len(parts),12):
                vectors.extend(embed(['search_document: '+t for _,t in parts[i:i+12]]))
            cur.execute('INSERT INTO fis_series.papers(path,sha,model,paper,passages,vectors) VALUES (%s,%s,%s,%s,%s,%s)',(*key,item['id'],json.dumps(parts),vectors))
            db.commit()
            updated+=1
            print(item['id'],len(parts),flush=True,file=sys.stderr)
        return dict(updated=updated)

def retrieve(question,series='',limit=6):
    import numpy as np
    if not question.strip() or len(question)>1500:raise ValueError()
    model=model_id()
    query=np.array(embed(['search_query: '+question])[0])
    current={(i['path'],i['sha']) for i in manifest() if 'sha' in i and (not series or i['series']==series)}
    hits=[]
    with closing(connect()) as db,db.cursor() as cur:
        cur.execute('SELECT paper,path,sha,passages,vectors FROM fis_series.papers WHERE model=%s AND path=ANY(%s)',(model,[p for p,h in current]))
        for paper,path,sha,parts,vs in cur:
            if (path,sha) not in current:continue
            scores=np.asarray(vs)@query
            for (start,text),score in zip(parts,scores):
                hits.append(dict(paper=paper,path=path,sha=sha,start=start,text=text,score=round(float(score),5)))
    return sorted(hits,key=lambda x:-x['score'])[:limit]
def grades(item):
    from paper_engines import unified_grader as g
    if item['state'] not in ('Direct','Linked only'):raise ValueError('No selected paper')
    text=item['text']
    metrics,sentences,sections=g.deterministic_metrics(text)
    rubric,issues,claims,sources,maturity=g.academic_review(text,metrics,sentences,sections)
    return dict(id=item['id'],sha=item['sha'],path=item['path'],selection=item['state'],words=metrics['words'],rubric=rubric,maturity=maturity,issues=issues[:10])

if __name__=='__main__':
    if sys.argv[1]=='refresh':print(json.dumps(refresh()))
    elif sys.argv[1]=='ask':print(json.dumps(retrieve(sys.argv[2])))
    else:
        for row in manifest():print(row['id'],row['state'],len(row.get('text','')),len(row['candidates']))

