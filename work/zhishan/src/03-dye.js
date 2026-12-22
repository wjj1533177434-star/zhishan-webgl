// A falling bead and the ring that follows share a birth time and a contact point.
// The red surface is intersected by the camera ray, so the circles keep their perspective.
(()=>{

// The bottom contact curve is also the source for score.py. A detached drop
// no longer rides up with the pole. Its first intersection fixes the ring.
const lengths=[2.458,2.210,2.63,2.35,2.267];
function poleY(t){
 const h=phase(.04,.83,t);
 return mix(.11,3.373,h)+.025*sin(9*t)*sin(PI*h)
}
function bottom(j,u,t){
 const lift=poleY(t),x=(j-2+(u-.5)*.975)*.405,R=Math.pow(max(0,sin(PI*u)),.55);
 const wind=.064*sin(4.9+lift*3.6)+.041*sin(x*4+5.6);
 const sag=.019*sin(u*5.8+j*3.9)+.017*sin(16*u+j*4.1)+.007*sin(32*u+j);
 return [x*(.852+.061*sin(5.7+j))+.084+wind-.105*(u-.5),
   lift-lengths[j]-.173-.121*R-sag,
   .081*(u-.5)*sin(5.+j*.91)+.088*sin(lift*4.2+j*1.83)+.161*sin(5.6)*sin(j+.46)]
}
const freeFall=4.6*13.5*13.5;
const rain=[
 [1,.59,.633,.031],[4,.55,.658,.026],[3,.64,.676,.039],[0,.41,.684,.034],
 [4,.38,.688,.026],[2,.614,.729,.046],[1,.42,.741,.037],[2,.58,.751,.029],
 [3,.42,.769,.042],[0,.35,.794,.032],[4,.61,.816,.031],[4,.56,.831,.023],
 [2,.61,.872,.044],[1,.45,.87,.026],[3,.42,.909,.036],[0,.47,.937,.026]
].map(([j,u,t,r])=>{
 const [x,y,z]=bottom(j,u,t);
 const hit=t+sqrt((y-r*(.66+1.12))/freeFall);
 return {j,u,t,r,x,y,z,hit};
});
const scalar=x=>x.toFixed(8);
const hank=`
uniform float lift;
vec3 skein(float u,float v,float id){
  float off=id-2.;
  float x=(off+(u-.5)*.975)*.405;
  float a=v*TAU;
  float h=(1.-cos(a))*.5;
  float roundness=pow(sat(sin(PI*sat(u))),.55);
  float m=sin(PI*h);
  float wind=.064*sin(h*4.9+lift*3.6)+.041*sin(x*4.+h*5.6);
  const float lengths[5]=float[5](${lengths.map(scalar).join(",")});
  float sag=.019*sin(u*5.8+id*3.9)+.017*sin(16.*u+id*4.1)+.007*sin(32.*u+id);
  float y=lift-h*(lengths[int(id)]+sag+.083*roundness)+(.173+.038*roundness)*cos(a);
  float z=(1.+.45*sin(2.6*x+2.9*h))*sin(a)/sqrt(.62+sin(a)*sin(a));
  float fold=.011*sin(15.*u+id-h*2.6)+.005*sin(37.*u+.68*h*3.7);
  z*=.246+.084*sin(1.3+h*3.3)+.144*roundness+fold;
  x=x*(1.-.148*h+.061*sin(5.7*h+id))+.084*h+wind*h-.105*(u-.5)*h;
  z+=h*.081*(u-.5)*sin(h*5.+id*.91);
  x+=.048*sin(id*4.17+1.8*h)*m;
  z+=.088*h*sin(lift*4.2+id*1.83)+.161*sin(h*5.6)*sin(id+.46);
  return vec3(x,y,z);
}
`;
const vs=hank+`
out vec3 P,N,T;
out vec2 tex;
flat out float group;
void main(){
  float j=float(gl_InstanceID);
  float u=st.x,v=st.y;
  group=j;
  vec3 a=skein(u,v,j);
  T=normalize(skein(u,v+.001,j)-skein(u,v-.001,j));
  N=normalize(cross(T,skein(u+.001,v,j)-a));
  P=a;tex=st;
  gl_Position=project(P);
}`;
const fs=`
in vec3 P,N,T;
in vec2 tex;
flat in float group;
uniform float lift;
void main(){
  if(P.y<0.)discard;
  vec3 n=normalize(N),t=normalize(T),v=normalize(eye-P);
  if(dot(n,v)<0.)n=-n;
  vec3 b=normalize(cross(n,t));
  float x=tex.x+.008*sin(tex.y*PI*6.+group*1.25)+.002*sin(tex.x*37.+tex.y*22.);
  float aa=fwidth(x);
  float detailMix=1.-sm(.003,.014,aa);
  float a=noise(vec2(x*32.,tex.y*7.));
  float y=mix(.5,noise(vec2(x*116.,tex.y*6.8)),detailMix);
  float thread=cos((x*46.+a*.15)*TAU)*(1.-sm(.003,.013,aa));
  float grit=hash(gl_FragCoord.xy)-.5;
  float strand=.57*a+.54*y+.10*grit+.115*thread;
  n=normalize(n+.185*b*(y-.5)+.049*thread*b+b*.061*grit);
  t=normalize(t+.14*(a-.5)*b+.028*grit*n);
  vec3 l=normalize(vec3(-.7,.99,.49));
  vec3 f=normalize(vec3(.61,.48,-.32));
  vec3 halfv=normalize(l+v);
  float ndv=sat(dot(n,v));
  float mul=mix(.61,1.,pow(sat(sin(PI*tex.x)),.37));
  vec3 dye=mix(vec3(.49,.005,.033),vec3(.878,.064,.021),strand*.92+.05);
  dye*=1.-.146*sin(group*1.704);
  vec3 c=dye*(.33+.47*sat(dot(n,l))+.16*sat(dot(n,f))+.13*ndv);
  float g1=exp(-36.*pow(abs(dot(t,halfv)),2.))*(.42+.58*sat(dot(n,halfv)));
  float g2=exp(-67.*pow(abs(dot(t,normalize(v+f))),2.))*sat(dot(n,normalize(v+f)));
  float g3=exp(-33.*pow(abs(dot(t,normalize(v+vec3(.04,-.24,.71)))),2.))*ndv;
  float sheen=exp(-68.*pow(abs(dot(t,normalize(vec3(-.2,.044,1.)))),2.))*sat(dot(n,normalize(vec3(-.3,.13,1.))));
  c+=vec3(1.,.554,.34)*(.41*g1+.27*g2+.19*g3+.33*sheen)*(.53+strand);
  c+=vec3(.32,.083,.009)*sm(.83,.03,tex.x)*sm(.26,.77,sin(tex.y*9.+group*.48));
  c+=vec3(.49,.186,.03)*(1.-ndv)*.27;
  float wet=sm(.81,.04,P.y);
  c*=mul*(1.-.52*wet);
  c+=vec3(.96,.48,.17)*wet*.61*pow(sat(dot(n,halfv)),24.);
  c+=vec3(.054,.011,.009)*grit+vec3(.036,.011,.002);
  c+=.12*vec3(1.,.36,.13)*sm(.022,.0,P.y);
  // At the outer hank the camera gets close enough to resolve individual
  // ends. Band-limit the smaller highlights at oblique angles.
  float macro=sm(.54,.131,fd);
  float coord=(x+.0037*sin(18.*x+136.*tex.y)+.00092*sin(359.*tex.y+6.*x)+.0018*sin(177.*x-61.*tex.y))*717.;
  float strip=noise(vec2(coord*.97,13.*tex.y));
  float rib=cos(TAU*(coord+.217*strip))*(1.-sm(.2,.53,fwidth(coord)));
  float lobe=pow(sat(strip)*(.73+.27*cos(87.*tex.y+6.28*strip)),4.);
  c*=1.+macro*(.259*(strip-.5)+.097*rib+.127*(a-.5));
  c+=vec3(.21,.114,.049)*macro*lobe;
  float peak=max(c.r,max(c.g,c.b));
  if(peak>.715)c*=(.715+.265*(1.-exp(-(peak-.715)*3.77)))/peak;
  C=vec4(c,mix(focus(P),.5,macro*.79));
}
`;
const hairVS=hank+`
out float shine;
out vec3 P;
void main(){
 float i=float(gl_InstanceID),j=mod(i,5.);
 float u=hash(vec2(i,3.17));
 float a=st.x;
 float bump=hash(vec2(i,21.34));
 vec3 v=skein(u,a,j),t=normalize(skein(u,a+.001,j)-skein(u,a-.001,j));
 vec3 N=normalize(cross(t,skein(u+.001,a,j)-v));
 float h=.5-.5*cos(a*TAU);
 if(dot(N,vec3(0.,cos(a),sin(a)))<0.)N=-N;
 vec3 r=normalize(cross(t,normalize(eye-v)));
 float loose=pow(bump,5.);
 v.y-=h*h*(.011+.075*loose);
 v.x+=h*(.013+.019*loose)*sin(a*18.+i*.55);
 P=v+N*(.005+.023*bump+.009*sin(a*41.+i))+r*(st.y-.5)*(.0032+.0021*bump);
 shine=.24+.64*pow(1.-abs(dot(t,normalize(vec3(-.37,.45,1.)))),4.);
 gl_Position=project(P);
}
`;
const hairFS=`
in float shine;
in vec3 P;
void main(){
 if(P.y<0.)discard;
 C=vec4(mix(vec3(.78,.073,.014),vec3(1.,.62,.34),sm(.24,.87,shine)),(.13+.21*shine)*sm(0.,.31,P.y));
}
`;
const drops=`
const vec4 birth[16]=vec4[16](${rain.map(d=>"vec4("+[d.x,d.y,d.z,d.t].map(scalar).join(",")+")").join(",")});
const vec4 bead[16]=vec4[16](${rain.map(d=>"vec4("+[d.r,d.hit,d.j,d.u].map(scalar).join(",")+")").join(",")});
`;
const dropVS=hank+drops+`
out vec3 P,N;
void main(){
  int i=gl_InstanceID;
  vec4 start=birth[i],m=bead[i];
  float age=motion-start.w;
  float a=st.x*TAU,b=st.y*PI;
  float r=m.x*sm(-.015,.0,age);
  N=vec3(cos(a)*sin(b),cos(b),sin(a)*sin(b));
  // Hang from the underside while gathering, then relax under surface tension.
  float h=mix(1.96,1.12,sm(.0,.007,age));
  vec3 root=age<0.?skein(m.w,.5,m.z):start.xyz;
  root.y-=r*.66+${scalar(freeFall)}*max(0.,age)*max(0.,age);
  P=root+N*r*vec3(1.-.21*cos(b),h,1.-.21*cos(b));
  if(root.y<-.1||age<-.015)P.y=-1.;
  gl_Position=project(P);
}
`;
const dropFS=`
in vec3 P,N;
void main(){
 if(P.y<0.)discard;
 vec3 n=normalize(N);
 vec3 c=mix(vec3(.42,.019,.012),vec3(1.,.24,.077),pow(1.-sat(dot(normalize(eye-P),n)),2.));
 c+=.92*pow(sat(dot(n,normalize(vec3(-.47,.82,.47)))),12.);
 C=vec4(c,focus(P));
}`;
const pool=camGL+drops+`
void main(){
  vec2 st=ortho(uv,center);
  vec3 d=normalize(dir+(st.x*side-st.y*up)*2./lens);
  float k=eye.y/max(.002,-d.y);
  vec3 p=eye+d*k;
  vec2 q=p.xz;
  // The vat moves independently. Drop contact and flight remain in shot time.
  float t=motion+.053*wall;
  float h=sm(.0,.84,motion);
  float w=length((q-vec2(.02,.04))*vec2(.71,1.0));
  vec2 flow=vec2(noise(q*1.16+t*1.31),noise(q*.68-t*1.43))-.5;
  float col=fbm(q*1.4+flow*.83+vec2(1.5,-.9)*t);
  float gl=sin(w*12.-t*25.+col*2.31+flow.y*2.4)*sm(3.5,.12,w);
  gl+=.38*sin(length(q+vec2(.6,-.25)+.15*flow)*17.-19.8*t)*sm(2.42,.35,w);
  float line=0.;
  for(int j=0;j<16;j++){
    float dt=motion-bead[j].y;
    if(dt<=.0||dt>.204)continue;
    float size=bead[j].x*25.;
    vec2 dQ=q-birth[j].xz;
    float r=length(dQ+flow*dt*.25);
    float f=r-dt*(6.1-.54*size-4.2*dt);
    float amp=sm(.0,.006,dt)*sm(.204,.009,dt)*size;
    line+=amp*(exp(-48.*f*f)*sin((52.-6.*size)*f)+.56*exp(-61.*(f+.236)*(f+.236))*sin(32.*f));
    line+=1.3*amp*exp(-115.*r*r)*sm(.030,.0,dt);
  }
  float cur=gl*(.75-.57*h)+line*.47;
  float g=fbm(q*vec2(3.4,7.8)+col*2.4+flow*.63+cur*.49);
  float spec=sat((g-.49)*3.6+.56*cur);
  vec3 c=mix(vec3(.126,.009,.018),vec3(.604,.042,.018),.5*g+.45*col+.16*gl);
  float plume=exp(-1.84*abs(q.x+.4*q.y+.1*cur-.08))*sm(4.12,.32,abs(q.y));
  c=mix(c,vec3(.71,.062,.016),.56*plume*sm(-.41,.43,q.y));
  float beam=exp(-1.5*pow(abs(q.x+q.y*.45+1.),2.))*sm(5.,.4,w);
  c+=vec3(1.,.479,.167)*(.48*beam+.045)*spec*spec*spec;
  c+=.145*vec3(1.,.341,.081)*max(0.,line);
  float dx=q.x-.362*q.y+cur*.082+.105*(g-.5);
  float ref=sm(1.09,.6,abs(dx))*sm(-.07,.38,q.y)*sm(2.13,.43,q.y);
  c=mix(c,vec3(.16,.013,.021)+vec3(.34,.029,.006)*noise(vec2(dx*29.,cur*2.)),ref*.72);
  c+=vec3(.36,.111,.054)*sm(.35,.85,g)*ref;
  vec2 window=turn(.31)*(q+.231*flow+vec2(.097*cur,.051*cur)-vec2(-1.31,.64));
  float glint=sm(.59,.03,abs(window.x))*sm(2.4,.19,abs(window.y));
  c+=glint*vec3(1.,.62,.33)*(.09+.49*pow(spec,5.));
  c+=vec3(.77,.42,.21)*.42*pow(sat(line),2.);
  c*=.49+.51*sm(.042,.43,w);
  float fade=sm(1.6,6.,w);
  vec3 back=mix(vec3(.019,.009,.019),vec3(.20,.049,.019),sm(1.21,.12,length(uv-vec2(.17,.24))));
  c=mix(c,back,fade);
  C=vec4(c,mix(.5+.32*(focus(p)-.5),.95,fade));
}`;
function pole(o){
  o.rod([-5.2,0,0],[5.2,0,0],.134,0xab6431,0,52);
  for(let x of [-2.77,-1.34,1.37,2.92]){
    o.rod([x-.049,0,0],[x+.049,0,0],.145,0x673212,0,42);
    for(let k of [-.035,.035])o.ring([x+k,0,0],[1,0,0],.144,.008,0xd1a14a,1);
  }
}
const poleFS=solidFS.replace('C=vec4(varnish',`
  float local=max(.0,abs(P.x)-.96);
  float ao=.41+.59*sm(.0,.21,local);
  C=vec4(ao*varnish`);
shots[3]={needs:[],rain,blur:12.2,paint(r,t,ride){
  const {ar,port,detail,offset,eco}=r.s;
  const end=phase(1,2,t),lift=poleY(t);
  const k=phase(.14,.975,t);
  const target=[.055,mix(.016,1.52,k),0];
  const widen=1-phase(.60,.892,t), opening=1-phase(.31,.65,t);
  const v=lerp3([-.18,3.98,1.26],[2.37,2.57,6.01],k);
  const eye=plus(target,scale(plus(v,[offset[0]*2.8,offset[1]*3.,0]),(port?max(1.15,.628/ar)*(1+.143*widen+.373*opening):1.089)*(1.-.41*detail-.36*end+.08*sin(k*PI))));
  let cam=camera(eye,target,37,port?[.528+.034*widen-.021*opening,.444]:[mix(.449,.37,k),.518+.023*phase(.32,.57,t)*(1-phase(.66,.74,t))],mix(-.147,-.081,k));
  if(ride)cam=ride(eye,target,cam,lift);
  const o={...cam,lift};
  if(!cam.foreground){
  r.flat('crimson-pool',pool,o);
  model(r,'bamboo',pole,{...o,base:[0,lift,0]},poleFS,'dye-bamboo');
  }
  r.grid('hanks',vs,fs,o,eco?32:70,eco?68:116,5);
  if(!cam.foreground)r.grid('float',dropVS,dropFS,o,18,12,16);
  if(!eco)r.grid('flyaways',hairVS,hairFS,o,85,1,267,true);
}};
})();
