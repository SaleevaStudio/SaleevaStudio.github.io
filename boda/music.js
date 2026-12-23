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
