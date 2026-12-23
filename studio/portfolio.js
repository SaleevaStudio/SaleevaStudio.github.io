(()=>{
 const by=id=>document.getElementById(id), modal=by('project-modal')
 let step=0,kind
 function paint(){
  Array.from(by('sample-steps').children).forEach((li,i)=>{
   li.classList.toggle('done',i<=step)
   li.setAttribute('aria-current',i===step?'step':'false')
  })
  by('advance').textContent=['Enviar a cocina','Iniciar reparto','Confirmar entrega','Volver a empezar'][step]
 }
 by('advance').onclick=()=>{step=(step+1)%4;paint()}
 document.querySelectorAll('[data-project]').forEach(button=>button.onclick=()=>{
  kind=button.dataset.project
  by('sample-title').textContent=kind==='os'?'Pedido de prueba':'Invitación de muestra'
  by('sample-os').hidden=kind!=='os';by('sample-mg').hidden=kind!=='mg'
  step=0;paint()
  by('open-seal').hidden=false;by('inside').hidden=true
  by('sample-confirm').hidden=false;by('mock-result').textContent=''
  modal.showModal();modal.scrollTop=0
 })
 by('open-seal').onclick=()=>{
  by('open-seal').hidden=true;by('inside').hidden=false
  by('sample-confirm').focus({preventScroll:true})
 }
 by('sample-confirm').onclick=()=>{
  by('sample-confirm').hidden=true
  by('mock-result').textContent='Asistencia confirmada · 2 personas · Pase de muestra sin validez'
 }
 by('sample-close').onclick=()=>modal.close()
 by('similar').onclick=()=>{modal.close();by('service').value=kind==='mg'?'Invitación digital':'Software hotelero'}
})()
