// The roof is ruled by glistening threads from the ridge to the turned
// eaves. Nine of its strands begin at the original analytic ink coordinates.
const pavilionVS=`
uniform float take,shade,edgeY,flatPass;
uniform vec3 leadEnd,leadRoot;
${slackGL}
uniform int flight,first;
out vec3 P,N,S;
out vec4 cord;
out vec2 feedUv;
out float wet,stamp;
const float base=.036;
vec3 bezier(vec3 a,vec3 b,vec3 c,vec3 d,float u){
  float t=1.-u;return a*t*t*t+3.*u*t*(b*t+c*u)+u*u*u*d;
}
float profile(float q,int upper,int low){
  float t=abs(q),v=1.-t;
  float h=upper==0?.47:.41;
  return (upper==0?-.19:.28)+h*(low==0?v*v*v+1.62*t*v*v+.09*t*t*v+.515*t*t*t:.02*v*v*v+.06*t*v*v-.117*t*t*v+.515*t*t*t)+(low==0?.03:0.);
}
float longAxis(float q,int low){
  float t=abs(q),v=1.-t;
  return q*(low==0?.63*v*v+2.13*t*v+t*t:1.59*v*v+2.58*t*v+t*t);
}
vec3 eave(float u,int upper,int low,int s){
  float t=u*2.-1.;
  float w=upper==0?1.1:.67;
  float x=longAxis(t,low);
  float y=profile(t,upper,low);
  float a=abs(x);
  float span=(upper==0?.794:.549)+.116*a*a;
  if(low==0)span*=mix(upper==0?.161:.012,1.,pow(a,1.31));
  vec2 v=vec2(x*w,-span);
  float squish=(upper==0?.910:.665)/w;
  if(s==1)v=vec2(-v.y/squish,v.x*squish);
  if(s==2)v=-v;
  if(s==3)v=vec2(v.y/squish,-v.x*squish);
  return vec3(v.x,v.y,y+.83);
}
float pier(int j){return j==0?-.62:j==1?-.31:j==2?.31:.62;}
vec3 pageLine(int j,float u){
  if(j<4){
   int layer=j/2,lo=j%2;
   float t=u*2.-1.;
   float x=(layer==0?1.1:.67)*longAxis(t,lo);
   float cut=j==0?.087*pow(max(0.,1.-abs(x)/.379),2.):0.;
   return vec3(x,profile(t,layer,lo)-cut,.009);
  }
  if(j<8)return vec3(pier(j-4),mix(-.827,(j==4||j==7)?-.174:-.181,u),.01);
  return vec3(mix(-.85,.85,u),-.83,.008);
}
vec3 rise(int j,float u){
  vec3 a=pageLine(j,u);
  if(flight==1)return a+vec3(.0,.0,.025*sin(PI*u));
  vec3 b=j<4?eave(u,j/2,j%2,0):j==8?vec3(a.x,-.62,base):vec3(a.x,-.472,mix(base,.678,u));
  float begin=j<2?.065:j<4?.109:.125;
  float v=sm(begin,.353,take+.033*u);
  return mix(a,b,v)+vec3(.012*sin(u*PI),-.099*sin(PI*u),.109*sin(PI*u))*sin(PI*v);
}
vec3 sail(float s,int side,int level,float u){
  vec3 a=eave(u,level,1,side);
  vec3 b=eave(u,level,0,side);
  vec3 v=mix(a,b,s);
  v.z-=sin(PI*s)*(.028+.058*(1.-abs(u*2.-1.)));
  return v;
}
// Keep the bend by the guide fixed. The incoming end sweeps from
// the pavilion to the woven edge while the camera overtakes it.
float unwind(float x){return x<.75?.84*x:.63+(x-.75)*1.48;}
vec3 flying(float u){
  float x=1.-u;
  vec3 edge=leadRoot+packedCorner;
  vec3 corner=rise(0,1.);
  vec3 A=vec3(.337,-.935,.329),B=vec3(-.116,.107,.229);
  vec3 C=leadEnd+vec3(-.6,-1.07,-.213);
  float t=x*4.;
  vec3 a;
  if(t<1.)a=bezier(corner,corner+vec3(.47,-.374,.39),vec3(.532,-1.39,.139),A,t);
  else if(t<2.)a=bezier(A,vec3(.142,-.48,.519),vec3(-.371,-.744,.312),B,t-1.);
  else if(t<3.)a=bezier(B,vec3(.139,.958,.146),C+vec3(.144,-.459,0.),C,t-2.);
  else return looseCurve(unwind(x),edge-leadRoot,leadEnd-leadRoot,-1.,1.,1.)+leadRoot;
  vec3 b=leadRoot+looseCurve(unwind(x),edge-leadRoot,leadEnd-leadRoot,-1.,1.,1.);
  return mix(a,b,sm(.707,.884,take));
}
vec3 structure(float x,int i){
  if(i<9)return rise(i,x);
  if(i<265){int j=i-9;return sail(x,(j/32)%4,j/128,float(j%32)/31.);}
  if(i>=423&&i<519){
   int j=i-423;
   return sail((float(j%12)+.6)/12.,(j/12)%4,j/48,x);
  }
  if(i<281){
    int j=i-265;
    return eave(x,(j/8)%2,(j/4)%2,j%4);
  }
  if(i<285)return vec3(pier(i-281),.471,mix(base,.668,x));
  if(i<289){
    int j=i-285;
    return vec3((j%2==0?-1.:1.)*.296,(j<2?-1.:1.)*.267,mix(.948,1.231,x));
  }
  if(i<313){
    int j=i-289;
    int side=j%4,level=j/4;
    float span=level>3?.334:.665;
    float z=level==0?.044:level==1?.095:level==2?.573:level==3?.625:level==4?1.039:1.129;
    vec2 a=vec2((2.*x-1.)*span,span*(level>3?-.837:-.723));
    if(side==1)a=vec2(-a.y*1.366,.722*a.x);
    if(side==2)a=-a;
    if(side==3)a=vec2(a.y*1.366,-.722*a.x);
    return vec3(a,z);
  }
  if(i<353){
    int j=i-313;
    int side=j/10;
    vec2 a=vec2(0.,(float(j%10)/9.-.5)*.95);
    float z=.101+.475*x;
    if(side<2){a.x=(side==0?-.62:.62)+.002*sin(PI*x);}
    else {
     a.x=(side==2?-1.:1.)*(.305+float(j%10)*.035);
     a.y=-.476;z=.093+.138*x;
    }
    return vec3(a,z);
  }
  if(i<369){
   int j=i-353;
   float signX=j%2==0?-1.:1.,signY=(j/2)%2==0?-1.:1.;
   int level=j/4;
   float edge=level>2?.278:.489;
   float w=level>2?.312:.622;
   float z=level==0?.529:level==1?.548:level==2?.599:1.082;
   return vec3(signX*(w+.105*(1.-x)),signY*edge,z+.161*x*x);
  }
  if(i<385){
   int j=i-369;
   float x0=pier(j%4);float y0=j/4%2==0?-.471:.471;
   float z=j<8?.084:.568;
   return vec3(x0+.024*cos(x*TAU),y0+.024*sin(x*TAU),z);
  }
  if(i<401){
   int j=i-385;
   float a=TAU*float(j)/16.;
   float b=.007+.068*pow(abs(sin(PI*x)),1.65);
   return vec3(b*cos(a),b*sin(a),1.55+.179*x);
  }
  if(i<417){
   int j=i-401;
   float side=j%2==0?-1.:1.;
   float y=(x-.5)*.951;
   float z=.198+.033*float((j/2)%2);
   if(j<4)return vec3(side*.623,y,z);
   if(j<8)return vec3(side*(.305+.315*x),-.476,z);
   if(j<12)return vec3(side*.623,y,z+.307);
   if(j<14)return vec3(side*(.305+.315*x),-.476,.506);
   return vec3((x-.5)*1.245,.474,z+.307);
  }
  if(i<573){
    // A fretwork lattice, bound at every intersection on the two flanks.
    int j=i-519, row=(j/18)%3;
    float signX=j%2==0?-1.:1.;
    vec2 axis=vec2(-.475+(float((j/2)%9)+.5)*.95/9.,.277+.089*float(row));
    float q=x*4.;
    float y=(1.-abs(mod(q,2.)-1.))*.05278;
    float z=(q<1.?q:q<3.?2.-q:q-4.)*.0445;
    return vec3(signX*.623,axis+vec2((q<2.?1.:-1.)*y,z));
  }
  if(i<601){
    int j=i-573;
    float a=(float(j%7)/7.-.5)*.068;
    // Silk fringes caught beneath the turned corners, hanging by a knot.
    vec3 hook=eave(1.,0,1,j/7);
    return hook+vec3(a*sm(.31,1.,x)+.0071*sin(.82*wall+3.*take)*x,
      a*sin(x*PI)*.28,-.169*x+.007*abs(a)*x);
  }
  if(i<609){
    int j=i-601;
    vec3 hook=eave(1.,0,1,j/2);
    float drop=j%2==0?.018:.064;
    float r=j%2==0?.009:.016;
    return hook+vec3(r*sin(TAU*x),r*cos(TAU*x),-drop);
  }
  if(i<613){
    // The front and rear feet sit on a bound rectangular sill.
    int j=i-609;
    float a=j%2==0?-1.:1.;
    return j<2?vec3(mix(-.85,.85,x),a*.621,.036):vec3(a*.85,mix(-.62,.62,x),.036);
  }
  if(i<645){
    int j=i-613;
    float a=j%2==0?-1.:1.;
    float b=j/2%2==0?-1.:1.;
    int lane=j/4;
    float reach=(.088+.019*float(lane));
    float z=.529+.006*float(lane)+.177*x*x;
    return vec3(a*(.622+reach*x),b*(.47+.148*x),z);
  }
  return vec3(.0);
}
void main(){
  int i=gl_InstanceID+first;
  bool trail=i>=417&&i<423;
  float lane=float(i);
  float seed=hash(vec2(lane,.129));
  float start=i==0?.015:i==1?.065:i<4?.093:i<9?.12:i<265?.096+.059*seed:.135+.058*seed;
  float ready=i<9?sm(start,start+.128,take):sm(start,.266+.054*seed,take);
  if(trail)ready=sm(.308,.639,take);
  if(flight==1&&!trail&&i>3)ready=0.;
  if(ready<.00008){gl_Position=vec4(3.,3.,3.,1.);return;}
  float u=st.x*ready;
  if(i==0||i==2||trail)u=1.-u;
  vec3 p=trail?flying(u):structure(u,i);
  if(!trail&&i>=9){
    // Let each new run spring out of its traced source on the flat loom.
    vec3 source=vec3(p.x,p.z-.83,.009);
    if(i<265||i>=423&&i<519){
      int level=i<265?(i-9)/128:(i-423)/48;
      float w=level==0?1.1:.67;
      float ux=sat(.5+.5*p.x/w);
      source=pageLine(2*level,ux);
    }
    float pop=sm(start,.299+.017*seed,take);
    p=mix(source,p,pop);
  }
  vec3 stepX=trail?flying(u+.00038)-flying(u-.00038):structure(u+.00038,i)-structure(u-.00038,i);
  vec3 T=normalize(stepX+vec3(.0000001));
  vec3 V=normalize(cross(T,abs(T.z)>.946?vec3(1.,0.,0.):vec3(0.,0.,1.)));
  vec3 W=cross(T,V);
  float a=st.y*TAU;
  feedUv=vec2((.858-unwind(1.-u))*235.,1.-st.y);
  bool gold=(i==1||i==3||i==8||(i>=265&&i<281)||(i>=289&&i<313&&i%4>=2)||i>=353);
  if(trail||(i>=423&&i<519)||(i>=573&&i<601))gold=false;
  if(i>=519&&i<573&&i%9<6)gold=false;
  float level=sm(.104,.304,take);
  float r=i<4?.008:i<8?.019:i==8?.012:i<265?.0032:i<281?.006:i<289?.019:i<313?.012:i<353?.004:i<369?.006:i<385?.0045:i<401?.004:.006;
  if(i>=423)r=.0031;
  if(i>=519)r=.0025;
  if(i>=573)r=.0023;
  if(i>=601)r=.0063;
  if(i>=609)r=.011;
  if(i>=613)r=.006;
  if(i<9)r*=mix(.44,1.,level);
  float core=sm(.0,.079,st.x)*sm(1.,.88,st.x);
  if(trail){
    float twist=TAU*(float(i-417)*.1666667+u*8.-4.4*take);
    float cone=core*sm(.853,.743,take);
    if(i>417){
      p+=(W*sin(twist)+V*cos(twist))*(.004+.002*seed)*cone;
      r=.00135*cone;
    }else r=mix(.004,.0175,sm(.698,.843,take))+.0012*cone;
  }
  float limit=max(.001,dot(p-eye,dir))/(lens*res.y);
  float size=max(r,.704*limit)*sm(.0,.107,ready);
  if(trail&&i>417)size*=sm(.84,.761,take)*core;
  N=V*cos(a)+W*sin(a);
  if(trail){
    // Match the spindle feed exactly once the taut fibre leaves the sill.
    vec3 A=normalize(cross(vec3(0,0,1),T)),B=normalize(cross(T,A));
    N=B*cos(TAU*(feedUv.y-.5))+A*sin(TAU*(feedUv.y-.5));
    if(i==417)size=mix(size,max(.0175,.62*limit),sm(.712,.843,take));
  }
  P=p+size*N;
  S=T;stamp=flatPass;
  wet=ready;
  if(flatPass>.5){
    P.xy+=P.z*vec2(.306,.291);
    P.z=.001;
  }
  cord=vec4(seed,st.x,gold?1.:0.,trail?1.:0.);
  gl_Position=project(P);
}
`;
const pavilionFS=strandColour+`
uniform float take,edgeY;
in vec3 P,N,S;
in vec4 cord;
in vec2 feedUv;
in float wet,stamp;
void main(){
 if(stamp>.5){
   if(P.y>edgeY)discard;
   C=vec4(.149,.059,.019,.109*wet*sm(.096,.337,take)*sm(.75,.62,take));return;
 }
 vec3 n=normalize(N),t=normalize(S),v=normalize(eye-P);
 vec3 l=normalize(vec3(-.47,-.312,.812));
 float fres=1.-abs(dot(v,n));
 float glint=pow(sat(dot(n,normalize(v+l))),19.);
 float silk=pow(max(.0,1.-abs(dot(t,normalize(v+l)))),5.);
 float lambert=.56+.44*dot(l,n);
 float channel=cord.y*19.-take*5.15+cord.x*3.;
 float thread=cos(TAU*channel+dot(n,l)*5.)*(1.-sm(.1,.61,fwidth(channel)));
 vec3 red=mix(vec3(.381,.034,.015),vec3(.813,.135,.044),cord.x);
 vec3 brass=mix(vec3(.545,.258,.065),vec3(.962,.764,.387),cord.x);
 vec3 c=mix(red,brass,cord.z);
 c*=.45+.62*lambert+.12*silk+.074*thread;
 c+=vec3(1.,.719,.339)*(.319*glint+.081*silk+.071*fres);
 c+=vec3(.357,.11,.026)*cord.w*sat(.29+.51*lambert);
 float front=sm(.07,.0,1.-cord.y)*sm(1.,.72,wet);
 // A brief pearly glancing reflection crosses the roof as it rises.
 float silkRay=exp(-48.*pow(abs(P.x+P.z*.34+2.74-8.75*take),2.));
 c+=vec3(1.,.741,.388)*(glint*.51+.136*silk+.112)*silkRay;
 float bead=exp(-422.*pow(abs(1.-cord.y-(take-.633)*4.1),2.));
 c+=vec3(.98,.472,.139)*(front*.72+cord.w*.33*bead);
 if(cord.w>.5)c=mix(c,dyedCord(n,t,v,feedUv,1.),sm(.707,.878,take));
 C=vec4(c,focus(P));
}
`;
function silkPavilion(r,opts){
 const coarse=r.s.eco, through=opts.take>.756;
 // A curved eave needs more longitudinal samples than a column or a knot.
 const strip=(first,n,nx,ny,flatPass=0)=>r.grid('pavilion',pavilionVS,pavilionFS,{...opts,flatPass,first},nx,ny,n,!!flatPass);
 if(!through){
    if(!coarse)strip(0,645,16,3,1);
    strip(0,9,coarse?40:64,8);
    strip(9,256,coarse?6:12,5);
    strip(265,16,coarse?32:52,6);
    strip(281,136,coarse?8:16,8);
    strip(423,96,coarse?24:48,5);
    strip(519,126,coarse?8:16,5);
 }
 if(opts.take>.307)strip(417,opts.take>.844?1:6,coarse?128:224,opts.take>.805?16:9);
}
