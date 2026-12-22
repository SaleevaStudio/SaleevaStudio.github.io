const $=id=>document.getElementById(id)
let version='',seq=0
function reset(){seq++;$('enter').hidden=true;$('result').style.color='#871432';$('result').textContent='Acceso cerrado hasta verificar el pase.'}
$('key').oninput=$('pass').oninput=reset
$('clear').onclick=()=>{reset();$('pass').value='';$('pass').focus()}
$('exit').onclick=()=>{$('key').value='';$('clear').click()}
async function check(admit){
 reset();const n=seq
 try{
 const r=await fetch('/api/door',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:$('key').value,pass:$('pass').value,admit,version})})
 const j=await r.json();if(n!==seq)return
 if(!r.ok)throw Error(j.error)
 $('result').textContent=(admit?'ENTRADA REGISTRADA · ':'Comprueba la identidad de ')+j.name
 $('result').style.color=admit?'green':'#804500';version=j.version;$('enter').hidden=admit
 }catch(e){if(n===seq)$('result').textContent='NO PERMITIR EL PASO · '+(e.message||'Sin conexión')}
}
document.querySelector('form').onsubmit=e=>{e.preventDefault();check(false)}
$('enter').onclick=()=>check(true)
