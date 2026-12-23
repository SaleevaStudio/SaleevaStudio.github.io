// Wedding application. Build embeds the static assets below.
// The only required bindings: DB, CODE_KEY and ADMIN_PASSWORD (secret).
const STATIC = /* STATIC_CONTENT */ {};
const FONT = /* FONT_CONTENT */ {};
const DEFAULTS={program:[],partyFloor:'',introQuote:'El destino nos puso en el mismo camino y ahora caminaremos juntos hasta el fin.',brideParents:'',groomParents:'',brideGrandparents:'',groomGrandparents:'',sponsors:'',adultNote:'Queremos mucho a los más pequeños, pero hemos reservado esta celebración solo para adultos. Gracias por vuestra comprensión.',giftNote:'El mejor regalo es compartir este día contigo.',giftBank:'',giftHolder:'',giftAccount:'',giftMore:'',name1:'Marlen',name2:'Galiaskar',date:'2027-01-30',city:'Cochabamba, Bolivia',message:'Hay momentos que merecen ser compartidos. Nos hace mucha ilusión celebrar nuestro amor contigo.',ceremonyName:'',ceremonyTime:'',ceremonyAddress:'',partyName:'',partyTime:'',partyAddress:'',ceremonyPhoto:'',partyPhoto:'',dinnerTime:'',danceTime:'',whiteNote:'El blanco queda reservado para la novia.',dress:'Elegante',dressNote:'Nos encantaría que nos acompañaras con un look elegante para la ocasión.',deadline:'',musicUrl:'',showTables:false};
const BASE_HEADERS={'Cache-Control':'no-store, private','X-Robots-Tag':'noindex, nofollow, noarchive','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'; media-src 'self' https:; img-src 'self' data: https:; form-action 'self'; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'; base-uri 'none'"};
const response=(body,type='text/plain; charset=utf-8',status=200,headers={})=>new Response(body,{status,headers:{...BASE_HEADERS,'Content-Type':type,...headers}});
const json=(data,status=200,headers={})=>response(JSON.stringify(data),'application/json; charset=utf-8',status,headers);
const error=(msg,status=400)=>json({error:msg},status);
const now=()=>Math.floor(Date.now()/1000);
const bytes=s=>new TextEncoder().encode(s);
const hex=arr=>Array.from(new Uint8Array(arr),x=>x.toString(16).padStart(2,'0')).join('');
const sha=async s=>hex(await crypto.subtle.digest('SHA-256',bytes(s)));
const random=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
function safeEq(a,b){if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0}
const b64=arr=>{const a=new Uint8Array(arr);if(typeof a.toBase64==='function')return a.toBase64();let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)};
const from64=s=>typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),x=>x.charCodeAt(0));
const codeKey=async e=>crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',bytes(e.CODE_KEY)),{name:'AES-GCM'},false,['encrypt','decrypt']);
async function encrypt(e,c){const iv=crypto.getRandomValues(new Uint8Array(12));return b64(iv)+'.'+b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},await codeKey(e),bytes(c)))}
async function decrypt(e,c){const [iv,enc]=c.split('.');return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(iv)},await codeKey(e),from64(enc)))}
function codeGen(){const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>chars[b%32]).join('').match(/.{4}/g).join('-')}
function normalizeCode(s){return String(s||'').trim().toUpperCase().replace(/[-\s]/g,'')}
function string(s,max=300){if(typeof s!=='string')return '';return s.trim().slice(0,max)}
const cookieName=k=>'wedding_'+k;
function cookie(k,token,age){return cookieName(k)+'='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age}
function tokenFrom(req,k){const v=(req.headers.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName(k)+'='));return v?.slice(cookieName(k).length+1)||''}
async function loginRate(req,e,kind){const ip=req.headers.get('CF-Connecting-IP')||'local';const key=await sha(kind+'|'+ip+'|'+e.CODE_KEY);const t=now();const r=await e.DB.prepare('INSERT INTO login_attempts(key,window_start,attempts) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_start<? THEN 1 ELSE attempts+1 END, window_start=CASE WHEN window_start<? THEN excluded.window_start ELSE window_start END RETURNING attempts').bind(key,t,t-900,t-900).first();await e.DB.prepare('DELETE FROM login_attempts WHERE window_start<?').bind(t-3600).run();return r.attempts<=(kind==='admin'?7:20)}
async function session(req,e,k){const token=tokenFrom(req,k);if(!/^[a-f0-9]{64}$/.test(token))return null;return e.DB.prepare('SELECT kind,guest_id FROM sessions WHERE token_hash=? AND kind=? AND expires_at>?').bind(await sha(token),k,now()).first()}
async function newSession(req,e,k,id=null){const token=random(32);const age=k==='admin'?28800:604800;const existing=tokenFrom(req,k);if(/^[a-f0-9]{64}$/.test(existing))await e.DB.prepare('DELETE FROM sessions WHERE token_hash=? AND kind=?').bind(await sha(existing),k).run();await e.DB.prepare('DELETE FROM sessions WHERE expires_at<=?').bind(now()).run();await e.DB.prepare('INSERT INTO sessions(token_hash,kind,guest_id,expires_at) VALUES(?,?,?,?)').bind(await sha(token),k,id,now()+age).run();return {'Set-Cookie':cookie(k,token,age)}}
async function logout(req,e,k){const token=tokenFrom(req,k);if(token)await e.DB.prepare('DELETE FROM sessions WHERE token_hash=? AND kind=?').bind(await sha(token),k).run();return json({ok:true},200,{'Set-Cookie':cookie(k,'',0)})}
async function getSettings(e){const [r,m]=await Promise.all([e.DB.prepare('SELECT data FROM settings WHERE id=1').first(),e.DB.prepare('SELECT name,size,mime FROM wedding_music WHERE id=1').first()]);return {...DEFAULTS,...(r?JSON.parse(r.data):{}),musicFile:m||null}}
// A group uses its earliest named member's existing invitation code. All rows retain
// their personal entry passes, table assignments and individual attendance records.
const GROUP_ORDER="CASE WHEN slot.label IS NULL THEN 0 ELSE 1 END, g.created_at, g.id";
const ROWS_SQL="SELECT g.*,slot.label AS slot_label,t.name AS table_name,a.stamp AS arrived FROM guests g LEFT JOIN guest_slots slot ON slot.guest_id=g.id LEFT JOIN wedding_tables t ON t.id=g.table_id LEFT JOIN arrivals a ON a.guest=g.id";
function inviteName(rows){
 const known=rows.filter(x=>!x.slot_label).map(x=>x.name);
 const slots=rows.filter(x=>x.slot_label);
 if(slots.some(x=>x.slot_label.includes('Hijo/a')))return (known.join(' y ')||rows[0].name)+' e hijos';
 if(slots.length)return (known.join(' y ')||rows[0].name)+' y acompañante';
 return rows.map(x=>x.name).join(' y ');
}
async function inviteRows(e,id){
 const g=await e.DB.prepare('SELECT id,group_name FROM guests WHERE id=?').bind(id).first();
 if(!g)return [];
 return (await e.DB.prepare(ROWS_SQL+' WHERE '+(g.group_name?'g.group_name=?':'g.id=?')+' ORDER BY '+GROUP_ORDER).bind(g.group_name||id).all()).results;
}
async function guestData(e,id){
 const rows=await inviteRows(e,id);
 if(!rows.length||rows[0].id!==id)return null;
 const s=await getSettings(e),g=rows[0];
 const members=await Promise.all(rows.map(async x=>({id:x.id,name:x.name.startsWith('Pendiente ·')?'':x.name,label:x.slot_label?x.slot_label.replace(/^Pendiente · /,''):'',editable:!!x.slot_label,status:x.status,arrived:!!x.arrived,table:s.showTables?x.table_name:null,pass:x.status==='yes'&&!x.name.startsWith('Pendiente ·')?await entryPass(e,x.code_hash):null})));
 const status=rows.some(x=>x.status==='pending')?'pending':rows.some(x=>x.status==='yes')?'yes':'no';
 const russian=!!await e.DB.prepare("SELECT 1 FROM russian_guests WHERE guest_id IN (SELECT value FROM json_each(?)) LIMIT 1").bind(JSON.stringify(rows.map(x=>x.id))).first();
 return {settings:s,guest:{russian,name:inviteName(rows),status,note:g.note,table:rows.length===1&&s.showTables?g.table_name:null,pass:rows.length===1?members[0].pass:null,members,capacity:rows.length}};
}
async function saveRSVP(e,id,b){
 const rows=await inviteRows(e,id);
 if(!rows.length||rows[0].id!==id)return error('Invitación no disponible.',401);
 if(rows.length===1&&!Array.isArray(b.members))b.members=[{id,status:b.status}];
 if(!Array.isArray(b.members)||b.members.length!==rows.length)return error('Responde por cada persona de la invitación.');
 const submitted=new Map(),names=new Set();
 for(const x of b.members){
  if(!x||typeof x.id!=='string'||submitted.has(x.id)||!['yes','no'].includes(x.status))return error('Respuesta de asistencia incorrecta.');
  submitted.set(x.id,x);
 }
 const updates=[];
 for(const x of rows){
  const v=submitted.get(x.id);
  if(!v)return error('La invitación cambió. Vuelve a abrirla.');
  let name=x.name;
  if(x.slot_label&&v.status==='yes'){
   name=string(v.name,120);
   if(!name||name.startsWith('Pendiente ·'))return error('Introduce el nombre y apellido de cada acompañante que asistirá.');
  }else if(!x.slot_label&&v.name!==undefined&&v.name!==x.name)return error('No puedes cambiar los invitados asignados.');
  if(x.arrived&&(v.status!==x.status||name!==x.name))return error('Ya se ha registrado la entrada de esta persona.');
  if(v.status==='yes'){
   let n=name.toLocaleLowerCase().replace(/\s+/g,' ');
   if(names.has(n))return error('Cada plaza debe tener un nombre distinto.');
   names.add(n);
  }
  updates.push({id:x.id,name,status:v.status,oldName:x.name,oldStatus:x.status,oldHash:x.code_hash});
 }
 // One atomic statement, guarded by exact membership and the previous row values.
 // A concurrent edit, move, revocation or admission cannot update a different group.
 const db=e.DB,note=string(b.note,1000),scope=rows[0].group_name;
 const scopeSQL=scope?'group_name=?':'id=?';
 const statement=`WITH submitted AS MATERIALIZED (SELECT json_extract(value,'$.id') id,json_extract(value,'$.name') name,json_extract(value,'$.status') status,json_extract(value,'$.oldName') old_name,json_extract(value,'$.oldStatus') old_status,json_extract(value,'$.oldHash') old_hash FROM json_each(?)),
 permitted AS MATERIALIZED (SELECT 1 WHERE (SELECT COUNT(*) FROM guests WHERE ${scopeSQL})=? AND NOT EXISTS(SELECT 1 FROM submitted s LEFT JOIN guests g ON g.id=s.id WHERE g.id IS NULL OR g.group_name<>? OR g.name<>s.old_name OR g.status<>s.old_status OR g.code_hash<>s.old_hash OR (EXISTS(SELECT 1 FROM arrivals WHERE guest=g.id) AND (s.name<>s.old_name OR s.status<>s.old_status))))
 UPDATE guests SET name=(SELECT name FROM submitted WHERE id=guests.id),status=(SELECT status FROM submitted WHERE id=guests.id),note=CASE WHEN id=? THEN ? ELSE note END,responded_at=?,updated_at=? WHERE EXISTS(SELECT 1 FROM permitted) AND id IN (SELECT id FROM submitted) AND ${scopeSQL}`;
 const result=await db.prepare(statement).bind(JSON.stringify(updates),scope||id,rows.length,scope,id,note,now(),now(),scope||id).run();
 if(result.meta.changes!==rows.length)return error('La invitación cambió. Vuelve a abrirla.',409);
 return json({guest:(await guestData(e,id)).guest});
}
async function readBody(req){if(req.method!=='POST')throw new Error('Método no permitido.');if(!req.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))throw new Error('Formato no válido.');const origin=req.headers.get('Origin');if(origin!==new URL(req.url).origin)throw new Error('Origen no autorizado.');const l=Number(req.headers.get('Content-Length')||0);if(l>32768)throw new Error('Solicitud demasiado grande.');const v=await req.text();if(v.length>32768)throw new Error('Solicitud demasiado grande.');const parsed=JSON.parse(v);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error('Formato no válido.');return parsed}
async function adminState(e){
 await importList(e);
 const [gs,ts,settings]=await Promise.all([e.DB.prepare(ROWS_SQL+' ORDER BY '+GROUP_ORDER).all(),e.DB.prepare('SELECT t.*,s.layout FROM wedding_tables t LEFT JOIN seating s ON t.id=s.table_id ORDER BY t.name COLLATE NOCASE').all(),getSettings(e)]);
 const groups=new Map();
 for(const g of gs.results){const k=g.group_name?'group:'+g.group_name:'guest:'+g.id;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(g)}
 const guests=[],invitations=[];
 for(const rows of groups.values()){
  const lead=rows[0],code=await decrypt(e,lead.code_enc),name=inviteName(rows);
  invitations.push({id:lead.id,name,groupName:lead.group_name,code,capacity:rows.length,memberIds:rows.map(g=>g.id)});
  for(const g of rows)guests.push({id:g.id,name:g.name,groupName:g.group_name,invitationId:lead.id,code,tableId:g.table_id,status:g.status,note:g.note,respondedAt:g.responded_at,createdAt:g.created_at,arrivedAt:g.arrived});
 }
 guests.sort((a,b)=>a.name.localeCompare(b.name,'es'));
 invitations.sort((a,b)=>a.name.localeCompare(b.name,'es'));
 return {guests,invitations,tables:ts.results.map(t=>({id:t.id,name:t.name,capacity:t.capacity,layout:t.layout?JSON.parse(t.layout):null})),settings};
}
function validDate(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===v}
function checkSettings(b){const s={};for(const k of Object.keys(DEFAULTS)){if(k==='program'){
 const items=b.program??[]
 if(!Array.isArray(items)||items.length>40)throw Error('El programa admite hasta 40 actividades adicionales.')
 s.program=items.map(item=>{
 const title=string(item?.title,100),time=string(item?.time,10)
 if(!title||!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(time))throw Error('Indica la hora y el nombre de cada actividad.')
 return {title,time}
 })
 continue
 }
 if(k==='partyFloor'){s[k]=string(b[k],12);continue}
 if(k==='showTables'){s[k]=b[k]===true;continue}s[k]=string(b[k],['message','dressNote','introQuote','brideParents','groomParents','brideGrandparents','groomGrandparents','sponsors','giftNote','giftMore','adultNote'].includes(k)?1500:k==='musicUrl'?700:300)}if(!s.name1||!s.name2||!s.city||!s.dress||!validDate(s.date))throw Error('Completa los nombres, fecha, ciudad y vestimenta.');if(s.deadline&&(!validDate(s.deadline)||s.deadline>s.date))throw Error('La fecha límite debe ser válida y anterior o igual a la boda.');for(let k of ['ceremonyTime','partyTime','dinnerTime','danceTime'])if(s[k]&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(s[k]))throw Error('Introduce un horario válido.');for(const key of ['ceremonyPhoto','partyPhoto'])if(s[key]){const u=new URL(s[key]);if(u.protocol!=='https:'||u.username||u.password)throw Error('Utiliza enlaces HTTPS válidos.')}
if(s.musicUrl){let u;try{u=new URL(s.musicUrl)}catch{}if(!u||u.protocol!=='https:'||u.username||u.password)throw Error('La URL de música debe ser HTTPS y no contener credenciales.')}return s}
async function saveGuest(e,b){const id=string(b.id,100),name=string(b.name,120),groupName=string(b.groupName,80),tableId=string(b.tableId,100)||null,status=string(b.status,10),note=string(b.note,1000);if(!name||!['pending','yes','no'].includes(status))return error('Completa el nombre y la asistencia.');if(tableId&&!await e.DB.prepare('SELECT id FROM wedding_tables WHERE id=?').bind(tableId).first())return error('La mesa ya no existe.');const t=now();if(id){let old=await e.DB.prepare('SELECT id,status,responded_at,group_name,code_hash,code_enc FROM guests WHERE id=?').bind(id).first();if(!old)return error('Invitado no encontrado.',404);let responded=status==='pending'?null:(old.status===status?old.responded_at||t:t);const moved=old.group_name!==groupName;const newCode=moved?codeGen():null;const hash=moved?await sha(normalizeCode(newCode)):old.code_hash,enc=moved?await encrypt(e,newCode):old.code_enc;const r=await e.DB.prepare('UPDATE guests SET name=?,group_name=?,table_id=?,status=?,note=?,responded_at=?,updated_at=?,code_hash=?,code_enc=? WHERE id=? AND (? IS NULL OR (SELECT COUNT(*) FROM guests WHERE table_id=? AND id<>?) < (SELECT capacity FROM wedding_tables WHERE id=?))').bind(name,groupName,tableId,status,note,responded,t,hash,enc,id,tableId,tableId,id,tableId).run();if(!r.meta.changes)return error('La mesa está completa o ha cambiado.');if(old.group_name!==groupName)await e.DB.prepare('DELETE FROM sessions WHERE guest_id=?').bind(id).run();return json({id})}
const newId=crypto.randomUUID(),code=codeGen();const r=await e.DB.prepare('INSERT INTO guests(id,name,group_name,code_hash,code_enc,table_id,status,note,responded_at,created_at,updated_at) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE ? IS NULL OR (SELECT COUNT(*) FROM guests WHERE table_id=?) < (SELECT capacity FROM wedding_tables WHERE id=?)').bind(newId,name,groupName,await sha(normalizeCode(code)),await encrypt(e,code),tableId,status,note,status==='pending'?null:t,t,t,tableId,tableId,tableId).run();if(!r.meta.changes)return error('La mesa está completa o ha cambiado.');return json({id:newId})}
async function saveTable(e,b){const id=string(b.id,100),name=string(b.name,80),cap=Number(b.capacity);if(!name||!Number.isInteger(cap)||cap<1||cap>50)return error('Completa el nombre y una capacidad de 1 a 50.');if(await e.DB.prepare('SELECT id FROM wedding_tables WHERE name=? COLLATE NOCASE AND id<>?').bind(name,id).first())return error('Ya existe una mesa con ese nombre.');if(id){const r=await e.DB.prepare('UPDATE wedding_tables SET name=?,capacity=? WHERE id=? AND (SELECT COUNT(*) FROM guests WHERE table_id=?)<=?').bind(name,cap,id,id,cap).run();if(!r.meta.changes)return error('La capacidad no puede ser menor que las plazas asignadas.');return json({id})}const newId=crypto.randomUUID();await e.DB.prepare('INSERT INTO wedding_tables(id,name,capacity,created_at) VALUES(?,?,?,?)').bind(newId,name,cap,now()).run();return json({id:newId})}

const CHUNK=256*1024,MAX_MUSIC=6*1024*1024;
function checkAudio(data,mime){if(data.length<12)return false;const a=String.fromCharCode(...data.slice(0,12));if(mime==='audio/mpeg')return a.startsWith('ID3')||(data[0]===255&&(data[1]&224)===224);if(mime==='audio/mp4')return a.slice(4,8)==='ftyp';if(mime==='audio/ogg')return a.startsWith('OggS');if(mime==='audio/wav')return a.startsWith('RIFF')&&a.slice(8,12)==='WAVE';return false}
async function uploadMusic(req,e){if(req.method!=='POST'||req.headers.get('Origin')!==new URL(req.url).origin)return error('Solicitud no válida.',403);if(!await session(req,e,'admin'))return error('Debes iniciar sesión.',401);const size=Number(req.headers.get('Content-Length')||0);if(size>MAX_MUSIC)return error('El archivo supera 6 MB.',413);const mime=req.headers.get('Content-Type');if(!['audio/mpeg','audio/mp4','audio/ogg','audio/wav'].includes(mime))return error('Formato de audio no compatible.');let name;try{name=string(decodeURIComponent(req.headers.get('X-Wedding-Filename')||''),140)||'Música de la boda'}catch{return error('Nombre de archivo no válido.')}const data=new Uint8Array(await req.arrayBuffer());if(data.length>MAX_MUSIC)return error('El archivo supera 6 MB.',413);if(!checkAudio(data,mime))return error('El archivo no parece contener audio compatible.');const stm=[e.DB.prepare('DELETE FROM music_chunks'),e.DB.prepare('INSERT INTO wedding_music(id,name,mime,size,updated_at) VALUES(1,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,mime=excluded.mime,size=excluded.size,updated_at=excluded.updated_at').bind(name,mime,data.length,now())];for(let i=0;i<data.length;i+=CHUNK)stm.push(e.DB.prepare('INSERT INTO music_chunks(part,audio) VALUES(?,?)').bind(i/CHUNK,b64(data.slice(i,Math.min(i+CHUNK,data.length)))));await e.DB.batch(stm);return json({ok:true})}
async function serveMusic(req,e){if(req.method!=='GET'&&req.method!=='HEAD')return error('Método no permitido.',405);if(!(await session(req,e,'guest'))&&!(await session(req,e,'admin')))return error('Debes abrir una invitación.',401);const m=await e.DB.prepare('SELECT size,mime FROM wedding_music WHERE id=1').first();if(!m)return error('No hay música cargada.',404);let start=0,end=m.size-1,status=200;const r=req.headers.get('Range');if(r){const match=r.match(/^bytes=(\d*)-(\d*)$/);if(!match||(!match[1]&&!match[2]))return response('',m.mime,416,{'Content-Range':'bytes */'+m.size});if(!match[1]){const n=Number(match[2]);if(!n)return response('',m.mime,416,{'Content-Range':'bytes */'+m.size});start=Math.max(0,m.size-n)}else{start=Number(match[1]);if(match[2])end=Math.min(end,Number(match[2]))}if(start>end||start>=m.size)return response('',m.mime,416,{'Content-Range':'bytes */'+m.size});status=206}const headers={'Accept-Ranges':'bytes','Content-Length':String(end-start+1),...(status===206?{'Content-Range':'bytes '+start+'-'+end+'/'+m.size}:{})};if(req.method==='HEAD')return response(null,m.mime,status,headers);const parts=await e.DB.prepare('SELECT part,audio FROM music_chunks WHERE part BETWEEN ? AND ? ORDER BY part').bind(Math.floor(start/CHUNK),Math.floor(end/CHUNK)).all();const out=new Uint8Array(end-start+1);for(const p of parts.results){const buf=from64(p.audio);const a=Math.max(start,p.part*CHUNK),b=Math.min(end+1,p.part*CHUNK+buf.length);if(b>a)out.set(buf.slice(a-p.part*CHUNK,b-p.part*CHUNK),a-start)}return response(out,m.mime,status,headers)}
async function gallery(req,e,path){
 const read=req.method==='GET'
 const admin=await session(req,e,'admin')
 if(!admin&&(!read||!await session(req,e,'guest')))return error('Acceso privado.',401)
 const db=e.DB
 const slot=path.match(/^\/api\/gallery\/picture\/(header|family|gift)$/)?.[1]
 if(read){
  if(path==='/api/gallery/pictures')return json({slots:(await db.prepare('SELECT slot FROM wedding_pictures').all()).results.map(x=>x.slot)})
  if(slot){
   const image=await db.prepare('SELECT photo FROM wedding_pictures WHERE slot=?').bind(slot).first()
   return image?response(new Uint8Array(image.photo),'image/jpeg'):error('Sin imagen.',404)
  }
  if(path==='/api/gallery')return json({ids:(await db.prepare('SELECT id FROM wedding_gallery ORDER BY position,id').all()).results.map(x=>x.id)})
  const id=path.match(/^\/api\/gallery\/(\d+)$/)?.[1]
  if(!id)return error('Foto no disponible.',404)
  const row=await db.prepare('SELECT photo FROM wedding_gallery WHERE id=?').bind(Number(id)).first()
  return row?response(new Uint8Array(row.photo),'image/jpeg'):error('Foto no disponible.',404)
 }
 if(req.method!=='POST'||req.headers.get('Origin')!==new URL(req.url).origin)return error('Solicitud no válida.',403)
 if(slot&&req.headers.get('Content-Type')==='application/json'){
  const action=await readBody(req).catch(()=>null)
  if(action?.remove!==true)return error('Acción no válida.')
  await db.prepare('DELETE FROM wedding_pictures WHERE slot=?').bind(slot).run()
  return json({ok:true})
 }
 if(slot||path==='/api/gallery/upload'){
  if(req.headers.get('Content-Type')!=='image/jpeg'||Number(req.headers.get('Content-Length'))>1400000)return error('La foto debe ser JPEG de hasta 1,4 MB.')
  const buf=await req.arrayBuffer(),a=new Uint8Array(buf)
  if(a.length<100||a.length>1400000||a[0]!==255||a[1]!==216||a[2]!==255||a.at(-2)!==255||a.at(-1)!==217)return error('Foto no válida.')
  if(slot){
   await db.prepare('INSERT OR REPLACE INTO wedding_pictures(slot,photo) VALUES(?,?)').bind(slot,buf).run()
   return json({ok:true})
  }
  await db.prepare('INSERT INTO wedding_gallery(position,photo) SELECT COALESCE(MAX(position),0)+1,? FROM wedding_gallery').bind(buf).run()
  return json({ok:true})
 }
 let b
 try{b=await readBody(req)}catch{return error('Solicitud no válida.')}
 if(!Number.isSafeInteger(b.id))return error('Selecciona una foto.')
 if(path==='/api/gallery/delete'){
  await db.prepare('DELETE FROM wedding_gallery WHERE id=?').bind(b.id).run()
 }else if(path==='/api/gallery/move'&&[1,-1].includes(b.delta)){
  const rows=(await db.prepare('SELECT id,position FROM wedding_gallery ORDER BY position,id').all()).results
  const i=rows.findIndex(x=>x.id===b.id),a=rows[i],c=rows[i+b.delta]
  if(!a||!c)return error('Actualiza la lista.')
  await db.prepare('UPDATE wedding_gallery SET position=CASE WHEN id=? THEN ? ELSE ? END WHERE (id=? AND position=?) OR (id=? AND position=?)').bind(a.id,c.position,a.position,a.id,a.position,c.id,c.position).run()
 }else return error('Acción no válida.')
 return json({ok:true})
}
async function handleApi(req,e,path){if(!e.CODE_KEY||e.CODE_KEY.length<32)return error('El servicio aún no está configurado.',503);if(path==='/api/gallery'||path.startsWith('/api/gallery/'))return gallery(req,e,path);if(path==='/api/music')return serveMusic(req,e);if(path==='/api/admin/music/upload')return uploadMusic(req,e);let b;if(req.method==='POST'){try{b=await readBody(req)}catch(err){return error('Solicitud no válida.',403)}}else if(req.method!=='GET')return error('Método no permitido.',405);
if(path==='/api/door'&&b)return door(req,e,b);if(path==='/api/guest/login'&&b){if(!await loginRate(req,e,'guest'))return error('Demasiados intentos. Espera 15 minutos.',429);const code=normalizeCode(b.code);if(!/^[A-Z2-9]{16}$/.test(code))return error('Código de invitación incorrecto.',401);const g=await e.DB.prepare('SELECT id FROM guests WHERE code_hash=?').bind(await sha(code)).first();const d=g?await guestData(e,g.id):null;if(!d)return error('Código de invitación incorrecto.',401);return json(d,200,await newSession(req,e,'guest',g.id))}
if(path==='/api/admin/login'&&b){if(!e.ADMIN_PASSWORD||e.ADMIN_PASSWORD.length<12)return error('El acceso de administración está pendiente de activar.',503);if(!await loginRate(req,e,'admin'))return error('Demasiados intentos. Espera 15 minutos.',429);const pass=typeof b.password==='string'?b.password:'';if(pass.length>256||!safeEq(await sha(pass),await sha(e.ADMIN_PASSWORD)))return error('Contraseña incorrecta.',401);return json({ok:true},200,await newSession(req,e,'admin'))}
if(path==='/api/guest/logout'&&b)return logout(req,e,'guest');
if(path==='/api/admin/logout'&&b)return logout(req,e,'admin');
if(path.startsWith('/api/guest/')){const s=await session(req,e,'guest');if(!s)return error('La invitación no está abierta. Introduce tu código de nuevo.',401);if(path==='/api/guest/me'&&req.method==='GET'){const d=await guestData(e,s.guest_id);return d?json(d):error('Invitación no disponible.',401)}if(path==='/api/guest/rsvp'&&b)return saveRSVP(e,s.guest_id,b);return error('No encontrado.',404)}
if(path.startsWith('/api/admin/')){const s=await session(req,e,'admin');if(!s)return error('Debes iniciar sesión.',401);if(path==='/api/admin/state'&&req.method==='GET')return json(await adminState(e));if(path==='/api/admin/preview'&&req.method==='GET')return json({settings:await getSettings(e),guest:{name:'Invitado de ejemplo',status:'pending',note:'',table:null}});
if(!b)return error('Método no permitido.',405);
if(path==='/api/admin/door'){const key=random(8);await e.DB.prepare('INSERT OR REPLACE INTO door VALUES(1,?,?)').bind(await sha(key),b.stop?0:now()+43200).run();return json({key:b.stop?null:key})}
if(path==='/api/admin/guest/save')return saveGuest(e,b);
if(path==='/api/admin/guest/delete'){await e.DB.batch([e.DB.prepare('DELETE FROM sessions WHERE guest_id=?').bind(b.id),e.DB.prepare('DELETE FROM guests WHERE id=?').bind(b.id)]);return json({ok:true})}
if(path==='/api/admin/regenerate'){const rows=await inviteRows(e,b.id);if(!rows.length)return error('Invitación no encontrada.',404);b.id=rows[0].id;const code=codeGen(),hash=await sha(normalizeCode(code)),enc=await encrypt(e,code);const r=await e.DB.batch([e.DB.prepare('DELETE FROM sessions WHERE guest_id=?').bind(b.id),e.DB.prepare('UPDATE guests SET code_hash=?,code_enc=?,updated_at=? WHERE id=?').bind(hash,enc,now(),b.id)]);return r[1].meta.changes?json({ok:true}):error('Invitado no encontrado.',404)}
if(path==='/api/admin/seating'){
 const {id,layout,previous}=b;
 if(!Array.isArray(layout)||layout.length!==2||!layout.every(Array.isArray))return error('Plano incorrecto.');
 const rows=(await e.DB.prepare('SELECT id,group_name FROM guests WHERE table_id=?').bind(id).all()).results;
 const ids=layout.flat();
 if(ids.length!==rows.length||new Set(ids).size!==ids.length||!rows.every(g=>ids.includes(g.id)))return error('Las asignaciones han cambiado. Actualiza el panel.',409);
 const seen=new Set(),byId=new Map(rows.map(g=>[g.id,g.group_name||g.id]));
 for(const side of layout){
  let last=null;
  for(const key of side){const group=byId.get(key);if(group!==last&&seen.has(group))return error('Mantén a cada grupo unido.');seen.add(group);last=group}
 }
 const result=await e.DB.prepare("INSERT INTO seating(table_id,layout) SELECT ?,? WHERE EXISTS(SELECT 1 FROM wedding_tables WHERE id=?) AND COALESCE((SELECT layout FROM seating WHERE table_id=?),'null')=? ON CONFLICT(table_id) DO UPDATE SET layout=excluded.layout").bind(id,JSON.stringify(layout),id,id,JSON.stringify(previous??null)).run();
 return result.meta.changes?json({ok:true}):error('El plano ha cambiado. Actualiza el panel.',409);
}
if(path==='/api/admin/table/save')return saveTable(e,b);
if(path==='/api/admin/table/delete'){await e.DB.batch([e.DB.prepare('UPDATE guests SET table_id=NULL,updated_at=? WHERE table_id=?').bind(now(),b.id),e.DB.prepare('DELETE FROM wedding_tables WHERE id=?').bind(b.id)]);return json({ok:true})}
if(path==='/api/admin/music/delete'){await e.DB.batch([e.DB.prepare('DELETE FROM music_chunks'),e.DB.prepare('DELETE FROM wedding_music')]);return json({ok:true})}if(path==='/api/admin/settings/save'){let v;try{if(!('program' in b)||!('partyFloor' in b)){const old=await getSettings(e);b.program??=old.program;b.partyFloor??=old.partyFloor}v=checkSettings(b)}catch(err){return error(err.message)}await e.DB.prepare('INSERT INTO settings(id,data) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data').bind(JSON.stringify(v)).run();return json({ok:true})}
return error('No encontrado.',404)}return error('No encontrado.',404)}
export default {async fetch(req,e){try{const path=new URL(req.url).pathname.replace(/\/$/,'')||'/';if(path.startsWith('/api/'))return await handleApi(req,e,path);if(req.method!=='GET'&&req.method!=='HEAD')return error('Método no permitido.',405);if(path==='/puerta')return response(STATIC.door,'text/html; charset=utf-8');if(path==='/door.js')return response(STATIC.doorJs,'application/javascript');if(path==='/invitacion'||(path==='/'&&new URL(req.url).hostname==='marlenygaliaskar.saleevastudio.com'))return response(STATIC.guestHtml,'text/html; charset=utf-8');if(path==='/gestion')return response(STATIC.adminHtml,'text/html; charset=utf-8');if(path==='/assets/OFL.txt')return response(STATIC.license);if(path==='/robots.txt')return response('User-agent: *\nDisallow: /\n');if(path==='/assets/serif.woff')return response(from64(FONT.serif),'font/woff');if(path==='/assets/italic.woff')return response(from64(FONT.italic),'font/woff');const files={'/assets/base.css':['baseCss','text/css; charset=utf-8'],'/assets/guest.css':['guestCss','text/css; charset=utf-8'],'/assets/admin.css':['adminCss','text/css; charset=utf-8'],'/assets/guest.js':['guestJs','application/javascript; charset=utf-8'],'/assets/admin.js':['adminJs','application/javascript; charset=utf-8']};if(files[path])return response(STATIC[files[path][0]],files[path][1]);return response('Página no encontrada.','text/plain; charset=utf-8',404)}catch(err){return error('No se pudo completar la operación. Inténtalo de nuevo.',500)}}};


async function importList(e){
 const db=e.DB,rows=(await db.prepare("SELECT * FROM pending_import").all()).results
 for(let i=0;i<rows.length;i+=15){
 const batch=[]
 for(const {name,grp} of rows.slice(i,i+15)){
 const c=codeGen()
 batch.push(db.prepare("INSERT INTO guests(id,name,group_name,code_hash,code_enc,created_at,updated_at) SELECT ?,?,?,?,?,unixepoch(),unixepoch() WHERE EXISTS(SELECT 1 FROM pending_import WHERE name=?) AND NOT EXISTS(SELECT 1 FROM guests WHERE trim(name)=? COLLATE NOCASE)").bind(crypto.randomUUID(),name,grp,await sha(normalizeCode(c)),await encrypt(e,c),name,name),db.prepare("DELETE FROM pending_import WHERE name=?").bind(name))
 }
 await db.batch(batch)
 }
 await db.prepare("INSERT OR IGNORE INTO guest_slots(guest_id,label) SELECT id,name FROM guests WHERE name LIKE 'Pendiente ·%'").run()
}
async function entryPass(e,h){return (await sha(e.CODE_KEY+'|door|'+h)).slice(0,10).toUpperCase()}
async function door(req,e,b){
 const db=e.DB,key=await sha(string(b.key,64))
 if(!await db.prepare('SELECT id FROM door WHERE hash=? AND expiry>unixepoch()').bind(key).first()){
 if(!await loginRate(req,e,'guard'))return error('Demasiados intentos',429)
 return error('Clave de turno incorrecta o caducada',403)}
 const pass=normalizeCode(b.pass)
 if(!/^[A-F0-9]{10}$/.test(pass))return error('Pase incorrecto')
 const list=(await db.prepare("SELECT id,name,status,code_hash FROM guests WHERE status='yes' AND name NOT LIKE 'Pendiente ·%'").all()).results
 const g=(await Promise.all(list.map(async x=>await entryPass(e,x.code_hash)===pass?x:null))).filter(Boolean)
 if(g.length!==1)return error('Pase inválido o asistencia sin confirmar')
 const x=g[0],version=await sha(x.id+x.name+x.code_hash)
 if(b.admit===true){
 if(version!==b.version)return error('Vuelve a verificar')
 const r=await db.prepare("INSERT OR IGNORE INTO arrivals SELECT id,unixepoch() FROM guests WHERE id=? AND name=? AND code_hash=? AND status='yes' AND EXISTS(SELECT 1 FROM door WHERE hash=? AND expiry>unixepoch())").bind(x.id,x.name,x.code_hash,key).run()
 if(!r.meta.changes)return error('Entrada ya registrada o pase invalidado')
 }else if(await db.prepare('SELECT guest FROM arrivals WHERE guest=?').bind(x.id).first())return error('Entrada ya registrada')
 return json({name:x.name,version})
}
