import {useState,useEffect} from 'react'
import data from './atlasData'
import './Atlas.css'
type Entry={id:string,label:string,desc:string,type:string,domain:string,q:string,score:number}
type Edge={source:string,target:string,type:string}
const {nodes,edges}=data as {nodes:Entry[],edges:Edge[]}
const byId=new Map(nodes.map(n=>[n.id,n]))
const clean=(s:string)=>s.replace(/^\d+ [A-Z]+\d+(?:\.\d+)? /,'').replace(/([a-z])-([A-Z])/g,'$1 $2')
const topics=['Grace','Coherence','Information','Time','Consciousness','Entropy','Truth']
const questions=[
 ['What does it mean to exist?','ax_001','Foundations'],
 ['Why does information come first?','ax_003','Information'],
 ['How does the framework measure coherence?','ax_017','Measurement'],
 ['Where does grace enter the equations?','ax_081','Grace'],
 ['What could challenge the framework?','death','Falsification'],
 ['What evidence does the atlas cite?','evidence','Evidence']
]
const tools=[
 ['Global graph','Layouts, filters, PNG and JSON'],
 ['Worldviews','Compare interpretations'],
 ['Series spine','Trace steps and breaks'],
 ['Atom ledger','Browse claims and proofs'],
 ['Evidence','Inspect a local neighborhood'],
 ['Dossier','Examine a sample record']
]
function save(obj:unknown){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}))
 a.download='atlas-selection.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function glyph(){
 return <svg className="ta-mark" viewBox="0 0 200 140" aria-hidden="true">
 {[30,50,68].map(r=><circle key={r} cx="100" cy="70" r={r} stroke="#c7a865" strokeOpacity=".23" fill="none"/>)}
 <path d="M10 104L66 41 100 70 135 17 168 79 100 70 74 123 10 104M66 41L168 79" stroke="#91aaaa" fill="none"/>
 {[[10,104],[66,41],[100,70],[135,17],[168,79],[74,123]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r={i===2?8:4} fill={i%2?'#7aced1':'#edc075'}/>)}</svg>
}
export default function Atlas({offline=false}:{offline?:boolean}){
 const advanced=location.pathname.endsWith('/explorer')||location.pathname.endsWith('02_Explorer.html')
 const [raw,state]=useState(location.search)
 const params=new URLSearchParams(raw)
 const val=(k:string)=>params.get(k)||''
 const [term,type,q,domain,edge]=['s','type','q','domain','edge'].map(val)
 const focus=byId.get(val('id'))
 const tool=Number(val('tool'))||0
 useEffect(()=>{if(tool){const frame=document.getElementById('ta-frame');if(frame)window.scrollTo(0,Math.max(0,window.scrollY+frame.getBoundingClientRect().top-154))}},[tool])
 const page=Math.max(0,Number(val('page'))||0)
 const [input,edit]=useState(term)
 useEffect(()=>{const back=()=>{state(location.search);edit(new URLSearchParams(location.search).get('s')||'')};window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back)},[])
 function next(change:Record<string,string>,reset=false){
  const p=reset?new URLSearchParams():new URLSearchParams(raw)
  for(const [k,v] of Object.entries(change))v?p.set(k,v):p.delete(k)
  return p.size?'?'+p.toString():''
 }
 function go(change:Record<string,string>,reset=false){
  const url=next(change,reset)
  history.pushState(null,'',location.pathname+url)
  state(url);edit(new URLSearchParams(url).get('s')||'');window.scrollTo(0,0)
 }
 const other=(offline?(advanced?'01_Questions.html':'02_Explorer.html'):(advanced?'/graph':'/graph/explorer'))+next({tool:'',edge:'',domain:'',q:'',page:''})
 function topic(s:string){go({s},true)}
 const connections=focus?edges.filter(e=>e.source===focus.id||e.target===focus.id):[]
 const visible=connections.filter(e=>!edge||edge===e.type)
 const fields=[term,type,q,domain,edge].some(Boolean)
 const linked=new Set(edges.filter(e=>e.type===edge).flatMap(e=>[e.source,e.target]))
 const results=nodes.filter(n=>(!type||n.type===type)&&(!q||n.q===q)&&(!domain||n.domain===domain)&&(!edge||linked.has(n.id))&&term.toLowerCase().split(/\s+/).every(t=>(n.label+' '+n.desc+' '+n.id).toLowerCase().includes(t)))
 const select=(id:string)=>go({id,edge:'',tool:'',page:''})
 const more=(total:number,size:number)=><div className="ta-page"><button disabled={!page} onClick={()=>go({page:String(page-1)})}>← Previous</button><span>{page+1} / {Math.max(1,Math.ceil(total/size))}</span><button disabled={(page+1)*size>=total} onClick={()=>go({page:String(page+1)})}>Next →</button></div>
 const pick=(key:string,label:string,list:string[])=> <label>{label}<select value={val(key)} onChange={e=>go({[key]:e.target.value,page:'',id:key==='edge'?val('id'):''})}><option value="">All</option>
 {[...new Set(list)].sort().map(v=><option value={v} key={v}>{v.replaceAll('_',' ')}</option>)}</select></label>
 return <div className="ta">
 <header><button onClick={()=>go({},true)}><i/> THEOPHYSICS &nbsp; / &nbsp; ATLAS</button><a href={other}>{advanced?'← Reader':'Explorer ↗'}</a></header>
 {advanced&&<><h1>Atlas explorer</h1>
 <p>Choose a tool from the September 2026 research packet. These prototypes illustrate relationships and sample records. They do not establish proof or canon status.</p>
 <div className="ta-tools">{tools.map(([name,hint],i)=><button key={name} aria-pressed={tool===i+1} onClick={()=>go({tool:tool===i+1?'':String(i+1)})}><small>0{i+1}</small><b>{name}</b><span>{hint}</span></button>)}</div></>}
 {advanced&&tool>=1&&tool<=6&&Number.isInteger(tool)?<>
 <div className="ta-bar"><button onClick={()=>go({tool:''})}>← Explorer index</button><button onClick={()=>document.getElementById('ta-frame')?.requestFullscreen()}>Full screen ↗</button></div>
 <p>{tool===1?(focus?'Focused on '+focus.label+'. Reset filters to show the entire network.':'Full network · Select a node or filter by type, question and relationship.'):'Independent demonstration data · Selection in the reader is preserved separately.'}</p>
 <iframe key={tool} id="ta-frame" title={tools[tool-1][0]} sandbox="allow-scripts allow-downloads" src={(offline?'atlas/':'/atlas/')+'0'+tool+'.html'+(tool===1&&focus?'?id='+encodeURIComponent(focus.id):'')}/>
 </>:<>
 {!advanced&&!focus&&<div className="ta-hero"><div><h1>What would you like<br/>to explore?</h1><p>Choose a question or search for an idea.</p></div>{glyph()}</div>}
 {!focus&&<>
 <form onSubmit={e=>{e.preventDefault();go({s:input.trim(),page:''})}}><input aria-label="Search the atlas" value={input} onChange={e=>edit(e.target.value)} placeholder="Search concepts, descriptions or IDs"/><button>Search →</button></form>
 <div className="ta-tags">{topics.map(t=><button key={t} aria-pressed={term===t} onClick={()=>topic(t)}>{t}</button>)}</div>
 {advanced&&<div className="ta-select">{pick('type','Entry type',nodes.map(n=>n.type))}{pick('q','Question',nodes.map(n=>n.q))}{pick('domain','Domain',nodes.map(n=>n.domain))}{pick('edge','Relationship',edges.map(e=>e.type))}</div>}
 </>}
 {focus?<><div className="ta-bar"><button onClick={()=>go({id:'',edge:'',page:val('from'),from:''})}>← {fields?'Results':'Questions'}</button><button onClick={()=>go({},true)}>Start over</button></div>
 <article><small>{focus.type} · {focus.domain} · {focus.q.toUpperCase()}</small><h1>{clean(focus.label)}</h1>
 <p>{focus.desc||'No description in this snapshot.'}</p>
 <div className="ta-tags">{[...new Set((focus.label+' '+focus.desc).toLowerCase().match(/[a-z]{5,}/g)||[])].filter(k=>!['which','their','where','other','would','there','rather','least','thing','already','through','something'].includes(k)).slice(0,5).map(k=><button key={k} onClick={()=>topic(k)}>#{k}</button>)}</div>
 {advanced&&<p>Source ID · {focus.id}　 Recorded score · {focus.score}　 Source label · {focus.label}</p>}</article>
 <div className="ta-bar"><h2>Direct connections · {visible.length}</h2>
 {advanced&&<button onClick={()=>save({focus,edges:visible,nodes:nodes.filter(n=>visible.some(e=>[e.source,e.target].includes(n.id)))})}>Export JSON</button>}</div>
 {advanced&&pick('edge','Relationship',connections.map(e=>e.type))}
 <div className="ta-tree">{visible.slice(page*6,page*6+6).map((e,i)=>{
 const out=focus.id===e.source
 const n=byId.get(out?e.target:e.source)!
 return <button key={i} onClick={()=>select(n.id)}><small>{out?'→':'←'} {e.type.replaceAll('_',' ')}</small><b>{clean(n.label)}</b><span>↗</span></button>
 })}</div>
 {!visible.length&&<p>No direct links in this selection.</p>}
 {visible.length>6&&more(visible.length,6)}
 <p>→ From this entry　 ← To this entry</p>
 {!offline&&<a href={'/?term='+encodeURIComponent(clean(focus.label))}>Look up in Definitions ↗</a>}
 </>:fields||advanced?<><div className="ta-bar"><h2>{results.length} entries</h2>
 {advanced&&<button onClick={()=>{const ids=new Set(results.map(n=>n.id));save({nodes:results,edges:edges.filter(e=>ids.has(e.source)&&ids.has(e.target)&&(!edge||e.type===edge))})}}>Export selection</button>}
 <button onClick={()=>go({},true)}>Clear all</button></div>
 {!results.length&&<p>Try fewer words or clear the filters.</p>}
 <div className="ta-list">{results.slice(page*10,page*10+10).map(n=><button key={n.id} onClick={()=>go({id:n.id,page:'',from:String(page)})}><small>{n.type}</small><b>{clean(n.label)}</b><span>→</span></button>)}</div>
 {results.length>10&&more(results.length,10)}
 </>:<><h2>Starting questions</h2><div className="ta-list">{questions.map(([title,key,category])=><button key={key} onClick={()=>byId.has(key)?select(key):go({type:key},true)}><small>{category}</small><b>{title}</b><span>→</span></button>)}</div></>}
 </>}
 <footer>September 2026 snapshot　·　{nodes.length} entries　·　{edges.length} candidate links</footer>
 </div>
}