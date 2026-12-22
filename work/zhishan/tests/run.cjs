// Real-time offline playback. No clock patching or seeks.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
const file=path.resolve(process.argv[2]||'../../outputs/织山_典藏版.html'),url=pathToFileURL(file).href;
const result={sha256:require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),view:'1920x1080',source:'file:',forward:[],reverse:[],errors:[],requests:[]};
const write=()=>fs.writeFileSync(path.resolve(__dirname,'../review/playthrough.json'),JSON.stringify(result,null,2));
(async()=>{
 const browser=await require('./launch.cjs')(chromium);
 try{
 const pg=await browser.newPage({viewport:{width:1920,height:1080},offline:true});
 pg.on('pageerror',e=>result.errors.push(e.message.slice(0,200)));
 pg.on('request',r=>{if(/^https?:/.test(r.url()))result.requests.push(r.url())});
 await pg.goto(url);
 await pg.waitForFunction(()=>typeof studio!=='undefined'&&studio?.tick&&document.fonts.status==='loaded');
 result.initial=await pg.evaluate(()=>{
 const gl=studio.g,ext=gl.getExtension('WEBGL_debug_renderer_info');
 window.inspectLog=[];window.syncLog=[];
 window.checkMotion=()=>{if(tr.playing){
 inspectLog.push({ms:performance.now(),t:tr.t,muted:audio.muted,paused:audio.paused});
 if(tr.dir>0&&!audio.paused&&!audio.seeking&&audio.currentTime>0&&performance.now()-tr.started>450)
   syncLog.push(Math.round((audio.currentTime-tr.t)*1000))
 }requestAnimationFrame(checkMotion)};requestAnimationFrame(checkMotion);
 return {msUntilCheck:Math.round(performance.now()),loaded:Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd),agent:navigator.userAgent,renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),playing:tr.playing,audioPaused:audio.paused,duration:audio.duration,heap:performance.memory?.usedJSHeapSize,fonts:document.fonts.check('600 20px Shan','织山')};
 });
 assert(!result.initial.playing&&result.initial.audioPaused);
 const stops=await pg.evaluate(()=>BOOK.map(c=>c.at)),go=async(i,dir)=>{
 const start=Date.now();
 await pg.evaluate(()=>{inspectLog.length=0;syncLog.length=0});
 await pg.keyboard.press(dir>0?i%2?'ArrowRight':'PageDown':i%2?'ArrowLeft':'PageUp');
 await pg.waitForFunction(t=>tr.t===t&&!tr.playing&&!dirty,stops[i],{timeout:26000});
 const r=await pg.evaluate(()=>{
 const times=inspectLog.map(o=>o.t);
 return {t:tr.t,frames:times.length,forward:times.every((v,i)=>!i||v>=times[i-1]),reverse:times.every((v,i)=>!i||v<=times[i-1]),audible:inspectLog.filter(o=>!o.muted&&!o.paused).length,parkSilent:audio.paused&&audio.muted,stoppedAt:+audio.currentTime.toFixed(3),syncSamples:syncLog.length,medianAudioMinusFrameMs:syncLog.sort((a,b)=>a-b)[Math.floor(syncLog.length*.5)],p95AbsoluteMs:syncLog.map(Math.abs).sort((a,b)=>a-b)[Math.floor(syncLog.length*.95)],maxAbsMs:Math.max(0,...syncLog.map(Math.abs)),heap:performance.memory?.usedJSHeapSize,textures:Math.round(studio.bytes),gl:studio.g.getError(),eco,low,hidden:getComputedStyle($('chrome')).display==='none'}
 });
 r.elapsedIncludingWaitMs=Date.now()-start;
 result[dir>0?'forward':'reverse'].push(r);write();console.log(i,r.t,r.frames,r.audible,r.p95AbsoluteMs);
 assert(r.frames>1&&r.gl===0&&r.hidden&&r.parkSilent&&(dir>0?r.forward&&r.audible:r.reverse&&!r.audible))
 };
 for(let i=1;i<stops.length;i++)await go(i,1);
 await pg.keyboard.press('ArrowRight');assert(await pg.evaluate(()=>tr.t===duration&&!tr.playing));
 for(let i=stops.length-2;i>=0;i--)await go(i,-1);
 await pg.keyboard.press('ArrowLeft');assert(await pg.evaluate(()=>!tr.t&&!tr.playing));
 const sample=()=>pg.evaluate(()=>[tr.t,studio.tick,audio.currentTime,audio.paused,document.body.className,getComputedStyle($('light')).opacity]);
 result.parkStart=await sample();await pg.waitForTimeout(30000);result.parkEnd=await sample();
 for(const k of [0,2,3,4])assert.equal(result.parkStart[k],result.parkEnd[k]);
 assert(result.parkEnd[1]>result.parkStart[1]);
 assert(!result.errors.length&&!result.requests.length);result.passed=true
 }finally{write();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
