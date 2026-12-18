from contextlib import closing
from collections import Counter
import weekly as w
import json

def handle(req,open_db,rows,CACHE,MEMORY):
    result={}
    mode=req['mode']
    if mode=='overview':
        try:
            with closing(open_db(CACHE)) as db,closing(open_db('local_reviews.sqlite')) as states:
                flags={(r['id'],r['path']):r['state'] for r in states.execute('select * from reviews')}
                queue=rows(db,"select finding_id,path,title,risk,suggested_action from organization_findings where status='pending' order by case risk when 'high' then 1 when 'medium' then 2 else 3 end,finding_id desc")
                for item in queue:
                    item['review']=flags.get((item['finding_id'],item['path']),'Unreviewed')
                pending=[i for i in queue if i['review']!='Reviewed']
                pending.sort(key=lambda i:i['review']!='Follow up')
                result.update(pending=len(pending),follow=sum(i['review']=='Follow up' for i in pending),queue=pending[:5])
            with closing(open_db(MEMORY)) as db:
                result['changes']=rows(db,'select filename,proposed_domain,final_domain,action from decisions where proposed_domain<>final_domain order by id desc limit 10')
        except Exception:result['historyError']=True
        try:
            with closing(open_db('outlines.sqlite')) as db:
                result['jobs']=rows(db,'select id,term,phase,created,approved from runs order by updated desc limit 6')
        except Exception:result['jobsError']=True
        try:
            report=json.loads(w.STATE.read_text('utf8'))
            result['sync']={k:report.get(k) for k in ('state','start','end')}
            result['held']=sum(c.get(key,0) for c in report['folders'].values() for key in ('screened','encoding','large','older','retry'))
        except Exception:pass
    try:
        with closing(w.pg.connect(w.pg.connection_info(w.DB))) as db,db.cursor() as cur:
            db.set_session(readonly=True)
            from corpus_search import scope
            constraint,args,_=scope(cur)
            base=" FROM public.research_vault_notes"+constraint
            cur.execute("SET LOCAL statement_timeout=90000")
            if mode=='overview':
                cur.execute("SELECT count(*), count(distinct sha256),count(distinct split_part(path,'/',1)),max(synced_at)"+base,args)
                result['notes'],result['unique'],result['folders'],result['latest']=cur.fetchone()
                return result
            if mode!='tree':raise ValueError()
            folder=req.get('folder','').strip('/')
            prefix=folder+'/' if folder else ''
            search=req.get('query','').strip()[:180]
            offset=max(0,min(int(req.get('offset',0)),1000000))
            where=base+" AND starts_with(path,%s)"
            if search:
                where+=" AND (strpos(lower(path),lower(%s))>0 OR strpos(lower(markdown),lower(%s))>0)"
                cur.execute("SELECT path"+where+" ORDER BY path LIMIT 41 OFFSET %s",args+(prefix,search,search,offset))
                paths=[r[0] for r in cur]
                return dict(dirs=[],paths=paths[:40],more=len(paths)>40)
            cur.execute('SELECT path'+where+' ORDER BY path',args+(prefix,))
            dirs=Counter()
            paths=[]
            for path, in cur:
                tail=path[len(prefix):]
                if '/' in tail:dirs[tail.split('/')[0]]+=1
                else:paths.append(path)
            return dict(dirs=sorted(dirs.items(),key=lambda r:-r[1]),paths=paths[offset:offset+40],more=len(paths)>offset+40)
    except Exception:
        if mode!='overview':raise
        return dict(result,offline=True)
