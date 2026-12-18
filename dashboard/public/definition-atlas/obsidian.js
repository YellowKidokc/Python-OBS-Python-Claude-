;(()=>{
const core=window.fisObsidian
const {node}=window.atlasCards
const tab=node(document.querySelector('.tabs'),'button','Obsidian')
tab.dataset.view='obsidian'
const host=node(document.querySelector('main'),'section','')
host.hidden=true;host.id='obsidian'
function show(){
 document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b===tab))
 for(const id of ['catalog','governance','record','links','convergence','series'])document.getElementById(id).hidden=true
 host.hidden=false
}
tab.onclick=show
document.querySelectorAll('[data-view]').forEach(b=>{if(b!==tab)b.addEventListener('click',()=>host.hidden=true)})
host.innerHTML=`
<p class="eyebrow">OBSIDIAN / DEFINITION ATLAS</p><h2>Work with Markdown</h2>
<p>Uses the native plugin’s templates and reading engine. Files stay on this device. Downloads create separate copies.</p>
<div class="obs-grid"><article><h3>New object</h3>
<form id="obs-draft"><label>Category<select id="obs-type"></select></label>
<label>Object label<input required id="obs-label" placeholder="Conviction"></label>
<label>Assigned registry ID<input required id="obs-id" placeholder="MIM.06.ACTS" pattern="[A-Z]{3,5}[.]\d{2}[.][A-Z0-9_\\-]+"></label>
<button>Download draft</button></form><pre id="obs-preview"></pre></article>
<article><h3>Read everything on…</h3>
<label>Choose vault folder<input id="obs-files" type="file" webkitdirectory multiple></label>
<p id="obs-count" role="status"></p>
<label>Term or alias<input id="obs-term"></label>
<label>Context paper<select id="obs-context"></select></label>
<label>Scope<select id="obs-scope"><option>Vault</option><option>Paper</option><option>Series</option><option>Scripture</option></select></label>
<label>Order<select id="obs-order"><option>Series</option><option>Scripture</option><option>Chronological</option><option>Role</option></select></label>
<label>Excerpt<select id="obs-window"><option>Paragraph</option><option value="0">Sentence</option><option value="1">One sentence either side</option></select></label>
<button id="obs-read">Find references</button> <button id="obs-export" hidden>Download reading note</button>
<p id="obs-result" role="status"></p><pre id="obs-output"></pre></article></div>`
const el=id=>document.getElementById('obs-'+id)
el('id').pattern='[A-Z]{3,5}[.][0-9]{2}[.][A-Z0-9_\\-]+'
function download(name,text){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/markdown'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
for(const t of core.types)node(el('type'),'option',t)
let notes=[],epoch=0
function preview(){
 const text=core.template(el('type').value,el('id').value.trim(),el('label').value.trim())
 el('preview').textContent=text;return text
}
el('draft').oninput=preview;preview()
el('draft').onsubmit=e=>{
 e.preventDefault()
 const id=el('id').value
 if(notes.some(o=>o.m.id===id||o.m.document_id===id)){el('preview').textContent='ID already in use in this selection.';return}
 if(el('label').value.trim())download(id+'.md',preview())
}
function reset(){el('export').hidden=true;el('output').textContent='';el('result').textContent=''}
for(const name of ['term','scope','order','context','window'])el(name).oninput=reset
el('files').onchange=async e=>{
 const job=++epoch
 reset();notes=[];el('context').replaceChildren();el('read').disabled=true
 const batch=Array.from(e.target.files),found=[]
 let skipped=0
 for(const file of batch){
  if(job!==epoch)return
  const path=file.webkitRelativePath.split('/').slice(1).join('/')
  if(!/\.md$/i.test(path)||path.split('/').some(n=>n.startsWith('.'))||/^(_refs|_Dashboards)\//.test(path))continue
  if(file.size>16*1024*1024){skipped++;continue}
  try{
   const header=await file.slice(0,65536).text()
   const fm=header.match(/^---\r?\n([\s\S]*?)^---[ \t]*\r?$/m)
   if(header.startsWith('---\n')&&!fm)throw Error()
   const m=fm?.index===0?window.jsyaml.load(fm[1],{schema:window.jsyaml.JSON_SCHEMA})||{}:{}
   found.push({path,m,source:file,file:{basename:file.name.slice(0,-3)}})
  }catch{skipped++}
  if(found.length%100===0)el('count').textContent=found.length+' notes indexed…'
 }
 if(job!==epoch)return
 notes=found
 for(const o of notes)node(el('context'),'option',o.path)
 el('count').textContent=notes.length+' notes · '+skipped+' skipped (size, read or YAML error). Dates use frontmatter.'
 el('read').disabled=false
}
el('read').onclick=async()=>{
 reset()
 const job=epoch,term=el('term').value.trim(),paper=notes[el('context').selectedIndex]
 const scope=el('scope').value,order=el('order').value
 if(!term||!paper){el('result').textContent='Select a vault and enter a term.';return}
 const object=core.resolveTerm(notes,term)
 if(!object&&notes.some(o=>core.names(o.m).includes(term.toLowerCase()))){el('result').textContent='Ambiguous alias. Enter the exact label.';return}
 const scan=core.scanner(object?.m||{label:term},el('window').value)
 const rows=[];let errors=0
 el('read').disabled=true
 try{
  for(const o of notes){
   if(job!==epoch)return
   if(!core.inside(o,scope,paper))continue
   try{for(const row of scan(o,await o.source.text()))rows.push(row)}catch{errors++}
  }
  if(job!==epoch)return
  const output=core.render(rows.sort(core.orderBy(order)))
  el('result').textContent=rows.length+' excerpts · '+errors+' unreadable'
  el('output').textContent=output
  el('export').hidden=!rows.length
  el('export').onclick=()=>download('References.md','# '+term+'\n\n'+output)
 }finally{if(job===epoch)el('read').disabled=false}
}
if(location.hash==='#obsidian')show()
})()
