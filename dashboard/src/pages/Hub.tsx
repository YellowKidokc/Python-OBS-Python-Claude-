import {useEffect,useState} from 'react'
import {Link,useNavigate} from 'react-router'
import {Folder,FileText,ArrowUpRight,RefreshCw,Search} from 'lucide-react'
import './Hub.css'
type Row=Record<string,any>
async function api(args:Row){
 const r=await fetch('/__vault',{method:'POST',headers:{'Content-Type':'application/json','X-FIS-Vault':'1'},body:JSON.stringify({river:true,action:'hub',...args})})
 if(!r.ok)throw Error('Check the local dashboard connection.')
 const data=await r.json()
 if(data.error)throw Error(data.error)
 return data
}
const msg=(e:unknown)=>e instanceof Error?e.message:'Could not load results.'
const fmt=(x?:number)=>x?.toLocaleString()??'—'
export function Library(){
 const [folder,go]=useState('')
 const [q,edit]=useState('')
 const [query,search]=useState('')
 const [offset,page]=useState(0)
 const [data,set]=useState<Row>()
 const [note,read]=useState<Row>()
 const [busy,lock]=useState(false)
 const [error,fail]=useState('')
 const nav=useNavigate()
 async function load(dir:string,term='',start=0){
  lock(true);fail('')
  try{
   const d=await api({mode:'tree',folder:dir,query:term,offset:start})
   go(dir);edit(term);search(term);page(start);read(undefined);set(d)
  }catch(e){fail(msg(e))}finally{lock(false)}
 }
 useEffect(()=>{void load('')},[])
 async function open(path:string){
  lock(true);fail('');read(undefined)
  try{read({...await api({river:false,action:'note',database:'theophysics_corpus',root:'H:\\Obsidian',path}),path})}
  catch(e){fail(msg(e))}finally{lock(false)}
 }
 function send(tool:string){
  if(!note)return
  try{
   sessionStorage.setItem('fis.paper',JSON.stringify({name:note.path.split('/').pop(),text:note.text}))
   nav('/papers/'+tool)
  }catch{fail('This tab has insufficient storage for that note.')}
 }
 const parts=folder?folder.split('/'):[]
 return <section className="vault hub">
 <div className="v-title"><div><small>THEOPHYSICS / POSTGRESQL</small><h1>Research library</h1></div><Link to="/overview">Overview ↗</Link></div>
 <form className="v-line" onSubmit={e=>{e.preventDefault();void load(folder,q.trim())}}>
 <input aria-label="Search library" placeholder="Search names and full text within this branch" maxLength={180} value={q} onChange={e=>edit(e.target.value)}/>
 <button className="v-gold" disabled={busy}><Search size={16}/>Search</button>
 {query&&<button type="button" disabled={busy} onClick={()=>load(folder)}>Clear</button>}</form>
 <nav className="v-line"><button disabled={busy} onClick={()=>load('')}>All folders</button>
 {parts.map((s,i)=><button key={i} disabled={busy} onClick={()=>load(parts.slice(0,i+1).join('/'))}>› {s}</button>)}</nav>
 <p role="status">{busy?'Loading…':query?'Matches for “'+query+'”':'Saved Markdown copies, including retained paths. Counts include nested folders.'}</p>
 {error&&<p role="alert">{error}</p>}
 {data&&<>
 {!!data.dirs.length&&<div className="hub-dirs">{data.dirs.map(([name,n]:[string,number])=><button key={name} disabled={busy} onClick={()=>load([...parts,name].join('/'))}><Folder size={17}/><span>{name}</span><b>{fmt(n)}</b></button>)}</div>}
 {!data.dirs.length&&!data.paths.length&&<p>No saved notes found.</p>}
 {!!data.paths.length&&<>
 <div className="v-line"><button disabled={busy||!offset} onClick={()=>load(folder,query,offset-40)}>Previous</button>
 <span>{offset+1}–{offset+data.paths.length}</span><button disabled={busy||!data.more} onClick={()=>load(folder,query,offset+40)}>Next</button></div>
 <div className="v-reader"><div key={offset+folder+query}>{data.paths.map((path:string)=><button key={path} disabled={busy} aria-pressed={note?.path===path} onClick={()=>open(path)}><FileText size={15}/><span>{path.slice(folder?folder.length+1:0)}</span></button>)}</div>
 <article key={note?.path}>{note?<><h2>{note.path}</h2>
 {note.text.trim()&&new Blob([note.text]).size<=600000?<><div className="v-line">{[['scanner','Paper Scanner'],['linker','Auto-Linker'],['grader','Paper Grader'],['intelligence','Paper Intelligence']].map(([id,name])=><button key={id} onClick={()=>send(id)}>{name}<ArrowUpRight size={14}/></button>)}</div><small>Opening a tool replaces the paper in this tab. The source stays unchanged.</small></>:<p>Paper tools require a nonempty note up to 600 KB.</p>}
 <pre>{note.text}</pre></>:'Select a note to read it or open a paper tool.'}</article></div></>}
 </>}
 </section>
}

export default function Hub(){
 const [d,set]=useState<Row>()
 const [error,fail]=useState('')
 const [busy,lock]=useState(false)
 async function refresh(change?:Row){
  lock(true);fail('')
  try{
   if(change)await api({action:'mark',...change})
   set(await api({mode:'overview'}))
  }catch(e){fail(msg(e))}finally{lock(false)}
 }
 useEffect(()=>{void refresh()},[])
 return <section className="vault hub v-reg">
 <div className="v-title"><div><small>THEOPHYSICS / FILE INTELLIGENCE</small><h1>Research overview</h1></div>
 <button disabled={busy} onClick={()=>refresh()}><RefreshCw size={15}/>{busy?'Refreshing…':'Refresh'}</button></div>
 {error&&<p role="alert">{error}</p>}
 {d&&<>
 {d.offline&&<p role="alert">PostgreSQL unavailable. Local results are shown below.</p>}
 <div className="v-grid">{Object.entries({'Saved paths':d.notes,'Distinct contents':d.unique,'Synced folders':d.folders,'Held last sync':d.held}).map(([k,n])=><div key={k}><small>{k}</small><strong>{fmt(n)}</strong></div>)}</div>
 <div className="v-panel v-review"><div className="v-title"><h2>Weekly sync · {d.sync?.state||'No report'}</h2><Link to="/settings">Folder report ↗</Link></div>
 <p>theophysics_corpus · {d.sync?new Date(d.sync.end||d.sync.start).toLocaleString():'Check Settings'} · {d.offline?'Database offline':'Connected to PostgreSQL'}</p>
 <div className="v-line"><Link to="/library">Browse and search notes →</Link><Link to="/">Definitions</Link><Link to="/papers/scanner">Paper Scanner</Link><Link to="/papers/linker">Auto-Linker</Link><Link to="/operator">Folder preview</Link></div></div>
 <div className="hub-cols"><div>
 <div className="v-panel"><div className="v-title"><h2>Research activity</h2><Link to="/">Open Definitions ↗</Link></div>
 {d.jobs?.length?d.jobs.map((r:Row)=><div className="hub-item" key={r.id}><Link to={'/?term='+encodeURIComponent(r.term)}>{r.term}</Link><p>Run #{r.id} · {r.phase} · {r.created}</p></div>):<p>{d.jobsError?'Research history unavailable':'No saved runs yet.'}</p>}
 {d.latest&&<div className="hub-item"><Link to="/vault">Latest note upload</Link><p>{new Date(d.latest).toLocaleString()}</p></div>}</div>
 <div className="v-panel"><small>HISTORICAL DECISIONS</small><h2>Prediction board</h2><p>Where the chosen category differed from the suggestion.</p>
 {d.changes?.map((x:Row,i:number)=><div className="hub-item" key={i}>{x.filename}<p>{x.proposed_domain} → {x.final_domain} · {x.action}</p></div>)}
 {!d.changes?.length&&<p>{d.historyError?'History unavailable':'No differences found.'}</p>}
 <Link to="/memory">Test a prediction ↗</Link></div></div>
 <div className="v-panel"><small>HISTORICAL FINDINGS</small><div className="v-title"><h2>Review queue</h2><Link to="/reviews">View all ↗</Link></div>
 <p>{fmt(d.pending)} open · {fmt(d.follow)} flagged for follow-up. Status changes stay on HP and never move files.</p>
 {!d.queue&&<p>Review history unavailable.</p>}
 {d.queue?.map((x:Row)=><div className="hub-item" key={x.finding_id}><small>{x.risk} risk</small><b>{x.title}</b><p>{x.path}</p>
 <select disabled={busy} aria-label={'Status for '+x.title} value={x.review} onChange={e=>refresh({id:x.finding_id,state:e.target.value})}><option>Unreviewed</option><option>Follow up</option><option>Reviewed</option></select></div>)}
 </div></div>
 </>}
 </section>
}