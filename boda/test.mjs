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
r=await api('/api/guest/rsvp',{status:'no',note:'Modificada'},guest);assert.equal(r.status,200);
r=await api('/api/admin/state',undefined,admin);assert.equal(r.data.guests.length,1);assert.equal(r.data.guests[0].status,'no');
r=await api('/api/admin/settings/save',{...st.settings,showTables:true,ceremonyAddress:'Dirección de prueba',partyTime:'20:00'},admin);assert.equal(r.status,200);
r=await api('/api/guest/me',undefined,guest);assert.equal(r.data.guest.table,'Mesa de prueba');assert.equal(r.data.settings.ceremonyAddress,'Dirección de prueba');
r=await api('/api/admin/regenerate',{id},admin);assert.equal(r.status,200);
r=await api('/api/guest/me',undefined,guest);assert.equal(r.status,401);
r=await api('/api/guest/login',{code});assert.equal(r.status,401);
r=await api('/api/admin/state',undefined,admin);const newCode=r.data.guests[0].code;assert.notEqual(newCode,code);
let csrf=await fetch(origin+'/api/admin/table/delete',{method:'POST',headers:{Origin:'https://example.com','Content-Type':'application/json',Cookie:admin},body:JSON.stringify({id:tableId})});assert.equal(csrf.status,403);
assert.equal((await fetch(origin+'/')).status,404);
console.log('PASS API: authentication, private guest access, capacity, RSVP edit, settings, table visibility, code revocation, CSRF, hidden routes.');
const audio=new Uint8Array(64);audio.set(new TextEncoder().encode('RIFF0000WAVE'));let upload=await fetch(origin+'/api/admin/music/upload',{method:'POST',headers:{Origin:origin,Cookie:admin,'Content-Type':'audio/wav','X-Wedding-Filename':'test.wav'},body:audio});assert.equal(upload.status,200);r=await api('/api/admin/state',undefined,admin);assert.equal(r.data.settings.musicFile.name,'test.wav');let unauthMusic=await fetch(origin+'/api/music');assert.equal(unauthMusic.status,401);let music=await fetch(origin+'/api/music',{headers:{Cookie:admin,Range:'bytes=0-11'}});assert.equal(music.status,206);assert.equal((await music.arrayBuffer()).byteLength,12);r=await api('/api/admin/music/delete',{},admin);assert.equal(r.status,200);console.log('PASS music: private upload, authorization, range request, deletion.');
if(process.env.API_ONLY==='1'){server.close();process.exit(0)}
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});
let page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('401'))console.log('Browser:',m.text())});
await page.goto(origin+'/invitacion');await page.locator('#code').waitFor();await page.screenshot({path:'boda/gate-mobile.png'});await page.locator('#code').fill(newCode);await page.locator('#verify').click();await page.locator('#open').waitFor();await page.locator('#open').click();await page.locator('#invitation').waitFor({state:'visible'});await page.waitForTimeout(1400);assert.equal(await page.locator('#address-to').textContent(),'Para Invitada de prueba');await page.screenshot({path:'boda/invitation-mobile.png'});await page.locator('#rsvp').scrollIntoViewIfNeeded();await page.waitForTimeout(1000);await page.locator('input[value=yes]').check();await page.locator('#note').fill('Mensaje desde móvil');await page.locator('#rsvp-send').click();await page.waitForFunction(()=>document.querySelector('#rsvp-status').textContent.includes('confirmada'));await page.screenshot({path:'boda/rsvp-mobile.png'});
await page.goto(origin+'/gestion');await page.locator('#password').fill(env.ADMIN_PASSWORD);await page.locator('#login-btn').click();await page.locator('#app').waitFor();await page.screenshot({path:'boda/admin-mobile.png'});await page.getByRole('button',{name:'Invitados',exact:true}).click();await page.getByRole('button',{name:'Editar',exact:true}).click();await page.locator('#guest-dialog').waitFor();assert.equal(await page.locator('#guest-status').inputValue(),'yes');await page.getByRole('button',{name:'Cancelar',exact:true}).click();await page.getByRole('button',{name:'Mesas',exact:true}).click();await page.getByRole('button',{name:'Crear mesa',exact:false}).click();await page.locator('#table-name').fill('Mesa 2');await page.getByRole('button',{name:'Guardar mesa',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#tables-list').textContent.includes('Mesa 2'));await page.getByRole('button',{name:'Invitación',exact:true}).click();assert.equal(await page.locator('#setting-ceremonyAddress').inputValue(),'Dirección de prueba');
const desktop=await browser.newContext({viewport:{width:1366,height:900},deviceScaleFactor:1});const pg=await desktop.newPage();await pg.goto(origin+'/gestion');await pg.locator('#password').fill(env.ADMIN_PASSWORD);await pg.locator('#login-btn').click();await pg.locator('#app').waitFor();await pg.screenshot({path:'boda/admin-desktop.png'});assert.deepEqual(errors,[]);console.log('PASS UI: mobile code entry, envelope, RSVP, login, edit, tables, settings; desktop dashboard.');await browser.close();server.close();

