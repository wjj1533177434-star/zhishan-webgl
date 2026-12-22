// Verify the separation of story time from the movement the audience still sees.
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const file=path.resolve(process.argv[2]||'../../outputs/织山_典藏版.html');
const report={sha256:require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),conditions:[],errors:[]};
(async()=>{
 const b=await require('./launch.cjs')(chromium);
 try{
  const p=await b.newPage({viewport:{width:1096,height:618},offline:true});
  p.on('pageerror',e=>report.errors.push(e.message));p.on('console',m=>{if(m.type()==='warning'&&!m.text().includes('ReadPixels'))report.errors.push(m.text().slice(0,240))});
  await p.goto(pathToFileURL(file).href);await p.waitForFunction(()=>studio?.tick&&!dirty);
  await p.evaluate(()=>{
   window.visit=async n=>{tr.jump(n);await new Promise(requestAnimationFrame);await Promise.all(Object.values(art).map(x=>x.decode()));await new Promise(requestAnimationFrame)};
   window.getSample=()=>({t:tr.t,playing:tr.playing,goal:tr.goal,rate:tr.rate,dir:tr.dir,tick:studio.tick,wind:winding,rot:shots[2].angle,air:breeze,sound:audio.currentTime,quiet:audio.paused,cam:JSON.stringify(shots[2].cam),gl:studio.g.getError()})
  });
  const sample=()=>p.evaluate(()=>getSample()),visit=n=>p.evaluate(n=>window.visit(n),n),wait=ms=>p.waitForTimeout(ms);
  async function hold(name,ms,kind='light'){
   await wait(210);
   const a=await sample();
   const first=await p.screenshot({type:'png',animations:'disabled'});
   await wait(ms);
   const last=await p.screenshot({type:'png',animations:'disabled'});
   const h=await sample();
   let diff=await p.evaluate(async src=>{
     const c=document.createElement('canvas');c.width=1096;c.height=618;const g=c.getContext('2d',{willReadFrequently:true});
     const data=[];
     for(const s of src){const x=new Image();x.src='data:image/png;base64,'+s;await x.decode();g.drawImage(x,0,0);data.push(g.getImageData(0,0,c.width,c.height).data)}
     const [A,B]=data;let changed=0,absDelta=0;
     for(let j=0;j<A.length;j+=4){const d=Math.abs(A[j]-B[j])+Math.abs(A[j+1]-B[j+1])+Math.abs(A[j+2]-B[j+2]);if(d>=6)changed++;absDelta+=d}
     return {changedOf677328:changed,meanChannelDelta:+(absDelta/(1096*618*3)).toFixed(4)}
   },[first.toString('base64'),last.toString('base64')]);
   const item={name,ms,story:h.t,goal:h.goal,ticks:h.tick-a.tick,elapsed:h.air-a.air,mediaSeconds:h.sound,deltaWheel:h.rot-a.rot,...diff};report.conditions.push(item);console.log(name,item.ticks,diff.changedOf677328,item.deltaWheel);
   assert(a.quiet&&h.quiet&&!a.playing&&!h.playing&&a.sound===h.sound&&h.gl===0);
   assert(a.t===h.t&&a.goal===h.goal&&a.rate===h.rate&&a.dir===h.dir&&h.air>a.air&&h.tick>a.tick);
   assert(diff.changedOf677328>0,'image moved at '+name);
   if(kind==='wheel')assert(h.rot<a.rot-.050&&h.wind>a.wind&&h.cam===a.cam);
   else assert(h.wind===a.wind)
  }
  for(let i=0;i<18;i++){await visit(i);await hold('stop '+i,i===2?3200:820,i===2?'wheel':'light')}
  await p.evaluate(()=>tr.seek(15.8));await hold('seven cocoons rising',830);
  await p.evaluate(()=>tr.seek(20.1));await p.keyboard.press('ArrowRight');await wait(450);await p.keyboard.press('Space');
  await hold('mid-reel',1200,'wheel');
  const old=await sample();await p.keyboard.press('Space');await wait(100);
  const fresh=await sample();assert(fresh.playing&&fresh.rot<old.rot&&fresh.wind===old.wind&&fresh.goal===2&&fresh.t>old.t&&fresh.t-old.t<.5);
  await visit(3);await p.keyboard.press('ArrowLeft');await wait(500);await p.keyboard.press('Space');await hold('mid-vat reverse',1500);
  const reverse=await sample();await p.keyboard.press('Space');await wait(125);const after=await sample();
  assert(after.playing&&after.t<reverse.t&&after.dir===-1&&after.rate===4&&after.quiet);
  report.prepared=await p.evaluate(()=>[...studio.programs.keys()].length);
  report.passed=!report.errors.length;assert(report.passed)
 }finally{fs.writeFileSync(path.join(__dirname,'../review/living.json'),JSON.stringify(report,null,2));await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

