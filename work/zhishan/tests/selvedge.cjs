// Audit the final vermilion pick in the assembled offline film. Sample the
// actual deployed vertex shader. A diagnostic program captures the two ends
// of every segment, independently of depth of field and rasterization.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const file=path.resolve(process.argv[2]||'../../outputs/织山_典藏版.html');
const target=path.join(__dirname,'../review/continuous/selvedge.json');
const report={sha256:require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),views:[]};
(async()=>{
 const browser=await require('./launch.cjs')(chromium);
 try{
 const p=await browser.newPage({offline:true});
 await p.goto(pathToFileURL(file).href);await p.waitForFunction(()=>studio?.tick);
 report.views=await p.evaluate(async()=>{
  resting=true;stillAir();
  const gl=document.createElement('canvas').getContext('webgl2');
  function compile(type,str){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,'#version 300 es\n'+str);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   return shader;
  }
  const program=gl.createProgram(),sink=gl.createBuffer(),req={};
  let ready=false;
  function init(vs){
    const main=vs.replace('void main(){','void main(){vec2 st=vec2(float(gl_VertexID),.0);').replace('gl_Position=project(P);','P=p; gl_Position=project(P);');
    gl.attachShader(program,compile(gl.VERTEX_SHADER,commonGL+camGL+main));
    gl.attachShader(program,compile(gl.FRAGMENT_SHADER,'precision highp float;out vec4 C;void main(){C=vec4(1.);}'));
    gl.transformFeedbackVaryings(program,['P'],gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,sink);gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,24,gl.DYNAMIC_READ);
    for(const k of ['origin','eyelet','part','relax','drawn','raised'])req[k]=gl.getUniformLocation(program,k);
    gl.enable(gl.RASTERIZER_DISCARD);ready=true;
  }
  let parts=[];
  const r={capture(){},flat(){},s:{},grid(id,vs,fs,o){
    if(id!=='last-pick')return;
    if(!ready)init(vs);
    for(const k of ['part','relax','drawn','raised'])gl.uniform1f(req[k],o[k]);
    for(const k of ['origin','eyelet'])gl.uniform3fv(req[k],o[k]);
    gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,2);gl.endTransformFeedback();
    let values=new Float32Array(6);gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,values);
    parts.push([Array.from(values.slice(0,3)),Array.from(values.slice(3))]);
  }};
  const gap=(a,b)=>Math.hypot(...minus(a,b));
  return [1.865,1.333,1,390/844].map(ar=>{
    r.s={ar,port:ar<.93?1:0,wall:2,detail:0,offset:[0,0],eco:0};
    let rootError=0,unbroken=0,eyeError=0,closed=null,openMiss=0,frames=0,left=0,right=0;
    const ref=shots[7].root;
    const check=(t,first=false)=>{
      parts=[];r.s.motion=t;
      if(first)shots[7].paint(r,t);
      else {r.toScissors=legTime(cut(130+7*(.048+.952*t)).x);shots[16].paint(r,t)}
      const a=shots[7].trace,rel=a.relax;
      const A=parts[0],B=parts[1];
      frames++;
      if(!first||t>=.859)rootError=max(rootError,gap(ref,A[0]));
      if(B)eyeError=max(eyeError,gap(B[1],a.eyelet));
      if(!rel){
        left++;
        unbroken=max(unbroken,gap(A[1],B[0]));
      }else right++;
      if(!first){
        let {axis,open,hinge}=shots[16].trace;
        if(t<=.514&&rel>0)openMiss++;
        if(t===.514){
          const at=plus(hinge,[-.395*cos(axis),-.395*sin(axis),0]);
          closed={t,open,second:130+7*(.048+.952*t),point:at,error:gap(at,A[1])};
        }
      }
    };
    for(let i=0;i<=500;i++)check(i/500,true);
    for(let i=0;i<=500;i++)check(i/500);
    if(gl.getError())throw Error('GPU feedback error');
    return {ar,ref,frames,left,right,rootError,eyeError,unbroken,openMiss,closed};
  });
 });
 report.passed=report.views.every(v=>v.unbroken<.000001&&v.rootError<.000001&&v.eyeError<.000001&&v.closed.error<.000001&&v.closed.open===0&&!v.openMiss);
 console.log(report.views[0]);assert(report.passed)
 }finally{fs.writeFileSync(target,JSON.stringify(report,null,2));await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
