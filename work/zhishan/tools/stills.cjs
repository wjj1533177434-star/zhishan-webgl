// Produce small, textless, separately composed static plates for context loss.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),launch=require('../tests/launch.cjs');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'src'),out=path.join(root,'stills');
const files=['core.js','story.js',...fs.readdirSync(dir).filter(n=>/^\d\d.*\.js$/.test(n)).sort(),'composite.js'];
(async()=>{
 fs.mkdirSync(out,{recursive:true});const b=await launch(chromium);
 try{
 const p=await b.newPage({offline:true});
 await p.setContent('<canvas id="view"></canvas>');
 await p.addScriptTag({content:files.map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n')+
 `const imgs={},r=new Studio($('view'),x=>imgs[x]);`});
 for(let f of fs.readdirSync(path.join(root,'assets')).filter(f=>f.endsWith('.webp')&&f!=='title.webp')){
   await p.evaluate(async ([k,b])=>{let img=imgs[k]=new Image();img.src='data:image/webp;base64,'+b;await img.decode()},[f.split('.')[0],fs.readFileSync(path.join(root,'assets',f),'base64')])
 }
 for(let [mode,w,h] of [['h',960,540],['v',420,910]]){
   for(let i=0;i<18;i++){
     if(process.argv.length>2&&!process.argv.slice(2).includes(String(i)))continue;
     let src=await p.evaluate(([i,w,h])=>{r.size(w,h);compose(r,cut(stops[order.indexOf(i)]),0,[0,0],0);if(r.g.getError())throw Error('GL '+i);return r.canvas.toDataURL('image/webp',.8).split(',')[1]},[i,w,h]);
     fs.writeFileSync(path.join(out,mode+i+'.webp'),Buffer.from(src,'base64'))
   }
   console.log(mode,'ok');
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
