// Track the highlighted pick, brass eye and the presser on the deployed build.
// Use the unmodified centreline expressions in the production vertex shaders.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const file=path.resolve(process.argv[2]||'../../outputs/织山_典藏版.html');
const report={sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')};
(async()=>{
 const browser=await require('./launch.cjs')(chromium);
 try{
 const pg=await browser.newPage({offline:true});
 await pg.goto(pathToFileURL(file).href);
 await pg.waitForFunction(()=>studio?.tick);
 report.samples=await pg.evaluate(()=>{
   resting=true;stillAir();
   const gl=document.createElement('canvas').getContext('webgl2'),prog=new Map();
   gl.enable(gl.RASTERIZER_DISCARD);
   const buf=gl.createBuffer();gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buf);
   gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,24,gl.DYNAMIC_READ);
   function ends(id,vs,o){
     if(!prog.has(id)){
       const pr=gl.createProgram();
       function add(type,code){
         const shader=gl.createShader(type);
         gl.shaderSource(shader,'#version 300 es\n'+code);gl.compileShader(shader);
         if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
         gl.attachShader(pr,shader);
       }
       const v=vs.replace('void main(){','void main(){vec2 st=vec2(float(gl_VertexID),0.);')
                 .replace('gl_Position=project(P);','P=p; gl_Position=project(P);');
       add(gl.VERTEX_SHADER,commonGL+camGL+v);
       add(gl.FRAGMENT_SHADER,'precision highp float;out vec4 C;void main(){C=vec4(1.);}');
       gl.transformFeedbackVaryings(pr,['P'],gl.INTERLEAVED_ATTRIBS);gl.linkProgram(pr);
       if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
       const unis=[];
       for(let ix=0;ix<gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);ix++){
         const u=gl.getActiveUniform(pr,ix);unis.push([u.name,gl.getUniformLocation(pr,u.name)]);
       }
       prog.set(id,{pr,unis});
     }
     const {pr,unis}=prog.get(id);
     gl.useProgram(pr);
     for(const [key,loc] of unis){
       const x=o[key];
       if(typeof x==='number')gl.uniform1f(loc,x);
       else if(x?.length===3)gl.uniform3fv(loc,x);
       else if(x?.length===2)gl.uniform2fv(loc,x);
     }
     gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,2);gl.endTransformFeedback();
     const xy=new Float32Array(6);
     gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,xy);
     return [Array.from(xy.slice(0,3)),Array.from(xy.slice(3))];
   }
   const gap=(a,b)=>Math.hypot(...minus(a,b));
   let first,second,live,cloth,link;
   const r={capture(){},s:{ar:1.82,offset:[0,0],detail:0,port:0,wall:0},
     flat(id,f,o){cloth=o},
     grid(id,v,f,o){
       if(id==='loose-pick')live=ends(id,v,o);
       if(id==='last-pick'){
         if(o.part)second=ends(id,v,o);
         else first=ends(id,v,o);
       }
       if(id==='tail')link=ends(id,v,o);
     }
   };
   const shot=shots[7],contacts=[];
   let peak=0,free=0,eye=0,tail=0,checked=0,hull=Infinity,guide=Infinity,turn=Infinity,base=Infinity;
   for(let n=0;n<=2000;n++){
     const t=n/2000;r.s.motion=t;live=null;
     shot.paint(r,t);
     const {eyelet,origin,pattern}=shot.trace;
     const {red,blue,edge}=cloth;
     eye=max(eye,gap(second[1],eyelet));
     tail=max(tail,gap(link[0],edge),gap(link[1],plus(blue,scale([silkSize.bore*cos(-.25),silkSize.bore*sin(-.25),silkSize.eyeHeight],shot.boatSize))));
     free=max(free,gap(first[1],second[0]));
     if(t>=.13)guide=min(guide,eyelet[0]-origin[0]);
     hull=min(hull,blue[0]-red[0]-2*shot.boatSize*.91);
     if(live){
       checked++;
       peak=max(peak,gap(live[1],first[0]));
       turn=min(turn,-live[0][2]);
     }
     if(shot.contacts.includes(t)){
       const {comb,combSize,press,grade,load}=pattern;
       let misregister=0;
       // Surface centres of every tooth at the instant of maximum travel.
       for(let i=-21;i<=21;i++){
         const w=(comb[0]+i*.029*combSize)*56;
         misregister=max(misregister,abs(w-round(w)));
       }
       const x=first[0][0],limit=.609*combSize-abs(x-comb[0]);
       base=min(base,limit);
       contacts.push({t,pick:live,guide:eyelet,anchor:first[0],press,grade,load,misregister,limit});
     }
   }
   if(gl.getError())throw Error('GPU readback failed');
   return {frames:2001,checked,peak,eye,tail,free,minimumShuttleSeparationX:hull,
     eyeOutside:guide,turnUnder:turn,teethCoverage:base,contacts};
 });
 const s=report.samples;
 report.passed=s.peak<1e-6&&s.eye<1e-6&&s.tail<1e-6&&s.free<1e-6&&s.checked>600&&s.contacts.length===6&&
    s.minimumShuttleSeparationX>0&&s.eyeOutside>0&&s.turnUnder>0&&s.teethCoverage>0&&
    s.contacts.every(a=>a.press===1&&a.grade===1&&a.load===0&&a.misregister<1e-7);
 console.log({...s,contacts:s.contacts.length,passed:report.passed});assert(report.passed);
 }finally{
   fs.mkdirSync(path.resolve(__dirname,'../review/packing'),{recursive:true});
   fs.writeFileSync(path.resolve(__dirname,'../review/packing/continuity.json'),JSON.stringify(report,null,2));
   await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1});

