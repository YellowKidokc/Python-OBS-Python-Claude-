"""Read-only River integration. Scan work and review notes are separate from the historical files."""
import contextlib
import json
import os
from pathlib import Path
import re
import sqlite3
import subprocess
import sys

RIVER=Path(os.getenv("FIS_ENGINE", Path.home()/".fis"/"engine"))
DATA=Path(os.environ["LOCALAPPDATA"])/"FIS-RiverData"
ARCHIVE=Path(os.getenv("FIS_ARCHIVE", Path.home()/".fis"/"archive"))
DESK=Path(os.getenv("FIS_DESK", Path.home()/".fis"/"research-backend"))
sys.path.insert(0,str(RIVER))
CACHE="sorter_cache.sqlite"
MEMORY="preference_engine.db"


def open_db(name):
    db=sqlite3.connect((DATA/name).as_uri()+"?mode=ro",uri=True,timeout=3)
    db.execute("PRAGMA query_only=ON")
    db.row_factory=sqlite3.Row
    return db


def rows(db,sql,params=()):
    return [dict(r) for r in db.execute(sql,params)]


def stats():
    out=dict(data=str(DATA),archive=str(ARCHIVE),engine=str(RIVER),desk=str(DESK))
    for name,tables in [(CACHE,["files","folders","organization_findings","scan_runs","action_log"]),
                        (MEMORY,["decisions","keyword_chains","ext_chains"])]:
        try:
            with contextlib.closing(open_db(name)) as db:
                for table in tables:
                    out[table]=db.execute("select count(*) from "+table).fetchone()[0]
                if name==CACHE:
                    out["last"]=db.execute("select max(finished_at) from scan_runs").fetchone()[0]
                    out["roots"]=rows(db,"select root_path,label,status from root_registry")
                else:
                    out["actions"]=rows(db,"select action,count(*) as total from decisions group by action order by total desc")
        except sqlite3.Error:
            out.setdefault("issues",[]).append(name+" unavailable")
    try:
        from core.orchestrator import run_folder_intelligence
        from preference_engine import predict_domain
        out["ready"]=True
    except Exception:
        out["ready"]=False
    out["deskReady"]=(DESK/"app_v2.py").is_file()
    out["sourceReady"]=all((ARCHIVE/name).is_file() for name in (CACHE,MEMORY))
    return out


def browse(req):
    view=req["view"]
    table,fields,search,order={
        "files":("files","filepath as path,size,last_seen,hash_status","filepath","file_id"),
        "folders":("folders","folder_path as path,file_count,child_folder_count,total_size","folder_path","folder_id"),
        "reviews":("organization_findings","finding_id,path,title,risk,finding_type,suggested_action,status,created_at","path||' '||title||' '||finding_type","finding_id"),
        "memory":("decisions","filename as path,proposed_domain,final_domain,action,timestamp","filename||' '||coalesce(final_domain,'')","id"),
        "operator":("action_log","target_path as path,action_type,status,created_at","target_path","action_id"),
        "top-of-mind":("scan_runs","scan_path as path,file_count,mode,status,finished_at","scan_path","scan_id"),
    }[view]
    q=req.get("query","").strip()[:180]
    offset=min(max(0,int(req.get("offset",0))),3000000)
    where="where instr(lower("+search+"),lower(?))>0" if q else ""
    args=[q] if q else []
    with contextlib.closing(open_db(MEMORY if view=="memory" else CACHE)) as db:
        data=rows(db,f"select {fields} from {table} {where} order by {order} desc limit 31 offset ?",args+[offset])
    if view=="reviews":
        with contextlib.closing(reviews()) as rev, rev:
            for item in data:
                state=rev.execute("select state from reviews where id=? and path=?",(item["finding_id"],item["path"])).fetchone()
                item["review"]=state[0] if state else "Unreviewed"
    return dict(items=data[:30],more=len(data)>30)


def reviews():
    db=sqlite3.connect(DATA/"local_reviews.sqlite")
    db.execute("create table if not exists reviews(id integer,path text,state text,primary key(id,path))")
    return db


def handle(req):
    action=req["action"]
    if action=="wholeVault":
        from corpus_search import search
        return search(req.get('query',''),req.get('offset',0))
    if action=="seriesBoard":
        from series_board import handle as board
        return board(req)
    if action=='intelligence':
        from intelligence.runner import run
        return run(req)
    if action=='hub':
        import hub
        return hub.handle(req,open_db,rows,CACHE,MEMORY)
    if action=='definitionAtlas':
        import definition_atlas
        return definition_atlas.handle(req)
    if action=='weekly':
        import weekly as w
        report=w.json.loads(w.STATE.read_text('utf8'))
        try:
            with w.closing(w.pg.connect(w.pg.connection_info(w.DB))) as conn,conn.cursor() as cur:
                cur.execute("SELECT count(*) FROM public.research_vault_notes WHERE vault=%s",(w.VAULT,))
                report['saved']=cur.fetchone()[0]
                report['root']=w.VAULT
        except Exception:
            report['saved']='Offline'
        return report
    if req.get("paper"):
        import workshop
        return workshop.handle(req)
    if req.get("outline"):
        from outlines import request
        return request(req)
    if req.get("research"):
        from definitions import research
        return research(req)
    if action=="roots":
        from bridge import ROOTS
        return dict(roots=ROOTS)
    if action=="stats":
        return stats()
    if action=="browse":
        return browse(req)
    if action=="mark":
        state=req["state"]
        if state not in ("Reviewed","Follow up","Unreviewed"):
            raise ValueError()
        with contextlib.closing(open_db(CACHE)) as db:
            path=db.execute("select path from organization_findings where finding_id=?",(int(req["id"]),)).fetchone()[0]
        with contextlib.closing(reviews()) as rev, rev:
            rev.execute("insert or replace into reviews values (?,?,?)",(int(req["id"]),path,state))
        return dict(saved=True)
    if action=="predict":
        import preference_engine as engine
        engine.get_db=lambda:open_db(MEMORY)
        name=Path(req["name"][:240])
        words=re.findall(r"[^\W_]+",name.stem.lower())
        return dict(prediction=engine.predict_domain(words,name.suffix))
    if action=="desk":
        subprocess.Popen([sys.executable,"-B",str(DESK/"app_v2.py")],cwd=DESK,
                         stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
                         creationflags=subprocess.CREATE_NO_WINDOW)
        return dict(started=True)

    if action=="scan":
        from bridge import ROOTS
        root=req.get("root","")
        if root not in ROOTS:
            raise ValueError()
        return scan(Path(root),req.get("folder",""))
    raise ValueError()


def scan(root,folder):
    from core.orchestrator import run_folder_intelligence
    root=root.resolve(strict=True)
    target=(root/folder).resolve(strict=True)
    if Path(folder).anchor or not target.is_relative_to(root) or not target.is_dir() or any(p.startswith(".") for p in target.relative_to(root).parts):
        raise ValueError()
    report=run_folder_intelligence(str(target),dict(max_files=500,max_hash_files=100,use_nlp=False))
    if report.get("error"):
        raise ValueError()
    brain=report["folderbrain"]
    inventory=brain.get("inventory",{})
    results=[]
    for item in report["findings"][:60]:
        examples=[]
        for sample in item.get("items",[])[:3]:
            if isinstance(sample,dict):
                examples.append(str(sample.get("path") or sample.get("name") or
                    [i.get("path") for i in sample.get("files",[])[:3] if isinstance(i,dict)])[:450])
        results.append(dict(title=item["title"],description=item.get("description",""),
                            risk=item.get("risk"),examples=examples))
    return dict(folder=str(target),files=inventory.get("file_count",len(inventory.get("files",[]))),
                findings=results,blocks=len(report["review_blocks"]),warnings=report["warnings"][:8])


if __name__=="__main__":
    try:
        with contextlib.redirect_stdout(sys.stderr):
            result=handle(json.load(sys.stdin))
        print(json.dumps(result,default=str))
    except Exception as exc:
        print(json.dumps({"error":type(exc).__name__+" - check the River source, folder and local snapshot."}))
