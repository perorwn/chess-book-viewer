(async()=>{
 const get=s=>document.getElementById(s),form=get('unlock'),note=get('feedback')
 const [fragment,p,j]=location.hash.slice(1).split('.')
 if(location.hash)history.replaceState(null,'',location.pathname)
 let saved
 try{saved=localStorage.getItem('cbv.access')}catch{}
 async function unlock(value){
  if(form.querySelector('button').disabled)return
  form.querySelector('button').disabled=true
  note.textContent='서재를 여는 중입니다.'
  try{
   const code=value.trim().split('#').pop().split('.')[0]
   if(!/^[\w-]{43}$/.test(code))throw Error('code')
   const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')+'='),c=>c.charCodeAt(0)),'AES-GCM',false,['decrypt','encrypt'])
   const r=await fetch('edition.bin?v=6b080b416e50')
   if(!r.ok)throw Error('fetch')
   const file=new Uint8Array(await r.arrayBuffer())
   const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:file.slice(0,12)},key,file.subarray(12))
   window.edition=JSON.parse(new TextDecoder().decode(clear))
   window.readerKey=key
   if(window.edition.P[+p]&&window.edition.N[+j]&&window.edition.B[window.edition.N[+j].i].p===+p)window.seed={p:+p,j:+j}
   try{if(get('remember').checked)localStorage.setItem('cbv.access',code);else localStorage.removeItem('cbv.access')}catch{}
   get('pass').value=''
   const script=document.createElement('script')
   script.src='reader.js?v=6928457460b2'
   script.onerror=()=>{document.body.classList.add('locked');note.textContent='새로고침 후 다시 시도하세요.'}
   document.body.classList.remove('locked')
   document.body.append(script)
  }catch(e){note.textContent=e.name==='OperationError'||e.message==='code'?'접속 코드를 다시 확인해 주세요.':'연결을 확인하고 다시 시도하세요.'}
  finally{form.querySelector('button').disabled=false}
 }
 form.onsubmit=e=>{e.preventDefault();unlock(get('pass').value)}
 if(fragment||saved)await unlock(fragment||saved)
})()

