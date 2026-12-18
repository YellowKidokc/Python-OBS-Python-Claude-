import Inventory from './Inventory'
import { useRef, useState } from 'react'
import './LocalFiles.css'

type Results = {terms:[string,number][], links:string[], tags:{type:string,content:string}[]}
const label = (file:File) => file.webkitRelativePath || file.name

export default function LocalFiles(){
  const [files,setFiles]=useState<File[]>([])
  const [selection,setSelection]=useState({id:0,count:0})
  const [query,setQuery]=useState('')
  const [page,setPage]=useState(0)
  const [active,setActive]=useState<File>()
  const [preview,setPreview]=useState('')
  const [result,setResult]=useState<Results>()
  const [status,setStatus]=useState('')
  const version=useRef(0)
  function choose(list:FileList|null){
    if(!list?.length)return
    version.current++
    setActive(undefined);setResult(undefined);setPreview('');setStatus('')
    const count=list.length
    setSelection(prev=>({id:prev.id+1,count}))
    setFiles(Array.from(list).filter(f=>!label(f).split('/').some(p=>p.startsWith('.')))
      .sort((a,b)=>label(a).localeCompare(label(b))))
    setPage(0);setQuery('')
  }
  async function open(file:File){
    const id=++version.current
    setActive(file);setResult(undefined);setPreview('')
    if(!/\.(md|markdown|txt|lean|csv|json|py|html?)$/i.test(file.name)){
      setStatus('Preview unavailable for this file type.');return
    }
    setStatus('Reading…')
    try{
      const body=await file.slice(0,100000).text()
      if(id!==version.current)return
      setPreview(body);setStatus('Finding terms…')
      const response=await fetch('/__vault',{method:'POST',headers:{'Content-Type':'application/json','X-FIS-Vault':'1'},
        body:JSON.stringify({action:'inspectNote',text:body})})
      const data=await response.json()
      if(!response.ok||!data.terms)throw Error()
      if(id===version.current){setResult(data);setStatus('')}
    }catch{if(id===version.current)setStatus('Could not read or analyze this file. Check Python and reselect the folder.')}
  }
  const filtered=files.filter(f=>label(f).toLowerCase().includes(query.toLowerCase()))
  return <section className="localfiles">
    <small>FIS　 /　 LOCAL LIBRARY</small>
    <h1>File browser</h1>
    <p>Read only · Hidden names skipped · Selected text stays on this computer</p>
    <div className="lfbar">{['Choose folder','Open files'].map((title,i)=><label key={title}>{title}
      <input type="file" multiple {...(!i?{webkitdirectory:''}:{})} onChange={e=>{choose(e.target.files);e.target.value=''}}/>
    </label>)}
    <input aria-label="Search paths" placeholder="Filter by name, folder or extension" value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}}/></div>
    {selection.count>0&&<Inventory key={selection.id} files={files} open={open} skipped={selection.count-files.length}/>}
    <div className="lfgrid"><article>
      <div className="lfbar"><b>{filtered.length.toLocaleString()} files</b>
      <button disabled={!page} onClick={()=>setPage(page-1)}>Previous</button>
      <span>{page+1} / {Math.max(1,Math.ceil(filtered.length/50))}</span>
      <button disabled={(page+1)*50>=filtered.length} onClick={()=>setPage(page+1)}>Next</button></div>
      {filtered.slice(page*50,page*50+50).map((f,i)=><button className="lfrow" aria-pressed={active===f} key={i} onClick={()=>open(f)}>{label(f)}</button>)}
      {!filtered.length&&<p>{files.length?'No matches.':'Choose a folder to see its files and subfolders.'}</p>}
    </article><article>
      <h2>{active?.name||'Note inspector'}</h2>
      {!active&&<p>Select a text file to see its terms, wiki links, structured tags and source.</p>}
      {active&&<p>{active.size.toLocaleString()} bytes · {new Date(active.lastModified).toLocaleDateString()} {active.size>100000?'· First 100 KB only':''}</p>}
      <p role="status">{status}</p>
      {result&&<><h3>Suggested terms · top 40</h3>{result.terms.map(([term,count])=><span className="lfchip" key={term}>{term} × {count}</span>)}{!result.terms.length&&'None found'}
      <h3>Wiki links · up to 60</h3>{result.links.join(' · ')||'None found'}
      <h3>Structured tags · up to 50</h3>{result.tags.map((t,i)=><p key={i}>{t.type} — {t.content}</p>)}{!result.tags.length&&'None found'}</>}
      {preview&&<><h3>Source</h3><pre>{preview}</pre></>}
    </article></div>
  </section>
}

