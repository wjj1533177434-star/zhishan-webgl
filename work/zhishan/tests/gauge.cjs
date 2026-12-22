// Verify the radius on the actual helix, the route from the winding tip
// to the bore, both coloured leads and the laid wefts. Model units only.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const file=path.resolve(process.argv[2]||'../../outputs/织山_典藏版.html');
const report={sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')};
(async()=>{
 const b=await require('./launch.cjs')(chromium);
 try{
 const p=await b.newPage({offline:true});
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>studio?.tick);
 report.model=await p.evaluate(()=>{
   resting=true;stillAir();
   const gl=document.createElement('canvas').getContext('webgl2'),sh=shots[6];
   const N=73,tmp=new Float32Array(N*6*2),programs=new Map(),stats={};
   const buf=gl.createBuffer();gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buf);
   gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,tmp.byteLength,gl.DYNAMIC_READ);
   gl.enable(gl.RASTERIZER_DISCARD);
   function init(id,vs){
     const pr=gl.createProgram();
     function add(type,source){
       const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\n'+source);gl.compileShader(s);
       if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
       gl.attachShader(pr,s)
     }
     const centre=id==='coil'?'tube+mid':id==='silk'?'O':'p';
     const sample=vs.replace('void main(){','out vec3 axisPt; void main(){vec2 st=vec2(float(gl_VertexID)/72.,fract(float(gl_VertexID)*.618033989));')
               .replace(/gl_Position=project\(P\);/g,'gl_Position=project(P);axisPt='+centre+';');
     add(gl.VERTEX_SHADER,commonGL+camGL+sample);
     add(gl.FRAGMENT_SHADER,'precision highp float;out vec4 C;void main(){C=vec4(1.);}');
     gl.transformFeedbackVaryings(pr,['P','axisPt'],gl.INTERLEAVED_ATTRIBS);
     gl.linkProgram(pr);
     if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
     const unis=[];
     for(let i=0;i<gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);i++){
       const u=gl.getActiveUniform(pr,i);unis.push([u.name,u.type,gl.getUniformLocation(pr,u.name)])
     }
     programs.set(id,{pr,unis})
   }
   let which,spool=[],take=[],exit=[],lead=[],drop=[],origin=[],edge=[],packed=[],state;
   const d=(a,b)=>Math.hypot(...minus(a,b));
   let coilGap=0,outletGap=0,pickGap=0,edgeGap=0,joins=0,wind=0;
   const r={s:{ar:16/9,offset:[0,0],detail:0,port:0,res:[1920,1080],wall:0,eco:0},
     capture(){},flat(){},grid(id,vs,f,o){
       if(id==='coil'&&o.bed)return;
       if(id==='silk'&&o.threadKind===1)return;
       if(!['coil','eave-feed','blue-feed','silk'].includes(id))return;
       if(!programs.has(id))init(id,vs);
       const {pr,unis}=programs.get(id);
       const opts={...r.s,...o};gl.useProgram(pr);
       for(const [key,type,loc] of unis){
         const v=opts[key];if(v==null)continue;
         if(type===gl.INT)gl.uniform1i(loc,v);
         else if(typeof v==='number')gl.uniform1f(loc,v);
         else gl['uniform'+v.length+'fv'](loc,v);
       }
       const count=id==='silk'?2:1;
       gl.beginTransformFeedback(gl.POINTS);gl.drawArraysInstanced(gl.POINTS,0,N,count);gl.endTransformFeedback();
       gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,tmp);
       for(let k=0;k<count;k++){
         const ix=k*N*6;
         const label=id==='silk'?['working','','eye-to-pick','set','selvedge'][o.threadKind]:id;
         const slot=stats[label]??={samples:0,min:Infinity,max:-Infinity};
         for(let j=0;j<N;j++){
           const at=ix+6*j;
           const R=Math.hypot(tmp[at]-tmp[at+3],tmp[at+1]-tmp[at+4],tmp[at+2]-tmp[at+5]);
           slot.samples++;slot.min=min(R,slot.min);slot.max=max(R,slot.max)
         }
         const a=Array.from(tmp.slice(ix+3,ix+6)),z=Array.from(tmp.slice(ix+N*6-3,ix+N*6));
         if(id==='coil')spool.push(z);
         if(id==='eave-feed'||id==='blue-feed'){
           take.push(a);exit.push(z);
           if(which===15)outletGap=max(outletGap,d(z,o.end))
         }
         if(id==='silk'&&o.threadKind===2)lead[k]=[a,z];
         if(id==='silk'&&o.threadKind===0){origin[k]=a;drop[k]=z}
         if(id==='silk'&&o.threadKind===3)packed[k]=z;
         if(id==='silk'&&o.threadKind===4)edge[k]=[a,z];
       }
     }
   };
   for(which of [15,6]){
     for(let i=0;i<=300;i++){
       const t=i/300;r.s.motion=t;
       spool=[];take=[];exit=[];lead=[];drop=[];origin=[];edge=[];packed=[];
       shots[which].paint(r,t);
       if(take.length!==spool.length)throw Error('unthreaded bobbin');
       for(let j=0;j<take.length;j++){coilGap=max(coilGap,d(take[j],spool[j]));wind++}
       if(which===6){
         state=sh.action(t);
         for(let k=0;k<2;k++)edgeGap=max(edgeGap,d(packed[k],edge[k][0]),d(edge[k][1],origin[k]));
         const ships=[...(t<.89?[0]:[]),...(t>.195?[1]:[])];
         for(let j=0;j<ships.length;j++){
            const k=ships[j],ship=k?state.blue:state.red;
            const [x,y,z]=exit[j],c=cos(ship.angle),s=sin(ship.angle);
            const port=plus(ship.base,[x*c-y*s,x*s+y*c,z]);
            outletGap=max(outletGap,d(port,lead[k][1]));
            pickGap=max(pickGap,d(lead[k][0],drop[k]));joins++;
         }
       }
     }
   }
   if(gl.getError())throw Error('GPU readback error');
   return {representedRadius:silkSize.radius,turns:silkSize.turns,pitch:silkSize.span/silkSize.turns,coilGap,outletGap,pickGap,edgeGap,joins,wind,stats}
 });
 const s=report.model;
 report.passed=s.joins>490&&s.wind>650&&s.edgeGap<.000003&&s.outletGap<.000003&&s.pickGap<.000003&&s.coilGap<.000003&&
   Object.values(s.stats).every(a=>a.min>s.representedRadius-.000003&&a.max<s.representedRadius+.000003);
 console.log(s);assert(report.passed);
 }finally{
   const dir=path.resolve(__dirname,'../review/shuttles');fs.mkdirSync(dir,{recursive:true});
   fs.writeFileSync(path.join(dir,'gauge.json'),JSON.stringify(report,null,2));await b.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1});

