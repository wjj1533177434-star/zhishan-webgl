// Force context failure and walk every fallback contact in both directions.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const file=path.resolve(process.argv[2]||'../../outputs/织山_典藏版.html');
const dir=path.resolve(__dirname,'../review/backup');fs.mkdirSync(dir,{recursive:true});
const report={sha256:require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),errors:[],screens:[]};
(async()=>{
 const b=await require('./launch.cjs')(chromium);
 try{
  const pg=await b.newPage({offline:true});
  pg.on('pageerror',e=>report.errors.push(e.message));
  await pg.addInitScript(()=>{const c=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(id,...args){return id.includes('webgl')?null:c.call(this,id,...args)}});
  await pg.goto(pathToFileURL(file).href);await pg.waitForFunction(()=>document.body.classList.contains('still'));
  for(const [width,height,tag] of [[844,390,'h'],[390,844,'v']]){
   await pg.setViewportSize({width,height});
   const test=await pg.evaluate(async tag=>{
    const next=()=>new Promise(requestAnimationFrame);
    let poses=0,contacts=0,errors=0;
    for(let step=0;step<18;step++){
     tr.jump(step);await next();
     await $('under').decode();poses++;
     if($('under').dataset.key!==tag+order[step]||!$('over').hidden||audio.currentTime!==stops[step])errors++;
     if(step===17)continue;
     const {a,b}=cut(stops[step]);
     await $('over').decode();
     if($('over').dataset.key!==tag+step||$('over').naturalWidth!==(tag==='h'?1408:656))errors++;
     for(let dir of [1,-1]){
      const over=$('over');
      for(let s=0;s<16;s++){
       let pos=dir===1?s:15-s,point=panelTimes(step)[pos];
       let k=point<=1?mix(a,b,point):mix(b,1,point-1);
       // Drive the actual same-time sampler directly to exercise every cell.
       stills(cut(mix(stops[step],stops[step+1],k)));
       const t=over.getBoundingClientRect();
       if(abs(t.left+pos%4*innerWidth)>.6||abs(t.top+Math.floor(pos/4)*innerHeight)>.6||over.hidden||getComputedStyle(over).display==='none')errors++;
       contacts++
      }
     }
    }
    return {poses,contacts,errors}
   },tag);
   report.screens.push({width,height,...test});
   console.log(width,test);assert(test.poses===18&&test.contacts===544&&!test.errors);
   for(const [n,k] of [[1,.35],[3,.57],[12,.6]]){
    await pg.evaluate(async([n,x])=>{const {a,b}=cut(stops[n]);tr.seek(mix(stops[n],stops[n+1],mix(a,b,x)));await new Promise(requestAnimationFrame);await $('over').decode();await new Promise(requestAnimationFrame)},[n,k]);
    await pg.screenshot({path:path.join(dir,tag+'-'+n+'.jpg'),type:'jpeg',quality:92})
   }
  }
  assert(!report.errors.length);report.passed=true
 }finally{fs.writeFileSync(path.join(dir,'atlas.json'),JSON.stringify(report,null,2));await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
