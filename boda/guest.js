const $=id=>document.getElementById(id);
let data=null, timer=null, preview=false;
const fmt=(v)=>new Intl.DateTimeFormat('es-ES',{dateStyle:'long',timeZone:'UTC'}).format(new Date(v+'T12:00:00Z'));
const text=(id,v)=>{$(id).textContent=v??''};
const show=(id,on=true)=>{$(id).hidden=!on};
const setStatus=(id,v,ok=false)=>{text(id,v);$(id).classList.toggle('good',ok)};
async function api(path,body){const r=await fetch(path,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),credentials:'same-origin',cache:'no-store'});let j;try{j=await r.json()}catch{throw new Error('No se pudo conectar. Inténtalo de nuevo.')}if(!r.ok)throw new Error(j.error||'No se pudo completar la operación.');return j}
function fillReady(d){data=d;show('code-screen',false);show('ready-screen');text('ready-name',d.guest.name);const g=document.querySelector('.gate-bottom');g.children[0].textContent=d.settings.date.split('-').reverse().join(' · ');g.children[2].textContent=d.settings.city;if(d.settings.musicFile||d.settings.musicUrl){$('audio').src=d.settings.musicFile?'/api/music':d.settings.musicUrl;$('audio').preload='metadata'}else{$('audio').removeAttribute('src')}}
async function verify(code){$('verify').disabled=true;setStatus('gate-status','Comprobando invitación…');try{let d=await api('/api/guest/login',{code});fillReady(d);history.replaceState(null,'',location.pathname);$('code').value='';setStatus('gate-status','')}catch(e){setStatus('gate-status',e.message)}finally{$('verify').disabled=false}}
$('code-form').addEventListener('submit',e=>{e.preventDefault();verify($('code').value.trim())});
async function init(){const p=new URLSearchParams(location.search);preview=p.get('preview')==='1';if(preview){try{let d=await api('/api/admin/preview');fillReady(d);return}catch{setStatus('gate-status','La vista previa requiere acceder al panel de administración.');preview=false}}
let fragment=location.hash.slice(1);if(fragment){history.replaceState(null,'',location.pathname);if(/^[A-Z0-9-]{8,64}$/i.test(fragment)){ $('code').value=fragment;await verify(fragment);return}}
try{fillReady(await api('/api/guest/me'))}catch{/* anonymous */}
}
function setEvent(prefix,s){text(prefix+'-name',s.name);text(prefix+'-time',s.time?('Hora: '+s.time):'Horario por confirmar');text(prefix+'-address',s.address||'Dirección por confirmar');const a=$(prefix+'-map');a.hidden=!s.address;if(s.address)a.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([s.name,s.address,data.settings.city].filter(Boolean).join(', '))}
function countdown(){clearInterval(timer);const target=new Date(data.settings.date+'T'+(data.settings.ceremonyTime||'00:00')+':00-04:00').getTime();function tick(){let diff=Math.max(0,Math.floor((target-Date.now())/1000));text('days',Math.floor(diff/86400));text('hours',String(Math.floor(diff%86400/3600)).padStart(2,'0'));text('mins',String(Math.floor(diff%3600/60)).padStart(2,'0'));text('secs',String(diff%60).padStart(2,'0'))}tick();timer=setInterval(tick,1000)}
function fillInvitation(){const {settings:s,guest:g}=data;document.title=s.name1+' & '+s.name2+' · Invitación';text('address-to','Para '+g.name);text('name1',s.name1);text('name2',s.name2);text('message',s.message);text('hero-date',s.date.split('-').reverse().join(' . '));text('city',s.city);text('count-date',fmt(s.date));text('event-date',fmt(s.date));text('event-city',s.city);setEvent('ceremony',{name:s.ceremonyName,time:s.ceremonyTime,address:s.ceremonyAddress});setEvent('party',{name:s.partyName,time:s.partyTime,address:s.partyAddress});fillSections(s);text('dress',s.dress);text('dress-note',s.dressNote);text('footer-names',s.name1+' & '+s.name2);text('rsvp-greeting',g.name+', nos haría mucha ilusión celebrar con '+(g.capacity>1?'vosotros.':'contigo.'));if(s.deadline){show('deadline');text('deadline','Por favor, confirma antes del '+fmt(s.deadline)+'.')}else show('deadline',false);if(g.table){show('table-info');text('table-info','Tu mesa: '+g.table)}else show('table-info',false);$('note').value=g.note||'';renderRSVP(g);if(g.status==='yes'||g.status==='no')setStatus('rsvp-status','Tu respuesta está registrada. Puedes modificarla si lo necesitas.',true);show('preview-note',preview);displayPass(g);countdown()}
function play(){if(!data.settings.musicFile&&!data.settings.musicUrl)return;show('music');$('audio').play().then(()=>{ $('music').classList.add('playing');$('music').setAttribute('aria-label','Pausar música');$('music').title='Pausar música'}).catch(()=>{ $('music').classList.remove('playing');$('music').setAttribute('aria-label','Reproducir música');$('music').title='Reproducir música'})}
$('music').onclick=()=>{if($('audio').paused)play();else{$('audio').pause();$('music').classList.remove('playing');$('music').setAttribute('aria-label','Reproducir música');$('music').title='Reproducir música'}};
$('open').onclick=async()=>{if(!data)return;$('open').disabled=true;play();$('envelope').classList.add('opening');
 await scatterPetals();
 $('petals').replaceChildren();
 fillInvitation();show('invitation');
 const motion=Element.prototype.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(motion){
  const gate=$('gate')
  gate.classList.add('dissolve')
  const fade=gate.animate([{opacity:1,filter:'blur(0)'},{opacity:0,filter:'blur(12px)'}],{duration:1250,easing:'ease-in-out',fill:'forwards'})
  fade.finished.catch(()=>{}).then(()=>show('gate',false))
  $('invitation').animate([{opacity:0,filter:'blur(14px)'},{opacity:1,filter:'blur(0)'}],{duration:1450,easing:'ease-in-out'})
 }else show('gate',false);
 window.scrollTo(0,0);if('IntersectionObserver'in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const o=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');o.unobserve(e.target)}}),{threshold:.12});document.querySelectorAll('.reveal').forEach(el=>{el.classList.add('will-reveal');o.observe(el)})}};
$('rsvp-form').onsubmit=async e=>{e.preventDefault();if(preview){setStatus('rsvp-status','Vista previa: no se guardan confirmaciones.',true);return}const f=new FormData(e.target),status=f.get('attending');let members; if(data.guest.capacity>1||data.guest.members?.some(m=>m.editable||m.arrived)){members=data.guest.members.map(m=>({id:m.id,status:m.arrived?m.status:f.get('attendance-'+m.id),...(m.editable?{name:m.arrived?m.name:f.get('name-'+m.id)||m.name}: {})}))}$('rsvp-send').disabled=true;setStatus('rsvp-status','Guardando…');try{const d=await api('/api/guest/rsvp',{status,members,note:$('note').value});data.guest=d.guest;renderRSVP(d.guest);displayPass(d.guest);setStatus('rsvp-status',d.guest.status==='yes'?'¡Gracias! La asistencia está confirmada.':'Gracias por avisarnos. La respuesta se ha guardado.',true)}catch(err){setStatus('rsvp-status',err.message)}finally{$('rsvp-send').disabled=false}};
$('leave').onclick=async()=>{if(preview){window.close();location.href='/gestion';return}try{await api('/api/guest/logout',{})}catch{}location.href='/invitacion'};
function escapeICS(s){return String(s||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;')}
$('calendar').onclick=()=>{const s=data.settings;const [y,m,d]=s.date.split('-');const next=new Date(Date.UTC(+y,+m-1,+d+1)).toISOString().slice(0,10).replace(/-/g,'');const date=s.date.replace(/-/g,'');let lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Boda//Invitacion//ES','BEGIN:VEVENT','UID:marlen-galiaskar-'+date+'@wedding','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d{3}/g,''),'DTSTART;VALUE=DATE:'+date,'DTEND;VALUE=DATE:'+next,'SUMMARY:'+escapeICS('Boda de '+s.name1+' y '+s.name2),'LOCATION:'+escapeICS(s.city),'DESCRIPTION:'+escapeICS('Ceremonia: '+(s.ceremonyAddress||'por confirmar')+' '+(s.ceremonyTime||'')+'\nCelebración: '+(s.partyAddress||'por confirmar')+' '+(s.partyTime||'')),'END:VEVENT','END:VCALENDAR'];const url=URL.createObjectURL(new Blob([lines.join('\r\n')+'\r\n'],{type:'text/calendar'}));const a=document.createElement('a');a.href=url;a.download='Boda-Marlen-Galiaskar.ics';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
init();

function make(tag,cls,content){const node=document.createElement(tag);if(cls)node.className=cls;if(content!==undefined)node.textContent=content;return node}
function renderRSVP(g){
 const members=g.members||[], grouped=members.length>1||members.some(m=>m.editable||m.arrived);
 show('single-response',!grouped);show('family-response',grouped);
 document.querySelectorAll('input[name=attending]').forEach(x=>{x.disabled=grouped;x.checked=x.value===g.status});
 const root=$('member-responses');root.replaceChildren();
 if(!grouped)return;
 text('family-capacity','Invitación para un máximo de '+g.capacity+' '+(g.capacity===1?'persona':'personas')+'. Confirma cada plaza.');
 for(const m of members){
  const card=make('div','family-member'),title=make('strong','',m.name||m.label||'Acompañante');card.append(title);
  if(m.arrived){card.append(make('p','member-state','Entrada registrada'));root.append(card);continue}
  const selector=make('select','member-answer');selector.name='attendance-'+m.id;selector.setAttribute('aria-label','Asistencia de '+(m.name||m.label));selector.required=true;
  selector.add(new Option('Selecciona asistencia',''));selector.add(new Option('Sí, asistirá','yes'));selector.add(new Option('No asistirá','no'));selector.value=m.status==='pending'?'':m.status;card.append(selector);
  if(m.editable){
   const label=make('label','member-label','Nombre y apellido');const field=make('input','member-name');field.name='name-'+m.id;field.placeholder='Nombre y apellido';field.maxLength=120;field.value=m.name||'';label.append(field);card.append(label);
   const adjust=()=>{label.hidden=selector.value!=='yes';field.required=selector.value==='yes';field.disabled=selector.value!=='yes'};selector.onchange=adjust;adjust();
  }
  if(m.table)card.append(make('small','','Mesa: '+m.table));root.append(card)
 }
}
function displayPass(g){
 let p=$('door-pass');
 if(!p){p=make('div','door-pass');p.id='door-pass';$('rsvp').append(p)}
 const passes=g.members?.filter(m=>m.pass)||[];
 p.replaceChildren();p.hidden=!passes.length;
 if(!passes.length)return;
 p.append(make('h3','','Pases de entrada'),make('p','','Muestra los pases de las personas presentes al guardia de seguridad.'));
 for(const m of passes){const row=make('div','entry-ticket');row.append(make('span','',m.name),make('strong','',m.pass));p.append(row)}
}

async function scatterPetals(){
 if(!Element.prototype.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const layer=$('petals'),flights=[]
 for(let i=0;i<24;i++){
  const petal=make('i','rose-petal'),drift=(i%2?1:-1)*(6+Math.random()*12)
  petal.style.width=(19+Math.random()*34)+'px'
  petal.style.left=(5+(i*37)%90)+'%'
  petal.style.top='-9vh'
  layer.append(petal)
  const flight=petal.animate(Array.from({length:9},(_,j)=>{
   const t=j/8,x=drift*Math.sin(t*6+i),y=121*t
   return {transform:'translate3d('+x+'vw,'+y+'vh,0) rotate('+(i*31+t*290)+'deg) rotateY('+(65*Math.sin(i+t*10))+'deg)',opacity:j===0||j===8?0:j===7?.28:j===6?.66:.93,filter:j>=6?"blur("+((j-6)*4)+"px)":"none"}
  }),{duration:2200+Math.random()*800,delay:480+i*44,easing:'linear'})
  flights.push(flight.finished.catch(()=>{}))
 }
 await Promise.all(flights)
}

function fillSections(s){
 const root=$('agenda');root.replaceChildren()
 const events=[['anillos','Ceremonia',s.ceremonyTime,s.ceremonyName],['copas','Cóctel',s.partyTime,s.partyName],['cena','Banquete',s.dinnerTime,s.partyName],['baile','Fiesta',s.danceTime,s.partyName]]
 for(const [icon,title,hour,venue] of events){
  const row=make('article','moment'),img=make('img'),info=make('div')
  img.src='https://saleevastudio.github.io/boda/'+icon+'.webp';img.alt=''
  info.append(make('h3','',title),make('span','',hour||'Horario por confirmar'))
  if(venue)info.append(make('p','',venue))
  row.append(img,info);root.append(row)
 }
 for(const key of ['ceremony','party']){
  const photo=$(key+'-photo'),src=s[key+'Photo']
  if(src){photo.onerror=()=>photo.hidden=true;photo.src=src;photo.hidden=false}
 }
 text('hotel-title',s.hotelName);text('hotel-copy',s.hotelNote||(!s.hotelName?'Información por confirmar.':''))
 if(s.hotelUrl){$('hotel-link').href=s.hotelUrl;show('hotel-link')}
 text('white-note',s.whiteNote)
}
