// Transport owns the story. Air, reflections and the idling take-up wheel
// are integrated only in the foreground. Never advance the score or a cue here.
const body=document.body, stage=$('stage'),canvas=$('world'),audio=$('score'),panel=$('panel');
const tr=new Transport(changed);
let immersive=false,muted=false,inspect=0,offset=[0,0],moveBack=null,dirty=true;
let studio,eco=0,low=false,forced=false,raf=0,samples=[],lastFrame=0,lastAudio=0;
let visible=-1,drag=null,hold=null,fade=null,scrub=false,pageNo=0;
let breeze=0,winding=0,treadles=0,lastAir=0,sleepFrame=0,resting=false;
function stillAir(){
 clearTimeout(sleepFrame);lastAir=0;sleepFrame=0
}
function idleFrame(q){
 if(!studio||scrub||document.hidden||resting)return;
 const moving=sceneIds(q).some(i=>[1,2,3,4,8].includes(i));
 const hz=forced||low?moving?11:4:eco?moving?16:6:moving?24:10;
 clearTimeout(sleepFrame);
 sleepFrame=setTimeout(()=>{sleepFrame=0;if(!tr.playing&&!document.hidden&&!resting)refresh()},max(4,1000/hz-7))
}
const art={},assetsWaiting=new Set(),noGL=()=>!studio;
function picture(key){
 if(art[key])return art[key];
 const im=new Image();assetsWaiting.add(key);im.decoding='async';
 im.onload=()=>{assetsWaiting.delete(key);refresh()};
 im.onerror=()=>fallback('纹理未能解码 '+key);
 im.src='data:image/webp;base64,'+DATA[key];return art[key]=im
}
function fallback(reason){
 console.warn('分镜放映',String(reason).slice(0,240));studio=null;canvas.hidden=true;
 $('plates').hidden=false;body.classList.add('still');$('quality').textContent='分镜放映';$('quality').disabled=true;
 refresh()
}
function stills(q){
 const portrait=innerWidth/innerHeight<.93;
 function src(el,id,book){
  const key=(portrait?'v':'h')+id;
  if(el.dataset.key!==key&&book[key]){el.dataset.key=key;el.src='data:image/webp;base64,'+book[key]}
 }
 const over=$('over');
 src($('under'),order[q.who],SLIDES);
 // Use a short contact sheet of the real journey in the absence of WebGL.
 // Select by absolute story time, including on reverse and mid-shot pauses.
 let reveal=false;
 if(!studio&&q.i!==q.j){
   src(over,q.n,CONTACTS);
   const x=q.k<=q.b?(q.k-q.a)/(q.b-q.a):1+(q.k-q.b)/(1-q.b);
   if(x>.041&&x<1.868){
     let cell=0;
     const times=panelTimes(q.n);
     while(cell<15&&x>(times[cell]+times[cell+1])*.5)cell++;
     over.style.transform='translate('+(-25*(cell%4))+'%,'+(-25*floor(cell/4))+'%)';
     reveal=true
   }
 }
 over.hidden=!reveal;
 $('plates').style.transform='scale('+(1+.72*inspect)+') translate('+offset[0]*6+'%,'+offset[1]*6+'%)'
}
function refresh(){clearTimeout(sleepFrame);sleepFrame=0;dirty=true;if(!raf&&!document.hidden)raf=requestAnimationFrame(frame)}
function view(q){
 if(noGL()){stills(q);return}
 const ratio=innerWidth/innerHeight,walking=tr.playing||moveBack||drag||scrub;
 const budget=walking?(forced||low?310000:eco?598000:1450000):(forced||low?690000:eco?1090000:2350000);
 const scale=min(walking?devicePixelRatio:max(devicePixelRatio,min(1.65,1080/innerHeight)),2,sqrt(budget/(innerWidth*innerHeight)),studio.high/max(innerWidth,innerHeight));
 const w=max(2,round(innerWidth*scale)),h=max(2,round(innerHeight*scale));
 const need=sceneIds(q).flatMap(id=>optionsFor(id,w/h));
 const decoded=need.map(picture).every(x=>x.complete&&x.naturalWidth);
 if(!decoded){if(!studio.tick)stills(q);return}
 studio.size(w,h);
 compose(studio,q,inspect,offset,(walking&&(eco||forced||low)||low||forced)?1:0,breeze,winding,treadles);
 if(studio.g.isContextLost())throw Error('context lost');
 if(!canvas.style.opacity){canvas.style.opacity='1';$('plates').hidden=true}
 if(!tr.playing&&!drag&&!scrub){
   let keep=new Set(need);
   for(const ix of [q.n+1,q.n-1])if(order[ix]!=null)
    for(const key of optionsFor(order[ix],ratio)){keep.add(key);if(!art[key])picture(key)}
   for(const id in art)if(!keep.has(id)&&!assetsWaiting.has(id))delete art[id]
 }
}
function caption(q){
 const c=BOOK[q.who];
 if(visible!==q.who){
   visible=q.who;body.dataset.s=c.shot;body.classList.toggle('cover',!visible);
   const num='　壹贰叁肆伍陆柒捌玖拾';
   $('sig').textContent=c.step?'工序 '+(c.step===11?'拾壹':num[c.step])+'　·　'+(c.step===9?'缂织 · '+c.motif:c.step===7?'上样':c.motif):c.motif;
   $('title').textContent=c.title;
   $('words').replaceChildren(...(c.lines||[]).map(s=>{let d=document.createElement('div');d.textContent=s;return d}));
   $('name').textContent=acts[c.act]+(acts[c.act]!==c.short?' · '+c.short:'')
 }
 $('caption').style.opacity=q.alpha;
 $('caption').style.transform=q.alpha===1?'none':'translateY('+(1-q.alpha)*1.15+'vh)';
 $('progress').style.width=tr.t/duration*100+'%';
 if($('marks').dataset.step!==String(q.n)){
   $('marks').dataset.step=q.n;
   Array.from($('marks').children).forEach((m,i)=>m.classList.toggle('past',i<=q.n))
 }
 $('clock').textContent=clockText(tr.t);
 $('scrub').setAttribute('aria-valuenow',tr.t.toFixed(3));
 $('scrub').setAttribute('aria-valuetext',clockText(tr.t)+' '+c.short)
}
function frame(now){
 raf=0;if(document.hidden)return;
 const start=performance.now();
 const dt=lastAir?clamp(.001*(start-lastAir),0,.32):0;
 lastAir=resting?0:start;
 if(!resting)breeze+=dt;
 if(tr.playing&&lastFrame&&now-lastFrame<14){refresh();return}
 tr.advance(start);
 if(tr.playing&&start-lastAudio>500){
   lastAudio=start;
   if(!audio.paused&&!audio.seeking&&abs(audio.currentTime-tr.t)>.146)audio.currentTime=tr.t
 }
 if(tr.playing&&lastFrame&&now-lastFrame>0){
   samples.push(now-lastFrame);
   if(samples.length===8){
     const median=samples.sort((a,b)=>a-b)[4];samples=[];
     if(median>46)eco=1;
     if(median>88)low=true
   }
 }
 lastFrame=tr.playing?now:0;
 if(moveBack){
   const k=1-phase(0,430,start-moveBack.t);
   inspect=moveBack.z*k;offset=scale(moveBack.pan,k);
   if(k===0){moveBack=null;body.classList.remove('detail')}
 }
 if(tr.playing||dirty||moveBack){
  dirty=false;const q=cut(tr.t);caption(q);
  if(!tr.playing&&!resting&&!scrub&&!drag&&q.i===4&&q.old<1.64)treadles+=dt;
  if(!tr.playing&&!resting&&!scrub&&!drag&&sceneIds(q).includes(2)){
    const reelT=q.i===2?q.old:q.next;
    // No loose thread can turn the reel before the contact is established.
    winding+=dt*.133*phase(.419,.477,reelT)*(1.+.071*sin(breeze*1.18))
  }
  try{view(q)}catch(e){fallback(e);stills(q)}
 }
 if(tr.playing||moveBack)refresh();else idleFrame(cut(tr.t))
}
function sync(){
 const active=tr.playing&&tr.dir===1&&tr.rate===1&&!muted&&!document.hidden;
 audio.muted=muted||!active;
 if(!active)audio.pause();
 if(active||!tr.playing){
   if(abs(audio.currentTime-tr.t)>.018)audio.currentTime=tr.t;
   if(active)audio.play().catch(e=>{if(e.name!=='AbortError')console.warn('声音暂不可用',e.name)})
 }
}
function reset(animate=false){
 if(animate&&(inspect||offset[0]||offset[1]))moveBack={t:performance.now(),z:inspect,pan:offset};
 else{moveBack=null;inspect=0;offset=[0,0];body.classList.remove('detail')}
 refresh()
}
function changed(why){
 if(why==='play'){if(!moveBack)reset(true);away();samples=[]}
 if(why==='jump'||why==='seek'){reset();away()}
 if(why==='park'){away();reset()}
 if(why==='pause')moveBack=null;
 body.classList.toggle('playing',tr.playing);
 const end=tr.t>=duration;
 $('symbol').setAttribute('d',tr.playing?'M5.7 4.2H9.2V19.8H5.7ZM14.8 4.2H18.3V19.8H14.8Z':end?'M4 4H6V20H4ZM20 4L8 12L20 20Z':tr.dir<0?'M17 3.6Q10 9 3 12q7 3 14 8.4Z':'M7 3.6Q14 9 21 12q-7 3-14 8.4Z');
 $('toggle').title=tr.playing?'暂停':end?'返回开场':tr.goal!==null?'继续':'播放';
 $('toggle').setAttribute('aria-label',$('toggle').title);
 sync();refresh()
}
function step(d,time){if(!panel.open&&!scrub)tr.step(d,time)}
function toggle(){
 if(!immersive&&body.classList.contains('clean')&&!tr.playing&&tr.goal===null){clean(false);return}
 if(tr.t>=duration&&!tr.playing){tr.jump(0);wake();return}
 if(!scrub)tr.toggle()
}
function sound(){
 muted=!muted;
 $('sound').setAttribute('aria-label',muted?'打开声音':'关闭声音');
 $('waves').setAttribute('d',muted?'M18 11L24 17M24 11L18 17':'M18 9.7Q23.2 14 18 18.3M21 6Q30 14 21 22');
 $('sound').title=(muted?'打开声音':'关闭声音')+'　M';$('sound').classList.toggle('muted',muted);sync()
}
function away(){clearTimeout(fade);body.classList.add('hidden');if(document.activeElement!==body)document.activeElement.blur()}
function wake(){
 if(immersive)return;
 clearTimeout(fade);body.classList.remove('hidden','clean');if(tr.playing)fade=setTimeout(away,3000)
}
function clean(on){body.classList.toggle('clean',on);if(!on)wake()}
function zoom(value){
 tr.pause();moveBack=null;
 inspect=clamp(value);body.classList.toggle('detail',!!inspect);
 if(!inspect)reset();else{away();refresh()}
}
function background(){
 resting=true;stillAir();tr.pause();audio.pause();cancelDrag();
 scrub=false;$('peek').style.display='none';
 lastFrame=0;cancelAnimationFrame(raf);raf=0
}
function foreground(){resting=false;lastAir=0;refresh()}
function holdStill(){
 if(document.hidden)background();
 else foreground()
}
function mode(on){
 immersive=on;body.classList.toggle('immersive',on);
 if(on){panel.close();away()}else if(!body.classList.contains('clean'))wake();
 refresh()
}
function nativeScreen(){return document.fullscreenElement||document.webkitFullscreenElement}
async function full(){
 const el=document.documentElement;
 if(immersive||nativeScreen()){
  if(nativeScreen())try{await (document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch{}
  if(!nativeScreen())mode(false)
 }else{
  mode(true);
  try{if(el.requestFullscreen)await el.requestFullscreen({navigationUI:'hide'});else await el.webkitRequestFullscreen()}catch{}
 }
}
for(let type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,()=>mode(!!nativeScreen()));
document.addEventListener('visibilitychange',holdStill);
addEventListener('pagehide',background);
document.addEventListener('freeze',background);
document.addEventListener('resume',foreground);
addEventListener('pageshow',foreground);
// Some embedded viewers report focus changes but keep hidden=false across tabs.
addEventListener('blur',()=>{setTimeout(()=>{if(!document.hasFocus()&&!document.hidden)background()},180)});
addEventListener('focus',foreground);
addEventListener('resize',refresh);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('WebGL context lost')});
function cancelDrag(){clearTimeout(hold);drag=null}
// Mobile browsers may retarget the synthetic click to a newly revealed button.
let stageContact=false;
document.addEventListener('pointerdown',e=>{stageContact=stage.contains(e.target)},true);
document.addEventListener('click',e=>{
 if(stageContact&&e.detail>0){e.preventDefault();e.stopImmediatePropagation()}
 stageContact=false
},true);
stage.onpointerdown=e=>{
 if(drag||panel.open||scrub||e.button!==0||!e.isPrimary)return;
 e.preventDefault();
 const x=e.clientX/innerWidth;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,zone:x<.4?-1:x>.6?1:0,pan:offset,epoch:tr.epoch,start:performance.now(),live:tr.playing};
 stage.setPointerCapture(e.pointerId);
 // The second forward press belongs exclusively to the current journey.
 if(drag.zone===1&&tr.playing&&tr.dir===1){
   drag.used=true;
   if(tr.rate===1)step(1)
 }
 if(immersive&&!drag.zone)hold=setTimeout(()=>{if(drag&&!drag.moved){cancelDrag();full()}},700)
};
stage.onpointermove=e=>{
 if(!drag||drag.used||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moved&&Math.hypot(dx,dy)>9){
  clearTimeout(hold);drag.moved=true;drag.swipe=e.pointerType==='touch'&&abs(dy)>abs(dx)*1.4&&!inspect;
  if(!drag.swipe){tr.pause();moveBack=null;away()}
 }
 if(!drag.moved||drag.swipe)return;
 offset=[clamp(drag.pan[0]-dx/innerWidth*2,-1,1),clamp(drag.pan[1]+dy/innerHeight*1.4,-1,1)];
 body.classList.add('detail');refresh()
};
stage.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag;cancelDrag();refresh();
 if(d.used||d.live&&tr.epoch!==d.epoch)return;
 if(d.moved){if(d.swipe&&abs(d.y-e.clientY)>32)step(d.y>e.clientY?1:-1);return}
 if(!immersive&&(body.classList.contains('hidden')||body.classList.contains('clean'))&&!d.zone&&d.y>innerHeight*.88){wake();return}
 if(!d.zone){
  if(immersive&&performance.now()-d.start>=700)full();
  else if(body.classList.contains('detail')&&tr.goal===null)reset();
  else toggle()
 }else step(d.zone)
};
stage.onpointercancel=stage.onlostpointercapture=e=>{if(drag?.id===e.pointerId)cancelDrag()};
stage.oncontextmenu=e=>e.preventDefault();
stage.addEventListener('wheel',e=>{e.preventDefault();zoom(inspect-e.deltaY*.0018)},{passive:false});
const bar=$('scrub');
function at(e,snap=false){
 const b=bar.getBoundingClientRect(),raw=clamp((e.clientX-b.left)/b.width)*duration;
 if(snap){
   const near=stops.reduce((a,v)=>abs(v-raw)<abs(a-raw)?v:a);
   if(abs(near-raw)<min(2.48,6*duration/b.width))return near
 }
 return raw
}
function seekTo(t){tr.seek(t,'scrub');reset();wake()}
function showTime(t){
 const tip=$('peek');
 tip.textContent=clockText(t)+'　'+BOOK[cut(t).who].short;
 tip.style.display='block';
 const w=bar.getBoundingClientRect().width,pad=tip.offsetWidth*.5;
 tip.style.left=clamp(t/duration*w,pad,w-pad)+'px'
}
bar.onpointerdown=e=>{
 if(e.button||!e.isPrimary)return;
 e.preventDefault();scrub={from:e.clientX,sliding:false};bar.setPointerCapture(e.pointerId);
 const t=at(e,true);seekTo(t);showTime(t)
};
bar.onpointermove=e=>{
 if(!e.isPrimary)return;
 if(scrub&&abs(e.clientX-scrub.from)>3)scrub.sliding=true;
 const t=at(e,!scrub||!scrub.sliding);
 if(scrub)seekTo(t);showTime(t)
};
bar.onpointerleave=()=>{$('peek').style.display='none'};
bar.onpointerup=bar.onpointercancel=bar.onlostpointercapture=e=>{if(!scrub)return;scrub=false;bar.onpointerleave();refresh()};
function jumpTo(i){panel.close();tr.jump(i);if(!i)wake()}
function indexTab(id,idx=cut(tr.t).who){
 if(immersive)return;
 tr.pause();wake();pageNo=clamp(idx,0,BOOK.length-1);
 if(!panel.open)panel.showModal();
 ['list','script','tips'].forEach((key,n)=>{$(key).hidden=n!==id;$(['toc','speech','help'][n]).setAttribute('aria-current',String(id===n))});
 $('pages').scrollTop=0;
 const c=BOOK[pageNo];$('cue').textContent=acts[c.act]+'　·　'+(c.step?'工序 '+c.step+'　·　':'')+clockText(c.at);$('cueTitle').textContent=c.title;
 $('note').textContent=c.note;$('look').textContent=c.look;
 $('before').disabled=pageNo===0;$('after').disabled=pageNo===BOOK.length-1;
 Array.from($('list').children).forEach((b,i)=>b.setAttribute('aria-current',String(i===pageNo)));
 if(id===0)$('list').children[pageNo].scrollIntoView({block:'nearest'})
}
BOOK.forEach((c,i)=>{
 const b=document.createElement('button'),first=i===0||c.act!==BOOK[i-1].act;
 const item=c.step===7?'上样':c.step===9?'缂织 · '+c.motif:c.step?c.short:c.title;
 b.innerHTML='<small>'+acts[c.act]+'</small><span>'+(c.step?'<em>'+String(c.step).padStart(2,'0')+'</em>':'')+item+'</span><time>'+clockText(c.at)+'</time>';
 b.className=(first?'first':'continuation')+(i+1===BOOK.length||BOOK[i+1].act!==c.act?' last':'');
 b.setAttribute('aria-label',acts[c.act]+' '+(c.step?'工序'+c.step+' ':'')+item+' '+clockText(c.at));
 b.onclick=()=>jumpTo(i);$('list').append(b);
 const m=document.createElement('b');
 if(!i||BOOK[i-1].act!==c.act||i===BOOK.length-1)m.className=i===BOOK.length-1?'end':'knot';
 m.style.left=c.at/duration*100+'%';$('marks').append(m)
});
panel.onclick=e=>{if(e.target===panel)panel.close()};
for(const [key,fn] of Object.entries({
 launch:()=>step(1),prev:()=>step(-1),next:()=>step(1),toggle,sound,full,pure:()=>clean(true),zoom:()=>zoom(inspect?0:1),
 exit:()=>panel.close(),menu:()=>indexTab(0),notes:()=>indexTab(1),toc:()=>indexTab(0),speech:()=>indexTab(1,pageNo),help:()=>indexTab(2),
 visit:()=>jumpTo(pageNo),before:()=>indexTab(1,pageNo-1),after:()=>indexTab(1,pageNo+1),
 detailBtn:()=>{panel.close();zoom(inspect?0:1)},rawBtn:()=>{panel.close();clean(true)},
 quality:()=>{forced=!forced;$('quality').textContent=forced?'已开启省电模式':'画质自动调节';refresh()}
}))$(key).onclick=fn;
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 const k=e.key.toLowerCase();
 if(panel.open){if(k==='b'||k==='c')panel.close();return}
 if(k==='tab'){if(immersive||body.classList.contains('hidden'))e.preventDefault();wake();return}
 if(k==='escape'){if(immersive){if(!nativeScreen())full()}else{reset();clean(false)}return}
 if(k==='enter'&&e.target.closest('button')&&!immersive)return;
 const actions={' ':toggle,k:toggle,enter:toggle,f:full,m:sound,r:()=>reset(),z:()=>zoom(inspect?0:1),h:()=>clean(!body.classList.contains('clean')),
 b:()=>indexTab(1),c:()=>indexTab(0),home:()=>jumpTo(0),end:()=>jumpTo(BOOK.length-1)};
 let action=actions[k];
 if(['arrowright','arrowdown','pagedown','arrowleft','arrowup','pageup'].includes(k)){
  const d=['arrowright','arrowdown','pagedown'].includes(k)?1:-1;
  action=()=>e.shiftKey?tr.seek(tr.t+d*4):step(d)
 }
 if(/^[1-9]$/.test(k))action=()=>jumpTo(BOOK.findIndex(c=>c.act===+k-1));
 if(action){e.preventDefault();if(!e.repeat)action()}
});
canvas.style.visibility='visible';
try{studio=new Studio(canvas,picture);
 if(studio.high<2700)throw Error('texture size');
 const ext=studio.g.getExtension('WEBGL_debug_renderer_info');
 if(ext&&/SwiftShader|llvmpipe|Software/i.test(studio.g.getParameter(ext.UNMASKED_RENDERER_WEBGL)))eco=1;
}catch(e){fallback(e)}
refresh();setTimeout(prepareModels,60);setTimeout(prepareShaders,140);
