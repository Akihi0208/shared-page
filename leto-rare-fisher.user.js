// ==UserScript==
// @name         Leto 珍稀鱼自动钓鱼 · 惠惠版
// @namespace    silas.leto
// @version      0.5.1
// @description  普通鱼放跑，珍稀鱼自动收杆并续杆
// @match        http://*/*
// @match        https://*/*
// @grant        none
// @updateURL    https://raw.githubusercontent.com/Akihi0208/shared-page/main/leto-rare-fisher.user.js
// @downloadURL  https://raw.githubusercontent.com/Akihi0208/shared-page/main/leto-rare-fisher.user.js
// @run-at       document-idle
// ==/UserScript==
(()=>{'use strict';
if(!/leto/i.test(document.title||''))return;
const K='letoRareFisherV3',C=Object.assign({on:false,rare:true,roi:null,cast:null,spd:.72,green:.29,n:15},JSON.parse(localStorage.getItem(K)||'{}'));
const S=()=>localStorage.setItem(K,JSON.stringify(C));
let cv,run=false,raf=0,phase='wait',seen=0,px=null,pt=0,ss=[],gs=[],cs=[],rare=null,hit=false,count=0,timer=null,st,stat,log;
const med=a=>{if(!a.length)return 0;let b=[...a].sort((x,y)=>x-y),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2};
function canvas(){if(cv&&document.contains(cv))return cv;cv=[...document.querySelectorAll('canvas')].filter(c=>{let r=c.getBoundingClientRect();return r.width>300&&r.height>200}).sort((a,b)=>{let A=a.getBoundingClientRect(),B=b.getBoundingClientRect();return B.width*B.height-A.width*A.height})[0];return cv}
function status(x,g=false){st&&(st.textContent=x,st.style.color=g?'#246b38':'#5b382f')}
function L(x){if(!log)return;log.textContent=x+'\n'+log.textContent.split('\n').slice(0,4).join('\n')}
function panel(){
let d=document.createElement('div');d.id='rf';d.innerHTML=`<b>珍稀鱼自动钓鱼 v0.5</b><div id="rfs">正在找画布…</div><p><button id="go">开始</button> <button id="roi">框判定条</button> <button id="cast">记甩竿点</button> <button id="testcast">测试甩竿</button></p><label><input id="rare" type="checkbox"> 只钓珍稀</label><div id="rfn">珍稀：0 / ${C.n}</div><small>F8 暂停/继续</small><pre id="rfl"></pre>`;
let css=document.createElement('style');css.textContent=`#rf{position:fixed;right:12px;bottom:12px;z-index:2147483646;width:260px;padding:12px;border:1px solid #c9a99c;border-radius:12px;background:#fff8efee;color:#4b342d;box-shadow:0 8px 25px #0002;font:13px system-ui}#rf p{margin:8px 0}#rf button{padding:6px 8px;border:1px solid #c9a99c;border-radius:7px;background:#fffaf5}#rfs{margin:6px 0}#rfn{margin-top:7px;font-weight:700}#rfl{font-size:10px;max-height:65px;overflow:hidden;background:#0000000a;padding:5px;white-space:pre-wrap}`;
document.head.appendChild(css);document.body.appendChild(d);st=d.querySelector('#rfs');stat=d.querySelector('#rfn');log=d.querySelector('#rfl');
let go=d.querySelector('#go'),ra=d.querySelector('#rare');ra.checked=C.rare;
go.onclick=()=>{C.on=!C.on;S();sync()};ra.onchange=()=>{C.rare=ra.checked;S()};
d.querySelector('#roi').onclick=pickROI;d.querySelector('#cast').onclick=pickCast;d.querySelector('#testcast').onclick=()=>{if(!C.cast)return status('先记录甩竿点');fireCast();L('手动测试甩竿')};
window.addEventListener('keydown',e=>{if(e.key==='F8'){e.preventDefault();C.on=!C.on;S();sync()}},true);
d.ref=()=>go.textContent=C.on?'暂停':'开始';d.ref();
}
function reset(){seen=0;px=null;pt=0;ss=[];gs=[];cs=[];rare=null;hit=false}
function sync(){document.querySelector('#rf')?.ref?.();run=!!C.on;if(!run){cancelAnimationFrame(raf);clearTimeout(timer);timer=null;status('已暂停');return}if(!C.roi||!C.cast){C.on=false;S();document.querySelector('#rf')?.ref?.();status('先框判定条，再记录甩竿点');return}phase='wait';reset();status('运行中：等咬钩…',true);loop()}
function pickCast(){let c=canvas();if(!c)return status('没找到画布');status('点一下你平时甩竿的水面');let h=e=>{let r=c.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;C.cast={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};S();document.removeEventListener('click',h,true);status('甩竿点记住了',true);L('已记录甩竿点')};document.addEventListener('click',h,true)}
function pickROI(){let c=canvas();if(!c)return status('没找到画布');status('拖框，把整根判定条框进去');let a,o;
let mv=e=>{if(!a)return;let x=Math.min(a.x,e.clientX),y=Math.min(a.y,e.clientY),w=Math.abs(e.clientX-a.x),h=Math.abs(e.clientY-a.y);Object.assign(o.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})};
let up=e=>{if(!a)return;let r=c.getBoundingClientRect(),x1=Math.max(r.left,Math.min(a.x,e.clientX)),x2=Math.min(r.right,Math.max(a.x,e.clientX)),y1=Math.max(r.top,Math.min(a.y,e.clientY)),y2=Math.min(r.bottom,Math.max(a.y,e.clientY));if(x2-x1>80&&y2-y1>10){C.roi={x:(x1-r.left)/r.width,y:(y1-r.top)/r.height,w:(x2-x1)/r.width,h:(y2-y1)/r.height};S();status('判定条记住了',true);L('已保存判定条区域')}else status('框太小，再来一次');o.remove();document.removeEventListener('mousemove',mv,true);document.removeEventListener('mouseup',up,true);document.removeEventListener('mousedown',dn,true)};
let dn=e=>{let r=c.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;e.preventDefault();e.stopPropagation();a={x:e.clientX,y:e.clientY};o=document.createElement('div');Object.assign(o.style,{position:'fixed',zIndex:2147483647,border:'2px dashed #ff5f87',background:'#ff5f8718',pointerEvents:'none'});document.body.appendChild(o);mv(e);document.addEventListener('mousemove',mv,true);document.addEventListener('mouseup',up,true)};
document.addEventListener('mousedown',dn,true)}
function img(){let c=canvas(),R=C.roi,x=Math.round(R.x*c.width),y=Math.round(R.y*c.height),w=Math.max(2,Math.round(R.w*c.width)),h=Math.max(2,Math.round(R.h*c.height)),q;
try{q=c.getContext('2d',{willReadFrequently:true})}catch(e){}
if(q)return q.getImageData(x,y,w,h);
let gl;try{gl=c.getContext('webgl2')}catch(e){};if(!gl)try{gl=c.getContext('webgl')||c.getContext('experimental-webgl')}catch(e){}
if(!gl)throw Error('读不到游戏画布');let raw=new Uint8Array(w*h*4),gy=c.height-y-h;gl.readPixels(x,gy,w,h,gl.RGBA,gl.UNSIGNED_BYTE,raw);let out=new Uint8ClampedArray(raw.length),row=w*4;for(let yy=0;yy<h;yy++)out.set(raw.subarray((h-1-yy)*row,(h-yy)*row),yy*row);return new ImageData(out,w,h)}
function ana(I){let d=I.data,w=I.width,h=I.height,gc=new Uint16Array(w),pc=new Uint16Array(w),gv=new Float32Array(w);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=(y*w+x)*4,r=d[i],g=d[i+1],b=d[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);
let isGreen=g>65&&g>r*1.08&&g>b*1.04&&g-r>8;
if(isGreen){gc[x]++;gv[x]+=mx/255}
if(mx>150&&mx-mn<72&&r>125&&g>125&&b>105)pc[x]++}
let a=[];for(let x=0;x<w;x++)if(gc[x]>=Math.max(2,h*.12))a.push(x);if(a.length<Math.max(5,w*.025))return{on:false};
let x0=a[0],x1=a[a.length-1],span=x1-x0+1,best=0,p=-1;
for(let x=Math.max(0,x0-w*.55);x<=Math.min(w-1,x1+w*.55);x++)if(pc[x]>best){best=pc[x];p=x}
let colV=x=>gc[x]?gv[x]/gc[x]:0,avg=(lo,hi)=>{let sum=0,n=0;for(let x=Math.max(x0,lo);x<=Math.min(x1,hi);x++){let v=colV(x);if(v){sum+=v;n++}}return n?sum/n:0};
let edge=Math.max(2,Math.round(span*.18)),c0=x0+Math.round(span*.32),c1=x0+Math.round(span*.68);
let lv=avg(x0,x0+edge-1),cvv=avg(c0,c1),rv=avg(x1-edge+1,x1);
let shoulder=Math.min(cvv-lv,cvv-rv);
return{on:true,x0,x1,p:best>=Math.max(3,h*.18)?p:null,gr:span/w,w,shoulder,lv,cv:cvv,rv}}
function click(nx,ny){let c=canvas(),r=c.getBoundingClientRect(),x=r.left+nx*r.width,y=r.top+ny*r.height,o={bubbles:true,cancelable:true,composed:true,clientX:x,clientY:y,screenX:window.screenX+x,screenY:window.screenY+y,view:window,pointerId:1,pointerType:'mouse',isPrimary:true,button:0,buttons:1,detail:1};let target=document.elementFromPoint(x,y)||c;
try{target.dispatchEvent(new PointerEvent('pointerover',o));target.dispatchEvent(new PointerEvent('pointerenter',o));target.dispatchEvent(new PointerEvent('pointermove',o));target.dispatchEvent(new PointerEvent('pointerdown',o))}catch(e){}
try{target.dispatchEvent(new MouseEvent('mouseover',o));target.dispatchEvent(new MouseEvent('mousemove',o));target.dispatchEvent(new MouseEvent('mousedown',o))}catch(e){}
setTimeout(()=>{let up=Object.assign({},o,{buttons:0});try{target.dispatchEvent(new PointerEvent('pointerup',up));target.dispatchEvent(new PointerEvent('pointerout',up))}catch(e){}try{target.dispatchEvent(new MouseEvent('mouseup',up));target.dispatchEvent(new MouseEvent('click',up))}catch(e){}try{if(typeof Touch!=='undefined'&&typeof TouchEvent!=='undefined'){let t=new Touch({identifier:Date.now(),target,clientX:x,clientY:y,screenX:window.screenX+x,screenY:window.screenY+y,pageX:x+window.scrollX,pageY:y+window.scrollY,radiusX:1,radiusY:1,rotationAngle:0,force:.5});target.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,cancelable:true,composed:true,touches:[t],targetTouches:[t],changedTouches:[t]}));target.dispatchEvent(new TouchEvent('touchend',{bubbles:true,cancelable:true,composed:true,touches:[],targetTouches:[],changedTouches:[t]}))}}catch(e){}},70)}
function fireCast(){click(C.cast.x,C.cast.y);setTimeout(()=>click(C.cast.x,C.cast.y),140)}
function recast(){if(timer||!run)return;timer=setTimeout(()=>{timer=null;if(!run)return;if(count>=C.n){C.on=false;S();sync();status(`钓满 ${C.n} 条珍稀，停工`,true);return}fireCast();phase='wait';reset();status('已续杆，等下一条…',true)},2200)}
function loop(){if(!run)return;try{let a=ana(img()),t=performance.now();if(a.on){seen=t;if(phase!=='bar'){phase='bar';reset();seen=t;status('咬钩：识别中…')}gs.push(a.gr);if(gs.length>25)gs.shift();cs.push(a.shoulder||0);if(cs.length>25)cs.shift();if(a.p!=null){if(px!=null&&pt){let dt=(t-pt)/1000;if(dt>.008&&dt<.12){let v=Math.abs(a.p-px)/a.w/dt;if(v<8){ss.push(v);if(ss.length>20)ss.shift()}}}px=a.p;pt=t}
if(rare==null&&ss.length>=3&&cs.length>=3){let v=med(ss),g=med(gs),c=med(cs);
let colorRare=c>=.055;
let speedRare=v>=C.spd;
let shapeRare=g>=C.green;
rare=speedRare||(colorRare&&(shapeRare||v>=C.spd*.55));
status(rare?`珍稀鱼｜速 ${v.toFixed(2)}｜色差 ${c.toFixed(2)}`:`普通鱼｜放跑｜色差 ${c.toFixed(2)}`,rare);
L((rare?'珍稀 ':'普通 ')+`speed=${v.toFixed(2)} green=${(g*100).toFixed(0)}% shoulder=${c.toFixed(3)}`)}
let take=C.rare?rare===true:rare!==null;if(take&&!hit&&a.p!=null){let z=a.x1-a.x0+1;if(a.p>=a.x0+z*.18&&a.p<=a.x1-z*.18){hit=true;click(C.roi.x+C.roi.w*.5,C.roi.y+C.roi.h*.5);status('已自动点绿色',true)}}}
else if(phase==='bar'&&seen&&t-seen>250){if(hit&&rare===true){count++;stat.textContent=`珍稀：${count} / ${C.n}`}phase='cool';recast()}}catch(e){C.on=false;S();run=false;document.querySelector('#rf')?.ref?.();status('停止：'+e.message);L(e.message);return}raf=requestAnimationFrame(loop)}
panel();let boot=()=>{if(canvas())status(C.roi&&C.cast?'读取到上次设置，按开始即可':'找到游戏画布，先设置一次',true);else{status('没找到画布，进小岛后刷新');setTimeout(boot,1200)}};boot();
})();