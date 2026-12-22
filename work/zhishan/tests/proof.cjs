// Capture a frame without changing the final HTML. CLI edition, folder, sizes.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const root=path.resolve(__dirname,'..'),dest=path.resolve(root,'review',process.argv[3]||'proof');
const url=pathToFileURL(path.resolve(process.argv[2]||'../../outputs/织山_典藏版.html')).href;
(async()=>{
 const b=await require('./launch.cjs')(chromium);
 try{
 const p=await b.newPage({offline:true});
 p.on('pageerror',e=>console.log(e.message.slice(0,400)));p.on('console',m=>{if(m.type()==='warning'&&!m.text().includes('ReadPixels'))console.log(m.text().slice(0,280))});
 await p.goto(url,{waitUntil:'load'});await p.evaluate(()=>document.fonts.ready);
 for(let size of process.argv.slice(4)){
 const [width,height]=size.split('x').map(Number),folder=path.join(dest,size);fs.mkdirSync(folder,{recursive:true});
 await p.setViewportSize({width,height});
 const snap=async(n,fn)=>{
 await p.evaluate(async fn=>{eval(fn);await new Promise(requestAnimationFrame);await Promise.all(Object.values(art).map(im=>im.decode()));await new Promise(requestAnimationFrame);if(!studio||studio.g.getError())throw Error('WebGL');},fn);
 await p.screenshot({path:path.join(folder,n+'.jpg'),type:'jpeg',quality:94,animations:'disabled'})
 };
 await snap('window','tr.jump(0);wake()');
 await snap('index','indexTab(0)');
 await p.evaluate(()=>panel.close());
 for(let n of (process.env.ONLY?process.env.ONLY.split(',').map(Number):Array.from({length:18},(_,i)=>i))){
  const id=String(n).padStart(2,'0');
  await snap(id,'tr.jump('+n+');away()');
  if(!process.env.SHORT&&(size==='1920x1080'||size==='390x844')){
   await snap('clean-'+id,'clean(true)');
   await p.evaluate(()=>{clean(false);away()})
  }
  if(n&&(!process.env.SHORT)&&(size==='1920x1080'||size==='390x844')){
    await snap('m'+id,'tr.seek(mix(stops['+(n-1)+'],stops['+n+'],'+([0,.323,.244,.201,.253,.225,.388,.675,.54,.46,.61,.181,.331,.178,.19,.31,.161,.185][n])+'))')
  }
 }
 await snap('detail','tr.jump(13);zoom(1)');
 console.log(size,'ok')
 }
 }finally{await b.close()}
})().catch(e=>{console.log(e);process.exitCode=1})
