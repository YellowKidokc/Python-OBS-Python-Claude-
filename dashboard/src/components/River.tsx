import {MovePaper} from '../pages/Workshop'
import {useEffect,useState} from 'react'
import {Link,useLocation} from 'react-router'
import {Database,Files,History,Search,ArrowUpRight,FolderTree,Brain,ShieldCheck} from 'lucide-react'
import './River.css'

type Row=Record<string,string|number|null>
type Stats={ready:boolean;deskReady:boolean;sourceReady:boolean;files:number;folders:number;decisions:number;organization_findings:number;scan_runs:number;last:string;engine:string;archive:string;data:string;desk:string;issues?:string[];roots:Row[]}
type Report={folder:string;files:number;blocks:number;warnings:string[];findings:{title:string;examples:string[];risk:string}[]}
async function river(action:string,args:object={}){
 const response=await fetch('/__vault',{method:'POST',headers:{'Content-Type':'application/json','X-FIS-Vault':'1'},body:JSON.stringify({action,...args,river:true})})
 if(!response.ok)throw Error('River service unavailable')
 const result=await response.json()
 if(result.error)throw Error(result.error)
 return result
}
const msg=(e:unknown)=>e instanceof Error?e.message:'Operation failed'
const format=(n?:number)=>n==null?'Unavailable':n.toLocaleString()
const views:Record<string,string>={'top-of-mind':'Scan history',files:'File browser',folders:'Folder manager',reviews:'Review gate',memory:'Preference memory',operator:'Operator'}
function Dashboard({settings}:{settings:boolean}){
 const [stats,setStats]=useState<Stats>()
 const [status,setStatus]=useState('')
 const [loading,setLoading]=useState(false)
 function refresh(){
  setLoading(true);setStatus('')
  river('stats').then(setStats).catch(e=>{setStats(undefined);setStatus(msg(e))}).finally(()=>setLoading(false))
 }
 useEffect(refresh,[])
 const cards=[
   {path:'files',label:'Indexed files',n:stats?.files,Icon:Files},
   {path:'folders',label:'Folders',n:stats?.folders,Icon:FolderTree},
   {path:'reviews',label:'Findings',n:stats?.organization_findings,Icon:ShieldCheck},
   {path:'memory',label:'Decisions',n:stats?.decisions,Icon:Brain}]
 return <section className="vault river">
   <div className="v-title"><h2><Database size={18}/> River FIS</h2>
    <button disabled={loading} onClick={refresh}>{loading?'Checking…':'Refresh status'}</button></div>
   <p>Read-only local snapshot · Latest completed scan {stats?.last?.replace('T',' ')||'—'} · <Link to="/top-of-mind">{format(stats?.scan_runs)} scan records</Link></p>
   <div className="v-grid">{cards.map(({path,label,n,Icon})=><Link key={path} to={'/'+path} className="r-card"><Icon size={18}/><strong>{loading?'…':format(n)}</strong><small>{label} ↗</small></Link>)}</div>
   {stats?.issues?.map(x=><p key={x} role="alert">{x}</p>)}
   {settings && stats && <>
   <div className="v-panel">
     <h2>Connected services</h2>
     {[
       ['River engines',stats.ready?'Available':'Unavailable',stats.engine],
       ['Archive',stats.sourceReady?'Reachable':'Offline',stats.archive],
       ['Local data',stats.issues?.length?'Check files':'Read only',stats.data],
       ['Research Backend',stats.deskReady?'Available':'Offline',stats.desk],
     ].map(([label,state,path])=><div className="r-service" key={label}><b>{label}</b><code>{path}</code><small>{state}</small></div>)}
     <p>Refresh checks the local copy and archive availability. It does not replace your snapshot. Review flags are kept separately on this PC.</p>
     <div className="v-line">
       <Link to="/operator">Run a folder preview ↗</Link>
       <button disabled={!stats.deskReady||loading} onClick={async()=>{
         setLoading(true);try{await river('desk');setStatus('Requested the desktop Research Desk on HP.')}catch(e){setStatus(msg(e))}finally{setLoading(false)}
       }}>Launch Research Desk <ArrowUpRight size={14}/></button>
     </div>
   </div>
   <details><summary>Registered folders · {stats.roots?.length??0}</summary>{stats.roots?.map((r,i)=><p key={i}>{r.label} · {r.root_path} · {r.status}</p>)}</details>
   <p><Link to="/prototype/settings">Original settings prototype</Link> · Sample controls only</p></>}
   {status && <p role="status">{status}</p>}
 </section>
}

function Scan(){
 const [folder,setFolder]=useState('')
 const [report,setReport]=useState<Report>()
 const [status,setStatus]=useState('')
 const [working,setWorking]=useState(false)
 const [root,setRoot]=useState<string>(JSON.parse(localStorage.getItem('fis.vault.v1')||'null')?.root||'')
 const [roots,setRoots]=useState<string[]>([])
 useEffect(()=>{river('roots').then(r=>setRoots(r.roots)).catch(e=>setStatus(msg(e)))},[])

 return <section className="v-panel">
   <h2>Live folder preview</h2>
   <p>Read up to 500 files in the selected folder. Up to 100 are checked for exact duplicates. Results are temporary. Files stay in place.</p>
   <form className="v-line" onSubmit={async e=>{
     e.preventDefault();setWorking(true);setReport(undefined);setStatus('Running River engines…')
     try{setReport(await river('scan',{root,folder}));setStatus('')}catch(err){setStatus(msg(err))}finally{setWorking(false)}
   }}>
   <label>Vault folder<select required value={root} onChange={e=>{setRoot(e.target.value);setReport(undefined)}}><option value="">Choose a folder</option>{roots.map(r=><option key={r}>{r}</option>)}</select></label>
   <input placeholder="Subfolder relative to the vault, or blank for root" value={folder} onChange={e=>setFolder(e.target.value)}/>
   <button className="v-gold" disabled={working}>Preview folder</button></form>
   <p role="status">{status}</p>
   {report && <><p>{report.folder} · {report.files} files · {report.blocks} review blocks</p>
    {report.warnings.map((w,i)=><p key={i}>{w}</p>)}
    {report.findings.map((f,i)=><details key={i}><summary>{f.title} · {f.risk}</summary><pre>{f.examples.join('\n')}</pre></details>)}</>}
 </section>
}

function Records({view}:{view:string}){
 const [query,setQuery]=useState('')
 const [active,setActive]=useState('')
 const [items,setItems]=useState<Row[]>([])
 const [offset,setOffset]=useState(0)
 const [more,setMore]=useState(false)
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(true)
 const [prediction,setPrediction]=useState('')
 const [name,setName]=useState('')
 async function load(q:string,start:number){
   setBusy(true);setError('')
   try{
    const res=await river('browse',{view,offset:start,query:q})
    setItems(res.items);setMore(res.more);setOffset(start);setActive(q)
   }catch(e){setError(msg(e))}finally{setBusy(false)}
 }
 useEffect(()=>{void load('',0)},[view])
 return <section className="vault river">
  <small>RIVER FIS / HISTORICAL RECORDS</small><h1>{views[view]}</h1>
  {['files','folders'].includes(view)&&<div className="v-line"><Link to="/library">Browse synced research folders →</Link><Link to="/overview">Research overview</Link></div>}
  {view==='folders'&&<MovePaper/>}
  {view==='operator'&&<Scan/>}
  {view==='memory'&&<form className="v-panel" onSubmit={async e=>{
    e.preventDefault();setPrediction('Checking learned preferences…')
    try{const {prediction:p}=await river('predict',{name})
    setPrediction(p?.domain?'Suggested domain '+p.domain+' · Model score '+p.confidence+' / 100 · '+format(p.training_size)+' decisions':'No prediction available')}
    catch(err){setPrediction(msg(err))}
  }}><h2>Test a filename</h2><p>Uses the historical preference engine. No file is opened or classified automatically.</p>
   <div className="v-line"><input required placeholder="Example paper.md" value={name} onChange={e=>setName(e.target.value)}/><button className="v-gold">Predict domain</button></div>
   <p role="status">{prediction}</p></form>}
  {view==='reviews' && <p>Mark findings for this workstation. Review flags never execute file operations or edit the original history.</p>}
  <div className="v-panel">
   <h2><History size={18}/>{view==='operator'?'Action history':'Snapshot records'}</h2>
   <form className="v-line" onSubmit={e=>{e.preventDefault();void load(query,0)}}>
    <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by path or name"/>
    <button disabled={busy}><Search size={16}/> Search</button></form>
   <div className="v-line">
    <button disabled={busy||!offset} onClick={()=>load(active,offset-30)}>Previous</button>
    <span>{busy?'Loading records…':items.length?(offset+1)+' – '+(offset+items.length):'No records'}</span>
    <button disabled={busy||!more} onClick={()=>load(active,offset+30)}>Next</button>
   </div>
   {error && <p role="alert">{error}</p>}
   {items.map((r,i)=><article key={i} className="r-row">
     {r.title && <b>{r.title}</b>}
     <code>{r.path||'No path recorded'}</code>
     <p>{Object.entries(r).filter(([k,v])=>!['path','title','review','finding_id'].includes(k)&&v!=null&&v!=='').map(([k,v])=>k.replaceAll('_',' ')+' '+v).join('   ·   ')}</p>
     {view==='reviews'&&<select aria-label="Local review status" disabled={busy} value={String(r.review)} onChange={async e=>{
        const state=e.target.value
        setBusy(true)
        try{await river('mark',{id:r.finding_id,state});setItems(prev=>prev.map(row=>row===r?{...row,review:state}:row))}
        catch(err){setError(msg(err))}finally{setBusy(false)}
     }}><option>Unreviewed</option><option>Follow up</option><option>Reviewed</option></select>}
   </article>)}
  </div>
 </section>
}
export default function River(){
 const view=useLocation().pathname.slice(1)
 if(view==='onboarding')return <section className="vault">
   <small>FILE INTELLIGENCE HUB</small><h1>Start here</h1>
   <div className="v-panel"><Link to="/">Definitions and evidence ↗</Link><p>Select a term, compare its wording with public references and save an independent draft. Statistics summarizes the review decisions.</p></div>
   {[
    ['/settings','01   Connect a vault','Choose a folder and database. Review new and changed notes before saving.'],
    ['/vault','02   Read saved notes','Search your approved Markdown copies by path or filename.'],
    ['/files','03   Explore the archive','Browse the historical file inventory. A recorded path may have moved since the scan.'],
    ['/operator','04   Preview a folder','Choose a small folder and check for duplicates and naming issues without changing files.'],
    ['/reviews','05   Review findings','Keep follow-up flags on this PC. Preview findings are separate from the archive.'],
    ['/memory','06   Check a prediction','Try a filename with the preference engine and review the suggested domain.']
   ].map(([path,title,body])=><div className="v-panel" key={path}><Link to={path}>{title} ↗</Link><p>{body}</p></div>)}
   <Link to="/prototype">Original prototype and sample data</Link>
 </section>
 return views[view]?<Records key={view} view={view}/>:<Dashboard settings={view==='settings'}/>
}