// Optional linear companion. Every frame comes from the offline WebGL build.
// Each leg has its own timestamped stream. Completed legs can be reused on resume.
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {spawn,spawnSync}=require('node:child_process'),{once}=require('node:events');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),work=path.dirname(root),out=path.resolve(work,'../outputs');
const file=path.resolve(process.argv[2]||path.join(out,'织山_典藏版.html'));
const audio=path.join(work,'rushes/score.wav');
const ff=process.env.FFMPEG||'ffmpeg';
const fps=50,w=1920,h=1080,mode='png';
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const src=sha(file),version=sha(__filename);
const cache=path.join(work,'rushes','print-'+src.slice(0,10)+'-'+version.slice(0,6));
const review=path.join(root,'review','print');fs.mkdirSync(cache,{recursive:true});fs.mkdirSync(review,{recursive:true});
const report={sha256:src,script:version,audioSha:sha(audio),width:w,height:h,fps,mode,segments:[],errors:[]};
const save=()=>fs.writeFileSync(path.join(review,'render.json'),JSON.stringify(report,null,2));
const options=['-hide_banner','-nostdin','-loglevel','error','-y'];
(async()=>{
 const b=await require('../tests/launch.cjs')(chromium);
 try{
  const pg=await b.newPage({offline:true,viewport:{width:w,height:h}});pg.on('pageerror',e=>report.errors.push(e.message));
  await pg.goto(pathToFileURL(file).href);
  await pg.waitForFunction(()=>studio?.tick&&!dirty);
  const ends=await pg.evaluate(async([w,h,mode])=>{
   resting=true;stillAir();
   const imgs={};
   for(const [key,data] of Object.entries(DATA)){let x=new Image();x.src='data:image/webp;base64,'+data;await x.decode();imgs[key]=x}
   const el=document.createElement('canvas'),r=new Studio(el,k=>imgs[k]);
   r.size(w,h);
   window.printFrame=t=>{
     compose(r,cut(t),0,[0,0],0,t,0,0);
     const uri=el.toDataURL('image/'+mode,.994);
     if(r.g.getError()||r.g.isContextLost()||uri.length<100)throw Error('failed frame '+t);
     return uri.slice(uri.indexOf(',')+1)
   };
   return stops
  },[w,h,mode]);
  const list=[];
  for(let i=0;i<ends.length-1;i++){
   const leg=String(i).padStart(2,'0'),frames=(ends[i+1]-ends[i])*fps;
   const name=leg+'.mp4',dest=path.join(cache,name),tag=dest+'.json';
   list.push("file '"+name+"'");
   if(fs.existsSync(tag)&&fs.existsSync(dest)){
     const completed=JSON.parse(fs.readFileSync(tag,'utf8'));
     if(completed.sha===sha(dest)&&completed.frames===frames){report.segments.push(completed);console.log('reuse',name);continue}
   }
   const start=Date.now();
   const enc=spawn(ff,[...options,'-f','image2pipe','-framerate',String(fps),'-c:v',mode==='png'?'png':'mjpeg','-threads','3','-i','pipe:0','-an',
    '-vf',mode==='png'?'scale=in_range=full:out_range=tv:out_color_matrix=bt709':'scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv',
    '-vcodec','libx264','-threads','7','-preset','fast','-crf','16','-pix_fmt','yuv420p','-color_trc','bt709','-color_primaries','bt709','-colorspace','bt709','-g','100','-video_track_timescale','50000',dest],{windowsHide:true,stdio:['pipe','ignore','inherit']});
   const ended=once(enc,'close');let fault;
   enc.stdin.on('error',e=>fault=e);
   try{
    for(let j=0;j<frames;j++){
     const frame=await pg.evaluate(t=>printFrame(t),ends[i]+j/fps);
     if(fault)throw fault;
     const data=Buffer.from(frame,'base64');
     if(!enc.stdin.write(data))await once(enc.stdin,'drain');
     if(j%100===49)console.log(leg,j+1,frames,((Date.now()-start)*.001).toFixed(1))
    }
   }finally{enc.stdin.end()}
   const [code]=await ended;assert.equal(code,0);
   const record={i,start:ends[i],end:ends[i+1],frames,sha:sha(dest),bytes:fs.statSync(dest).size};
   fs.writeFileSync(tag,JSON.stringify(record));report.segments.push(record);save();console.log('done',name)
  }
  const manifest=path.join(cache,'index.txt');fs.writeFileSync(manifest,list.join('\n')+'\n');
  const movie=path.join(out,'织山_无字连映.mp4');
  const mux=spawnSync(ff,[...options,'-f','concat','-safe','1','-i',manifest,'-i',audio,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','256k','-ar','44100','-metadata','title=织山','-movflags','+faststart',movie],{windowsHide:true,stdio:'inherit'});
  assert.equal(mux.status,0);assert(!report.errors.length);report.movie=sha(movie);report.bytes=fs.statSync(movie).size;report.passed=true
 }finally{save();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
