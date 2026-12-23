const $=id=>document.getElementById(id);
let state={guests:[],invitations:[],tables:[],settings:{}}, tab='summary', toastTimer;
const labels={pending:'Pendiente',yes:'Confirmado',no:'No asiste'};
function el(tag,cls,content){const n=document.createElement(tag);if(cls)n.className=cls;if(content!==undefined)n.textContent=content;return n}
function show(id,on=true){$(id).hidden=!on}
function empty(text){return el('div','empty',text)}
function btn(label,fn,cls='btn secondary small'){const b=el('button',cls,label);b.type='button';b.onclick=fn;return b}
function notify(text,error=false){clearTimeout(toastTimer);$('toast').textContent=text;$('toast').classList.toggle('error',error);show('toast');toastTimer=setTimeout(()=>show('toast',false),4500)}
function status(id,v){$(id).textContent=v||''}
async function api(path,body){const r=await fetch(path,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),credentials:'same-origin',cache:'no-store'});let j;try{j=await r.json()}catch{throw new Error('No se pudo conectar con el servidor.')}if(r.status===401&&path!='/api/admin/login'&&!$('app').hidden){show('app',false);show('login');status('login-status','Sesión caducada. Accede de nuevo.')}if(!r.ok)throw new Error(j.error||'No se pudo completar la operación.');return j}
async function load(){state=await api('/api/admin/state');show('login',false);show('app');renderAll()}
function navigate(next){if(next==="settings")refreshGallery();tab=next;document.querySelectorAll('.tab').forEach(e=>e.hidden=e.id!=='tab-'+next);document.querySelectorAll('#nav button').forEach(e=>e.classList.toggle('active',e.dataset.tab===next));$('page-title').textContent={summary:'Resumen',guests:'Invitados',tables:'Mesas',settings:'Invitación'}[next];window.scrollTo(0,0)}
document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>navigate(b.dataset.tab));document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>navigate(b.dataset.jump));document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
$('login-form').onsubmit=async e=>{e.preventDefault();$('login-btn').disabled=true;status('login-status','Comprobando…');try{await api('/api/admin/login',{password:$('password').value});$('password').value='';status('login-status','');await load()}catch(e){status('login-status',e.message)}finally{$('login-btn').disabled=false}};
$('logout').onclick=async()=>{try{await api('/api/admin/logout',{});location.reload()}catch(e){notify(e.message,true)}};
$('refresh').onclick=async()=>{try{await load();notify('Datos actualizados.')}catch(e){notify(e.message,true)}};
function tableById(id){return state.tables.find(t=>t.id===id)}
function pill(s){return el('span','status-pill '+s,labels[s]||labels.pending)}
function count(s){return state.guests.filter(g=>g.status===s).length}
function renderSummary(){const m=$('metrics');m.replaceChildren();let total=state.guests.length,yes=count('yes'),pending=count('pending'),no=count('no');for(const [lbl,n,cls] of [['Invitaciones',state.invitations.length,''],['Personas invitadas',total,''],['Confirmados',yes,'confirmed'],['Pendientes',pending,'pending'],['No asisten',no,'declined']]){let box=el('article','metric '+cls);box.append(el('small','',lbl),el('strong','',n));m.append(box)}let p=$('progress');p.replaceChildren();let bar=el('div','bar');for(let [n,cls] of [[yes,'yes'],[pending,'pending'],[no,'no']]){let s=el('span','bar-'+cls);s.style.width=(total?n/total*100:0)+'%';bar.append(s)}p.append(bar);let l=el('div','legend');for(const [lbl,n,c] of [['Confirmados',yes,'#718d72'],['Pendientes',pending,'#c59f63'],['No asisten',no,'#a65862']]){let r=el('div','legend-row'),dot=el('span','legend-dot');dot.style.background=c;r.append(dot,el('span','',lbl),el('strong','',n));l.append(r)}p.append(l);$('response-foot').textContent=total?Math.round((yes+no)/total*100)+'% de invitados han respondido.':'Añade los invitados para empezar.';const ts=$('table-summary');ts.replaceChildren();let capacity=state.tables.reduce((a,t)=>a+t.capacity,0),assigned=state.guests.filter(g=>g.tableId).length;for(let [a,b] of [['Mesas creadas',state.tables.length],['Plazas disponibles',Math.max(0,capacity-assigned)],['Invitados asignados',assigned],['Sin asignar',total-assigned]]){let r=el('div','table-stat');r.append(el('span','',a),el('strong','',b));ts.append(r)}const rec=$('recent');rec.replaceChildren();let gs=state.guests.filter(g=>g.respondedAt).sort((a,b)=>b.respondedAt-a.respondedAt).slice(0,7);if(!gs.length)rec.append(empty('Todavía no hay confirmaciones.'));else gs.forEach(g=>{const r=el('div','recent-row'),person=el('div');person.append(el('strong','',g.name),el('small','',new Date(g.respondedAt*1000).toLocaleString('es-ES')));r.append(person,pill(g.status));rec.append(r)})}
function linkFor(g){return 'https://marlenygaliaskar.saleevastudio.com/invitacion#'+g.code}
async function copy(text){try{await navigator.clipboard.writeText(text);notify('Enlace copiado.')}catch{prompt('Copia este enlace:',text)}}
function renderGuests(){
 const q=$('search').value.toLocaleLowerCase().trim(),f=$('filter').value;
 const list=$('guest-list');list.replaceChildren();let visible=0,persons=0;
 for(const inv of state.invitations){
  const members=inv.memberIds.map(id=>state.guests.find(g=>g.id===id)).filter(Boolean);
  if(q&&![inv.name,inv.groupName,...members.map(g=>g.name)].join(' ').toLocaleLowerCase().includes(q))continue;
  if(f&&!members.some(g=>f==='unassigned'?!g.tableId:g.status===f))continue;
  visible++;persons+=members.length;
  const block=el('article','invite-group'),header=el('div','invite-head'),title=el('div','invite-title');
  title.append(el('strong','',inv.name),el('small','muted',inv.capacity+' '+(inv.capacity===1?'plaza':'plazas')+' · '+members.filter(g=>g.status==='yes').length+' confirmadas'+(inv.groupName?' · '+inv.groupName:'')));
  const action=btn('Copiar enlace',()=>copy(linkFor(inv)),'btn small');
  const download=btn('Descargar portada con QR',()=>downloadCover(inv,download))
  const actions=el('div','cover-actions');actions.append(action,download)
  header.append(title,actions);block.append(header);
  const items=el('div','invite-members');
  for(const g of members){
   const r=el('div','invite-person'),p=el('div','invite-person-name');
   p.append(el('strong','',g.name),el('small','muted',tableById(g.tableId)?.name||'Sin mesa'));
   r.append(p,pill(g.status));
   if(g.arrivedAt)r.append(el('small','', 'Entrada registrada'));
   r.append(btn('Editar',()=>openGuest(g)));items.append(r);
  }
  block.append(items);list.append(block);
 }
 $('guest-count').textContent=visible+' de '+state.invitations.length+' invitaciones · '+persons+' personas';
 if(!visible)list.append(empty(state.guests.length?'No hay invitaciones que coincidan con el filtro.':'Todavía no hay invitados. Pulsa «Añadir invitado».'));
 const datalist=$('known-groups');datalist.replaceChildren();for(const name of new Set(state.invitations.map(x=>x.groupName).filter(Boolean)))datalist.append(new Option(name,name));
}
$('search').oninput=renderGuests;$('filter').onchange=renderGuests;
function seatGroups(people){
 const groups=new Map()
 for(const g of people){
  const k=g.invitationId
  if(!groups.has(k))groups.set(k,[])
  groups.get(k).push(g)
 }
 return [...groups.values()].sort((a,b)=>a[0].groupName.localeCompare(b[0].groupName,'es',{numeric:true})||a[0].createdAt-b[0].createdAt)
}
function arrange(t,people){
 const blocks=seatGroups(people),saved=t.layout
 const ids=people.map(g=>g.id).sort().join(',')
 if(saved&&saved.flat().slice().sort().join(',')===ids){
  const sides=saved.map(side=>side.map(id=>people.find(g=>g.id===id)))
  if(blocks.every(b=>sides.some(side=>{const i=side.indexOf(b[0]);return i>=0&&b.every(g=>side.slice(i,i+b.length).includes(g))})))return sides
 }
 if(saved){
  const kept=saved.map(side=>side.map(id=>people.find(g=>g.id===id)).filter(Boolean))
  const old=kept.flat()
  const missing=blocks.filter(b=>!b.some(g=>old.includes(g)))
  if(old.length&&old.length+missing.flat().length===people.length&&blocks.every(b=>missing.includes(b)||kept.some(side=>{const indexes=b.map(g=>side.indexOf(g));return Math.min(...indexes)>=0&&Math.max(...indexes)-Math.min(...indexes)===b.length-1}))){
   for(const block of missing){
    const i=kept[0].length<=kept[1].length?0:1
    if(i===0)kept[i].unshift(...block);else kept[i].push(...block)
   }
   if(Math.abs(kept[0].length-kept[1].length)<=1)return kept
  }
 }
 const choices=new Map([[0,[]]])
 for(const b of blocks)for(const [n,picked] of [...choices])if(!choices.has(n+b.length))choices.set(n+b.length,[...picked,b])

 const size=[...choices.keys()].sort((a,b)=>Math.abs(a-Math.ceil(people.length/2))-Math.abs(b-Math.ceil(people.length/2))||b-a)[0]
 const left=choices.get(size)
 const right=blocks.filter(b=>!left.includes(b))
 // Prefer individual invitations at the ends of a new plan.
 const first=left.findIndex(b=>b.length===1)
 if(first>0)left.unshift(...left.splice(first,1))
 const last=right.findIndex(b=>b.length===1)
 if(t.capacity%2===0&&last>=0)right.push(...right.splice(last,1))
 return [left.flat(),right.flat()]
}
function paintTable(t,card){
 const people=state.guests.filter(g=>g.tableId===t.id)
 let sides=arrange(t,people),selected=null
 const head=el('div','row')
 head.append(el('h4','grow',t.name),btn('Editar',()=>openTable(t)))
 const stats=el('p','muted',people.length+' / '+t.capacity+' plazas · '+people.filter(g=>g.status==='yes').length+' sí · '+people.filter(g=>g.status==='pending').length+' pendientes · '+people.filter(g=>g.status==='no').length+' bajas')
 const plan=el('div','chair-map'),hint=el('p','plan-hint'),controls=el('div','plan-actions')
 const frame=el('div',matchMedia('(max-width:760px)').matches?'plan-frame rotated':'plan-frame')
 frame.append(plan)
 const toggle=btn('Girar plano',()=>{frame.classList.toggle('rotated');frame.scrollLeft=0})
 head.append(toggle)
 card.append(head,stats,hint,controls,frame)
 function draw(){
  plan.replaceChildren();controls.replaceChildren()
  hint.textContent=selected?'Selecciona otro grupo para intercambiar posiciones o pulsa Anterior o Siguiente.':'Toca un nombre para mover a toda la pareja o familia.'
  const blocks=sides.map(side=>{const result=[];for(const g of side){if(result.at(-1)?.[0].invitationId!==g.invitationId)result.push([]);result.at(-1).push(g)}return result})
  const limits=[Math.max(sides[0].length,Math.ceil(t.capacity/2)),Math.max(sides[1].length,Math.floor(t.capacity/2))]
  async function save(){
   const layout=blocks.map(side=>side.flat().map(g=>g.id))
   plan.inert=controls.inert=true
   try{await api('/api/admin/seating',{id:t.id,layout,previous:t.layout});t.layout=layout;sides=blocks.map(side=>side.flat());selected=null;notify('Posiciones guardadas.')}
   catch(err){notify(err.message,true)}
   finally{plan.inert=controls.inert=false;draw()}
  }
  function swap(i,j){
   const [a,b]=selected
   if(a===i&&b===j){selected=null;draw();return}
   const x=blocks[a][b],y=blocks[i][j]
   if(a!==i&&(sides[a].length-x.length+y.length>limits[a]||sides[i].length-y.length+x.length>limits[i])){notify('Elige un grupo del mismo tamaño para mantener el aforo de cada lado.',true);return}
   blocks[a][b]=y;blocks[i][j]=x;save()
  }
  if(selected){
   const [i,j]=selected
   for(const [label,d] of [['Anterior',-1],['Siguiente',1]]){
    const button=btn(label,()=>swap(i,j+d));button.disabled=!blocks[i][j+d];controls.append(button)
   }
   controls.append(btn('Cancelar',()=>{selected=null;draw()}))
  }
  const lengths=[Math.ceil(t.capacity/2),Math.floor(t.capacity/2)]
  if(sides[1].length>sides[0].length)lengths.reverse()
  const lead=lengths[0]>=lengths[1]?0:1
  const top=el('div','chair-end north'),bottom=el('div','chair-end south')
  const board=el('div','banquet-board')
  board.append(el('strong','',t.name),el('span','',t.capacity+' plazas'))
  plan.append(top,board,bottom)
  for(let i=0;i<2;i++){
   const col=el('div','chair-line '+(i?'east':'west'))
   const slots=blocks[i].flatMap((group,j)=>group.map(g=>({g,j,group})))
   while(slots.length<lengths[i])slots.push({})
   const first=i===lead, last=!first&&t.capacity%2===0
   function chair(item,place,number){
    const {g,j,group}=item
    const active=g&&selected?.[0]===i&&selected[1]===j
    const box=btn('',()=>{if(selected)swap(i,j);else{selected=[i,j];draw()}},'plan-chair '+(g?.status||'empty-chair')+(active?' picked':''))
    box.disabled=!g
    box.setAttribute('aria-pressed',String(!!active))
    const name=g?g.name.replace(/^Pendiente · /,''):'Libre'
    const tag=el('small','',number)
    if(group?.length>1)tag.append(el('i','',group.length===2?'Pareja':'Familia'))
    box.append(tag,el('strong','',name),el('span','',g?labels[g.status]:''))
    box.title=number+' · '+name
    place.append(box)
   }
   if(first)chair(slots.shift(),top,'Cabecera 1')
   if(last)chair(slots.pop(),bottom,'Cabecera 2')
   slots.forEach((item,k)=>chair(item,col,(i?'B':'A')+(k+1)))
   plan.append(col)
  }

 }
 draw()
}
function renderTables(){let root=$('tables-list');root.replaceChildren();if(!state.tables.length)root.append(empty('Crea la primera mesa y define su capacidad.'));for(const t of state.tables){const card=el('article','table-card');paintTable(t,card);root.append(card)}let un=$('unassigned-list');un.replaceChildren();let gs=seatGroups(state.guests.filter(g=>!g.tableId)).flat();if(!gs.length){un.append(empty('No hay invitados pendientes de asignación.'));return}for(let g of gs){let r=el('div','unassigned-row'),p=el('div','grow',g.name);r.append(p,pill(g.status),btn('Asignar',()=>openGuest(g)));un.append(r)}}
function openGuest(g){const f=$('guest-form');f.reset();status('guest-dialog-status','');$('guest-dialog-title').textContent=g?'Editar invitado':'Añadir invitado';f.elements.id.value=g?.id||'';f.elements.name.value=g?.name||'';f.elements.groupName.value=g?.groupName||'';f.elements.status.value=g?.status||'pending';f.elements.note.value=g?.note||'';let s=f.elements.tableId;s.replaceChildren(new Option('Sin asignar',''));for(let t of state.tables){let n=state.guests.filter(x=>x.tableId===t.id&&x.id!==g?.id).length;const o=new Option(t.name+' ('+n+'/'+t.capacity+')',t.id);o.disabled=n>=t.capacity&&g?.tableId!==t.id;s.add(o)}s.value=g?.tableId||'';show('existing-code',!!g);show('delete-guest',!!g);if(g){$('guest-code').textContent=g.code;$('copy-invite').onclick=()=>copy(linkFor(g));$('regen-code').onclick=async()=>{if(!confirm('¿Regenerar el código de toda esta invitación? El enlace anterior dejará de funcionar.'))return;try{let r=await api('/api/admin/regenerate',{id:g.invitationId});await load();$('guest-dialog').close();openGuest(state.guests.find(x=>x.id===g.id));notify('Nuevo código generado.')}catch(e){status('guest-dialog-status',e.message)}};$('delete-guest').onclick=async()=>{if(!confirm('¿Eliminar esta persona y su respuesta? Si era la persona titular del enlace, tendrás que volver a compartir el enlace del grupo.'))return;try{await api('/api/admin/guest/delete',{id:g.id});$('guest-dialog').close();await load();notify('Invitado eliminado.')}catch(e){status('guest-dialog-status',e.message)}}}$('guest-dialog').showModal()}
$('quick-add').onclick=$('add-guest').onclick=()=>openGuest();$('guest-form').onsubmit=async e=>{e.preventDefault();let b=e.submitter;b.disabled=true;let v=Object.fromEntries(new FormData(e.target));const old=state.guests.find(g=>g.id===v.id);if(old&&old.groupName!==v.groupName.trim()&&!confirm('Cambiar el grupo puede invalidar su enlace anterior. ¿Continuar?')){b.disabled=false;return}try{let r=await api('/api/admin/guest/save',v);$('guest-dialog').close();await load();if(!v.id){navigate('guests');openGuest(state.guests.find(x=>x.id===r.id));notify('Invitado creado. Copia el enlace de su invitación.')}else notify('Invitado actualizado.')}catch(e){status('guest-dialog-status',e.message)}finally{b.disabled=false}};
function openTable(t){const f=$('table-form');f.reset();status('table-dialog-status','');$('table-dialog-title').textContent=t?'Editar mesa':'Crear mesa';f.elements.id.value=t?.id||'';f.elements.name.value=t?.name||'';f.elements.capacity.value=t?.capacity||8;show('delete-table',!!t);const m=$('table-members');m.replaceChildren();if(t){let gs=arrange(t,state.guests.filter(g=>g.tableId===t.id)).flat();m.append(el('p','muted',gs.length+' invitados asignados'));if(gs.length)m.append(el('p','',gs.map(g=>g.name).join(' · ')));$('delete-table').onclick=async()=>{if(!confirm('¿Eliminar esta mesa? Sus invitados quedarán sin mesa.'))return;try{await api('/api/admin/table/delete',{id:t.id});$('table-dialog').close();await load();notify('Mesa eliminada.')}catch(e){status('table-dialog-status',e.message)}}}$('table-dialog').showModal()}
$('add-table').onclick=()=>openTable();$('table-form').onsubmit=async e=>{e.preventDefault();let b=e.submitter;b.disabled=true;let v=Object.fromEntries(new FormData(e.target));try{await api('/api/admin/table/save',v);$('table-dialog').close();await load();notify('Mesa guardada.')}catch(e){status('table-dialog-status',e.message)}finally{b.disabled=false}};
const groups={
 'settings-family':[['introQuote','Frase de cabecera','textarea','full'],['brideParents','Padres de la novia','textarea'],['groomParents','Padres del novio','textarea'],['brideGrandparents','Abuelos de la novia','textarea'],['groomGrandparents','Abuelos del novio','textarea'],['sponsors','Padrinos','textarea','full']],
 'settings-gifts':[['adultNote','Aviso de solo adultos','textarea','full'],['giftNote','Mensaje de regalos','textarea','full'],['giftBank','Banco'],['giftHolder','Titular'],['giftAccount','N.º de cuenta o IBAN','text','full'],['giftMore','Otras opciones de regalo o pago','textarea','full']],'settings-basic':[['name1','Primer nombre'],['name2','Segundo nombre'],['date','Fecha de la boda','date'],['city','Ciudad y país'],['message','Mensaje de bienvenida','textarea','full']],'settings-venue':[['ceremonyName','Nombre de la ceremonia'],['ceremonyTime','Hora de la ceremonia','time'],['ceremonyAddress','Dirección o enlace de Google Maps de la ceremonia','textarea','full'],['partyName','Nombre de la celebración'],['partyFloor','Planta del salón (opcional)'],['partyTime','Hora del cóctel','time'],['partyAddress','Dirección o enlace de Google Maps de la celebración','textarea','full'],['dinnerTime','Hora del banquete','time'],['danceTime','Hora de la fiesta','time'],['ceremonyPhoto','Foto de la ceremonia (HTTPS)','url'],['partyPhoto','Foto del salón (HTTPS)','url']],'settings-rsvp':[['dress','Código de vestimenta'],['whiteNote','Nota sobre el color blanco'],['deadline','Fecha límite de confirmación','date'],['dressNote','Texto de vestimenta','textarea','full']],'settings-music':[['musicUrl','Enlace de YouTube o audio HTTPS','url','full']]};
function renderSettings(){const f=$('settings-form');for(const [id,entries] of Object.entries(groups)){let root=$(id);root.replaceChildren();for(const [name,title,type='text',cls=''] of entries){const div=el('div',cls),label=el('label','',title);label.htmlFor='setting-'+name;let control=el(type==='textarea'?'textarea':'input');if(type!=='textarea')control.type=type;control.id='setting-'+name;control.name=name;control.value=state.settings[name]||'';control.maxLength=type==='textarea'?1500:700;control.required=['name1','name2','date','city','dress'].includes(name);div.append(label,control);root.append(div)}}$('setting-partyFloor').maxLength=12
 const panel=el('div','full stack'),list=el('div','stack'),add=el('button','btn secondary','Añadir actividad')
 list.id='party-program'
 function appendActivity(item={}){
 const row=el('div','field-grid'),time=el('input'),title=el('input'),remove=el('button','btn secondary','Quitar actividad')
 time.type='time';time.required=title.required=true
 time.value=item.time||'';title.value=item.title||'';title.maxLength=100;title.placeholder='Ej. Primer baile'
 const a=el('label','','Hora'),b=el('label','','Actividad del salón')
 a.append(time);b.append(title);remove.type='button';remove.onclick=()=>row.remove()
 row.append(a,b,remove);list.append(row);return title
 }
 for(const item of state.settings.program||[])appendActivity(item)
 add.type='button';add.onclick=()=>appendActivity().focus()
 panel.append(el('h3','','Programa del salón'),el('p','notice','Añade actividades al cóctel, banquete y fiesta. Se ordenan por hora. Las anteriores a las 08:00 corresponden a la madrugada siguiente.'),list,add)
 $('settings-venue').append(panel)
 f.elements.showTables.checked=!!state.settings.showTables;show('remove-music',!!state.settings.musicFile);$('music-file-name').textContent=state.settings.musicFile?'Archivo activo: '+state.settings.musicFile.name+' ('+Math.round(state.settings.musicFile.size/1024)+' KB)':'No hay archivo cargado.'}
$('settings-form').onsubmit=async e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f));v.program=Array.from($('party-program').children,row=>({time:row.querySelector('input[type=time]').value,title:row.querySelector('input:not([type=time])').value}));v.showTables=f.elements.showTables.checked;e.submitter.disabled=true;try{await api('/api/admin/settings/save',v);await load();notify('Invitación actualizada.')}catch(e){notify(e.message,true)}finally{e.submitter.disabled=false}};
$('test-music').onclick=()=>{let u=state.settings.musicFile?location.origin+'/api/music':$('setting-musicUrl').value;try{if(new URL(u).protocol!=='https:')throw Error();const a=$('test-audio');a.pause();show('test-audio',false)
const box=$('video-preview');box.replaceChildren();box.hidden=true
const id=youtubeId(u)
if(id){mountVideo(box,id);status('test-music-status','Solo vista previa. Para que la canción suene en la invitación, sube el archivo de audio.');return}
a.src=u;show('test-audio');a.play().then(()=>status('test-music-status','Reproduciendo la música.')).catch(()=>status('test-music-status','El navegador no pudo reproducir el archivo. Comprueba que sea un enlace directo y público.'))}catch{status('test-music-status','Introduce una URL HTTPS válida.')}};

$('upload-music').onclick=async()=>{const file=$('music-file').files?.[0];if(!file){status('test-music-status','Selecciona un archivo.');return}if(file.size>6*1024*1024||file.size<1){status('test-music-status','El archivo debe ser de máximo 6 MB.');return}const ext=file.name.split('.').pop().toLowerCase();const mime={mp3:'audio/mpeg',m4a:'audio/mp4',ogg:'audio/ogg',wav:'audio/wav'}[ext];if(!mime){status('test-music-status','Selecciona un archivo MP3, M4A, OGG o WAV.');return}$('upload-music').disabled=true;status('test-music-status','Subiendo archivo…');try{const r=await fetch('/api/admin/music/upload',{method:'POST',headers:{'Content-Type':mime,'X-Wedding-Filename':encodeURIComponent(file.name)},body:file,credentials:'same-origin'});let j=await r.json();if(!r.ok)throw Error(j.error||'No se pudo subir el archivo.');await load();$('music-file').value='';notify('Música guardada.');status('test-music-status','El archivo cargado tiene prioridad sobre el enlace de audio.')}catch(e){status('test-music-status',e.message)}finally{$('upload-music').disabled=false}};
$('remove-music').onclick=async()=>{if(!confirm('¿Eliminar el archivo de música? Si existe un enlace guardado, se utilizará en su lugar.'))return;try{await api('/api/admin/music/delete',{});await load();$('test-audio').pause();show('test-audio',false);notify('Archivo eliminado.')}catch(e){status('test-music-status',e.message)}};

$('export').onclick=()=>{const safe=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};let rows=[['Nombre','Grupo','Asistencia','Mesa','Código','Enlace','Mensaje','Fecha de respuesta'],...state.guests.map(g=>[g.name,g.groupName,labels[g.status],tableById(g.tableId)?.name||'',g.code,linkFor(g),g.note,g.respondedAt?new Date(g.respondedAt*1000).toISOString():''])];const u=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(safe).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));let a=el('a');a.href=u;a.download='Invitados-Marlen-Galiaskar.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)};
$('export-links').onclick=()=>{
 const safe=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 const rows=[['Invitación','Grupo','Plazas','Confirmados','Código','Enlace'],...state.invitations.map(i=>[i.name,i.groupName,i.capacity,state.guests.filter(g=>g.invitationId===i.id&&g.status==='yes').length,i.code,linkFor(i)])];
 const u=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(safe).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));let a=el('a');a.href=u;a.download='Invitaciones-Marlen-Galiaskar.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)
};
function renderAll(){renderSummary();renderGuests();renderTables();renderSettings();if(tab==="settings")refreshGallery()}
load().catch(()=>{show('app',false);show('login')});

const panel=el('article','panel')
panel.append(el('h3','','Control de entrada'),el('p','','La clave dura 12 horas. Al renovarla se invalida la anterior. Comparte la clave solo con seguridad.'))
const link=el('a','','Abrir acceso del guardia');link.href='/puerta';link.target='_blank'
const info=el('p')
async function issue(stop){if(!confirm(stop?'¿Anular la clave del guardia?':'¿Crear una clave de turno y anular la anterior?'))return
try{const j=await api('/api/admin/door',{stop});info.textContent=j.key?'Clave de turno · '+j.key:'Acceso revocado'}catch(e){notify(e.message,true)}}
panel.append(link,info,btn('Crear clave de turno',()=>issue(false)),btn('Revocar',()=>issue(true)))
$('tab-summary').append(panel)

async function refreshGallery(){
 refreshPictures()
 try{
  const {ids}=await api('/api/gallery'),list=$('gallery-items')
  list.replaceChildren()
  ids.forEach((id,i)=>{
   const card=el('article'),img=el('img')
   img.src='/api/gallery/'+id;img.alt='Foto '+(i+1);img.loading='lazy'
   async function change(delta){
    if(!delta&&!confirm('¿Eliminar esta foto de todas las invitaciones?'))return
    try{await api('/api/gallery/'+(delta?'move':'delete'),{id,delta});await refreshGallery()}
    catch(e){notify(e.message,true)}
   }
   const back=btn('←',()=>change(-1)),forward=btn('→',()=>change(1))
   back.disabled=i===0;forward.disabled=i===ids.length-1
   back.setAttribute('aria-label','Mover antes');forward.setAttribute('aria-label','Mover después')
   card.append(img,back,forward,btn('Eliminar',()=>change(0)))
   list.append(card)
  })
 }catch(e){status('gallery-status',e.message)}
}
$('gallery-files').onchange=async function(){
 const files=Array.from(this.files)
 this.value='';this.disabled=true
 let done=0
 const failed=[]
 for(const file of files){
  status('gallery-status','Preparando foto '+(done+failed.length+1)+' de '+files.length+'…')
  try{await uploadPicture(file,'/api/gallery/upload');done++}catch{failed.push(file.name)}
 }
 this.disabled=false
 status('gallery-status',done+' fotos guardadas.'+(failed.length?' No se pudieron añadir '+failed.join(', ')+'. Prueba con JPG o PNG.':''))
 await refreshGallery()
}

function drawCover(canvas,inv,s,paper,seal){
 canvas.width=1080;canvas.height=1920
 const c=canvas.getContext('2d')
 c.drawImage(paper,-100,0,1280,1920)
 c.fillStyle='#47001699';c.fillRect(0,0,1080,1920)
 c.textAlign='center';c.textBaseline='middle'
 function line(str,y,size,width=900,italic=false){
  c.font=(italic?'italic ':'')+size+'px Wedding, Georgia, serif'
  c.fillStyle='#fff9f3';c.fillText(str,540,y,width)
 }
 line('De',82,48,500,true)
 line('Marlen Rosa Andrade Blanco',181,74,946,true)
 line('&',269,62,160,true)
 line('Galiaskar Damirovich Saleev',359,74,946,true)
 line('Con cariño para',482,52,780,true)
 const name=inv.name.trim().replace(/\s+/g,' ')
 let lines=[],size=68
 for(;size>=28;size-=2){
  c.font=size+'px Wedding, Georgia, serif'
  const width=t=>c.measureText(t).width
  if(width(name)<=872){lines=[name];break}
  const pair=name.split(' y ')
  if(pair.length===2&&width(pair[0])<=872&&width('y '+pair[1])<=872){
   lines=[pair[0],'y '+pair[1]];break
  }
  if(pair.length===2&&size>46)continue
  lines=['']
  for(const word of name.split(' ')){
   const last=lines.length-1,trial=(lines[last]+' '+word).trim()
   if(lines[last]&&width(trial)>872)lines.push(word)
   else lines[last]=trial
  }
  if(lines.length*size*1.14<=228&&lines.every(v=>width(v)<=872))break
 }
 size=Math.min(size,200/lines.length)
 lines.forEach((v,i)=>line(v,646+(i-(lines.length-1)/2)*size*1.14,size,872))
 c.save();c.shadowOffsetY=14;c.shadowBlur=26;c.shadowColor='#210009cc'
 c.drawImage(seal,380,800,320,320);c.restore()
 const qr=new CoverQR(5,0)
 qr.addData(linkFor(inv));qr.make()
 const n=qr.getModuleCount(),cell=6,side=(n+8)*cell,x=(1080-side)/2,y=1212
 c.fillStyle='#ffffff';c.fillRect(x,y,side,side)
 c.fillStyle='#330713'
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(qr.isDark(i,j))c.fillRect(x+(j+4)*cell,y+(i+4)*cell,cell,cell)
 line('Escanea para abrir tu invitación',1542,43,850,true)
 line(s.date.split('-').reverse().join('  ·  '),1720,56)
 line(s.city,1795,46,850,true)
}
async function downloadCover(inv,button){
 button.disabled=true;button.textContent='Preparando portada…'
 try{
  const asset=name=>new Promise((resolve,reject)=>{
   const img=new Image();img.crossOrigin='anonymous';img.onload=()=>resolve(img);img.onerror=reject
   img.src='https://saleevastudio.github.io/boda/'+name+'.webp'
  })
  const [paper,seal]=await Promise.all([asset('relieve-vino'),asset('lacre-plata'),document.fonts.load('italic 54px Wedding'),document.fonts.load('54px Wedding')])
  const canvas=el('canvas')
  drawCover(canvas,inv,state.settings,paper,seal)
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  const a=el('a');a.href=URL.createObjectURL(blob)
  a.download='Invitación - '+inv.name.replace(/[\\/:*?"<>|]/g,' ').slice(0,100)+'.png'
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }catch{notify('No se pudo preparar la portada. Comprueba tu conexión e inténtalo de nuevo.',true)}
 finally{button.disabled=false;button.textContent='Descargar portada con QR'}
}

async function uploadPicture(file,path){
  let image
  try{
   image=await createImageBitmap(file,{imageOrientation:'from-image'})
   const canvas=el('canvas'),scale=Math.min(1,1800/Math.max(image.width,image.height))
   canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale))
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.drawImage(image,0,0,canvas.width,canvas.height)
   let blob
   for(const q of [.94,.86,.75,.6,.5]){
    blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',q))
    if(blob&&blob.size<=1400000)break
   }
   if(!blob)throw Error()
   const r=await fetch(path,{method:'POST',body:blob})
   if(!r.ok)throw Error()
  }finally{image?.close()}
}
async function refreshPictures(){
 try{
  const {slots}=await api('/api/gallery/pictures')
  $('family-pictures').replaceChildren();$('gift-picture').replaceChildren()
  for(const [key,title] of [['header','Foto de cabecera'],['family','Foto después de la familia'],['gift','QR de regalos']]){
   const path='/api/gallery/picture/'+key
   const box=el('div','picture-slot'),input=el('input')
   input.type='file';input.accept='image/*';input.hidden=true
   box.append(el('strong','',title),input)
   if(slots.includes(key)){
    const photo=el('img');photo.src=path;photo.alt=title;box.append(photo)
    box.append(btn('Eliminar',async()=>{
     if(!confirm('¿Eliminar esta imagen de la invitación?'))return
     try{await api(path,{remove:true});await refreshPictures()}catch(e){notify(e.message,true)}
    }))
   }
   const add=btn(slots.includes(key)?'Sustituir imagen':'Subir imagen',()=>input.click())
   input.onchange=async()=>{
    if(!input.files.length)return
    add.disabled=true;add.textContent='Subiendo…'
    try{await uploadPicture(input.files[0],path);notify('Imagen guardada.');await refreshPictures()}
    catch{notify('No se pudo guardar la imagen. Prueba con JPG o PNG.',true);input.value='';add.disabled=false;add.textContent='Reintentar'}
   }
   box.append(add);$(key==='gift'?'gift-picture':'family-pictures').append(box)
  }
 }catch(e){notify('No se pudieron cargar las imágenes.',true)}
}
