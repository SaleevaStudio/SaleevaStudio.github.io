const site='saleevastudio.com'
const allowed=new Set(['/','/studio/portfolio.css','/studio/portfolio.js','/studio/logo.webp','/studio/web.webp','/studio/evento.webp','/studio/flujo.webp','/boda/relieve-vino.webp','/boda/sello-mg-plata.webp','/boda/rosas-olivo.webp'])
export default {async fetch(request){
 const url=new URL(request.url)
 if(![site,'www.'+site].includes(url.hostname))return new Response(null,{status:404})
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405})
 if(url.hostname!==site||url.protocol!=='https:'||url.pathname==='/index.html'){
  url.hostname=site;url.protocol='https:';if(url.pathname==='/index.html')url.pathname='/'
  return Response.redirect(url.href,301)
 }
 if(url.pathname==='/robots.txt')return new Response('User-agent: *\nAllow: /\nDisallow: /boda/\n')
 const path=url.pathname
 const hotel=path==='/demo/etimos'||path.startsWith('/demo/etimos/')
 const wedding=path==='/demo/boda'||path==='/demo/boda/'
 const bundle=path==='/studio/demo/hotel.js'
 const asset=/^\/studio\/demo\/(?:(?:hotel|guest|back)\.css|guest\.js|(?:logo|f[0-5]|h[0-3])\.webp|(?:serif|italic)\.woff|piano\.mp3)$/.test(path)
 const art=/^\/boda\/(?:anillos|vestido|traje|baile|cena|copas|papel-marfil|muelle-marlen-galiaskar|petalo|butterfly|lacre-plata)\.webp$/.test(path)
 if(!allowed.has(path)&&!hotel&&!wedding&&!asset&&!art&&!bundle)return new Response('Página no encontrada.',{status:404})
 const src=hotel?'/studio/demo/etimos.html':wedding?'/studio/demo/boda.html':bundle?'/studio/demo/hotel.bin':path
 const res=await fetch('https://saleevastudio.github.io'+src+(src.startsWith('/studio/')?'?release=20261223c':''),{method:request.method,redirect:'manual'})
 if(!res.ok)return new Response('Web temporalmente no disponible.',{status:503})
 const headers=new Headers({'Content-Type':bundle?'application/javascript; charset=utf-8':res.headers.get('Content-Type'),'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Cache-Control':hotel||wedding||path==='/'||bundle?'no-cache':'public, max-age=120'})
 if(hotel||wedding){
  headers.set('X-Robots-Tag','noindex, nofollow')
  headers.set('Content-Security-Policy',"default-src 'self'; connect-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; font-src 'self'; form-action 'none'; worker-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'")
 }
 return new Response(bundle&&res.body?res.body.pipeThrough(new DecompressionStream('gzip')):res.body,{headers})
}}
