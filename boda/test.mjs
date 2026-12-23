import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import { createServer } from 'node:http';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
import { createRequire } from 'node:module'; const { chromium }=createRequire(import.meta.url)('playwright');
const db=new DatabaseSync(':memory:');
db.exec(fs.readFileSync(new URL('schema.sql',import.meta.url),'utf8'));
class Statement {constructor(sql,args=[]){this.sql=sql;this.args=args}bind(...args){return new Statement(this.sql,args.map(a=>a instanceof ArrayBuffer?new Uint8Array(a):a))} async first(){return db.prepare(this.sql).get(...this.args)||null}async all(){return {results:db.prepare(this.sql).all(...this.args)}}async run(){return {meta:{changes:Number(db.prepare(this.sql).run(...this.args).changes)}}}}
const env={CODE_KEY:'TEST-KEY-'.repeat(6),ADMIN_PASSWORD:'TEST-PASSWORD-LOCAL-ONLY',DB:{prepare:q=>new Statement(q),batch:async statements=>{db.exec('BEGIN');try{let r=[];for(const s of statements)r.push(await s.run());db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}}};
const server=createServer(async(req,res)=>{const chunks=[];for await(const c of req)chunks.push(c);const body=Buffer.concat(chunks);const request=new Request('http://127.0.0.1:8787'+req.url,{method:req.method,headers:req.headers,body:body.length?body:undefined});const r=await worker.fetch(request,env);res.writeHead(r.status,Object.fromEntries(r.headers));if(req.method==='HEAD')res.end();else res.end(Buffer.from(await r.arrayBuffer()))});await new Promise(r=>server.listen(8787,'127.0.0.1',r));
const origin='http://127.0.0.1:8787';let admin='',guest='';
async function api(path,body,cookie=''){let res=await fetch(origin+path,{method:body===undefined?'GET':'POST',headers:{Origin:origin,...(body===undefined?{}:{'Content-Type':'application/json'}),...(cookie?{Cookie:cookie}:{})},body:body===undefined?undefined:JSON.stringify(body)});return {status:res.status,data:await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0]}}
let r=await api('/api/admin/state');assert.equal(r.status,401);
r=await api('/api/guest/me');assert.equal(r.status,401);
r=await api('/api/admin/login',{password:'incorrecta'});assert.equal(r.status,401);
r=await api('/api/admin/login',{password:env.ADMIN_PASSWORD});assert.equal(r.status,200);admin=r.cookie;
r=await api('/api/admin/table/save',{id:'',name:'Mesa de prueba',capacity:1},admin);assert.equal(r.status,200);const tableId=r.data.id;
r=await api('/api/admin/guest/save',{name:'Invitada de prueba',groupName:'Familia',tableId,status:'pending',note:''},admin);assert.equal(r.status,200);const id=r.data.id;
r=await api('/api/admin/guest/save',{name:'Otro invitado',groupName:'',tableId,status:'pending',note:''},admin);assert.equal(r.status,400);
r=await api('/api/admin/state',undefined,admin);assert.equal(r.status,200);let st=r.data;assert.equal(st.guests.length,1);const code=st.guests[0].code;
r=await api('/api/guest/login',{code});assert.equal(r.status,200);guest=r.cookie;assert.equal(r.data.guest.name,'Invitada de prueba');assert.equal(r.data.guest.table,null);assert(!('guests'in r.data));
r=await api('/api/guest/rsvp',{status:'yes',note:'¡Enhorabuena!'},guest);assert.equal(r.status,200);assert.equal(r.data.guest.status,'yes');
const shift=(await api("/api/admin/door",{},admin)).data.key, ticket={key:shift,pass:r.data.guest.pass}; const check=await api("/api/door",ticket);assert.equal(check.status,200);const admission={...ticket,admit:true,version:check.data.version};assert.equal((await api("/api/door",admission)).status,200);assert.ok((await api("/api/door",admission)).status>=400);
r=await api('/api/guest/rsvp',{status:'no',note:'Modificada'},guest);assert.equal(r.status,400);db.prepare('DELETE FROM arrivals WHERE guest=?').run(id);r=await api('/api/guest/rsvp',{status:'no',note:'Modificada'},guest);assert.equal(r.status,200);
r=await api('/api/admin/state',undefined,admin);assert.equal(r.data.guests.length,1);assert.equal(r.data.guests[0].status,'no');
r=await api('/api/admin/settings/save',{...st.settings,showTables:true,ceremonyAddress:'Dirección de prueba',partyTime:'20:00',partyFloor:'8',program:[{title:'Vals',time:'00:30'}]},admin);assert.equal(r.status,200);
r=await api('/api/guest/me',undefined,guest);assert.equal(r.data.guest.table,'Mesa de prueba');assert.equal(r.data.settings.ceremonyAddress,'Dirección de prueba');
assert.equal(r.data.settings.partyFloor,'8');assert.equal(r.data.settings.program[0].time,'00:30');
r=await api('/api/admin/settings/save',{...st.settings,program:[{title:'Vals',time:'28:95'}]},admin);assert.equal(r.status,400);
r=await api('/api/admin/regenerate',{id},admin);assert.equal(r.status,200);
r=await api('/api/guest/me',undefined,guest);assert.equal(r.status,401);
r=await api('/api/guest/login',{code});assert.equal(r.status,401);
r=await api('/api/admin/state',undefined,admin);const newCode=r.data.guests[0].code;assert.notEqual(newCode,code);
let csrf=await fetch(origin+'/api/admin/table/delete',{method:'POST',headers:{Origin:'https://example.com','Content-Type':'application/json',Cookie:admin},body:JSON.stringify({id:tableId})});assert.equal(csrf.status,403);
assert.equal((await fetch(origin+'/')).status,404);
console.log('PASS API: authentication, private guest access, capacity, RSVP edit, settings, table visibility, code revocation, CSRF, hidden routes.');
const audio=new Uint8Array(64);audio.set(new TextEncoder().encode('RIFF0000WAVE'));let upload=await fetch(origin+'/api/admin/music/upload',{method:'POST',headers:{Origin:origin,Cookie:admin,'Content-Type':'audio/wav','X-Wedding-Filename':'test.wav'},body:audio});assert.equal(upload.status,200);r=await api('/api/admin/state',undefined,admin);assert.equal(r.data.settings.musicFile.name,'test.wav');let unauthMusic=await fetch(origin+'/api/music');assert.equal(unauthMusic.status,401);let music=await fetch(origin+'/api/music',{headers:{Cookie:admin,Range:'bytes=0-11'}});assert.equal(music.status,206);assert.equal((await music.arrayBuffer()).byteLength,12);r=await api('/api/admin/music/delete',{},admin);assert.equal(r.status,200);console.log('PASS music: private upload, authorization, range request, deletion.');
// A family invitation: one group code, four reserved places, no access to outsiders.
const familyIds=[];
for(const name of ['Persona principal','Pendiente · Hijo/a 1','Pendiente · Hijo/a 2','Pendiente · Hijo/a 3']){
 const x=await api('/api/admin/guest/save',{name,groupName:'Familia de prueba',status:'pending'},admin);assert.equal(x.status,200);familyIds.push(x.data.id)
}
let fsState=(await api('/api/admin/state',undefined,admin)).data;
const inv=fsState.invitations.find(x=>x.groupName==='Familia de prueba');assert.equal(inv.capacity,4);assert.equal(inv.id,familyIds[0]);assert.equal(fsState.guests.filter(x=>x.invitationId===inv.id).length,4);assert.equal(new Set(fsState.guests.filter(x=>x.invitationId===inv.id).map(x=>x.code)).size,1);
const key=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',new TextEncoder().encode(env.CODE_KEY)),{name:'AES-GCM'},false,['decrypt']);
const secret=db.prepare('SELECT code_enc FROM guests WHERE id=?').get(familyIds[1]).code_enc;
const [iv,enc]=secret.split('.').map(x=>Buffer.from(x,'base64'));
const secondaryCode=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv},key,enc));
assert.equal((await api('/api/guest/login',{code:secondaryCode})).status,401);
const fLogin=await api('/api/guest/login',{code:inv.code});assert.equal(fLogin.status,200);const fCookie=fLogin.cookie;assert.equal(fLogin.data.guest.members.length,4);assert.equal(fLogin.data.guest.members.filter(x=>x.editable).length,3);assert.equal(fLogin.data.guest.name,'Persona principal e hijos');
assert.equal(fLogin.data.guest.russian,false);
db.prepare('INSERT INTO russian_guests VALUES(?)').run(familyIds[1]);
assert.equal((await api('/api/guest/me',undefined,fCookie)).data.guest.russian,true);
assert.equal((await api('/api/guest/login',{code:newCode})).data.guest.russian,false);
console.log('PASS language scoped to invitation');
const members=fLogin.data.guest.members.map((m,i)=>({id:m.id,status:i<2?'yes':'no',...(m.editable&&i===1?{name:'Hijo de prueba'}:{})}));
assert.equal((await api('/api/guest/rsvp',{members:[...members,{id,status:'yes'}]},fCookie)).status,400);
assert.equal((await api('/api/guest/rsvp',{members:members.map((m,i)=>i===1?{...m,name:''}:m)},fCookie)).status,400);
assert.equal((await api('/api/guest/rsvp',{members:members.map((m,i)=>i===1?{...m,id}:m)},fCookie)).status,400);
assert.equal((await api('/api/guest/rsvp',{status:'yes'},fCookie)).status,400);
assert.equal((await api('/api/guest/me',undefined,fCookie)).data.guest.members.filter(x=>x.status==='pending').length,4);
const fResp=await api('/api/guest/rsvp',{members,note:'Mensaje de familia'},fCookie);assert.equal(fResp.status,200,JSON.stringify(fResp.data));assert.equal(fResp.data.guest.members.filter(x=>x.pass).length,2);assert.equal(fResp.data.guest.members.filter(x=>x.status==='no').length,2);
assert.equal(fResp.data.guest.members.find(x=>x.editable&&x.status==='yes').name,'Hijo de prueba');
assert.equal((await api('/api/guest/me',undefined,fCookie)).data.guest.members.filter(x=>x.pass).length,2);
let familyPass=fResp.data.guest.members.find(x=>x.status==='yes').pass;
let doorCheck=await api('/api/door',{key:shift,pass:familyPass});assert.equal(doorCheck.status,200);
assert.equal((await api('/api/door',{key:shift,pass:familyPass,version:doorCheck.data.version,admit:true})).status,200);
assert.ok((await api('/api/door',{key:shift,pass:familyPass})).status>=400);
assert.equal((await api('/api/admin/state',undefined,admin)).data.guests.filter(x=>x.invitationId===inv.id&&x.status==='yes').length,2);
console.log('PASS family: fixed capacity, one code, names from reserved seats, partial RSVP, outside IDs and over-capacity rejected, confirmed individual door passes.');
const plan={id:tableId,layout:[[id],[]],previous:null};
assert.equal((await api('/api/admin/seating',plan)).status,401);
assert.equal((await api('/api/admin/seating',plan,admin)).status,200);
assert.equal((await api('/api/admin/seating',plan,admin)).status,409);
assert.deepEqual((await api('/api/admin/state',undefined,admin)).data.tables[0].layout,plan.layout);
const ui=fs.readFileSync(new URL('admin.js',import.meta.url),'utf8');
const arrange=Function(ui.slice(ui.indexOf('function seatGroups'),ui.indexOf('function paintTable'))+';return arrange')();
for(const sizes of [[2,2,1,2,1,1,2,2,2,1,1,2,1,2,2],[1,2,1,2,2,1,1,2,2,2,2,2,2,4,1]]){
 const people=sizes.flatMap((n,i)=>Array.from({length:n},(_,j)=>({id:i+'-'+j,groupName:'Grupo '+i,invitationId:i})));
 const sides=arrange({capacity:people.length},people);
 assert.deepEqual(sides.map(x=>x.length),[Math.ceil(people.length/2),Math.floor(people.length/2)]);
 for(const g of people)assert.equal(sides.filter(side=>side.some(x=>x.invitationId===g.invitationId)).length,1);
 console.log('PASS seats',sides.map(x=>x.length));
}
if(process.env.API_ONLY==='1'){server.close();process.exit(0)}
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});
let page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('401'))console.log('Browser:',m.text())});
await page.goto(origin+'/invitacion');await page.locator('#code').waitFor();await page.screenshot({path:'/tmp/boda-gate-mobile.png'});await page.locator('#code').fill(newCode);await page.locator('#verify').click();await page.locator('#open').waitFor();await page.locator('#open').click();await page.locator('#invitation').waitFor({state:'visible'});await page.waitForTimeout(1400);assert.equal(await page.locator('#address-to').textContent(),'Para Invitada de prueba');await page.screenshot({path:'/tmp/boda-invitation-mobile.png'});await page.locator('#rsvp').scrollIntoViewIfNeeded();await page.waitForTimeout(1000);await page.locator('input[value=yes]').check();await page.locator('#note').fill('Mensaje desde móvil');await page.locator('#rsvp-send').click();await page.waitForFunction(()=>document.querySelector('#rsvp-status').textContent.includes('confirmada'));await page.screenshot({path:'/tmp/boda-rsvp-mobile.png'});
await page.goto(origin+'/invitacion#'+inv.code);await page.locator('#open').waitFor();await page.locator('#open').click();await page.locator('#invitation').waitFor({state:'visible'});await page.locator('#rsvp').scrollIntoViewIfNeeded();assert.equal(await page.locator('.family-member').count(),4);await page.screenshot({path:'/tmp/boda-family-rsvp.png'});assert.equal(await page.locator('.entry-ticket').count(),2);
await page.goto(origin+'/gestion');await page.locator('#password').fill(env.ADMIN_PASSWORD);await page.locator('#login-btn').click();await page.locator('#app').waitFor();await page.screenshot({path:'/tmp/boda-admin-mobile.png'});await page.getByRole('button',{name:'Invitados',exact:true}).click();await page.locator('.invite-group').filter({hasText:'Invitada de prueba'}).getByRole('button',{name:'Editar',exact:true}).click();await page.locator('#guest-dialog').waitFor();assert.equal(await page.locator('#guest-status').inputValue(),'yes');await page.getByRole('button',{name:'Cancelar',exact:true}).click();await page.getByRole('button',{name:'Mesas',exact:true}).click();await page.getByRole('button',{name:'Crear mesa',exact:false}).click();await page.locator('#table-name').fill('Mesa 2');await page.getByRole('button',{name:'Guardar mesa',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#tables-list').textContent.includes('Mesa 2'));await page.getByRole('button',{name:'Invitación',exact:true}).click();assert.equal(await page.locator('#setting-ceremonyAddress').inputValue(),'Dirección de prueba');
const desktop=await browser.newContext({viewport:{width:1366,height:900},deviceScaleFactor:1});const pg=await desktop.newPage();await pg.goto(origin+'/gestion');await pg.locator('#password').fill(env.ADMIN_PASSWORD);await pg.locator('#login-btn').click();await pg.locator('#app').waitFor();await pg.screenshot({path:'/tmp/boda-admin-desktop.png'});assert.deepEqual(errors,[]);console.log('PASS UI: mobile code entry, envelope, RSVP, login, edit, tables, settings; desktop dashboard.');await browser.close();server.close();

