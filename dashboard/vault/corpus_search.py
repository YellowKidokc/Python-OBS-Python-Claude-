"""Query only this vault, including retained legacy records during initial indexing."""
from contextlib import closing
import weekly as w
from paper_scope import exclusions

def scope(cur):
    cur.execute("select to_regclass('fis_obsidian.paths')")
    tracked=bool(cur.fetchone()[0])
    constraint=" WHERE vault=%s AND NOT (string_to_array(lower(path),'/') && %s::text[])"
    args=(w.VAULT,[s.lower() for s in exclusions()])
    if tracked:
        constraint+=" AND NOT EXISTS (SELECT 1 FROM fis_obsidian.paths a WHERE a.vault=research_vault_notes.vault AND a.path=research_vault_notes.path AND a.state<>'text')"
    return constraint,args,tracked

def search(query,offset=0,limit=60,onlytext=False):
    q=query.strip().strip('"').replace('\\','/')
    for location in (w.VAULT,str(w.BASE)):
        prefix=location.replace('\\','/').strip('/')
        if (q.lstrip('/')+'/').lower().startswith(prefix.lower()+'/'):
            q=q.lstrip('/')[len(prefix):].lstrip('/')
            break
    q=q[:1024]
    offset=max(0,min(int(offset),1000000))
    with closing(w.pg.connect(w.pg.connection_info(w.DB))) as db,db.cursor() as cur:
        db.set_session(readonly=True)
        cur.execute('SET LOCAL statement_timeout=90000')
        constraint,args,tracked=scope(cur)
        rows=[]
        if not onlytext:
            paths="SELECT path,synced_at AS at,'text' AS kind FROM public.research_vault_notes"+constraint+" AND strpos(lower(path),lower(%s))>0"
            params=args+(q,)
            if tracked:
                paths+=" UNION ALL SELECT path,seen AS at,state AS kind FROM fis_obsidian.paths WHERE vault=%s AND NOT (string_to_array(lower(path),'/') && %s::text[]) AND state IN ('path','large','encoding') AND strpos(lower(path),lower(%s))>0"
                params+=args+(q,)
            cur.execute('SELECT * FROM ('+paths+') matches ORDER BY path LIMIT %s OFFSET %s',params+(limit+1,offset))
            rows=[dict(path=p,time=t.isoformat(),kind=k,snippet='') for p,t,k in cur]
            if len(rows)>limit or not q:return dict(notes=rows[:limit],more=len(rows)>limit)
            if offset:
                cur.execute('SELECT count(*) FROM ('+paths+') matches',params)
                offset=max(0,offset-cur.fetchone()[0])
        omit='' if onlytext else ' AND strpos(lower(path),lower(%s))=0'
        cur.execute("""SELECT path,synced_at,substring(markdown from greatest(1,strpos(lower(markdown),lower(%s))-130) for 480)
          FROM public.research_vault_notes"""+constraint+omit+""" AND strpos(lower(markdown),lower(%s))>0
          ORDER BY path LIMIT %s OFFSET %s""",(q,)+args+(() if onlytext else (q,))+(q,limit+1-len(rows),offset))
        rows.extend(dict(path=p,time=t.isoformat(),kind='text',snippet=s) for p,t,s in cur)
        return dict(notes=rows[:limit],more=len(rows)>limit)


if __name__=='__main__':
    import json,sys
    print(json.dumps(search(sys.argv[1], int(sys.argv[2]) if len(sys.argv)>2 else 0)))
