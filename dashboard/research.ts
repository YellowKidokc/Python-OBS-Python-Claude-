import {appendFile,mkdir} from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import {randomUUID} from 'node:crypto'
type RequestData={mode:string; query?:string; provider?:string; prompt?:string; approved?:boolean}
async function execute(req:RequestData){
  const key=process.env.DEEPSEEK_API_KEY
  if(req.mode==='status')return {configured:Boolean(key)}
  if(req.mode==='web'){
    const q=req.query?.trim()
    if(!q||q.length>220)return {error:'Use 1–220 characters for the public search.'}
    if(req.provider==='crossref'){
      const url=new URL('https://api.crossref.org/works')
      url.search=new URLSearchParams({'query.bibliographic':q,rows:'6',select:'DOI,title,author,issued'}).toString()
      const response=await fetch(url,{headers:{'User-Agent':'FIS-Atlas/1.0 (local research reader)'},signal:AbortSignal.timeout(18000)})
      if(!response.ok)return {error:'Crossref search unavailable.'}
      type Work={DOI:string,title?:string[],author?:{family?:string}[],issued?:{'date-parts'?:number[][]}}
      const data=await response.json() as {message:{items:Work[]}}
      return {sources:data.message.items.map(work=>({
        name:work.title?.[0]||work.DOI,url:'https://doi.org/'+encodeURI(work.DOI),
        text:'Bibliographic metadata only · '+(work.author||[]).slice(0,4).map(a=>a.family).filter(Boolean).join(', ')+' · '+(work.issued?.['date-parts']?.[0]?.[0]||'undated')
      }))}
    }
    const url=new URL('https://en.wikipedia.org/w/api.php')
    url.search=new URLSearchParams({action:'query',list:'search',srsearch:q,format:'json',srlimit:'6'}).toString()
    const response=await fetch(url,{headers:{'User-Agent':'FIS-Atlas/1.0 (local research reader)'},signal:AbortSignal.timeout(12000)})
    if(!response.ok)return {error:'Public search unavailable.'}
    const result=await response.json() as {query:{search:{title:string;snippet:string;pageid:number}[]}}
    return {sources:result.query.search.map((x:{title:string;snippet:string;pageid:number})=>({
      name:x.title,url:'https://en.wikipedia.org/?curid='+x.pageid,text:x.snippet.replace(/<[^>]*>/g,'')
    }))}
  }
  if(req.mode!=='draft'||req.approved!==true)return {error:'Review and approve one request first.'}
  if(!key)return {error:'Set DEEPSEEK_API_KEY and restart the dashboard.'}
  const prompt=req.prompt
  if(typeof prompt!=='string'||!prompt.trim()||prompt.length>16000)return {error:'Use at most 16,000 characters.'}
  if(/-----BEGIN .*PRIVATE KEY|\b(?:sk-|ghp_|github_pat_)[\w-]{16,}|(?:password|api[_ -]?key|access[_ -]?token)\s*[:=]\s*\S+/i.test(prompt))return {error:'Possible credential in the request. Remove it before sending.'}
  const response=await fetch('https://api.deepseek.com/chat/completions',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(90000),
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
    body:JSON.stringify({model:'deepseek-flash',max_tokens:1500,thinking:{type:'disabled'},messages:[{role:'user',content:prompt}]})
  })
  if(!response.ok)return {error:'DeepSeek returned HTTP '+response.status+'. No automatic retry.'}
  const result=await response.json() as {choices?:{message?:{content?:string}}[]}
  return {answer:result.choices?.[0]?.message?.content||'No draft returned.'}
}

export async function research(req:RequestData){
  if(req.mode==='status')return execute(req)
  let status='error'
  try{
    const result=await execute(req)
    status=result.error?'error':'ok'
    return result
  }finally{
    try{
      const dir=path.join(process.env.LOCALAPPDATA||os.homedir(),'FIS-settings')
      await mkdir(dir,{recursive:true})
      const web=req.mode==='web'
      const entry={timestamp_utc:new Date().toISOString(),goal_id:web?'Atlas lookup':'Atlas draft request',
        run_id:randomUUID(),provider:web?(req.provider==='crossref'?'Crossref':'Wikipedia'):'DeepSeek',model:web?'':'deepseek-flash',status}
      await appendFile(path.join(dir,'atlas-requests.jsonl'),JSON.stringify(entry)+'\n')
    }catch{console.warn('Could not save Atlas request receipt')}
  }
}
