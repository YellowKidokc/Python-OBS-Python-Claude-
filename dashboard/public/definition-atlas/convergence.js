;(()=>{
const key='fis.atlas.convergence.v1'
const tab=document.createElement('button')
tab.textContent='Convergence'
tab.dataset.view='convergence'
document.querySelector('.tabs').append(tab)
const section=document.createElement('section')
section.id='convergence'
section.hidden=true
document.querySelector('main').append(section)
section.innerHTML=`
<p class="eyebrow">CON · INDEPENDENT WITNESSES</p>
<h2>Convergence</h2>
<p>Two or more domains arrive at one structure independently. Check for shared sources and assumptions before counting witnesses.</p>
<p>CON → PART → ISO · A partial mapping or formal isomorphism requires a separate argument. Domain count never changes the grade.</p>
<div id="con-actions"><button id="con-new">New convergence</button> <button id="con-export">Export JSON</button> <label>Import JSON <input type="file" accept=".json" id="con-import"></label></div>
<p>Saved in this browser on this address. Export to keep a portable copy.</p>
<p id="con-status" role="status"></p>
<form hidden id="con-form"><div class="con-columns">
<label>ID<input required name="id" placeholder="CON-001"></label>
<label>Label<input required name="label"></label>
<label>Grade<select name="grade"><option>CON</option><option>PART</option><option>ISO</option></select></label>
</div>
<label>What converges · one sentence<textarea required name="what_converges"></textarea></label>
<label>Domains · one per line, optionally followed by | and the structure in that domain<textarea required rows="4" name="converging_domains" placeholder="Domain name | What this witness shows"></textarea></label>
<label>Independence evidence · methods, eras, communities and source history<textarea required name="independence_evidence"></textarea></label>
<label>Witnesses · earliest known thinkers or texts, one per line<textarea required name="witnesses"></textarea></label>
<label>Kill condition<textarea required name="kill_condition"></textarea></label>
<label>Linked isomorphisms · one per line, ISO ID | URL or a linked definition ID<textarea name="linked_isomorphisms" placeholder="ISO-001 | https://example.org/mappings/1"></textarea></label>
<label>Source<textarea required name="source"></textarea></label>
<button>Save record</button> <button type="button" id="con-cancel">Cancel</button></form>
<div id="con-list"></div>`
const get=id=>document.getElementById('con-'+id)
const form=get('form'), list=get('list'), status=get('status')
function show(){
 document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b===tab))
 for(const id of ['catalog','governance','record','links']) document.getElementById(id).hidden=true
 section.hidden=false
}
tab.onclick=show
document.querySelectorAll('[data-view]').forEach(b=>{if(b!==tab)b.addEventListener('click',()=>section.hidden=true)})
document.addEventListener('click',e=>{if(e.target.closest('#open-con'))show()})
const lines=s=>s.split(/\r?\n/).map(v=>v.trim()).filter(Boolean)
function split(line){
 const i=line.indexOf('|')
 return i<0?[line.trim(),'']:[line.slice(0,i).trim(),line.slice(i+1).trim()]
}
function target(line){
 const [name,url]=split(line)
 if(!name)throw Error('Give each mapping an ID.')
 if(url){
   const u=new URL(url,location.href)
   if(!/^https?:$/.test(u.protocol))throw Error('Use HTTP or HTTPS for mapping links.')
   return u.href
 }
 if(!/^[a-z0-9][a-z0-9-]{1,71}$/i.test(name))throw Error('Use a definition ID or ID | URL.')
 return null
}
function validate(r){
 for(const field of ['id','label','what_converges','independence_evidence','kill_condition','source'])
   if(typeof r[field]!=='string'||!r[field].trim())throw Error('Complete '+field.replaceAll('_',' ')+'.')
 for(const field of ['converging_domains','witnesses','linked_isomorphisms'])
   if(!Array.isArray(r[field])||r[field].some(v=>typeof v!=='string'||!v.trim()))throw Error('Check '+field+'.')
 const names=r.converging_domains.map(v=>split(v)[0].toLowerCase())
 if(names.length<2||names.includes('')||new Set(names).size!==names.length)throw Error('Enter at least two distinct domains, one per line.')
 if(!r.witnesses.length)throw Error('Name the earliest witnesses.')
 if(!['CON','PART','ISO'].includes(r.grade))throw Error('Unknown grade.')
 r.linked_isomorphisms.forEach(target)
 if(r.grade!=='CON'&&!r.linked_isomorphisms.length)throw Error('Link the formal mapping before changing grade.')
}
let rows=[],snapshot,editing=null
function save(next){
 if(localStorage.getItem(key)!==snapshot)throw Error('Records changed in another tab. Reload before saving.')
 const json=JSON.stringify(next)
 localStorage.setItem(key,json)
 snapshot=json;rows=next
}
function edit(r){
 editing=r?.id??null
 form.reset()
 for(const field of form.querySelectorAll('[name]')){
   const value=r?.[field.name]
   if(value!==undefined)field.value=Array.isArray(value)?value.join('\n'):value
 }
 form.elements.namedItem('id').readOnly=!!r
 if(!r)form.elements.namedItem('kill_condition').value='A shared source, coordination or common assumption explains the apparent convergence.'
 form.hidden=false;status.textContent=''
 form.querySelector('input').focus()
}
function node(parent,tag,text){
 const n=document.createElement(tag);n.textContent=text;parent.append(n);return n
}
function render(openId){
 list.replaceChildren()
 if(!rows.length)node(list,'p','No records yet. Add a convergence or import an exported collection.')
 for(const r of rows)drawCard(list,r,openId,edit)
}
function drawCard(host,r,openId,onEdit){
   const card=node(host,'article','')
   const pill=node(card,'button',r.grade+' · '+r.converging_domains.length+' domains')
   pill.className='con-pill'
   node(card,'strong',r.label)
   const body=node(card,'div','')
   body.hidden=r.id!==openId
   pill.setAttribute('aria-expanded',String(!body.hidden))
   pill.onclick=()=>{body.hidden=!body.hidden;pill.setAttribute('aria-expanded',String(!body.hidden))}
   node(body,'small',r.id+' · '+r.grade)
   node(body,'h3',r.what_converges)
   const grid=node(body,'div','');grid.className='con-columns'
   for(const line of r.converging_domains){
     const [name,note]=split(line), box=node(grid,'div','')
     node(box,'strong',name);if(note)node(box,'p',note)
   }
   for(const [title,value] of [['Independence evidence',r.independence_evidence],['Witnesses',r.witnesses.join('\n')],['Kill condition',r.kill_condition],['Source',r.source]]){
     node(body,'h4',title);node(body,'p',value)
   }
   node(body,'h4','Linked isomorphisms')
   if(!r.linked_isomorphisms.length)node(body,'p','No formal mapping linked.')
   for(const line of r.linked_isomorphisms){
     const [name]=split(line), url=target(line)
     const a=node(body,'a',name+' ↗')
     a.href=url||'#links'
     if(url){a.target='_blank';a.rel='noopener noreferrer'}
     else a.onclick=e=>{
       e.preventDefault()
       if(location.protocol==='file:'){a.textContent=name+' · Open the dashboard for linked definitions';return}
       if(document.getElementById('sense').disabled)return
       document.querySelector('[data-view="links"]').click()
       const sense=document.getElementById('sense')
       sense.value=name.toLowerCase();sense.dispatchEvent(new Event('input'))
       document.getElementById('load').requestSubmit()
     }
   }
   node(body,'button','Edit record').onclick=()=>onEdit(r)
}
get('new').onclick=()=>edit(null)
get('cancel').onclick=()=>{form.hidden=true;status.textContent=''}
form.onsubmit=e=>{
 e.preventDefault()
 try{
   const r=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]))
   for(const field of ['witnesses','converging_domains','linked_isomorphisms'])r[field]=lines(r[field])
   validate(r)
   if(!editing&&rows.some(x=>x.id.toLowerCase()===r.id.toLowerCase()))throw Error('That ID exists. Edit the existing record.')
   save(editing?rows.map(x=>x.id===editing?r:x):[r,...rows])
   form.hidden=true;render(r.id);status.textContent='Saved '+r.id
 }catch(err){status.textContent=err.message;status.scrollIntoView({block:'center'})}
}
get('export').onclick=()=>{
 const a=document.createElement('a')
 a.download='convergences.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
get('import').onchange=async e=>{
 try{
   const data=JSON.parse(await e.target.files[0].text())
   const ids=new Set(rows.map(r=>r.id.toLowerCase()))
   for(const r of data){
     validate(r)
     if(ids.has(r.id.toLowerCase()))throw Error('Duplicate ID '+r.id+'. Nothing imported.')
     ids.add(r.id.toLowerCase())
   }
   save([...rows,...data]);render();status.textContent='Imported '+data.length+' records.'
 }catch(err){status.textContent=err.message}finally{e.target.value=''}
}
try{
 snapshot=localStorage.getItem(key)
 const data=JSON.parse(snapshot||'[]')
 data.forEach(validate);rows=data;render()
}catch{snapshot=undefined;status.textContent='Local records unavailable. Check browser storage.'}
window.atlasCards={drawCard,validate,lines,node}
if(location.hash==='#convergence')show()
})()
