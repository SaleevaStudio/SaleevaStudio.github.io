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
 if(!allowed.has(url.pathname))return new Response('Página no encontrada.',{status:404})
 const res=await fetch('https://saleevastudio.github.io'+url.pathname,{method:request.method,redirect:'manual'})
 if(!res.ok)return new Response('Web temporalmente no disponible.',{status:503})
 const headers=new Headers({'Content-Type':res.headers.get('Content-Type'),'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'strict-origin-when-cross-origin','Cache-Control':url.pathname==='/'?'no-cache':'public, max-age=600'})
 return new Response(res.body,{headers})
}}
