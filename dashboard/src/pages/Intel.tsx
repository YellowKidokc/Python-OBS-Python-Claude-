import {useEffect,useState} from 'react'
import {Link} from 'react-router'
import FullReview from './FullReview'
import './Intel.css'

type Doc={name:string;text:string}
type Data=Record<string,any>
async function api(mode:string,params:Data={}){
 const res=await fetch('/__vault',{method:'POST',headers:{'Content-Type':'application/json','X-FIS-Vault':'1'},body:JSON.stringify({river:true,action:'intelligence',mode,...params})})
 if(!res.ok)throw Error('Paper service unavailable. Try a smaller series.')
 const d=await res.json()
 if(d.error)throw Error(d.error)
 return d
}
function save(name:string,body:BlobPart){
 const url=URL.createObjectURL(new Blob([body]))
 const a=document.createElement('a')
 a.href=url;a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),5000)
}
const show=(v:unknown)=>v==null||v===''?'—':typeof v==='number'?v.toLocaleString(undefined,{maximumFractionDigits:4}):typeof v==='object'?JSON.stringify(v):String(v)
const err=(e:unknown)=>e instanceof Error?e.message:'Request failed'
function Questions({doc,options}:{doc:Doc;options:Data}){
 const [direction,choose]=useState('FORWARD')
 const [prompt,preview]=useState('')
 const [answer,result]=useState('')
 const [busy,lock]=useState(false)
 const [error,fail]=useState('')
 async function request(send:boolean){
  lock(true);fail('')
  try{
   const d=await api('questions',{direction,text:doc.text.slice(0,6000),send,confirm:prompt})
   if(send)result(JSON.stringify(d.answer,null,2))
   else preview(d.prompt)
  }catch(e){fail(err(e))}finally{lock(false)}
 }
 return <section className="v-panel">
 <small>L4 / OPTIONAL EXTERNAL REVIEW</small><h2>Seven questions</h2>
 <p>Forward classifies the claim and evidence. Reverse challenges assumptions and proposes a counter-theory. Check suggested citations independently.</p>
 <div className="v-line"><label>Direction<select disabled={busy} value={direction} onChange={e=>{choose(e.target.value);preview('');result('');fail('')}}><option value="FORWARD">Forward</option><option value="REVERSE">Reverse</option></select></label>
 <button disabled={busy} onClick={()=>request(false)}>Preview 7Q prompt</button></div>
 {prompt&&<><p>{doc.name} · {doc.text.length>6000?'First 6,000 characters only':'Full text'} · Review the material below before sending. OpenAI API charges may apply.</p>
 <pre className="pi-scroll">{prompt}</pre>
 <div className="v-line"><button onClick={()=>save(direction+'-prompt.txt',prompt)}>Download prompt</button>
 {options.configured?<button disabled={busy} onClick={()=>request(true)}>{busy?'Waiting…':'Send to OpenAI · '+options.model}</button>:<span>OpenAI key unavailable in the dashboard process.</span>}</div></>}
 {error&&<p role="alert">{error}</p>}
 {answer&&<><pre>{answer}</pre><button onClick={()=>save(direction+'-review.json',answer)}>Download review</button></>}
 </section>
}
const labels=['Text analytics','Academic standard','Theophysics metrics','Archived 7Q','Entities & topics','Truth Engine','Graph metrics']
function Network({network,name,pick}:{network:Data;name:string;pick:(n:string)=>void}){
 const [min,set]=useState(1)
 const all=network.edges.filter((e:Data)=>e.source===name||e.target===name).sort((a:Data,b:Data)=>b.weight-a.weight)
 const edges=all.filter((e:Data)=>e.weight>=min)
 return <div className="v-panel"><small>L7 / KNOWLEDGE GRAPH</small><h2>Connections to {name}</h2><Link to="/graph" target="_blank" rel="noreferrer">Explore the concept atlas ↗</Link>
 <p>{network.nodes.length} papers · {network.edges.length} links · {network.stats.cluster_count} clusters. The original rules add weight for similar χ scores, matching variables or tiers when available, and topic overlap. A link can reflect score proximity alone.</p>
 {network.nodes.length>1?<><div className="v-line"><label>Minimum link weight <input type="number" min={1} max={100} value={min} onChange={e=>set(Math.max(1,Number(e.target.value)))}/></label><span>{edges.length} of {all.length} connections</span></div>
 <div className="pi-scroll">{edges.map((e:Data)=>{
 const other=e.source===name?e.target:e.source
 return <button key={other} className="pi-edge" onClick={()=>pick(other)}><span>{other}</span><meter value={e.weight} min={0} max={all[0].weight}/><b>{e.weight}</b></button>
 })}</div></>:<p>Add a second paper to see connections.</p>}</div>
}
function Report({report,docs,options}:{report:Data;docs:Doc[];options:Data}){
 const rows:Data[]=report.rows
 const [index,select]=useState(0)
 const row=rows[index]
 const [filter,find]=useState('')
 const stats=report.network.stats
 return <><div className="v-grid">
 {Object.entries({'Papers':rows.length,'Words':rows.reduce((n,r)=>n+Number(r.L1_word_count||0),0),'Graph links':stats.edge_count,'Clusters':stats.cluster_count}).map(([k,v])=><div key={k}><small>{k}</small><strong>{show(v)}</strong></div>)}</div>
 <div className="v-panel"><div className="v-title"><h2>{report.archived?'Archived analysis':'Series comparison'}</h2><div className="v-line">
 <button onClick={()=>save('Paper-intelligence.xlsx',Uint8Array.from(atob(report.excel),c=>c.charCodeAt(0)))}>Summary workbook</button>
 <button onClick={()=>save('Paper-intelligence.json',JSON.stringify({rows,graph:report.network},null,2))}>JSON</button>
 <button onClick={()=>save('Relationships.graphml',report.xml)}>GraphML</button></div></div>
 <p>Choose a paper to inspect its evidence. Scores measure language patterns. They cannot establish factual accuracy. {report.archived?'Graph recalculated from stored scores. Older runs use different scoring methods.':'7Q reviews download separately.'}</p>
 <div className="pi-scroll"><table><thead><tr>{['Paper','Words','Citations','χ','Entities','Evidence density','Coherence','Links'].map(x=><th key={x}>{x}</th>)}</tr></thead>
 <tbody>{rows.map((r,i)=><tr key={r.file}><td><button aria-pressed={index===i} onClick={()=>select(i)}>{r.file}</button></td>
 {['L1_word_count','L2_citation_count','L3_chi_score','L5_entity_count','L6_evidence_density','L6_coherence_score','L7_degree'].map(k=><td key={k}>{show(r[k])}</td>)}</tr>)}</tbody></table></div></div>
 <div className="v-panel"><small>PAPER {index+1} / {rows.length}</small><h2>{row.file}</h2>
 {Object.keys(row).filter(k=>k.endsWith('_error')&&row[k]).map(k=><p key={k} role="alert">{k} · {show(row[k])}</p>)}
 <div className="pi-pair">{['supported','risky'].map((k,i)=><section key={k}><small>{i?'CHECK THE SUPPORT':'EVIDENCE SIGNALS'}</small>
 {[1,2].map(n=>row['L6_top_'+k+'_'+n]&&<p key={n}>{row['L6_top_'+k+'_'+n]}</p>)}
 {!row['L6_top_'+k+'_1']&&<p>No excerpt returned.</p>}</section>)}</div>
 <div className="v-line"><input aria-label="Filter metrics" placeholder="Find a metric, e.g. fruit, grade, claim" value={filter} onChange={e=>find(e.target.value)}/></div>
 {labels.map((title,i)=>{
 const fields=Object.keys(row).filter(k=>k.startsWith('L'+(i+1)+'_')&&k.replaceAll('_',' ').toLowerCase().includes(filter.toLowerCase()))
 return fields.length?<details key={title+!!filter} open={!!filter}><summary>L{i+1} · {title} ({fields.length})</summary>
 {fields.map(k=><div className="pi-field" key={k}><span>{k.slice(3).replaceAll('_',' ')}</span><b>{show(row[k])}</b></div>)}</details>:null
 })}
 </div>
 {!report.archived&&<Questions key={index} doc={docs[index]} options={options}/>}
 <Network network={report.network} name={row.file} pick={n=>select(rows.findIndex(r=>r.file===n))}/>
 </>
}
export default function Intel(){
 const [options,setup]=useState<Data>({})
 const [docs,set]=useState<Doc[]>(()=>{const p=JSON.parse(sessionStorage.getItem('fis.paper')||'null');return p?.text?[p]:[]})
 const [busy,lock]=useState('')
 const [error,fail]=useState('')
 const [revision,revise]=useState(0)
 const [report,showReport]=useState<Data>()
 const [archive,choose]=useState('')
 useEffect(()=>{api('options').then(d=>{setup(d);choose(d.archives.at(-1)||'')}).catch(e=>fail(err(e)))},[])
 function change(next:Doc[]){revise(x=>x+1);set(next);showReport(undefined);fail('')}
 async function run(saved:boolean){
  lock(saved?'Opening saved analysis…':'Analyzing locally. Loading language models can take a minute…');fail('');showReport(undefined)
  try{showReport(await api(saved?'archive':'analyze',saved?{name:archive}:{docs}))}catch(e){fail(err(e))}finally{lock('')}
 }
 return <section className="vault pi v-reg">
 <div className="v-title"><div><small>THEOPHYSICS / SEVEN LAYERS</small><h1>Paper Intelligence</h1></div><Link to="/papers">All paper tools ↗</Link></div>
 <div className="v-panel v-review"><h2>Analyze a paper or series</h2>
 <p>Start with the paper open in this tab or add Markdown and text files. Up to 12 papers and 360,000 characters per run. Entity detection uses the first 40,000 characters per paper.</p>
 <div className="v-line"><input aria-label="Add papers" type="file" multiple accept=".md,.txt" disabled={!!busy} onChange={async e=>{
 const files=Array.from(e.target.files||[]);e.target.value=''
 if(!files.length)return
 if(docs.length+files.length>12||files.some(f=>f.size>1440000||!/[.](txt|md)$/i.test(f.name))){fail('Select up to 12 Markdown or text files within the size limit.');return}
 try{change([...docs,...await Promise.all(files.map(async f=>({name:f.name,text:await f.text()})))])}catch{fail('Could not open the selected files.')}
 }}/><Link to="/library">Choose from Research library ↗</Link><Link to="/papers/scanner">Open or paste a paper ↗</Link></div>
 {docs.map((d,i)=><div className="pi-file" key={i}><span>{d.name} · {d.text.length.toLocaleString()} characters</span><button disabled={!!busy} onClick={()=>change(docs.filter((_,j)=>j!==i))}>Remove</button></div>)}
 <div className="v-line"><button disabled={!docs.length||!!busy} className="v-gold" onClick={()=>run(false)}>Run local analysis</button><span>7Q requires separate approval. Download results before leaving this page.</span></div></div>
 <FullReview key={revision} docs={docs} series/>
 <div className="v-line"><label>Previous suite runs<select value={archive} disabled={!!busy} onChange={e=>choose(e.target.value)}>{options.archives?.map((n:string)=><option key={n}>{n}</option>)}</select></label><button disabled={!archive||!!busy} onClick={()=>run(true)}>Open archived run</button></div>
 {busy&&<p role="status">{busy}</p>}{error&&<p role="alert">{error}</p>}
 {report&&<Report report={report} options={options} docs={docs}/>}
 </section>
}