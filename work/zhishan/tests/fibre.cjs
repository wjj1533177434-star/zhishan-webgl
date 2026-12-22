// Read the working shader, including its moving return and the flexible part
// leading to the eye. Sample the nearest points on the lifted warp ends.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const base=path.resolve(__dirname,'..'),dir=path.join(base,'src');
const files=['core.js','story.js',...fs.readdirSync(dir).filter(n=>/^\d+.*\.js$/.test(n))];
const code=files.map(n=>fs.readFileSync(path.join(dir,n),'utf8')).join('\n');
(async()=>{
const b=await require('./launch.cjs')(chromium);
try{
const page=await b.newPage({offline:true});await page.setContent('<canvas></canvas>');
await page.addScriptTag({content:code});
const value=await page.evaluate(()=>{
 const gl=document.querySelector('canvas').getContext('webgl2');
 const pr=gl.createProgram(),buf=gl.createBuffer();
 function make(type,code){
  const x=gl.createShader(type);gl.shaderSource(x,'#version 300 es\n'+code);gl.compileShader(x);
  if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));
  gl.attachShader(pr,x);
 }
 let study;
 shots[6].paint({inShed:{},s:{detail:0,offset:[0,0],ar:1.78,eco:0},flat(){},grid(id,v){if(id==='silk')study=v}},.042);
 const count=136,turns=128,body=16*55,edge=192,samples=count+turns+2*body+1+edge,frames=601;
 make(gl.VERTEX_SHADER,commonGL+study.split('void main()')[0]+`
   out vec4 samplePoint;
   void main(){
    int side=gl_VertexID/${samples};
    int i=gl_VertexID-side*${samples}-${edge};
    vec4 pick=side==0?scarlet:jade;
    vec3 E=side==0?eyeRed:eyeBlue;
    float m=side==0?-1.:1.;
    float u=i<${body}?float(i)/16.-55.:i<${body+turns}?float(i-${body})/${turns}.:1.+float(i-${body+turns})/16.;
    float t=float(i-${samples-count-1-edge})/${count}.;
    vec3 pos=i<0?selvedge(1.+float(i)/${edge}.,0.,pick,m):t>0.?lead(t,pick,m,E):weft(min(pick.x,u),0.,m,pick);
    samplePoint=vec4(pos,threadR);
    gl_Position=vec4(0.,0.,0.,1.);
   }`);
 make(gl.FRAGMENT_SHADER,'precision highp float;out vec4 C;void main(){C=vec4(1.);}');
 gl.transformFeedbackVaryings(pr,['samplePoint'],gl.INTERLEAVED_ATTRIBS);
 gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
 const send=['scarlet','jade','eyeRed','eyeBlue','nearRed','nearBlue'].map(q=>gl.getUniformLocation(pr,q));
 gl.useProgram(pr);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buf);
 const data=new Float32Array(frames*samples*2*4);
 gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,data.byteLength,gl.DYNAMIC_READ);
 gl.enable(gl.RASTERIZER_DISCARD);gl.beginTransformFeedback(gl.POINTS);
 const states=[];
 for(let i=0;i<frames;i++){
   let t=i/(frames-1),s=shots[6].action(t);states.push(s);
   gl.uniform4fv(send[0],s.red.pick);gl.uniform4fv(send[1],s.blue.pick);gl.uniform3fv(send[2],s.red.eye);gl.uniform3fv(send[3],s.blue.eye);
   gl.uniform4fv(send[4],[...s.red.base,s.red.angle]);gl.uniform4fv(send[5],[...s.blue.base,s.blue.angle]);
   gl.drawArrays(gl.POINTS,0,2*samples);
 }
 gl.endTransformFeedback();gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,data);
 if(gl.getError())throw Error('WebGL');
 const result={frames,total:data.length/4,lead:{nearest:10,errors:0},selvedge:{nearest:10,errors:0},pick:{nearest:10,errors:0},radius:null,eye:0,mid:2,edge:null};
 function h(y){const v=max(0,y-.736);return v<.91?v:.91+.296*(1-Math.exp((.91-v)/.296))}
 for(let i=0;i<frames;i++){
   const state=states[i];
   for(let side=0;side<2;side++){
    const ship=side?state.blue:state.red;
    let before=false;
    for(let j=0;j<samples;j++){
     const a=4*((2*i+side)*samples+j),x=data[a],y=data[a+1],z=data[a+2],r=data[a+3];
     if(result.radius===null)result.radius=r;
     const margin=(side?x:-x)-r;
     if(margin<result.mid){ result.mid=margin; result.edge={i,side,j,x,y,z}; }
     if(result.radius!==r||!Number.isFinite(x+y+z))throw Error('invalid yarn');
     if(j===samples-1)result.eye=max(result.eye,Math.hypot(x-ship.eye[0],y-ship.eye[1],z-ship.eye[2]));
     if(j>0&&x===data[a-4]&&y===data[a-3]&&z===data[a-2])continue;
     const mark=j<edge?result.selvedge:j>samples-count-1?result.lead:result.pick;
     const gap=.402*(1-ship.pick[2]);
     for(let m of [-1,1]){
      if(x*m<-.04)continue;
      const X=x*m-.061,lift=(m<0?state.red:state.blue).pick[3];
      let a=(X-h(y)*gap)/.228;
      if(a>55.6||a<-.6)continue;
      for(let n=clamp(floor(a),0,55);n<=min(55,Math.ceil(a));n++){
       let dx=X-.228*n,sign=n%2?-lift:lift;
       if(abs(dx-h(y)*gap)>.1||abs(z-sign*h(y))>.121)continue;
       // The lifted strand is straight through the mouth with a rounded
       // runout above the shuttle and a clamp below the fabric line.
       let b=y,dd=10;
       for(let k=0;k<5;k++){
        let d=h(b),slope=b<=.736?0:b<1.646?1:Math.exp((1.646-b)/.296);
        let u=dx-d*gap,v=z-sign*d-.009*sin(n*9.2)*phase(1.9,4,b);
        dd=min(dd,u*u+v*v+(b-y)*(b-y));
        let correction=(y-b+slope*(u*gap+v*sign))/(1+slope*slope*(gap*gap+sign*sign));
        if(abs(correction)<.0000001)break;
        b+=correction;
       }
       const dist=sqrt(dd)-.014-r;
       if(dist<mark.nearest){mark.nearest=dist;mark.where={i,t:i/(frames-1),side,j,n,x,y,z,m}}
       if(dist<-.00001){mark.errors++;if(!before){(mark.spans??=[]).push(i);before=true}}
      }
     }
    }
   }
 }
 return result;
});
for(const m of [value.lead,value.pick,value.selvedge])if(m.spans){let a=[...new Set(m.spans)],rows=[];for(let i of a){let b=rows[rows.length-1];if(b&&i-b[1]===1)b[1]=i;else rows.push([i,i])}m.spans=rows;}
console.log(JSON.stringify(value));
value.passed=value.mid>=0&&value.eye<.00001&&value.lead.errors===0&&value.pick.errors===0&&value.selvedge.errors===0&&Math.abs(value.radius-.0175)<1e-7;
fs.writeFileSync(path.join(base,'review/shuttles/continuity.json'),JSON.stringify(value,null,2));assert(value.passed);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

