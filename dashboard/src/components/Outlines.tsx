import {useEffect,useState,useRef} from 'react'
import './Outlines.css'
type Format={deep?:boolean;name:string;source:string;headings:string[];providers:string[];query:string;scope:string;aliases:string;before:number;after:number}
type Library={defaults:Format[];docs:{name:string;status:string;path:string;preview:string;size:number}[];versions:{id:number;body:string;name:string;created:string}[];runs:{id:number;phase:string;created:string;fmt:number}[];scopes:string[]}
type Clip={id:number;kind:string;section:number;body:string;source:string;url:string;lead:string;tail:string;keep:number;a:number|null;b:number|null}
type Result={run:{id:number;phase:string;approved:number;fmt:number;stats:{files:number;skipped:number;mentions:number;matched:number;web:Record<string,number|string>}};format:Format;summary:{section:number;n:number;k:number}[];items:Clip[];count:number;page:number}
const initial:Format={name:'Story first',source:'',headings:[],query:'{term}',aliases:'',providers:[],before:1,after:1,scope:'Definitions + Glossary'}
async function api(action:string,params:object={}){
 const r=await fetch('/__vault',{method:'POST',headers:{'Content-Type':'application/json','X-FIS-Vault':'1'},body:JSON.stringify({river:true,outline:true,action,...params})})
 if(!r.ok)throw Error('Research service unavailable')
 const res=await r.json()
 if(res.error)throw Error(res.error)
 return res
}
function WindowSize({label,n,change}:{label:string;n:number;change:(n:number)=>void}){
 return <label>{label}<input aria-label={label} type="number" min={0} max={10} value={n} onChange={e=>change(Math.min(10,Math.max(0,Math.floor(Number(e.target.value)))))}/></label>
}
function Candidate({item,fmt,save}:{item:Clip;fmt:Format;save:(x:Clip)=>void}){
 const [x,set]=useState(item)
 const b=x.b??fmt.before,a=x.a??fmt.after
 const lead:string[]=JSON.parse(x.lead),tail:string[]=JSON.parse(x.tail)
 return <article className={item.keep?'kept':''}><small>{item.kind} · {item.url?<a href={item.url} target="_blank" rel="noreferrer">{item.source} ↗</a>:item.source}</small>
 <p className="excerpt">{b?lead.slice(-b).join(' '):''} <mark>{x.body}</mark> {tail.slice(0,a).join(' ')}</p>
 <div className="pick">
 {x.kind==='Passage'&&<><WindowSize label="Before" n={b} change={b=>set({...x,b})}/><WindowSize label="After" n={a} change={a=>set({...x,a})}/></>}
 <label>Place in<select value={x.section} onChange={e=>set({...x,section:Number(e.target.value)})}>{fmt.headings.map((h,i)=><option key={i} value={i}>{h}</option>)}</select></label>
 <button className="v-gold" onClick={()=>save({...x,keep:1,b,a})}>{item.keep?'Update selection':'Include'}</button>
 {item.keep>0&&<button onClick={()=>save({...x,keep:0,b,a})}>Remove</button>}
 </div></article>
}
export default function Outlines({term,onApproved}:{term:string;onApproved:()=>void}){
 const [lib,setLib]=useState<Library>()
 const [fmt,setFmt]=useState<Format>(initial)
 const [view,setView]=useState('Format')
 const [version,setVersion]=useState(0)
 const [rid,setRid]=useState(0)
 const [data,setData]=useState<Result>()
 const [kind,setKind]=useState('')
 const [sec,setSec]=useState(-1)
 const [search,setSearch]=useState('')
 const [page,setPage]=useState(0)
 const [message,say]=useState('')
 const [busy,lock]=useState(false)
 const [body,write]=useState('')
 const [revision,bump]=useState(0)
 const first=useRef(true)
 const reset=()=>{setPage(0);setSec(-1);setKind('');setSearch('')}
 const fail=(e:unknown)=>say(e instanceof Error?e.message:'Operation failed')
 async function refresh(){
    const x:Library=await api('library',{term})
    setLib(x)
    if(first.current){
      first.current=false
      const editing=sessionStorage.getItem('fis.unsavedOutline.'+term)
      if(editing){setFmt(JSON.parse(editing));say('Restored unsaved changes');return}
      const saved=x.versions.find(v=>v.id===Number(localStorage.getItem('fis.format')))
      if(saved){setVersion(saved.id);setFmt(JSON.parse(saved.body))}
      else setFmt({...initial,...x.defaults[0]})
    }
 }
 useEffect(()=>{void refresh().catch(fail)},[])
 useEffect(()=>{
   if(!rid||view!=='Review')return
   let current=true,timer=0
   async function get(){
    try{
      const res:Result=await api('results',{rid,kind,sectionFilter:sec,search,page})
      if(!current)return
      setData(res)
      if(['Starting','Collecting','Scanning'].includes(res.run.phase))timer=window.setTimeout(get,2500)
    }catch(e){if(current)fail(e)}
   }
   timer=window.setTimeout(get,180)
   return ()=>{current=false;clearTimeout(timer)}
 },[rid,view,kind,sec,search,page,revision])
 function edit(changes:Partial<Format>){sessionStorage.setItem('fis.unsavedOutline.'+term,JSON.stringify({...fmt,...changes}));setFmt({...fmt,...changes});setVersion(0);say('Unsaved changes')}
 async function act(fn:()=>Promise<void>){
   if(busy)return
   lock(true);say('')
   try{await fn()}catch(e){fail(e)}finally{lock(false)}
 }
 function open(id:number){setData(undefined);reset();setRid(id);setView('Review');bump(x=>x+1)}
 function save(run:boolean){void act(async()=>{
    const id=(run&&version)||(await api('saveFormat',{format:fmt})).id
    sessionStorage.removeItem('fis.unsavedOutline.'+term);setVersion(id);localStorage.setItem('fis.format',String(id))
    say('Saved version #'+id)
    if(run){const job=await api('collect',{term,fmt:id,web:!!fmt.providers.length});open(job.id)}
    await refresh()
 })}
 function preview(){void act(async()=>{
    const key='fis.preview.'+rid
    const saved=sessionStorage.getItem(key)
    write(saved??(await api('preview',{rid})).body);setView('Preview')
 })}
 const stats=data?.run.stats
 const ready=data?.run.phase==='Ready'
 const picked=data?.summary.reduce((sum,r)=>sum+r.k,0)||0
 const update=(i:number,delta:number)=>{
    const headings=[...fmt.headings];const [value]=headings.splice(i,1)
    if(delta)headings.splice(i+delta,0,value)
    edit({headings})
 }
 return <section className="outlines">
 <h2>{term} · Research outline</h2>
 <div className="v-line"><button aria-pressed={view==='Format'} onClick={()=>{setView('Format');void refresh().catch(fail)}}>Format</button>
 <select aria-label="Research runs" value={rid} onChange={e=>{if(e.target.value!=='0')open(Number(e.target.value))}}>
 <option value={0}>Previous runs for {term}</option>{lib?.runs.map(r=><option key={r.id} value={r.id}>Run {r.id} · Format #{r.fmt} · {r.created.replace('T',' ')}</option>)}</select>
 {!!rid&&<button onClick={()=>open(rid)}>Review</button>}</div>
 {message&&<p role="status">{message}</p>}
 {view==='Format'&&lib&&<>
 {lib.runs.length>0&&<div className="v-line"><button className="v-gold" onClick={()=>open(lib.runs[0].id)}>Review latest run ↗</button><span>{lib.runs[0].created.replace('T',' ')}</span></div>}
 {lib.docs.length>0&&<details><summary>{lib.docs.length} original Glossary notes · Compare sources</summary>
 {lib.docs.map(d=><article key={d.name}><a href={'obsidian://open?path='+encodeURIComponent(d.path)}>{d.name} ↗</a> · {d.status}
 <pre>{d.preview}{d.size>1800?'…':''}</pre></article>)}</details>}
 <div className="v-line"><label>Start from<select aria-label="Start from" value="" onChange={e=>{
 const value=e.target.value
 if(!value)return
 if(sessionStorage.getItem('fis.unsavedOutline.'+term)&&!confirm('Replace these unsaved changes with the selected outline?'))return
 sessionStorage.removeItem('fis.unsavedOutline.'+term)
 if(value.startsWith('v')){const v=lib.versions.find(v=>v.id===Number(value.slice(1)))!;setFmt(JSON.parse(v.body));setVersion(v.id);say('Loaded version #'+v.id)}
 else {setVersion(0);setFmt({...initial,...lib.defaults[Number(value)]});say('Source outline loaded')}
 }}><option value="">Choose an outline…</option>
 <optgroup label="Saved versions">{lib.versions.map(v=><option key={v.id} value={'v'+v.id}>#{v.id} · {v.name}</option>)}</optgroup>
 <optgroup label="Source outlines">{lib.defaults.map((d,i)=><option key={i} value={i}>{d.name} ({d.headings.length})</option>)}</optgroup>
 </select></label>
 <label>Format name<input value={fmt.name} onChange={e=>edit({name:e.target.value})}/></label></div>
 <details><summary>Research links for {term}</summary>
 <div className="v-line">{Object.entries({'Stanford Encyclopedia':'https://plato.stanford.edu/search/searcher.py?query=','IEP':'https://iep.utm.edu/?s=','arXiv':'https://arxiv.org/search/?searchtype=all&query=','Google Scholar':'https://scholar.google.com/scholar?q=','JSTOR':'https://www.jstor.org/action/doBasicSearch?Query='}).map(([title,base])=><a key={title} href={base+encodeURIComponent(term)} target="_blank" rel="noreferrer">{title} ↗</a>)}</div></details>
 <p>{fmt.source} · {version?'Saved #'+version:'Save a new version to keep the earlier layout.'}</p>
 <h3>Sections in reading order</h3>
 {fmt.headings.map((h,i)=><div key={i} className="section-row"><small>{i+1}</small><input aria-label={'Section '+(i+1)} value={h} onChange={e=>edit({headings:fmt.headings.map((s,j)=>j===i?e.target.value:s)})}/>
 <button disabled={!i} title="Move up" onClick={()=>update(i,-1)}>↑</button><button disabled={i===fmt.headings.length-1} title="Move down" onClick={()=>update(i,1)}>↓</button>
 <button title="Remove section" onClick={()=>update(i,0)}>×</button></div>)}
 <button disabled={fmt.headings.length>=60} onClick={()=>edit({headings:[...fmt.headings,'']})}>+ Add section</button>

 <h3>Collect material</h3>
 <div className="pick"><label>Search Markdown<select value={fmt.scope} onChange={e=>edit({scope:e.target.value})}>{lib.scopes.map(s=><option key={s}>{s}</option>)}</select></label>
 <WindowSize label="Sentences before" n={fmt.before} change={before=>edit({before})}/><WindowSize label="Sentences after" n={fmt.after} change={after=>edit({after})}/></div>
 <p>Whole words and phrases, ignoring case. Matches in the same sentence share a card. Adjust each excerpt separately. Dot folders, links and files over 16 MiB are skipped.</p>
 <label>Additional spellings or aliases, separated by |<input value={fmt.aliases} onChange={e=>edit({aliases:e.target.value})}/></label>
 <h3>Public sources</h3>
 <div className="providers">{['Free Dictionary','Wikipedia','Crossref'].map(p=><label key={p}><input type="checkbox" checked={fmt.providers.includes(p)} onChange={e=>edit({providers:e.target.checked?[...fmt.providers,p]:fmt.providers.filter(x=>x!==p)})}/> {p}</label>)}</div>
 {!!fmt.providers.length&&<><label>Reusable search query<input maxLength={180} value={fmt.query} onChange={e=>edit({query:e.target.value})}/></label><p>“{fmt.query.replaceAll('{term}',term).slice(0,180)}” goes to the selected services when you run. Use {'{term}'} for the selected name.</p></>}
 {fmt.providers.includes('Crossref')&&<label><input type="checkbox" checked={!!fmt.deep} onChange={e=>edit({deep:e.target.checked})}/> Also search Crossref for each section. Sends the query and each heading ({fmt.headings.length} more searches). Results are literature leads only.</label>}
 <p>Runs store excerpts on HP. Candidates are grouped by heading and keywords. You choose what belongs in the draft.</p>
 <div className="v-line">{[false,true].map(run=><button className={run?'v-gold':''} key={String(run)} disabled={busy||!fmt.name.trim()||!fmt.headings.length||fmt.headings.some(x=>!x.trim())||!!fmt.providers.length&&!fmt.query.trim()} onClick={()=>save(run)}>{run?(version?'Run saved format':'Save & run research'):'Save as new version'}</button>)}</div>
 </>}
 {view==='Review'&&!data&&<p>Loading research…</p>}
 {view==='Review'&&data&&<>
 <h3>{data.format.name} · #{data.run.fmt} · {data.run.phase}</h3>
 <p>Run #{rid} · {data.format.scope} · {stats?.files||0} Markdown files · {stats?.matched||0} matched · {stats?.mentions||0} mentions · {stats?.skipped||0} skipped</p>
 {Object.entries(stats?.web||{}).map(([name,n])=><small key={name}>{name} · {n}</small>)}
 {!ready&&!data.run.approved&&['Starting','Collecting','Scanning'].includes(data.run.phase)&&<button onClick={()=>act(async()=>{await api('cancel',{rid});bump(x=>x+1)})}>Cancel run</button>}
 <p>{data.summary.length} of {data.format.headings.length} sections have possible material. Counts include suggestions, not verified evidence.</p>
 <div className="v-line"><button disabled={(!ready&&!data.run.approved)||busy} className="v-gold" onClick={preview}>{data.run.approved?'View approved version':'Preview & approve'} · {picked} selected</button>
 <button onClick={()=>{setKind('Selected');setSec(-1);setPage(0);setSearch('')}}>Selected only</button></div>
 <div className="pick"><label>Section<select aria-label="Section" value={sec} onChange={e=>{setSec(Number(e.target.value));setPage(0)}}>
 <option value={-1}>All sections</option>{data.format.headings.map((s,i)=>{const item=data.summary.find(r=>r.section===i);return <option key={i} value={i}>{s} · {item?item.k+' of '+item.n:'Open'}</option>})}</select></label>
 <label>Source<select aria-label="Source" value={kind} onChange={e=>{setKind(e.target.value);setPage(0)}}><option value="">All sources</option>{['Source','Passage','Web','Selected'].map(k=><option key={k}>{k}</option>)}</select></label></div>
 <input aria-label="Filter findings" placeholder="Filter by path, citation or text" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}}/>
 <div className="v-line"><button disabled={!data.page} onClick={()=>setPage(data.page-1)}>Previous</button><span>{data.count?data.page*10+1:0}–{Math.min(data.count,data.page*10+10)} of {data.count}</span><button disabled={data.count<=(data.page+1)*10} onClick={()=>setPage(data.page+1)}>Next</button></div>
 {data.count===0&&<p>No matching material here. Change the filters or leave this section open for your own wording.</p>}
 <fieldset disabled={busy||!ready}>{data.items.map(x=><Candidate key={x.id+'-'+x.keep} item={x} fmt={data.format} save={item=>act(async()=>{
 if(sessionStorage.getItem('fis.preview.'+rid)&&!confirm('Rebuild preview from selections? This replaces your manual preview edits.'))return
 const result=await api('choose',{rid,id:item.id,keep:item.keep,b:item.b,a:item.a,section:item.section,kind,sectionFilter:sec,search,page:data.page})
 setData(result);sessionStorage.removeItem('fis.preview.'+rid);say('Selection saved. Preview will reflect the new selection.')
 })}/>)}</fieldset>
 </>}
 {view==='Preview'&&data&&<>
 <p>{data.run.approved?'Approved local version #'+data.run.approved:'Edit the assembled Markdown below. Approval saves a local draft in the Draft tab. Your vault is unchanged.'}</p>
 <textarea aria-label="Assembled definition" readOnly={!!data.run.approved} value={body} onChange={e=>{write(e.target.value);sessionStorage.setItem('fis.preview.'+rid,e.target.value)}}/>
 <div className="v-line">
 {!data.run.approved&&<button className="v-gold" disabled={busy||!body.trim()||body.length>220000} onClick={()=>act(async()=>{
 const saved=await api('approve',{rid,body});setData({...data,run:{...data.run,approved:saved.id}});sessionStorage.removeItem('fis.preview.'+rid);say('Approved and saved in Draft · #'+saved.id);onApproved()
 })}>Approve & save version</button>}
 <button onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['# '+term+'\n\n'+body],{type:'text/markdown'}));a.download=term+' - research.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}}>Download Markdown</button>
 </div>{body.length>220000&&<p>Shorten to 220,000 characters to save locally, or download the full Markdown.</p>}
 </>}
 </section>
}
