"""FIS local paper adapters. Source folders are read only."""
from pathlib import Path
import csv,hashlib,re,json,os,html
from collections import Counter
from urllib.parse import quote
from definitions import ROOT
from outlines import files
VAULT=ROOT.parent
APPS=VAULT/'.APP'
WORK=VAULT/'ENGINE_ADJACENT'
ROOTS={'Definitions':ROOT,'Glossary':VAULT/'Glossary','Working papers':WORK,'MIM':VAULT/'MIM','Obsidian':VAULT}
BOOKS={'Classification':'DOCUMENT_CLASSIFICATION_STANDARD/MASTER_CLASSIFICATION_TEMPLATE.xlsx',
       'Fruits':'templates/Fruits Template.xlsx','Truth results':'templates/Truth_Engine_Results_Template.xlsx',
       'Truth workbench':'templates/Truth_Engine_v2_Workbench.xlsx'}

from paper_scope import blocked,exclusions
def valid(p):
    if blocked(p):return False
    return not (p.name.startswith('.') or p.is_symlink() or p.is_junction() or p.name in ('node_modules','__pycache__'))

def pick(req):
    root=ROOTS[req['root']].resolve(strict=True)
    sub=Path(req.get('path',''))
    if sub.anchor or '..' in sub.parts:raise ValueError()
    target=root
    for name in sub.parts:
        target=target/name
        if not valid(target):raise ValueError()
    if not target.resolve(strict=True).is_relative_to(root):raise ValueError()
    return target

def browse(req):
    p=pick(req)
    if p.is_file():
        if p.suffix.lower() not in ('.md','.txt') or p.stat().st_size>600000:raise ValueError()
        return dict(text=p.read_bytes().decode('utf-8-sig'),name=p.name)
    items=[]
    for item in p.iterdir():
        if valid(item) and (item.is_dir() or item.suffix.lower() in ('.md','.txt')):
            items.append(dict(name=item.name,dir=item.is_dir()))
    return dict(items=sorted(items,key=lambda x:(not x['dir'],x['name'].lower())))

def dictionary():
    from definitions import glossary
    registry,_,notes=glossary()
    terms={}
    for k,paths in files().items():
        if len(k)<3 or k.startswith(('_','00','!')):continue
        for path in sorted(paths,key=lambda p:(p.stem.lower().endswith('_canonical'),p.stem!=p.stem.strip(),p.name.lower())):
            terms.setdefault(k,[]).append('Glossary/'+path.stem)
    for k,(_,p) in notes.items():
        if len(k)>=3:terms.setdefault(k,[]).append(p.relative_to(VAULT).with_suffix('').as_posix())
    for k in registry:
        if len(k)>=3:terms.setdefault(k,[]).append('Definitions/SPIRITUAL_TERMS_COMPLETE_GLOSSARY')
    return terms

def suggestions(text,terms):
    candidates={};gaps=Counter();wiki=Counter()
    pattern=re.compile(r'(?<![\w])(?:'+'|'.join(map(re.escape,sorted(terms,key=len,reverse=True)))+r')(?![\w])',re.I)
    protected=re.compile(r'!?\[\[.*?\]\]|!?\[[^]\n]*\]\([^\n]*?\)|\[[^]\n]*\]|https?://\S+|<[^>\n]+>|\x60+[^\x60\n]*\x60+|\$\$[\s\S]*?\$\$|\$[^$\n]+\$|<!--[\s\S]*?-->|^ {4}.+$|^(?:#{1,6}\s|>\s*\[!|\s*\|).*?$',re.M)
    spans=[]
    position=0;fence='';yaml=text.startswith(('---\n','---\r\n'))
    for n,line in enumerate(text.splitlines(keepends=True)):
        marker=re.match(r'^ {0,3}(\x60{3,}|~{3,})',line)
        if yaml or fence or marker:
            spans.append((position,position+len(line)))
            if yaml:
                if n and line.strip() in ('---','...'):yaml=False
            elif marker:
                if not fence:fence=marker[1]
                elif marker[1].startswith(fence):fence=''
        position+=len(line)
    def mask(m):return re.sub(r'[^\r\n]',' ',m[0])
    buf=list(text)
    for a,b in spans:buf[a:b]=' '*(b-a)
    clean=''.join(buf)
    for m in re.finditer(r'\[\[([^#|\]]+)',clean):
        target=m[1].strip().split('/')[-1]
        wiki[target]+=1
        if target.casefold() not in terms:gaps[target]+=1
    clean=protected.sub(mask,clean)
    for m in re.finditer(r'\*\*([^*\n]{3,65})\*\*|\b([A-Z][\w-]+(?: [A-Z][\w-]+){1,3})\b',clean):
        phrase=(m[1] or m[2]).strip()
        if phrase.casefold() not in terms:gaps[phrase]+=1
    for m in pattern.finditer(clean):
        k=m[0].casefold()
        if k not in terms:continue
        if any(x in m[0] for x in '\n\r'):continue
        if not all(not any(c in p for c in '[]|#\n') for p in terms[k]):continue
        a,b=m.span()
        if k not in candidates:
            candidates[k]=dict(term=k,targets=terms[k],sample=text[max(0,a-52):b+70],spans=[])
        # JavaScript offsets are UTF-16, including emoji.
        candidates[k]['spans'].append([a,b])
    offsets={x for v in candidates.values() for pair in v['spans'] for x in pair}
    if offsets:
        offset={};extra=0
        for i,ch in enumerate(text):
            if i in offsets:offset[i]=i+extra
            if ord(ch)>65535:extra+=1
        offset[len(text)]=len(text)+extra
        for item in candidates.values():
            item['spans']=[[offset[a],offset[b]] for a,b in item['spans']]
    return dict(links=sorted(candidates.values(),key=lambda v:-len(v['spans'])),gaps=gaps.most_common(),wiki=wiki.most_common())

def reference(req):
    action=req['tool']
    if action=='atlas':
        base=APPS/'logic_atlas_package'
        def read(p):
            with p.open(encoding='utf-8-sig') as f:return list(csv.DictReader(f))
        src={x['system'].lower():x for x in read(base/'atlas-sources/SOURCES.csv')}
        return dict(rows=[dict(title=x['entry'],body=x['input_description'],note=x['guard'],category=x['folder'],
          url=src.get(x['entry'].lower(),{}).get('best_url','')) for x in read(base/'logic_atlas/CATALOG.csv')])
    if action=='math':
        data=json.loads((APPS/'MATH_TRANSLATOR/CACHE/translation_database.json').read_text(encoding='utf-8-sig'))
        return dict(rows=[dict(title=k,body=x.get('tts_audio',''),note=x.get('conceptual_meaning',''),category=x.get('source_file','')) for k,x in data.items()])
    if action=='books':
        import openpyxl,io
        book=openpyxl.load_workbook(io.BytesIO((APPS/BOOKS[req['book']]).read_bytes()),read_only=True,data_only=True)
        sheet=book[req['sheet']] if req.get('sheet') else book.worksheets[0]
        rows=[[str(v) if v is not None else '' for v in row] for row in sheet.iter_rows(max_row=100,max_col=18,values_only=True)]
        return dict(names=book.sheetnames,rows=[r for r in rows if any(r)])
    raise ValueError()


def preview(text,name):
    import markdown
    from bs4 import BeautifulSoup
    soup=BeautifulSoup(markdown.markdown(text,extensions=['extra']),'html.parser')
    allowed='p em strong del h1 h2 h3 h4 h5 h6 ul ol li blockquote table thead th td tr tbody pre code hr br sup sub'.split()
    for tag in list(soup.find_all(True)):
        if tag.name not in allowed:tag.unwrap()
        else:tag.attrs={}
    return """<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><style>
    body{background:#0d1e36;color:#e4ecfb;font:18px/1.65 Georgia;max-width:840px;margin:auto;padding:6vw;overflow-wrap:anywhere}
    header,h1,h2,h3{font-family:system-ui;color:#a1d4ff}header{letter-spacing:.14em;border-bottom:1px solid #5881ae;padding-bottom:16px;font-size:14px}blockquote{border-left:3px solid #d2ad59;padding-left:20px}pre{white-space:pre-wrap}td,th{border:1px solid #5881ae;padding:6px}</style>
    <header>THEOPHYSICS &nbsp; / &nbsp; """+html.escape(name)+"</header><main>"+str(soup)+"</main>"

def handle(req):
    tool=req['tool']
    if tool in ('movePlan','moveConfirm'):
        try:return moves(req)
        except ValueError as exc:return dict(error=str(exc))
        except OSError:return dict(error="Check both paths and permissions. Preview again.")
    if tool=='batch':return batch(req)
    if tool=='inventory':return inventory()
    if tool=='browse':return browse(req)
    if tool in ('atlas','math','books'):return reference(req)
    text=req.get('text','')
    if not text.strip() or len(text.encode())>600000:raise ValueError()
    if tool=='prompts':
        from paper_engines import projections as ps
        code=req.get('code','executive_summary')
        return dict(tasks={k:v['title'] for k,v in ps.TASKS.items() if v['execution']!='local'},
                    prompt=ps.prompt_for(code,text,hashlib.sha256(text.encode()).hexdigest()))
    if tool=='page':return dict(page=preview(text,req['name']))
    if tool=='narrate':
        from paper_engines.tts_cleaner import clean_for_tts
        return dict(script=clean_for_tts(text))
    if tool=='scan':
        terms=dictionary()
        return suggestions(text,terms)
    if tool=='analysis':
        from paper_engines import unified_grader as grade, paper_analyzer as analyzer, academic_scorer as academic, theophysics_scorer as theo
        metrics,sentences,sections=grade.deterministic_metrics(text)
        rubric,issues,claims,sources,maturity=grade.academic_review(text,metrics,sentences,sections)
        plain=analyzer.strip_md(text)
        signals={}
        for prefix,fn in [('density',analyzer.l4_density),('argument',analyzer.l6_argument),('flow',analyzer.l7_flow)]:
            signals[prefix]=fn(plain)
        signals['links']=analyzer.l8_links(plain,text)
        from paper_engines.phrases import ngrams
        return dict(metrics=metrics,rubric=rubric,issues=issues,claims=claims,sources=sources,maturity=maturity,
                    academic=academic.analyze(text,False),theory=theo.analyze(text,False),signals=signals,
                    phrases=ngrams(plain,2,18)+ngrams(plain,3,15),sentences=sorted(sentences,key=lambda s:len(str(s.get('text',''))),reverse=True)[:12])
    raise ValueError()

def batch(req):
    folder=pick(req)
    if not folder.is_dir():raise ValueError()
    result=[];skipped=0;total=0
    terms=dictionary()
    from paper_engines.unified_grader import deterministic_metrics
    for p in sorted(folder.iterdir(),key=lambda p:p.name.lower()):
        if not valid(p) or p.suffix.lower() not in ('.md','.txt') or not p.is_file():continue
        total+=1
        if len(result)>=50:continue
        try:
            if p.stat().st_size>600000:skipped+=1;continue
            text=p.read_text(encoding='utf-8-sig')
            if not text.strip():skipped+=1;continue
            found=suggestions(text,terms)
            m,_,_=deterministic_metrics(text)
            result.append(dict(name=p.name,words=m['words'],grade=m.get('flesch_kincaid_grade'),terms=len(found['links']),
                               gaps=len(found['gaps']),citations=m.get('citation_marker_count')))
        except Exception:skipped+=1
    return dict(rows=result,total=total,skipped=skipped)

def inventory():
    notes={
    'THEOPHYSICS_PAPER_INTELLIGENCE':'Paper Intelligence combines local analysis, optional 7Q, evidence excerpts, archived runs, graphs and Excel export.',
    'Paper Grader':'Deterministic metrics and academic review from the unified grader. Series scan compares direct children.',
    'logic_atlas_package':'Searchable logic catalog, scope guards and source links.',
    'MATH_TRANSLATOR':'Cached translations and narration cleanup. Historical expressions require review.',
    'templates':'Fruits and Truth Engine workbook previews.',
    'DOCUMENT_CLASSIFICATION_STANDARD':'Classification workbook preview. No synchronization writes.',
    'VAULT_NAVIGATOR':'Folder navigation replaced by the scoped paper picker.',
    'FOLDER_SNAPSHOT':'Read-only folder comparison and live River preview under Operator.',
    'EDGE_TTS':'Audio via installed browser voices. The separate Edge service is not called.',
    'MIM_PAGE_ASSEMBLER':'Standalone reading preview only. No MIM publishing or manuscript writes.',
    'FAITH_THROUGH_PHYSICS_PAGE_ENGINE':'Separate local publisher. Use the reading preview for draft review.',
    'GENERAL_ASSEMBLY':'Reference designs and station map. No publication actions.',
    'GUI Design Request':'Research overview, review queue, prediction history and searchable Research library.',
    '_PARKED_20261204':'Archive. Selected offline projection prompts and Research Backend are reused. No bulk reactivation.',
    '.BACKSIDE':'Historical API records and pilots, excluded from execution.'}
    return dict(rows=[dict(name=p.name,note=notes.get(p.name,'Reference material. No executable action.')) for p in sorted(APPS.iterdir())])


def moves(req):
    from definitions import LOCAL
    import sqlite3,contextlib,secrets,time
    def pair(source,folder):
        if not source or Path(source).suffix.lower() not in ('.md','.txt'):raise ValueError('Choose a Markdown or text file.')
        for rel in (source,folder):
            if ':' in rel or any(v.endswith((' ','.')) or v in ('..','.') for v in Path(rel).parts):
                raise ValueError('Use relative paths under ENGINE_ADJACENT.')
        a=pick(dict(root='Working papers',path=source))
        parent=pick(dict(root='Working papers',path=folder))
        b=parent/a.name
        if not a.is_file() or not parent.is_dir() or a.is_symlink() or a.stat().st_nlink!=1:raise ValueError('Choose an existing working file and destination folder.')
        if os.path.lexists(b):raise ValueError('Destination exists. Nothing will be overwritten.')
        return a,b,hashlib.sha256(a.read_bytes()).hexdigest()
    with contextlib.closing(sqlite3.connect(LOCAL/'move_plans.sqlite')) as db,db:
        db.execute('create table if not exists plans(token text primary key,src text,dest text,hash text,expires real,done integer default 0)')
        if req['tool']=='movePlan':
            src,target,digest=pair(req['src'],req['dest'])
            token=secrets.token_urlsafe(32)
            db.execute('insert into plans values(?,?,?,?,?,0)',(token,req['src'],req['dest'],digest,time.time()+300))
            return dict(token=token,src=str(src),target=str(target))
        db.execute('begin immediate')
        row=db.execute('select src,dest,hash from plans where token=? and expires>? and done=0',(req['token'],time.time())).fetchone()
        if not row or req.get('confirm') is not True:raise ValueError('Preview again before moving.')
        src,target,digest=pair(*row[:2])
        if digest!=row[2]:raise ValueError('Source changed. Preview again.')
        if os.name!='nt':raise ValueError('Windows required for no-replace rename.')
        src.rename(target)
        db.execute('update plans set done=1 where token=?',(req['token'],))
        return dict(moved=str(target),src=str(target.relative_to(WORK.resolve())),dest=str(src.parent.relative_to(WORK.resolve())))
