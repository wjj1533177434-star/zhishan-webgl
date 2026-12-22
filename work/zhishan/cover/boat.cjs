const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const root=path.resolve('work/zhishan'),dir=root+'/src/';
(async()=>{
const b=await require(root+'/tests/launch.cjs')(chromium);
try{
const p=await b.newPage();
p.on('pageerror',e=>console.error(e));
let js=['core.js','story.js',...fs.readdirSync(dir).filter(x=>/^\d\d-.*js$/.test(x)),'composite.js',...fs.readdirSync(dir).filter(x=>x.startsWith('link-'))].map(x=>fs.readFileSync(dir+x,'utf8')).join('\n');
await p.addScriptTag({content:js.replace('alpha:false','alpha:true,premultipliedAlpha:false').replace('antialias:false','antialias:true')});
const png=await p.evaluate(()=>{
const r=new Studio(document.createElement('canvas'),()=>null);
r.size(3360,1200); r.s={ar:2.8,res:[3360,1200],motion:1,eco:0};
r.g.clearColor(0,0,0,0);r.g.clear(r.g.COLOR_BUFFER_BIT|r.g.DEPTH_BUFFER_BIT);
const cam=camera([0,0,4],[0,0,0],22,[.72,.42]);
let f=shots[7].shuttleFS.replaceAll('focus(P)','1.');
model(r,'hero',m=>{
shots[7].boat(m,0xfd280b);
m.rope(t=>[-silkSize.bore-3*t,-.143*(1-Math.cos(t*6.1))+.65*t*t,silkSize.eyeHeight+.07*t],silkSize.radius,0xfd280b,4,180,16,[0,0,1])
},{...cam,base:[0,0,0],rotation:[.38,-.27,.22],sz:[1.13,1.13,1.13]},f,'shuttle');
return r.canvas.toDataURL().split(',')[1]});
fs.writeFileSync(__dirname+'/hero.png',Buffer.from(png,'base64'))
}finally{await b.close()}
})()

