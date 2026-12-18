const $=id=>document.getElementById(id)
let data, busy=false
const node=(p,t,s='',c='')=>{const e=document.createElement(t);e.textContent=s;e.className=c;p.append(e);return e}
function button(p,label,fn){const b=node(p,'button',label);b.onclick=fn}
async function call(op,params={}){
 const r=await fetch('/__vault',{method:'POST',headers:{'Content-Type':'application/json','X-FIS-Vault':'1'},body:JSON.stringify({river:true,action:'seriesBoard',op,...params})})
 const v=await r.json()
 if(!r.ok||v.error)throw Error(v.error||'Service unavailable')
 return v
}
async function run(message,fn){
 if(busy)return
 busy=true;$('message').textContent=message
 try{await fn();$('message').textContent=''}catch(e){$('message').textContent=e.message}
 finally{busy=false}
}
function draw(){
 if(!data)return
 $('rows').replaceChildren()
 for(const x of data.rows){
  if($('series').value&&x.series!==$('series').value)continue
  if(![x.id,x.folder,x.path,x.state].join(' ').toLowerCase().includes($('filter').value.toLowerCase()))continue
  const row=node($('rows'),'tr')
  node(row,'td',x.id)
  const cell=node(row,'td'),details=node(cell,'details')
  node(details,'summary',x.state,x.state==='Direct'?'good':'hold')
  node(details,'small',x.path||x.folder)
  if(x.sha)node(details,'small','SHA-256 '+x.sha)
  if(x.alternativeHash&&x.alternativeHash!==x.sha)node(cell,'small','Directory copy differs','hold')
  if(x.candidates.length>1)for(const name of x.candidates)button(details,name,()=>{if(confirm('Use this manuscript for '+x.id+'? '+name))run('Saving selection…',async()=>{await call('choose',{id:x.id,name});await load()})})
  if(x.assets.length)node(details,'small',x.assets.join(' · '))
  for(const val of [x.chunks,x.html,x.media.image,x.media.audio,x.media.podcast])node(row,'td',val||'—',val?'good':'')
  const files=node(row,'td',x.reports.length||'—')
  if(x.reports.length){const d=node(files,'details');node(d,'summary','Files');node(d,'small',x.reports.join(' · '))}
  const action=node(row,'td')
  if(x.sha){
   button(action,x.grade?'Regrade':'Grade',()=>grade(x.id))
   if(x.grade)button(action,'Report',()=>reports([x.grade]))
  }
  else action.textContent='Held'
 }
}
async function load(){
 data=await call('report')
 $('registered').textContent=Object.entries(data.registry).map(([k,v])=>k+' · '+v).join(' / ')
 for(const code of Object.keys(data.registry))for(const id of ['scope','series'])if(!Array.from($(id).options).some(o=>o.value===code))node($(id),'option',code)
 $('counts').replaceChildren()
 for(const [title,value] of [['Direct papers',data.rows.filter(x=>x.state==='Direct').length],['Directory links',data.rows.filter(x=>x.state==='Linked only').length],['Version reviews',data.rows.filter(x=>x.state==='Review candidates').length],['Indexed passages',data.stats.offline?'Offline':data.rows.reduce((n,x)=>n+x.chunks,0)],['API receipts',data.calls.length]]){
  const card=node($('counts'),'div','','card');node(card,'b',value);node(card,'small',title)
 }
 $('sync').textContent='Weekly sync · '+(data.weekly.state||'unknown')+' · '+(data.weekly.end||'')+' · '+(data.stats.notes||[]).map(x=>x[0]+' '+x[1]+' notes').join(', ')
 $('exclude').value=data.blocked.join(', ')
 $('builder').textContent='Recorded God IS builder · '+(data.builder||'unavailable')+'. Script history covers instrumented runs only.'
 $('runs').replaceChildren()
 for(const h of data.history){const d=node($('runs'),'details');node(d,'summary',h.time+' · '+h.action);node(d,'pre',JSON.stringify(h.detail,null,2))}
 $('calls').replaceChildren()
 $('ledger').textContent=data.calls.length+' API attempts · '+data.calls.filter(r=>r.status==='ok').length+' marked OK'
 for(const r of data.calls){const tr=node($('calls'),'tr');for(const val of [r.timestamp_utc,r.goal_id,r.provider+' '+r.model,r.status,r.input_tokens+' / '+r.output_tokens,r.run_id])node(tr,'td',val||'—')}
 draw()
}
function grade(target){
 if(!target){$('message').textContent='Choose a series to grade.';return}
 run('Running the local rubric on selected manuscripts…',async()=>{
  const {results}=await call('grade',{target})
  reports(results)
  for(const r of results){const row=data.rows.find(x=>x.sha===r.sha&&x.id===r.id);if(row)row.grade=r}
  draw()
 })
}
function reports(results){
  $('report').replaceChildren()
  node($('report'),'h3',results.length+' local rubric reports · automated estimates')
  for(const r of results){
   const d=node($('report'),'details');node(d,'summary',r.id+' · '+r.words+' words · '+r.maturity.publication_standing)
   node(d,'small',r.selection+' · '+r.path+' · '+r.sha)
   for(const row of r.rubric)node(d,'p',row.dimension+' · '+row.automated_score+' / 100 · '+row.evidence_basis)
   node(d,'pre',JSON.stringify(r.issues,null,2))
  }
  $('report').scrollIntoView()
}
function ask(draft){
 if(!$('q').value.trim())return
 run('Checking source hashes and searching Postgres…',async()=>{
  $('answer').textContent='';$('sources').replaceChildren()
  const r=await call('ask',{question:$('q').value,series:$('scope').value,draft})
  $('answer').textContent=r.answer||(r.hits.length?'Relevant excerpts':'No matching passages in this selection.')
  r.hits.forEach((h,i)=>{const d=node($('sources'),'details');node(d,'summary','['+(i+1)+'] '+h.paper+' · '+h.path+(h.start==null?'':' · character '+h.start));node(d,'pre',h.text);node(d,'small',h.sha)})
 })
}
$('find').onclick=()=>ask(false);$('ask').onclick=()=>ask(true)
$('grade').onclick=()=>grade($('series').value)
$('filter').oninput=draw;$('series').onchange=draw
$('index').onclick=()=>run('Embedding the next changed paper locally…',async()=>{const v=await call('refresh');await load();$('report').textContent=v.updated+' papers updated.'})
$('save').onclick=()=>run('Updating folder rules…',async()=>{await call('exclude',{names:$('exclude').value.split(',').map(s=>s.trim()).filter(Boolean)});$('sources').replaceChildren();$('answer').textContent='';$('report').textContent='';await load()})
$('reload').onclick=()=>run('Checking manuscripts, receipts, media and index…',load)
$('reload').click()

const prefilling=new URLSearchParams(location.search).get('folder')
if(prefilling){$('path').value=prefilling;$('registerBox').open=true;$('registerBox').scrollIntoView()}
$('register').onclick=()=>run('Checking series folder…',async()=>{await call('register',{path:$('path').value.trim(),code:$('code').value.trim().toUpperCase()});await load()})
