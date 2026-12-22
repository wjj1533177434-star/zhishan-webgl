// Render individual shots directly from the editable sources. No network.
const path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright');
const base=path.resolve(__dirname,'..'), dir=path.join(base,'src'),out=path.resolve(base,'..','rushes');
const size=process.env.VIEW||'1440x810';
const [width,height]=size.split('x').map(Number);
const launch=require('./launch.cjs');
(async()=>{
fs.mkdirSync(out,{recursive:true});
const browser=await launch(chromium);
try{
const pg=await browser.newPage({viewport:{width,height},offline:true});
pg.on('console',m=>{if(m.type()!=='warning'||!m.text().includes('ReadPixels'))console.log(m.text().slice(0,7200))});
pg.on('pageerror',e=>console.error(e));
await pg.setContent('<style>*{margin:0}canvas{display:block}</style><canvas id="stage"></canvas>');
let js=['core.js','story.js',...fs.readdirSync(dir).filter(n=>/^[0-9][0-9].*\.js$/.test(n)),'composite.js',...fs.readdirSync(dir).filter(n=>/^link-.*\.js$/.test(n))].map(n=>fs.readFileSync(path.join(dir,n),'utf8')).join('\n');
await pg.addScriptTag({content:js+`
globalThis.reelStudy=${Number(process.env.MODE)||3};globalThis.pavilionStudy=${Number(process.env.MODE)||2};const images={}; const studio=new Studio($("stage"),k=>images[k]);studio.size(innerWidth,innerHeight);
window.needs=i=>[...new Set([...shots[order[i]].needs,...shots[order[i+1]??order[i]].needs])];
window.fill=async data=>Promise.all(Object.entries(data).map(async ([id,v])=>{let x=new Image();x.src=v;await x.decode();images[id]=x}));
window.draw=(i,t,detail,wall,eco)=>{ const a=performance.now();compose(studio,cut(mix(stops[i],stops[i+1]??duration,t)),detail,[0,0],eco,wall); let src=studio.canvas.toDataURL('image/png');return [src.slice(src.indexOf(',')+1),performance.now()-a,studio.g.getError()]};
`});
for(const spec of process.argv.slice(2)){
 const [shot,t='1',d='0',wall='2',eco='0']=spec.split(':');
 const needs=await pg.evaluate(i=>window.needs(i),+shot);
 const data={};
 for(let key of needs){
  const n=path.join(base,'assets',key+'.webp');
  data[key]='data:image/webp;base64,'+fs.readFileSync(n).toString('base64');
 }
 await pg.evaluate(x=>window.fill(x),data);
 const [img,ms,err]=await pg.evaluate(a=>window.draw(...a),[+shot,+t,+d,+wall,+eco]);
 const name='t'+shot+'-'+t+'-'+d+'-'+size+'.png';
 fs.writeFileSync(path.join(out,name),Buffer.from(img,'base64'));
 console.log(name,ms.toFixed(2),err);
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
