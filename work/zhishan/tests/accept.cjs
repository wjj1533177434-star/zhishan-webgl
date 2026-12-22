// Exercise actual browser events with assertions against the same file opened by the audience.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
const file=path.resolve(process.argv[2]||'../../outputs/织山_典藏版.html'),url=pathToFileURL(file).href;
const result={sha256:require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),tests:[],errors:[],external:[]};
const write=()=>fs.writeFileSync(path.resolve(__dirname,'../review/acceptance.json'),JSON.stringify(result,null,2));
(async()=>{
 const browser=await require('./launch.cjs')(chromium);
 const newPg=async (w,h,touch=false)=>{const ctx=await browser.newContext({offline:true,viewport:{width:w,height:h},isMobile:touch,hasTouch:touch});const p=await ctx.newPage();
 p.on('pageerror',e=>result.errors.push(e.message.slice(0,220)));
 p.on('request',r=>{if(/^https?:/.test(r.url()))result.external.push(r.url())});
 return p};
 try{
 let pg=await newPg(1920,1080);
 const ev=fn=>pg.evaluate(fn),key=k=>pg.keyboard.press(k),click=(x,y)=>pg.mouse.click(x,y),wait=t=>pg.waitForTimeout(t),park=i=>pg.waitForFunction(i=>tr.t===stops[i]&&!tr.playing&&!dirty,i,{timeout:6500});
 const state=()=>ev(()=>({...tr.read(),muted:audio.muted,paused:audio.paused,a:audio.currentTime,hidden:getComputedStyle($('chrome')).display==='none',immersive,native:!!nativeScreen(),cursor:getComputedStyle(stage).cursor,detail:inspect,gl:studio?.g.getError(),full:getComputedStyle($('panel')).display,port:studio?.s?.port}));
 const ok=async(label,fn)=>{let s=await state();assert(fn(s),label+' '+JSON.stringify(s));result.tests.push({label,...s});write();console.log(label)};
 await pg.goto(url);await park(0);
 await ok('offline idle',s=>!s.playing&&s.paused&&!s.t);
 await key('f');await wait(310);
 await ok('native full idle',s=>s.immersive&&s.native&&s.cursor==='none'&&s.full==='none'&&s.hidden&&!s.t);
 await click(1700,420);await wait(530);
 await ok('right 1x',s=>s.playing&&s.goal===1&&s.rate===1&&!s.paused&&!s.muted);
 await click(960,550);const stop=await state();await wait(490);
 await ok('centre pause',s=>s.paused&&s.t===stop.t&&!s.playing&&s.goal===1);
 await key('Space');await wait(260);await pg.mouse.move(1700,530);await pg.mouse.down();await wait(95);await ok('instant mute while pressed',s=>s.paused&&s.muted&&s.rate===4);await pg.mouse.up();
 await ok('accelerate',s=>s.rate===4&&s.goal===1&&s.paused&&s.muted);
 await key('Space');await wait(120);await key('Space');
 await ok('resume fast',s=>s.rate===4&&s.playing&&s.paused);
 for(let i=0;i<7;i++)await click(1700,520);
 await ok('7 rapid taps',s=>s.rate===4&&s.goal===1);
 await pg.waitForFunction(()=>tr.t>10.9);await pg.mouse.down();await park(1);await pg.mouse.up();await wait(170);
 await ok('press before park release after',s=>s.goal===null&&s.t===12&&s.paused&&s.hidden);
 await click(1800,530);await wait(2300);
 const t=(await state()).t;await key('ArrowLeft');await wait(105);
 await ok('change to reverse',s=>s.dir===-1&&s.rate===4&&s.goal===1&&s.t<t&&s.t>12&&s.muted);
 await key('ArrowRight');await wait(80);
 await ok('reverse to normal',s=>s.goal===2&&s.rate===1&&s.dir===1&&s.t>12&&s.t<15&&!s.muted);
 await key('PageUp');await key('Space');const rev=await state();await wait(180);
 await ok('pause reverse',s=>!s.playing&&s.t===rev.t&&s.rate===4&&s.dir===-1);
 await key('Space');await park(1);await pg.mouse.move(50,20);await key('Tab');await key('c');
 await ok('immersive chrome blocked',s=>s.hidden&&s.cursor==='none'&&s.immersive&&s.full==='none');
 await pg.mouse.move(958,541);await pg.mouse.down();await wait(805);await pg.mouse.up();await wait(170);
 await ok('700ms exit',s=>!s.immersive&&!s.native&&!s.hidden&&s.t===12);
 await key('c');assert.equal(await pg.locator('#list button').count(),18);await pg.locator('#list button').nth(13).click();
 await park(13);await key('b');
 // The guide to the returning shuttle explains yarn gauge. Loose ends
 // are covered two cues later. Paging the guide cannot advance the film.
 const checkCue=async(i,text)=>{
   const actual=await pg.locator('#note').textContent();
   assert.equal(actual,await pg.evaluate(n=>BOOK[n].note,i));
   assert(actual.includes(text));assert(await pg.locator('#note').isVisible())
 };
 await checkCue(13,'粗细基本不变');
 await pg.locator('#after').click();await checkCue(14,'拨齿');
 await pg.locator('#after').click();await checkCue(15,'线头');
 await pg.locator('#before').click();await pg.locator('#before').click();await checkCue(13,'梭眼');
 await key('Escape');await key('z');await wait(270);
 await ok('index and lecture zoom',s=>s.t===117&&s.detail===1);
 await key('r');await pg.mouse.move(1570,435);await pg.mouse.down();await pg.mouse.move(1240,522,{steps:5});await pg.mouse.up();
 await ok('drag isolation',s=>s.t===117&&!s.playing);
 await key('r');await key('h');assert(await ev(()=>getComputedStyle($('caption')).display==='none'));
 await key('Tab');await ok('hide text and Tab',s=>!s.hidden&&s.t===117);
 const rect=await pg.locator('#scrub').boundingBox();await pg.mouse.move(rect.x+rect.width*.31,rect.y+10);await pg.mouse.down();await pg.mouse.move(rect.x+rect.width*.47,rect.y+14,{steps:3});await pg.mouse.up();
 await ok('scrub',s=>!s.playing&&Math.abs(s.t-157*.47)<.3);
 await key('m');await key('ArrowRight');await wait(250);await ok('mute',s=>s.muted&&s.paused&&s.playing);
 await key('m');await wait(200);await ok('unmute',s=>!s.muted&&!s.paused&&Math.abs(s.t-s.a)<.25);
 await key('f');await wait(180);await key('f');await wait(150);await ok('full and back mid-play',s=>!s.native&&!s.immersive&&s.playing&&s.goal===9);
 const session=await pg.context().newCDPSession(pg);
 await session.send('Emulation.setFocusEmulationEnabled',{enabled:false});
 await ev(()=>{window.life=[];window.addEventListener('blur',()=>life.push('blur'));window.addEventListener('focus',()=>life.push('focus'));document.addEventListener('visibilitychange',()=>life.push(document.visibilityState))});
 await ev(()=>{document.addEventListener('freeze',()=>life.push('freeze'));document.addEventListener('resume',()=>life.push('resume'))});
 const other=await pg.context().newPage();await other.bringToFront();await wait(415);
 await session.send('Page.setWebLifecycleState',{state:'frozen'});await wait(600);await session.send('Page.setWebLifecycleState',{state:'active'});await pg.bringToFront();await other.close();await wait(180);
 result.realTab=await ev(()=>life.slice());
 await ok('tab change',s=>s.paused&&!s.playing);
 await key('Space');await wait(170);
 {
   result.visibilityEmulated=true;
   await ev(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'))});await wait(300);
   await ev(()=>{delete document.hidden;delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'))})
 }
 result.pageStates=await ev(()=>life);
 await ok('background freeze',s=>!s.playing&&s.paused&&s.goal===9);
 let paused=await state();await wait(400);await ok('wait on return',s=>!s.playing&&s.t===paused.t);
 await key('Space');await wait(210);await ok('manual resume',s=>s.playing&&s.t>paused.t);
 await pg.reload();await park(0);
 await ok('reload idle',s=>s.t===0&&!s.playing&&s.paused);await pg.close();
 pg=await newPg(390,844,true);
 await pg.addInitScript(()=>{document.documentElement?.removeAttribute('test');Element.prototype.requestFullscreen=()=>Promise.reject(new Error('denied'))});
 await pg.goto(url);await park(0);
 const tap=(x,y)=>pg.touchscreen.tap(x,y);
 await tap(383,410);await wait(360);await tap(195,430);
 await ok('mobile right and middle',s=>s.paused&&s.t>0&&s.t<3&&s.goal===1);
 await tap(195,400);await wait(170);await tap(260,400);await wait(120);
 let pre=await state();await pg.setViewportSize({width:844,height:390});await wait(270);
 await ok('rotate playing',s=>s.rate===4&&s.goal===1&&s.t>pre.t&&s.port===0);
 await tap(420,190);let pose=await state();
 await pg.setViewportSize({width:320,height:720});await wait(270);
 await ok('rotate paused',s=>s.t===pose.t&&s.port===1&&!s.playing);
 await tap(16,390);await wait(150);await ok('mobile left',s=>s.dir===-1&&s.rate===4&&s.goal===0);
 await park(0);await tap(160,702);await ok('wake bottom',s=>!s.hidden&&!s.t);
 await pg.locator('#full').tap();await wait(160);
 await ok('rejected full fallback',s=>s.hidden&&s.immersive&&!s.native&&s.cursor==='none');
 await key('End');await wait(310);await tap(302,421);await ok('immersive at end',s=>s.t===157&&s.hidden&&!s.playing);
 await key('f');await key('Home');await key('c');await pg.locator('#help').tap();await pg.locator('#quality').tap();await pg.locator('#exit').tap();
 const sess=await pg.context().newCDPSession(pg);
 await sess.send('Emulation.setCPUThrottlingRate',{rate:4});
 await key('PageDown');await wait(930);result.cpu4x=await ev(()=>({eco,forced,w:world.width,h:world.height,t:tr.t}));
 await key('ArrowRight');await park(1);await ok('forced eco 4x CPU slowdown',s=>!s.playing&&s.t===12&&s.gl===0);
 await sess.send('Emulation.setCPUThrottlingRate',{rate:1});
 await ev(()=>studio.g.getExtension('WEBGL_lose_context').loseContext());await wait(340);assert(await ev(()=>noGL()&&$('under').naturalWidth>0));
 await ok('context loss fallback',s=>s.t===12&&!s.playing);
 await pg.close();
 pg=await newPg(844,390,true);
 await pg.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null});
 await pg.goto(url);await park(0);await wait(270);assert(await ev(()=>noGL()&&$('under').naturalWidth===960));
 await tap(805,220);await wait(610);await tap(795,255);await park(1);await key('PageUp');await park(0);
 await ok('unavailable GL advance + reverse',s=>!s.playing&&s.t===0);
 for(let i of [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17]){
  await pg.evaluate(i=>tr.jump(i),i);await park(i);await ev(()=>$('under').decode());
 }
 assert(!result.errors.length&&!result.external.length);result.passed=true;console.log('PASS')
 }finally{write();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})


