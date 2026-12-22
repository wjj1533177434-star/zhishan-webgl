// File URL only. Exercise the visible controls, including the first and last
// knots, the actual touch target rectangles, and the off-centre slider readout.
const fs=require("fs"),path=require("path"),assert=require("node:assert/strict");
const {chromium}=require("playwright"),{pathToFileURL}=require("url");
const html=path.resolve(process.argv[2]||"../../outputs/织山_典藏版.html");
const out=path.resolve(__dirname,"../review/"+(process.argv[3]||"controls/final"));
fs.mkdirSync(out,{recursive:true});
const report={sha256:require("crypto").createHash("sha256").update(fs.readFileSync(html)).digest("hex"),views:{},errors:[]};
(async()=>{
 const b=await require("./launch.cjs")(chromium);
 try{
 const p=await b.newPage({offline:true});p.on("pageerror",e=>report.errors.push(e.message));
 await p.goto(pathToFileURL(html).href);
 await p.evaluate(()=>document.fonts.ready);await p.waitForFunction(()=>studio?.tick);
 const two=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 for(const size of (process.argv.length>4?process.argv.slice(4):["1920x1080","1440x810","844x390","820x820","736x414","700x380","390x844","360x800","320x720"])){
  const [width,height]=size.split('x').map(Number);
  const dir=path.join(out,size);fs.mkdirSync(dir,{recursive:true});
  await p.setViewportSize({width,height});await two();
  const shot=async (name,h=height)=>{
    await two();
    await p.screenshot({type:"jpeg",path:path.join(dir,name+".jpg"),quality:96,animations:'disabled',clip:{x:0,y:height-h,width,height:h}})
  }
  const row=report.views[size]={};
  const full=width>=1366||[320,390,844].includes(width);
  await p.evaluate(()=>{tr.jump(0);wake()});
  if(full)await shot("cover");
  await p.evaluate(()=>{tr.seek(95.61);wake()});await two();
  if(full)await shot("mid");
  row.geometry=await p.evaluate(()=>{
    const boxes=Array.from(document.querySelectorAll('#row button,#name,#clock,#total')).map(n=>{
      const {left,top,right,bottom,width,height}=n.getBoundingClientRect();
      return [n.id,left,right,top,bottom,width,height]
    }).filter(e=>e[5]).sort((a,b)=>a[1]-b[1]);
    const overlaps=boxes.filter((a,i)=>a[1]<-.2||a[2]>innerWidth+.2||a[4]>innerHeight+.2||i&&a[1]<boxes[i-1][2]-.2);
    const blocked=boxes.filter(a=>!["name","clock","total"].includes(a[0])&&document.elementFromPoint((a[1]+a[2])/2,(a[3]+a[4])/2)?.closest("button")?.id!==a[0]);
    const marks=$('marks').children;
    return {ids:boxes.map(a=>a[0]),overlaps,blocked,minHit:Math.min(...boxes.filter(a=>!["name","clock","total"].includes(a[0])).map(a=>Math.min(a[5],a[6]))),total:marks.length,knots:$('marks').querySelectorAll('.knot').length}
  });
  const bar=await p.locator('#scrub').boundingBox(),seek=async u=>p.mouse.click(bar.x+u*bar.width,bar.y+bar.height*.5);
  for(const [i,n] of [[.001,0],[.999,157],[95/157,95]]){
    await p.mouse.move(bar.x+i*bar.width,bar.y+bar.height*.5);
    const r=await p.locator('#peek').boundingBox();
    if(!r||r.x<0||r.x+r.width>width)report.errors.push([size,'tooltip',i,r]);
    await seek(i);const t=await p.evaluate(()=>tr.t);if(t!==n)report.errors.push([size,"seek",t,n]);
  }
  await p.mouse.move(bar.x+.58*bar.width,bar.y+bar.height*.5);
  await two();
  row.preview=await p.evaluate(()=>{
    const box=$('verse').getBoundingClientRect(),tip=$('peek').getBoundingClientRect();
    return {gap:tip.top-box.bottom,visible:tip.width>0,covered:tip.top<box.bottom&&tip.right>box.left&&tip.left<box.right}
  });
  if(row.preview.covered||!row.preview.visible)report.errors.push([size,"text",row.preview]);
  if(full)await shot("seek",Math.min(219,height));
  await p.locator('#sound').click();await two();
  assert(await p.evaluate(()=>muted));await p.locator('#sound').click();
  assert(!(await p.evaluate(()=>muted)));
  await p.locator('#menu').click();await two();
  row.index=await p.evaluate(()=>{
    const b=$("list").children;
    return {entries:b.length,opening:document.querySelectorAll('#list .first').length,overflow:[...b].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.innerText),label:b[11].getAttribute("aria-label")};
  });
  if(full)await shot('index');
  await p.locator('#speech').click();
  if(full)await shot('speaker');
  await p.locator('#exit').click();
  await p.locator('#next').click();await p.waitForTimeout(148);
  await p.keyboard.press('Tab');
  if(full)await shot('playing',Math.min(138,height));
  await p.locator('#toggle').click();assert(await p.evaluate(()=>!tr.playing));
  await p.evaluate(()=>{tr.jump(0);wake()});
  if(row.geometry.overlaps.length||row.geometry.blocked.length||row.geometry.knots!==9||row.geometry.total!==18||row.index.overflow.length||row.index.entries!==18||row.index.opening!==9)report.errors.push([size,row]);
  console.log(size,row.geometry.minHit,report.errors.length);
 }
 report.ok=!report.errors.length;assert(report.ok,JSON.stringify(report.errors).slice(0,700))
 }finally{fs.writeFileSync(path.join(out,"controls.json"),JSON.stringify(report,null,2));await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

