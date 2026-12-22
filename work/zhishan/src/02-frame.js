// Direct parametric modelling for the reeling stand, drawing tools and scroll.
// vertex = position / normal / two texture coordinates / sRGB albedo + material.
class Lathe {
  constructor(){this.v=[];this.f=[]}
  surface(nx,ny,evalAt,col,mat=0,tex=[1,1]){
    const c=hex(col),start=this.v.length/12,eps=.00016;
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny,k=start+j*(nx+1)+i;
      const a=evalAt(u,v),p=a.slice(0,3);
      const n=a.length>=6?a.slice(3,6):unit(cross(minus(evalAt(min(1,u+eps),v),evalAt(max(0,u-eps),v)),minus(evalAt(u,min(1,v+eps)),evalAt(u,max(0,v-eps)))));
      this.v.push(...p,...n,u*tex[0],v*tex[1],...c,mat);
      if(i&&j)this.f.push(k-nx-2,k-nx-1,k-1,k-1,k-nx-1,k)
    }
    return this;
  }
  ell(p,r,c,m=0,n=32,rot=0){
    return this.surface(n,ceil2(n*.56),(u,v)=>{
      const a=u*TAU,b=(v-.5)*PI*.99995;
      const X=r[0]*cos(a)*cos(b),Y=r[1]*sin(b),Z=-r[2]*sin(a)*cos(b);
      return [p[0]+X*cos(rot)+Z*sin(rot),p[1]+Y,p[2]+Z*cos(rot)-X*sin(rot)]
    },c,m)
  }
  rod(a,b,rad,c,m=0,n=20,sq=1,taper=1){
    const axis=minus(b,a),N=unit(axis),L=Math.hypot(...axis),
          A=unit(cross(N,abs(N[2])>.88?[0,1,0]:[0,0,1])),B=cross(N,A),
          rx=Array.isArray(rad)?rad[0]:rad,ry=Array.isArray(rad)?rad[1]:rad,
          power=x=>Math.sign(x)*Math.pow(abs(x),sq);
    const w=min(rx,ry,L*.4)*.088,h=w/L;
    const profile=[[0,.001],[0,.89],[.25*h,.967],[h,1],[1-h,taper],[1-.25*h,.967*taper],[1,.89*taper],[1,.001*taper]];
    this.surface(n,7,(u,v)=>{
      let g=min(6,floor(v*7)),f=v*7-g;
      const [t,mul]=lerp3(profile[g],profile[g+1],f);
      const theta=TAU*u,x=power(cos(theta))*rx*mul,y=power(sin(theta))*ry*mul;
      return plus(plus(a,scale(axis,t)),plus(scale(A,x),scale(B,y)))
    },c,m,[1,max(.25,L)]);
    return this
  }
  box(a,b,w,h,c,m=0){return this.rod(a,b,[w/2,h/2],c,m,24,.18)}
  ring(p,axis,r,rr,c,m=0,n=32){
    const N=unit(axis),A=unit(cross(N,abs(N[2])>.88?[0,1,0]:[0,0,1])),B=cross(N,A);
    return this.surface(n,12,(u,v)=>plus(p,plus(scale(plus(scale(A,cos(u*TAU)),scale(B,sin(u*TAU))),r+rr*cos(v*TAU)),scale(N,rr*sin(v*TAU)))),c,m);
  }
  vase(p,profile,c,m=0,n=72){
    return this.surface(n,profile.length-1,(u,v)=>{
      const t=v*(profile.length-1),k=min(profile.length-2,floor(t)),[r,y]=lerp3(profile[k],profile[k+1],t-k);
      return plus(p,[r*cos(u*TAU),y,-r*sin(u*TAU)])
    },c,m)
  }
  rope(f,r,c,m=3,n=28,seg=7,reference=[0,0,1]){
    return this.surface(n,seg,(u,v)=>{
      const p=f(u),t=unit(minus(f(min(1,u+.0005)),f(max(0,u-.0005))));
      const A=unit(cross(t,reference)),B=cross(t,A),N=plus(scale(A,cos(v*TAU)),scale(B,sin(v*TAU)));
      return [...plus(p,scale(N,typeof r==='function'?r(u):r)),...N]
    },c,m)
  }
  bake(r){
    const g=r.g,vao=g.createVertexArray(),vb=g.createBuffer(),ib=g.createBuffer(),count=this.f.length;
    g.bindVertexArray(vao);
    g.bindBuffer(g.ARRAY_BUFFER,vb);g.bufferData(g.ARRAY_BUFFER,this.v instanceof Float32Array?this.v:Float32Array.from(this.v),g.STATIC_DRAW);
    for(let [i,n,b] of [[0,3,0],[1,3,3],[2,2,6],[3,4,8]]){
      g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,48,b*4);
    }
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,this.f instanceof Uint32Array?this.f:Uint32Array.from(this.f),g.STATIC_DRAW);
    g.bindVertexArray(null);this.v=[];this.f=[];
    return {vao,vb,ib,count}
  }
}
function ceil2(x){return Math.ceil(x)}
const solidVS=`
layout(location=0)in vec3 pos;
layout(location=1)in vec3 normal;
layout(location=2)in vec2 uv;
layout(location=3)in vec4 material;
out vec3 P,N;
out vec2 coord;
out vec4 M;
uniform vec3 base,rotation,sz;
mat3 rotation3(vec3 a){
  vec3 c=cos(a),s=sin(a);
  return mat3(c.z,s.z,0,-s.z,c.z,0,0,0,1)*mat3(c.y,0,-s.y,0,1,0,s.y,0,c.y)*mat3(1,0,0,0,c.x,s.x,0,-s.x,c.x);
}
void main(){
  mat3 R=rotation3(rotation);
  P=R*(pos*sz)+base;N=R*(normal/sz);
  coord=uv;M=material;gl_Position=project(P);
}
`;
const materialsGL=`
vec3 varnish(vec3 p,vec3 n,vec3 v,vec2 st,vec3 paint,float tag,float shadow){
  vec3 l=normalize(vec3(-.5,.88,.54));
  vec3 r=normalize(vec3(.63,.53,-.61));
  vec3 a=normalize(vec3(.04,.51,.92));
  vec3 H=normalize(v+l);
  float grain=hash(gl_FragCoord.xy)-.5;
  float gl=dot(n,l),fres=pow(1.-sat(dot(n,v)),3.);
  float broad=pow(sat(dot(n,H)),18.);
  float strip=pow(sat(dot(n,normalize(v+r))),24.);
  float rim=pow(sat(dot(n,r)),2.);
  float speckle=noise(st*vec2(92.,8.5));
  vec3 c=paint;
  float shine=.24;
  float tight=104.;
  vec3 tint=vec3(1.,.87,.68);
  float fill=.24;
  if(tag<.5){
    // grain cut along the long axis of the timber
    float k=noise(vec2(st.x*16.,st.y*3.1));
    float g=noise(vec2(st.x*31.+k*1.8,st.y*1.53));
    float line=noise(vec2(st.x*89.+k*5.2+g,st.y*2.43));
    c*=.67+.34*g+.21*line+.14*speckle;
    c*=vec3(1.,.93+.11*g,.83+.28*g);
    shine=.27+.12*g;
  }else if(tag<1.5){
    // brass
    c*=.85+speckle*.26;
    shine=.97;tight=77.;tint=vec3(1.,.81,.49);
    c*=.34+.84*sm(-.32,.35,reflect(-v,n).y);
    c+=.39*paint*fres;
  }else if(tag<2.5){
    // celadon
    c+=.024*speckle;shine=.86;tight=183.;
    vec3 h=reflect(-v,n);
    c+=.25*vec3(.97,.93,.8)*smoothstep(.69,.75,h.y)*sm(.25,.12,abs(h.x+.18));
    c+=fres*vec3(.18,.27,.23);
  }else if(tag<3.5){
    // filament
    shine=.65;fill=.63;c+=vec3(.072,.036,.012);
    c*=1.+.1*grain;
  }else if(tag<4.5){
    // combed silk
    float yarn=noise(st*vec2(197.,13.));
    c*=.79+.36*yarn+.12*grain+.19*speckle;shine=.38;fill=.34;
  }else if(tag<5.5){
    // wet or glazed surface
    c*=.65+.6*noise(st*45.);shine=1.1;tight=135.;
    c+=fres*vec3(.18,.24,.28);
  }else{
    c*=.88+.22*speckle;shine=.12;fill=.28;
  }
  float spec=pow(sat(dot(n,H)),tight)+.68*pow(sat(dot(n,normalize(v+a))),tight*.63);
  vec3 lit=c*(fill+vec3(.055,.093,.098)*(.55+.45*n.y)+vec3(.83,.756,.62)*sat(gl*.88+.12)*shadow+.31*rim);
  lit+=tint*shine*(.38*broad*shadow+strip*.77+spec*shadow);
  lit+=fres*vec3(.19,.26,.27)*(.47+rim);
  lit+=tint*rim*.087;
  return lit+.012*grain;
}
`;
const solidFS=`
in vec3 P,N;
in vec2 coord;
in vec4 M;
out vec4 C;
uniform float shade;
`+materialsGL+`
void main(){
  vec3 n=normalize(N),v=normalize(eye-P);
  if(dot(n,v)<0.)n=-n;
  C=vec4(varnish(P,n,v,coord,M.rgb,M.w,shade),focus(P));
}`;
function model(r,key,build,data={},fs=solidFS,name='model',vs=solidVS,trans=false){
  if(r.capture){r.capture(name,camGL+vs,camGL+fs);return}
  const g=r.g;
  if(!r.pool[key]){
    const o=new Lathe();build(o);r.pool[key]=o.bake(r)
  }
  const {vao,count}=r.pool[key];
  g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);
  if(trans){g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);g.depthMask(false)}
  r.uniforms(r.program(name,camGL+vs,camGL+fs),{base:[0,0,0],rotation:[0,0,0],sz:[1,1,1],shade:1,...data});
  g.bindVertexArray(vao);g.drawElements(g.TRIANGLES,count,g.UNSIGNED_INT,0);
  if(trans){g.depthMask(true);g.disable(g.BLEND)}
}
