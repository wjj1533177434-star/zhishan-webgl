// Six reversible close-ups on warp preparation. World axes X along the beam,
// Z along the warp, Y vertical. The number of ends and pitch are enlarged for teaching.
(()=>{
const chestnut=0x9f5224,ash=0xcd843d,ebony=0x482119,red=0x92251b,brass=0xd5a24f;
const silk=0xf2d9ae, rope=0xdcb174,cord=0xc73b1c;
const vignette=`
uniform float liftVeil;
float vignette(){
  vec2 p=gl_FragCoord.xy/res;
  return mix(.17+.64*liftVeil,1.,mix(sm(.18,.444,p.x),sm(.143,.37,p.y),port))*(1.-.24*dot(p-.5,p-.5));
}
vec3 shoulder(vec3 c){
  float hi=max(max(c.r,c.g),c.b);
  if(hi>.784)c*= (.784+.216*(1.-exp(-4.63*(hi-.784))))/hi;
  return c*vignette();
}
`;
const roomGL=`
uniform sampler2D room;
uniform vec3 tint;
uniform float drift;
`+vignette+`
vec3 emptyRoom(vec2 uv){
  vec2 q=(uv-.5)*vec2(.51,.48)+vec2(.54+.18*drift,.347);
  vec3 b=textureLod(room,q,5.8).rgb;
  float h=sm(.91,.09,length((uv-vec2(.58,.41))*vec2(1.,1.13)));
  float beam=sm(.47,.0,abs(.56-uv.x-.31*uv.y));
  vec3 c=tint*.40+(.22+.24*h)*tint*b*2.5+b*b*(.08+.254*beam);
  c*=.43+.67*h;
  c+=vec3(.08,.053,.012)*beam*h;
  c+=.021*(hash(gl_FragCoord.xy)-.5);
  return shoulder(c);
}`;
const back=roomGL+'void main(){C=vec4(emptyRoom(uv),1.);}';
const woodFS=solidFS.replace('void main()',vignette+'uniform int item; void main()')
.replace('C=vec4(varnish(P,n,v,coord,M.rgb,M.w,shade),focus(P));',`
  vec3 c=varnish(P,n,v,coord,M.rgb,M.w,shade);
  c*=vec3(.924,.883,.862);
  // Local occlusion in the beam, reed, knots and heddle bars. These contacts
  // live in world space, independent of the direction of camera travel.
  if(item==0){
    float post=sm(.216,.089,abs(abs(P.x)-1.69));
    c*=1.-.53*post*sm(.445,.24,length(P.yz));
    c*=1.-.53*sm(-.5,-.28,P.y)*sm(-.14,-.25,P.y)*post;
    c*=1.-.43*sm(1.47,1.25,abs(P.x))*sm(.4,.304,length(P.yz));
  }else if(item==1){
    c*=1.-.56*sm(.358,.54,abs(P.y))*sm(.67,.483,abs(P.y));
    float barShade=abs(fract(P.x/.11+P.y*.71)-.5);
    c*=1.-.32*sm(.38,.08,barShade)*sm(.0,-.14,P.y)*sm(-.38,-.079,P.y);
  }else if(item==2){
    float g=abs(fract((P.x-.024)/.417+.5)-.5)*.417;
    c*=1.-.55*sm(.129,.045,g)*sm(1.44,1.34,abs(P.x));
    c*=1.-.46*sm(.291,.091,abs(abs(P.x)-1.691));
  }else if(item==3){
    float lane=P.x/.22;
    float g=abs(fract(lane-(P.z>0.?.75:.25)+.5)-.5)*.22;
    c*=1.-.59*sm(.104,.012,g)*sm(1.517,1.35,abs(P.x))*sm(.0,.089,P.y);
    c*=1.-.32*sm(.078,-.128,P.y);
  }else if(item==4){
    float g=abs(fract(P.x/.22-(P.z>0.?.75:.25)+.5)-.5)*.22;
    c*=1.-.51*sm(.043,.007,g)*sm(1.284,1.188,abs(P.x));
  }
  c+=vec3(.015,.031,.038);
  c*=shade*(.53+.47*sm(-2.21,-.57,P.y));
  C=vec4(shoulder(c),.5+(focus(P)-.5)*1.47);`);
// The same centre curve gives the surface, local frame and anisotropic highlight.
const yarnCode=`
uniform float k,s,rad,lanes;
uniform vec3 ref;
out vec3 N,T,P;
out vec2 stitch;
flat out float lane;
`;
const yarnVS=`
void main(){
  float i=float(gl_InstanceID),u=st.x;
  vec4 p=path(u,i);
  vec3 d=path(min(1.,u+.00024),i).xyz-path(max(0.,u-.00024),i).xyz;
  T=normalize(d+vec3(1e-9));
  vec3 A=normalize(cross(T,ref));
  vec3 B=cross(T,A);
  N=A*cos(TAU*st.y)+B*sin(TAU*st.y);
  P=p.xyz+rad*p.w*N;
  stitch=vec2(u,st.y);
  lane=i;
  gl_Position=project(P);
}`;
const yarnFS=roomGL+`
uniform int item;
uniform float k;
uniform vec4 lease;
in vec3 N,T,P;
in vec2 stitch;
flat in float lane;
uniform vec3 col;
uniform float bias;
void main(){
  vec3 v=normalize(eye-P),n=normalize(N),t=normalize(T);
  if(dot(n,v)<0.)n=-n;
  vec3 l=normalize(vec3(-.69+.14*sin(wall*.71),.93,.38+.085*sin(wall*.57))),f=normalize(vec3(.76,.36,-.58));
  float id=hash(vec2(lane,.97));
  float turn=stitch.y+stitch.x*3.2+id;
  float fibre=cos(TAU*turn*13.)*(1.-sm(.12,.53,fwidth(turn)*13.));
  float cord=sin(TAU*turn*3.)*(1.-sm(.12,.53,fwidth(turn)*3.));
  float grit=hash(gl_FragCoord.xy)-.5;
  vec3 side=normalize(cross(t,n));
  n=normalize(n+side*(fibre*.143+cord*.084+grit*.17));
  vec3 H=normalize(v+l);
  float hi=exp(-34.*pow(abs(dot(H,t)),2.))*pow(sat(dot(n,H)),4.);
  float rim=exp(-19.*pow(abs(dot(normalize(v+f),t)),2.))*sat(dot(n,f));
  vec3 c=col*(.34+.54*sat(dot(l,n))+.236*sat(dot(n,f))+.179*sat(dot(v,n)));
  c+=vec3(1.,.91,.7)*(.32*hi+.29*rim);
  c+=vec3(.038,.051,.052)*(1.-sat(dot(n,v)));
  c*=.896+.171*id+.075*grit+.052*fibre+.052*cord;
  if(item!=8)c*=bias*(.57+.43*sm(-3.1,-1.27,P.z))*(.67+.33*sm(3.16,1.31,P.z));
  float fade=sm(2.39,3.94,abs(P.z));
  if(item==8||item==4)fade=0.;
  if(item==0){
    // Silk wound tightly on the beam, with light falling from upper left.
    float bottom=sm(.22,-.24,P.y);
    float shaft=sm(.48,.324,length(P.yz));
    c*=1.-shaft*(.277*bottom+.18*sm(1.09,1.32,abs(P.x)));
    c+=vec3(.104,.086,.046)*sm(.044,.0,abs(length(P.yz)-.351))*sm(.113,.274,P.y);
  }else if(item==1){
    c*=1.-.48*sm(.193,.021,abs(P.z));
  }else if(item==2){
    c*=1.-.50*sm(.178,.064,abs(P.z+.182))*sm(.27,.038,abs(P.y-.138));
    c*=1.-.50*sm(.021,.167,-P.y);
  }else if(item==3){
    c*=1.-.47*sm(.232,.112,abs(abs(P.z)-.544))*sm(.013,-.131,P.y);
    c*=1.-.27*sm(.31,.0,abs(P.z))*sm(.14,-.094,P.y);
  }else if(item==4){
    float z=(mod(lane,2.)*2.-1.)*.269;
    c*=1.-.42*sm(.086,.008,abs(P.z-z));
    c*=1.-.22*sm(.016,-.192,P.y);
  }else if(item==5){
    float g=abs(fract(P.x/.11+13.)-.5)*.112;
    c*=1.-.514*sm(.063,.007,g)*sm(.014,-.026,P.y);
    c*=1.-.15*sm(.023,.044,abs(fract((P.z-.42)/.062+.5)-.5)*.062);
  }else if(item==6){
    float d=abs(fract((P.z-.42)/.062+.5)-.5)*.062;
    c*=1.-.31*sm(.044,.013,d)*sm(.41-.062*k,.443-.062*k,P.z)*sm(.446,.42,P.z);
  }
  if(item==8){
    c*=bias;
    c*=mix(vec3(1.),vec3(1.24,.997,.688),sm(.904,.917,stitch.x));
    c*=1.-.43*sm(.201,.027,abs(P.z+5.11));
    c*=1.-.14*sm(.122,.016,abs(P.z+5.41));
    float rearContact=sm(.183,.132,length(P.yz-vec2(0.,-4.43)))*sm(-.03,.318,lease.x-P.x);
    float frontContact=sm(.183,.132,length(P.yz-vec2(0.,-3.35)))*sm(-.03,.318,lease.y+P.x);
    c*=1.-.474*(rearContact+frontContact);
    c*=1.-.276*sm(.097,.016,abs(P.z-1.721));
    c*=1.-.19*sm(-.09,-.345,P.y);
    c*=1.-.13*sm(-5.37,-8.2,P.z)*sm(.26,.437,1.-abs(dot(t,vec3(0.,0.,1.))));
    float traveler=sm(.7,.906,1.-abs(P.z+5.11));
    c+=vec3(.176,.105,.043)*traveler*sm(.411,.042,abs(P.x-(k-.495)*4.12));
  }
  c=shoulder(c);
  if(fade>.001)c=mix(c,emptyRoom(vec2(gl_FragCoord.x/res.x,1.-gl_FragCoord.y/res.y)),fade);
  C=vec4(c,.5+(focus(P)-.5)*1.58);
}`;
function beam(m){
 m.rod([-1.586,0,0],[1.586,0,0],.308,chestnut,0,56)
  .rod([-1.95,0,0],[1.95,0,0],.157,ebony,0,36);
 for(let sign of [-1,1]){
   for(let [x,w,d,c,mat] of [[1.338,.043,.328,red,0],[1.371,.039,.329,brass,1],[1.396,.137,.372,ebony,0],[1.536,.063,.28,ash,0],[1.784,.029,.22,brass,1],[1.812,.067,.192,ebony,0],[1.892,.037,.148,brass,1]]){
     m.rod([x*sign,0,0],[(x+w)*sign,0,0],d,c,mat,36)
   }
   for(let i=0;i<10;i++){
     const a=i*TAU/10;
     m.ell([1.53*sign,.326*cos(a),.326*sin(a)],[.014,.019,.019],brass,1,10)
   }
 }
 m.rod([1.941,0,0],[2.04,0,0],.163,brass,1,48);
 m.ring([1.51,0,0],[1,0,0],.372,.009,brass,1);
 m.box([1.942,-.125,0],[1.942,.496,0],.081,.137,chestnut);
 m.rod([1.922,.442,0],[2.263,.442,0],.052,ash);
 m.rod([2.079,.442,0],[2.226,.442,0],.063,red)
}
function pedestal(m){
 for(let sign of [-1,1]){
   const x=1.69*sign;
   m.box([x,-6.,0],[x,.17,0],.182,.371,chestnut)
    .box([x,.158,-.22],[x,.158,.22],.225,.108,ebony)
    .box([x,-.23,0],[x,-.28,0],.21,.381,brass,1)
    .box([x,-.293,0],[x,-.361,0],.20,.396,ebony)
    .box([x,-.656,-10.48],[x,-.656,.42],.149,.226,chestnut)
    .rod([x-.094,-.656,0],[x+.094,-.656,0],.078,brass,1)
 }
 m.box([-1.68,-1.018,0],[1.68,-1.018,0],.23,.19,ebony);
 m.box([-1.68,-.981,.118],[1.68,-.981,.118],.021,.015,brass,1)
}
function reed(m){
 for(let a of [-1,1]){
   m.box([-1.69,a*.598,0],[1.69,a*.598,0],.154,.15,chestnut)
    .box([-1.71,a*.637,.077],[1.71,a*.637,.077],.013,.01,brass,1)
    .box([a*1.613,-.665,0],[a*1.613,.667,0],.145,.163,ebony);
   for(let b of [-1,1]){
     m.rod([1.612*a,b*.593,.063],[1.612*a,b*.593,.093],.041,brass,1,15);
     for(let i=0;i<5;i++){
       const x=(1.343+.037*i)*a;
       m.rod([x-.016,.598*b,0],[x+.016,.598*b,0],.083,i%2?red:rope,4,12,.34)
     }
   }
 }
 for(let i=0;i<27;i++){
   const x=(i-13)*.11;
   m.rod([x,-.545,0],[x,.545,0],[.0125,.053],i%3?ash:0xd2a462,0,12,.318);
   for(let b of [-1,1])m.rod([x,b*.498,0],[x,b*.527,0],[.021,.061],red,0,8,.37)
 }
}
function bar(m){
 m.rod([-2.,0,0],[2.,0,0],.157,chestnut,0,52);
 for(let a of [-1,1]){
  m.rod([1.478*a,0,0],[1.55*a,0,0],.17,brass,1)
   .rod([1.55*a,0,0],[1.68*a,0,0],.18,ebony)
   .rod([1.68*a,0,0],[1.712*a,0,0],.173,brass,1)
   .box([1.851*a,0,.34],[1.851*a,0,-2.1],.205,.132,ebony)
 }
}
function pick(m){
 m.rod([-1.866,0,0],[1.385,0,0],.133,ash,0,68)
  .rod([1.385,0,0],[1.831,0,0],.133,ash,0,56,1,.072)
  .rod([-1.976,0,0],[-1.662,0,0],.151,ebony)
  .rod([-1.73,0,0],[-1.691,0,0],.153,brass,1)
  .rod([-1.625,0,0],[-1.514,0,0],.137,red)
  .ring([-1.578,0,0],[1,0,0],.139,.005,brass,1)
  .ell([-1.986,0,0],[.041,.15,.15],ebony)
}
function lath(m){
 m.box([-1.516,0,0],[1.516,0,0],.144,.119,ash)
  .box([-1.508,.036,.061],[1.508,.036,.061],.013,.009,ebony);
 for(let a of [-1,1]){
   const x=a*1.481;
   m.rod([x-.07,0,0],[x+.07,0,0],.086,ebony,0,16,.4)
    .rod([x-.029,0,0],[x+.029,0,0],.089,brass,1,16,.4)
    .rod([x,.022,0],[x,4.,0],.023,rope,4,12);
 }
}
function boat(m){
 for(let a of [-1,1]){
   m.surface(24,12,(u,v)=>{
     const t=TAU*v,q=pow0(sin(u*PI));
     return [u-.5,.026*cos(t)+.035*(1-q),a*(.076*q+.011*sin(t))]
   },chestnut,0,[1,.42]);
   m.ell([a*.414,.022,0],[.08,.023,.034],ash,0,16);
   m.ring([a*.406,.041,0],[0,1,0],.028,.0035,brass,1,12)
 }
 m.rod([-.358,0,0],[.358,0,0],.022,brass,1);
 m.rod([-.277,0,0],[.277,0,0],.054,rope,4,24);
 for(let i=0;i<12;i++)m.ring([-.252+.0458*i,0,0],[1,0,0],.047,.012,silk,4,12)
}
function pow0(x){return Math.pow(max(.0001,x),.65)}
const heddle=`
vec4 path(float u,float i){
 float x=(i-12.5)*.11;
 float side=mod(i,2.)*2.-1.;
 float z=side*.269;
 float y=k*side+s;
 if(u<.15 || u>.85){
   // Lash around the top bar and back to the eye.
   float d=mod(u+.15,1.)/.30;
   float a=TAU*d;
   float b=cos(a),h=sin(a);
   y+=.947-.093*sign(b)*pow(abs(b),.586);
   z+=.078*sign(h)*pow(abs(h),.586);
   x+=.026*(d-.5);
 }else if(u<.4||u>.6){
   float dir=u<.4?1.:-1.;
   float v=(min(u,1.-u)-.15)*4.;
   x+=dir*mix(.013,.0395,v);
   y+=mix(.854,.032,v);
   z+=.003*sin(v*7.42+i);
 }else{
   float a=PI*(u-.4)*5.;
   x+=.0395*cos(a);
   y+=.032-.082*sin(a);
 }
 // Both tails descend either side of the warp. Bind underneath only
 // once the centre line has cleared the closing loop.
 float fastening=mix(1.,sm(.044,.065,abs(u-.5)),sm(.0,.016,s));
 return vec4(x,y,z,sm(.92,.32,s)*fastening);
}`;
const picks=`
vec4 path(float u,float i){
  float a=sat(k-i);
  float dir=mod(i,2.)*2.-1.;
  float d=u*(.94*sm(.153,.695,a)+.06*sm(.90,1.,a));
  float x=(.5-min(.94,d)/.94)*2.75*dir;
  float y=cos(i*PI+PI*(x/.11+12.5))*.034;
  float z=.42-.062*i;
  float open=sm(.92,.702,a);
  float lifted=sm(.0,.036,d)*open;
  z-=.487*lifted;
  y*=1.-lifted;
  if(d>.94){
    float angle=(d-.94)/.06*PI;
    x-=dir*.034*sin(angle);
    y*=cos(angle);
    z-=.062*sm(.0,1.,angle/PI);
  }
  return vec4(x,y,z,sm(.153,.163,a));
}`;
const trailing=`
vec4 path(float u,float i){
  float row=min(5.,floor(k));
  float a=sat(k-row),d=mod(row,2.)*2.-1.;
  float amount=sm(.153,.695,a);
  float z=.42-.062*row;
  float closure=sm(.702,.92,a);
  float arc=sm(.9,1.,a);
  float startX=d*1.375*(1.-2.*amount)-d*.034*sin(arc*PI);
  float startZ=z-.487*sm(.0,.036,.94*amount)*(1.-closure)-.062*sm(.0,1.,arc);
  vec3 start=vec3(startX,cos(row*PI+PI*((startX+d*.034*sin(arc*PI))/.11+12.5))*.034*(1.-sm(.0,.036,.94*amount)*(1.-closure))*cos(arc*PI),startZ);
  vec3 end=vec3(s+.302876,.034586,z-.487-.062*sm(.758,1.,a));
  return vec4(mix(start,end,u)+sin(u*PI)*vec3(0,.038,.02),1.);
}`;

// Continuous loom. All stations use metres in the same enlarged teaching
// model. A lane keeps its identity from the back beam to the cloth beam.
const stopsAt={rear:-8.31,reed:-5.11,cross:-3.89,harness:-2.24,front:1.94};
const coilRange=[.351,.969];
const timing={thread:[.136,.928],tie:[.262,.968],pick:[.255,.607,.49,.956],heddle:[.251,.432,.465,.681,.71,.955],loom:[.207,.954]};
const beamSilk=`
vec4 path(float u,float i){
 float r=.315+.012*k;
 float a=TAU*u;
 return vec4((i-65.)*.01995,r*cos(a),r*sin(a),1.);
}`;
const through=`
uniform vec4 prep;
uniform vec4 lease;
uniform vec4 beat;
const float rear=-8.31, reed=-5.11, toe=1.94;
float bundle(float i){return i<4.?0.:i<8.?1.:i<11.?2.:i<15.?3.:i<18.?4.:i<22.?5.:6.;}
float baseOf(float i){return i<1.?0.:i<2.?4.:i<3.?8.:i<4.?11.:i<5.?15.:i<6.?18.:22.;}
float tie(float g){return sm(.0,.54,prep.z-.449*g/6.);}
float front(float i){
  // No replacement thread behind the reed. The twenty-six original tips
  // are resting just behind the slots, then move out into the foreground.
  float a=sm(.011,.302,prep.y-.68*i/25.);
  return mix(reed-.19,toe-.312,a)+.312*sm(0.,.237,tie(bundle(i)));
}
// Signed cross section in the YZ plane. A taut warp is a common
// tangent, a contact arc, another tangent. Include the thread radius
// and the conical pilot of each inserted rod in the contact distance.
float holdRadius(float advance,float f){
 float neck=.133*mix(.072,1.,sat((advance-.0117)/.4226));
 return (neck+f+.00023)*sm(-.067,-.008,advance);
}
float departure(float span,float h,float r){
 return (span*h+r*sqrt(max(.00001,span*span+h*h-r*r)))/(span*span-r*r);
}
float tangentOffset(float r,float slope){
 return r*slope*inversesqrt(1.+slope*slope);
}
float arcAt(float d,float r){return sqrt(max(.0,r*r-d*d));}
float crossHeight(float z,float i,float x,float axis){
 const float A=-4.43,B=-3.35,rest=-5.345;
 float f=.0146*(1.+.027*sin(i*7.3));
 float advA=lease.x-x,advB=lease.y+x;
 float r=holdRadius(advA,f),s=holdRadius(advB,f);
 float m0=departure(A-rest,.0,r);
 float a=A-tangentOffset(r,m0);
 if(z<a)return m0*(z-rest);
 float single=-departure(axis-A,-lease.z,r);
 float m1=-departure(B-A,.0,r+s);
 float m2=departure(axis-B,lease.z,s);
 float direct=z<A-tangentOffset(r,single)?arcAt(z-A,r):lease.z+single*(z-axis);
 // A rod still travelling towards this lane cannot deflect it. The
 // loose ends are separated just ahead of the pilot before engagement.
 if(advB<-.37||m2<m1)return direct;
 float h;
 if(z<A-tangentOffset(r,m1))h=arcAt(z-A,r);
 else if(z<B+tangentOffset(s,m1))h=m1*(z-A)+r*sqrt(1.+m1*m1);
 else if(z<B+tangentOffset(s,m2))h=-arcAt(z-B,s);
 else h=lease.z+m2*(z-axis);
 return mix(direct,h,sm(-.37,-.066,advB));
}
float spanZ(float t,float end){
 float line=mix(rear,end,t);
 if(prep.y<.994)return line;
 float z;
 // Reallocate longitudinal vertices around the two changing arcs.
 if(t<.300)z=mix(rear,-4.52,t/.300);
 else if(t<.381)z=mix(-4.52,-4.34,(t-.300)/.081);
 else if(t<.470)z=mix(-4.34,-3.44,(t-.381)/.089);
 else if(t<.552)z=mix(-3.44,-3.26,(t-.470)/.082);
 else z=mix(-3.26,end,(t-.552)/.448);
 return mix(line,z,sm(.994,1.,prep.y));
}

float height(float z,float i,float x,float group){
 float signY=mod(i,2.)*2.-1.;
 float axis=signY*.269-2.24;
 float eyelet=lease.z*signY;
 float y=0.;
 if(z<-5.225){
   float d=sat((z-rear)/(reed-rear));
   float strain=sin(PI*d);
   y-=.013*(1.-prep.x)*(1.-d);
   y-=strain*(.039-.024*prep.y);
   y+=.006*(1.-prep.x)*sin(z*5.+prep.x*27.+i*.201)*strain;
   y+=.005*sm(-5.41,-5.2,z)*sm(-4.9,-5.2,z)*(1.-prep.y)*sin(i*1.147);
   y=max(y,-.008-4.*(z+5.41)*(z+5.41));
 }
 if(z> -5.37 && z<axis){
   y=mix(y,signY*crossHeight(z,i,x,axis),sm(-5.37,-5.225,z));
 }else if(z>=axis){
   float row=beat.x;
   float turn=.42-.062*min(5.,floor(row));
   // The forward tie at the breast beam carries the tension until
   // there is a physical first pick. The next shed pivots at the fell.
   float stopAt=mix(1.94,turn+.062,sm(.781,1.016,row));
   float rise=sat((stopAt-z)/(stopAt-axis));
   y=eyelet*rise;
   y-=.125*(1.-sm(.13,.998,tie(group)))*sm(axis,.09,z)*sm(1.463,.212,z);
 }
 return y;
}
vec4 path(float u,float i){
 float g=bundle(i),lane=i-baseOf(g);
 float side=lane-((g==2.||g==4.)?1.:1.5);
 float first=(i-12.5)*.1002,slot=(i-12.5)*.11;
 float tt=tie(g),gather=sm(.0,.322,tt);
 float q=max(.0,u-.74)/.26;
 float pathEnd=front(i);
 float t=sat((u-.122)/.618);
 float z=spanZ(t,pathEnd),y=height(z,i,slot,g);
 float x=mix(first,slot,sm(rear,reed-.401,z));
 float knotX=(g-3.)*.417,contactX=knotX+side*.0261;
 x=mix(x,contactX,sm(.731,1.72,z)*gather);
 float r=1.+.027*sin(i*7.3);
 if(u<.122){
    float a=TAU*(u/.122-1.);
    float b=.33+.013*prep.x;
    z=rear+b*sin(a);y=-.343+b*cos(a);
 }else if(q>.0){
    // From here to the end of the knot the curve is still the same
    // unbroken strand. The leftmost end binds its neighbours into a hank.
    float a=sat(q/.512)*sm(.236,.701,tt);
    float wrap=a*TAU;
    float radius=.172+.011*sm(.21,.988,a);
    
    x+=.014*sm(.802,1.,a);
    y+=radius*cos(wrap)-.172;
    z+=radius*sin(wrap);
    float back=sat((q-.512)/.158)*sm(.697,.81,tt);
    z-=.252*back;
    y+=.024*back;
    if(lane<.5){
      float end=sat((q-.67)/.33)*sm(.806,1.,tt);
      float angle=TAU*(2.71*end+.372);
      float width=.077+.012*(1.-tt);
      float fade=sm(.0,.117,end);
      x=mix(x,knotX+width*cos(angle),fade);
      y=mix(y,width*.692*sin(angle),fade);
      z+=.123*end;
      r*=1.+.181*fade;
    }
    r*=1.-.449*sm(.887,1.,q);
 }
 return vec4(x,y,z,r);
}
`;
// Cap and guide are part of the frame; their joints remain visible from
// both sides as the camera passes from the crank to the front bar.
function supports(m){
 for(let d of [-1,1]){
  const x=1.69*d;
  for(let z of [-5.11,1.94]){
   m.box([x,-2.76,z],[x,z<0.?-.52:-.19,z],.16,.236,chestnut);
   m.box([x,-.849,z],[x,-.922,z],.19,.258,ebony);
   m.rod([x-.126,-.985,z],[x+.126,-.985,z],.062,brass,1)
  }
  m.box([x,-1.013,1.94],[x,-1.013,-8.31],.161,.192,chestnut);
  m.rod([x-.078,-.094,1.94],[x+.069,-.094,1.94],.087,ebony);
  for(let z of [-5.41,1.473]){
   m.rod([x,-.963,z],[x,-.118,z],.048,ash,0,22);
   m.rod([x,-.231,z],[x,-.171,z],.059,brass,1,20)
  }
 }
 for(let [zz,r,v] of [[-5.41,.073,-.096],[1.473,.055,-.07]]){
  m.rod([-1.771,v,zz],[1.771,v,zz],r,ash,0,28);
  for(let d of [-1,1]){
    m.rod([d*1.442,v,zz],[d*1.47,v,zz],r+.004,brass,1,22);
    m.rod([d*1.613,v,zz],[d*1.78,v,zz],r+.015,ebony,0,24)
  }
 }
}
function transform(cam,origin,flip=false){
 const rot=a=>flip?[-a[0],a[1],-a[2]]:a;
 return {...cam,eye:rot(minus(cam.eye,origin)),side:rot(cam.side),up:rot(cam.up),dir:rot(cam.dir)}
}
const backAxis=[0,-.343,stopsAt.rear];
function forward(cam){
 const c=transform(cam,[0,0,0],true);
 return {...c,eye:plus(c.eye,backAxis)}
}
function station(r,cam,light){
 const {eco}=r.s;
 function solid(key,make,base=[0,0,0],rotation=[0,0,0],shade=1,sz=[1,1,1]){
  const item=({stand:0,beam:0,reed:1,tiebar:2,lease:3,'heddle-bar':4})[key]??-1;
  model(r,'prep-'+key,make,{...cam,base,rotation,shade,sz,item,liftVeil:light.liftVeil},woodFS,'warp-wood')
 }
 function yarn(key,fn,count,n,rad,col=silk,k=0,s=0,ref=[1,0,0],bias=1,extra={}){
   const item=({beam:0,through:8,heddle:4,starter:5})[key]??-1;
   r.grid('thread-'+key,yarnCode+fn+yarnVS,yarnFS,{...cam,...light,k,s,rad,ref,col:hex(col),bias,item,lanes:count,lease:[-22,-22,0,0],...extra},eco?max(12,round(.75*n)):n,eco?7:10,count)
 }
 return {solid,yarn}
}


// Forward here is the direction in which the ends are drawn. The initial
// bearing is taken from the actual face of the rear beam, including parallax.
function rearLens(r,t){
 const {port,ar,detail,offset}=r.s,u=phase(0,.985,t);
 const v=plus(lerp3([-.4,1.3,3.7],[2.31,1.78,3.9],u),[offset[0]*.72,offset[1]*.64,0]);
 const d=max(3.43,4.808*(port?1:1.379)/ar)*(1.-detail*.427)*(1.-.11*(1-u));
 const target=[.245,.055,-.222],roll=-.119+.048*(1-u);
 const cam=camera(plus(target,scale(unit(v),d*1.54)),target,36,port?[.5,.413]:[.661,.492],roll);
 return {cam,target,roll,back,light:{room:'studio',tint:hex(0x35312a),liftVeil:0,drift:-.49-.16*u}}
}
const keyLenses=[
 // x y z, yaw, pitch, height, minimum width, roll, FOV
 [-.245,-.288,-8.088,-2.6069,.374,3.43,4.808,-.119,36],
 [ .041,.007,-4.803,-.43,.328,3.034,4.732,.044,36],
 [ .077,-.165,1.477,.807,.979,2.781,4.318,-.058,36],
 [ .033,-.015,-3.86,.722,.376,2.887,4.044,.027,36],
 [ .014,.379,-2.187,-.521,.347,2.791,3.765,-.066,36],
 [ .04,0,.132,-.2397,1.106,3.49,4.958,.211,36]
];
const flights=[
 [[.126,-.572,.064,-7.631,-2.127,.679,3.48,4.839,-.143,39],
  [.265,-.78,.009,-5.768,-1.43,.452,2.392,3.972,-.067,41.5],
  [.389,-.925,.003,-5.063,-.926,.131,1.342,2.32,.029,46],
  [.517,-.397,.0,-5.053,-.224,.173,1.593,2.68,.089,43],
  [.689,.621,.0,-4.849,.368,.39,2.547,3.893,.063,38.8],
  [.793,.281,.0,-4.552,.339,.582,2.678,4.027,.027,37]],
 [[.137,.438,.012,-4.395,-.337,.472,2.946,4.181,.138,38],
  [.293,.019,.019,-1.43,-.091,.342,2.043,3.541,.086,44],
  [.418,-.571,-.038,1.,.31,.633,1.916,3.227,-.134,39],
  [.587,-.672,-.168,1.791,.441,.809,1.684,2.615,-.202,38],
  [.78,.686,-.175,1.77,.677,1.047,2.119,2.935,-.13,37]],
 [[.135,.476,.067,.93,.66,.676,2.37,3.786,-.106,38],
  [.289,.192,.048,-1.928,-.312,.325,1.69,3.472,-.193,51],
  [.468,-.175,.036,-3.737,-.41,.338,2.03,3.79,-.033,42],
  [.713,.146,.061,-3.84,.533,.751,2.667,3.817,.102,37]],
 [[.14,.503,.122,-3.61,.797,.175,2.399,3.619,.066,41],
  [.321,.436,.26,-2.246,.489,.167,1.961,2.937,.014,44],
  [.517,-.318,.197,-2.24,-.281,.027,1.487,2.423,-.079,41],
  [.775,-.246,.194,-2.129,-.796,.201,2.352,3.688,-.069,37]],
 [[.142,-.145,.116,-1.676,-.35,.182,2.387,3.542,.034,41],
  [.279,.034,.0,-.421,.163,.161,1.606,2.869,.141,45],
  [.47,.252,.0,.228,.714,.487,2.476,3.612,.102,41],
  [.731,.059,.0,.251,.171,.841,2.952,4.122,.088,39]]
];
function along(r,j,t){
 const {port,ar,detail,offset}=r.s,near=phase(.0,.302,t),far=phase(.857,1.,t);
 const o=sin(PI*t),sweep=o*o;
 const angle=shots[4].travel([[0,...keyLenses[j-1]],...flights[j-1],[1,...keyLenses[j]]],t);
 let [x,y,z,yaw,pitch,h,width,roll,fov]=angle;
 yaw+=offset[0]*.327;
 pitch=clamp(pitch+offset[1]*.271,-1.4,1.411);
 const v=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)];
 const d=max(h,width*(port?1:1.379)/ar)*(1.-.427*detail)*.5/Math.tan(fov*PI/360);
 const target=[x,y,z];
 const centre=port?[.5,.413+.069*sweep]:[.661-.152*phase(.008,.273,t)*(1.-phase(.483,.739,t)),.492];
 const rgb=[0x35312a,0x123639,0x47271f,0x153545,0x26372d,0x1a2f38].map(hex);
 const edges=[-.65,-.28,.33,.22,-.15,-.67],u=phase(.0,.951,t);
 const light={room:'studio',tint:lerp3(rgb[j-1],rgb[j],u),liftVeil:phase(.01,.18,t)*phase(.644,.461,t),drift:mix(edges[j-1],edges[j],u)+.113*o};
 const cam=camera(plus(target,scale(v,d)),target,fov,centre,roll);
 if(j===1&&t<.174){
   const rear=forward(rearLens(r,1).cam);
   const a=phase(0,.174,t);
   const eye=lerp3(rear.eye,cam.eye,a),goal=lerp3(plus(rear.eye,scale(rear.dir,rear.fd)),target,a);
   // The first dolly must leave from the exact brass-boss camera.
   Object.assign(cam,camera(eye,goal,fov,centre,roll))
 }
 return {cam,target,light,roll,back}
}
function movement(j,t){
 const at=n=>j===n?t:j>n?1:0;
 const w=phase(...coilRange,at(0)),g=phase(...timing.thread,at(1)),h=phase(...timing.tie,at(2));
 const pickTime=at(3),liftTime=at(4),run=at(5);
 const [a,b,c,d]=timing.pick;
 const wait=7.7*(1-phase(0,a,pickTime));
 const first=wait+5.226*(1.-phase(a,b,pickTime)),second=wait+5.226*(1.-phase(c,d,pickTime));
 const [i0,i1,i2,i3,i4,i5]=timing.heddle;
 let lift=.321*(phase(i0,i1,liftTime)-2*phase(i2,i3,liftTime)+2*phase(i4,i5,liftTime));
 const k=6*phase(...timing.loom,run),p=min(5,floor(k)),a0=k-p,dir=p%2===0?1:-1;
 const open=phase(.01,.123,a0)*(1.-phase(.738,.896,a0));
 lift=mix(lift,.269*dir*open,phase(0,.203,run));
 const raise=2.882*(1.-phase(.013,.251,liftTime));
 return {w,g,h,first,second,lift,raise,k,p,a:a0,dir,open,run}
}
function dress(r,cam,light,j,t){
 const {w,g,h,first,second,lift,raise,k,p,a,dir,open,run}=movement(j,t);
 const {rear,reed:comb,cross,harness,front}=stopsAt;
 const backCam=transform(cam,backAxis,true);
 const rearKit=station(r,backCam,light);
 rearKit.solid('stand',pedestal);
 rearKit.solid('beam',beam,[0,0,0],[(2.2*w-1.5*g)*TAU,0,0]);
 finial(r,backCam,false);
 rearKit.yarn('beam',beamSilk,131,44,.0104,silk,w,0,[1,0,0],1.017);
 const {solid,yarn}=station(r,cam,light);
 solid('bench',supports);
 station(r,transform(cam,[0,0,comb]),light).solid('reed',reed);
 station(r,transform(cam,[0,-.172,front]),light).solid('tiebar',bar);
 yarn('through',through,26,630,.0146,silk,g,0,[1,0,0],1.08,
    {prep:[w,g,h,run],lease:[1.831-first,1.831-second,lift,raise],beat:[k,.117*dir*open,0,0]});
 if(j>=2){
   const rods=station(r,transform(cam,[0,0,cross]),light);
   rods.solid('lease',pick,[-first,0,-.54]);
   rods.solid('lease',pick,[second,0,.54],[0,PI,0])
 }
 if(j>=3){
   const tackle=station(r,transform(cam,[0,0,harness]),light);
   for(const n of [-1,1])tackle.solid('heddle-bar',lath,[0,.947+n*lift+raise,n*.269]);
   tackle.yarn('heddle',heddle,26,80,.0096,cord,lift,raise,[0,0,1],1.16)
 }
 if(j===5){
   yarn('starter',picks,6,314,.0175,silk,k,0,[0,0,1],1.16);
   const x=dir*mix(-1.87,1.87,phase(.076,.756,a))-(1.-phase(.01,.224,run))*3.51;
   const z=.42-.062*p-.487-.062*phase(.758,1.,a);
   solid('leader',boat,[x, .004,z],[0,0,0],1,[.746,.746,.746]);
   if(run>.177)yarn('starter-tail',trailing,1,32,.0175*phase(.177,.227,run),silk,k,x,[0,1,0])
 }
}
function show(r,t,j){
 const frame=clamp(t);
 const base=j?along(r,j,frame):rearLens(r,frame);
 const stage=r.warpStage?.(base);
 const run=()=>dress(r,j?base.cam:forward(base.cam),base.light,j,frame);
 if(stage)stage.queue.push(run);
 else {r.flat('warp-bay',back,base.light);run()}
}
for(let j=0;j<6;j++){
 shots[9+j]={needs:['studio'],coilRange,timing,stopsAt,movement,through,
    blur:[8,7.5,8.7,7.4,6.9,7.4][j],paint(r,t){show(r,t,j)}}
}
})();

