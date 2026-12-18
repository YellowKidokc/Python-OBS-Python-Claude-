import Outlines from './Outlines'
import {useEffect,useRef,useState} from 'react'
import {Link} from 'react-router'
import {BookOpen,Globe,BarChart3,Download,Search} from 'lucide-react'
import './Research.css'

type Term={glossary:boolean;term:string;locked:boolean;review:boolean;equation:boolean;fields:string}
type Index={documents:number;families:number;worded:number;terms:Term[];registry:number;review:number;equations:number;locked:number;audit:Record<string,number>;folder:string;saved:{id:number;term:string;created:string}[]}
type Detail={entries:{original:string;definition:string;section:string;law:string;physics:string;equation:string;status:string}[];status:string;parts:{name:string;value:string}[];text:string;source:string;roles:string[][]}
type Citation={title:string;body:string;url:string}
type Web={term:string;retrieved:string;sources:Record<string,Citation[]|null>}
async function request(action:string,args:object={}){
 const r=await fetch('/__vault',{method:'POST',headers:{'Content-Type':'application/json','X-FIS-Vault':'1'},body:JSON.stringify({river:true,research:true,action,...args})})
 if(!r.ok)throw Error('Research service unavailable')
 const result=await r.json()
 if(result.error)throw Error(result.error)
 return result
}
function error(e:unknown){return e instanceof Error?e.message:'Request failed'}
export default function Research(){
 const [data,setData]=useState<Index>()
 const [info,setInfo]=useState<Detail>()
 const [term,setTerm]=useState<string>(()=>new URLSearchParams(location.search).get('term')?.trim().slice(0,180)||'Grace')
 const [filter,setFilter]=useState('')
 const [kind,setKind]=useState('All terms')
 const [web,setWeb]=useState<Web>()
 const [tab,setTab]=useState('Definition')
 const [query,setQuery]=useState(term)
 const [loading,setLoading]=useState(false)
 const [status,setStatus]=useState('')
 const [draft,setDraft]=useState(()=>sessionStorage.getItem('fis.editor')||'')
 const [draftTerm,setDraftTerm]=useState(()=>sessionStorage.getItem('fis.editorTitle')||term)
 useEffect(()=>{sessionStorage.setItem('fis.editor',draft);sessionStorage.setItem('fis.editorTitle',draftTerm)},[draft,draftTerm])
 const [saving,setSaving]=useState(false)
 const [notice,setNotice]=useState('')
 const token=useRef(0)
 async function reload(){
  setStatus('Reading the Definitions vault…')
  try{setData(await request('index'));setStatus('')}catch(e){setStatus(error(e))}
 }
 useEffect(()=>{void reload()},[])
 useEffect(()=>{
  let current=true
  setInfo(undefined)
  request('detail',{term}).then(d=>{if(current)setInfo(d)}).catch(e=>{if(current)setStatus(error(e))})
  return ()=>{current=false}
 },[term])
 function select(t:string){
   if(t!==term){
    token.current++;setLoading(false);setWeb(undefined);setTerm(t);setQuery(t)
    if(!draft)setDraftTerm(t)
   }
   setTab(tab==='Research builder'||data?.terms.some(v=>v.term===t&&v.glossary&&!v.locked&&!v.review)?'Research builder':'Definition')
 }
 function append(s:string){
  setDraft(old=>old?old+'\n\n'+s:s)
  setNotice('Added to draft · '+draftTerm)
 }
 const matches=(data?.terms||[]).filter(t=>{
   const q=filter.trim().toLowerCase()
   return (kind==='All terms'||(kind==='Registry'&&t.locked)||(kind==='Glossary folder'&&t.glossary)||(kind==='Review notes'&&t.review)||(kind==='Equations'&&t.equation)) &&
    (t.term+' '+t.fields).toLowerCase().includes(q)
 }).sort((a,b)=>!filter.trim()?Number(a.term===term)*-1+Number(b.term===term)||Number(!a.locked&&!a.review)-Number(!b.locked&&!b.review):Number(b.term.toLowerCase().startsWith(filter.toLowerCase()))-Number(a.term.toLowerCase().startsWith(filter.toLowerCase())))
 const total=Object.values(data?.audit||{}).reduce((a,b)=>a+b,0)
 async function search(){
  if(!query.trim())return
  const id=++token.current
  setLoading(true);setStatus('');setWeb(undefined)
  try{const result=await request('web',{term:query.trim()});if(id===token.current)setWeb(result)}
  catch(e){if(id===token.current)setStatus(error(e))}
  finally{if(id===token.current)setLoading(false)}
 }
 function download(){
  const url=URL.createObjectURL(new Blob(['# '+draftTerm+' — Working draft\n\n'+draft],{type:'text/markdown'}))
  const a=document.createElement('a');a.href=url;a.download=draftTerm.replace(/[^\p{L}\p{N} -]/gu,'_')+' - draft.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 return <section className="vault research">
 <div className="v-title"><div><small>THEOPHYSICS / RESEARCH</small><h1>Definitions &amp; evidence</h1></div>
 <div className="v-line"><Link to="/papers">Paper tools ↗</Link><Link to="/vault">Saved papers ↗</Link><Link to="/settings">Connections ↗</Link><button onClick={()=>location.reload()}>Refresh</button></div></div>
 {status&&<p role="status">{status}</p>}
 <div className="v-grid">{[
  ['Registry terms',data?.registry,'Registry'],['Registry rows',data?.locked,'Registry'],['Entries with equations',data?.equations,'Equations'],['Review notes',data?.review,'Review notes']
 ].map(([title,n,k])=><button className="metric" key={title} onClick={()=>{setFilter('');setKind(String(k));setTab('Statistics')}}><small>{title}</small><strong>{n??'—'}</strong></button>)}</div>
 <div className="research-body"><aside>
 <input aria-label="Search definitions" placeholder="Term, law or physics…" value={filter} onChange={e=>setFilter(e.target.value)}/>
 <select aria-label="Filter terms" value={kind} onChange={e=>setKind(e.target.value)}>{['All terms','Glossary folder','Registry','Review notes','Equations'].map(x=><option key={x}>{x}</option>)}</select>
 <small>{matches.length} matching names</small>
 <div className="term-list">{matches.map(t=><button key={t.term} aria-pressed={t.term===term} onClick={()=>select(t.term)}>{t.term}<span>{t.equation?'ƒ':''}</span></button>)}</div>
 </aside>
 <div className="reading"><div className="r-tabs">{['Definition','Web research','Statistics','Research builder','Draft'].map((x,i)=><button key={x} aria-pressed={tab===x} onClick={()=>setTab(x)}>{[<BookOpen size={15}/>,<Globe size={15}/>,<BarChart3 size={15}/>][i]}{x}{x==='Draft'&&draft?' •':''}</button>)}</div>
 {notice&&<p role="status">{notice}</p>}
 {tab==='Research builder'&&<Outlines key={term} term={term} onApproved={()=>{void reload()}}/>}
 {tab==='Definition'&&<>
 <div className="v-title"><h2>{term}</h2><button onClick={()=>setTab('Research builder')}>Build from outline</button><button className="v-gold" onClick={()=>{setQuery(term);setTab('Web research')}}>Compare on the web</button></div>
 {!info&&<p>Reading local sources…</p>}
 {info?.entries.map((e,i)=><article key={i}>
 <small>{e.status} · {e.section}</small>
 <div className="meaning">{e.definition||e.original||'No definition text recorded'}</div>
 {e.equation&&<pre className="equation">{e.equation}</pre>}
 {e.definition&&e.original&&<details><summary>Original glossary row</summary><p>{e.original}</p></details>}
 <div className="v-line"><span>{[e.law,e.physics].filter(Boolean).join(' · ')}</span>
 <button onClick={()=>append('## '+term+' · '+e.section+'\n'+(e.definition||e.original||'')+'\n'+e.equation+'\n\nSources — glossary_registry.json and SPIRITUAL_TERMS_COMPLETE_GLOSSARY.md · '+e.status)}>Add to draft</button></div></article>)}
 {info?.roles.map((row,i)=><article key={i}><small>CANONICAL DEFINITIONS LOCKED · {row[0]}</small><p>{row[1]}</p><p>Required anchors · {row[2]}</p><p>Forbidden drift · {row[3]}</p></article>)}
 {info?.text&&<article><small>REVIEW NOTE · {info.status}</small>
 {info.parts.map(part=><p key={part.name}><b>{part.name}</b> {part.value}</p>)}
 <details open={!info.parts.length}><summary>Source note</summary><pre>{info.text}</pre></details>
 <p>{info.source}</p>
 <button onClick={()=>append('## '+term+' · Review material\n'+(info.parts.map(p=>p.name+' — '+p.value).join('\n')||info.text)+'\n\nSource — '+info.source)}>Add review to draft</button></article>}
 {info&&!info.entries.length&&<p>No matching locked glossary key. Review wording remains separate.</p>}
 </>}

 {tab==='Web research'&&<>
 <form className="v-line" onSubmit={e=>{e.preventDefault();void search()}}>
 <input aria-label="Web query" maxLength={180} value={query} onChange={e=>setQuery(e.target.value)}/>
 <button className="v-gold" disabled={loading||!query.trim()}><Search size={16}/>{loading?'Searching…':'Search web'}</button></form>
 <p>Only this query goes to Free Dictionary, Wikipedia and Crossref when you search. No notes are sent.</p>
 <div className="compare"><div><small>YOUR GLOSSARY · {term}</small>
 {info?.entries.map((r,i)=><p key={i}>{r.definition||r.original||'No wording recorded'}</p>)}
 {!info?.entries.length&&<p>{info?.parts[0]?.value||'No matching entry.'}</p>}</div>
 <div>{web&&<small>WEB SOURCES · {web.term} · {web.retrieved}</small>}
 {!web&&!loading&&<p>Search any phrase, including a term outside your glossary.</p>}
 {web&&Object.entries(web.sources).map(([provider,list])=><section key={provider}>
 <h3>{provider}</h3>
 {provider==='Crossref'&&<p>Bibliographic matches. Check the papers before citing.</p>}
 {!list?<p>Service unavailable. Retry this search.</p>:!list.length?<p>No matches.</p>:list.map((r,i)=><article key={i}>
 <a target="_blank" rel="noreferrer" href={r.url}>{r.title} ↗</a><p>{r.body}</p>
 <button onClick={()=>append('### '+provider+' — '+r.title+'\n'+r.body+'\n'+r.url+'\nRetrieved '+web.retrieved)}>Add citation to draft</button>
 </article>)}</section>)}</div></div>
 </>}
 {tab==='Statistics'&&data&&<>
 <h2>Predicate review</h2><p>{total} proposed decisions in the predicate audit. These describe review suggestions, not approval or proof.</p>
 {Object.entries(data.audit).map(([name,n])=><div className="audit-row" key={name}><span>{name}</span><div><i style={{width:100*n/total+'%'}}/></div><b>{n} · {Math.round(100*n/total)}%</b></div>)}
 <article><h3>Definition coverage</h3>
 <p>{data.documents} Markdown notes in Glossary · {data.families} filename groups. Original and _Canonical copies remain separate sources.</p>
 <p>{data.registry} distinct glossary keys contain {data.locked} rows marked LOCKED by the registry. {data.worded} contain definition text and {data.equations} include equations. The registry label does not establish mathematical verification. Summary rows are excluded.</p>
 <p>{data.review} individual ST notes in {data.folder}. {data.terms.filter(t=>t.review&&t.locked).length} names also match a glossary key exactly, ignoring case. Different wordings and aliases may refer to the same concept.</p>
 <p>Sources · glossary_registry.json and 05 Predicate audit.md</p></article>
 <Link to="/vault">View PostgreSQL corpus statistics ↗</Link>
 </>}
 {tab==='Draft'&&<>
 <h2>Working definition</h2><p>Save a separate local version on HP. Locked entries and Obsidian notes stay unchanged.</p>
 <input aria-label="Draft title" maxLength={180} value={draftTerm} onChange={e=>setDraftTerm(e.target.value)}/>
 <textarea aria-label="Draft Markdown" placeholder="Write a definition or add material from the other tabs…" value={draft} onChange={e=>{setDraft(e.target.value);setNotice('')}}/>
 <div className="v-line"><button disabled={saving||!draft.trim()||!draftTerm.trim()} className="v-gold" onClick={async()=>{
  setSaving(true)
  try{await request('draft',{term:draftTerm,body:draft});setNotice('Saved locally on HP');await reload()}
  catch(e){setNotice(error(e))}finally{setSaving(false)}
 }}>Save version</button><button disabled={!draft} onClick={download}><Download size={16}/>Markdown</button>
 <button onClick={()=>{if(!draft||confirm('Clear the editor? Unsaved text will be lost.')){setDraft('');setDraftTerm(term);setNotice('')}}}>New draft</button>
 </div>
 <h3>Saved versions</h3>
 {data?.saved.map(s=><button className="version" key={s.id} onClick={async()=>{
  if(draft&&!confirm('Load this version in place of the current editor text?'))return
  try{const r=await request('draft',{id:s.id});setDraft(r.body);setDraftTerm(r.term);setNotice('Loaded local version')}catch(e){setNotice(error(e))}
 }}>{s.term} · {new Date(s.created).toLocaleString()}</button>)}
 </>}
 </div></div></section>
}
