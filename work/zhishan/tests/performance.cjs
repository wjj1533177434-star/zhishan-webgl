// Offline desktop Chrome instrumentation. The GPU texture count is an
// allocation estimate. JS heap, renderer process RSS and VRAM differ.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const file=path.resolve(process.argv[2]||'../../outputs/织山_典藏版.html');
const result={sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),bytes:fs.statSync(file).size,errors:[],external:[],measurements:[]};
const save=()=>fs.writeFileSync(path.resolve(__dirname,'../review/performance.json'),JSON.stringify(result,null,2));
(async()=>{
 const b=await require('./launch.cjs')(chromium);
 try{
 result.chrome=b.version();
 for(const [width,height,dpr] of [[1920,1080,1],[390,844,2]]){
  const cases={width,height,dpr,launch:[],traversal:[]};result.measurements.push(cases);
  for(let trial=0;trial<3;trial++){
   const c=await b.newContext({offline:true,viewport:{width,height},deviceScaleFactor:dpr,isMobile:dpr>1,hasTouch:dpr>1});
   const p=await c.newPage();
   p.on('request',r=>{if(/^https?:/.test(r.url()))result.external.push(r.url())});
   p.on('pageerror',e=>result.errors.push(e.message.slice(0,200)));
   const sess=await c.newCDPSession(p);await sess.send('Performance.enable');
   await p.addInitScript(()=>{
     // First observed successful frame and the following browser paint opportunity.
     function sample(){
      if(typeof studio!=='undefined'&&studio?.tick>0&&document.querySelector('#world').style.opacity==='1'){
       window.firstObserved=performance.now();requestAnimationFrame(()=>window.nextPaint=performance.now())
      }else requestAnimationFrame(sample)
     }
     requestAnimationFrame(sample)
   });
   await p.goto(pathToFileURL(file).href);
   await p.waitForFunction(()=>window.nextPaint&&document.fonts.status==='loaded'&&!dirty);
   const launch=await p.evaluate(()=>{
     const nav=performance.getEntriesByType('navigation')[0],gl=studio.g,ext=gl.getExtension('WEBGL_debug_renderer_info');
     return {loadEventEndMs:Math.round(nav.loadEventEnd),firstObservedMs:Math.round(firstObserved),nextRAFMs:Math.round(nextPaint),frame:[world.width,world.height],renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'masked',audioSeconds:audio.duration}
   });
   launch.heapBytes=(await sess.send('Runtime.getHeapUsage')).usedSize;
   cases.launch.push(launch);
   if(trial===2){
    for(const direction of [1,-1]){
     for(let j=0;j<=17;j++){
      const n=direction===1?j:17-j;
      const m=await p.evaluate(async n=>{
       tr.jump(n);await new Promise(requestAnimationFrame);
       for(let k=0;k<3;k++){
        await Promise.all(Object.values(art).map(a=>a.decode()));await new Promise(requestAnimationFrame)
       }
       const gl=studio.g;
       return {n,t:tr.t,stopped:!tr.playing&&audio.paused,texBytesEstimated:Math.round(studio.bytes),cached:studio.images.size,drawTargetsBytesEstimated:studio.target.length*world.width*world.height*6,models:Object.keys(studio.pool).length,gl:gl.getError()}
      },n);
      const {usedSize,totalSize,embedderHeapUsedSize,backingStorageSize}=await sess.send('Runtime.getHeapUsage');
      cases.traversal.push({...m,direction,usedSize,totalSize,embedderHeapUsedSize,backingStorageSize});
      assert(m.stopped&&m.gl===0)
     }
    }
    const peak=key=>Math.max(...cases.traversal.map(s=>s[key]));
    cases.maxJSLiveBytes=peak('usedSize');cases.maxBackingBytes=peak('backingStorageSize');cases.maxCachedTexBytesEstimated=peak('texBytesEstimated');
    cases.afterLoop=(await sess.send('Performance.getMetrics')).metrics.filter(x=>['Documents','Nodes','JSHeapUsedSize','JSHeapTotalSize','Frames'].includes(x.name));
    console.log(width,cases.launch.map(x=>x.firstObservedMs),cases.maxJSLiveBytes,cases.maxCachedTexBytesEstimated)
   }
   await c.close();save()
  }
 }
 assert(!result.errors.length&&!result.external.length);result.passed=true
 }finally{save();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
