import fs from 'node:fs';
const path=new URL('.',import.meta.url);
const read=name=>fs.readFileSync(new URL(name,path),'utf8');
const STATIC={door:read('door.html'),doorJs:read('door.js'),guestHtml:read('guest.html'),adminHtml:read('admin.html'),baseCss:read('base.css'),guestCss:read('guest.css'),adminCss:read('admin.css'),guestJs:read('music.js')+read('guest.js'),adminJs:read('cover-qr.js')+read('music.js')+read('admin.js'),license:read('OFL.txt')};
const FONT=JSON.parse(read('fonts.json'));
fs.writeFileSync(new URL('worker.mjs',path),read('worker-src.mjs').replace('/* STATIC_CONTENT */ {}',()=>JSON.stringify(STATIC)).replace('/* FONT_CONTENT */ {}',()=>JSON.stringify(FONT)));

