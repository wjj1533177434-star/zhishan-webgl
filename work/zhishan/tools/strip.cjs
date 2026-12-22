// Reproject the actual scene, not a graphics card feature check.
// Each atlas is a 4 x 4 sequence. No playback of video or online dependencies.
const {chromium}=require('playwright'),launch=require('../tests/launch.cjs'),path=require('node:path'),fs=require('node:fs');
const base=path.resolve(__dirname,'..'),src=path.join(base,'src'),dest=path.join(base,'strips');
const names=fs.readdirSync(src);
const files=['core.js','story.js',...names.filter(f=>/^[0-9][0-9].*\.js$/.test(f)).sort(),'composite.js',...names.filter(f=>/^link-.*\.js$/.test(f)).sort()];
(async()=>{
 fs.mkdirSync(dest,{recursive:true});
 const b=await launch(chromium);
 try{
  const p=await b.newPage({offline:true});
  await p.setContent('<canvas id="v"></canvas>');
  await p.addScriptTag({content:files.map(f=>fs.readFileSync(path.join(src,f),'utf8')).join('\n')+`
   const imgs={},film=new Studio($('v'),k=>imgs[k]);
   window.strip=(i,w,h)=>{
     film.size(w,h);
     const sheet=document.createElement('canvas');sheet.width=w*4;sheet.height=h*4;
     const ctx=sheet.getContext('2d',{alpha:false});
     const {a,b}=cut(stops[i]);
     for(const [cell,s] of panelTimes(i).entries()){
       const k=s<=1?mix(a,b,s):mix(b,1,s-1);
       const seconds=mix(stops[i],stops[i+1],k);
       compose(film,cut(seconds),0,[0,0],0,seconds);
       if(film.g.getError())throw Error('GL '+i+' '+cell);
       ctx.drawImage(film.canvas,cell%4*w,Math.floor(cell/4)*h)
     }
     return sheet.toDataURL('image/webp',.695).split(',')[1]
   }
  `});
  for(const file of fs.readdirSync(path.join(base,'assets')).filter(f=>f.endsWith('.webp')&&f!=='title.webp')){
   await p.evaluate(async([key,s])=>{let im=new Image();im.src='data:image/webp;base64,'+s;await im.decode();imgs[key]=im},[file.slice(0,-5),fs.readFileSync(path.join(base,'assets',file),'base64')])
  }
  for(const [mode,w,h] of [['h',352,198],['v',164,354]]){
   await p.setViewportSize({width:w,height:h});
   for(let i=0;i<17;i++){
    if(process.argv.length>2&&!process.argv.slice(2).includes(String(i)))continue;
    const data=await p.evaluate(args=>strip(...args),[i,w,h]);
    fs.writeFileSync(path.join(dest,mode+i+'.webp'),Buffer.from(data,'base64'))
   }
   console.log(mode,'ready')
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
