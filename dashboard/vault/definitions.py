"""Definition desk. Read source notes, never rewrite them."""
from pathlib import Path
from collections import Counter
from urllib.parse import quote
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime,timezone
import hashlib,json,re,os,sqlite3,contextlib
import requests

ROOT=Path(os.getenv("FIS_VAULT", Path.home()/"Documents"/"Obsidian"))/"Definitions"
LOCAL=Path(os.environ["LOCALAPPDATA"])/"FIS-RiverData"

def drafts():
    db=sqlite3.connect(LOCAL/"research_drafts.sqlite")
    db.execute("create table if not exists drafts(id integer primary key, term text, body text, created text)")
    return db

def glossary():
    registry=json.loads((ROOT/"glossary_registry.json").read_text(encoding="utf-8-sig"))
    registry={k:[r for r in v if r["section"]!="TOTAL TERM COUNT"] for k,v in registry.items()}
    registry={k:v for k,v in registry.items() if v}
    review=sorted(ROOT.glob("Spiritual Terms - Predicate Review *"))[-1]
    notes={}
    for page in review.glob("ST *.md"):
        if page.is_symlink():
            continue
        term=page.stem[5:].strip() if page.stem.startswith("ST · ") else page.stem[3:].strip()
        notes[term.casefold()]=(term,page)
    return registry,review,notes

def read(page):
    return page.read_text(encoding="utf-8-sig")

def index():
    registry,folder,notes=glossary()
    audit=read(next(folder.glob("05 Predicate audit*.md")))
    counts={m[0]:int(m[1]) for m in re.findall(r"^\| ([^|]+?) \| \d+ \| \d+ \| (\d+) \|",audit,re.M) if m[0]!="Total"}
    rows=[r for entries in registry.values() for r in entries]
    from outlines import files
    extra=files()
    terms=[dict(term=notes[k][0] if k in notes else (re.sub('_Canonical$','',extra[k][0].stem,flags=re.I).strip() if k in extra else k),glossary=k in extra,review=k in notes,locked=k in registry,
                equation=any(r.get("equation") for r in registry.get(k,[])),
                fields=" ".join(str(r.get(f,"")) for r in registry.get(k,[]) for f in ("physics","law","definition")))
           for k in sorted(set(registry)|set(notes)|set(extra))]
    with contextlib.closing(drafts()) as db:
        saved=[dict(id=i,term=t,created=c) for i,t,c in db.execute("select id,term,created from drafts order by id desc")]
    return dict(terms=terms,documents=sum(map(len,extra.values())),families=len(extra),worded=sum(bool(r["definition"]) for r in rows),registry=len(registry),locked=sum(r["status"]=="LOCKED" for r in rows),
                equations=sum(bool(r.get("equation")) for r in rows),review=len(notes),audit=counts,
                folder=folder.name,saved=saved)

def detail(term):
    registry,folder,notes=glossary()
    key=term.casefold()
    page=notes.get(key,(None,None))[1]
    text=read(page) if page else ""
    def field(pattern):
        match=re.search(pattern,text,re.M)
        return match.group(1).strip() if match else ""
    links=[]
    for line in read(ROOT/"CANONICAL_DEFINITIONS_LOCKED.md").splitlines():
        cells=[s.strip() for s in line.strip("|").split("|")]
        if len(cells)==4 and key in [v.strip().casefold() for v in cells[0].split("/")]:
            links.append(cells)
    parts=[dict(name=k,value=field(r"^\*\*"+re.escape(k)+r"\*\*[ \t]+(.+)$"))
           for k in ("Wording assessed","Challenge","Suggested test or requirement","Decision")]
    entries=registry.get(key,[])
    for r in entries:
        r["original"]=""
        r["status"]="Registry: "+r["status"]
    if entries:
        doc=read(ROOT/"SPIRITUAL_TERMS_COMPLETE_GLOSSARY.md")
        for section in doc.split("\n## "):
            name=section.splitlines()[0].strip()
            table=[[x.strip() for x in line.strip("|").split("|")] for line in section.splitlines() if line.startswith("|")]
            for r in entries:
                if name!=r["section"] or not table: continue
                for row in table[2:]:
                    if key not in [cell.casefold() for cell in row[:3]]:continue
                    r["original"]=" · ".join(f"{col}: {val}" for col,val in zip(table[0],row) if val)
                    break
    return dict(entries=entries,text=text,source=str(page or ""),roles=links,
                status=field("^review_status: (.+)$"),parts=[p for p in parts if p["value"]])

def lookup(provider,q):
    def get(url,params=None):
        r=requests.get(url,params=params,headers={"User-Agent":"FISResearch/1.0 (local desktop research; Python requests)"},timeout=(4,9))
        r.raise_for_status()
        return r.json()
    try:
        key=quote(q,safe="")
        if provider=="Wikipedia":
            data=get("https://en.wikipedia.org/w/api.php",dict(action="query",format="json",generator="search",
                     gsrsearch=q,gsrlimit=3,prop="extracts",exintro=1,explaintext=1,exsentences=3,exlimit=3))
            pages=sorted(data.get("query",{}).get("pages",{}).values(),key=lambda v:v["index"])
            return [dict(title=p["title"],body=p.get("extract","")[:850],url="https://en.wikipedia.org/?curid="+str(p["pageid"])) for p in pages]
        if provider=="Free Dictionary":
            url="https://api.dictionaryapi.dev/api/v2/entries/en/"+key
            data=get(url)
            return [dict(title=q+" · "+m["partOfSpeech"],body=d["definition"],url=url)
                    for m in data[0]["meanings"] for d in m["definitions"][:2]][:5]
        data=get("https://api.crossref.org/works",{"query.bibliographic":q,"rows":5,"select":"DOI,title,author,published,container-title"})
        out=[]
        for p in data["message"]["items"]:
            if not p.get("title") or not p.get("DOI"):continue
            authors=", ".join(a.get("family","") for a in p.get("author",[])[:3])
            year=p.get("published",{}).get("date-parts",[[""]])[0][0]
            out.append(dict(title=p["title"][0],body=f"{authors} · {year} · "+", ".join(p.get("container-title",[])[:1]),
                            url="https://doi.org/"+quote(p["DOI"],safe="/")))
        return out
    except requests.HTTPError as e:
        return [] if e.response.status_code==404 else None
    except Exception:
        return None

def research(req):
    action=req["action"]
    term=req.get("term","").strip()[:180]
    if action=="index":return index()
    if action=="detail" and term:return detail(term)
    if action=="web" and term:
        providers=["Free Dictionary","Wikipedia","Crossref"]
        with ThreadPoolExecutor(3) as pool:
            return dict(term=term,sources=dict(zip(providers,pool.map(lambda p:lookup(p,term),providers))),
                        retrieved=datetime.now(timezone.utc).date().isoformat())
    if action=="draft":
        with contextlib.closing(drafts()) as db,db:
            if "body" in req and term and req["body"].strip():
                i=db.execute("insert into drafts(term,body,created) values(?,?,?)",
                     (term,req["body"],datetime.now(timezone.utc).isoformat())).lastrowid
                return dict(id=i)
            row=db.execute("select term,body from drafts where id=?",(int(req["id"]),)).fetchone()
            return dict(term=row[0],body=row[1])
    raise ValueError()
