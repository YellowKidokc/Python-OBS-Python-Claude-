import {useState,useEffect} from 'react'
import {Link} from 'react-router'

type Doc={name:string,text:string}
type Pack={pages:{name:string,file:string,html:string}[],sheets:string[],run:string,bundle:string,excel:string,warnings:string[]}
async function get(mode:string,args:object={}){
 const r=await fetch('/__vault',{method:'POST',headers:{'Content-Type':'application/json','X-FIS-Vault':'1'},body:JSON.stringify({action:'intelligence',river:true,mode,...args})})
 if(!r.ok)throw Error('Report service unavailable.')
 const v=await r.json()
 if(v.error)throw Error(v.error)
 return v
}
function download(name:string,b64:string){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))]))
 a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
export default function FullReview({docs,series=false}:{docs:Doc[],series?:boolean}){
 const [pack,set]=useState<Pack>()
 const [busy,lock]=useState('')
 const [error,fail]=useState('')
 const [archives,list]=useState<string[]>([])
 const [archive,choose]=useState('')
 useEffect(()=>{get('originals').then(r=>{list(r.names);choose(r.names.includes('mim_academic_review_final')?'mim_academic_review_final':r.names[0]||'')}).catch(()=>fail('Original run folder unavailable. New reports can still be generated.'))},[])
 async function run(old:boolean){
  lock(old?'Preparing saved files…':'Building workbook and HTML reports locally…');fail('')
  try{
   if(old)download(archive+'.zip',(await get('original',{name:archive})).bundle)
   else set(await get('full',{docs}))
  }catch(e){fail(e instanceof Error?e.message:'Could not prepare reports.')}finally{lock('')}
 }
 return <section className="v-panel v-review">
 <small>EXCEL &amp; HTML / PAPER GRADER</small>
 <h2>Full academic review</h2>
 <p>One workbook for {docs.length===1?'this paper':docs.length+' papers'} with editable reviewer scores, findings, claims, sources, sentence statistics and Truth Engine details. Each paper also gets its own HTML report and JSON record.</p>
 <div className="v-line">
 <button className="v-gold" disabled={!!busy||!docs.length} onClick={()=>run(false)}>Generate full review</button>
 {!series&&<Link to="/papers/intelligence">Grade a series →</Link>}
 </div>
 <p>Uses submitted text only. No external calls or linked API records. Download results before leaving this page.</p>
 {busy&&<p role="status">{busy}</p>}{error&&<p role="alert">{error}</p>}
 {pack&&<>
 {pack.warnings.map((s,i)=><p role="alert" key={i}>{s}</p>)}
 <div className="v-line">
 <button onClick={()=>download('Academic-review-'+pack.run+'.xlsx',pack.excel)}>Download workbook · {pack.sheets.length} sheets</button>
 <button onClick={()=>download('Academic-review-'+pack.run+'.zip',pack.bundle)}>All reports · ZIP</button>
 </div>
 <details><summary>Workbook contents</summary><p>{pack.sheets.join(' · ')}</p></details>
 <div className="v-line">{pack.pages.map((p,i)=><button key={p.file} onClick={()=>download(p.file,p.html)}>HTML {i+1} · {p.name}</button>)}</div>
 <small>ZIP includes the workbook, individual HTML and JSON files, combined JSON and SHA-256 manifest.</small>
 </>}
 {!!archives.length&&<details><summary>Original Paper Grader runs ({archives.length})</summary>
 <div className="v-line"><label>Saved run<select value={archive} onChange={e=>choose(e.target.value)}>{archives.map(n=><option key={n}>{n}</option>)}</select></label>
 <button disabled={!!busy} onClick={()=>run(true)}>Download original files · ZIP</button></div></details>}
 </section>
}