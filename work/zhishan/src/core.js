// Shared algebra. Normalized image coordinates start at the top left.
const PI=Math.PI,TAU=PI*2, sin=Math.sin, cos=Math.cos, sqrt=Math.sqrt, abs=Math.abs,
      min=Math.min,max=Math.max, floor=Math.floor, round=Math.round,
      clamp=(v,a=0,b=1)=>min(b,max(a,v)),
      mix=(a,b,t)=>a+(b-a)*t, smooth=t=>(t=clamp(t),t*t*(3-2*t)),
      phase=(a,b,x)=>smooth((x-a)/(b-a)), lerp3=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t)),
      plus=(a,b)=>a.map((x,i)=>x+b[i]), minus=(a,b)=>a.map((x,i)=>x-b[i]),
      dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),scale=(a,s)=>a.map(x=>x*s),
      unit=a=>scale(a,1/max(1e-8,Math.hypot(...a))),
      cross=(a,b)=>[a[1]*b[2]-b[1]*a[2],a[2]*b[0]-b[2]*a[0],a[0]*b[1]-b[0]*a[1]],
      hex=k=>[(k>>16)/255,((k>>8)&255)/255,(k&255)/255];
// Preserve the rate throughout the trip but feather both ends over 8%.
// Smoothstep is inverted first so its derivative does not double the peak.
function legTime(x){
 const u=.5-sin(Math.asin(clamp(1.-2.*x,-1,1))/3.);
 const edge=a=>a<.08?a*(a/.08)*(2.-a/.08):a;
 return u<.5?edge(u):1.-edge(1.-u)
}
function rng(seed=1){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
const $=id=>document.getElementById(id);
function camera(eye,target,fov,center=[.5,.5],roll=0){
  const dir=unit(minus(target,eye)),x=unit(cross(dir,[0,1,0])),y=cross(x,dir);
  return {eye,dir,side:plus(scale(x,cos(roll)),scale(y,sin(roll))),up:plus(scale(y,cos(roll)),scale(x,-sin(roll))),
    lens:1/Math.tan(fov*PI/360),center,fd:Math.hypot(...minus(target,eye))}
}
function project(c,p,ar){
  const v=minus(p,c.eye), k=.5*c.lens/dot(v,c.dir);
  return [c.center[0]+dot(v,c.side)*k/ar,c.center[1]-dot(v,c.up)*k]
}
const shots=[];
// Dimensions in the working shuttle's coordinate system. Scale once for
// the complete loom, leaving the tube, winding, outlet and yarn together.
const silkSize=Object.freeze({radius:.0175,bore:.832,eyeHeight:.132,shuttleZ:.1,ringR:.031,wireR:.0061,
  get eye(){return [-this.bore,0,this.eyeHeight+this.shuttleZ]},
  // Centre-to-centre pitch 0.0352. The narrow wooden tips fit under the rails.
  span:.88,turns:25,
  stockRadius(x){return .031+.020*phase(.44,.16,abs(x))},
  helix(u,feed=1){
    const x=this.span*(.5-u*feed),a=TAU*this.turns*feed*(u-1);
    const r=this.stockRadius(x)+this.radius;
    return [x,-sin(a)*r,cos(a)*r];
  },
  shaft(m,z){
    m.surface(64,28,(u,v)=>{
      const x=mix(-.582,.582,u),r=this.stockRadius(x);
      return [x,r*cos(TAU*v),z+r*sin(TAU*v)]
    },0xb76b30,0);
  }
});
const commonGL=String.raw`
precision highp float;
precision highp int;
uniform vec2 res;
uniform float ar,port,wall,motion,detail,eco;
#define PI 3.14159265359
#define TAU 6.28318530718
#define sat(x) clamp(x,0.,1.)
float sm(float a,float b,float t){float k=sat((t-a)/(b-a));return k*k*(3.-2.*k);}
vec2 ortho(vec2 uv,vec2 o){return (uv-o)*vec2(ar,1.);}
mat2 turn(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
float hash(vec2 p){
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float noise(vec2 x){
  vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){
  float n=noise(p)*.54;p=turn(.59)*p*2.11-7.;n+=noise(p)*.27;
  p=turn(.34)*p*2.08+13.;return n+.13*noise(p)+.06*noise(p*2.01);
}
vec2 fit(vec2 p,float ratio){return .5+(p-.5)*vec2(min(1.,ar/ratio),min(1.,ratio/ar));}
`;
const camGL=String.raw`
uniform vec3 eye,dir,side,up;
uniform vec2 center;
uniform float lens,fd;
vec4 project(vec3 p){
  vec3 v=p-eye;float d=dot(v,dir);
  float nearClip=clamp(fd*.18,.005,.08);
  return vec4(vec2(dot(v,side)/ar,dot(v,up))*lens+(center*vec2(2,-2)+vec2(-1,1))*d,d*(1.+.003125*nearClip)-nearClip,d);
}
float focus(vec3 p){return .5+.48*clamp((dot(p-eye,dir)-fd)/(.48*fd),-1.,1.);}
`;
const planeVS='out vec2 uv;void main(){vec2 st=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=vec2(st.x,1.-st.y);gl_Position=vec4(st*2.-1.,0.,1.);}';
class Studio {
  constructor(canvas,asset){
    const g=this.g=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true,stencil:false,powerPreference:'low-power',preserveDrawingBuffer:false});
    if(!g)throw Error('WebGL2 unavailable');
    // Film grain is explicit in the shader and stable under reverse playback.
    g.disable(g.DITHER);
    this.canvas=canvas;this.asset=asset;this.programs=new Map();this.images=new Map();this.grids=new Map();this.target=[];
    this.s={};this.pool={};this.high=g.getParameter(g.MAX_TEXTURE_SIZE);
    this.maxAniso=g.getExtension('EXT_texture_filter_anisotropic');
    this.bytes=0;this.tick=0;this.limit=72*1024*1024;
  }
  // Submit long before the first visible frame, inspect the link only on
  // completion. Querying COMPILE_STATUS here would stall on every cold shader.
  submit(id,vs,fs){
    if(this.programs.has(id))return this.programs.get(id);
    const g=this.g,p=g.createProgram();
    for(const [type,src] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
      const o=g.createShader(type);
      g.shaderSource(o,'#version 300 es\n'+commonGL+'\n'+src);
      g.compileShader(o);g.attachShader(p,o);g.deleteShader(o)
    }
    g.linkProgram(p);
    const code={id,p,u:null};this.programs.set(id,code);return code
  }
  program(id,vs,fs){
    const code=this.submit(id,vs,fs);
    if(code.u)return code;
    const g=this.g,p=code.p;
    if(!g.getProgramParameter(p,g.LINK_STATUS)){
      const log=g.getAttachedShaders(p).map(o=>g.getShaderInfoLog(o)).join(' ');
      throw Error(id+' '+g.getProgramInfoLog(p)+' '+log)
    }
    const u=[],len=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);
    for(let i=0;i<len;i++){
      const v=g.getActiveUniform(p,i);u.push([v.name,v.type,g.getUniformLocation(p,v.name)])
    }
    code.u=u;return code
  }
  uniforms(code,o){
    const g=this.g;
    g.useProgram(code.p);
    let slot=0;
    for(let [k,t,l] of code.u){
      let v=o[k]??this.s[k]; if(v==null)throw Error(code.id+': missing uniform '+k);
      if(t===g.SAMPLER_2D){
        g.activeTexture(g.TEXTURE0+slot);
        g.bindTexture(g.TEXTURE_2D,typeof v==='string'?this.image(v):v);
        g.uniform1i(l,slot++);
      }else if(t===g.FLOAT)g.uniform1f(l,v);
      else if(t===g.INT)g.uniform1i(l,v);
      else if(t===g.FLOAT_VEC2)g.uniform2fv(l,v);
      else if(t===g.FLOAT_VEC3)g.uniform3fv(l,v);
      else if(t===g.FLOAT_VEC4)g.uniform4fv(l,v);
      else if(t===g.FLOAT_MAT4)g.uniformMatrix4fv(l,false,v);
    }
  }
  image(key){
    const g=this.g;
    const hit=this.images.get(key);if(hit){hit.last=this.tick;return hit.tex}
    const pic=this.asset(key);
    if(!pic||!pic.width)throw Error('image not ready '+key);
    let tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
    if(this.maxAniso)g.texParameterf(g.TEXTURE_2D,this.maxAniso.TEXTURE_MAX_ANISOTROPY_EXT,2);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,pic);g.generateMipmap(g.TEXTURE_2D);
    const bytes=pic.width*pic.height*5.34;
    this.images.set(key,{tex,last:this.tick,bytes});this.bytes+=bytes;return tex
  }
  prune(){
    if(this.bytes>this.limit)for(const [id,x] of [...this.images].sort((a,b)=>a[1].last-b[1].last)){
      if(x.last===this.tick)break;
      this.g.deleteTexture(x.tex);this.images.delete(id);this.bytes-=x.bytes;if(this.bytes<this.limit)break;
    }
  }
  targetAt(i){
    const g=this.g,w=this.canvas.width,h=this.canvas.height;
    if(!this.target[i]){
      const tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null);
      const depth=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,depth);
      g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,w,h);
      const fb=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,fb);
      g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,tex,0);
      g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,depth);
      if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('No colour target');
      this.target[i]={tex,fb,depth}
    }
    const o=this.target[i];g.bindFramebuffer(g.FRAMEBUFFER,o.fb);
    g.depthMask(true);g.clear(g.DEPTH_BUFFER_BIT);return o.tex
  }
  size(w,h){
    const g=this.g,canvas=this.canvas;
    if(w!==canvas.width||h!==canvas.height){
      for(const t of this.target){g.deleteTexture(t.tex);g.deleteRenderbuffer(t.depth);g.deleteFramebuffer(t.fb)}
      this.target=[];canvas.width=w;canvas.height=h;g.viewport(0,0,w,h)
    }
  }
  flat(id,frag,o={}){
    const g=this.g;
    g.disable(g.DEPTH_TEST);g.disable(g.BLEND);g.bindVertexArray(null);
    this.uniforms(this.program(id,planeVS,'in vec2 uv;out vec4 C;\n'+frag),o);g.drawArrays(g.TRIANGLES,0,3);
  }
  grid(id,vert,frag,o,nx,ny,instances=1,blend=false){
    const g=this.g,key=nx+'x'+ny;
    let grid=this.grids.get(key);
    if(!grid){
      const vao=g.createVertexArray();g.bindVertexArray(vao);
      const vb=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,vb);
      let p=new Float32Array(2*(nx+1)*(ny+1)),i=0;
      for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){p[i++]=x/nx;p[i++]=y/ny}
      g.bufferData(g.ARRAY_BUFFER,p,g.STATIC_DRAW);
      g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
      const ib=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);
      const small=(nx+1)*(ny+1)<=65535;
      let indices=new (small?Uint16Array:Uint32Array)(nx*ny*6);i=0;
      for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
        let a=y*(nx+1)+x,b=a+nx+1;
        indices[i++]=a;indices[i++]=a+1;indices[i++]=b;
        indices[i++]=b;indices[i++]=a+1;indices[i++]=b+1
      }
      g.bufferData(g.ELEMENT_ARRAY_BUFFER,indices,g.STATIC_DRAW);
      grid={vao,vb,ib,small};this.grids.set(key,grid)
    }
    g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.bindVertexArray(grid.vao);
    if(blend){g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);g.depthMask(false)}
    this.uniforms(this.program(id,'layout(location=0) in vec2 st;\n'+camGL+vert,'out vec4 C;\n'+camGL+frag),o);
    g.drawElementsInstanced(g.TRIANGLES,nx*ny*6,grid.small?g.UNSIGNED_SHORT:g.UNSIGNED_INT,0,instances);
    if(blend){g.depthMask(true);g.disable(g.BLEND)}
  }
  frame(i,t,wall=0,detail=0,eco=0,offset=[0,0]){
    this.tick++;this.s={ar:this.canvas.width/this.canvas.height,res:[this.canvas.width,this.canvas.height],port:this.canvas.width/this.canvas.height<.93?1:0,wall,motion:t,detail,eco,offset};
    const tex=this.targetAt(0);shots[i].paint(this,t);
    this.g.bindFramebuffer(this.g.FRAMEBUFFER,null);
    this.flat('test-show',testShow,{pic:tex,blur:shots[i].blur||0});
    this.prune();
  }
}
const testShow=String.raw`
uniform sampler2D pic;
uniform float blur;
void main(){
  vec2 p=vec2(uv.x,1.-uv.y);vec4 a=texture(pic,p);
  vec3 c=a.rgb;
  float b=blur*abs(a.a-.5)*res.y/1100.;
  if(b>.55){
    vec2 z=vec2(0,1);
    for(int j=0;j<12;j++){
      z=mat2(-.737,.675,-.675,-.737)*z;
      c+=texture(pic,p+z*sqrt((float(j)+.5)/12.)*b/res).rgb;
    }
    c/=13.;
  }
  c+=.018*(hash(gl_FragCoord.xy)-.5);
  C=vec4(c,1);
}
`;
