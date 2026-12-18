;(()=>{
const el=id=>document.getElementById(id)
const add=(p,t,v,c='')=>{const n=document.createElement(t);n.textContent=v;n.className=c;p.append(n);return n}
let state
function draw(){
 if(!state)return
 const {rows,order,checked}=state
 const q=el('stationFilter').value.trim().toLowerCase()
 const found=rows.filter(r=>Object.values(r).concat(r.children.flatMap(v=>Object.values(v))).join(' ').toLowerCase().includes(q))
 const list=el('stationList');list.replaceChildren()
 el('stationStatus').textContent=found.length+' / '+rows.length+' folders · '+rows.filter(r=>r.record==='station.json').length+' records · '+rows.reduce((n,r)=>n+r.children.length,0)+' nested stations · '+new Date(checked).toLocaleTimeString()
 for(const r of found){
  const d=add(list,'details',''),h=add(d,'summary','')
  add(h,'code',r.folder)
  add(h,'strong',r.name||r.record)
  const index=r.code&&order?order.indexOf(r.code):-1
  if(index>=0)add(h,'span','Pipeline '+(index+1),'tag t-live')
  if(r.provider)add(h,'span',r.provider,'tag t-hub')
  if(r.children.length)add(h,'span',r.children.length+' stations','tag t-hub')
  if(r.record==='station.json'){
   add(d,'p',[r.code,r.group,r.scope,r.model,r.version&&'Version '+r.version,r.status].filter(Boolean).join(' · '),'small')
   if(r.description)add(d,'p',r.description)
   for(const child of r.children)add(d,'p',[child.code,child.name,child.description].filter(Boolean).join(' · '))
   add(d,'p',r.folder+'/BACKSIDE/station.json','small')
  }else add(d,'p',r.record+' · '+r.folder+'/BACKSIDE','small')
  if(q&&r.children.length)d.open=true
 }
 if(!found.length)add(list,'p','No matching folders.')
}
async function refresh(){
 const button=el('refreshStations')
 button.disabled=true;state=null;el('stationList').replaceChildren()
 el('stationStatus').textContent='Reading station records…';el('pipelineOrder').textContent=''
 try{
  const response=await fetch('/__vault',{method:'POST',headers:{'Content-Type':'application/json','X-FIS-Vault':'1'},body:JSON.stringify({action:'apiStations'}),signal:AbortSignal.timeout(25000)})
  const data=await response.json()
  if(!Array.isArray(data.rows))throw Error()
  state=data;el('stationRoot').textContent=data.root
  el('pipelineOrder').textContent=data.order?'00_AUTO · '+(data.order.join(' → ')||'No stations selected'):'Pipeline configuration unavailable'
  draw()
 }catch{
  el('stationRoot').textContent='.APICALLS unavailable'
  el('stationStatus').textContent='Check the network share or FIS_APICALLS folder setting, then refresh.'
 }finally{button.disabled=false}
}
el('stationFilter').oninput=draw;el('refreshStations').onclick=refresh;refresh()
})()
