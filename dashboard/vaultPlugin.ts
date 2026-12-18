import {apiStations} from './apiStations'
import {research} from './research'
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { createInterface } from 'node:readline'
import path from 'node:path'
import type { Plugin } from 'vite'

export default function vaultPlugin(): Plugin {
  return {
    name: 'fis-local-vault',
    configureServer(server) {
      let worker: ChildProcessWithoutNullStreams | undefined
      let reply: ((line: string) => void) | undefined
      function start() {
        const child = spawn('python', ['-B','-X','utf8','-u',path.resolve(server.config.root,'vault/bridge.py')],
          { windowsHide:true, shell:false })
        worker = child
        child.stderr.resume()
        child.stdin.on('error', () => child.kill())
        createInterface({ input:child.stdout }).on('line',line=>{
          if(worker===child) reply?.(line)
        })
        child.on('error',()=>{})
        child.on('close',()=>{
          if(worker!==child) return
          worker=undefined
          reply?.(JSON.stringify({error:'Vault service stopped. Recheck before retrying.'}))
        })
        return child
      }
      server.httpServer?.on('close',()=>worker?.stdin.end())
      server.middlewares.use('/__vault',async (req,res)=>{
        const host=req.headers.host || ''
        const ip=req.socket.remoteAddress || ''
        res.setHeader('Content-Type','application/json')
        res.setHeader('Cache-Control','no-store')
        if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(ip)
          || !/^(127\.0\.0\.1|localhost):\d+$/.test(host)
          || req.method!=='POST' || req.headers.origin!=='http://'+host
          || req.headers['sec-fetch-site']!=='same-origin'
          || req.headers['x-fis-vault']!=='1' || req.headers['content-type']!=='application/json'){
          res.statusCode=403;res.end('{}');return
        }
        try {
          let body=''
          req.setEncoding('utf8')
          for await(const chunk of req){body+=chunk;if(body.length>1600000)throw Error()}
          const request=JSON.parse(body)
          if(request.action==='atlasResearch'){
            try{res.end(JSON.stringify(await research(request)))}
            catch{res.end(JSON.stringify({error:'The service could not be reached. No automatic retry.'}))}
            return
          }
          if(request.action==='apiStations'){
            try{res.end(JSON.stringify(await apiStations()))}catch{res.statusCode=503;res.end('{}')}
            return
          }
          if(request.action==='health'){res.end(JSON.stringify({ok:true}));return}
          if(request.action==='inspectNote'){
            const task=spawn('python',['-B','-X','utf8',path.resolve(server.config.root,'../python_backend/inspect_note.py')],{windowsHide:true})
            const timer=setTimeout(()=>task.kill(),15000)
            let output=''
            task.stdout.setEncoding('utf8')
            task.stdout.on('data',chunk=>{output+=chunk})
            task.stderr.resume()
            task.stdin.on('error',()=>{})
            task.on('error',()=>{})
            task.on('close',code=>{
              clearTimeout(timer)
              if(code!==0)res.statusCode=500
              res.end(output || '{}')
            })
            task.stdin.end(body)
            return
          }
          if(request.river===true){
            const task=spawn('python',['-B','-X','utf8',path.resolve(server.config.root,'vault/river.py')],{windowsHide:true})
            const timer=setTimeout(()=>task.kill(),120000)
            let output=''
            task.stdout.setEncoding('utf8')
            task.stdout.on('data',chunk=>{output+=chunk})
            task.stderr.resume()
            task.stdin.on('error',()=>{})
            task.on('error',()=>{})
            task.on('close',()=>{
              clearTimeout(timer)
              res.end(output || JSON.stringify({error:'River timed out or could not start.'}))
            })
            task.stdin.end(JSON.stringify(request))
            return
          }
          if(reply){res.end(JSON.stringify({error:'Another vault operation is running. Retry shortly.'}));return}
          const child=worker ?? start()
          reply=(line)=>{reply=undefined;res.end(line)}
          child.stdin.write(JSON.stringify(request)+'\n')
        } catch {res.statusCode=400;res.end('{}')}
      })
    },
  }
}
