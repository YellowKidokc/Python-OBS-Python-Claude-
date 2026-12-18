import { useEffect, useMemo, useRef, useState } from 'react'

type Report = { groups: File[][], failures: File[], checked:number }
const path = (f:File) => f.webkitRelativePath || f.name
const format = (n:number) => n.toLocaleString()
const block = 4*1024*1024

// Compare the complete ordered sequence of block hashes, including the last partial block.
async function fingerprint(file:File, signal:AbortSignal) {
  const parts = [String(file.size)]
  for(let offset=0;offset<file.size;offset+=block){
    signal.throwIfAborted()
    const data = await file.slice(offset,offset+block).arrayBuffer()
    if(data.byteLength!==Math.min(block,file.size-offset)) throw Error('Incomplete read')
    const hash = await crypto.subtle.digest('SHA-256',data)
    parts.push(Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join(''))
  }
  return parts.join(':')
}

export default function Inventory({files,open,skipped}:{files:File[],open:(file:File)=>void,skipped:number}){
  const [excluded,setExcluded]=useState('')
  const [result,setResult]=useState<Report>()
  const [progress,setProgress]=useState<number>()
  const job=useRef<AbortController|null>(null)
  useEffect(()=>()=>job.current?.abort(),[])
  const summary=useMemo(()=>{
    const ignore=new Set(excluded.split(',').map(s=>s.trim().toLowerCase()).filter(Boolean))
    const sizes=new Map<number,File[]>()
    let bytes=0, omitted=0
    for(const file of files){
      bytes+=file.size
      if(path(file).split('/').slice(0,-1).some(name=>ignore.has(name.toLowerCase()))){omitted++;continue}
      if(!sizes.has(file.size))sizes.set(file.size,[])
      sizes.get(file.size)!.push(file)
    }
    return {bytes,omitted,candidates:Array.from(sizes.values()).filter(group=>group.length>1).flat()}
  },[files,excluded])

  async function scan(){
    const controller=new AbortController()
    job.current=controller
    setProgress(0);setResult(undefined)
    const matches=new Map<string,File[]>(), failures:File[]=[]
    let done=0, last=performance.now()
    for(const file of summary.candidates){
      try{
        const key=await fingerprint(file,controller.signal)
        if(!matches.has(key))matches.set(key,[])
        matches.get(key)!.push(file)
      }catch{failures.push(file)}
      if(controller.signal.aborted)return
      done++
      if(performance.now()-last>100){
        setProgress(done)
        await new Promise(resolve=>setTimeout(resolve,0))
        last=performance.now()
      }
    }
    if(controller.signal.aborted)return
    setResult({groups:Array.from(matches.values()).filter(group=>group.length>1),failures,checked:done-failures.length})
    setProgress(undefined)
  }
  function download(){
    const data={created:new Date().toISOString(),dotNamesSkipped:skipped,excludedFromComparison:excluded,
      inventory:files.map(f=>({path:path(f),bytes:f.size,modified:f.lastModified})),
      comparison:result?{method:'Size and ordered SHA-256 hashes of 4 MiB blocks',checked:result.checked,
        groups:result.groups.map(group=>group.map(path)),unreadable:result.failures.map(path)}:null}
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
    link.download='FIS-inventory.json';link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  }
  const total=summary.candidates.length
  return <div className="lfInventory">
    <b>Inventory · {format(files.length)} files · {format(summary.bytes)} bytes</b>
    <p>Entire selection · {format(skipped)} dot paths skipped · {format(summary.omitted)} excluded from comparison · {format(total)} same-size candidates</p>
    <div className="lfbar">
      <input aria-label="Exclude folder names" placeholder="Exclude folder names, comma separated" disabled={progress!==undefined}
        value={excluded} onChange={e=>{setExcluded(e.target.value);setResult(undefined)}}/>
      {progress===undefined?<button onClick={scan}>Find exact copies</button>:
        <button onClick={()=>{job.current?.abort();setProgress(undefined)}}>Cancel · {format(progress)} / {format(total)}</button>}
      <button disabled={progress!==undefined} onClick={download}>Export inventory</button>
    </div>
    {result&&<div role="status">
      <b>{result.groups.length} matching groups · {result.checked} compared · {result.failures.length} unreadable</b>
      {result.failures.length>0&&<details><summary>Could not compare</summary>{result.failures.map((f,i)=><p key={i}>{path(f)}</p>)}</details>}
      {result.groups.map((group,i)=><details key={i}><summary>{group.length} copies · {format(group[0].size)} bytes each · {group[0].name}</summary>
        {group.map((file,j)=><button className="lfrow" key={j} onClick={()=>open(file)}>{path(file)}</button>)}</details>)}
    </div>}
  </div>
}
