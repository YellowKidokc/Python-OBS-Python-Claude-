import {readFile,readdir,lstat} from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

type RecordData = Record<string,unknown>
function clean(value:unknown){
  const s=typeof value==='string'||typeof value==='number'?String(value):''
  return /sk-[\w-]{12,}|bearer\s|api[_-]?key\s*[:=]/i.test(s)?'[redacted]':s.slice(0,500)
}
async function read(file:string):Promise<RecordData>{
  const info=await lstat(file)
  if(!info.isFile()||info.size>1024*1024)throw Error('Invalid file')
  const o=JSON.parse((await readFile(file,'utf8')).replace(/^\uFEFF/,''))
  if(!o||typeof o!=='object'||Array.isArray(o))throw Error('Invalid record')
  return o
}
function fields(s:RecordData){
  return {code:clean(s.code||s.station_code),name:clean(s.name||s.label||s.id),
    provider:clean(s.provider),model:clean(s.model),group:clean(s.group),scope:clean(s.scope),
    version:clean(s.prompt_version||s.version),status:clean(s.status),description:clean(s.description||s.question)}
}
export async function apiStations(){
  const file=path.join(process.env.LOCALAPPDATA||os.homedir(),'FIS-settings','apicalls.txt')
  const root=process.env.FIS_APICALLS||(await readFile(file,'utf8').catch(()=>'' )).trim()||
    path.join(process.env.FIS_VAULT||path.join(os.homedir(),'Documents','Obsidian'),'.APICALLS')
  const folders=(await readdir(root,{withFileTypes:true})).filter(d=>d.isDirectory()&&/^\d\d_/.test(d.name))
    .map(d=>d.name).sort()
  const pipeline=await read(path.join(root,'00_AUTO','BACKSIDE','pipeline.json')).catch(()=>null)
  const order=Array.isArray(pipeline?.stations)?pipeline.stations.map(clean):null
  const rows=await Promise.all(folders.map(async folder=>{
    const dir=path.join(root,folder,'BACKSIDE')
    try{
      if(!(await lstat(dir)).isDirectory())throw Error('Invalid directory')
      const s=await read(path.join(dir,'station.json'))
      const children=Array.isArray(s.stations)?s.stations.filter(x=>x&&typeof x==='object').map(fields):[]
      return {folder,...fields(s),children,record:'station.json'}
    }catch(e){
      const missing=(e as NodeJS.ErrnoException).code==='ENOENT'
      const prompt=missing&&await lstat(path.join(dir,'prompt.md')).then(s=>s.isFile()).catch(()=>false)
      return {folder,record:missing?(prompt?'Prompt only':'No station.json'):'Unreadable record',children:[]}
    }
  }))
  return {root,order,rows,checked:new Date().toISOString()}
}
