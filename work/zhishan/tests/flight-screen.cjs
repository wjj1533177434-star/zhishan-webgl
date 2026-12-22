// Replay the menu path from the user's actual offline page. Independent of
// tools/reel.cjs: this checks the HTML UI, pause, retreat and portrait framing.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.join(__dirname,'..');
const args=process.argv.slice(2),shuttle=args.includes('--shuttle');
const file=path.resolve(args.find(s=>!s.startsWith('--'))||'../../outputs/织山_典藏版.html');
const n=shuttle?12:1,from=shuttle?102:12,to=shuttle?117:24,hold=shuttle?104.71:19.125;
const out=path.join(root,'review',shuttle?'shuttles':'flight'),url=pathToFileURL(file).href;
fs.mkdirSync(out,{recursive:true});
const report={sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
  errors:[],requests:[],views:[],passed:false};
const points=shuttle?[38.51,39.23,98.94,99.36,100.39,101.68,102,103.88,104.53,104.76,105.28,105.55,106.39,108.16,110.2,113.66,116.13]:[16.34,17.69,18.51,19.13,19.36,19.66,20.55,21.17,21.61,22.18,23.11,24];
(async()=>{
 const b=await require('./launch.cjs')(chromium);
 try{
  for(const [width,height] of [[1432,768],[390,844]]){
   const p=await b.newPage({offline:true,viewport:{width,height},hasTouch:width<600,isMobile:width<600});
   const v={width,height,screen:[],loop:[]};report.views.push(v);
   p.on('request',q=>{if(/^https?:/.test(q.url()))report.requests.push(q.url())});
   p.on('pageerror',e=>report.errors.push(e.message.slice(0,240)));
   await p.goto(url);
   const key=k=>p.keyboard.press(k);
   const park=n=>p.waitForFunction(n=>tr.t===stops[n]&&!tr.playing&&studio?.tick&&!dirty,n,{timeout:20000});
   const record=async()=>v.loop.push(await p.evaluate(()=>({t:tr.t,dir:tr.dir,rate:tr.rate,playing:tr.playing,gl:studio.g.getError(),paused:audio.paused})));
   await park(0);await key('c');
   const seek=p.locator('#list button').nth(n);
   v.item=(await seek.innerText()).replace(/\s+/g,' ');await seek.click();await park(n);await record();
   await key('ArrowRight');await p.waitForFunction(t=>tr.t>t,hold);
   await key('Space');await record();await p.waitForTimeout(260);
   assert.equal(await p.evaluate(()=>tr.t),v.loop.at(-1).t);assert(!v.loop.at(-1).playing);
   await key('Space');await park(n+1);await record();
   await key('ArrowLeft');await park(n);await record();
   assert(v.loop.every(item=>item.gl===0)&&v.loop[2].t===to&&v.loop[3].t===from);
   const dir=path.resolve(out,width+'x'+height);fs.mkdirSync(dir,{recursive:true});
   for(let t of points){
     const shot=await p.evaluate(async t=>{
       tr.seek(t);away();
       await new Promise(requestAnimationFrame);
       await Promise.all(Object.values(art).map(im=>im.decode()));
       await new Promise(requestAnimationFrame);
       await new Promise(requestAnimationFrame);
       return {t:tr.t,gl:studio.g.getError(),alpha:cut(t).alpha};
     },t);
     assert(Math.abs(t-shot.t)<1e-6&&shot.gl===0);v.screen.push(shot);
     await p.screenshot({path:path.join(dir,t.toFixed(2)+'.jpg'),type:'jpeg',quality:93,animations:'disabled'});
   }
   await p.close();console.log(width,v.item,v.loop.map(a=>a.t),v.screen.length)
  }
  assert(!report.requests.length&&!report.errors.length);report.passed=true
 }finally{
  await b.close();fs.writeFileSync(path.join(out,'screen.json'),JSON.stringify(report,null,2))
 }
})().catch(e=>{console.error(e);process.exitCode=1})

