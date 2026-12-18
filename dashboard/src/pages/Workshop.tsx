import {useState,useEffect,useRef} from 'react'
import {Link,useParams} from 'react-router'
import {ArrowUpRight,Folder,FileText,ArrowLeft,Search} from 'lucide-react'
import FullReview from './FullReview'
import './Workshop.css'

type Data=Record<string,any>
const tools=[
 ['scanner','Paper Scanner','Find terms, missing definitions and links across papers.','Read'],
 ['linker','Auto-Linker','Select terms and preview Obsidian links.','Read'],
 ['statistics','Paper statistics','Count words, sections, equations and more.','Read'],
 ['readability','Readability','Check reading level and dense sentences.','Read'],
 ['phrases','Phrase explorer','Find recurring phrases and patterns.','Read'],
 ['notes','Tags & tasks','Collect tags and open checkboxes by line.','Read'],
 ['grader','Paper Grader','Inspect the rubric and recommended revisions.','Review'],
 ['claims','Claim finder','Locate assertions and evidence cues.','Review'],
 ['citations','Citation audit','Inventory references and citation markers.','Review'],
 ['academic','Academic structure','Check sections and theory references.','Review'],
 ['argument','Argument & flow','Compare claim markers, evidence and transitions.','Review'],
 ['links','Link analysis','Explore wiki targets and link patterns.','Review'],
 ['theory','Theophysics metrics','Inspect framework vocabulary and variable signals.','Explore'],
 ['math','Math Translator','Search the historical equation and speech cache.','Explore'],
 ['atlas','Logic Atlas','Search thinking systems, limits and sources.','Explore'],
 ['books','Classification & templates','Inspect classification, Fruits and Truth sheets.','Explore'],
 ['prompts','Paper projections','Prepare source-numbered prompts offline.','Produce'],
 ['narrate','Narration','Clean the manuscript and listen locally.','Produce'],
 ['page','Reading page','Preview a standalone HTML reading copy.','Produce'],
 ['inventory','App directory','See how each .APP folder is used.','Produce']
]
async function call(tool:string,args:Data={}){
 const r=await fetch('/__vault',{method:'POST',headers:{'Content-Type':'application/json','X-FIS-Vault':'1'},body:JSON.stringify({...args,action:"paper",tool,paper:true,river:true})})
 if(!r.ok)throw Error('Paper service unavailable')
 const v=await r.json()
 if(v.error)throw Error(v.error)
 return v
}
const format=(x:unknown)=>typeof x==='number'?x.toLocaleString(undefined,{maximumFractionDigits:3}):String(x??'—')
const label=(k:string)=>k.replaceAll('_',' ')
const err=(e:unknown)=>e instanceof Error?e.message:'Request failed'
function download(name:string,value:string){
 const u=URL.createObjectURL(new Blob([value],{type:'application/octet-stream'}))
 const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)
}
function Metrics({data}:{data:Data}){
 return <div className="pw-metrics">{Object.entries(data).filter(([k,v])=>k!=='file'&&v!==''&&v!=null).map(([k,v])=><div key={k}><small>{label(k)}</small><b>{format(v)}</b></div>)}</div>
}
function Rows({data}:{data:Data[]}){
 return data.length?<>{data.map((r,i)=><article key={i}>{Object.entries(r).filter(([,v])=>v!==''&&v!=null).map(([k,v])=><div key={k}><b>{label(k)}</b> {format(v)}</div>)}</article>)}</>:<p>No matching records in this paper.</p>
}
function filter(d:Data,pattern:RegExp){return Object.fromEntries(Object.entries(d).filter(([k])=>pattern.test(k)))}
function Result({id,d}:{id:string;d:Data}){
 switch(id){
 case 'statistics':return <Metrics data={d.metrics}/>
 case 'readability':return <><Metrics data={filter(d.metrics,/flesch|reading_|gunning|coleman|automated|sentence_words_mean|passive_candidate_ratio/)}/><h3>Longest sentences by character count</h3>{d.sentences.map((s:Data)=><article key={s.sentence_index}><small>Sentence {s.sentence_index} · {s.word_count} words</small>{s.text}</article>)}</>
 case 'grader':return <><h3>Automated rubric</h3>{d.rubric.map((r:Data)=><div key={r.dimension} className="pw-grade"><span>{r.dimension}</span><progress value={r.automated_score} max={100}/><b>{r.automated_score}</b><small>{r.evidence_basis}</small></div>)}<h3>Revision checklist</h3><Rows data={d.issues}/></>
 case 'claims':return <Rows data={d.claims}/>
 case 'citations':return <><p>These are detected references. Verify each source before citing.</p><Rows data={d.sources}/></>
 case 'academic':return <Metrics data={d.academic}/>
 case 'argument':return <Metrics data={{...d.signals.argument,...d.signals.flow,...d.signals.density}}/>
 case 'theory':return <><p>Keyword frequencies and estimates from the original scorer. No claim, equation or publication status is verified by these scores.</p><Metrics data={filter(d.theory,/^(?!ckg_tier|chi_status|wk_status)/)}/></>
 case 'phrases':return <><p>Frequent word pairs and triples after removing common words.</p><div className="pw-tags">{d.phrases.map((p:string)=><span key={p}>{p}</span>)}</div></>
 case 'links':return <><Metrics data={d.signals.links}/><Rows data={d.wiki.map(([target,count]:[string,number])=>({target,count}))}/></>
 default:return null
 }
}
function Picker({open}:{open:(name:string,text:string)=>void}){
 const [root,setRoot]=useState('Definitions')
 const [path,setPath]=useState('')
 const [data,setData]=useState<Data>({})
 const [status,say]=useState('')
 const [q,search]=useState('')
 const [busy,lock]=useState(false)
 useEffect(()=>{
   let live=true
   setData({});search('');say('Reading folder…')
   call('browse',{root,path}).then(x=>{if(live){setData(x);say('')}}).catch(e=>{if(live)say(err(e))})
   return ()=>{live=false}
 },[root,path])
 const join=(s:string)=>[path,s].filter(Boolean).join('/')
 async function choose(name:string){
   lock(true)
   try{const paper=await call('browse',{root,path:join(name)});open(paper.name,paper.text)}catch(e){say(err(e))}finally{lock(false)}
 }
 return <section><div className="v-line">
 <select aria-label="Paper root" value={root} onChange={e=>{setRoot(e.target.value);setPath('')}}>{['Definitions','Glossary','Working papers','MIM','Obsidian'].map(s=><option key={s}>{s}</option>)}</select>
 <button disabled={!path||busy} onClick={()=>setPath(path.split('/').slice(0,-1).join('/'))}>Up</button>
 <input placeholder="Filter this folder" value={q} onChange={e=>search(e.target.value)}/></div>
 <small>{root} / {path}</small> <a href={root==="Obsidian"&&path?"/series/index.html?folder="+encodeURIComponent(path):"/series/index.html"}>Register or grade a series · folder exclusions ↗</a>
 <div className="pw-files">{data.items?.filter((x:Data)=>x.name.toLowerCase().includes(q.toLowerCase())).map((x:Data)=><button key={x.name} disabled={busy} onClick={()=>x.dir?setPath(join(x.name)):choose(x.name)}>{x.dir?<Folder size={15}/>:<FileText size={15}/>}{x.name}</button>)}</div>
 <button disabled={busy||!data.items} onClick={async()=>{lock(true);say('Scanning…');try{const r=await call('batch',{root,path});setData({...data,...r});say('')}catch(e){say(err(e))}finally{lock(false)}}}>Scan this folder</button>
 <p>{status||'Up to 50 direct Markdown or text files, 600 KB each. Select a paper to open its results.'}</p>
 {data.rows&&<><p>{data.rows.length} of {data.total} files analyzed · {data.skipped} skipped</p>
 <div className="pw-scroll"><table><thead><tr>{['Paper','Words','Grade level','Terms','Gaps','Citations'].map(s=><th key={s}>{s}</th>)}</tr></thead><tbody>{data.rows.map((r:Data)=><tr key={r.name}><td><button onClick={()=>choose(r.name)}>{r.name}</button></td>{['words','grade','terms','gaps','citations'].map(k=><td key={k}>{format(r[k])}</td>)}</tr>)}</tbody></table></div></>}
 </section>
}

function Linker({d,text,name}:{d:Data;text:string;name:string}){
 const [chosen,set]=useState<Record<string,string>>({})
 const [all,toggle]=useState(false)
 const [q,search]=useState('')
 const [review,preview]=useState(false)
 const [ignored,skip]=useState<string[]>(()=>JSON.parse(localStorage.getItem('fis.ignore')||'[]'))
 const show=d.links.filter((v:Data)=>v.term.includes(q.toLowerCase())&&!ignored.includes(v.term))
 function update(term:string,value:string){set({...chosen,[term]:value});preview(false)}
 function ignore(terms:string[]){skip(terms);localStorage.setItem('fis.ignore',JSON.stringify(terms));preview(false)}
 const edits:{start:number;end:number;target:string}[]=[]
 for(const v of d.links){
  const target=chosen[v.term]
  if(!target||ignored.includes(v.term))continue
  for(const [start,end] of all?v.spans:v.spans.slice(0,1))edits.push({start,end,target})
 }
 let body='',last=0
 for(const {start,end,target} of edits.sort((a,b)=>a.start-b.start)){
   body+=text.slice(last,start)+'[['+target+'|'+text.slice(start,end)+']]';last=end
 }
 body+=text.slice(last)
 return <>
 <p>Choose targets below. Existing links, fenced code, headings and front matter are skipped. Review the result for unusual Markdown.</p>
 <div className="v-line"><input value={q} onChange={e=>search(e.target.value)} placeholder="Filter candidate terms"/>
 <label><input type="checkbox" checked={all} onChange={e=>{toggle(e.target.checked);preview(false)}}/> Every occurrence</label></div>
 <div className="v-line">
 <button onClick={()=>{set({...chosen,...Object.fromEntries(show.filter((x:Data)=>x.targets.length===1).map((x:Data)=>[x.term,x.targets[0]]))});preview(false)}}>Select unique targets</button>
 <button onClick={()=>{set({});preview(false)}}>Clear</button>
 {ignored.length>0&&<button onClick={()=>ignore([])}>Reset ignored ({ignored.length})</button>}
 </div>
 <div className="pw-choices">{show.map((v:Data)=><article key={v.term}><b>{v.term}</b> · {v.spans.length} matches<p>{v.sample}</p>
 <div className="v-line"><select aria-label={'Target for '+v.term} value={chosen[v.term]||''} onChange={e=>update(v.term,e.target.value)}>
 <option value="">Skip this term</option>{v.targets.map((s:string)=><option key={s} value={s}>{s}</option>)}</select>
 <button onClick={()=>ignore([...ignored,v.term])}>Ignore on HP</button></div></article>)}</div>
 <div className="v-line"><button disabled={!edits.length} className="v-gold" onClick={()=>preview(true)}>Preview {edits.length} links</button>
 {review&&<button onClick={()=>download(name.replace(/\.(txt|md)$/i,'')+' - linked.md',body)}>Approve & download copy</button>}</div>
 {review&&<pre>{body}</pre>}
 </>
}
function Narrate({script,name}:{script:string;name:string}){
 const [status,say]=useState('')
 useEffect(()=>()=>window.speechSynthesis?.cancel(),[])
 function speak(){
  const synth=window.speechSynthesis
  const voice=synth?.getVoices().find(v=>v.localService&&v.lang.startsWith('en'))
  if(!voice){say('No local English voice available. Download the narration text instead.');return}
  synth.cancel()
  for(const part of script.match(/[\s\S]{1,700}(?:\s|$)/g)||[]){
   const u=new SpeechSynthesisUtterance(part);u.voice=voice;u.onerror=()=>say('Playback interrupted');synth.speak(u)
  }
 }
 return <><div className="v-line"><button onClick={speak}>Read aloud</button><button onClick={()=>window.speechSynthesis?.cancel()}>Stop</button><button onClick={()=>download(name+'.txt',script)}>Download script</button></div><p>{status||'Local browser voices only. Check equations before narration.'}</p><pre>{script}</pre></>
}
function Output({id,d,name,text,code,setCode,sheet,setSheet}:{id:string;d:Data;name:string;text:string;code:string;setCode:(s:string)=>void;sheet:string;setSheet:(s:string)=>void}){
 const [q,search]=useState('')
 if(id==='linker')return <Linker d={d} text={text} name={name}/>
 if(id==='scanner')return <>
  <Metrics data={{'Glossary matches':d.links.length,'Possible missing terms':d.gaps.length,'Wiki targets':d.wiki.length}}/>
  <p>Unmatched wiki targets, bold phrases and capitalized names are suggestions. Some may be ordinary names or aliases.</p>
  <div className="v-line"><Link to="/papers/linker">Review Auto-Linker suggestions →</Link>
  <button onClick={()=>download(name+'-gaps.txt',d.gaps.map(([s,n]:[string,number])=>s+' · '+n).join('\n'))}>Export gaps</button></div>
  <div className="pw-tags">{d.gaps.map(([s,n]:[string,number])=><Link to={'/?term='+encodeURIComponent(s)} key={s}>{s} · {n}</Link>)}</div></>
 if(id==='notes'){
   const tags=[...new Set(text.match(/(?<!\w)#[\p{L}][\p{L}\d_/-]*/gu)||[])]
   const tasks=text.split('\n').flatMap((s,i)=>/^\s*[-*] \[ \]/.test(s)?[{line:i+1,task:s}]:[])
   return <><h3>Inline tags · {tags.length}</h3><div className="pw-tags">{tags.map(tag=><span key={tag}>{tag}</span>)}</div><h3>Open tasks · {tasks.length}</h3><Rows data={tasks}/></>
 }
 if(id==='page')return <><button onClick={()=>download(name+'.html',d.page)}>Download HTML</button><iframe title="Reading page" sandbox="" srcDoc={d.page}/></>
 if(id==='narrate')return <Narrate script={d.script} name={name}/>
 if(id==='prompts')return <><select aria-label="Projection" value={code} onChange={e=>setCode(e.target.value)}>{Object.keys(d.tasks).map(k=><option key={k} value={k}>{d.tasks[k]}</option>)}</select><div className="v-line"><button onClick={()=>download(code+'.txt',d.prompt)}>Download numbered prompt</button></div><pre>{d.prompt}</pre></>
 if(id==='inventory')return <Rows data={d.rows}/>
 if(id==='books')return <><select aria-label="Sheet" value={sheet||d.names[0]} onChange={e=>setSheet(e.target.value)}>{d.names.map((s:string)=><option key={s}>{s}</option>)}</select><p>First 100 rows and 18 columns. Cached values only.</p><div className="pw-scroll"><table><tbody>{d.rows.map((r:string[],i:number)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div></>
 if(id==='math'||id==='atlas'){
   const rows=d.rows.filter((v:Data)=>Object.values(v).join(' ').toLowerCase().includes(q.toLowerCase()))
   return <><p>{id==='math'?'Archived translations include retired expressions. Check the current canonical version before reuse.':'Catalog entries describe each method and its limits.'}</p>
    <input value={q} onChange={e=>search(e.target.value)} placeholder="Search reference entries"/>
    <p>{rows.length} results</p>
    {rows.map((v:Data,i:number)=><article key={i}><small>{v.category}</small><h3>{v.title}</h3><p>{v.body}</p><p>{v.note}</p>{/^https?:\/\//.test(v.url)&&<a target="_blank" rel="noreferrer" href={v.url}>Source ↗</a>}</article>)}</>
 }
 return <>{id==='grader'&&<FullReview docs={[{name,text}]}/>}<Result id={id} d={d}/></>
}

export default function Workshop(){
 const {tool=''}=useParams()
 const selected=tools.find(x=>x[0]===tool)
 const [paper,save]=useState<{name:string;text:string}>(()=>JSON.parse(sessionStorage.getItem('fis.paper')||'{"name":"","text":""}'))
 const [editing,edit]=useState(false)
 const [input,setInput]=useState('')
 const [resultState,setResult]=useState<{key:string,paper:typeof paper,value:Data}>()
 const d=resultState?.key===tool&&resultState?.paper===paper?resultState?.value:undefined
 const set=(value?:Data)=>setResult(value?{key:tool,paper,value}:undefined)
 const [status,say]=useState('')
 const [code,setCode]=useState('executive_summary')
 const [book,setBook]=useState('Classification')
 const [sheet,setSheet]=useState('')
 const [q,search]=useState('')
 const cache=useRef<Record<string,Promise<Data>|undefined>>({})
 const reference=['math','atlas','books','inventory'].includes(tool)
 function open(name:string,text:string){
   if(!text.trim()||new Blob([text]).size>600000){say('Choose a nonempty text file up to 600 KB.');return}
   const next={name,text}
   cache.current={};sessionStorage.setItem('fis.paper',JSON.stringify(next));save(next);edit(false);setInput('');say('')
 }
 useEffect(()=>{
   let current=true
   set(undefined);say('')
   if(!tool||(!paper.text&&!reference))return
   const load=(action:string)=>{
    const key=[action,code,book,sheet].join('|')
    if(!cache.current[key])cache.current[key]=call(action,{...paper,code,book,sheet}).catch(e=>{delete cache.current[key];throw e})
    return cache.current[key]!
   }
   const action=['scanner','linker'].includes(tool)?'scan':reference||['page','prompts','narrate'].includes(tool)?tool:'analysis'
   const result=tool==='notes'?Promise.resolve({}):tool==='links'?Promise.all([load('scan'),load('analysis')]).then(([a,b])=>({...a,...b})):load(action)
   result.then(v=>{if(current)set(v)}).catch(e=>{if(current)say(err(e))})
   return ()=>{current=false}
 },[tool,paper,code,book,sheet,reference])
 return <section className="vault pw">
 <div className="v-title"><div><small>THEOPHYSICS / PAPER INTELLIGENCE</small><h1>{selected?.[1]||'Paper tools'}</h1></div>
 {selected?<Link to="/papers"><ArrowLeft size={15}/> All tools</Link>:<div className="v-line"><Search size={15}/><input value={q} onChange={e=>search(e.target.value)} placeholder="Find a tool"/></div>}</div>
 {!reference&&<div className="v-panel">
 <div className="v-line"><Link to="/papers/intelligence">Paper Intelligence · Analyze a series or open previous runs →</Link></div>
 <div className="v-title"><b>{paper.name||'Choose a paper'}</b><button onClick={()=>edit(!editing)}>{editing?'Close picker':paper.text?'Change paper':'Open or paste'}</button></div>
 {paper.text&&<small>{paper.text.trim().split(/\s+/).length.toLocaleString()} whitespace-separated words · Current browser tab · Original unchanged</small>}
 {(editing||(!paper.text&&!!selected))&&<>
 <div className="v-line"><input type="file" accept=".md,.txt" onChange={async e=>{const file=e.target.files?.[0];if(file)open(file.name,await file.text())}}/>
 <button onClick={()=>open('Definition draft.md',sessionStorage.getItem('fis.editor')||'')}>Use definition draft</button></div>
 <details><summary>Paste text</summary><textarea placeholder="Paste your manuscript" value={input} onChange={e=>setInput(e.target.value)}/><button onClick={()=>open('Manuscript.md',input)}>Use text</button></details>
 </>}
 {(editing||tool==='scanner'||(!paper.text&&!!selected))&&<Picker open={open}/>}
 </div>}
 {status&&<p role="alert">{status}</p>}
 {!selected?['Read','Review','Explore','Produce'].map(group=>{
 const visible=tools.filter(x=>x[3]===group&&x.join(' ').toLowerCase().includes(q.toLowerCase()))
 return visible.length?<section key={group}><h2>{group}</h2><div className="pw-cards">{visible.map(([id,title,desc])=><Link key={id} to={'/papers/'+id}><ArrowUpRight size={16}/><b>{title}</b><p>{desc}</p></Link>)}</div></section>:null
 }):<>
 <div className="pw-shortcuts">{tools.map(([id,title])=><Link aria-current={tool===id?'page':undefined} key={id} to={'/papers/'+id}>{title}</Link>)}</div>
 <p>{selected[2]} {['Review','Explore'].includes(selected[3])?'Automated findings require human review.':''}</p>
 {tool==='books'&&<select aria-label="Workbook" value={book} onChange={e=>{setBook(e.target.value);setSheet('')}}>{['Classification','Fruits','Truth results','Truth workbench'].map(k=><option key={k}>{k}</option>)}</select>}
 {d?<div className="v-panel" key={tool+paper.name}>
 <Output id={tool} d={d} {...paper} code={code} setCode={setCode} sheet={sheet} setSheet={setSheet}/>
 <div className="v-line"><button onClick={()=>download(tool+'.json',JSON.stringify({paper:reference?null:paper.name,...d},null,2))}>Export results · JSON</button></div>
 </div>:!status&&(reference||paper.text)?<p>Loading local results…</p>:null}
 </>}
 </section>
}


export function MovePaper(){
 const [src,source]=useState('')
 const [dest,folder]=useState('')
 const [plan,setPlan]=useState<Data>()
 const [busy,lock]=useState(false)
 const [status,say]=useState('')
 async function run(confirm:boolean){
   lock(true);say('')
   try{
    if(!confirm)setPlan(await call('movePlan',{src,dest}))
    else{
      const result=await call('moveConfirm',{token:plan?.token,confirm:true})
      say('Moved to '+result.moved+'. The reverse paths are ready if you need to move it back.')
      source(result.src);folder(result.dest);setPlan(undefined)
    }
   }catch(e){say(err(e));setPlan(undefined)}finally{lock(false)}
 }
 return <section className="vault pw"><div className="v-panel">
 <h2>Move a working paper</h2>
 <p>Use paths relative to H:\Obsidian\ENGINE_ADJACENT. This moves one Markdown or text file. It does not update links or the historical inventory.</p>
 <div className="v-line">
 <label>Source file<input disabled={busy} value={src} onChange={e=>{source(e.target.value);setPlan(undefined)}} placeholder="Series\paper.md"/></label>
 <label>Existing destination folder<input disabled={busy} value={dest} onChange={e=>{folder(e.target.value);setPlan(undefined)}} placeholder="Series\Review"/></label>
 <button disabled={busy||!src.trim()||!dest.trim()} onClick={()=>run(false)}>Preview move</button></div>
 {plan&&<><pre>{plan.src} → {plan.target}</pre><div className="v-line"><button disabled={busy} onClick={()=>setPlan(undefined)}>Cancel</button><button className="v-gold" disabled={busy} onClick={()=>run(true)}>Confirm move</button></div></>}
 <p role="status">{status}</p><Link to="/prototype/folders">Original folder layout · Sample data</Link>
 </div></section>
}
