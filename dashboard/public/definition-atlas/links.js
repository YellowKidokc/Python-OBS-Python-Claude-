const $=id=>document.getElementById(id)
const links=document.createElement('section')
links.hidden=true;links.id='links'
links.innerHTML='<div class="cards"><article><h3>Find where a term appears</h3><p>Search the last PostgreSQL sync of 14 folders, including retained copies. Matching text can have other meanings.</p><form id="lookup"><input required minlength="2" maxlength="90" id="term" aria-label="Term" value="Grace"><button>Find mentions</button></form><p id="message" role="status"></p></article><article style="grid-column:span 2"><h3>One shared definition per sense</h3><p>Choose an ID such as grace-gift. Each ID opens a separate Markdown note in ENGINE_ADJACENT/Atlas Definitions. Add its embed only where that meaning applies.</p><form id="load"><input required id="sense" aria-label="Sense ID" pattern="[a-z0-9][a-z0-9\\-]{1,71}" value="grace-gift"><button>Open or create</button></form><div id="editor" hidden><label for="body">Markdown</label><textarea id="body" maxlength="12000" rows="6"></textarea><button id="preview">Review change</button><div id="review" hidden><p>Previous wording</p><pre id="before"></pre><p>Proposed wording</p><pre id="after"></pre><p>Saving updates every Obsidian embed of this record. Existing prose and the hosted site stay unchanged. This folder is included in the weekly sync.</p><button id="approve">Approve and save</button></div><div id="saved" hidden><p>Paste this embed into a note in the same Obsidian vault.</p><input readonly aria-label="Obsidian embed" id="embed"><button id="copy">Copy embed</button> <a id="open">Open in Obsidian ↗</a></div></div><p id="feedback" role="status"></p></article></div><div id="mentions"></div><button hidden id="more">Show more</button>'
document.querySelector('main').append(links)
const tab=document.createElement('button')
tab.textContent='Linked definitions';tab.dataset.view='links';document.querySelector('.tabs').append(tab)
tab.onclick=()=>{document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b===tab));['catalog','governance','record'].forEach(id=>$(id).hidden=true);links.hidden=false}
document.querySelectorAll('[data-view]').forEach(b=>{if(b!==tab)b.addEventListener('click',()=>links.hidden=true)})
const style=document.createElement('style')
style.textContent='#links input,#links textarea{background:#0c1420;color:inherit;border:1px solid #425872;padding:10px;width:100%;font:inherit}#links button{color:#0c1420;background:#deb777;padding:9px 14px;border-radius:5px;margin:10px 0;cursor:pointer}#links a{color:#80cec8;overflow-wrap:anywhere}#links pre,#links p{white-space:pre-wrap;overflow-wrap:anywhere}#mentions article{padding:16px;border-bottom:1px solid #354758}#links .cards{grid-template-columns:minmax(0,1fr) minmax(0,2fr)}#links .cards article:last-child{grid-column:auto!important}.tabs{flex-wrap:wrap}@media(max-width:750px){#links .cards{display:block}}'
document.head.append(style)
async function call(mode,params){
 const r=await fetch('/__vault',{method:'POST',headers:{'Content-Type':'application/json','X-FIS-Vault':'1'},body:JSON.stringify({action:'definitionAtlas',river:true,mode,...params})})
 const v=await r.json()
 if(v.error)throw Error(v.error)
 return v
}
let num=0,query='',generation=0,record
async function search(reset){
 const gen=++generation
 if(reset){num=0;query=$('term').value.trim();$('mentions').replaceChildren()}
 $('more').hidden=true
 $('message').textContent='Searching saved Markdown…'
 try{
 const r=await call('search',{term:query,offset:num})
 if(gen!==generation)return
 for(const item of r.items){
  const a=document.createElement('article'),link=document.createElement('a'),p=document.createElement('p')
  link.textContent=item.path+' ↗';link.href=item.url;p.textContent=item.snippet
  a.append(link,p);$('mentions').append(a)
 }
 num+=r.items.length
 $('message').textContent=num+' matches shown for '+query+'. Open a path below in Obsidian.'
 $('more').hidden=!r.more
 }catch(e){$('message').textContent=e.message}
}
$('lookup').onsubmit=e=>{e.preventDefault();search(true)}
$('more').onclick=()=>search(false)
$('sense').oninput=()=>{$('editor').hidden=true;$('feedback').textContent='';record=null}
async function load(save){
 const id=$('sense').value
 $('feedback').textContent=save?'Saving…':'Opening…'
 $('approve').disabled=true;$('sense').disabled=true;$('body').disabled=true
 try{
 const r=await call(save?'save':'read',save?{id,body:$('after').textContent,version:record.version,confirm:true}:{id})
 record=r;$('editor').hidden=false;$('review').hidden=true;$('saved').hidden=!r.body
 $('embed').value=r.embed;$('open').href=r.url;$('body').value=r.body
 $('feedback').textContent=save?'Saved. Shared embeds use this version.':r.body?'Loaded '+id:'New ID. Nothing saved yet.'
 }catch(e){$('feedback').textContent=e.message}
 finally{$('approve').disabled=false;$('sense').disabled=false;$('body').disabled=false}
}
$('load').onsubmit=e=>{e.preventDefault();load(false)}
$('preview').onclick=()=>{$('before').textContent=record.body||'(new record)';$('after').textContent=$('body').value;$('review').hidden=false}
$('body').oninput=()=>$('review').hidden=true
$('approve').onclick=()=>load(true)
$('copy').onclick=async()=>{$('embed').select();try{await navigator.clipboard.writeText(record.embed);$('feedback').textContent='Embed copied.'}catch{$('feedback').textContent='Press Ctrl+C to copy the selected embed.'}}
if(location.hash==='#links')tab.click()
