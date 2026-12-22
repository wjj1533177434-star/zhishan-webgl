// The point where the traveller leaves the dry shell is the crown of no. 5 in
// the bath. Reproject the original surface onto that actual 3D cocoon; from
// the crown on, camera, silk, reflected cocoons and guide share basin space.
const shellFlight=(()=>{
const join=.222;
const basin=shots[2],seed=basin.origins[4],top=[seed[0],.85,seed[2]];
const cap=`
uniform vec3 focusEye,focusRight,focusUp,focusDir,crown;
uniform vec2 principal,sectorOrigin;
uniform float focal,sectorScale,sailing;
uniform sampler2D dryShell;
vec2 ticket(vec3 p){
 vec3 v=p-focusEye;
 return (vec2(dot(v,focusRight),-dot(v,focusUp))*focal*.5/dot(v,focusDir)
         +(principal-.5)*vec2(ar,1.))*vec2(.625,1.)*sectorScale+sectorOrigin;
}
vec3 registered(vec2 uv){
 vec2 u=clamp(uv,vec2(.595,.36),vec2(.722,.619));
 vec3 color=texture(dryShell,u).rgb;
 color*=mix(vec3(.91,1.,.98),vec3(1.03,1.,.92),max(.0,1.-length(uv-vec2(.66,.5))*2.));
 color+=.07*vec3(1.,.78,.33)*exp(-length(uv-vec2(.607,.392))*10.);
 color*=1.-.39*sm(.6,.18,uv.x)*(1.-port);
 return color;
}
vec3 onCrown(vec3 p,vec3 n,vec3 v,vec3 base,float fibres){
 vec2 uv=ticket(p);
 float dry=sm(.226,.365,sailing);
 vec3 raw=registered(uv);
 vec2 point=gl_FragCoord.xy/res-.5;
 raw*=1.-.40*dot(point,point)*(1.-dry);
 vec3 sun=normalize(vec3(-.711,.449,-.51));
 float lit=dot(n,sun)*.50+.5;
 float rim=pow(1.-abs(dot(n,v)),1.474);
 float shell=textureLod(dryShell,vec2(.659,.489)+.056*sin(9.43*(p.xz-crown.xz)+1.76*p.y),.37).g;
 vec3 warm=mix(vec3(.275,.156,.073),vec3(.984,.882,.664),lit);
 warm*=.668+.413*shell;
 warm+=vec3(.604,.469,.248)*rim*(lit+.134)+vec3(.25,.23,.121)*pow(lit,7.);
 warm+=vec3(.056,.118,.136)*(1.-lit);
 warm*=.687+.191*noise(321.*p.xz+42.*p.y);
 vec3 c=mix(raw,warm*(1.+.63*fibres),dry);
 return mix(c,base,sm(.341,.584,sailing));
}
`;
const surface=`
vec3 mirrorWaves(vec2 at,vec3 p,vec3 v,vec3 base){
 float wet=sm(.326,.464,sailing)*sm(.923,.653,sailing);
 vec2 wave=vec2(fbm(at*vec2(7.,18.)+vec2(.94,.32)*sailing+wall*.151),fbm(at.yx*vec2(14.,6.)-wall*.194+sailing));
 vec3 norm=normalize(vec3((wave.x-.5)*.143,1.,(wave.y-.5)*.176));
 vec3 d=reflect(-v,norm);
 float facing=abs(dot(norm,v)),edge=pow(1.-facing,3.);
 vec3 image=vec3(.135,.249,.223);
 if(d.y>.005){
  vec2 wood=p.xz+d.xz*(1.505-p.y)/d.y;
  float spec=sm(.72,.008,length(wood-vec2(.025,1.362)));
  float stripe=sm(.76,.98,cos(wood.x*6.+wood.y*.53));
  image+=vec3(.317,.277,.192)*stripe*sm(2.6,.83,length(wood));
  image+=vec3(.759,.539,.19)*spec;
  image+=vec3(.897,.963,.776)*pow(sat(dot(d,normalize(vec3(-.57,.41,-.61)))),18.);
 }
 vec3 bodies[7]=vec3[7](vec3(-.45,-.21,.32),vec3(.35,-.49,-.9),vec3(-.72,.23,-1.42),vec3(.63,.09,1.96),vec3(-.08,.52,.81),vec3(.18,.07,-.35),vec3(-.31,-.72,.73));
 float edgeLight=0.;
 for(int i=0;i<7;i++){
  vec3 b=bodies[i];
  vec2 u=vec2(cos(b.z),-sin(b.z)),w=vec2(-u.y,u.x);
  vec3 x=vec3(dot(at-b.xy,u)/.194,(p.y-.724)/.126,dot(at-b.xy,w)/.122);
  vec3 y=vec3(dot(d.xz,u)/.194,d.y/.126,dot(d.xz,w)/.122);
  float contact=length(x);
  float low=sm(1.22,.99,contact);
  float m=max(.0,-dot(x,y)/dot(y,y));
  float dd=length(x+m*y);
  float reflectance=sm(1.07,.925,dd)*sm(.0,.093,m);
  image=mix(image,vec3(.833,.681,.421)*(.51+.32*wave.x+.32*dd),reflectance);
  edgeLight+=sm(.026,.0,abs(contact-1.018))*(.43+.46*wave.y);
  base*=1.-low*.24;
 }
 vec3 water=mix(base*(.614+.18*wave.y),image,.21+.63*edge);
 water+=vec3(.791,.916,.774)*edgeLight;
 float spec=pow(sat(dot(d,normalize(vec3(-.36,.243,-.696)))),107.);
 water+=vec3(.86,.774,.548)*spec;
 return mix(base,water,wet);
}
`;
const finish='C=vec4(c*mix(.79,1.,ao),.5+(focus(P)-.5)*.63);';
const wetFS=cap+surface+basin.reelFS.replace(finish,`
  bool shell=M.w>3.5&&M.w<4.5;
  bool hero=shell&&distance(P.xz,crown.xz)<.229;
  if(M.w>4.5&&M.w<5.5&&(P.y<.690||eye.y<.691))discard;
  if(M.w>4.5&&M.w<5.5)c=mirrorWaves(P.xz-vec2(-.452,1.188),P,v,c);
  float blur=.5+(focus(P)-.5)*.63;
  c*=mix(.79,1.,ao);
  if(hero){
    c=onCrown(P,n,v,c,texture(surfaceMap,coord).r-.475);
    blur=mix(.5,blur,sm(.226,.373,sailing));
  }
  C=vec4(c,blur);`);
// Free fibres are ellipsoidal arcs in material space. Their roots stay buried
// in the sericin. The intervening bows catch the same grazing light.
const hairVS=`
uniform vec3 crown;
uniform float sailing;
out vec3 P,N,T;
out float seq,arc,coverage;
vec3 fuzz(float u,float id,vec3 a,vec3 b){
 float alpha=6.283*a.x;
 vec2 run=vec2(cos(alpha),sin(alpha));
 vec2 across=vec2(-run.y,run.x);
 float x=(u-.5)*(.46+1.958*b.y);
 float curve=(a.y-.5)*1.831+(.03+.116*b.z)*sin(x*4.85+19.7*a.x);
 vec2 xz=x*run+across*curve;
 float q=length(xz);
 vec2 v=xz*(sin(q)/max(q,.00001));
 float rise=(-.00046+sin(PI*u)*(.00081+.00236*a.z+.0057*pow(a.y,11.)));
 rise+=.00031*sin(23.*x+TAU*b.y);
 vec3 dir=vec3(v.x,cos(q),v.y);
 float th=atan(dir.z,dir.y),t=dir.x;
 float shell=1.+.031*(.867+.133*sin(8.86))*sin(3.07*t)+.045*(1.-cos(t*7.5))-.05*t*t;
 shell*=1.+.009*sin(6.*th+4.*t)+.006*sin(11.*th-t*7.);
 vec3 co=(vec3(.198+.012*cos(18.084),.126*shell,.12*shell)+rise)*dir;
 co.xz=turn(.81)*co.xz;
 return crown-vec3(0.,.126,0.)+co;
}
void main(){
 float u=st.x,j=float(gl_InstanceID);
 vec3 a=vec3(hash(vec2(j,.12)),hash(vec2(j,.54)),hash(vec2(j,.87)));
 vec3 b=vec3(hash(vec2(j,1.11)),hash(vec2(j,2.5)),hash(vec2(j,.32)));
 vec3 loc=fuzz(u,j,a,b);
 T=normalize(fuzz(u+.00029,j,a,b)-fuzz(u-.00029,j,a,b));
 vec3 A=normalize(cross(T,loc-crown+vec3(0.,.126,.0)));
 N=A*cos(TAU*st.y)+cross(T,A)*sin(TAU*st.y);
 float lit=sm(.223,.321,sailing)*sm(.627,.453,sailing);
 float base=.000055+.000082*b.z;
 float radius=max(base,1.683*dot(loc-eye,dir)/(res.y*lens));
 coverage=lit*sm(.0,.096,u)*sm(1.,.882,u)*min(.876,base/radius);
 P=loc+radius*N;
 gl_Position=project(P);
 seq=b.x;arc=u;
}`;
const hairFS=`
in vec3 P,N,T;
in float seq,arc,coverage;
uniform float sailing;
void main(){
 vec3 n=normalize(N),v=normalize(eye-P);
 vec3 light=normalize(vec3(-.646,.754,-.391));
 float soft=sat(.62+.42*dot(n,light));
 float band=pow(sat(dot(normalize(light+v),n)),5.);
 vec3 c=mix(vec3(.453,.338,.227),vec3(1.,.872,.627),.406+.44*soft+.13*seq);
 c*=.881+.216*seq;
 c+=vec3(.749,.576,.389)*band;
 c+=.061*sin(arc*38.+6.*seq);
 C=vec4(c,coverage*sm(.0,.641,abs(dot(n,v))));
}`;

const strandVS=`
uniform vec3 focusRight,focusUp,crown,guide;
uniform float width0,sailing,originTime,rise,wound;
out float index,stepOn;
out vec3 P,N,T;
vec3 follow(float u,float i){
 float x=u*sm(.43,1.27,originTime);
 vec2 a=vec2(-.10*sin(PI*x*1.71)+.238*x*x,-x*.76);
 a+=vec2(.013*sin(8.*x),.028*sin(6.*x))*(1.+i*.038);
 a+=(i-3.)*.0042*vec2(cos(9.*x+i),sin(5.*x))*sin(x*PI);
 a.x+=(.055*sin(4.*originTime)+.0065*sin(wall*1.42)+.002*sin(wall*2.13))*sin(3.*x);
 a.y+=.0027*sin(wall*1.17)*sin(5.*x);
 vec3 dry=crown+width0*(focusRight*a.x-focusUp*a.y);
 vec3 start=crown-vec3(0.,.003,0.)*sm(.556,.771,sailing);
 float extent=.576+.424*sm(.367,.791,sailing);
 // Sinuous slack straightens only as the end is taken over the water.
 float k=u*extent;
 vec3 outwards=mix(start,guide,k);
 vec3 ort=normalize(cross(guide-start+vec3(.001),vec3(1.,0.,0.)));
 outwards.z+=.086*(1.-sm(.12,.84,rise))*sin(PI*k);
 float loose=sm(.809,.449,sailing);
 outwards+=vec3(-.036*sin(PI*u*1.6-.811),.067,.042*sin(u*TAU-8.48*sailing))*loose*sin(PI*u);
 outwards+=sin(k*PI)*.0031*sin(u*31.-rise*71.+4.-wound*8.9)*ort;
 outwards+=loose*(i-2.)*.00048*sin(PI*u)*vec3(cos(i+11.*u),.12,sin(2.*i-11.*u));
 return mix(dry,outwards,sm(.224,.323,sailing));
}
void main(){
 float u=st.x,i=float(gl_InstanceID);
 vec3 p=follow(u,i);
 T=normalize(follow(u+.00021,i)-follow(u-.00021,i));
 vec3 U=normalize(cross(T,vec3(1.,0.,0.)));
 N=U*cos(st.y*TAU)+cross(T,U)*sin(st.y*TAU);
 float z=dot(p-eye,dir);
 float first=(i==0.?max(.00091,.64/res.y):max(.00036,.42/res.y))*sm(.0,.09,u*sm(.43,1.27,originTime))*3.1*width0;
 float d=sm(.272,.839,sailing);
 float core=i==0.?.00043:.000096;
 float size=mix(first,core,sm(.228,.34,sailing));
 if(i>.5)size*=sm(.423,.306,sailing);
 if(i<.5)size=mix(size,max(.0043,.98*z/(lens*res.y)),d*d);
 P=p+N*size;
 index=i;stepOn=u;
 gl_Position=project(P);
}`;
const strandFS=`
uniform float sailing,rise,wound;
uniform vec3 crown,guide;
in float index,stepOn;
in vec3 P,N,T;
void main(){
 vec3 v=normalize(eye-P),n=normalize(N);
 vec3 b=normalize(vec3(-.638,.746,.352));
 float l=.5+.5*dot(n,b);
 float bright=pow(sat(dot(n,normalize(v+b))),10.);
 float stream=exp(-pow(abs(stepOn-1.14*sm(.23,.722,sailing))*11.,2.));
 vec3 c=mix(vec3(.746,.413,.137),vec3(1.,.96,.73),l);
 c+=vec3(1.,.914,.66)*(.321*bright+.314*stream);
 c+=.064*sin(stepOn*94.31+sailing*17.3+index)*sm(.39,.16,stepOn);
 float flow=1.-(1.-stepOn)*length(guide-crown+vec3(0.,.003,0.));
 float glint=fract((flow-(rise-.265)*5.56-wound*1.18)/1.54);
 float light=exp(-pow(abs(glint-.44)*10.,2.));
 vec3 silk=mix(vec3(.89,.656,.313),vec3(1.,.956,.737),.37+.19*sin(flow*17.-rise*94.52-wound*20.06));
 float macro=sm(3.64,.92,fd);
 silk*=mix(.994,.59+.49*l,macro);
 silk+=light*vec3(.23,.349,.35)+vec3(.217,.155,.126)*pow(l,10.)*macro;
 c=mix(c,silk,sm(.645,.852,sailing));
 C=vec4(c,mix(.5,focus(P),sm(.224,.41,sailing)));
}`;
// View from a submerged dome. Locate the near waterline on the hemisphere,
// then trace above it through air or below it to the interface and silk.
const portGlass=camGL+`
uniform sampler2D backPlate,surfaceMap;
uniform float sailing;
vec3 shapes[7]=vec3[7](vec3(-.45,-.21,.32),vec3(.35,-.49,-.9),vec3(-.72,.23,-1.42),vec3(.63,.09,1.96),vec3(-.08,.52,.81),vec3(.18,.07,-.35),vec3(-.31,-.72,.73));
float waves(vec2 p){
 return .5+.169*sin(p.x*13.1+p.y*8.7+wall*.62+2.*sailing)
            +.172*cos(p.y*17.-wall*.41+p.x*3.93+1.7*sin(4.7*p.x+.1*wall))
            +.157*sin(7.9*p.x-11.1*p.y+.39*wall+.51*sin(12.*p.x+.1*wall));
}
float lace(vec2 p){
 vec2 s=turn(.377)*p;
 float g=waves(p*1.273+wall*.0086);
 float v=waves(s*1.72-vec2(.03,-.069)*wall+.141*g);
 return .195+.247*g+.12*v+.451*sm(.212,.004,abs(v-.352))+.54*sm(.27,.017,abs(g-.531));
}
vec3 lightbox(vec3 q){
 vec2 a=(q.xz/(q.y+.042))*2.8;
 float cloud=fbm(a*.39+.055*wall);
 vec3 c=mix(vec3(.056,.209,.22),vec3(.552,.837,.734),.187+.63*cloud+.37*q.y);
 float spec=dot(q,normalize(vec3(-.37,.86,-.318)));
 float gloss=pow(sat(spec),8.);
 vec2 bars=abs(fract(a*vec2(.67,.512)+.5)-.5);
 float trellis=sm(.112,.012,min(bars.x,bars.y));
 c*=1.-.31*trellis*gloss;
 c+=vec3(.716,.538,.311)*pow(sat(spec),12.)+vec3(.442,.451,.293)*pow(sat(spec),54.);
 return c;
}
void main(){
 vec2 a=ortho(uv,center);
 vec3 r=normalize(dir+(side*a.x-up*a.y)*2./lens);
 vec2 screen=vec2(uv.x,1.-uv.y);
 vec2 wob=eye.xz+.096*r.xz;
 float wallup=.691+.0058*(waves(wob)-.5)+.00093*sin(uv.x*11.7+.49*wall);
 float level=eye.y+.085*r.y-wallup;
 float rim=sm(.0042,.0,abs(level));
 float wet=sm(.0024,-.0024,level);
 vec2 refr=rim*vec2(.003*cos(uv.x*31.),.025)*sin(level*626.);
 vec4 old=texture(backPlate,screen+refr);
 vec3 c=old.rgb;
 if(wet>.001){
  float depth=max(.003,.691-eye.y);
  float len=r.y>.0001?depth/r.y:16.;
  vec2 site=eye.xz+r.xz*min(2.,len);
  vec2 p=site-vec2(-.452,1.188);
  float glide=.0009*sin(6.*wall);
  vec2 slope=vec2(waves(site+glide),waves(site.yx+.769))-.5;
  vec3 n=normalize(vec3(.326*slope.x,1.,.329*slope.y));
  float tilt=dot(r,n);
  // The cone of transmitted light closes at the water-air critical angle.
  vec3 sky=refract(r,-n,1.333);
  float through=sm(.604,.724,tilt)*sm(1.156,.954,length(p));
  float caustic=lace(site);
  vec3 field=vec3(.013,.099,.107)*(.711+caustic*.49);
  vec3 beam=normalize(vec3(-.371,.913,-.419));
  float where=max(.0,dot(beam,r));
  float gleam=pow(where,5.);
  field+=vec3(.036,.153,.136)*sm(.126,.746,r.y)+vec3(.16,.21,.134)*pow(caustic*.574,4.);
  vec2 off=site+sky.xz*(1.505-.691)/max(.015,sky.y);
  vec2 guidePos=off-vec2(.040,1.392);
  float hoop=sm(.038,.008,abs(length(guidePos)-.086));
  float pin=sm(.037,.006,abs(guidePos.y+1.157*guidePos.x))*sm(-.012,.089,guidePos.x)*sm(1.,.91,guidePos.x);
  float joiner=max(hoop*.61,pin)*(.29+.357*caustic);
  vec3 above=mix(lightbox(sky)*(.593+.304*caustic),vec3(.523,.453,.274),joiner*.529);
  field=mix(field,above,through);
  field+=vec3(.215,.363,.246)*sm(.083,.011,abs(tilt-.664))*(1.-through*.72);
  vec3 glow=vec3(.079,.208,.181)*(.34+.66*gleam);
  float first=min(len+.013,2.42);
  float picked=.0,edge=1.;
  vec3 fibre=vec3(0.);
  vec3 center3=vec3(-.452,.724,1.188);
  for(int i=0;i<7;i++){
    vec3 block=shapes[i];
    vec3 center_i=center3+vec3(block.x,.0,block.y);
    vec2 v=vec2(cos(block.z),-sin(block.z)),w=vec2(-v.y,v.x);
    vec3 rel=eye-center_i;
    vec3 radius=vec3(.198+.012*cos(float(i)*4.521),.131,.124);
    vec3 x=vec3(dot(rel.xz,v),rel.y,dot(rel.xz,w))/radius;
    vec3 d=vec3(dot(r.xz,v),r.y,dot(r.xz,w))/radius;
    float bb=dot(x,d),aa=dot(d,d),cc=dot(x,x)-1.;
    float delta=bb*bb-aa*cc;
    float distanceAlong=(-bb-sqrt(max(.0,delta)))/aa;
    if(delta>.0 && distanceAlong>.0&&distanceAlong<first){
       vec3 hit=eye+r*distanceAlong;
       vec3 t=normalize((x+distanceAlong*d)/radius);
       vec2 plane=t.x*v+t.z*w;
       vec3 normal=vec3(plane.x,t.y,plane.y);
       float pearl=pow(1.-sat(dot(-r,normal)),1.014);
       float tips=sm(.60,.723,hit.y);
       float ca=lace(hit.xz*1.373+.383*hit.y);
       float nap=textureLod(surfaceMap,vec2(.5+atan(t.z,t.y)/TAU,.5+asin(t.x)/PI),max(.0,log2(3221.*distanceAlong/res.y))).r-.48;
       float shine=pow(sat(dot(normal,normalize(vec3(-.38,-.211,.872)))),11.);
       vec3 gold=mix(vec3(.063,.163,.119),vec3(.871,.736,.43),.046+.434*tips+.26*pearl+.142*ca);
       fibre=gold*(.476+.576*ca)+vec3(.691,.571,.347)*pearl;
       fibre+=vec3(.652,.751,.584)*sm(.0042,.0008,abs(.685-hit.y+.0034*(ca-.57)))*(.166+.247*ca);
       fibre+=vec3(.104,.178,.173)*sat(.301+dot(normal,vec3(.315,-.772,-.693)));
       fibre+=vec3(.151,.193,.119)*shine;
       fibre*=.846+.133*old.r+.524*nap+.085*(noise(hit.xz*569.+hit.y*411.)-.5);
       picked=1.;
       first=distanceAlong;
       edge=pearl;
    }
    vec2 local=site-center_i.xz;
    vec2 ellipse=vec2(dot(local,v)/radius.x,dot(local,w)/radius.z);
    float dg=length(ellipse);
    // At the critical angle the underside reappears as a short reflection.
    vec3 mirror=x;
    mirror.y+=.066/radius.y;
    float along=max(len,-dot(mirror,d)/aa);
    float band=length(mirror+along*d);
    float trail=sm(1.106,.954,band)*sm(.66,.333,tilt)*sm(.19,.012,depth);
    vec3 lightRing=vec3(.316,.391,.271)*(.613+.272*caustic);
    lightRing+=vec3(.191,.113,.099)*sm(.88,1.,band);
    field=mix(field,lightRing,trail*.931);
    field+=vec3(.557,.443,.238)*sm(.06,.0,abs(dg-.985))*(.16+.38*caustic);
    field*=1.-.57*sm(1.04,.92,dg);
  }
  float span=min(1.5,first);
  float surface=sm(.26,.029,depth);
  vec3 ray=vec3(.008,.093,.107);
  float shafts=.0;
  for(int j=0;j<5;j++){
    vec3 k=eye+r*span*(float(j)+.5)/5.;
    vec2 g=k.xz+beam.xz*(.691-k.y)/beam.y;
    shafts+=pow(sat(waves(g*1.47+vec2(.011,.02))+.112),3.)*.2;
  }
  vec3 light=vec3(.162,.261,.163)*shafts*(.59+1.21*gleam)*span;
  vec3 teal=mix(field,fibre,picked);
  vec3 lightPath=vec3(.316,.188,.171)*span;
  teal=mix(glow,teal,exp(-lightPath))+light+vec3(.214,.17,.081)*pow(where,18.)*(1.-picked);
  c=mix(c,teal,wet);
  old.a=mix(old.a,mix(.694,.48,picked),wet);
 }
 c=mix(c*.776,vec3(1.,.92,.651),.346*rim)*(.75+.25*(1.-rim))+c*(.224-.224*rim);
 c+=vec3(.548,.54,.328)*sm(.0019,.0,abs(level-.0014));
 C=vec4(c,mix(old.a,.93,rim));
}`;


const travelTime=duration=>shots[4].travel([[0,0],[.13,.138],[.303,.345],[.414,.457],[.486,.497],[.574,.556],[.649,.628],[.694,.655],[.812,.769],[.907,.875],[1,1]],duration)[0];
function shoot(r,q){
 const g=r.g,u=travelTime(legTime(q.x));
 let tex=r.targetAt(0);
 const {ar,port,detail,eco,wound}=r.s;
 const version=globalThis.reelStudy||3;
 const sectorScale=.069/max(1.,ar*.633);
 const sectorOrigin=[.639-.0049*port,.428-.004*port];
 const principal=[.5-1.6*(sectorOrigin[0]-.632)/(sectorScale*ar),.5-(sectorOrigin[1]-.418)/sectorScale];
 const micro=.081/max(1.,ar*.715);
 const launch=[join,0,0,0,-.812,1.361,micro,.066,principal[0],principal[1],36.];
 let lens=11;
 if(u<join){
    r.s.motion=q.old;
    r.s.locate=phase(0,join+.012,u)/phase(0,join+.012,join);
    r.s.sector=sectorScale;r.s.sectorOrigin=sectorOrigin;
    shots[1].paint(r,q.old);
 }else{
    r.s.motion=q.next;
    function rig(angles){
      const [x,y,z,yaw,pitch,dist,roll,cx,cy,fov]=angles;
      const v=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)];
      const aim=plus(top,[x,y,z]);
      return camera(plus(aim,scale(v,dist)),aim,fov,[cx,cy],roll)
    }
    const origin=rig(launch.slice(1));
    const surround=version===1?[
      [.432,.019,.012,-.019,.014,.451,.385,-.116,.51,.452,45],
      [.548,.042,.079,-.064,1.139,.984,.799,.153,.498,.476,52],
      [.676,.161,.19,-.143,1.315,.61,1.195,.095,.51,.464,45]
     ]:version===3?[
      [.408,.006,-.039,-.013,-1.30,.035,.27,-.077,.536,.498,48],
      [.468,.024,-.079,-.12,-.92,-.235,.409,-.136,.57,.471,57],
      [.524,.073,-.119,-.288,-.715,-.791,.483,-.157,.506,.495,69],
      [.576,.129,-.109,-.472,-.496,-1.049,.504,-.017,.512,.502,73],
      [.627,.119,-.052,-.296,-.155,-.413,.587,.144,.516,.499,61],
      [.702,.107,.055,-.177,.337,.149,.797,.224,.498,.477,47]
    ]:[
      [.431,.007,-.049,-.044,-1.193,-.078,.343,-.083,.587,.497,52],
      [.516,.019,-.078,-.166,-.654,version===3?-.43:-.126,.542,-.165,.526,.489,59],
      [.589,.038,-.049,-.226,-.228,version===3?-.593:-.069,.617,.035,.448,.467,61],
      [.661,.109,.018,-.176,.286,.061,.746,.173,.481,.526,52]
    ];
    const path=[[.195,...launch.slice(1,6),micro*1.146,...launch.slice(7)],launch,
      [.246,.0,.0,.0,-.908,.998,micro*.897,.094,principal[0],principal[1],36.51],
      [.296,.002,-.001,-.002,-1.236,.387,.087,.174,.441,.497,39],
      [.361,.013,.002,-.007,-1.602,.163,.179,.061,.487,.531,46],
      ...surround,
      [.749,.191,.208,-.137,.781,.42,1.14,.068,.506,.493,45],
      [.846,.419,.416,-.26,.711,.39,1.671,-.105,.521,.49,40],
      [.931,.426,.39,-.371,.478,.542,2.916,-.117,.555,.432,37],
      [1.,.325,.372,-.619,.366,.61,4.65,-.061,.57,.437,34]];
    const pose=shots[4].travel(path,u);
    const stretch=1+phase(.665,.945,u)*port*.391+.229*phase(.335,.433,u)*phase(.54,.466,u)+.131*phase(.605,.657,u)*phase(.731,.686,u);
    pose[5]*=stretch;
    const tall=phase(1.24,.43,ar);
    pose[7]+=tall*shots[4].travel([[.225,0],[.36,0],[.462,-.298],[.52,-.115],[.561,-.054],[.62,.161],[.674,.282],[.797,.228],[.906,.06],[1,0]],u)[0];
    pose[9]+=tall*phase(.275,.481,u)*phase(.862,.661,u)*18.6;
    const data={crown:top,sectorOrigin,focusEye:origin.eye,focusUp:origin.up,focusRight:origin.side,focusDir:origin.dir,principal,focal:origin.lens,sectorScale,sailing:u,dryShell:'cocoon'};
    r.s.bath=u<.924?{data,fs:wetFS}:null;
    r.s.singlePass=u<.549;
    shots[2].paint(r,q.next,(eye,target)=>{
      const a=phase(.822,.999,u);
      const b=phase(.13,.97,q.next);
      const loc=rig(pose);
      if(version===3&&u>.361&&u<.749){
        const start=path.find(p=>p[0]===.361),end=path.find(p=>p[0]===.749);
        const altitude=key=>top[1]+key[2]+sin(key[5])*key[6];
        const h=shots[4].travel([[.296,.881],[.361,altitude(start)],[.402,.798],[.428,.737],[.469,.678],[.486,.64],[.54,.353],[.574,.316],[.616,.493],[.635,.622],[.657,.693],[.677,.747],[.694,.872],[.716,1.168],[.749,altitude(end)],[.846,1.903]],u)[0];
        const look=plus(loc.eye,scale(loc.dir,loc.fd));loc.eye[1]=h;
        Object.assign(loc,camera(loc.eye,look,pose[9],loc.center,pose[6]));
      }
      const c=port?[mix(.508,.554,b),.419]:[mix(.57,.643,b),.443];
      const dist=Math.exp(mix(Math.log(loc.fd),Math.log(Math.hypot(...minus(eye,target))),a));
      let dir=unit(lerp3(scale(loc.dir,-1),unit(minus(eye,target)),a));
      let aim=lerp3(plus(loc.eye,scale(loc.dir,loc.fd)),target,a);
      return camera(plus(aim,scale(dir,dist)),aim,mix(pose[9],34,a),lerp3(loc.center,c,a),mix(pose[6],mix(-.095,.008,b),a))
    });
    const cam=basin.cam;
    if(u<.627)r.grid('raw-silk',hairVS,hairFS,{...cam,...data},61,6,eco?138:344,true);
    if(r.s.singlePass)r.grid('first-silk',strandVS,strandFS,{...cam,...data,originTime:q.old,guide:basin.feedStart,rise:basin.rise,wound,width0:2*origin.fd/origin.lens},137,10,u<.621?(eco?2:5):1);
    if(version===3&&cam.eye[1]<.798&&u>.368&&u<.741){
      const image=r.targetAt(1);
      r.flat('below-the-waterline',portGlass,{...cam,backPlate:tex,sailing:u});
      tex=image
    }
    lens=mix(11,8,phase(.601,.97,u))+phase(.225,.414,u)*phase(.867,.636,u)*22;
 }
 g.bindFramebuffer(g.FRAMEBUFFER,null);
 r.flat('finish',finishGL,{fromScene:tex,toScene:tex,kind:0,b0:lens,b1:lens,blend:0});
}
shoot.thresholds=[join,.226,.549,.621,.627,.924].map(point=>{
 let a=0,b=1;
 for(let k=0;k<37;k++){let mid=(a+b)/2; if(travelTime(mid)<point)a=mid;else b=mid}
 return (a+b)/2
});
return shoot;
})();
function alongSilk(r,q){shellFlight(r,q)}


// Beyond the waterline the eye is dollied in the reeling stand's world.
// The angled keys use distances along and above the nominal upper tangent.
// Their origin is the centre of the physical eyelet. Nothing is projected
// into the aperture. The wheel behind it is the same mesh seen at the end.
(()=>{
 const wheel=shots[2],G=wheel.guide;
 const D=[0,.7,-Math.sqrt(.51)],V=[0,Math.sqrt(.51),.7];
 const feed=(x,d,h)=>plus(plus(wheel.feedStart,[x,0,0]),plus(scale(D,d),scale(V,h)));
 const key=(s,eye,at,roll,fov,x=.5,y=.5)=>{
   const view=minus(at,eye);
   return [s,...eye,...unit(view),Math.log(Math.hypot(...view)),roll,fov,x,y];
 };
 const through=(s,x,d,h,tx,td,th,roll,fov,cx,cy)=>key(s,feed(x,d,h),feed(tx,td,th),roll,fov,cx,cy);
 const keys=[
   key(4.62,[-.52,.396,1.695],[-.416,.685,1.267],.051,67,.504,.497),
   key(4.856,[-.494,.547,1.903],[-.387,.819,1.297],.111,63,.51,.488),
   key(5.036,[-.449,.642,2.077],[-.285,.962,1.277],.155,58,.522,.49),
   key(5.196,[-.395,.691,2.179],[-.236,1.067,1.242],.109,61,.514,.483),
   key(5.346,[-.345,.786,2.319],[-.351,1.104,1.171],.074,65,.511,.47),
   key(5.635,[-.242,1.15,2.458],[-.316,1.112,1.131],.008,63,.504,.49),
   key(5.851,[-.211,1.235,2.37],[-.301,1.138,1.196],-.046,62,.492,.49),
   key(6.105,[-.174,1.254,2.003],[-.178,1.28,1.308],-.083,65,.5,.487),
   key(6.34,[-.145,1.258,1.668],[-.059,1.412,1.336],-.116,70,.502,.486),
   key(6.555,[-.096,1.273,1.505],[-.001,1.467,1.339],-.109,72,.5,.5),
   key(6.82,[-.048,1.313,1.419],[.012,1.497,1.36],-.034,72,.5,.5),
   key(7.075,[-.001,1.393,1.422],[.021,1.51,1.352],.053,72),
   through(7.312,.003,-.078,.013,.005,.023,.002,.132,71),
   through(7.53,.023,-.016,.033,.006,.076,.006,.204,68),
   through(7.786,.084,.064,.054,.001,.205,.001,.235,61),
   through(8.065,.119,.189,.079,-.005,.404,-.002,.132,56),
   through(8.45,.137,.494,.098,-.014,.836,-.004,-.062,55),
   through(8.924,.167,.904,.166,.003,1.467,.007,-.094,55),
   through(9.157,.222,1.138,.187,.007,1.654,-.013,-.146,53),
   through(9.35,.259,1.4,.176,.011,1.696,.001,-.163,49),
   through(9.606,.314,1.829,.156,.015,1.877,.018,-.088,46),
   through(9.878,.435,2.143,.254,.016,2.129,.001,.037,44),
   through(10.12,.66,2.38,.494,.021,2.34,-.071,.126,44),
   through(10.349,1.096,2.31,.976,.022,2.382,-.14,.158,42,.517,.479),
   key(10.506,[1.498,3.949,.992],[.083,2.845,-.41],.091,40,.543,.468),
   key(10.97,[2.621,4.61,2.551],[.089,2.239,-.392],.058,38,.601,.441),
   key(11.4,[3.307,4.712,5.027],[.064,1.722,-.166],.012,36,.644,.439),
   key(12,[3.601,4.364,7.23],[.054,1.59,-.14],.008,34,.643,.443)
 ];
 // Ease the accelerations at the spline knots. Symmetric weighted samples
 // are evaluated in scene time so a seek or a return takes the same path.
 function poseAt(time){
   const k=shots[4].travel(keys,time);
   const width=.068+.068*phase(8.37,9.246,time)*phase(10.48,9.86,time);
   const taps=[.25,.125,.03125];
   for(let i=1;i<=3;i++){
     const a=shots[4].travel(keys,time-width*i),b=shots[4].travel(keys,time+width*i);
     for(let j=0;j<k.length;j++){
       const weight=taps[i-1]*(j<3?.52:1);
       k[j]+=weight*(a[j]+b[j]-2*k[j])
     }
   }
   return k
 }
 wheel.track=(r,prev,t)=>{
   const s=wheel.flightSeconds(t);
   if(s<4.747||s>=12)return prev;
   const {ar,detail,offset}=r.s,tall=phase(1.32,.44,ar);
   const k=poseAt(s);
   let eye=k.slice(0,3),dir=unit(k.slice(3,6));
   // In portrait, rise above the thread on exit so the receiving bar
   // stays in view without cutting the camera away from the silk.
   const lift=.835*phase(1.13,.40,ar)*phase(7.51,7.946,s)*phase(9.14,8.24,s);
   if(lift>0){
     const arc=p=>plus(scale(D,dot(D,p)),plus(scale(V,dot(V,p)*cos(lift)+p[0]*sin(lift)),[p[0]*cos(lift)-dot(V,p)*sin(lift),0,0]));
     eye=plus(wheel.feedStart,arc(minus(eye,wheel.feedStart)));
     dir=arc(dir);
   }
   const portrait=phase(1.536,.47,ar);
   const fan=phase(5.176,5.586,s)*phase(6.484,5.84,s);
   const open=fan*(.39*portrait+.61*phase(.957,.386,ar));
   const stepBack=[.028*open,.246*open,.896*open];
   eye=plus(eye,stepBack);
   const turnIn=phase(4.748,5.386,s),back=phase(10.591,11.972,s);
   const entry=1-turnIn,exit=back,base=1-entry-exit;
   const rel=plus(scale(eye,base),scale(prev.eye,entry+exit));
   const forward=unit(plus(scale(dir,base),scale(prev.dir,entry+exit)));
   const right=unit(cross(prev.dir,[0,1,0]));
   const angle=Math.atan2(dot(prev.side,cross(right,prev.dir)),dot(prev.side,right));
   // Pull focus with the portrait dolly. A slight bias to the guide keeps
   // the fine threads in focus against the soft slats beyond the basin.
   const focus=Math.exp(mix(Math.log(prev.fd),k[6],base))
      -.883*base*dot(stepBack,forward);
   const bank=mix(angle,k[7]-.20*lift,base);
   const fov=mix(360/PI*Math.atan(1/prev.lens),k[8]+tall*15+open*10.2,base);
   const center=lerp3(prev.center,k.slice(9,11),base);
   const cam=camera(rel,plus(rel,scale(forward,focus)),fov,center,bank);
   // Parallel to the stand's axle even when looking straight up.
   const horizon=phase(5.27,6.37,s)*phase(8.8,7.49,s);
   if(horizon>0){
     const level=unit(minus([1,0,0],scale(forward,forward[0])));
     const x=unit(lerp3(unit(cross(forward,[0,1,0])),level,horizon)),y=cross(x,forward);
     cam.side=plus(scale(x,cos(bank)),scale(y,sin(bank)));
     cam.up=plus(scale(y,cos(bank)),scale(x,-sin(bank)));
   }
   // A long narrow frame has less room on either side of the guide.
   // Shift the optical centre, keeping the physical path through the bore.
   const guard=phase(4.764,4.984,s)*phase(6.892,6.223,s)*tall;
   if(guard>0){
     const x=project(cam,G,ar)[0];
     cam.center[0]+=(.595+.093*open-x)*guard;
   }
   cam.center[1]+=.079*lift-.065*open;
   cam.center[0]+=fan*(.094*portrait+phase(1.55,1.18,ar)*mix(.035,.073,phase(.48,.91,ar)));
   cam.center[0]-=.121*phase(.93,.42,ar)*phase(7.37,7.672,s)*phase(8.21,7.762,s);
   cam.center[0]-=.056*tall*phase(8.62,9.117,s)*phase(9.414,9.23,s);
   cam.lens*=1+.57*detail*base;
   cam.center[0]-=base*offset[0]*.39;
   cam.center[1]+=base*offset[1]*.36;
   return cam;
 };
})();
