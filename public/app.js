import {states,priorities,people,tags,choices} from './model.js'
const $=s=>document.querySelector(s)
const paths={
 plus:'M12 5v14M5 12h14',close:'M6 6l12 12M6 18L18 6',
 board:'M3 4h7v16H3zM14 4h7v16h-7z',
 list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
 search:'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0zM15.5 15.5L21 21',
 filter:'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 flag:'M5 21V4q4-2 7 0t7 0v10q-3 2-7 0t-7 0',
 more:'M5 12h.1M12 12h.1M19 12h.1',check:'M6 12l4 4 8-8'
}
function icon(name){
 const span=document.createElement('span')
 span.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>'
 return span.firstChild
}
document.querySelectorAll('[data-icon]').forEach(el=>el.prepend(icon(el.dataset.icon)))
function el(tag,cls='',text=''){
 const node=document.createElement(tag)
 node.className=cls
 node.textContent=text
 return node
}
function button(label,cls,action,symbol){
 const b=el('button',cls,symbol?'':label)
 if(symbol){b.append(icon(symbol));b.setAttribute('aria-label',label);b.title=label}
 b.onclick=action
 return b
}
function avatar(name){
 const i=people.indexOf(name)
 const a=el('span','avatar a'+i,i<0?'?':name.split(' ').map(w=>w[0]).join(''))
 a.title=name
 a.setAttribute('aria-hidden','true')
 return a
}
$('#team').append(...people.map(avatar))
const form=$('form'),editor=$('#editor'),confirmBox=$('#confirm'),board=$('#board')
for(const [key,values] of Object.entries(choices)){
 for(const value of values) form.elements[key].add(new Option(value,value))
 const filter=$('#'+key+'Filter')
 if(filter){
   filter.add(new Option('Tümü',''))
   for(const value of values) filter.add(new Option(value,value))
   filter.onchange=render
 }
}
let tasks=[],selected,dragId,list=false,timer
function notice(message){
 clearTimeout(timer)
 $('#notice').textContent=message
 timer=setTimeout(()=>$('#notice').textContent='',2600)
}
function edit(task={},state=states[0]){
 selected=task.id
 $('#heading').textContent=selected?'Görevi düzenle':'Görev ekle'
 form.reset()
 for(const [k,v] of Object.entries({state,priority:'Orta',owner:'Atanmadı',...task}))
   if(k!=='id') form.elements[k].value=v
 $('#editor p').textContent=''
 editor.showModal()
}
$('#create').onclick=()=>edit()
document.querySelectorAll('.cancel').forEach(b=>b.onclick=()=>b.closest('dialog').close())
form.onsubmit=e=>{
 e.preventDefault()
 save(selected?'PATCH':'POST',selected,Object.fromEntries(new FormData(form)),editor)
}
$('#remove').onclick=()=>save('DELETE',selected,null,confirmBox)
function move(id,state){save('PATCH',id,{state})}
function card(task){
 const {title,description,priority,owner,id,tag,state}=task
 const item=el('article','card')
 item.draggable=true
 item.ondragstart=e=>{dragId=id;e.dataTransfer.setData('text/plain',String(id));item.classList.add('drag')}
 item.ondragend=()=>{dragId=null;item.classList.remove('drag');document.querySelectorAll('.over').forEach(n=>n.classList.remove('over'))}
 const top=el('div','row')
 const menu=el('div','menu')
 menu.popover='auto'
 const more=button('İşlemler: '+title,'icon more',null,'more')
 more.popoverTargetElement=menu
 more.id='menu'+id
 menu.onbeforetoggle=e=>{
   if(e.newState==='open'){
     const r=more.getBoundingClientRect()
     menu.style.left=Math.max(6,r.right-190)+'px'
     menu.style.top=(r.bottom+190<innerHeight?r.bottom:r.top-175)+'px'
   }
 }
 function option(label,action,cls){
   menu.append(button(label,cls,()=>{menu.hidePopover();action()}))
 }
 option('Düzenle',()=>edit(task))
 for(const s of states) if(s!==state) option(s+' → Taşı',()=>move(id,s))
 option('Sil',()=>{
   selected=id
   $('#target').textContent=title
   $('#confirm [role=alert]').textContent=''
   confirmBox.showModal()
 },'danger')
 top.append(el('span','tag t'+tags.indexOf(tag),tag),more,menu)
 const name=button(title,'title',()=>edit(task))
 name.id='task'+id
 const foot=el('div','row foot')
 const flag=el('span','priority p'+priorities.indexOf(priority),priority)
 flag.prepend(icon('flag'))
 foot.append(avatar(owner),el('span','',owner),flag)
 item.append(top,name)
 if(description)item.append(el('p','',description))
 item.append(foot)
 return item
}
function render(){
 const focus=document.activeElement.id
 const query=$('#query').value.trim().toLocaleLowerCase('tr')
 const p=$('#priorityFilter').value,o=$('#ownerFilter').value
 $('#filters').classList.toggle('active',!!(p||o))
 const visible=tasks.filter(t=>(!p||p===t.priority)&&(!o||o===t.owner)&&
   [t.title,t.description,t.tag,t.owner].join(' ').toLocaleLowerCase('tr').includes(query))
 board.className=list?'list':''
 board.replaceChildren()
 states.forEach((state,i)=>{
   const group=visible.filter(t=>t.state===state)
   const section=el('section','s'+i)
   const head=el('div','row head')
   const dot=el('span','dot')
   if(i===2)dot.append(icon('check'))
   head.append(dot,el('h2','',state),el('span','count',group.length),button(state+' sütununa görev ekle','icon',()=>edit({},state),'plus'))
   section.append(head,...group.map(card))
   if(!group.length)section.append(el('p','empty',query||p||o?'Eşleşen görev yok':'Henüz görev yok'))
   section.ondragover=e=>{if(dragId){e.preventDefault();section.classList.add('over')}}
   section.ondragleave=e=>{if(!section.contains(e.relatedTarget))section.classList.remove('over')}
   section.ondrop=e=>{
     e.preventDefault()
     section.classList.remove('over')
     if(dragId)move(dragId,state)
   }
   board.append(section)
 })
 if(focus && document.activeElement===document.body)(document.getElementById(focus)||$('#create')).focus({preventScroll:true})
}
$('#query').oninput=render
$('#reset').onclick=()=>{
 $('#priorityFilter').value=$('#ownerFilter').value=''
 render()
 $('#panel').hidePopover()
}
for(const id of ['list','kanban']) $('#'+id).onclick=()=>{
 list=id==='list'
 $('#list').setAttribute('aria-pressed',list)
 $('#kanban').setAttribute('aria-pressed',!list)
 render()
}
async function request(path='',options={}){
 const response=await fetch('/api/tasks'+path,{signal:AbortSignal.timeout(8000),...options})
 const result=await response.json()
 if(!response.ok)throw new Error(result.error)
 return result
}
let serial=0,retry
async function refresh(){
 const seq=++serial
 clearTimeout(retry)
 try{
   const data=await request()
   if(seq!==serial)return
   $('#error').textContent=''
   if(!board.children.length||JSON.stringify(data)!==JSON.stringify(tasks)){
     tasks=data
     render()
   }
 }catch{
   if(seq!==serial)return
   $('#error').textContent='Pano güncellenemedi. Yeniden deneniyor…'
   retry=setTimeout(refresh,3000)
 }
}
async function save(method,id,data,dialog){
 const submit=dialog?.querySelector('.primary')
 if(submit)submit.disabled=true
 try{
   await request(id?'/'+id:'',{method,headers:{'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined})
   dialog?.close()
   if(method==='POST')$('#query').value=$('#ownerFilter').value=$('#priorityFilter').value=''
   await refresh()
   notice(method==='DELETE'?'Görev silindi':dialog?'Görev kaydedildi':'Görev taşındı')
 }catch(e){
   const msg=e instanceof TypeError?'Sunucuya ulaşılamadı.':e.message
   if(dialog?.open)dialog.querySelector('[role=alert]').textContent=msg
   else notice(msg)
 }finally{if(submit)submit.disabled=false}
}
function connect(){
 const socket=new WebSocket('ws://'+location.host+'/live')
 const status=$('#live')
 socket.onopen=()=>{status.className='online';status.textContent='Canlı';refresh()}
 socket.onmessage=refresh
 socket.onclose=()=>{
   status.className=''
   status.textContent='Yeniden bağlanıyor'
   setTimeout(connect,2000)
 }
}
refresh()
connect()
