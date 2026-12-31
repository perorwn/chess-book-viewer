(async()=>{
 const get=s=>document.getElementById(s),form=get('unlock'),note=get('feedback')
 const [fragment,p,j]=location.hash.slice(1).split('.')
 if(location.hash)history.replaceState(null,'',location.pathname)
 let saved
 try{saved=localStorage.getItem('cbv.access')}catch{}
 const digest='dd3e59b68d0ce1f239ea1a5d13bee3ac6eab535aef3bbcece26405a7ec4bb757'
 const utf=new TextEncoder()
 async function localEdition(value){
  const db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open('cbv.editions',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('books')
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(req.error)
  })
  try{
   return await new Promise((resolve,reject)=>{
    const tx=db.transaction('books',value?'readwrite':'readonly')
    const store=tx.objectStore('books')
    const req=value?store.put(value,digest):store.get(digest)
    tx.oncomplete=()=>resolve(req.result)
    tx.onabort=()=>reject(tx.error)
   })
  }finally{db.close()}
 }
 async function importFile(file,key){
  if(!file)return
  const button=get('importBook')
  button.disabled=true;button.textContent='읽는 중…'
  try{
   if(file.size>35000000)throw Error('format')
   // Treat local HTML as data only. Never load its scripts or parse a DOM.
   const text=await file.text(),prefix='const {B,N,P,T,A}='
   const i=text.indexOf(prefix),end=text.indexOf('\n',i)
   if(i<0||end<0)throw Error('format')
   const data=text.slice(i+prefix.length,end).trimEnd()
   const bytes=utf.encode(data)
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')
   if(hash!==digest)throw Error('format')
   const [book,imgs]=data.split(',imgs=')
   const plain=utf.encode(JSON.stringify({...JSON.parse(book),imgs:JSON.parse(imgs)}))
   const iv=crypto.getRandomValues(new Uint8Array(12))
   const body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf.encode(digest)},key,plain)
   await localEdition({iv,body})
   location.reload()
  }catch(e){
   button.textContent='전체판 열기';button.disabled=false
   alert(e.message==='format'?'전체판 파일 ChessBookViewer.html을 선택해 주세요.':'브라우저의 사이트 저장 공간을 확인하고 다시 시도해 주세요.')
  }
 }
 async function unlock(value){
  if(form.querySelector('button').disabled)return
  form.querySelector('button').disabled=true
  note.textContent='서재를 여는 중입니다.'
  try{
   const code=value.trim().split('#').pop().split('.')[0]
   if(!/^[\w-]{43}$/.test(code))throw Error('code')
   const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')+'='),c=>c.charCodeAt(0)),'AES-GCM',false,['decrypt','encrypt'])
   const book=await localEdition().catch(()=>null)
   let clear
   if(book){
    clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:book.iv,additionalData:utf.encode(digest)},key,book.body)
    get('importBook').hidden=true
   }else{
    const r=await fetch('edition.bin')
    if(!r.ok)throw Error('fetch')
    const file=new Uint8Array(await r.arrayBuffer())
    clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:file.slice(0,12)},key,file.subarray(12))
    get('bookFile').onchange=e=>{const f=e.target.files[0];e.target.value='';importFile(f,key)}
    get('importBook').onclick=()=>get('bookFile').click()
   }
   window.edition=JSON.parse(new TextDecoder().decode(clear))
   window.readerKey=key
   if(window.edition.P[+p]&&window.edition.N[+j]&&window.edition.B[window.edition.N[+j].i].p===+p)window.seed={p:+p,j:+j}
   try{if(get('remember').checked)localStorage.setItem('cbv.access',code);else localStorage.removeItem('cbv.access')}catch{}
   get('pass').value=''
   const script=document.createElement('script')
   script.src='reader.js?v=4d536e2c832e'
   script.onerror=()=>{document.body.classList.add('locked');note.textContent='새로고침 후 다시 시도하세요.'}
   document.body.classList.remove('locked')
   document.body.append(script)
  }catch(e){note.textContent=e.name==='OperationError'||e.message==='code'?'접속 코드를 다시 확인해 주세요.':'연결을 확인하고 다시 시도하세요.'}
  finally{form.querySelector('button').disabled=false}
 }
 form.onsubmit=e=>{e.preventDefault();unlock(get('pass').value)}
 if(fragment||saved)await unlock(fragment||saved)
})()

