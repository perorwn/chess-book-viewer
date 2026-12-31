const START="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR",files='abcdefgh',sq=i=>files[i%8]+(8-(i>>3)),idx=s=>files.indexOf(s[0])+8*(8-Number(s[1])),white=p=>p>='A'&&p<='Z',own=(p,w)=>!!p&&white(p)===w;
function setup(f=START,ply=0,rights,ep=-1){
 const a=[...f.replaceAll('/','').replace(/\d/g,d=>'.'.repeat(+d))].map(x=>x=='.'?'':x)
 if(rights===undefined)rights=(a[60]=='K'?((a[63]=='R'?1:0)|(a[56]=='R'?2:0)):0)|(a[4]=='k'?((a[7]=='r'?4:0)|(a[0]=='r'?8:0)):0)
 return {a,ply,rights,ep}
}
function pack(s){return Array.from({length:8},(_,i)=>s.a.slice(i*8,i*8+8).map(x=>x||'.').join('').replace(/\.+/g,x=>x.length)).join('/')}
const dirs=[[-1,0],[1,0],[0,1],[0,-1],[-1,-1],[1,-1],[-1,1],[1,1],[-2,-1],[-2,1],[2,1],[2,-1],[-1,-2],[1,-2],[-1,2],[1,2]]
const rays=Array.from({length:64},(_,i)=>dirs.map(([dx,dy],d)=>{let r=[],x=i%8,y=i>>3;while((x+=dx)>=0&&x<8&&(y+=dy)>=0&&y<8){r.push(y*8+x);if(d>=8)break}return r}))
function attacked(a,i,w){
 if(i<0)return false
 for(let d=0;d<16;d++)for(const j of rays[i][d]){
 let p=a[j];if(!p)continue
 if(own(p,w)){
 let q=p.toLowerCase()
 if(d>=8?q=='n':(q=='q'||q==(d<4?'r':'b')||rays[i][d][0]==j&&(q=='k'||q=='p'&&d>=4&&((j>i)==w))))return true
 }break
 }return false
}
const check=(s,w=!(s.ply%2))=>attacked(s.a,s.a.indexOf(w?'K':'k'),!w)
function after(s,m){
 let {f,t,u}=m,a=s.a.slice(),p=a[f],q=p.toLowerCase(),rights=s.rights
 if(q=='p'&&t==s.ep&&!a[t])a[t+(white(p)?8:-8)]=''
 if(q=='k'){
 rights&=white(p)?12:3
 if(Math.abs(f-t)==2){let r=t>f?f+3:f-4;a[(t+f)/2]=a[r];a[r]=''}
 }
 for(const j of [f,t])rights&=j==63?14:j==56?13:j==7?11:j==0?7:15
 a[t]=u?(white(p)?u:u.toLowerCase()):p;a[f]=''
 return {a,rights,ep:q=='p'&&Math.abs(f-t)==16?(f+t)/2:-1,ply:s.ply+1}
}
function legal(s){
 let w=!(s.ply%2),a=s.a,out=[]
 for(let f=0;f<64;f++){
 if(!own(a[f],w))continue
 let q=a[f].toLowerCase()
 function emit(t,u=''){
 if(own(a[t],w)||a[t]?.toLowerCase()=='k')return
 let m={f,t,u};if(!check(after(s,m),w))out.push(m)
 }
 if(q=='p'){
 let h=w?-8:8,k=f+h
 if(k<0||k>=64)continue
 for(let t of [k,k-1,k+1]){
 if(t==k?a[t]:Math.abs(t%8-f%8)!=1||(!a[t]&&t!=s.ep))continue
 if(t<8||t>=56)for(let u of 'QRBN')emit(t,u);else emit(t)
 }
 if((f>>3)==(w?6:1)&&!a[k]&&!a[k+h])emit(k+h)
 }else{
 for(let d=q=='n'?8:q=='b'?4:0;d<(q=='n'?16:q=='r'?4:8);d++)for(let t of rays[f][d]){
 emit(t);if(a[t]||q=='k')break
 }
 if(q=='k'&&f==(w?60:4)&&!check(s,w)){
 for(let h of [1,-1])if(s.rights&(h>0?(w?1:4):(w?2:8))&&!a[f+h]&&!a[f+h*2]&&(h>0||!a[f-3])&&!attacked(a,f+h,!w))emit(f+2*h)
 }
 }
 }return out
}
function notation(s,m,L){
 let p=s.a[m.f].toUpperCase(),d='',c=s.a[m.t]||p=='P'&&s.ep==m.t,next=after(s,m),suffix=check(next)?(legal(next).length?'+':'#'):''
 if(p=='K'&&Math.abs(m.f-m.t)==2)return (m.t>m.f?'O-O':'O-O-O')+suffix
 if(p!='P'){
 let alt=L.filter(o=>o.t==m.t&&o.f!=m.f&&s.a[o.f]==s.a[m.f])
 if(alt.length)d=alt.every(o=>o.f%8!=m.f%8)?sq(m.f)[0]:alt.every(o=>(o.f>>3)!=(m.f>>3))?sq(m.f)[1]:sq(m.f)
 }else{p='';if(c)d=sq(m.f)[0]}
 return p+d+(c?'x':'')+sq(m.t)+(m.u?'='+m.u:'')+suffix
}
const number=ply=>(1+(ply>>1))+(ply%2?'...':'.')
function resolve(s,str){
 let x=str.replace(/^[\d.]+/,'').replace(/[!?#+]+$/,'')
 let v=x.match(/^([QRBNK]?)([a-h1-8]?)(x?)([a-h][1-8])(?:=?([QRBN]))?$/)
 let L=s.cache??=legal(s)
 let m=L.filter(m=>v?(m.t==idx(v[4])&&s.a[m.f].toUpperCase()==(v[1]||'P')&&sq(m.f).includes(v[2])&&!!v[3]==!!(s.a[m.t]||!v[1]&&s.ep==m.t)&&m.u==(v[5]||'')):(s.a[m.f].toUpperCase()=='K'&&m.t-m.f==(x=='O-O'?2:x=='O-O-O'?-2:99)))
 return m.length==1?m[0]:null
}
if(typeof module!='undefined')module.exports={setup,pack,after,resolve,legal,check,notation,number,sq,START}

const cburnett={"K":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" viewBox=\"0 0 45 45\"><g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linejoin=\"miter\" d=\"M22.5 11.63V6M20 8h5\"/><path fill=\"#fff\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5\"/><path fill=\"#fff\" d=\"M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10z\"/><path d=\"M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0\"/></g></svg>","P":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><path fill=\"#fff\" stroke=\"#000\" stroke-linecap=\"round\" stroke-width=\"1.5\" d=\"M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z\"/></svg>","N":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path fill=\"#fff\" d=\"M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21\"/><path fill=\"#fff\" d=\"M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3\"/><path fill=\"#000\" d=\"M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0m5.433-9.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5\"/></g></svg>","B":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><g fill=\"#fff\" stroke-linecap=\"butt\"><path d=\"M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.94 3-2 3-2z\"/><path d=\"M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z\"/><path d=\"M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z\"/></g><path stroke-linejoin=\"miter\" d=\"M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5\"/></g></svg>","R":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><g fill=\"#fff\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linecap=\"butt\" d=\"M9 39h27v-3H9zm3-3v-4h21v4zm-1-22V9h4v2h5V9h5v2h5V9h4v5\"/><path d=\"m34 14-3 3H14l-3-3\"/><path stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M31 17v12.5H14V17\"/><path d=\"m31 29.5 1.5 2.5h-20l1.5-2.5\"/><path fill=\"none\" stroke-linejoin=\"miter\" d=\"M11 14h23\"/></g></svg>","Q":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><g fill=\"#fff\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path d=\"M8 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0m16.5-4.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M41 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M16 8.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M33 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0\"/><path stroke-linecap=\"butt\" d=\"M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14z\"/><path stroke-linecap=\"butt\" d=\"M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z\"/><path fill=\"none\" d=\"M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0\"/></g></svg>","r":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><g fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linecap=\"butt\" d=\"M9 39h27v-3H9zm3.5-7 1.5-2.5h17l1.5 2.5zm-.5 4v-4h21v4z\"/><path stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M14 29.5v-13h17v13z\"/><path stroke-linecap=\"butt\" d=\"M14 16.5 11 14h23l-3 2.5zM11 14V9h4v2h5V9h5v2h5V9h4v5z\"/><path fill=\"none\" stroke=\"#ececec\" stroke-linejoin=\"miter\" stroke-width=\"1\" d=\"M12 35.5h21m-20-4h19m-18-2h17m-17-13h17M11 14h23\"/></g></svg>","b":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><g fill=\"#000\" stroke-linecap=\"butt\"><path d=\"M9 36c3.4-1 10.1.4 13.5-2 3.4 2.4 10.1 1 13.5 2 0 0 1.6.5 3 2-.7 1-1.6 1-3 .5-3.4-1-10.1.5-13.5-1-3.4 1.5-10.1 0-13.5 1-1.4.5-2.3.5-3-.5 1.4-2 3-2 3-2z\"/><path d=\"M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z\"/><path d=\"M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z\"/></g><path stroke=\"#ececec\" stroke-linejoin=\"miter\" d=\"M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5\"/></g></svg>","k":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" viewBox=\"0 0 45 45\"><g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linejoin=\"miter\" d=\"M22.5 11.6V6\"/><path fill=\"#000\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5\"/><path fill=\"#000\" d=\"M11.5 37a22.3 22.3 0 0 0 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10z\"/><path stroke-linejoin=\"miter\" d=\"M20 8h5\"/><path stroke=\"#ececec\" d=\"M32 29.5s8.5-4 6-9.7C34.1 14 25 18 22.5 24.6v2.1-2.1C20 18 9.9 14 7 19.9c-2.5 5.6 4.8 9 4.8 9\"/><path stroke=\"#ececec\" d=\"M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0\"/></g></svg>","n":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path fill=\"#000\" d=\"M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21\"/><path fill=\"#000\" d=\"M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-1-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-2 2.5-3c1 0 1 3 1 3\"/><path fill=\"#ececec\" stroke=\"#ececec\" d=\"M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0m5.43-9.75a.5 1.5 30 1 1-.86-.5.5 1.5 30 1 1 .86.5\"/><path fill=\"#ececec\" stroke=\"none\" d=\"m24.55 10.4-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34s-5.79-6.64-9.19-7.16z\"/></g></svg>","p":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><path stroke=\"#000\" stroke-linecap=\"round\" stroke-width=\"1.5\" d=\"M22.5 9a4 4 0 0 0-3.22 6.38 6.48 6.48 0 0 0-.87 10.65c-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47a6.46 6.46 0 0 0-.87-10.65A4.01 4.01 0 0 0 22.5 9z\"/></svg>","q":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><g fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><g stroke=\"none\"><circle cx=\"6\" cy=\"12\" r=\"2.75\"/><circle cx=\"14\" cy=\"9\" r=\"2.75\"/><circle cx=\"22.5\" cy=\"8\" r=\"2.75\"/><circle cx=\"31\" cy=\"9\" r=\"2.75\"/><circle cx=\"39\" cy=\"12\" r=\"2.75\"/></g><path stroke-linecap=\"butt\" d=\"M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5z\"/><path stroke-linecap=\"butt\" d=\"M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z\"/><path fill=\"none\" stroke-linecap=\"butt\" d=\"M11 38.5a35 35 1 0 0 23 0\"/><path fill=\"none\" stroke=\"#ececec\" d=\"M11 29a35 35 1 0 1 23 0m-21.5 2.5h20m-21 3a35 35 1 0 0 22 0m-23 3a35 35 1 0 0 24 0\"/></g></svg>"}
,piece=p=>cburnett[p]
const paths={list:'M8 5H21M8 12H21M8 19H21M3 5H4M3 12H4M3 19H4',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15L21 21',mark:'M6 3H18V21L12 16L6 21Z',book:'M4 3H16V21H4ZM8 3V21M20 6V19',left:'M15 5L8 12L15 19',right:'M9 5L16 12L9 19',first:'M6 5V19M18 5L11 12L18 19',last:'M18 5V19M6 5L13 12L6 19',play:'M7 4L20 12L7 20Z',pause:'M7 5V19M17 5V19',flip:'M3 8L7 4M3 8L7 12M3 8H16M21 16L17 12M21 16L17 20M21 16H8',close:'M5 5L19 19M19 5L5 19',copy:'M9 8H20V21H9ZM15 5V3H4V16H6',edit:'M4 16L16 4Q18 2 20 4T20 8L8 20L3 21ZM14 6L18 10',clear:'M4 6H20M9 3H15M6 6L7 21H17L18 6M10 10V17M14 10V17',back:'M8 4L3 9L8 14M3 9H15A5 5 0 0 1 15 19H11',chip:'M5 5H19V19H5ZM9 9H15V15H9ZM9 2V5M15 2V5M9 19V22M15 19V22M2 9H5M2 15H5M19 9H22M19 15H22',arrow:'M4 20L20 4M10 4H20V14',more:'M6 9L12 15L18 9',tune:'M3 6H7M11 6H21M3 12H14M18 12H21M3 18H7M11 18H21M7 4H11V8H7ZM14 10H18V14H14ZM7 16H11V20H7Z'}
const icon=k=>'<svg viewBox="0 0 24 24" fill="'+(k=='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'

const {B,N,P,T,A,imgs}=window.edition
const $=q=>document.querySelector(q),id=s=>document.getElementById(s),act=(s,fn)=>id(s).onclick=fn
document.querySelectorAll('[data-icon]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon)))
$('.logo').innerHTML=piece('N');id('next').innerHTML+=icon('right')
const key='cbv.reader.1',dlg=$('dialog'),article=$('article'),board=id('board'),panel=id('panel'),txt=b=>b.h.replace(/<[^>]*>/g,''),escapeText=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let pref={p:window.seed?.p??10,j:window.seed?.j??B[50].ids[3],scroll:0,marks:{},notes:{},speed:1600,skill:20,pvCount:1,depth:14,snap:true,suggest:true}
let restored=false,starting=true
try{
 let stored=JSON.parse(localStorage.getItem(key)||'null')
 if(stored&&P[stored.p]&&(stored.j===-1||N[stored.j])){Object.assign(pref,stored);restored=true}
}catch{}
if('scrollRestoration' in history)history.scrollRestoration='manual'
let page=0,j=-1,pos=setup(),figIndex=-1,flipped=!!pref.flipped,selection=null,shapes=[],drawing=false,ghost=null,start=null,custom=[],choice={},auto=null,toaster,worker,analysis=false
function toast(t){id('toast').textContent=t;clearTimeout(toaster);toaster=setTimeout(()=>id('toast').textContent='',2200)}
function save(){if(starting)return;try{localStorage.setItem(key,JSON.stringify({...pref,p:page,j,scroll:id('read').scrollTop,figIndex,flipped,choice}));window.recordReading?.()}catch{toast('브라우저 저장 공간을 확인해 주세요')}}
function style(){
 document.body.classList.toggle('night',!!pref.night)
 document.body.classList.toggle('serif',!!pref.serif)
 document.documentElement.style.setProperty('--a',pref.blue?'#dfe7eb':'#f0d9b5')
 document.documentElement.style.setProperty('--b',pref.blue?'#7592a5':'#b58863')
 article.style.fontSize=pref.size?pref.size+'px':''
}
function openBox(title,html){pause();id('heading').textContent=title;panel.innerHTML=html;if(!dlg.open)dlg.showModal();panel.scrollTop=0}
act('close',()=>dlg.close());dlg.onclick=e=>{if(e.target===dlg&&e.clientX<dlg.getBoundingClientRect().left||e.target===dlg&&e.clientX>dlg.getBoundingClientRect().right)dlg.close()}
function state(n){if(n==null||n<0)return setup();let a=N[n];if(a.f)return setup(a.f,a.l);let [f,t,u]=a.u;return after(state(a.p),{f,t,u})}
function section(p){let i=P[p][0];return B.slice(i,P[p+1]?.[0]??B.length)}
function mark(){id('mark').classList.toggle('on',!!pref.marks[page]);id('mark').title=pref.marks[page]?'책갈피 해제':'현재 쪽 책갈피'}
function render(p){
 page=p
 let label=P[p][1].split(' '),tag=label[0].startsWith('제')?label.shift():'Chess Book Viewer'
 id('crumb').innerHTML='<small>'+tag+'</small><span>'+label.join(' ')+'</span>'+icon('more')
 article.innerHTML=section(p).map((b,x)=>{
 let i=P[p][0]+x,h=b.h.replace(/^(\d+\.\d+[a-z]?)　/,'<span class="sec">$1</span> ')
 if(i===44)h=h.replace('아니다. 그저','아니다.<br>그저')
 if(b.fig)return '<figure id="b'+i+'" data-fig="'+i+'"><img tabindex="0" role="button" aria-label="'+b.name+' 열기" src="data:image/png;base64,'+imgs[b.fig]+'"><figcaption>'+(h||'연습 도해')+'</figcaption></figure>'
 if(b.t=='image')return '<img id="cover" alt="Chess Book Viewer 표지" src="data:image/png;base64,'+imgs.cover+'">'
 return '<'+b.t+' id="b'+i+'" class="'+b.c+'">'+h+'</'+b.t+'>'
 }).join('')
 article.querySelectorAll('a').forEach(a=>{a.tabIndex=0;a.setAttribute('role','link');if(A[a.dataset.ref]==null){a.style.color='var(--sub)';a.title='50쪽 범위 밖의 참조'}})
 id('read').scrollTop=0;id('range').max=P.length;id('range').value=p+1
 id('page').innerHTML='<b>'+(p+1)+'</b> / '+P.length+'쪽'
 id('prev').disabled=p==0;id('next').disabled=p==P.length-1;mark()
}
function goto(p,i=null){
 if(p<0||p>=P.length)return
 pause();dlg.close();render(p);choice={}
 let group=section(p).slice(i==null?0:i-P[p][0]),b=group.find(b=>b.fig||b.c=='moves')||group.find(b=>b.ids)
 select(b?.n??b?.ids?.[0]??-1,false,b?.fig?B.indexOf(b):-1)
 if(i!=null)id('b'+i)?.scrollIntoView({block:'start'})
 save()
}
function jump(i){if(i==null)return toast('이 참조는 50쪽 미리보기 범위를 벗어납니다.');goto(B[i].p,i)}
function select(n,follow=true,fi=-1){
 let animate=follow&&!custom.length&&j!==n&&j>=0&&n>=0&&(N[n].p===j||N[j].p===n)
 let previous=j
 j=n;custom=[];figIndex=fi;selection=null;shapes=[];pos=state(n)
 if(n>=0){
 let h=n;while(N[h].p>=0){choice[N[h].p]=h;h=N[h].p}
 if(follow&&B[N[n].i].p!=page)render(B[N[n].i].p)
 }
 document.querySelectorAll('article .active').forEach(e=>e.classList.remove('active'))
 let a=fi>=0?id('b'+fi):article.querySelector('[data-n="'+j+'"]')
 if(a){a.classList.add('active');if(follow){let box=a.getBoundingClientRect(),r=id('read').getBoundingClientRect();if(box.top<r.top||box.bottom>r.bottom)a.scrollIntoView({block:'center'})}}
 paint()
 if(animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  let forward=N[n].p===previous,[a,b]=N[forward?n:previous].u
  let from=forward?a:b,to=forward?b:a
  function slide(f,t){
   let svg=board.querySelector('[data-x="'+t+'"] svg')
   if(!svg)return
   let dx=map(f)%8-map(t)%8,dy=(map(f)>>3)-(map(t)>>3)
   svg.animate([{transform:'translate('+dx*100+'%,'+dy*100+'%)'},{transform:'translate(0,0)'}],{duration:155,easing:'ease-out'})
  }
  slide(from,to)
  if(pos.a[to].toLowerCase()==='k'&&Math.abs(a-b)===2){
   let rook=b>a?a+3:a-4,middle=(a+b)/2
   slide(forward?rook:middle,forward?middle:rook)
  }
 }
 save()
}
article.onclick=e=>{
 let btn=e.target.closest('[data-n]'),a=e.target.closest('[data-ref]'),d=e.target.closest('[data-fig]')
 pause()
 if(btn){choice={};select(+btn.dataset.n)}
 else if(a)jump(A[a.dataset.ref])
 else if(d){let i=+d.dataset.fig;select(B[i].n,false,i)}
}
article.onkeydown=e=>{if(e.key=='Enter'&&e.target.matches('a,img'))e.target.click()}
// Keep the printed order of the examples, including variations that start midgame.
const studies=[],studyIndex=new Map()
function buildStudies(){
 for(let [i,b] of B.entries()){
  let ids=b.ids
  if(b.fig){
   if(N[b.n].p<0)studies.push({ids:[b.n],fig:i})
   continue
  }
  if(!ids?.length||!(b.c=='moves'||[65,69,189,314,346].includes(i)))continue
  let g=studies.at(-1),prev=g?.ids.at(-1),bridge=[]
  let n=N[ids[0]].p
  while(n>=0&&n!==prev&&N[n].p>=0){bridge.unshift(n);n=N[n].p}
  if(n===prev&&i!==346)g.ids.push(...bridge,...ids)
  else studies.push({ids:ids.slice()})
 }
 // When the main line ends at a fork, continue with the first printed
 // line and revisit the fork for each sibling before the next example.
 // Mid-line annotations remain selectable without diverting the main line.
 const ends=new Map(studies.map(g=>[g.ids.at(-1),g]))
 const forks=new Map()
 for(const {c,ids} of B){
  if(c!=='variation'||!ids?.length)continue
  const g=ends.get(N[ids[0]].p)
  if(!g||!ids.every((n,i)=>!i||N[n].p===ids[i-1]))continue
  if(!forks.has(g))forks.set(g,[])
  forks.get(g).push(ids)
 }
 for(const [g,[first,...siblings]] of forks){
  g.ids.push(...first)
  studies.splice(studies.indexOf(g)+1,0,...siblings.map(ids=>({ids:ids.slice(),sibling:true})))
 }
 studies.forEach((g,i)=>g.ids.forEach(n=>studyIndex.set(n,i)))
}
buildStudies()
function hasNextVariation(){
 const i=studyIndex.get(j)
 return i!=null&&studies[i].ids.at(-1)===j&&!!studies[i+1]?.sibling
}
function path(){
 let arr=[],h=j
 while(h>=0){arr.unshift(h);h=N[h].p}
 let group=studies[studyIndex.get(j)]
 if(!group&&N[j]?.p===-1)group=studies.find(g=>N[g.ids[0]].p===j)
 h=j
 while(h>=0){
  let next=choice[h]
  if(next==null)next=group?group.ids[group.ids.indexOf(h)+1]:N[h].next
  if(next==null||N[next].p!==h)break
  arr.push(next);h=next
  if(studyIndex.has(h))group=studies[studyIndex.get(h)]
 }
 return arr
}
function neighbor(dir){
 let index=studyIndex.get(j)
 let g=studies[index]
 if(g&&dir<0&&j!==g.ids[0]&&!(g.fig!=null&&j===g.ids[1]))return null
 if(j<0)return null
 if(index==null){
  let i=figIndex>=0?figIndex:N[j].i
  return dir>0?studies.find(s=>N[s.ids[0]].i>i):studies.findLast(s=>N[s.ids.at(-1)].i<i)
 }
 return studies[index+dir]
}
function cross(dir){
 let g=neighbor(dir)
 if(g){
  let n=dir>0?g.ids[0]:g.ids.at(-1),i=N[n].i
  if(dir>0&&B[i].p>page+1)return goto(page+1)
  choice={}
  let fi=B[i].fig?i:-1
  if(B[i].p!=page)render(B[i].p)
  select(n,true,fi)
  return
 }
 if(dir<0&&page>0){
  let prev=section(page-1).filter(b=>b.fig||b.ids?.length).at(-1)
  if(prev){choice={};render(page-1);select(prev.n??prev.ids.at(-1),true,prev.fig?B.indexOf(prev):-1)}
  else goto(page-1)
 }else goto(page+dir)
}
function pause(){clearInterval(auto);auto=null;id('play').innerHTML=icon('play')}
function step(dir,all=false){
 if(custom.length){if(dir<0){if(all)custom=[];else custom.pop();pos=custom.at(-1)?.s||state(j);shapes=[];selection=null;paint()}return}
 let line=path(),k=line.indexOf(j)
 if(!all&&dir<0&&(k<=1||studies[studyIndex.get(j)]?.ids[0]===j)){
  if(neighbor(-1)||k<=0||!studyIndex.has(j))return cross(-1)
 }
 let h=all?line[dir>0?line.length-1:0]:line[k+dir]
 if(h!=null)select(h)
 else if(!all&&(!auto||dir>0&&hasNextVariation()))cross(dir)
 if(id('play').disabled)pause()
}
function play(){if(auto)return pause();if(id('play').disabled)return;id('play').innerHTML=icon('pause');auto=setInterval(()=>step(1),pref.speed)}


act('first',()=>{pause();step(-1,true)});act('last',()=>{pause();step(1,true)});act('before',()=>{pause();step(-1)});act('after',()=>{pause();step(1)});act('play',play)
act('prev',()=>goto(page-1));act('next',()=>goto(page+1))
id('range').oninput=e=>goto(+e.target.value-1)
act('page',()=>{openBox('쪽 이동','<form class="row"><input type="number" min="1" max="'+P.length+'" value="'+(page+1)+'" required><button class="solid">이동</button></form><p>전자책을 문단과 도해 기준으로 나눈 미리보기 50쪽입니다.</p>');$('#panel input').select();$('#panel form').onsubmit=e=>{e.preventDefault();goto(+$('#panel input').value-1)}})
function map(x){return flipped?63-x:x}
function squares(){
 let a=pos.a,king=check(pos)?pos.a.indexOf(pos.ply%2?'k':'K'):-1,L=selection!=null?legal(pos).filter(m=>m.f==selection):[],last=custom.at(-1)?.u??N[j]?.u
 board.innerHTML=Array.from({length:64},(_,h)=>{
 let x=map(h),label=sq(x),p=a[x],dark=(h+(h>>3))%2
 let cls='cell'+(x===king?' checked':'')+(dark?' dark':'')+(last?.slice(0,2).includes(x)?' last':'')+(x===selection?' sel':'')+(L.some(m=>m.t==x)?p?' cap':' target':'')
 return '<div role="button" aria-label="'+label+' '+p+'" class="'+cls+'" data-x="'+x+'">'+(h%8?'':'<i class="rank">'+label[1]+'</i>')+(h<56?'':'<i class="file">'+label[0]+'</i>')+(p?piece(p):'')+'</div>'
 }).join('')+'<svg id="arrows" viewBox="0 0 800 800"></svg>'
 overlay()
}
const brushes=['#15781b','#882020','#003088','#e68f00']
function colorOf(e){return +!!(e.shiftKey||e.ctrlKey)+2*!!(e.altKey||e.metaKey||e.getModifierState?.('AltGraph'))}
function snapped(e,a,x){
 if(x==null||x===a.x||!a.snap)return x
 let r=board.getBoundingClientRect(),best=x,distance=Infinity
 for(let t=0;t<64;t++){
  if(t===a.x)continue
  let dx=Math.abs(t%8-a.x%8),dy=Math.abs((t>>3)-(a.x>>3))
  if(dx&&dy&&dx!==dy&&dx*dy!==2)continue
  let s=map(t),d=(e.clientX-r.left-(s%8+.5)*r.width/8)**2+(e.clientY-r.top-((s>>3)+.5)*r.height/8)**2
  if(d<distance){distance=d;best=t}
 }
 return best
}
function overlay(extra=[]){
 let content=figIndex>=0&&B[figIndex].fig=='d1'?'<path d="M0 400H800" stroke="#b43724" stroke-width="7"/>':figIndex>=0&&B[figIndex].fig=='d2'?'<rect x="300" y="300" width="200" height="200" fill="none" stroke="#b43724" stroke-width="7"/><circle cx="400" cy="400" r="10" fill="#b43724"/>':''
 let marks=[...(analysis&&pref.suggest&&hint&&!shapes.length&&!extra.length?[hint]:[]),...shapes,...extra]
 for(let m of marks){
  let [a,b,c]=m,x=map(a)%8*100+50,y=(map(a)>>3)*100+50,u=map(b)%8*100+50,v=(map(b)>>3)*100+50
  let len=Math.hypot(u-x,v-y),angle=Math.atan2(v-y,u-x)*180/Math.PI
  let live=extra.includes(m),engine=m===hint,opacity=engine?.45:live?.86:.82
  let color=brushes[c],w=(live?13.2:engine?18:15.6),tip=len-(marks.some(o=>o!==m&&o[1]===b&&o[0]!==b)?15.6:0),shaft=tip-3*w
  content+='<g transform="translate('+x+' '+y+') rotate('+angle+')" opacity="'+opacity+'">'+(a===b?
   '<circle r="46.8" stroke="'+color+'" stroke-width="'+(live?4.7:6.25)+'" fill="none"/>':
   '<path fill="'+color+'" d="M0 '+(-w/2)+'H'+shaft+'V'+(-2*w)+'L'+tip+' 0 '+shaft+' '+(2*w)+'V'+(w/2)+'H0Z"/>')+'</g>'
 }
 id('arrows').innerHTML=content;id('clear').hidden=!shapes.length
}
function drawingMode(on){drawing=on;id('draw').classList.toggle('on',on)}
act('draw',()=>{drawingMode(!drawing);if(drawing)toast('원이나 화살표를 한 번 그립니다. 우클릭으로도 그릴 수 있습니다.')})
act('clear',()=>{shapes=[];drawingMode(false);selection=null;squares()})
board.oncontextmenu=e=>e.preventDefault()
board.onpointerdown=e=>{
 let x=at(e);if(x==null||start||e.button===1)return
 pause();e.preventDefault();board.setPointerCapture(e.pointerId)
 start={x,draw:drawing||e.button===2||e.shiftKey,cx:e.clientX,cy:e.clientY,old:selection,c:colorOf(e),snap:pref.snap}
 if(start.draw){selection=null;squares();overlay([[x,x,start.c]]);return}
 shapes=[];overlay()
 if(own(pos.a[x],!(pos.ply%2))){selection=x;squares()}
}
function drawEnd(a,x){
 drawingMode(false)
 let i=shapes.findIndex(s=>s[0]===a.x&&s[1]===x),old=i>=0?shapes.splice(i,1)[0]:null
 if(!old||old[2]!==a.c)shapes.push([a.x,x,a.c])
 overlay()
}


function paint(){
 squares()
 let w=!(pos.ply%2),both=pos.a.includes('K')&&pos.a.includes('k'),end=both&&!legal(pos).length
 id('turn').textContent=!both?'개념도':end?check(pos)?'체크메이트':'스테일메이트':(w?'백':'흑')+' 차례'+(check(pos)?' · 체크':'')
 id('turn').className='flex'+(w?'':' black')
 id('current').textContent=custom.length?'직접 두기 · '+custom.at(-1).san:figIndex>=0?B[figIndex].name:N[j]?.san?number(pos.ply-1)+' '+N[j].san:N[j]?.r||'시작 위치'
 let line=path(),k=line.indexOf(j)
 id('first').disabled=!custom.length&&k<1
 id('before').disabled=!custom.length&&k<1&&page===0
 id('before').title=!custom.length&&(k<=1||studies[studyIndex.get(j)]?.ids[0]===j)?'이전 기보 또는 이전 쪽 (←)':'이전 수 (←)'
 id('last').disabled=custom.length>0||k>=line.length-1
 id('play').disabled=custom.length>0||(k>=line.length-1&&!hasNextVariation())
 id('after').disabled=custom.length>0||(k>=line.length-1&&page>=P.length-1&&!neighbor(1))
 id('after').title=hasNextVariation()?'다음 변화수 (→)':k>=line.length-1?'다음 기보 또는 다음 쪽 (→)':'다음 수 (→)'
 document.body.style.setProperty('--rows',pref.pvCount)
 document.body.classList.toggle('analyzing',analysis)
 id('undo').hidden=!custom.length
 let strip=id('strip')
 strip.innerHTML=custom.length?custom.map(o=>'<span class="chip">'+o.san+'</span>').join(''):line.slice(1).map((n,i)=>{
 let ply=pos.ply-k+i
 return '<button data-step="'+n+'" class="chip '+(j===n?'on':'')+'">'+(ply%2&&i?'':'<small>'+number(ply)+'</small>')+N[n].san+'</button>'
 }).join('')
 fitRow(strip,custom.length?custom.length-1:Math.max(0,k-1))
 analyze(both&&!end)
}
id('strip').onclick=e=>{
 if(e.target.closest('.moreMoves'))return expandMoves(id('strip'))
 let btn=e.target.closest('[data-step]');if(btn){pause();select(+btn.dataset.step)}
}
act('flip',()=>{flipped=!flipped;squares();id('evalbar').classList.toggle('reverse',flipped);save()});act('undo',()=>select(j,false,figIndex))
function at(e){let r=board.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*8/r.width),y=Math.floor((e.clientY-r.top)*8/r.height);return x<0||x>7||y<0||y>7?null:map(y*8+x)}

board.onpointermove=e=>{
 if(!start)return
 let x=at(e)
 if(start.draw){if(x==null)start.snap=false;overlay(x==null?[]:[[start.x,snapped(e,start,x),start.c]]);return}
 if(start.x!=selection||Math.hypot(e.clientX-start.cx,e.clientY-start.cy)<5)return
 if(!ghost){let original=board.querySelector('[data-x="'+selection+'"] svg');if(!original)return
 ghost=original.cloneNode(true);original.style.opacity=.25;document.body.append(ghost);ghost.setAttribute('class','ghost');ghost.style.width=ghost.style.height=board.offsetWidth/8+'px'}
 ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px'
}
board.onpointercancel=()=>{start=null;ghost?.remove();ghost=null;squares()}
board.onpointerup=e=>{
 if(!start)return
 let x=at(e),a=start;start=null;ghost?.remove();ghost=null
 if(x==null)return squares()
 if(a.draw)return drawEnd(a,snapped(e,a,x))
 if(!pos.a.includes('K')||!pos.a.includes('k')){selection=null;squares();return toast('기물 배치를 설명하는 도해입니다.')}
 if(selection!=null&&x!=selection){
 let L=legal(pos),ms=L.filter(m=>m.f==selection&&m.t==x)
 function make(m){let san=number(pos.ply)+notation(pos,m,L);pos=after(pos,m);custom.push({s:pos,san,u:[m.f,m.t]});selection=null;shapes=[];paint()}
 if(ms.length>1){openBox('승진할 기물 선택',ms.map(m=>'<button class="prom">'+piece(pos.ply%2?m.u.toLowerCase():m.u)+'</button>').join(''));panel.querySelectorAll('button').forEach((el,i)=>el.onclick=()=>{dlg.close();make(ms[i])});return}
 if(ms.length)return make(ms[0])
 }
 if(a.old===x||!own(pos.a[x],!(pos.ply%2)))selection=null
 squares()
}
act('copy',async()=>{let f=fen(pos)
 try{await navigator.clipboard.writeText(f);toast('FEN을 복사했습니다.')}catch{openBox('FEN 복사','<input readonly>');$('#panel input').value=f;$('#panel input').select()}})
function entry(t,i,c=''){return '<button data-i="'+i+'" class="entry '+c+(B[i].p==page?' on':'')+'"><span>'+escapeText(t)+'</span><small>'+(B[i].p+1)+'쪽</small></button>'}
panel.addEventListener('click',e=>{let a=e.target.closest('[data-i]');if(a)jump(+a.dataset.i)})
function toc(){
 openBox('목차','<div class="row"><button id="chap" class="on">본문</button><button id="diags">도해 18개</button></div><div id="entries"></div>')
 function tab(d){id('chap').classList.toggle('on',!d);id('diags').classList.toggle('on',d)
 id('entries').innerHTML=d?B.map((b,i)=>b.fig?entry(txt(b)||'무번호 도해',i):'').join(''):T.map(([t,i,z])=>entry(t,i,z?'sub':'')).join('')}
 tab(false);act('chap',()=>tab(false));act('diags',()=>tab(true))
}
act('toc',toc);act('crumb',toc)
act('search',()=>{
 openBox('본문 검색','<input id="query" placeholder="예: 전개, 중앙, 4.Bc4" type="search"><div id="hits"></div>')
 let q=id('query');q.focus();q.oninput=()=>{let v=q.value.trim().toLowerCase(),list=[]
 if(v)B.forEach((b,i)=>{let s=txt(b),k=s.toLowerCase().indexOf(v);if(k>=0)list.push(entry((k>22?'…':'')+s.slice(Math.max(0,k-22),k+v.length+45),i,'sub'))})
 id('hits').innerHTML=v?'<p>검색 결과 '+list.length+'개</p>'+list.join(''):''}
})
act('mark',()=>{if(pref.marks[page])delete pref.marks[page];else pref.marks[page]=true;mark();save();toast(pref.marks[page]?'책갈피를 추가했습니다.':'책갈피를 해제했습니다.')})
act('library',()=>{
 let items=[...new Set([...Object.keys(pref.marks),...Object.keys(pref.notes)])].sort((a,b)=>a-b)
 openBox('책갈피 · 메모','<div class="row"><b>'+(page+1)+'쪽 메모</b><button class="solid" id="noteSave">저장</button></div><textarea rows="4" placeholder="이 쪽에서 기억할 내용을 적어 보세요."></textarea><hr>'+ (items.map(p=>entry((pref.marks[p]?'책갈피 · ':'')+(pref.notes[p]||P[p][1]),P[p][0])).join('')||'<p>저장한 책갈피와 메모가 여기에 표시됩니다.</p>'))
 let ta=$('textarea');ta.value=pref.notes[page]||'';act('noteSave',()=>{if(ta.value.trim())pref.notes[page]=ta.value.trim();else delete pref.notes[page];save();dlg.close();toast('메모를 반영했습니다.')})
})
act('settings',()=>{
 openBox('읽기 설정','<div class="row">글자 크기<div class="flex"><button id="less">−</button><span id="size"></span><button id="plus">＋</button></div></div>'+[['serif','본문 글꼴','고딕','명조'],['night','화면','밝게','어둡게'],['blue','체스판','리체스 브라운','블루'],['snap','화살표 방향 보정','끄기','켜기']].map(([k,t,a,b])=>'<label class="row">'+t+'<select id="'+k+'"><option>'+a+'</option><option>'+b+'</option></select></label>').join('')+'<label class="row">자동 재생 간격<select id="speed"><option value="800">0.8초</option><option value="1600">1.6초</option><option value="3000">3초</option></select></label><hr><p>← → 수 이동 · 스페이스바 재생 및 정지 · F 보드 뒤집기 · Page Up / Down 쪽 이동</p><p>초록색 기보와 도해를 누르면 체스판이 바뀝니다. 기보 양 끝에서는 방향키로 다음 기보나 이전 기보로 이동합니다.</p><p>우클릭하면 원, 우클릭한 채 끌면 화살표가 그려집니다. Shift 또는 Ctrl은 빨강, Alt는 파랑, 두 가지를 함께 누르면 노랑입니다. 같은 표시를 반복하면 하나만 지워지고 좌클릭하면 모두 지워집니다.</p><p>읽던 쪽과 메모는 이 브라우저에 저장됩니다. 같은 브라우저에서 같은 파일을 열면 이어서 읽을 수 있습니다.</p><p>기물은 <a href="https://github.com/lichess-org/lila/tree/master/public/piece/cburnett" target="_blank" rel="noopener">Cburnett</a> © Colin M. L. Burnett (GPL v2+)입니다. <a href="https://github.com/nmrugg/stockfish.js/tree/v16.0.0" target="_blank" rel="noopener">Stockfish.js 16</a>은 GPL v3로 제공되며 이 파일에 맞게 WASM 로딩을 수정했습니다. <button id="license">라이선스 보기</button></p>')
 act('license',()=>{openBox('GNU GPL v3','<pre style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>');$('#panel pre').textContent=id('gpl').textContent})
 for(let k of ['serif','night','blue','snap']){id(k).selectedIndex=+!!pref[k];id(k).onchange=()=>{pref[k]=!!id(k).selectedIndex;style();save()}}
 id('speed').value=pref.speed;id('speed').onchange=()=>{pref.speed=+id('speed').value;save()}
 let size=parseFloat(getComputedStyle(article).fontSize);id('size').textContent=size+'px'
 function resize(d){pref.size=size=Math.min(27,Math.max(14,size+d));style();save();id('size').textContent=size+'px'}
 act('less',()=>resize(-1));act('plus',()=>resize(1))
})
document.onkeydown=e=>{
 if(dlg.open||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('textarea,input:not([type=range])'))return
 let fn={ArrowLeft:'before',ArrowRight:'after',PageDown:'next',PageUp:'prev',f:'flip',F:'flip',' ':'play',Escape:custom.length?'undo':'clear','/':'search'}[e.key]
 if(fn){e.preventDefault();id(fn).click()}
}
let hint=null,engineURL,engineWait,lines=[],best='',refresh,serial=0
function fen(s){
 return [pack(s),s.ply%2?'b':'w',[...'KQkq'].filter((c,i)=>s.rights&(1<<i)).join('')||'-',s.ep<0?'-':sq(s.ep),0,1+(s.ply>>1)].join(' ')
}
function engineSettings(){
 let depths=[6,8,10,12,14,16,18,20,24,30]
 openBox('Stockfish 16 설정','<div class="row"><b>엔진 레벨</b><b id="level"></b></div><input aria-label="엔진 레벨" type="range" min="0" max="20" step="1" id="skill"><div class="row"><small>최소 레벨</small><small>최대 레벨</small></div>'+
 '<label class="row">분석 깊이<select id="depth">'+depths.map(d=>'<option value="'+d+'">'+d+'</option>').join('')+'</select></label>'+
 '<label class="row">후보 수<select id="pvCount">'+[1,2,3].map(d=>'<option value="'+d+'">'+d+'개</option>').join('')+'</select></label>'+
 '<label class="row">추천 수 화살표<input type="checkbox" id="suggest" style="width:auto"></label>'+
 '<p>평가는 백 기준입니다. 레벨을 낮추면 엔진이 분석을 마친 뒤 최선수와 다른 수를 추천할 수 있습니다. 깊이를 높일수록 더 오래 계산합니다.</p><p>Stockfish 16 · 클래식 평가 · 단일 스레드<br>인터넷 연결 없이 기기에서 분석합니다.</p><button id="applyEngine" class="solid" style="width:100%">적용</button>')
 for(let k of ['skill','depth','pvCount'])id(k).value=pref[k]
 id('suggest').checked=pref.suggest
 id('skill').oninput=()=>id('level').textContent=id('skill').value+' / 20'
 id('skill').oninput()
 act('applyEngine',()=>{for(let k of ['skill','depth','pvCount'])pref[k]=+id(k).value
 pref.suggest=id('suggest').checked;dlg.close();save();paint()})
}
function variation(s,uci){
 let moves=[]
 for(let token of uci.slice(0,16)){
  let L=legal(s),m=L.find(m=>sq(m.f)+sq(m.t)+m.u.toLowerCase()===token)
  if(!m)break
  let san=notation(s,m,L),full=number(s.ply)+san
  moves.push({san,full,title:!moves.length||s.ply%2===0?full:san,m})
  s=after(s,m)
 }
 return moves
}
// Only expose complete moves in a row. The expanded view uses the same move snapshot.
function fitRow(container,active=0){
 if(!container.clientWidth)return
 container._focus=active
 let more=container.querySelector('.moreMoves')
 const moves=Array.from(container.children).filter(el=>el!==more)
 if(more)more.hidden=true
 for(let el of moves)el.hidden=false
 let width=container.clientWidth-2
 let sizes=moves.map(el=>el.getBoundingClientRect().width+1)
 if(sizes.reduce((a,b)=>a+b,0)<=width)return
 let i=Math.max(0,Math.min(active,moves.length-1)),l=i,r=i
 let room=width-28-sizes[i]
 while(l>0||r<moves.length-1){
  let left=l>0&&sizes[l-1]<=room,right=r+1<moves.length&&sizes[r+1]<=room
  if(!left&&!right)break
  if(left&&(!right||i-l<=r-i))room-=sizes[--l]
  else room-=sizes[++r]
 }
 moves.forEach((el,k)=>el.hidden=k<l||k>r)
 if(!more){
  more=document.createElement('button');more.className='moreMoves';more.textContent='…'
  more.title='전체 수순 보기';more.setAttribute('aria-label',more.title);container.append(more)
 }
 more.hidden=false
}
function expandMoves(container){
 const variation=container._row
 openBox(variation?'엔진 수순  '+variation.score:'전체 기보','<div class="expanded"></div>')
 let box=panel.querySelector('.expanded')
 for(let child of container.children){
  if(child.classList.contains('moreMoves'))continue
  let b=child.cloneNode(true);b.hidden=false
  if(variation)b.onclick=()=>{dlg.close();playThrough(variation,+b.dataset.ply)}
  else if(b.dataset.step)b.onclick=()=>{dlg.close();select(+b.dataset.step)}
  box.append(b)
 }
}
const sfResult=id('result'),evalCache=new Map()
let shown=[],displayKey='',activeSearch='',pressed=null,workerIdle=false
function fitVisible(){
 fitRow(id('strip'),id('strip')._focus||0)
 for(let row of sfResult.querySelectorAll('.pv>div'))fitRow(row)
}
new ResizeObserver(fitVisible).observe(id('station'))
document.fonts.ready.then(fitVisible)
function showAdvice(m){
 hint=m?[m.f,m.t,2]:null;overlay()
}
function meter(row){
 if(!row)return
 let share=row.mate?(row.value>0?100:0):100/(1+Math.exp(-row.value/275))
 id('evalFill').style.height=share+'%'
 id('evalbar').title='백 기준 '+row.score
}
function ensureRows(){
 if(sfResult.children.length===pref.pvCount&&sfResult.firstChild?.className==='pv')return
 sfResult.innerHTML='<div class="pv"><strong>–</strong><div></div></div>'.repeat(pref.pvCount)
}
// Keep the buttons themselves in place, including when a deeper search changes the PV.
function drawRow(i,row,waiting){
 const el=sfResult.children[i],box=el.lastElementChild
 el.toggleAttribute('data-wait',waiting)
 box._row=waiting?null:row
 if(!row){
  if(!box.children.length){box.textContent='분석 중…';el.firstElementChild.textContent='–'}
  else el.firstElementChild.textContent='이전'
  for(let btn of box.children)btn.disabled=true
  return
 }
 if(!box.children.length)box.textContent=''
 el.firstElementChild.textContent=row.score
 let more=box.querySelector('.moreMoves')
 let buttons=[...box.querySelectorAll('[data-ply]')]
 row.moves.forEach((a,k)=>{
  let b=buttons[k]
  if(!b){b=document.createElement('button');b.dataset.line=i;b.dataset.ply=k;box.insertBefore(b,more)}
  b.disabled=waiting
  if(b.textContent!==a.title)b.textContent=a.title
  b.title=a.full
 })
 for(let b of buttons.slice(row.moves.length))b.remove()
 if(more)more.disabled=waiting
 fitRow(box)
}
function paintLines(rows,finished,interim=false){
 ensureRows()
 shown=rows;displayKey=fen(pos)
 let top=rows[0]
 meter(top)
 let move=(finished&&variation(pos,[finished])[0])||top?.moves[0]
 showAdvice(move?.m)
 id('suggestion').textContent=move?'추천 수 '+move.full:(sfResult.querySelector('[data-ply]')?'이전 분석 · 갱신 중':'분석 중…')
 id('meta').textContent=interim?'계산 중':'깊이 '+top.depth+' / '+pref.depth
 for(let i=0;i<pref.pvCount;i++)drawRow(i,rows[i],!rows[i])
}
function showLines(done=false){
 clearTimeout(refresh);refresh=null
 if(!analysis||!lines[0]||pressed)return
 if(!done&&(lines.length<currentCount||Array.from({length:currentCount},(_,i)=>lines[i]).some(r=>!r||r.depth<Math.min(5,pref.depth))))return
 let snapshot=lines.slice(0,currentCount)
 paintLines(snapshot,best)
 if(done)for(let i=currentCount;i<pref.pvCount;i++){
  let el=sfResult.children[i];el.firstElementChild.textContent='–';el.lastElementChild.textContent='다른 합법 수 없음'
 }
 evalCache.set(activeSearch,{rows:snapshot,best})
 if(evalCache.size>90)evalCache.delete(evalCache.keys().next().value)
}
function tailFor(s){
 // A clicked line predicts the next moves immediately, even before the next search returns.
 if(!shown.length||!displayKey)return null
 let [f,turn,rights,ep,,move]=displayKey.split(' ')
 let ply=(Number(move)-1)*2+(turn==='b'?1:0)
 if(s.ply<=ply)return null
 let base=setup(f,ply,[...'KQkq'].reduce((v,k,i)=>v+(rights.includes(k)?1<<i:0),0),ep==='-'?-1:idx(ep))
 for(let row of shown){
  let count=s.ply-ply
  if(!row||count>=row.moves.length)continue
  let t=base
  for(let v of row.moves.slice(0,count))t=after(t,v.m)
  if(fen(t)!==fen(s))continue
  let moves=row.moves.slice(count)
  moves[0]={...moves[0],title:moves[0].full}
  return {...row,moves,depth:Math.max(0,row.depth-count)}
 }
 return null
}
let currentCount=0
function analyze(valid){
 let version=++serial
 clearTimeout(engineWait);clearTimeout(refresh);refresh=null;pressed=null
 if(!workerIdle){worker?.terminate();worker=null}
 lines=[];best=''
 id('toggle').classList.toggle('enabled',analysis)
 id('toggle').setAttribute('aria-pressed',String(analysis))
 id('levelLabel').textContent=analysis?'레벨 '+pref.skill:''
 id('evalbar').hidden=!analysis||!valid
 id('evalbar').classList.toggle('reverse',flipped)
 if(!analysis||!valid){
  id('meta').textContent=id('suggestion').textContent=''
  sfResult.innerHTML=analysis?'<div class="engineMessage">이 위치에서는 분석할 수 없습니다.</div>':''
  shown=[];displayKey='';showAdvice(null)
  id('evalFill').style.height='50%'
  if(!analysis){worker?.terminate();worker=null;workerIdle=false}
  return
 }
 const f=fen(pos)
 activeSearch=[f,pref.skill,pref.depth,pref.pvCount].join('|')
 currentCount=Math.min(pref.pvCount,legal(pos).length)
 let cached=evalCache.get(activeSearch)
 if(cached){
  lines=cached.rows.slice();best=cached.best;showLines(!!best)
  if(best)return
 }else{
  let tail=tailFor(pos)
  paintLines(tail?[tail]:[],null,true)
 }
 const fail=()=>{
  if(version!==serial)return
  worker?.terminate();worker=null;workerIdle=false
  id('meta').textContent='';id('suggestion').textContent='분석 오류'
  sfResult.innerHTML='<div class="engineMessage">분석을 시작할 수 없습니다. Stockfish를 다시 켜 주세요.</div>'
  showAdvice(null)
 }
 engineWait=setTimeout(()=>{
  try{
   engineURL??='engine.js'
   let warm=!!worker&&workerIdle
   let w=worker=warm?worker:new Worker(engineURL)
   workerIdle=false
   w.onerror=fail
   function configure(){
    for(let c of ['setoption name Use NNUE value false','setoption name Skill Level value '+pref.skill,'setoption name MultiPV value '+pref.pvCount,'isready'])w.postMessage(c)
   }
   w.onmessage=e=>{
    if(version!==serial)return
    let l=String(e.data)
    if(l==='uciok')configure()
    else if(l==='readyok'){
     w.postMessage('position fen '+f);w.postMessage('go depth '+pref.depth)
    }else if(l.startsWith('bestmove ')){
     best=l.split(' ')[1];workerIdle=true;showLines(true)
    }else{
     let m=/^info depth (\d+).*? multipv (\d+) score (cp|mate) (-?\d+) .*?pv (.+)/.exec(l)
     if(!m||+m[2]>currentCount)return
     let value=Number(m[4])*(pos.ply%2?-1:1),mate=m[3]==='mate'
     let score=mate?(value<0?'−':'')+'#'+Math.abs(value):(value>0?'+':'')+(value/100).toFixed(2)
     let moves=variation(pos,m[5].trim().split(/\s+/))
     if(!moves.length||lines[+m[2]-1]?.depth>+m[1])return
     lines[+m[2]-1]={value,score,mate,depth:+m[1],moves}
     if(!refresh)refresh=setTimeout(()=>showLines(false),70)
    }
   }
   if(warm)configure();else w.postMessage('uci')
  }catch{fail()}
 },workerIdle?0:28)
}
sfResult.onpointerdown=e=>{
 let b=e.target.closest('button')
 if(b&&!b.disabled)pressed=b
}
function releaseClick(){
 if(!pressed)return
 pressed=null
 if(analysis&&lines[0])showLines(!!best)
}
window.addEventListener('pointerup',()=>{if(pressed)setTimeout(releaseClick,0)})
window.addEventListener('pointercancel',releaseClick)
sfResult.onclick=e=>{
 let b=e.target.closest('button')
 if(!b||b.disabled)return
 let box=b.parentElement,row=box._row
 pressed=null
 if(!row)return
 if(b.classList.contains('moreMoves')){expandMoves(box);showLines(!!best);return}
 playThrough(row,+b.dataset.ply)
}


act('engineSettings',engineSettings)
act('toggle',()=>{analysis=!analysis;paint()})
function playThrough(row,ply){
 if(!row||!row.moves[ply])return
 let next=pos,add=[]
 for(let {m,full} of row.moves.slice(0,ply+1)){
  if(!legal(next).some(a=>a.f===m.f&&a.t===m.t&&a.u===m.u))return
  next=after(next,m)
  add.push({s:next,san:full,u:[m.f,m.t]})
 }
 pause()
 pos=next;custom.push(...add)
 selection=null;shapes=[];paint()
}


let timer;id('read').onscroll=()=>{clearTimeout(timer);timer=setTimeout(save,120)}
window.addEventListener('pagehide',save)
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();save()}})
style();render(pref.p);choice=pref.choice||{};select(pref.j,false,pref.figIndex??-1)
function resume(){
 id('read').scrollTop=pref.scroll||0
 if(!restored&&article.querySelector('.active')?.getBoundingClientRect().bottom>id('read').getBoundingClientRect().bottom)article.querySelector('.active').scrollIntoView({block:'center'})
 starting=false;save()
}
const pending=Array.from(article.querySelectorAll('img')).filter(im=>!im.complete)
if(!pending.length)resume()
else Promise.allSettled(pending.map(im=>im.decode())).then(()=>{if(page===pref.p&&j===pref.j)resume();else{starting=false;save()}})

;(function(){
 const repo='perorwn/chess-book-viewer-sync',base='https://api.github.com/repos/'+repo,resource=base+'/contents/progress.json'
 const json=JSON.stringify,enc=new TextEncoder(),dec=new TextDecoder()
 const readLocal=k=>{try{return localStorage.getItem('cbv.'+k)}catch{return null}}
 const put=(k,v)=>localStorage.setItem('cbv.'+k,v)
 const to64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)}
 const from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 async function seal(value,name){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(name)},window.readerKey,enc.encode(json(value)))
  return to64(new Uint8Array([...iv,...new Uint8Array(bytes)]))
 }
 async function unseal(s,name){
  const bytes=from64(s)
  return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:enc.encode(name)},window.readerKey,bytes.subarray(12))))
 }
 const cloud=id('cloud'),el=id('read'),groups=['marks','notes']
 const ratio=()=>Math.round(el.scrollTop/Math.max(1,el.scrollHeight-el.clientHeight)*10000)
 const spot=()=>({page,j,figIndex,y:ratio()})
 const snapshot=()=>({spot:spot(),marks:{...pref.marks},notes:{...pref.notes}})
 let doc=JSON.parse(readLocal('changes')||'null')||{spot:{v:spot(),t:0},marks:{},notes:{}}
 let prev=snapshot(),applying=false,token='',busy=false,queue=false,wait,dirty=false,epoch=0,status='이 기기에만 저장 중'
 function report(msg,flag){
  status=msg;cloud.title='기기 동기화 · '+msg
  if(flag)cloud.dataset.state=flag;else delete cloud.dataset.state
  if(id('syncStatus'))id('syncStatus').textContent=msg
 }
 const remember=()=>put('changes',json(doc))
 function plan(ms=2000){
  if(!token)return
  clearTimeout(wait);wait=setTimeout(sync,ms)
 }
 window.recordReading=()=>{
  if(applying||starting)return
  const cur=snapshot(),now=Date.now()
  let changed=false
  if(json(cur.spot)!==json(prev.spot)){doc.spot={v:cur.spot,t:now};changed=true}
  for(const g of groups)for(const k of new Set([...Object.keys(cur[g]),...Object.keys(prev[g])])){
   if(cur[g][k]!==prev[g][k]){doc[g][k]={v:cur[g][k]??null,t:now};changed=true}
  }
  prev=cur
  if(changed){remember();dirty=true;if(token)report('저장 대기 중','busy');plan()}
 }
 function combine(remote){
  if(!remote)return true
  let upload=false
  for(const g of groups)for(const k of new Set([...Object.keys(doc[g]),...Object.keys(remote[g])])){
   const a=doc[g][k],b=remote[g][k]
   if(!b||a&&a.t>b.t){upload=true;continue}
   if(b.v===null)delete pref[g][k];else pref[g][k]=b.v
   doc[g][k]=b
  }
  applying=true
  try{
   if(remote.spot.t>=doc.spot.t){
    const s=remote.spot.v
    if(json(doc.spot.v)!==json(s)&&P[s.page]&&(s.j===-1||N[s.j])){
     pause();render(s.page);choice={};select(s.j,false,s.figIndex)
     const restoreScroll=()=>{el.scrollTop=s.y/10000*Math.max(0,el.scrollHeight-el.clientHeight);prev=snapshot();save()}
     restoreScroll()
     const images=Array.from(article.querySelectorAll('img')).filter(im=>!im.complete)
     if(images.length)Promise.allSettled(images.map(im=>im.decode())).then(()=>{
      if(doc.spot.v===s){applying=true;try{restoreScroll()}finally{applying=false}}
     })
    }
    doc.spot=remote.spot
   }else upload=true
   mark();prev=snapshot();save();remember()
  }finally{applying=false}
  return upload
 }
 async function request(url,body){
  const ac=new AbortController(),timeout=setTimeout(()=>ac.abort(),15000)
  try{
   const response=await fetch(url,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json',...(body?{'Content-Type':'application/json'}:{})},method:body?'PUT':'GET',body:body?json(body):undefined,cache:'no-store',redirect:'error',signal:ac.signal,keepalive:!!body&&json(body).length<60000})
   if(response.status===404&&url===resource&&!body)return null
   if(!response.ok)throw Error(String(response.status))
   return await response.json()
  }finally{clearTimeout(timeout)}
 }
 async function sync(){
  if(!token)return
  if(busy){queue=true;return}
  if(starting||dlg.open&&!id('syncStatus')||custom.length||auto){plan(3000);return}
  busy=true;const session=epoch
  report('동기화 중…','busy')
  try{
   let meta=await request(base)
   if(session!==epoch)return
   if(meta.private!==true||meta.full_name!==repo)throw Error('private')
   if(meta.permissions?.push===false)throw Error('403')
   const file=await request(resource)
   const remote=file?await unseal(JSON.parse(dec.decode(from64(file.content))).data,'progress'):null
   if(session!==epoch)return
   if(dlg.open&&!id('syncStatus')||custom.length||auto){plan(3000);return}
   if(combine(remote)){
    if(!doc.spot.t){doc.spot.t=Date.now();remember()}
    const version=json(doc)
    const content=btoa(json({data:await seal(doc,'progress')}))
    if(session!==epoch)return
    await request(resource,{message:'Sync reader progress',content,sha:file?.sha})
    if(session!==epoch)return
    if(json(doc)!==version){queue=true;return}
   }
   dirty=false
   report('동기화 완료 · '+new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'}),'ok')
  }catch(e){
   if(session!==epoch)return
   if(['409','422'].includes(e.message)){report('기록을 다시 확인하고 있습니다.','busy');plan(3500)}
   else report(e.message==='private'?'저장소가 비공개인지 확인하세요. 저장을 중단했습니다.':['401','403','404'].includes(e.message)?'토큰 만료일과 저장소 읽기·쓰기 권한을 확인하세요.':'동기화 실패 · 이 기기에 저장했습니다. 잠시 후 다시 시도하세요.','error')
  }finally{busy=false;if(queue){queue=false;plan(700)}}
 }
 function disconnect(){
  epoch++;token='';clearTimeout(wait);localStorage.removeItem('cbv.token');report('이 기기에만 저장 중')
 }
 function dialog(){
  openBox('기기 동기화','<div id="syncBox"><div id="syncStatus"></div><p>읽던 쪽과 수, 책갈피, 메모를 비공개 저장소에 동기화합니다. 화면과 엔진 설정은 기기별로 유지합니다.</p>'+
   (token?'<button class="go" id="syncNow">지금 동기화</button><button id="disconnect">이 기기 연결 해제</button>':
    '<a href="https://github.com/settings/personal-access-tokens/new?name=Chess+Book+Viewer+Sync&amp;contents=write" target="_blank" rel="noreferrer">GitHub에서 전용 토큰 만들기 ↗</a><p>Only select repositories에서 <b>chess-book-viewer-sync</b>만 선택하고 Contents를 <b>Read and write</b>로 지정하세요. 개인 기기에서만 연결하세요.</p><input type="password" id="syncToken" placeholder="Fine-grained 토큰" autocomplete="off" spellcheck="false" autocapitalize="none"><button class="go" id="connect">연결하고 동기화</button>')+
   '<hr><button id="forget">연결 해제 후 서재 잠그기</button></div>')
  id('syncStatus').textContent=status
  if(token){act('syncNow',sync);act('disconnect',()=>{disconnect();dialog()})}
  else act('connect',async()=>{
   const value=id('syncToken').value.trim()
   if(!/^github_pat_[A-Za-z0-9_]{20,}$/.test(value))return report('Fine-grained 토큰을 입력해 주세요.','error')
   try{
    const stored=await seal(value,'token')
    put('token',stored);token=value;epoch++;dialog();sync()
   }catch{report('브라우저 저장 공간을 확인하세요.','error')}
  })
  act('forget',()=>{disconnect();localStorage.removeItem('cbv.access');location.reload()})
 }
 act('cloud',dialog)
 const stored=readLocal('token')
 if(stored)unseal(stored,'token').then(t=>{token=t;plan(50)}).catch(()=>report('토큰을 다시 연결해 주세요.','error'))
 document.addEventListener('visibilitychange',()=>{if(!document.hidden||dirty)sync()})
 window.addEventListener('focus',()=>plan(300))
 window.addEventListener('online',()=>plan(300))
 setInterval(()=>{if(!document.hidden&&token&&!busy)sync()},45000)
})()

