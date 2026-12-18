import {useEffect,useRef,useState} from 'react'
import {Link,useLocation} from 'react-router'
import {Database, FileText, RefreshCw, Search, Settings2} from 'lucide-react'
import './Vault.css'

type Target={root:string; database:string}
type Plan={checked:number;added:number;updated:number;skipped:number;missing:number;id:string;paths:string[];host:string;existing:boolean}
type Note={path:string;time:string;kind?:string;snippet?:string}
const key='fis.vault.v1'
async function call(action:string, params:object={}) {
  const r=await fetch('/__vault',{method:'POST',headers:{'Content-Type':'application/json','X-FIS-Vault':'1'},
    body:JSON.stringify({action,...params})})
  if(!r.ok) throw Error('Local vault service unavailable')
  const result=await r.json()
  if(result.error) throw Error(result.error)
  return result
}
const message=(e:unknown)=>e instanceof Error?e.message:'Operation failed'
const stamp=()=>new Date().toLocaleTimeString()
type Week={retained?:number,root?:string,state:string,start:string,end?:string,extensions:string[],folders:Record<string,Record<string,number>>,saved:number}
function Weekly({reader}:{reader:boolean}){
 const [w,set]=useState<Week>()
 const [error,fail]=useState('')
 const [q,query]=useState('')
 const [notes,show]=useState<Note[]>([])
 const [note,open]=useState<{text:string,path:string}|null>(null)
 const [busy,lock]=useState(false)
 const [more,setMore]=useState(false)
 const target={database:'theophysics_corpus',root:w?.root||'H:\\Obsidian'}
 async function refresh(){
  try{set(await call('weekly',{river:true}));fail('')}catch(e){fail(message(e))}
 }
 async function search(value:string,append=false){
  lock(true);open(null);query(value)
  try{const result=await call('wholeVault',{river:true,query:value,offset:append?notes.length:0});show(append?[...notes,...result.notes]:result.notes);setMore(result.more);fail(result.notes.length?'':'No matching indexed files.')}catch(e){fail(message(e))}finally{lock(false)}
 }
 useEffect(()=>{void refresh()},[])
 useEffect(()=>{if(w?.state==='running'){const t=setTimeout(refresh,20000);return ()=>clearTimeout(t)}},[w])
 function sum(...keys:string[]){return Object.values(w?.folders||{}).reduce((a,r)=>a+keys.reduce((b,k)=>b+(r[k]||0),0),0)}
 return <section className="v-panel" aria-label="Weekly sync">
 <div className="v-title"><h2>Weekly research sync</h2><button onClick={refresh}>Refresh status</button></div>
 <p>theophysics_corpus · Sundays at 10 AM Central · Runs on HP while signed in. Missing files are retained.</p>
 {error&&<p role="alert">{error}</p>}
 {w&&<>
 <div className="v-grid">{Object.entries({'Obsidian text files':w.saved,'Added':sum('new'),'Updated':sum('updated'),'Held back':sum('screened','encoding','large','older','retry')}).map(([k,v])=><div key={k}><small>{k}</small><strong>{v.toLocaleString()}</strong></div>)}</div>
 <p>{w.end?'Finished':'Started'} {new Date(w.end||w.start).toLocaleString()} · {w.state} · {w.extensions.join(', ')} · {sum('same').toLocaleString()} unchanged · {w.retained||0} missing</p>
 <details><summary>Folder results and exclusions</summary>
 <p>{sum('screened')} possible credentials · {sum('encoding')} unreadable as UTF-8 text · {sum('large')} over 16 MiB · {sum('older')} older than database · {sum('retry')} read errors</p>
 {Object.entries(w.folders).map(([name,r])=><div className="v-line" key={name}>
 {reader?<button disabled={busy} onClick={()=>search(name==='(root)'?'':name+'/')}>{name}</button>:<b>{name}</b>}
 <span>{r.error||((r.found||0).toLocaleString()+' found · '+((r.new||0)+(r.updated||0))+' saved this run · '+((r.screened||0)+(r.encoding||0)+(r.large||0)+(r.retry||0)+(r.older||0))+' held back')}</span></div>)}
 </details>
 </>}
 {reader?<><form className="v-line" onSubmit={e=>{e.preventDefault();void search(q)}}>
 <input aria-label="Search all Obsidian" placeholder="Path or exact phrase anywhere in Obsidian" value={q} onChange={e=>{query(e.target.value);setMore(false)}}/>
 <button disabled={busy}>Search corpus</button></form>
 <small>All indexed Obsidian folders · path matches first, then text. Other formats are searchable by filename. Results expand during the initial scan.</small>
 {!!notes.length&&<div className="v-reader"><div>{notes.map(n=><button key={n.path} disabled={busy} onClick={async()=>{
 if(n.kind&&n.kind!=='text'){open({path:n.path,text:'Indexed by path only · '+n.kind});return}lock(true);try{open({...await call('note',{...target,path:n.path}),path:n.path})}catch(e){fail(message(e))}finally{lock(false)}
 }}>{n.path}{n.snippet&&<small style={{display:"block",whiteSpace:"normal"}}>{n.snippet}</small>}</button>)}{more&&<button disabled={busy} onClick={()=>void search(q,true)}>Show more</button>}</div><article>{note?<><h2>{note.path}</h2><pre>{note.text}</pre></>:'Select a note to read it.'}</article></div>}</>:<Link to="/vault">Search saved notes →</Link>}
 </section>
}
export default function Vault(){
  const route=useLocation().pathname
  const home=route==='/vault'
  const settings=route==='/settings'
  const prototype=route.startsWith('/prototype')
  const [opts,setOpts]=useState<{roots:string[],databases:string[];registry?:{total:number;md:number;lean:number;locations:number;last:string}}>({roots:[],databases:[]})
  const [target,setTarget]=useState<Target|null>(null)
  const [setup,setSetup]=useState(false)
  const [minutes,setMinutes]=useState(Number(localStorage.getItem('fis.interval')??30))
  const [plan,setPlan]=useState<Plan|null>(null)
  const [busy,setBusy]=useState('Starting vault service')
  const [status,setStatus]=useState('')
  const [error,setError]=useState('')
  const [defer,setDefer]=useState(false)
  const [notes,setNotes]=useState<Note[]>([])
  const [note,setNote]=useState<{text:string;sha:string;path:string}|null>(null)
  const [query,setQuery]=useState('')
  const lock=useRef(false)
  const reg=opts.registry
  const count=plan?plan.added+plan.updated:0
  async function run(title:string,fn:()=>Promise<void>){
    if(lock.current)return
    lock.current=true;setBusy(title);setError('')
    try {await fn()} catch(e){setError(message(e))}
    finally {lock.current=false;setBusy('')}
  }
  async function list(t:Target,q=''){
    const result=await call('list',{...t,query:q})
    setNotes(result.notes)
  }
  async function check(t:Target,q=query){
    await run('Comparing vault with PostgreSQL',async()=>{
      setPlan(null);setStatus('');setDefer(false)
      const p:Plan=await call('check',t)
      setPlan(p);setStatus('Checked at '+stamp())
      await list(t,q)
    })
  }
  useEffect(()=>{
    let mounted=true
    call('options').then(o=>{
      if(!mounted)return
      setOpts(o)
      const saved=JSON.parse(localStorage.getItem(key)||'null')
      if(saved && o.roots.includes(saved.root) && o.databases.includes(saved.database)){
        setTarget(saved); void check(saved)
      }else{setSetup(true);setBusy('')}
    }).catch(e=>{setError(message(e));setBusy('')})
    return ()=>{mounted=false}
  },[])
  useEffect(()=>{
    if(!target || setup || !minutes)return
    const timer=setInterval(()=>{if(!lock.current && (!count || defer))void check(target)},minutes*60000)
    return ()=>clearInterval(timer)
  },[target,setup,count,defer,query,minutes])
  useEffect(()=>{
    if(!plan || !count)return
    const timeout=setTimeout(()=>{if(!lock.current){setPlan(null);setStatus('Review expired. Check again.')}},900000)
    return ()=>clearTimeout(timeout)
  },[plan,count])
  async function approve(){
    if(!target || !plan || !count)return
    await run('Saving approved changes',async()=>{
      const result=await call('approve',{...target,id:plan.id})
      setStatus(result.saved.toLocaleString()+' saved at '+stamp())
      setPlan({...plan,added:0,updated:0,paths:[],existing:true})
      setNote(null);setQuery('');await list(target)
    })
  }
  return <section className="vault" aria-label="Research vault">
    {home && <div className="v-title"><div><small>THEOPHYSICS  /  RESEARCH</small>
      <h1>Research vault</h1></div>
      <Link to="/settings"><Settings2 size={16}/>Sync settings</Link></div>}
    {prototype && <div className="v-line"><Link to="/vault">← Research vault</Link>
      <span>Prototype view · Sample data and simulated actions</span></div>}
    {error && <p role="alert" className="v-error">{error} {!target && <button onClick={()=>location.reload()}>Retry</button>}</p>}
    {home && opts.roots.length>0 && <section className="v-reg">
      <div className="v-line"><h2>Corpus registry</h2><span>theophysics_corpus · Separate from vault uploads</span></div>
      {reg?<><div className="v-grid">
        {Object.entries({'Unique files':reg.total,'Markdown':reg.md,'Lean sources':reg.lean,'File locations':reg.locations}).map(([k,v])=>
          <div key={k}><small>{k}</small><strong>{v.toLocaleString()}</strong></div>)}
      </div>
      <div className="v-bar" aria-hidden="true"><i style={{width:100*reg.md/(reg.total||1)+'%'}}/><i style={{width:100*reg.lean/(reg.total||1)+'%'}}/></div>
      <p>Markdown · Lean · Other formats {reg.last && ' / Latest file first seen '+new Date(reg.last).toLocaleDateString()}</p></>:
        <p>Registry unavailable. Check the workspace connection and reload for current counts.</p>}
    </section>}
    {settings && <><small>FILE INTELLIGENCE HUB</small><h1>Connections &amp; sync</h1>
      <section className="v-panel"><h2>Definitions &amp; evidence</h2><p>H:\Obsidian\Definitions · Read-only source notes</p>
      <p>Web research sends your submitted search phrase to Free Dictionary, Wikipedia and Crossref. Local drafts stay on HP.</p>
      <Link to="/">Open definitions and statistics ↗</Link></section>
      <p>PostgreSQL workspace · D:\GitHub\POSTGRES_WORKSPACE · Credentials stay on HP.</p>
      {reg && <p>Research registry · {reg.total.toLocaleString()} unique files in theophysics_corpus</p>}
      {!reg && !busy && <p>Research registry unavailable</p>}</>}
    {(settings||home)&&<Weekly reader={home}/>}
    {((setup && home) || settings) && opts.roots.length>0 && <form className="v-panel" onSubmit={e=>{
      e.preventDefault()
      const t=Object.fromEntries(new FormData(e.currentTarget)) as Target
      const interval=Number(new FormData(e.currentTarget).get('minutes'))
      localStorage.setItem('fis.interval',String(interval));setMinutes(interval)
      localStorage.setItem(key,JSON.stringify({root:t.root,database:t.database}))
      setSetup(false);setTarget(t);setNote(null);setNotes([]);setQuery('');void check(t,'')
    }}>
      <h2>Optional manual upload</h2>
      <p>Separate from the weekly job. Check another folder on opening FIS and approve each manual Markdown upload.</p>
      <div className="v-line">
        <label>Obsidian folder<select name="root" defaultValue={target?.root}>{opts.roots.map(r=><option key={r}>{r}</option>)}</select></label>
        <label>PostgreSQL database<select name="database" defaultValue={target?.database}>{opts.databases.map(d=><option key={d}>{d}</option>)}</select></label>
        <label>Repeat while open<select name="minutes" defaultValue={minutes}><option value="0">Startup only</option><option value="15">15 minutes</option><option value="30">30 minutes</option><option value="60">Hourly</option></select></label>
        <button className="v-gold" disabled={!!busy}>Save and check</button>
      </div>
      <p>Includes nested Markdown folders. Skips dot folders, links, non-UTF-8 files and notes over 16 MiB. No source edits or database deletions.</p>
    </form>}
    {!setup && (home||settings||!!count||!!busy) && <div className="v-line">
      <span role="status">{busy?<><RefreshCw size={15} className="animate-spin"/> {busy}…</>:status}</span>
      {target && <span>{target.root} → {target.database}</span>}
      {target && <button disabled={!!busy} onClick={()=>check(target)}>Check now</button>}
    </div>}
    {(home||settings) && !setup && plan && <div className="v-grid">
      {Object.entries({'Markdown files':plan.checked,'New notes':plan.added,'Changed notes':plan.updated,'Skipped':plan.skipped,'Missing · retained':plan.missing}).map(([k,v])=>
      <div key={k}><small>{k}</small><strong>{v.toLocaleString()}</strong></div>)}
    </div>}

    {!setup && plan && count>0 && (defer?<button onClick={()=>setDefer(false)}>Review {count} pending notes</button>:
      <section className="v-panel v-review">
        <h2>Save {count.toLocaleString()} notes to PostgreSQL?</h2>
        <p>{plan.added} new · {plan.updated} changed · Full Markdown and paths from {target?.root}</p>
        <p>{plan.host} / {target?.database} / public.research_vault_notes {plan.existing?'':' · New table'}</p>
        <details><summary>Review included paths</summary><pre>{plan.paths.join('\n')}</pre></details>
        <div className="v-line"><button className="v-gold" disabled={!!busy} onClick={approve}>Approve and save</button>
          <button disabled={!!busy} onClick={()=>setDefer(true)}>Not now</button>
          <span>Approval expires after 15 minutes. Check again to refresh.</span></div>
      </section>)}
    {home && !setup && target && <section className="v-panel">
      <h2><Database size={18}/> Saved notes</h2>
      <p>Latest 100 matches in PostgreSQL, including retained copies. Search by folder or filename.</p>
      <form className="v-line" onSubmit={e=>{e.preventDefault();void run('Searching',()=>list(target,query))}}>
        <input aria-label="Search saved notes" placeholder="Search note paths" value={query} onChange={e=>setQuery(e.target.value)}/>
        <button disabled={!!busy}><Search size={15}/> Search</button>
      </form>
      <div className="v-reader">
        <div>{notes.length===0 && <p>{busy?'Loading…':'No saved notes to show.'}</p>}
        {notes.map(n=><button key={n.path} disabled={!!busy} aria-pressed={note?.path===n.path}
          onClick={()=>run('Reading saved note',async()=>setNote({...await call('note',{...target,path:n.path}),path:n.path}))}>
          <FileText size={14}/><span>{n.path}<small>{n.snippet}</small><small>{new Date(n.time).toLocaleString()}</small></span></button>)}</div>
        <article>{note?<><h2>{note.path}</h2><small>SHA-256 · {note.sha}</small><pre>{note.text}</pre></>:<p>Select a saved note to read its source and verify its version.</p>}</article>
      </div>
    </section>}
    {home && <Link to="/prototype">View the original dashboard prototype →</Link>}
  </section>
}
