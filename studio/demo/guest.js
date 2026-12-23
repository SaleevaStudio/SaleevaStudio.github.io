// Shared by the guest and management modules at build time.
function youtubeId(value) {
  let url
  try { url = new URL(value) } catch { return '' }
  if (url.protocol !== 'https:' || url.username || url.password) return ''
  let id = ''
  if (url.hostname === 'youtu.be') id = url.pathname.split('/')[1]
  else if (/^(?:(?:www|m|music)\.)?youtube(?:-nocookie)?\.com$/.test(url.hostname)) {
    id = url.pathname === '/watch' ? url.searchParams.get('v') :
      url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1]
  }
  return /^[\w-]{11}$/.test(id || '') ? id : ''
}
function mountVideo(container,id,russian=false) {
  const frame=document.createElement('iframe'), link=document.createElement('a')
  frame.title=russian?'Музыка на YouTube':'Música en YouTube'
  frame.referrerPolicy='strict-origin'
  frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
  frame.style.cssText='display:block;width:100%;height:auto;aspect-ratio:16/9;min-height:200px;border:0;border-radius:12px;margin:12px auto'
  frame.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&playsinline=1&loop=1&playlist='+id+'&rel=0'
  link.href='https://www.youtube.com/watch?v='+id
  link.target='_blank'
  link.rel='noopener noreferrer'
  link.style.color='inherit'
  link.textContent=russian?'Открыть в YouTube':'Abrir en YouTube'
  container.replaceChildren(frame,link)
  container.hidden=false
}
const $=id=>document.getElementById(id);
let data=null, timer=null, preview=false;
const fmt=(v)=>new Intl.DateTimeFormat(ru?'ru-RU':'es-ES',{dateStyle:'long',timeZone:'UTC'}).format(new Date(v+'T12:00:00Z'));
const text=(id,v)=>{$(id).textContent=v??''};
const show=(id,on=true)=>{$(id).hidden=!on};
const setStatus=(id,v,ok=false)=>{text(id,v);$(id).classList.toggle('good',ok)};
const settings={...{program:[],partyFloor:'',introQuote:'El destino nos puso en el mismo camino y ahora caminaremos juntos hasta el fin.',brideParents:'',groomParents:'',brideGrandparents:'',groomGrandparents:'',sponsors:'',adultNote:'Queremos mucho a los más pequeños, pero hemos reservado esta celebración solo para adultos. Gracias por vuestra comprensión.',giftNote:'El mejor regalo es compartir este día contigo.',giftBank:'',giftHolder:'',giftAccount:'',giftMore:'',name1:'Marlen',name2:'Galiaskar',date:'2027-01-30',city:'Cochabamba, Bolivia',message:'Hay momentos que merecen ser compartidos. Nos hace mucha ilusión celebrar nuestro amor contigo.',ceremonyName:'',ceremonyTime:'',ceremonyAddress:'',partyName:'',partyTime:'',partyAddress:'',ceremonyPhoto:'',partyPhoto:'',dinnerTime:'',danceTime:'',whiteNote:'El blanco queda reservado para la novia.',dress:'Elegante',dressNote:'Nos encantaría que nos acompañaras con un look elegante para la ocasión.',deadline:'',musicUrl:'',showTables:false},date:'2028-06-17',city:'Marbella, España',ceremonyName:'Capilla del Mirador',ceremonyTime:'17:00',ceremonyAddress:'Marbella, Málaga',partyName:'Finca del Olivar',partyAddress:'Costa del Sol, Málaga',partyTime:'19:00',dinnerTime:'20:30',danceTime:'23:00',ceremonyPhoto:'/studio/demo/f4.webp',partyPhoto:'/studio/demo/f5.webp',program:[{title:'Primer baile',time:'22:30'},{title:'Corte de la tarta',time:'22:00'}],sponsors:'Victoria Luna y Gabriel Vidal',brideParents:'Elena Soto y Javier Ruiz',groomParents:'Irina Petrova y Andréi Volkov',brideGrandparents:'Carmen León y Mario Soto',groomGrandparents:'Anna Orlova y Pavel Petrov',giftNote:'El mejor regalo es celebrar juntos este día.',partyFloor:'2',musicUrl:'/studio/demo/piano.mp3'}
const guest={name:'Lucía y Martín',capacity:2,russian:true,members:['Lucía Vega','Martín Soler'].map((name,id)=>({name,id:String(id+1),status:'pending'}))}
async function api(path,body){
 if(path==='/api/gallery')return {ids:[1,2,0]}
 if(path==='/api/gallery/pictures')return {slots:['header','family']}
 if(path==='/api/guest/rsvp'){
  guest.members=guest.members.map((m,i)=>({...m,status:body.members[i].status,pass:body.members[i].status==='yes'?'DEMO · 0'+(i+1):null}))
  guest.status=guest.members.some(x=>x.pass)?'yes':'no'
 }
 return {settings,guest}
}
function fillReady(d){data=d;show('language',!!d.guest.russian);show('code-screen',false);show('ready-screen');text('ready-name',d.guest.name);const g=document.querySelector('.gate-bottom');g.children[0].textContent=d.settings.date.split('-').reverse().join(' · ');g.children[2].textContent=d.settings.city;prepareAudio(d.settings);loadPhotos();loadPictures()}
async function verify(code){$('verify').disabled=true;setStatus('gate-status','Comprobando invitación…');try{let d=await api('/api/guest/login',{code});fillReady(d);history.replaceState(null,'',location.pathname);$('code').value='';setStatus('gate-status','')}catch(e){setStatus('gate-status',e.message)}finally{$('verify').disabled=false}}
$('code-form').addEventListener('submit',e=>{e.preventDefault();verify($('code').value.trim())});
async function init(){fillReady({settings,guest})}
function mapLink(address){
 try{
  const u=new URL(address)
  if(u.protocol!=='https:'||u.username||u.password||u.port)return ''
  if(u.hostname==='maps.app.goo.gl'||u.hostname==='maps.google.com'||(u.hostname==='goo.gl'&&u.pathname.startsWith('/maps/'))||(['www.google.com','google.com','www.google.es','www.google.com.bo'].includes(u.hostname)&&u.pathname.startsWith('/maps/')))return u.href
 }catch{}
 return ''
}
function setEvent(prefix,s){
 const address=(s.address||'').trim(), direct=mapLink(address)
 text(prefix+'-name',s.name)
 text(prefix+'-time',s.time?('Hora: '+s.time):'Horario por confirmar')
 text(prefix+'-address',direct?data.settings.city:address||'Dirección por confirmar')
 const a=$(prefix+'-map')
 a.hidden=!address
 if(!address){a.removeAttribute('href');return}
 a.href=direct||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([s.name,address,data.settings.city].filter(Boolean).join(', '))
}
function countdown(){clearInterval(timer);const target=new Date(data.settings.date+'T'+(data.settings.ceremonyTime||'00:00')+':00+02:00').getTime();function tick(){let diff=Math.max(0,Math.floor((target-Date.now())/1000));text('days',Math.floor(diff/86400));text('hours',String(Math.floor(diff%86400/3600)).padStart(2,'0'));text('mins',String(Math.floor(diff%3600/60)).padStart(2,'0'));text('secs',String(diff%60).padStart(2,'0'))}tick();timer=setInterval(tick,1000)}
function fillInvitation(){const {settings:s,guest:g}=data;document.title=s.name1+' & '+s.name2+' · Invitación';text('address-to',g.name);text('name1',s.name1.split(' ')[0]);text('name2',s.name2.split(' ')[0]);text('message',s.message);text('count-date',fmt(s.date));text('event-date',fmt(s.date));text('event-city',s.city);setEvent('ceremony',{name:s.ceremonyName,time:s.ceremonyTime,address:s.ceremonyAddress});setEvent('party',{name:s.partyName,time:s.partyTime,address:s.partyAddress});fillSections(s);text('dress',s.dress);text('dress-note',s.dressNote);text('footer-first',s.name1);text('footer-second',s.name2);text('rsvp-greeting',g.name+', nos haría mucha ilusión celebrar con '+(g.capacity>1?'vosotros.':'contigo.'));if(s.deadline){show('deadline');text('deadline','Por favor, confirma antes del '+fmt(s.deadline)+'.')}else show('deadline',false);if(g.table){show('table-info');text('table-info','Tu mesa: '+g.table)}else show('table-info',false);$('note').value=g.note||'';renderRSVP(g);if(g.status==='yes'||g.status==='no')setStatus('rsvp-status','Tu respuesta está registrada. Puedes modificarla si lo necesitas.',true);show('preview-note',preview);displayPass(g);countdown()}
const audio=$('audio')
let manuallyPaused=false
function prepareAudio(s){
 const src=s.musicFile?'/studio/demo/piano.mp3':youtubeId(s.musicUrl)?'':s.musicUrl
 if(!src)return
 audio.preload='auto'
 audio.src=src
 play()
}
function soundState(){
 const active=!audio.paused
 const label=ru?(active?'Пауза':'Включить музыку'):(active?'Pausar música':'Reproducir música')
 const button=$('music')
 button.classList.toggle('playing',active)
 button.setAttribute('aria-label',label)
 button.title=label
}
audio.onplaying=audio.onpause=soundState
function play(){
 if(!audio.hasAttribute('src')||manuallyPaused)return
 show('music')
 if(audio.paused)audio.play().catch(soundState)
}
$('music').onclick=()=>{
 manuallyPaused=!audio.paused
 if(manuallyPaused)audio.pause()
 else play()
}
// Piano attacks measured in the uploaded recording. Keep the visual clock
// running independently if the phone pauses or buffers the audio.
function openingPace(seconds){
 const t=seconds*1000
 const notes=[343,1088,1438,2108,2813,3513,4073,4423,5068,5783,6713,7668,8318,8998,9673,10338,11038,12928,13903,14543,15243,15898,16608,17283,19443,20428,21083,21768,22453,23923,28068,28718,29368,30018,30648,31303,31938,32613,33233,33898,34533]
 const cue=ms=>{
  const target=t+ms
  const closest=notes.reduce((a,b)=>Math.abs(b-target)<Math.abs(a-target)?b:a)
  if(Math.abs(closest-target)<380)return closest-t
  return 343+Math.round((target-343)/650)*650-t
 }
 return {photo:cue(2813),petals:cue(1778),reveal:cue(5068),finish:cue(11038)}
}
$('open').onclick=async()=>{if(!data)return;$('open').disabled=true;play()
 const motion=Element.prototype.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const pace=openingPace(audio.currentTime||0)
 const gate=$('gate')
 gate.style.setProperty('--photo-time',pace.photo+'ms')
 $('envelope').classList.add('opening')
 if(motion){
  scatterPetals(pace).finally(()=>$('petals').replaceChildren())
  await new Promise(resolve=>setTimeout(resolve,pace.reveal))
 }
 fillInvitation();show('invitation')
 if(motion){
  const duration=pace.finish-pace.reveal
  gate.classList.add('dissolve')
  gate.style.maskImage=gate.style.webkitMaskImage='linear-gradient(205deg,transparent 36%,#000 58%)'
  gate.style.maskSize=gate.style.webkitMaskSize='100% 300%'
  const fade=gate.animate([{maskPosition:'0% 100%',webkitMaskPosition:'0% 100%'},{maskPosition:'0% 0%',webkitMaskPosition:'0% 0%',opacity:0}],{duration,easing:'ease-in-out',fill:'forwards'})
  fade.finished.catch(()=>{}).then(()=>show('gate',false))
  $('invitation').animate([{opacity:.18},{opacity:1}],{duration:duration*.92,easing:'ease-out'})
 }else show('gate',false);
 window.scrollTo(0,0)
 if(motion&&'IntersectionObserver'in window){
  const observer=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries)if(isIntersecting){
    target.classList.add('visible')
    observer.unobserve(target)
   }
  },{threshold:0,rootMargin:'0px 0px -6% 0px'})
  document.querySelectorAll('.reveal').forEach(section=>{
   section.classList.add('will-reveal');observer.observe(section)
  })
 }
};
$('rsvp-form').onsubmit=async e=>{e.preventDefault();if(preview){setStatus('rsvp-status','Vista previa: no se guardan confirmaciones.',true);return}const f=new FormData(e.target),status=f.get('attending');let members; if(data.guest.capacity>1||data.guest.members?.some(m=>m.editable||m.arrived)){members=data.guest.members.map(m=>({id:m.id,status:m.arrived?m.status:f.get('attendance-'+m.id),...(m.editable?{name:m.arrived?m.name:f.get('name-'+m.id)||m.name}: {})}))}$('rsvp-send').disabled=true;setStatus('rsvp-status','Guardando…');try{const d=await api('/api/guest/rsvp',{status,members,note:$('note').value});data.guest=d.guest;renderRSVP(d.guest);displayPass(d.guest,false);setStatus('rsvp-status',d.guest.status==='yes'?'Simulación completada. No se ha registrado ninguna asistencia.':'Gracias por avisarnos. La respuesta se ha guardado.',true)}catch(err){setStatus('rsvp-status',err.message)}finally{$('rsvp-send').disabled=false}};
$('leave').onclick=async()=>{if(preview){window.close();location.href='/#proyectos';return}try{await api('/api/guest/logout',{})}catch{}location.href='/#proyectos'};
function escapeICS(s){return String(s||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;')}
$('calendar').onclick=()=>{const s=data.settings;const [y,m,d]=s.date.split('-');const next=new Date(Date.UTC(+y,+m-1,+d+1)).toISOString().slice(0,10).replace(/-/g,'');const date=s.date.replace(/-/g,'');let lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Boda//Invitacion//ES','BEGIN:VEVENT','UID:marlen-galiaskar-'+date+'@wedding','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d{3}/g,''),'DTSTART;VALUE=DATE:'+date,'DTEND;VALUE=DATE:'+next,'SUMMARY:'+escapeICS('Boda de '+s.name1+' y '+s.name2),'LOCATION:'+escapeICS(s.city),'DESCRIPTION:'+escapeICS('Ceremonia: '+(s.ceremonyAddress||'por confirmar')+' '+(s.ceremonyTime||'')+'\nCelebración: '+(s.partyAddress||'por confirmar')+' '+(s.partyTime||'')),'END:VEVENT','END:VCALENDAR'];const url=URL.createObjectURL(new Blob([lines.join('\r\n')+'\r\n'],{type:'text/calendar'}));const a=document.createElement('a');a.href=url;a.download='Boda-Marlen-Galiaskar.ics';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};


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
function placeVerse(){
 const verse=$('verse')
 if($('photo-header').hidden&&!$('memories').hidden)$('memories').append(verse)
 else $('photo-header').after(verse)
}
function passPicture(passes,s,instructions){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.width=1080;canvas.height=850+passes.length*166
 const H=canvas.height
 ctx.fillStyle='#fffbf5';ctx.fillRect(0,0,1080,H)
 ctx.fillStyle='#790d23';ctx.fillRect(0,0,1080,244)
 ctx.strokeStyle='#c2a198';ctx.lineWidth=2;ctx.strokeRect(22,22,1036,H-44)
 ctx.textAlign='center';ctx.textBaseline='middle'
 function line(str,y,size,font='Georgia, serif',weight='',color='#790d23'){
  ctx.font=weight+' '+size+'px '+font;ctx.fillStyle=color
  ctx.fillText(str,540,y,930)
 }
 line('Marlen & Galiaskar',92,70,'Georgia, serif','italic','#fffaf3')
 line(ru?'УЧАСТИЕ ПОДТВЕРЖДЕНО':'ASISTENCIA CONFIRMADA',178,40,'sans-serif','bold','#fffaf3')
 line(fmt(s.date),308,46)
 line(s.partyName||(ru?'Банкетный зал':'Salón de eventos'),374,44)
 if(s.partyFloor)line((ru?'Этаж ':'Planta ')+s.partyFloor,430,36,'sans-serif')
 passes.forEach((m,i)=>{
  const y=490+i*166
  ctx.fillStyle='#f6eae7';ctx.fillRect(62,y,956,148)
  line(m.name,y+43,44,'Georgia, serif','italic')
  line(m.pass,y+105,54,'monospace','bold')
 })
 ctx.font='34px sans-serif'
 let row='',y=H-282
 for(const word of instructions.split(' ')){
  if(ctx.measureText(row+' '+word).width>900){line(row,y,34,'sans-serif');y+=46;row=''}
  row=(row+' '+word).trim()
 }
 line(row,y,34,'sans-serif')
 line(ru?'ОБРАЗЕЦ':'MUESTRA · SIN VALIDEZ',H-77,34,'Georgia, serif','italic')
 return canvas.toDataURL('image/png')
}
function displayPass(g,auto=false){
 let p=$('door-pass')
 if(!p){p=make('div','door-pass');p.id='door-pass';$('rsvp').append(p)}
 const passes=g.members?.filter(m=>m.pass&&m.status==='yes')||[]
 p.replaceChildren();p.hidden=!passes.length
 if(!passes.length)return
 const s=data.settings
 const instructions=ru?'Сохраните это изображение и покажите его охране, чтобы подняться в банкетный зал'+(s.partyFloor?' на этаж '+s.partyFloor:'')+'.':'Este pase de muestra no da acceso a ningún evento. En una boda, aquí verías las instrucciones de entrada al salón'+(s.partyFloor?' de la planta '+s.partyFloor:'')+'.'
 p.append(make('h3','',ru?'Участие подтверждено':'Asistencia confirmada'),make('p','',instructions))
 for(const m of passes){const row=make('div','entry-ticket');row.append(make('span','',m.name),make('strong','',m.pass));p.append(row)}
 try{
  const a=make('a','btn secondary',ru?'Скачать пропуск':'Descargar pase de entrada')
  a.href=passPicture(passes,s,instructions);a.download='Asistencia-confirmada-'+s.date+'.png'
  p.append(a)
  if(auto)a.click()
 }catch{p.append(make('p','',ru?'Сделайте снимок экрана с кодами.':'Haz una captura de pantalla con los códigos.'))}
 if(auto)p.scrollIntoView({block:'center',behavior:'smooth'})
}

async function scatterPetals(pace){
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
  }),{duration:pace.finish-pace.petals-3250-(i%4)*140,delay:pace.petals+Math.floor(i/4)*650,easing:'linear'})
  flights.push(flight.finished.catch(()=>{}))
 }
 await Promise.all(flights)
}

function fillSections(s){
 const root=$('agenda');root.replaceChildren()
 const events=[['anillos','Ceremonia',s.ceremonyTime,s.ceremonyName],['copas','Cóctel',s.partyTime,s.partyName],['cena','Banquete',s.dinnerTime,s.partyName],['baile','Fiesta',s.danceTime,s.partyName]]
 const ceremony=events.shift()
 for(const item of s.program||[])events.push(['copas',item.title,item.time,s.partyName])
 const minute=t=>!t?3000:Number(t.slice(0,2))*60+Number(t.slice(3))+(Number(t.slice(0,2))<8?1440:0)
 events.sort((a,b)=>minute(a[2])-minute(b[2]))
 events.unshift(ceremony)
 for(const [icon,title,hour,venue] of events){
  const row=make('article','moment'),img=make('img'),info=make('div')
  img.src='/boda/'+icon+'.webp';img.alt=''
  info.append(make('h3','',title),make('span','',hour||'Horario por confirmar'))
  if(venue)info.append(make('p','',venue))
  row.append(img,info);root.append(row)
 }
 for(const key of ['ceremony','party']){
  const photo=$(key+'-photo'),src=s[key+'Photo']
  if(src){photo.onerror=()=>photo.hidden=true;photo.src=src;photo.hidden=false}
 }
 text('white-note',s.whiteNote)
 for(const key of ['brideParents','groomParents','brideGrandparents','groomGrandparents','sponsors']){
  text(key,s[key]);$(key).parentElement.hidden=!s[key]
 }
 for(const key of ['introQuote','adultNote','giftNote','giftBank','giftHolder','giftAccount','giftMore']){
  text(key,s[key]);show(key,!!s[key])
 }
 show('adults',!!s.adultNote)
 const details=!!(s.giftBank||s.giftHolder||s.giftAccount||s.giftMore)
 show('gift-info',details)
 show('gifts',!!s.giftNote||details||!$('photo-gift').hidden)
}

let ru=false
const original=new WeakMap()
const russianText={
 '¡Nos casamos!':'Мы женимся!',
 'El destino nos puso en el mismo camino y ahora caminaremos juntos hasta el fin.':'Судьба свела нас на одном пути, и теперь мы пойдём по нему вместе до конца.',
 'El amor nunca se da por vencido, jamás pierde la fe, siempre tiene esperanzas y se mantiene firme en toda circunstancia.':'Любовь всё покрывает, всему верит, всего надеется, всё переносит.',
 '1 Corintios 13:7':'1 Коринфянам 13:7',
 'Con la bendición de Dios y de nuestros padres':'С благословения Бога и наших родителей',
 'Padres de la novia':'Родители невесты','Padres del novio':'Родители жениха',
 'Abuelos de la novia':'Бабушки и дедушки невесты','Abuelos del novio':'Бабушки и дедушки жениха',
 'Con nuestros padrinos':'С нашими свадебными наставниками','Solo adultos':'Только для взрослых',
 'Queremos mucho a los más pequeños, pero hemos reservado esta celebración solo para adultos. Gracias por vuestra comprensión.':'Мы очень любим детей, но на этот праздник приглашаем только взрослых. Спасибо за понимание!',
 'Regalos':'Подарки','El mejor regalo es compartir este día contigo.':'Лучший подарок для нас — разделить с вами этот день.',
 'Con cariño para':'С любовью для вас','Toca el sello para abrir':'Нажмите на печать, чтобы открыть','Cochabamba, Bolivia':'Кочабамба, Боливия','Nuestra boda':'Наша свадьба','Descubre los detalles':'Подробнее','Nuestra historia':'Наша история','La cuenta atrás':'До нашей свадьбы','Falta muy poco...':'Осталось совсем немного…','Días':'Дни','Horas':'Часы','Minutos':'Минуты','Segundos':'Секунды','Guardar la fecha':'Добавить в календарь','Programa':'Программа','Ubicaciones':'Места проведения','Ceremonia':'Церемония','Cóctel':'Фуршет','Banquete':'Банкет','Fiesta':'Вечеринка','Celebración':'Торжество','Ver ubicación':'Открыть карту','Horario por confirmar':'Время уточняется','Dirección por confirmar':'Адрес уточняется','Código de vestimenta':'Дресс-код','Elegante':'Вечерний стиль','Vestido largo':'Длинное платье','Traje':'Костюм','El blanco queda reservado para la novia.':'Пожалуйста, оставьте белый цвет для невесты.','Tu respuesta':'Ваш ответ','¿Nos acompañas?':'Вы будете с нами?','Confirma tu asistencia':'Подтвердите участие','¡Sí, allí estaré!':'Да, приду!','No podré asistir':'Не смогу прийти','¿Quiénes asistirán?':'Кто придёт?','Mensaje para los novios (opcional)':'Пожелание молодожёнам (по желанию)','Enviar confirmación':'Отправить ответ','Con todo nuestro cariño':'С любовью','Gracias por formar parte de nuestra historia.':'Спасибо, что вы — часть нашей истории.','Cerrar invitación':'Закрыть приглашение','Selecciona asistencia':'Выберите ответ','Sí, asistirá':'Придёт','No asistirá':'Не придёт','Entrada registrada':'Вход зарегистрирован','Pases de entrada':'Пропуска','Muestra los pases de las personas presentes al guardia de seguridad.':'Покажите охране пропуск каждого гостя.','Guardando…':'Сохраняем…','Simulación completada. No se ha registrado ninguna asistencia.':'Спасибо! Ваше участие подтверждено.','Gracias por avisarnos. La respuesta se ha guardado.':'Спасибо! Ваш ответ сохранён.','Tu respuesta está registrada. Puedes modificarla si lo necesitas.':'Ваш ответ сохранён. Вы можете изменить его.','Hay momentos que merecen ser compartidos. Nos hace mucha ilusión celebrar nuestro amor contigo.':'Есть моменты, которые хочется разделить с близкими. Мы будем счастливы отпраздновать нашу свадьбу вместе с вами!','Nos encantaría que nos acompañaras con un look elegante para la ocasión.':'Будем рады видеть вас в элегантных вечерних нарядах.','Escribe aquí tu mensaje...':'Напишите пожелание…','Pausar música':'Приостановить музыку','Reproducir música':'Включить музыку'
}
function translateNode(node){
 if(!node||node.parentElement?.closest('script,style,textarea,#language,#note,.entry-ticket,.member-name'))return
 if(node.nodeType===3){
  const before=original.get(node)||node.data
  if(!ru){if(original.has(node))node.data=before;original.delete(node);return}
  const key=before.trim()
  let value=russianText[key]
  if(key.startsWith('Invitación para un máximo de '))value='Мест по приглашению — '+data.guest.capacity+'. Укажите ответ для каждого гостя.'
  if(key.includes(', nos haría mucha ilusión celebrar con '))value='Мы будем рады разделить этот день с вами!'
  if(key.startsWith('Para '))value=key.slice(5).replace(' y ',' и ')
  if(key.startsWith('Por favor, confirma antes del '))value='Просим ответить до '+fmt(data.settings.deadline)+'.'
  if(key===data.guest.name)value=key.replace(' y ',' и ')
  if(/^(Tu mesa|Mesa): /.test(key))value=key.replace(/^.*?: /,'Стол: ')
  if(key.startsWith('Hora: '))value=key.replace('Hora: ','Время: ')
  if(value&&value!==node.data){original.set(node,before);node.data=value}
  return
 }
 for(const child of node.childNodes)translateNode(child)
}
$('language').onclick=()=>{
 ru=!ru;soundState();document.documentElement.lang=ru?'ru':'es'
 $('language').textContent=ru?'Español':'Русский'
 translateNode(document.body)
 $('note').placeholder=ru?russianText['Escribe aquí tu mensaje...']:'Escribe aquí tu mensaje...'
 text('count-date',fmt(data.settings.date));displayPass(data.guest)
}
new MutationObserver(records=>{
 if(!ru)return
 for(const record of records)for(const child of record.addedNodes)translateNode(child)
}).observe(document.body,{childList:true,subtree:true})
async function loadPhotos(){
 try{
  const {ids}=await api('/api/gallery')
  if(!ids.length)return
  const strip=$('slides')
  ids.forEach((id,i)=>{
   const img=new Image()
   img.alt=(ru?'Фото ':'Foto ')+(i+1)
   img.loading=i?'lazy':'eager'
   img.src='/studio/demo/f'+id+'.webp'
   strip.append(img)
  })
  const index=()=>Math.round(strip.scrollLeft/(strip.clientWidth||1))
  const update=()=>text('photo-position',(index()+1)+' / '+ids.length)
  function move(delta){
   const next=(index()+delta+ids.length)%ids.length
   strip.scrollTo({left:next*strip.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  }
  $('back-photo').onclick=()=>move(-1)
  $('next-photo').onclick=()=>move(1)
  strip.onscroll=update
  show('slide-controls',ids.length>1);show('memories');placeVerse();update()
 }catch{/* La galería es opcional. */}
}
init().finally(()=>{
 const gate=$('gate')
 gate.style.visibility='visible';gate.removeAttribute('aria-busy')
})

async function loadPictures(){
 try{
  const {slots}=await api('/api/gallery/pictures')
  for(const slot of slots){
   const image=$('photo-'+slot)
   if(!image)continue
   image.onerror=()=>{image.hidden=true;placeVerse()}
   image.src='/studio/demo/f'+(slot==='header'?0:3)+'.webp'
   image.hidden=false;placeVerse()
   if(slot==='gift')show('gifts')
  }
 }catch{/* La invitación funciona también sin imágenes adicionales. */}
}
