// 舟行经间 · the set is built in the same metric space as art/workshop.py.
// Right-handed WebGL [x,z,-y] from Blender. Only floor irradiance and the far
// screen are baked. The shuttle, two sheds and the whole loom share a lens.
(()=>{
const chest=0x844523,elm=0xaf6837,bronze=0xce9044,dark=0x562914,iron=0x393030,
 ivory=0xf3d8a6,flax=0xbb8c56,green=0x246559,rust=0xc7381b;
const room=camGL+`
uniform sampler2D floorboard,screens;
void main(){
 vec2 s=ortho(uv,center);
 vec3 d=normalize(dir+2.*(s.x*side-s.y*up)/lens);
 float dist=100.;
 int face=3;
 if(d.z<-.0001){dist=(-3.404-eye.z)/d.z;face=0;}
 if(d.y<-.0001&&-eye.y/d.y<dist){dist=-eye.y/d.y;face=1;}
 if(d.y>.0001&&(4.48-eye.y)/d.y<dist){dist=(4.48-eye.y)/d.y;face=2;}
 float w=4.4*sign(d.x);
 if(abs(d.x)>.0001&&(w-eye.x)/d.x>0.&&(w-eye.x)/d.x<dist){dist=(w-eye.x)/d.x;face=3;}
 vec3 p=eye+d*dist;
 vec2 xy=p.xy;
 vec3 c;
 if(face==1){
  vec2 q=.5+p.xz/9.6;
  c=texture(floorboard,clamp(q,.001,.999)).rgb;
  c*=.88+.12*sm(4.84,2.,p.z);
  c*=sm(5.3,3.3,p.z)*.78+.22;
  float wind=sin(.71*wall+motion*2.89);
  float shade=sin(p.x*3.53-p.z*2.91+wind*.45);
  c*=1.+.052*shade;
  c+=vec3(.149,.099,.067)*sm(.74,.0,abs(p.x-.29-p.z*.86))*sm(.3,.87,-d.y);
 }else if(face==0){
  vec2 q=vec2(.5+xy.x/9.6,.5-(xy.y-2.31)/4.8);
  c=texture(screens,q).rgb;
  c=mix(c,c*vec3(1.03,1.,.913)+vec3(.116,.061,.01),sm(.34,.86,c.r));
  c+=vec3(.091,.063,.036)*sm(1.58,.11,abs(p.x+.86))*sm(.76,1.57,p.y);
 }else if(face==2){
  c=vec3(.117,.064,.038)*(.84+.27*noise(p.xz));
  c*=.62+.38*sm(.0,.17,abs(fract(p.x*.333)-.5));
 }else{
  vec2 q=p.zy;
  float wood=min(abs(mod(p.z+.28+1.72,3.44)-1.72)-.11,min(abs(p.y-.12)-.063,abs(p.y-4.04)-.11));
  float beam=exp(-.81*abs(p.z+1.71)*abs(p.z+1.71)-.57*abs(p.y-1.8));
  float shadow=sm(.0,.39,abs(sin(q.x*3.62-q.y*4.31+.43)));
  float lamp=beam*(.113+.67*shadow)*sm(-3.41,-2.73,p.z);
  c=vec3(.40,.308,.228)*(.58+.34*fbm(q*1.6)+.091*noise(q*72.));
  c+=vec3(.422,.324,.211)*lamp;
  c*=.72+.28*sm(.0,.44,wood);
  c=mix(c,vec3(.127,.056,.028)*(.88+.26*noise(q*vec2(32.,1.))),sm(.0,-.008,wood));
  c*=.44+.56*sm(.0,.88,p.y);
  c*=.54+.46*sm(3.2,-1.76,p.z);
 }
 float haze=exp(-.235*dot(d.xy+vec2(.51,-.24),d.xy+vec2(.51,-.24))*7.)*sm(.2,-.69,d.z);
 c+=vec3(1.,.697,.397)*haze*.166;
 c+=.008*(hash(gl_FragCoord.xy)-.5);
 C=vec4(c,focus(p));
}
`;
// Sun enters from the back left. Soft moving bamboo shade on every object.
// The same analytic window is sampled by the silk and the wooden frame.
const sun=`
float windowLight(vec3 p){
 vec2 q=vec2(p.x-.84*p.z,p.y+.83*p.z);
 float w=.064*sin(.69*wall+motion*3.4);
 vec2 leaf=q+vec2(.72,1.34)+vec2(w,.043*cos(.64*wall));
 float d=sin(q.x*3.323+q.y*.273);
 float beam=.50+.51*sm(-.92,.09,d);
 float blade=sm(.26,.74,noise(leaf*vec2(5.1,2.37)));
 return (.86+.14*blade)*beam;
}
vec3 air(vec3 c,vec3 p){
 float d=length(eye-p);
 float mist=sm(1.52,10.,d)*.17;
 return mix(c,vec3(.894,.638,.374),mist*sm(-.15,2.4,p.y))+.013*vec3(1.,.8,.57);
}
`;
const finish=solidFS.slice(0,solidFS.indexOf('vec3 varnish'))+sun+`
void main(){
 vec3 n=normalize(N),v=normalize(eye-P);
 if(dot(n,v)<0.)n=-n;
 vec3 l=normalize(vec3(-.81,.79,-.92)),fill=normalize(vec3(.55,.87,.83));
 float wood=windowLight(P);
 float rim=sat(1.-dot(n,v));
 float height=sm(-.056,1.88,P.y);
 float noiseA=hash(gl_FragCoord.xy)-.5;
 float facing=sat(dot(n,l));
 vec3 reflection=reflect(-v,n);
 float gleam=sm(.20,.78,-reflection.z)*sm(.0,.32,reflection.y+.12);
 float metal=sm(.52,.73,M.w)*sm(1.71,1.46,M.w);
 float satin=sm(2.51,3.,M.w);
 float porcelain=sm(1.5,2.,M.w)*sm(2.73,2.26,M.w);
 float bounce=.268+.115*height+.126*sat(dot(n,fill));
 float contact=.46+.54*sm(.0,.237,P.y);
 contact*=.77+.23*sm(.008,.195,abs(abs(P.x)-.87)+abs(P.y-.849));
 contact*=1.-.32*sm(.165,.0,abs(P.y-1.118))*sm(.154,.0,abs(P.z-1.337));
 vec3 tone=M.rgb;
 float trunk=noise(vec2(coord.x*10.,coord.y*2.1));
 float a=noise(vec2(coord.x*42.+1.2*trunk,coord.y*2.71));
 float line=noise(vec2(coord.x*143.+a*4.7,coord.y*5.3));

 float pores=sm(.38,.7,line);
 float streak=sat(1.-fwidth(coord.x)*29.);
 if(M.w<.6){
    tone*=vec3(.977,.977,.993)+vec3(.197,.221,.249)*(a-.53);
    tone*=1.+(.21*(pores-.49)+.107*(line-.5))*streak;
 }else if(M.w>3.5){
    float silk=cos(coord.y*1387.+coord.x*6.2)*sm(3.65,.9,fwidth(coord.y*1387.));
    tone*=.962+.075*(a-.5)+.067*silk+.088*noise(coord*vec2(12.3,186.3));
 }
 vec3 c=tone*vec3(1.,.937,.846)*bounce;
 c+=tone*(.105+.847*facing)*vec3(1.037,.901,.742)*wood;
 if(P.y>1.001&&P.y<1.075&&abs(P.x+2.67)<.55)c*=.67+.33*sm(.05,.24,abs(P.x+2.67));
 float plank=sm(.093,.0,abs(P.y-1.003))*sm(.51,.387,abs(P.z+1.36));
 float occluder=length(vec2(abs(fract((P.x-2.055)/.232+.5)-.5)*.232,P.z+1.02));
 c*=1.-.59*sm(.2,.08,occluder)*plank*sm(1.78,2.09,P.x);
 float seat=sm(.05,.0,abs(P.y-.197))*sm(.46,.29,abs(P.z+1.652));
 c*=1.-.321*seat;
 c*=1.-.48*sm(.115,.013,abs(P.y-1.13))*sm(1.36,1.07,P.z)*sm(.852,1.005,P.z)*sm(.093,.01,abs(P.z-1.175));
 c+=.027*vec3(.54,.74,.69)*sat(dot(n,fill));
 c+=tone*.084*sat(dot(n,normalize(vec3(-.81,.54,.63))));
 float spec=pow(sat(dot(n,normalize(l+v))),25.);
 float top=pow(sat(dot(n,normalize(v+fill))),39.);
 vec3 light=vec3(1.,.823,.595);
 c+=light*(spec*(.09+.33*wood)+.051*top+.034*gleam);
 c+=light*pow(rim,3.)*(.073+.158*sat(dot(n,l)));
 c+=light*porcelain*(.22*gleam+.54*pow(sat(dot(n,normalize(v+fill))),169.));
 c+=light*satin*(.044*streak*line+.12*pow(gleam,2.));
 if(metal>.5){
   c=tone*(.54+.32*reflection.y+.28*gleam+.35*facing)+.42*light*gleam;
   c+=.53*light*pow(sat(dot(n,normalize(l+v))),124.);
   c+=.29*pow(rim,4.)*vec3(1.,.76,.49);
 }
 if(M.w>6.5){
  vec2 l=coord*vec2(52.,21.);
  float ridge=sin(l.x*PI)*sin(l.y*PI);
  float weft=abs(cos(l.y*PI)),warp=abs(cos(l.x*PI));
  float q=mix(weft,warp,sm(-.49,.49,ridge));
  c*=.571+.498*sm(.027,.89,q)+.26*noise(floor(l));
  c+=vec3(.061,.033,.009)*sm(.55,.98,q);
 }
 c*=contact*shade;
 c+=.014*noiseA;
 C=vec4(air(c,P),focus(P));
}`;

// The major frame keeps the original beam centres. Rounded ends, lock wheels,
// pins and a lower stretcher give the viewer scale inside the shed.
function axle(m,x,y,z,r,w,c,tag=0,n=24){
 return m.rod([x-w/2,y,z],[x+w/2,y,z],r,c,tag,n)
}
function frame(m){
 for(const s of [-1,1]){
  const x=.87*s;
  m.box([x,.14,-1.9],[x,.14,1.72],.145,.126,chest)
   .box([x,.843,-1.765],[x,.843,1.665],.113,.154,elm);
  for(const [z,h] of [[1.38,1.194],[-.445,2.156],[-1.60,1.226]]){
    m.box([x,.004,z],[x,h,z],.134,.142,elm);
    for(let y of [.14,.847,1.027]){
      axle(m,x+.072*s,y,z,.029,.024,iron,1,12);
      axle(m,x+.086*s,y,z,.017,.015,bronze,1,14)
    }
    m.box([x,h-.095,z],[x,h-.038,z],.17,.187,chest)
     .box([x,h-.115,z],[x,h-.098,z],.162,.184,bronze,1);
    if(h>2){
      for(let a of [-1,1])m.box([x,.849,z+a*.574],[x,1.441,z],.074,.071,chest);
      for(let a of [-1,1])m.box([x+s*.072,.964,z+.171*a],[x+s*.072,1.419,z+.171*a],.036,.052,chest)
    }
  }
  for(const z of [1.38,-1.6]){
    axle(m,.985*s,1.012,z,.081,.149,chest);
    axle(m,1.042*s,1.012,z,.065,.048,bronze,1);
    axle(m,1.074*s,1.012,z,.033,.026,iron,1);
    if(s===1&&z<0)axle(m,1.077,1.012,z,.0654,.0376,bronze,1,48);
    for(let j=0;j<3;j++)axle(m,s*(.665+j*.029),1.012,z,.108,.013,j==1?dark:bronze,j==1?0:1)
  }
  axle(m,s*.806,1.012,1.38,.15,.056,dark);
  axle(m,s*.766,1.012,1.38,.092,.027,bronze,1);
  for(let j=0;j<19;j++){
    let a=j*TAU/19;
    const tooth=(k,b)=>[.803*s,1.012+cos(a+b)*k,1.38+sin(a+b)*k];
    m.rod(tooth(.13,-.06),tooth(.182,.07),[.022,.021],chest,0,10,.21)
  }
  m.box([x,.844,1.18],[x*.942,1.176,1.324],.032,.041,iron,1);
  // Two smooth pulleys turn on fixed brass pins above the pairs of lams.
  for(let dx of [-.021,.021])m.box([s*.612+dx,1.837,-.424],[s*.612+dx,2.063,-.424],.022,.036,iron,1);
  axle(m,s*.612,1.852,-.424,.069,.036,bronze,1);
  axle(m,s*.612,1.852,-.424,.019,.077,iron,1,14)
 }
 for(const z of [1.32,-1.6]){
  m.box([-.863,.183,z],[.863,.183,z],.125,.106,chest);
  m.box([-.914,.209,z],[.914,.209,z],.013,.122,elm)
 }
 for(const z of [1.38,-1.60]){
    axle(m,0,1.012,z,.103,2.023,chest,0,40);
    axle(m,0,1.012,z,.114,1.325,z>0?0xe2c797:0xf3ddbc,4,56)
 }
 m.box([-1.117,2.038,-.445],[1.117,2.038,-.445],.111,.141,elm)
  .box([-1.079,2.093,-.445],[1.079,2.093,-.445],.013,.15,dark);
 // Lease sticks and the leading woven edge.
 for(const z of [-1.117,-1.178])axle(m,0,1.112,z,.012,1.6,0xe9b464);
 m.box([-.661,1.128,1.19],[.661,1.128,1.19],.013,.381,0xd6bf8d,4);
 for(let i=0;i<15;i++){
   let z=1.35-i*.011;
   m.rod([-.66,1.136,z],[.66,1.136,z],[.002,.005],i===1||i===13?green:i%5===0?rust:ivory,4,8)
 }
 // A low seat joins two splayed side frames.
 for(let a of [-1,1]){
   for(let b of [-1,1])m.box([a*.47,.002,1.976+b*.16],[a*.392,.537,1.976+b*.111],.066,.066,elm);
   m.box([a*.462,.2,1.799],[a*.462,.2,2.153],.05,.063,chest);
 }
 m.box([-.485,.172,1.976],[.485,.172,1.976],.054,.057,elm);
 m.box([-.562,.524,1.976],[.562,.524,1.976],.1,.387,chest);
 m.box([-.51,.57,1.976],[.51,.57,1.976],.014,.309,elm);
 // The rear pin, rather than the middle of the beam, is the treadle pivot.
 axle(m,0,.235,-1.007,.03,1.736,chest)
}
function foot(m){
 m.box([0,0,-.056],[0,0,2.292],.122,.054,chest);
 for(let j=0;j<5;j++)m.rod([-.063,.027,2.03-j*.053],[.063,.027,2.03-j*.053],[.008,.006],elm,0,9)
}
function harness(m){
 for(let h of [1.46,.783]){
   axle(m,0,h,0,.021,1.601,0xe6ac5f);
   for(let x of [-.612,.612])for(let i=-1;i<2;i++)axle(m,x+.009*i,h,0,.025,.0085,flax,3,10);
 }
}
function roomSet(m){
 const paint=[rust,0x147165,0x783926,0xd39030,0x1a4859,0xe5ce9d],sample=rng(379);
 function spool(x,y,z,r,h,j){
   m.rod([x,y+.016,z],[x,y+h-.023,z],r,paint[j],4,15);
   for(let u of [y,y+h-.024])m.rod([x,u,z],[x,u+.023,z],r*1.12,elm,0,16);
   m.rod([x,y+h-.001,z],[x,y+h+.014,z],.24*r,flax,0,10)
 }
 for(const x of [-2.67,2.87]){
  let right=x>0, z=right?-1.37:-.76, y=right?.95:.914, L=right?1.087:.52,B=right?.49:1.49;
  m.box([x-L,y,z],[x+L,y,z],.1,B*2,chest);
  m.box([x-L+.041,y-.082,z],[x+L-.041,y-.082,z],.092,B*1.82,elm);
  for(let u of [x-L+.115,x+L-.115])for(let v of [z-B+.082,z+B-.082])m.box([u,0,v],[u,y,v],.093,.086,chest)
 }
 for(let x of [1.911,3.83])m.box([x,.919,-1.32],[x,2.45,-1.32],.071,.082,chest);
 for(let y of [1.51,2.284])axle(m,2.87,y,-1.32,.037,2.217,elm);
 for(let i=0;i<8;i++)spool(2.055+i*.232,1.001,-1.033+.058*sample(),.083,.22+.22*sample(),[0,5,2,3,4,1,3,0][i]);
 for(let i=0;i<5;i++)spool(-2.65+.27*(sample()-.5),.966,.59-.25*i,.105,.23+.18*sample(),[3,4,1,5,0][i]);
 for(let i=0;i<5;i++)m.box([-2.743,1.11+i*.063,-.803],[-2.165,1.11+i*.063,-.803],.061,.553,[0xb9976c,0xe6d7b6,0xf7ebbe][i%3],4);
 m.box([-2.74,1.032,-.803],[-2.16,1.032,-.803],.134,.546,0xcdb999,4);
 for(let i=0;i<4;i++)spool(1.155+[0,.268,.497,.325][i],.005,1.99-[0,.122,.16,-.171][i],.095,.21+.18*sample(),[4,1,0,3][i]);
 for(const [x,z,r,h] of [[-1.56,1.48,.414,.42],[1.61,.56,.374,.35]]){
   m.surface(64,21,(u,v)=>{let t=TAU*u,q=r*(.76+.23*sin(v*2.03))+.005*cos(v*PI*21)*cos(u*PI*56);return [x+q*cos(t),.014+h*v,z+q*sin(t)]},0xb87b3f,7,[1,1]);
   for(let j of [0,.08,.91,1]){
     m.ring([x,h*j+.013,z],[0,1,0],r*(.76+.23*sin(j*2.03)),.014,flax,0,45)
   }
   for(let i=0;i<7;i++){
     let a=i*TAU/7;
     spool(x+.61*r*cos(a),.053,z+.61*r*sin(a),.23*r,h*(.92+.36*sample()),[1,3,0,5,4,0,1][i])
   }
 }
 m.vase([-2.954,.966,-1.228],[[.088,0],[.133,.021],[.157,.088],[.181,.228],[.154,.315],[.077,.411],[.058,.51],[.059,.586],[.082,.6],[.081,.616],[.053,.619],[.046,.56]],0x417163,2,34);
 for(let k=0;k<4;k++){
  let a=[-2.954,1.469,-1.228];
  for(let j=0;j<6;j++){
   let b=plus(a,[(k-1.42)*.059+.044*(sample()-.5),.1+.14*sample(),.064*(sample()-.5)]);
   m.rod(a,b,.01-.001*j,dark,0,6);a=b;
   if(j<2)continue;
   for(let s of [-1,1]){
    const c=plus(b,[s*sample()*.22,.16*sample(),.03]);
    if(Math.hypot(...minus(c,b))>.003)m.rod(b,c,.004,chest,0,5);
    m.ell(c,[.029,.024,.019],(j+k)%3?0xffdac6:0xc56049,4,7)
   }
  }
 }
}
// Two ruled surfaces are evaluated at pairs of warp positions. An analytic
// fibre profile resolves the cylinder close up and integrates sub-pixel strands
// into the same coverage at a distance (no screen-door moire).
const bedVS=`
uniform float shed,group;
out vec3 P;
out vec2 thread;
void main(){
 float z0=-.424+.068*group;
 float z=st.y<.5?mix(1.007,z0,st.y*2.):mix(z0,-1.6,st.y*2.-1.);
 float y=1.127+group*shed*(1.-abs(2.*st.y-1.));
 P=vec3((st.x-.5)*1.31,y,z);
 thread=vec2(st.x*146.-.25*group,z);
 gl_Position=project(P);
}`;
const bedFS=sun+`
in vec3 P;
in vec2 thread;
uniform float shed,group;
void main(){
 float x=thread.x;
 float u=fract(x)-.5;
 float d=clamp(fwidth(x)*.50,.002,.72);
 float resolved=sm(.295,.103,d);
 float outer=clamp((.178+d-abs(u))/(2.*d),0.,1.);
 float inner=clamp((abs(u)+d+.178)/(2.*d),0.,1.);
 float strength=mix(.358,outer+inner-1.,resolved);
 if(strength<.002)discard;
 float v=clamp(u/.148,-1.,1.);
 vec3 T=normalize(vec3(.0,group*shed*(P.z>-.424+.068*group?-1.:1.)/1.31,1.));
 vec3 V=normalize(eye-P);
 vec3 N=normalize(cross(T,vec3(1,0,0)))*sign(dot(cross(T,vec3(1,0,0)),V));
 N=normalize(N*sqrt(max(0.,1.-v*v)) +vec3(v,0,0));
 vec3 L=normalize(vec3(-.57,.94,-.85));
 vec3 H=normalize(L+V);
 float gold=hash(vec2(floor(x),group+.57));
 float gleam=pow(sat(dot(N,H)),7.)*pow(sat(1.-abs(dot(T,H))),4.);
 float lamp=windowLight(P);
 float pick=sin(P.z*98.+v*14.+gold*94.);
 float split=sm(0.,.07,abs(shed));
 float mask=.15*sm(.23,.022,abs(P.z+.432))+.095*sm(.17,.025,abs(P.z-1.));
 float pulse=exp(-5.7*pow(abs(P.z-.87*sin(.81*wall+motion*8.+P.x*.63)),2.));
 vec3 c=mix(vec3(.934,.724,.395),vec3(1.,.941,.786),.57+.57*(gold-.5)*resolved);
 c*=.54+.46*lamp+.061*group*split+.046*pulse-mask;
 c+=vec3(.146,.142,.127)*sat(dot(L,V)*.6+.5);
 c+=vec3(1.,.859,.53)*(.39*gleam-.231*v*v+.049*pick)*resolved;
 c+=.007*(hash(gl_FragCoord.xy)-.5);
 C=vec4(air(c,P),strength);
}`;
const harnessVS=`
uniform float group,shed;
out vec2 silks;
out vec3 P;
void main(){
 float u=st.x;
 float z0=-.424+.068*group;
 float y=mix(.783,1.46,st.y)+group*shed;
 float pin=sm(.043,.004,abs(y-1.127-group*shed));
 P=vec3((u-.5)*1.31,y,z0);
 silks=vec2(146.*u-.25*group,pin);
 gl_Position=project(P);
}`;
const harnessFS=sun+`
in vec3 P;
in vec2 silks;
void main(){
 float d=max(.0001,.55*fwidth(silks.x));
 float q=abs(fract(silks.x)-.5),w=abs(q-.19*silks.y);
 float amp=mix(.177,sm(.086+d,.086-d,w),sm(.30,.128,d));
 if(amp<.002)discard;
 vec3 c=vec3(.956,.789,.509)*(.633+.36*windowLight(P)+.054*noise(P.xy*46.));
 C=vec4(air(c,P),amp);
}`;
// Transform the brass eye by the very same matrix as the moving hull.
// The strand leaves axially and only then bows towards the woven edge.
function outlet(pose){
  const [tilt,yaw]=pose.rotation,k=pose.sz[0];
  const dir=[-cos(yaw),0,sin(yaw)];
  const up=[sin(yaw)*cos(tilt),-sin(tilt),cos(yaw)*cos(tilt)];
  const pin=plus(scale(dir,silkSize.bore*k),scale(up,silkSize.eyeHeight*k));
  return {spool:plus(pose.base,pin),outward:dir,yarnR:silkSize.radius*k}
}
const leadVS=`
uniform vec3 spool,outward;
uniform float part,yarnR;
out vec3 N,P;
out float u;
vec3 threadPoint(float v){
  vec3 start=vec3(-.653,1.127,1.006);
  float reach=length(start-spool);
  float arm=clamp(.315*reach,.061,.388);
  vec3 h=mix(start,spool,.32)+vec3(-.026,-.016,.102)*part;
  vec3 a=spool+arm*outward;
  float d=1.-v;
  vec3 p=d*d*d*start+3.*d*v*(d*h+v*a)+v*v*v*spool;
  p.y+=.0036*sin(v*PI)*sin(v*PI)*sin(9.*v+wall*1.8)*part;
  return p;
}
void main(){
 u=st.x;
 vec3 p=threadPoint(u);
 vec3 T=normalize(threadPoint(u+.0002)-threadPoint(u-.0002));
 vec3 U=normalize(cross(T,vec3(0,1,0)));
 N=U*cos(TAU*st.y)+cross(U,T)*sin(TAU*st.y);
 float pixel=1.33*dot(p-eye,dir)/(lens*res.y);
 float size=mix(yarnR,max(yarnR,pixel),sm(.003,.034,length(p-spool)));
 P=p+N*size;
 gl_Position=project(P);
}`;
const leadFS=`
uniform vec3 spool;
in vec3 P,N;
in float u;
void main(){
 vec3 n=normalize(N),v=normalize(eye-P);
 float twist=sin(u*470.+N.x*3.)*sm(.037,.004,fwidth(u));
 float stroke=pow(sat(dot(n,normalize(v+vec3(-.22,.63,.57)))),19.);
 float rim=1.-abs(dot(v,n));
 vec3 c=vec3(.906,.137,.043)*(.56+.52*sat(n.y*.73+n.z*.66)+.084*twist);
 c+=.224*stroke*vec3(1.,.74,.55)+.03*rim;
 c*=.59+.41*sm(.002,.009,length(P-spool));
 C=vec4(c,focus(P));
}`;
// Skeins hang over the back rod, not billboards. A few fibres catch the draught.
const skeinVS=`
out vec3 P,N;
out vec2 stc;
flat out int id;
void main(){
 id=gl_InstanceID/11;
 float strand=float(gl_InstanceID-11*id);
 float i=float(id);
 float seed=hash(vec2(strand,i+.04));
 float a=st.x*TAU,g=st.y*TAU,fall=(1.-cos(a))*.5;
 float h=.55+.226*hash(vec2(i,1.2));
 float flow=.009*sin(1.14*wall+motion*5.+i*.62)*fall;
 vec3 c=vec3(2.046+i*.162+flow,2.33-h*fall,-1.32+.069*sin(a));
 N=normalize(vec3(cos(g),cos(a)*sin(g),sin(a)*sin(g)));
 float tilt=TAU*strand/11.+fall*3.4+.21*sin(i*2.9+fall*3.);
 float loose=sm(.07,.28,fall)*(.012+.008*seed);
 float rot=3.*a+i*.21;
 vec3 bunch=vec3(.045*cos(tilt),.018*cos(a)*sin(tilt),.028*sin(a)*sin(tilt));
 bunch.x+=fall*(.022*sin(rot)+.022*(seed-.5))-.008*sin(i*2.431);
 bunch.z+=loose*sin(flow+tilt)+flow;
 bunch.y-=fall*.038*seed;
 P=c+vec3(N.x*.011,N.y*.014,N.z*.014)+bunch;
 stc=st;
 gl_Position=project(P);
}`;
const skeinFS=sun+`
in vec3 P,N;
in vec2 stc;
flat in int id;
void main(){
 vec3 colors[11]=vec3[11](
  vec3(.78,.157,.061),vec3(.571,.103,.019),vec3(.892,.571,.231),
  vec3(.973,.877,.571),vec3(.658,.273,.127),vec3(.267,.09,.044),
  vec3(.081,.364,.31),vec3(.155,.323,.277),vec3(.099,.215,.281),
  vec3(.722,.512,.297),vec3(.897,.561,.321));
 float u=stc.y+.094*sin(stc.x*7.1);
 vec3 c=colors[id]*(.92+.15*(noise(vec2(u*27.,stc.x*1.97))-.5));
 c*=.58+.49*sat(dot(normalize(N),vec3(-.63,.68,.29)))+.088*noise(stc*vec2(6.,33.));
 c=mix(c,vec3(.53,.331,.129),sm(.017,.009,abs(P.y-2.104))*.87);
 c+=.033*sat(dot(normalize(N),normalize(eye-P)));
 C=vec4(air(c,P),focus(P));
}`;
// Continuous interpolant for a dolly. Monotone tangents keep the lens inside
// the opening until it has cleared both selvedges. No handedness switch.
function travel(keys,t){
 let j=0;
 while(j<keys.length-2&&t>keys[j+1][0])j++;
 const a=keys[j],b=keys[j+1],h=b[0]-a[0],u=clamp((t-a[0])/h);
 const tangent=(i,k)=>{
  if(i<1||i===keys.length-1)return 0;
  const prev=keys[i-1],mid=keys[i],next=keys[i+1];
  const x=(mid[k]-prev[k])/(mid[0]-prev[0]),y=(next[k]-mid[k])/(next[0]-mid[0]);
  return x*y>0?2*x*y/(x+y):0
 };
 return a.slice(1).map((x,i)=>mix(x,b[i+1],smooth(u))+u*(1-u)*h*((1-u)*tangent(j,i+1)-u*tangent(j+1,i+1)))
}
function lens(r,t){
 const {ar,port,detail,offset}=r.s;
 const portrait=phase(1.37,.73,ar);
 const size=max(1,.703/ar),k=phase(.44,.94,t);
 const [x,y,z,tx,ty,tz,roll,fov]=travel([
  [0,-.144,1.137,.672,-.503,1.11,.347,-.167,45],
  [.145,-.234,1.15,.573,-.472,1.111,.352,-.076,40],
  [.284,.186,1.148,.58,.028,1.11,.372,.041,42],
  [.386,.74,1.145,.616,.576,1.123,.367,.036,42],
  [.492,1.511,1.218,1.029,.538,1.093,.321,.032,47],
  [.62,2.568,1.317,2.133,.097,.979,.087,.013,49],
  [.805,3.036,2.334,4.569,-.019,1.01,.049,-.012,37],
  [1,3.134,2.763,5.646,0,1.023,.034,-.008,31.8]
 ],t);
 let target=[tx,ty,tz],eye=[x,y,z];
 const follow=1-phase(.337,.503,t);
 const bob=motionAt(r,t).shuttle;
 const ahead=.104+.168*(1-phase(.067,.324,t))+.066*phase(.287,.408,t);
 let gap=lerp3([ahead,.039,.228+.077*phase(.276,.423,t)],[.376,.035,.256],portrait);
 target=lerp3(target,plus(bob,[-.019*portrait,.004,0]),follow);
 eye=lerp3(eye,plus(bob,gap),follow);
 const late=phase(.355,.453,t)*(1.-phase(.50,.679,t));
 target=lerp3(target,bob,portrait*late*.843);
 let v=minus(eye,target);
 v=scale(v,mix(1,size,k));
 v[0]+=offset[0]*.64*Math.hypot(...v)*k;
 v[1]+=offset[1]*.54*Math.hypot(...v)*k+.32*k*portrait;
 eye=plus(target,v);
 let f=fov+portrait*(12.7*k+24.4*(1.-k));
 const opt=2*Math.atan(Math.tan(f*PI/360)*(1.-.479*detail))*180/PI;
 const c=lerp3([.5,.5],port?[.50,.404]:[.364,.487],phase(.53,.95,t));
 return camera(eye,target,opt,c,roll)
}
const contacts={glide:[.121,.462],land:[.563,.724],pedal:[.564,.699,.766,.924]};
function motionAt(r,t){
 const wall=r.s.wall||0;
 const u=phase(...contacts.glide,t),away=phase(.454,.574,t),land=phase(...contacts.land,t);
 const mid=.099+.004*sin(.67*wall);
 // The lams exchange height only after the shuttle has left the opening.
 const idle=phase(.922,1.,t)*(1.-phase(1.04,1.62,t));
 const strokes=Math.tanh(1.98*cos(.831*(r.s.treadles||0)))/Math.tanh(1.98);
 const shed=mid*(1.-2*phase(contacts.pedal[0],contacts.pedal[1],t)+2*phase(contacts.pedal[2],contacts.pedal[3],t)+idle*(strokes-1));
 const shuttle=[mix(-.528,.795,u)-.475*land,1.106+.075*phase(.409,.528,t)-.031*phase(.564,.71,t),.357+.802*away];
 return {shuttle,shed,part:1.-land};
}
shots[4]={needs:['loom-floor','loom-garden'],blur:7.5,lens,motionAt,travel,contacts,paint(r,t,reveal=0){
 const cam=r.orbitLoom||lens(r,t),{eco}=r.s;
 const {shuttle,shed,part}=motionAt(r,t);
 this.cam=cam;this.shuttle=shuttle;this.shed=shed;
 const solid=(name,build,o={})=>model(r,'loom-'+name,build,{...cam,...o},finish,'loom-finish');
 const tie=(a,b,rad=.006)=>{const v=minus(b,a);let L=Math.hypot(...v);
  solid('tie',m=>m.rod([0,0,0],[0,1,0],1,flax,3,9),{base:a,rotation:[Math.asin(clamp(v[2]/L,-1,1)),0,-Math.atan2(v[0],v[1])],sz:[rad,L,rad]})
 };
 r.flat('loom-daylight',room,{...cam,floorboard:'loom-floor',screens:'loom-garden'});
 solid('set',roomSet);solid('full',frame);
 finial(r,cam,true);
 r.grid('spare-dye',skeinVS,skeinFS,cam,28,6,121);
 for(let s of [-1,1]){
   const z=-.424+.068*s,tilt=-Math.asin(s*shed/1.177),v=s*shed;
   solid('foot',foot,{base:[s*.24, .235,-1.007],rotation:[tilt,0,0]});
   solid('harness',harness,{base:[0,v,z]});
   for(let x of [-.612,.612]){
     tie([x,1.46+v,z],[x,1.852,z]);
     tie([s*.24,.235+v,-1.007+1.177*cos(tilt)],[x,.783+v,z])
   }
 }
 const boat=(id,color,p,rot,k)=>{
   const pose={base:p,rotation:[-PI/2+(id==='verm'?.535*part:0),rot,0],sz:[k,k,k]};
   model(r,'loom-'+id,m=>shots[7].boat(m,color),{...cam,...pose},shots[7].shuttleFS,'shuttle');
   return pose
 };
 const active=boat('verm',0xe7230b,shuttle,.128*phase(.506,.69,t),.135);
 boat('cypress',0x0e6660,[-.043,1.155,1.219],-.12,.146);
 boat('ochre',0xcd8a1f,[-.365,1.155,1.162],.195,.146);
 r.grid('loom-feed',leadVS,leadFS,{...cam,...outlet(active),part},112,16);
 for(let group of [-1,1])r.grid('loom-eyes',harnessVS,harnessFS,{...cam,shed,group},1,113,1,true);
 const near=(cam.eye[1]-1.127)*shed<0?-1:1;
 for(let group of [-near,near])r.grid('loom-ends',bedVS,bedFS,{...cam,shed,group},1,2,1,true)
}};
})();

// A separate photographic pass uses the depth in A. Samples in front of the
// focal point darken recesses. The bright paper screen bleeds into the warm air
// only over several nearby pixels. A rack of focus replaces a UI-like vignette.
const atelierLens=`
vec3 atelier(sampler2D plate,vec2 q,vec3 color,float enlarge){
 vec4 mid=texture(plate,q);
 vec2 px=1./vec2(ar,1.);
 float j=hash(floor(gl_FragCoord.xy))*.16;
 vec2 arm=vec2(cos(j),sin(j));
 float ao=0.;vec3 glare=vec3(0.);
 float back=sm(.495,.95,mid.a);
 vec3 bracket=vec3(.0);
 int n=eco>.5?5:13;
 for(int i=0;i<13;i++){
   if(i>=n)break;
   arm=turn(2.39996)*arm;
   float v=(float(i)+.21)/float(n);
   vec2 tap=px*arm;
   vec4 near=texture(plate,q+tap*(.0027+.021*v*v));
   float diff=mid.a-near.a;
   ao+=sm(.002,.046,diff)*sm(.276,.078,diff);
   vec3 a=texture(plate,q+tap*(.005+.112*v*v)).rgb;
   glare+=sm(.613,.897,dot(a,vec3(.33,.60,.07)))*a;
   if(eco<.5)bracket+=texture(plate,q+tap*(.0007+v*.029)).rgb;
 }
 float factor=1./float(n);
 vec3 c=color*(1.-.54*ao*factor);
 c+=vec3(.269,.165,.069)*factor*glare;
 if(eco<.5)c=mix(c,bracket*factor,back*.48*enlarge);
 // Narrow shafts of light are projected from the window through the moving warp.
 vec2 p=vec2(q.x,1.-q.y);
 float fall=sm(.81,.1,length(ortho(p,vec2(.33,.36))*.71));
 float stripe=3.92*(p.x*ar+.501*p.y)+.13*sin(wall*.62);
 float veil=pow(sat(.502+.5*cos(stripe)),4.)*.64+.23;
 c+=fall*veil*sm(.91,.0,p.y)*vec3(.067,.042,.021);
 c=mix(c,vec3(dot(c,vec3(.29,.615,.095))),.124);
 c*=1.-.237*dot(p-.5,p-.5);
 c=(c-.22)*1.051+.225;
 c+=vec3(.008,.013,.015)*sm(.304,.0,c.g);
 c*=vec3(.998,1.012,1.032);
 c=mix(c,.817+.176*(1.-exp(-max(c-.817,vec3(0.))*5.64)),smoothstep(vec3(.806),vec3(.865),c));
 return c;
}`;

// Matched hardware at two physical scales. The centre of the peony is the
// optical axis during the handoff. Room and study carry exactly the same part.
const pivotVS=`
uniform vec3 pin;
uniform float radius;
out vec2 readout;
out vec3 P;
void main(){
 vec2 p=st*2.-1.;
 readout=p;
 P=pin+vec3(0.,p.y,-p.x)*radius;
 gl_Position=project(P);
}`;
const pivotFS=`
in vec2 readout;
in vec3 P;
uniform float radius;
float knurl(vec2 p){
 float r=length(p),a=atan(p.y,p.x);
 float leaf=.5+.5*cos(7.*a-.87-.76*r);
 float inner=abs(r-.39-.28*leaf);
 float outer=abs(r-.505-.183*(.5+.5*cos(7.*a+2.08-.76*r)));
 float band=sm(.024,.002,min(abs(r-.716),abs(r-.804)));
 float bud=sm(.02,.001,min(abs(r-.101),abs(r-.169)));
 float relief=sm(.0,.056,r)*sm(.698,.425,r)*.51;
 relief+=.35*sm(.021,.0,inner)+.21*sm(.016,.0,outer)-.41*band;
 relief+=.4*bud+.69*sm(.124,.025,r);
 return relief+.42*sm(.812,.886,r)*sm(1.,.925,r);
}
void main(){
 vec2 p=readout;
 float r=length(p);
 if(r>1.)discard;
 vec3 v=normalize(eye-P);
 float grain=hash(floor(p*613.));
 float worn=noise(p*13.58)*.42+.41*noise(p*5.62)+.17*noise(p*91.);
 float e=.0024;
 float k=knurl(p);
 vec2 n=vec2(knurl(p+vec2(e,0.))-knurl(p-vec2(e,0.)),
             knurl(p+vec2(0.,e))-knurl(p-vec2(0.,e)));
 vec3 N=normalize(vec3(-6.*n+(.031+.31*sm(.86,1.,r))*p,1.));
 vec3 L=normalize(vec3(-.7,.89,.726));
 vec3 view=vec3(-v.z,v.y,v.x);
 float m=dot(L,N);
 float stripe=sin(7.*p.x-5.21*p.y+dot(v,vec3(0.,1.,1.)));
 float polished=.5+.5*stripe;
 float spec=pow(sat(dot(N,normalize(view+L))),22.);
 vec3 c=vec3(.941,.656,.308)*(.31+.44*m+.32*k+.19*polished);
 c*=.74+.437*worn+.119*(grain-.5);
 c+=vec3(1.,.92,.736)*(.41*spec+.19*pow(polished,7.));
 c*=1.-.62*sm(.018,.001,abs(r-.92));
 c=mix(c,vec3(.117,.222,.167),.31*sm(.331,.16,worn));
 C=vec4(c,focus(P));
}`;
function finial(r,cam,wide){
 const pin=wide?[1.096,1.012,-1.6]:[2.041,0,0],radius=wide?.065:.1625;
 r.grid('embossed-cap',pivotVS,pivotFS,{...cam,pin,radius},1,1)
}
