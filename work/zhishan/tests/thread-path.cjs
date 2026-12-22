// Inspect the very centre lines used in the edition with transform feedback.
// Only calls WebGL methods in an offline page. Positions are in model units.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const html=path.resolve(process.argv[2]||'../../outputs/织山_典藏版.html');
const folder=path.resolve(__dirname,'../review/continuous');
const results={sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(html)).digest('hex')};
(async()=>{
 const b=await require('./launch.cjs')(chromium);
 try{
  const page=await b.newPage({offline:true});
  await page.goto(pathToFileURL(html).href);
  await page.waitForFunction(()=>studio?.tick);
  results.geometry=await page.evaluate(()=>{
   resting=true;stillAir();
   const gl=document.createElement('canvas').getContext('webgl2'),s=shots[10];
   const count=26,N=984;
   function make(type,code){
     let x=gl.createShader(type);gl.shaderSource(x,'#version 300 es\n'+code);gl.compileShader(x);
     if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x
   }
   const program=gl.createProgram();
   gl.attachShader(program,make(gl.VERTEX_SHADER,commonGL+s.through+`
    out vec4 samplePoint;
    void main(){
     samplePoint=path(float(gl_VertexID)/984.,float(gl_InstanceID));
     gl_Position=vec4(0.,0.,0.,1.);
    }`));
   gl.attachShader(program,make(gl.FRAGMENT_SHADER,'precision highp float;out vec4 col;void main(){col=vec4(1.);}'));
   gl.transformFeedbackVaryings(program,['samplePoint'],gl.INTERLEAVED_ATTRIBS);
   gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);
   const buf=gl.createBuffer(),data=new Float32Array(count*(N+1)*4);
   gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,buf);gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,data.byteLength,gl.DYNAMIC_READ);
   gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buf);gl.enable(gl.RASTERIZER_DISCARD);
   let prev=-1,frames=0,maxStep=0,maxOffset=0,reedChecks=0,maxY=0,minClear=10,maxEye=0,eyeChecks=0;
   const crossings=[],maxCross=[],t0=s.stopsAt;
   let above=0,below=0,rodClear=1,rodGap=0,rodChecks=0,minBends=Infinity,protectedNormals=0;
   function uniform(k,v){gl.uniform4fv(gl.getUniformLocation(program,k),v)}
   for(let j=0;j<6;j++)for(let frame=0;frame<=50;frame++){
     const state=s.movement(j,frame/50);
     const {w,g,h,first,second,lift,raise,k,dir,open,run}=state;
     uniform('prep',[w,g,h,run]);uniform('lease',[1.831-first,1.831-second,lift,raise]);uniform('beat',[k,.117*dir*open,0,0]);
     gl.beginTransformFeedback(gl.POINTS);
     gl.drawArraysInstanced(gl.POINTS,0,N+1,count);gl.endTransformFeedback();
     gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,data);
     if(gl.getError()!==0)throw Error('transform feedback');
     frames++;let n=0;
     for(let i=0;i<count;i++){
      const slot=(i-12.5)*.11,eye=t0.harness+(i%2*2-1)*.269;
      let did=false,bends=0;
      for(let a=1;a<=N;a++){
       let p=(i*(N+1)+a)*4,x=data[p],y=data[p+1],z=data[p+2],r=data[p+3];
       let dx=x-data[p-4],dy=y-data[p-3],dz=z-data[p-2];
       const d=Math.sqrt(dx*dx+dy*dy+dz*dz);
       if(!(d>=0&&r>0))throw Error('nonfinite or broken centre line');
       maxStep=Math.max(maxStep,d);
       if(a/N<=.122||(a-1)/N>.74)continue;
       if(dz<-.00005)throw Error('reversed span '+[j,frame,i,a,dz]);
       if(Math.abs(z-t0.reed)<=.054){
        reedChecks++;maxOffset=Math.max(maxOffset,Math.abs(x-slot));
        maxY=Math.max(maxY,Math.abs(y));minClear=Math.min(minClear,.055-.0125-Math.abs(x-slot)-r*.0146);
       }
       if(!did&&z>=t0.reed){n++;did=true;
        if(crossings[i]==null)crossings[i]=[j,frame/50];
       }
       if(j>=3&&Math.abs(z+3.89)<.66){
        let front=z>-3.89,dist=front?1.831-second+slot:1.831-first-slot;
        if(dist>.447){
         const dz=z+(front?3.35:4.43);
         const gap=Math.hypot(dz,y)-.133-.0146*r;
         rodClear=Math.min(rodClear,gap);rodChecks++;
         if(Math.abs(dz)<.0021){
           const wanted=(i%2*2-1)*(front?-1:1);
           if(y*wanted<0)throw Error('warp on wrong face');
           if(y>0)above++;else below++;
           if(j===3)rodGap=Math.max(rodGap,gap);
         }
         if(j===3&&frame===50&&gap<.0005)bends++;
         if(gap<.0005)protectedNormals++;
        }
       }
       if(j>=4&&raise===0&&z-dz<=eye&&eye<=z&&dz>0){
        const y0=y-(z-eye)/dz*dy;
        maxEye=Math.max(maxEye,Math.abs(y0-lift*(i%2*2-1)));eyeChecks++;
       }
      }
      if(j===3&&frame===50)minBends=Math.min(minBends,bends);
     }
     if(n<prev)throw Error('an end vanished');if(n>prev)maxCross.push(n);prev=n
   }
   return {frames,lanes:count,vertices:count*(N+1)*frames,reedChecks,maxOffset,maxY,minClear,maxStep,eyeChecks,maxEye,above,below,rodClear,rodGap,rodChecks,minBends,protectedNormals,crossings,maxCross}
  });
  let a=results.geometry;
  console.log(JSON.stringify({...a,crossings:[a.crossings[0],a.crossings.at(-1)]}));
  assert(a.maxStep<.023&&a.minClear>.02&&a.eyeChecks>1500&&a.maxEye<.009);
  assert(a.rodChecks>100000&&a.rodClear>=0&&a.rodGap<.0006&&a.minBends>20&&a.above*a.below>0);
  assert(a.crossings.length===26&&a.crossings.every(([j])=>j===1));
  results.passed=true;
 }finally{fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,'paths.json'),JSON.stringify(results,null,2));await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
