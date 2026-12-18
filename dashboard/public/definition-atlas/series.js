;(()=>{
const {node,drawCard,validate,lines}=window.atlasCards
const key='fis.series.v1', tab=node(document.querySelector('.tabs'),'button','Series')
tab.dataset.view='series'
const home=node(document.querySelector('main'),'section','')
home.hidden=true;home.id='series'
const nav=node(home,'div',''),msg=node(home,'p',''),body=node(home,'div','')
nav.className='series-nav';msg.setAttribute('role','status')
const dialog=node(document.body,'dialog','');dialog.id='series-editor'
const fields={id:'Stable ID',label:'Series title',status:'Adoption status',meaning:'Governing question or thesis',scope:'Scope and exclusions',example:'Use and example',papers:'Reading order · paper IDs and titles',source:'Sources and provenance',support:'Claims, evidence and assumptions',grounding:'Theological grounding',measurement:'Measurement procedure',mappings:'Cross-domain mappings and references',limits:'What the evidence supports and where it stops',fractures:'Open fractures and objections',kill:'Series kill condition',objects:'Linked object IDs · axioms, laws, operators, audits, media and reviews',decisions:'Decisions, reviewers and revision history'}
const formal={id:'Definition ID',label:'Term and sense',english:'English meaning',math:'Formal expression',scope:'Scope, assumptions and exclusions',example:'Example and counterexample',source:'Source and adoption status',logical:'Logical review · deductions, premises and Lean / Z3 receipts',composition:'Compositional review · combined claims and proof receipts',back:'Return translation in English',delta:'What changed, disappeared or was added?',verdict:'Round-trip verdict'}
const con={id:'Card ID',label:'Label',grade:'Grade',status:'Review status',what_converges:'Shared structure in one sentence',converging_domains:'Domains · one per line, name | contribution',witnesses:'Witnesses · one per line',independence_evidence:'Independence evidence and dependencies',kill_condition:'Kill condition',linked_isomorphisms:'Mappings · one per line, ID or ID | URL',source:'Source'}
const choices={grade:['CON','PART','ISO'],verdict:['Unreviewed','Preserved','Loss or addition']}
let data=window.seriesAtlasSeed, snapshot, current='GOD-IS'
function check(all){
 if(!Array.isArray(all)||!all.length)throw Error('Expected a series collection.')
 const unique=items=>{
  const ids=new Set()
  for(const x of items){
   if(!x.id?.trim()||!x.label?.trim()||ids.has(x.id.toLowerCase()))throw Error('Each entry needs a unique ID and title.')
   ids.add(x.id.toLowerCase())
  }
 }
 unique(all)
 for(const s of all){
  unique(s.definitions||[])
  for(const item of [s,...(s.definitions||[])]){
   if(item.consilience)validate(item.consilience)
   for(const [k,v] of Object.entries(item))if(!['definitions','consilience'].includes(k)&&typeof v!=='string')throw Error('Expected text for '+k)
  }
 }
}
try{
 snapshot=localStorage.getItem(key)
 if(snapshot){const stored=JSON.parse(snapshot);check(stored);data=stored}
}catch{snapshot=undefined;msg.textContent='Local data unavailable. Showing the supplied draft.'}
function save(next,id){
 check(next)
 if(localStorage.getItem(key)!==snapshot)throw Error('Storage unavailable or changed. Reload before saving.')
 const json=JSON.stringify(next)
 localStorage.setItem(key,json);snapshot=json;data=next;current=id;render()
 msg.textContent='Saved in this browser. Export a copy for another machine.'
}
function button(parent,text,action){
 const b=node(parent,'button',text);b.type='button';b.onclick=action;return b
}
function editor(title,schema,initial,done){
 dialog.replaceChildren()
 node(dialog,'h2',title)
 const form=node(dialog,'form','')
 const controls={}
 for(const [k,label] of Object.entries(schema)){
  const l=node(form,'label',label)
  const c=node(l,choices[k]?'select':['id','label','status'].includes(k)?'input':'textarea','')
  controls[k]=c;c.name=k
  if(choices[k])for(const opt of choices[k])node(c,'option',opt)
  if(initial[k]!=null)c.value=Array.isArray(initial[k])?initial[k].join('\n'):initial[k]
  if(k==='id'&&initial.id)c.readOnly=true
  c.required=['id','label','english','math'].includes(k)
  if(k==='papers')c.rows=10
 }
 const error=node(form,'p','');error.setAttribute('role','alert')
 node(form,'button','Save')
 button(form,'Cancel',()=>dialog.close())
 form.onsubmit=e=>{
  e.preventDefault()
  try{
   const out={...initial}
   for(const [k,c] of Object.entries(controls))out[k]=c.value.trim()
   if(schema===con)for(const k of ['witnesses','converging_domains','linked_isomorphisms'])out[k]=lines(out[k])
   if(schema===formal&&out.verdict==='Preserved'&&(!out.back||!out.delta))throw Error('Supply the return translation and comparison before marking preserved.')
   done(out);dialog.close()
  }catch(err){error.textContent=err.message}
 }
 dialog.showModal()
}
function review(host,item,update){
 const edit=()=>editor('Consilience card',con,item.consilience||{status:'Draft',grade:'CON',kill_condition:'A common source or shared assumption accounts for the apparent agreement.'},c=>update({...item,consilience:c}))
 if(item.consilience){
  node(host,'small',(item.consilience.status||'Draft')+' · Domain count does not establish independence.')
  drawCard(host,item.consilience,item.consilience.id,edit)
 }else{
  node(host,'p','No independent witnesses recorded yet.')
  button(host,'Add CON card',edit)
 }
}
function block(host,title,value){
 if(value){node(host,'h4',title);node(host,'p',value)}
}
function render(){
 nav.replaceChildren();body.replaceChildren()
 const s=data.find(x=>x.id===current)||data[0]
 current=s.id
 const update=x=>save(data.map(y=>y===s?x:y),x.id)
 for(const x of data)button(nav,x.label,()=>{current=x.id;msg.textContent='';render();history.replaceState(null,'','#series/'+encodeURIComponent(x.id))}).setAttribute('aria-pressed',String(s===x))
 button(nav,'+ New series',()=>editor('New series',fields,{status:'Draft'},x=>save([...data,x],x.id)))
 button(nav,'Export series',()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='FIS-series.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 })
 const file=node(nav,'input','');file.type='file';file.hidden=true;file.accept='.json'
 button(nav,'Import series',()=>file.click())
 file.onchange=async()=>{
  try{
   const items=JSON.parse(await file.files[0].text());check(items)
   const conflicts=items.filter(x=>data.some(y=>x.id===y.id))
   if(conflicts.length&&!confirm('Replace these local series with the imported versions? '+conflicts.map(x=>x.id).join(', ')))return
   save([...items,...data.filter(y=>!items.some(x=>x.id===y.id))],items[0].id)
  }catch(err){msg.textContent=err.message}finally{file.value=''}
 }
 node(body,'small',s.id+' · '+(s.status||'Draft')+' · Browser copy')
 node(body,'h2',s.label)
 node(body,'p',s.meaning||'No thesis supplied.')
 button(body,'Edit series',()=>editor('Series record',fields,s,update))
 const panel=node(body,'section','');panel.className='series-panel'
 node(panel,'h3','What this series converges on')
 if(s.consilience)node(panel,'p',s.consilience.what_converges)
 block(panel,'Scope of the inference',s.limits)
 if(s.fractures){const f=node(panel,'div','');f.className='fracture';block(f,'Open fractures',s.fractures)}
 review(panel,s,update)
 block(panel,'Mapping references',s.mappings)
 const order=node(body,'details','')
 node(order,'summary','Reading order and series record')
 for(const [k,title] of Object.entries(fields))if(!['id','status','label','meaning','limits','fractures','mappings'].includes(k))block(order,title,s[k])
 node(body,'h3','Formal definitions')
 node(body,'p','English → math → English. A loss or addition fails the round trip for that translation and reopens dependent claims. A proof alone cannot certify the intended meaning.')
 const defs=s.definitions||[]
 const failures=defs.filter(d=>d.verdict==='Loss or addition')
 if(failures.length){
  const stop=node(panel,'div','');stop.className='fracture'
  block(stop,'Round-trip failure · lossless translation claim suspended',failures.map(d=>d.id+' · '+d.label).join('\n'))
 }
 if(defs.length)node(body,'p',defs.filter(d=>!d.consilience).length+' awaiting semantic evidence · '+defs.filter(d=>d.verdict!=='Preserved').length+' without a preserved round trip')
 const put=(i,d)=>{const next=defs.slice();next[i]=d;update({...s,definitions:next})}
 button(body,'Add formal definition',()=>editor('Formal definition',formal,{verdict:'Unreviewed'},d=>put(defs.length,d)))
 button(body,'Try conviction example',()=>editor('Conviction · draft example',formal,{
  id:'',label:'Conviction',english:'Agent a is convicted regarding event e.',math:'Conviction(a,e)',
  scope:'Whenever this predicate is combined with another claim about the same agent and event, preserve both bindings. This notation still needs a definition of conviction.',
  example:'A conclusion about a different agent or a different event fails the intended reading.',
  source:'Draft supplied by David. Proposed witnesses for semantic review include Greek elenchō in John 16:8, Augustine on confession, Puritan conviction of sin, and moral psychology on guilt and shame. Check textual dependence and differences in meaning.',
  back:'The same agent a experiences conviction concerning the same event e.',verdict:'Unreviewed'
 },d=>put(defs.length,d)))
 defs.forEach((d,i)=>{
  const box=node(body,'article','')
  node(box,'h3',d.id+' · '+d.label)
  button(box,'Edit definition',()=>editor('Formal definition',formal,d,x=>put(i,x)))
  block(box,'English',d.english);block(box,'Formal expression',d.math)
  for(const k of ['scope','example','source'])block(box,formal[k],d[k])
  node(box,'h4','01 · Semantic — who independently meant this?')
  review(box,d,x=>put(i,x))
  block(box,'02 · Logical — do the deductions follow?',d.logical||'Unreviewed')
  block(box,'03 · Compositional — does the meaning survive combination?',d.composition||'Unreviewed')
  block(box,'Return translation',d.back||'Pending');block(box,'Comparison',d.delta)
  block(box,'Round trip',d.verdict==='Loss or addition'?'Failed · review dependent claims':d.verdict||'Unreviewed')
 })
}
function show(){
 document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b===tab))
 for(const id of ['catalog','governance','record','links','convergence'])document.getElementById(id).hidden=true
 home.hidden=false;render()
}
document.querySelectorAll('[data-view]').forEach(b=>{if(b!==tab)b.addEventListener('click',()=>home.hidden=true)})
tab.onclick=show
document.addEventListener('click',e=>{if(e.target.closest('#open-series'))show()})
if(location.hash.startsWith('#series')){current=decodeURIComponent(location.hash.slice(8));show()}
})()

