// A small reeling stand. Derive the take-up tangent from the current polygon,
// so that the silk touches a spindle throughout the rotation and on reverse.
(()=>{
const axle=[.05,1.97,-.83], bowl=[-.452,.0,1.188], radius=1.164;
const walnut=0x975024, sap=0xba7335, dark=0x56291a, gold=0xd8a44a, rim=0xc2a269, porcelain=0x6d9b86;
const cocoons=[[-.45,-.21,.32],[.35,-.49,-.9],[-.72,.23,-1.42],[.63,.09,1.96],[-.08,.52,.81],[.18,.07,-.35],[-.31,-.72,.73]];
const origins=cocoons.map(([x,z,a])=>[bowl[0]+x,.847,bowl[2]+z]);
// The guide and the seven ceramic contact arcs are built in local coordinates.
// The bisector points into the loaded side of the bore. Its second axis follows
// the half-circle that faces the viewer as the camera travels through.
const feedStart=[.019,1.503,1.353],guideNormal=unit([.34,1,-.32]);
const nominal=[0,.70,-Math.sqrt(.51)],upright=[0,Math.sqrt(.51),.70];
const inward=unit(minus(nominal,scale(guideNormal,dot(nominal,guideNormal))));
const across=cross(inward,guideNormal),standOff=.00294;
const slope=dot(nominal,inward)/dot(nominal,guideNormal);
const groove=.0645-Math.hypot(.0118,.016992*slope)-standOff*Math.hypot(1,slope);
const guide=minus(feedStart,scale(inward,groove));
const paths=[4,2,0,6,5,1,3],lanes=[0,5,2,4,1,3,6];
const seats=[-.578,-.402,-.204,-.027,.147,.331,.584];
const shoulderEnd=.314;
function pack(i){
 const phi=1.49+lanes[i]*TAU/6;
 return scale(plus([cos(phi),0,0],scale(upright,sin(phi))),i===6?0:.00612)
}
function ceramic(a){
 const x=.0118*sin(a),y=.016992*cos(a),h=standOff/Math.hypot(x,y);
 return [.016992*sin(a)+x*h,.0645-.0118*cos(a)-y*h,x/y]
}
function turnAt(i,exit,angle){
 const p=exit?plus(feedStart,plus(scale(nominal,(.02+shoulderEnd)*.5),pack(i))):plus(origins[i],[0,-.003,0]);
 const v=minus(p,guide);
 const e=plus(scale(inward,cos(angle)),scale(across,sin(angle)));
 const t=plus(scale(across,cos(angle)),scale(inward,-sin(angle)));
 // Solve dR/dh = (R_end - R_contact) / (h_end - h_contact) on the
 // parallel curve offset from the glazed ellipse by a filament's radius.
 let lo=-1.566,hi=1.566;
 const h0=dot(v,guideNormal),r0=dot(v,e);
 for(let j=0;j<36;j++){
   const mid=(lo+hi)*.5,[h,r,g]=ceramic(mid);
   if(g<(r0-r)/(h0-h))lo=mid;else hi=mid
 }
 const a=.5*(lo+hi),[h,r]=ceramic(a);
 return [a,h,angle,dot(v,t)/(h0-h)/r]
}
// Preserve the fan order as the wet filaments approach the working side.
// Spread each path around its seat so that the integrated lateral slope
// over the contact arc agrees with the tangent at each end. This prevents
// the outer strands from first curling one way and then doubling back.
const bearings=origins.map((_,i)=>{
 const azimuth=seats[paths.indexOf(i)];
 let arc=0,e,f;
 for(let j=0;j<=18;j++){
   e=turnAt(i,false,azimuth-.5*arc);
   f=turnAt(i,true,azimuth+.5*arc);
   arc=mix(arc,(f[1]-e[1])*.5*(e[3]+f[3]),.45)
 }
 return [e,f]
});

function frame(q){
  for(let s of [-1,1]){
    const x=.05+s*1.092;
    q.box([x,.083,-1.981],[x,.083,.526],.211,.158,walnut)
     .box([x,.13,-.83],[x,2.153,-.83],.167,.195,walnut);
    for(let z of [-1.755,.18]){
      q.box([x,.133,z],[x,.883,-.83],.134,.127,sap)
       .rod([x-.101,.2,z],[x+.101,.2,z],.042,gold,1)
       .box([x,.021,z-.18],[x,.021,z+.18],.252,.045,dark)
    }
    for(let y of [1.69,1.76,2.107])q.box([x,y-.019,-.83],[x,y+.019,-.83],.177,.203,y>1.7?gold:dark,1);
    q.rod([x-s*.127,1.97,-.83],[x+s*.129,1.97,-.83],.148,dark)
     .rod([x+s*.133,1.97,-.83],[x+s*.175,1.97,-.83],.125,gold,1);
  }
  for(let z of [-1.67,-.119])q.box([-1.08,.113,z],[1.248,.113,z],.149,.165,dark);
  // Celadon basin, turned foot ring and double glaze line
  q.vase(bowl,[[.04,.024],[.747,.024],[.76,.037],[.76,.085],[.877,.122],[.981,.175],[1.088,.274],[1.151,.397],[1.192,.523],[1.221,.72],[1.238,.762],[1.227,.791],[1.195,.801],[1.167,.787],[1.14,.666],[1.12,.505],[1.019,.31],[.802,.23],[.003,.21]],porcelain,2,112);
  for(let [h,rad,th,col] of [[.764,1.234,.013,gold],[.712,1.22,.016,0x183e39],[.669,1.218,.008,gold],[.092,.777,.013,0x462c1e]]){
    q.ring(plus(bowl,[0,h,0]),[0,1,0],rad,th,col,col===gold?1:2,104)
  }
  // The water is a separate surface, just below the rolled lip.
  q.rod(plus(bowl,[0,.654,0]),plus(bowl,[0,.691,0]),1.154,0x456863,5,100);
  cocoons.forEach(([x,z,a],i)=>{
    let p=origins[i].slice();p[1]=.724;
    // Slight waist at the centre, fuller shoulder towards one end.
    // The longitudinal seam of the repeating height field is underwater.
    q.surface(72,54,(u,v)=>{
      const b=(v-.5)*PI*.99998,t=sin(b),th=(u-.5)*TAU;
      const m=.867+.133*sin(i*2.1+.46);
      let r=cos(b)*(1.+.031*m*sin(3.07*t)+.045*(1.-cos(t*7.5))-.05*t*t);
      r*=1.+.009*sin(th*6.+t*4.)+.006*sin(11.*th-t*7.);
      const X=(.198+.012*cos(i*4.521))*t,Y=.126*r*cos(th),Z=.12*r*sin(th);
      return [p[0]+X*cos(a)+Z*sin(a),p[1]+Y,p[2]+Z*cos(a)-X*sin(a)]
    },0xf8e7bb,4);

  });
  // The travelling camera can see the back, rim and inside lip at once.
  // Make the eyelet an open porcelain bearing with a pair of curved retainers.
  const joint=[.991,1.505,.243],foot=[.982,.16,.247];
  const radial=unit([.658,-.210,-.753]);
  const socket=plus(guide,scale(radial,.198));
  q.rod(foot,joint,.049,gold,1).rod([.982,.127,.247],[.982,.333,.247],.081,dark)
    .rod([.991,1.404,.243],[.991,1.601,.243],.073,sap)
    .rod(joint,socket,.017,0xbb8440,7,32);
  const ringN=guideNormal,X=unit(cross(ringN,[0,0,1])),Z=cross(X,ringN);
  const axis=(a)=>plus(scale(X,cos(a)),scale(Z,sin(a)));
  function torus(R,r,y,c,tag,depth=1,segments=26){
    const O=plus(guide,scale(ringN,y));
    q.surface(168,segments,(u,v)=>{
      const n=axis(TAU*u),b=v*TAU;
      const p=plus(plus(O,scale(n,R+r*cos(b))),scale(ringN,depth*r*sin(b)));
      return [...p,...unit(plus(scale(n,cos(b)),scale(ringN,sin(b)/depth)))];
    },c,tag);
  }
  torus(.083,.0152,0,0xb17a37,7,1.035,36);
  torus(.0645,.0118,0,0xd9e3c9,8,1.44,40);
  for(const sign of [1,-1]){
    torus(.075,.00285,.0117*sign,0xe8b359,7);
    torus(.0911,.00155,.0131*sign,0xf7cb7c,7);
    torus(.0691,.00105,.01535*sign,0x509286,8,1,12);
    const a=-.863+sign*.443, end=plus(guide,scale(axis(a),.095));
    const elbow=plus(guide,scale(axis(-.862+sign*.102),.127));
    q.rope(t=>lerp3(lerp3(socket,elbow,t),lerp3(elbow,end,t),t),
           t=>.0094+.0036*(1.-t),0xac773c,7,36,16,ringN);
    q.rod(plus(end,scale(ringN,-.013)),plus(end,scale(ringN,.013)),.0105,0x754123,7,28);
    for(const s of [-1,1])q.ell(plus(end,scale(ringN,s*.0125)),[.0081,.005,.0081],0xf3bc6b,7,24);
  }
  const socketDir=unit(minus(joint,socket)),sleeve=x=>plus(socket,scale(socketDir,x));
  q.rod(sleeve(-.019),sleeve(.094),.0235,0x803225,0,32);
  for(let i of [-.018,-.009,.002,.073,.085,.093])q.ring(sleeve(i),socketDir,.023,.0037,0xefba63,7,42);
  // Base tenon projecting from the right foot
  q.box([.927,.143,.236],[1.17,.143,.236],.084,.151,walnut);
}
function wheel(q){
  // Radial reels with an open middle
  q.rod([-1.392,0,0],[1.421,0,0],.072,walnut);
  for(let s of [-1,1]){
    let x=.846*s;
    const at=(i,d=radius,dx=0)=>[x+dx,d*cos(i*PI*.25),d*sin(i*PI*.25)];
    for(let i=0;i<8;i++){
      q.box(at(i,.117),at(i),.075,.075,(i%2)?walnut:sap);
      q.rod(at(i,radius,-s*.073),at(i,radius,s*.071),.051,walnut);
      q.rod(at(i,radius,s*.07),at(i,radius,s*.095),.042,gold,1);
      q.rod(at(i,.997),at(i+1,.997),.019,dark,0,10);
      q.rod(at(i,.887,-.052),at(i,.887,.052),.019,gold,1,12);
    }
    q.rod([x-.133,0,0],[x+.133,0,0],.185,dark);
    q.rod([x+s*.111,0,0],[x+s*.144,0,0],.16,gold,1);
    q.ring([x+s*.144,0,0],[1,0,0],.139,.012,dark,0);
  }
  const rt=(i,x,d)=>[x,d*cos(i*PI*.25),d*sin(i*PI*.25)];
  for(let i=0;i<8;i++){
    q.rod(rt(i,-.86,radius),rt(i,.86,radius),.037,sap);
    for(let s of [-1,1])q.rod(rt(i,.763*s,radius),rt(i,.702*s,radius),.044,gold,1)
  }
  q.box([1.316,-.107,0],[1.316,.52,0],.113,.107,dark);
  q.rod([1.238,.45,0],[1.715,.45,0],.037,gold,1);
  q.rod([1.439,.45,0],[1.694,.45,0],.067,sap);
  q.ell([1.692,.45,0],[.044,.061,.061],walnut);
}
// Seven continuous curves, no head changing hands under the guide.
// s is material distance measured along the path after the eye. At a
// tangent change the newly engaged bar lies on the same line as the old.
// Use distance along the laid silk as the traverse clock. A mark already on
// a turning bar must stay on that bar when the next one picks up the feed.
const layGL=`
const float arcR=.06246;
const float stepA=PI*.25;
const float edge=.890887031;
const float unitStep=edge+arcR*stepA;
float deposited(float position){
  return .030+.048*sin(.753*position+1.144);
}
`;
const vecText=v=>'vec'+v.length+'('+v.map(x=>x.toFixed(9)).join(',')+')';
const entry=side=>bearings.map(turn=>vecText(turn[side])).join(',\n');
const seatGL=`
const vec4 first[7]=vec4[7](${entry(0)});
const vec4 last[7]=vec4[7](${entry(1)});
const vec3 contour=${vecText(inward)}, lateral=${vecText(across)}, axis=${vecText(guideNormal)};
const vec3 ringCentre=${vecText(guide)};
const float channel=${standOff.toFixed(7)};
float slotAngle(vec4 e,vec4 f,float u){
  return mix(e.z,f.z,sm(0.,1.,u))+u*(1.-u)*(f.y-e.y)*mix(e.w,-f.w,u);
}
`;
const reelSilk=layGL+seatGL+`
uniform vec3 guide;
uniform vec4 axlePath;
uniform float joined,advance;
const vec3 roots[7]=vec3[7](${origins.map(p=>vecText(plus(p,[0,-.003,0]))).join(',')});
const vec3 reference=${vecText(nominal)}, base=${vecText(feedStart)};
const float closure=${shoulderEnd.toFixed(7)};
const float silkR=.00280;
vec2 polar(float a){return vec2(cos(a),sin(a));}
vec3 loadedSide(float b,vec4 e,vec4 f,out vec3 tangent){
  float a=mix(e.x,f.x,b);
  vec2 dr=vec2(.0118*sin(a),.016992*cos(a));
  vec2 hr=vec2(.016992*sin(a),.0645-.0118*cos(a))+channel*normalize(dr)*vec2(1.,-1.);
  float h=f.y-e.y,u=clamp((hr.x-e.y)/h,0.,1.);
  float phi=slotAngle(e,f,u);
  float slope=(f.z-e.z)*6.*u*(1.-u)/h+(1.-2.*u)*mix(e.w,-f.w,u)-u*(1.-u)*(e.w+f.w);
  vec2 q=polar(phi);
  vec3 rad=contour*q.x+lateral*q.y;
  tangent=normalize(axis+rad*dr.x/dr.y+(lateral*q.x-contour*q.y)*hr.y*slope);
  return guide+axis*hr.x+rad*hr.y;
}
vec3 filament(float s,int i,out vec3 along,out float flow){
  float k=axlePath.x,a=axlePath.y,span=axlePath.z;
  vec3 d=vec3(0.,sin(a),-cos(a));
  vec3 high=vec3(0.,cos(a),sin(a));
  flow=s;
  if(s<.02){
    vec3 p=loadedSide(sat((s+.02)*25.),first[i],last[i],along);
    if(s>=-.02)return p;
    vec3 root=roots[i];
    float u=(1.+s)/.98;
    along=normalize(p-root);
    flow=-length(p-root)*(1.-u)-.02;
    float pulse=sin(13.8*u-2.84*advance+.41*float(i))+.25*sin(21.*u-3.1*advance);
    return mix(root,p,u)+vec3(0.,0.,(.0027+.00133*pulse)*sin(u*PI)*sin(u*PI));
  }
  const int sequence[7]=int[7](${lanes.join(',')});
  float phase0=1.49+float(sequence[i])*TAU/6.;
  float material=s-advance;
  float phi=phase0+sm(closure,.668,s)*(.895*sin(1.72*material+1.05)+.168*sin(3.7*material+.26));
  float radius=(i==6?0.:.00612)*(1.-.82*sm(2.86,3.45,s));
  vec2 offset=polar(phi)*radius;
  float w=s-span;
  vec3 p=base+d*s;
  if(w>=0.){
    float end=k-.5*stepA;
    float rest=w-arcR*max(0.,a-end);
    vec2 c=1.164*polar(k);
    float n=a-w/arcR;
    if(rest>0.){
      float jump=floor(rest/unitStep);
      float part=rest-jump*unitStep;
      float next=k-stepA*jump;
      n=next-.5*stepA-max(0.,part-edge)/arcR;
      c=1.164*mix(polar(next),polar(next-stepA),min(1.,part/edge));
    }
    high=vec3(0.,polar(n));
    d=vec3(0.,sin(n),-cos(n));
    p.yz=vec2(1.97,-.83)+c+arcR*high.yz;
    p-=high*.0180*sm(2.87,3.49,s);
  }
  // A small lateral traverse settles the new winding on the centre bank.
  p.x+=mix(deposited(advance-1.56)*s/1.56,deposited(advance-s),sm(.67,1.49,s))*sm(.12,.44,s);
  vec3 riding=p+vec3(offset.x,0.,0.)+high*offset.y;
  if(s<closure){
    // The ribbon leaving the ceramic groove gathers once, over a short
    // distance. Ease into the turning reference without a broken tangent.
    vec3 leave=loadedSide(1.,first[i],last[i],along);
    vec3 thread=base+vec3(offset.x,0.,0.)+vec3(0.,-reference.z,reference.y)*offset.y;
    vec3 ctrl=thread+reference*(.02+closure)*.5;
    vec3 end=thread+reference*closure;
    float u=(s-.02)/(closure-.02);
    vec3 delta=riding-thread-reference*s;
    vec3 right=mix(ctrl,end,u),left=mix(leave,ctrl,u);
    float fade=sm(0.,1.,u);
    along=normalize((right-left)*2./(closure-.02)+(d-reference)*fade+delta*6.*u*(1.-u)/(closure-.02));
    return mix(left,right,u)+delta*fade;
  }
  along=d;
  return riding;
}
`;
const threadsVS=reelSilk+`
out float flow,laneID,weak;
out vec3 P,N,T;
void main(){
  int i=gl_InstanceID;
  // More samples at both sides of the throat and along the reel shoulders.
  float inlet=st.x*(32./7.);
  float s=st.x<.21875?-.02-.98*(1.-inlet)*(1.-inlet):
          st.x<.3125?mix(-.02,.02,(st.x-.21875)*(32./3.)):
          st.x<.375?.02+(st.x-.3125)*1.92:
          st.x<.50?.14+(st.x-.375)*9.952:1.384+(st.x-.5)*4.432;
  vec3 p=filament(s,i,T,flow);
  laneID=float(i);
  vec3 u=normalize(cross(T,vec3(1.,0.,0.)));
  N=u*cos(st.y*TAU)+cross(T,u)*sin(st.y*TAU);
  float z=dot(p-eye,dir);
  float thick=mix(silkR,max(silkR,.987*z/(lens*res.y)),sm(.023,.104,abs(s)));
  float r=mix(thick,.00148,sm(3.,3.47,s));
  weak=sm(.004,.012,r);
  P=p+N*r;
  gl_Position=project(P);
  // Extend only the innermost depth range. A macro lens can pass between
  // the wet filaments without cutting across their near silhouettes.
  float clip=clamp(fd*.18,.005,.08);
  gl_Position.z=max(gl_Position.z,.00064*(gl_Position.w/clip-1.));
  if(joined<.5)gl_Position=vec4(2.,2.,2.,1.);
}
`;
const threadsFS=`
const vec3 ringCentre=${vecText(guide)},wallAxis=${vecText(guideNormal)};
in float flow,laneID,weak;
in vec3 P,N,T;
uniform float advance;
void main(){
 vec3 v=normalize(eye-P),n=normalize(N),t=normalize(T);
 vec3 l=normalize(vec3(-.61,.717,.40));
 vec3 front=normalize(v-t*dot(t,v)+n*.0001);
 vec3 source=normalize(l-t*dot(t,l));
 vec3 spec=normalize(front+.82*source);
 float lambert=.5+.5*dot(n,source);
 float rim=pow(sat(1.-dot(n,front)),2.);
 // A shallow second twist catches the light on individual ridges.
 vec3 u=normalize(cross(t,vec3(1.,0.,0.))),w=cross(t,u);
 float line=atan(dot(n,u),dot(n,w));
 float material=flow-advance;
 float spin=.032*sin(3.6*material+.86*laneID)+material*.107;
 float angle=line+spin;
 float aaw=length(fwidth(vec2(cos(line),sin(line))));
 float fluting=sm(.139,.035,aaw);
 float hair=noise(vec2(49.*cos(angle)+19.*sin(angle),material*3.));
 float gloss=cos(52.*angle+.94*sin(15.*angle+.41*material))*.5+.5;
 float grain=cos(137.*angle+.76*sin(29.*angle))*.5+.5;
 float ridges=fluting*(hair-.5)+.24*(gloss-.5)*sm(.09,.019,aaw)
               +.29*(grain-.5)*sm(.036,.009,aaw);
 float satin=pow(sat(dot(n,spec)+.135*ridges),14.);
 float sheen=pow(1.-abs(dot(t,normalize(l+v))),8.);
 float detailed=sm(2.6,.19,fd);
 float gate=sm(.129,.002,abs(flow));
 float wave=fract(.648*material+.027*laneID+.34)-.5;
 float glint=exp(-pow(abs(wave)*9.,2.));
 float hue=.5+.5*sin(laneID*4.4+.2);
 vec3 warm=vec3(.686,.457,.236),cool=vec3(.39,.54,.489);
 vec3 c=mix(mix(warm,cool,.13+.41*hue),vec3(.997,.857,.621),lambert);
 c*=.97-.20*gate;
 c+=vec3(1.,.962,.86)*(.279*satin+.184*rim+.152*sheen)*detailed;
 c+=.243*ridges*(.98+.36*rim);
 c+=vec3(.168,.208,.192)*glint*(.90+.60*satin+ridges);
 float bounce=pow(sat(-dot(n,source)),2.);
 c+=vec3(.067,.137,.153)*gate*(.51+bounce);
 c+=vec3(.108,.072,.018)*sm(.014,.0,abs(flow+.019));
 c=mix(c,vec3(.939,.856,.663)+glint*vec3(.124,.161,.138),weak*.84);
 vec3 q=P-ringCentre;
 vec3 radial=q-wallAxis*dot(q,wallAxis);
 float seated=sm(.049,.022,abs(flow));
 c*=1.-.271*seated*sm(.08,.92,dot(n,normalize(radial)));
 c-=.79*max(vec3(0.),c-.858);
 float f=focus(P)-.5;
 C=vec4(c,.5+f*mix(.987,.542,sm(.007,.168,fd)*sm(-.46,-.23,f)));
}
`;
// A few wet menisci, attached to the rising filaments. Drain them before
// the guide. Their motion is driven by the reel, including reverse playback.
const dewVS=reelSilk+`
out vec3 N,P;
out float rim;
void main(){
  int id=gl_InstanceID, i=id%7;
  float seed=fract(float(i)*.4071+.73);
  float delta=advance-1.70;
  float s=id<7?mix(-.91,-.67,seed)+delta*.41:mix(-.449,-.285,seed)+delta*.144;
  float weight=sm(-.96,-.69,s)*sm(-.037,-.20,s)*joined;
  float size=(id<7?.0072:.0047)*(.66+.62*fract(.53+seed*2.9))*weight;
  vec3 t;float flow;
  vec3 p=filament(clamp(s,-1.,-.06),i,t,flow);
  vec3 low=normalize(t*t.y-vec3(0.,1.,0.));
  vec3 side=cross(t,low);
  float a=(st.x-.5)*PI;
  vec3 lat=cos(st.y*TAU)*low+sin(st.y*TAU)*side;
  float shape=.81-.14*sin(a);
  P=p+(silkR*.44+size*.54)*low+size*(lat*cos(a)*shape+t*1.23*sin(a));
  N=normalize(lat*cos(a)/shape+t*(sin(a)*.821+.163*cos(a)));
  rim=weight;
  gl_Position=project(P);
  if(size<.00011)gl_Position=vec4(2.,2.,2.,1.);
}`;
const dewFS=`
in vec3 P,N;
in float rim;
void main(){
  vec3 v=normalize(eye-P),n=normalize(N),ray=reflect(-v,n);
  float f=pow(sat(1.-dot(n,v)),2.);
  vec3 q=normalize(vec3(-.58,.74,.32));
  float caustic=pow(sat(dot(-q,n)),5.);
  float window=pow(sat(dot(ray,q)),16.);
  float pin=pow(sat(dot(ray,q)),81.);
  vec3 c=mix(vec3(.036,.144,.139),vec3(.889,.817,.589),.397+.389*dot(n,-q));
  c+=vec3(1.,.946,.877)*(caustic*.79+window*.83+pin*.95+f*.51);
  C=vec4(c,.5+(focus(P)-.5)*.73);
}`;
// Close the silk banks with a shallow underside. The ends of the new
// winding settle between the two liners, above the wood of the dowel.
const veilVS=layGL+`
uniform float angle,take;
out vec3 P,N;
out vec2 coord;
out float bank,underside,distanceOnReel;
vec2 rot2(float a){return vec2(cos(a),sin(a));}
void main(){
  int i=(gl_InstanceID%24)/3, id=gl_InstanceID%3;
  float k=angle+float(i)*.25*PI;
  float x=st.y*2.-1.,a=st.x;
  float cx=float(id-1)*.412;
  float b=id==1?.125+take*.027:.119;
  underside=step(24.,float(gl_InstanceID));
  float outer=.054-.0092*x*x+.00048*sin(6.*x+float(id));
  float liner=.0381+.0012*x*x;
  float selvedge=sm(.81,1.,abs(x));
  float r=mix(outer,liner,underside*(1.-selvedge));
  float ark=sm(.0,1.,min(1.,a*2.));
  float norm=k-.125*PI+.25*PI*ark;
  vec2 n=rot2(norm);
  vec2 p=mix(rot2(k),rot2(k+.25*PI),max(0.,a*2.-1.))*1.164+r*n;
  distanceOnReel=float(i)*unitStep+arcR*stepA*ark+max(0.,a*2.-1.)*edge;
  float path=distanceOnReel/unitStep;
  P=vec3(cx+x*b+.0047*sin(path*PI*.5+float(id)),p)+vec3(.05,1.97,-.83);
  N=vec3(x*.137,n);
  coord=vec2(x,path);bank=float(id);
  gl_Position=project(P);
}
`;
const veilFS=layGL+`
in vec3 P,N;
in vec2 coord;
in float bank,underside,distanceOnReel;
uniform float advance;
uniform vec4 axlePath;
void main(){
  vec3 n=normalize(N),v=normalize(eye-P);
  float x=coord.x,y=coord.y;
  float pos=x+.018*sin(y*PI*.5+bank)+.0081*cos(y*PI*.75-.7);
  float h=noise(vec2(pos*65.,y*.63));
  float striation=pos*41.+.233*sin(y*PI*.5+pos*10.)+.10*h;
  float dx=fwidth(striation);
  float micro=(.5+.5*cos(TAU*striation))*sm(.81,.21,dx);
  float fine=sin(TAU*(striation*2.86+.3*sin(pos*20.)))*sm(.37,.06,dx);
  vec3 L=normalize(vec3(-.61,.717,.40));
  float diffuse=sat(dot(n,L));
  float rim=pow(1.-abs(dot(n,v)),2.);
  vec3 H=normalize(L+v);
  vec3 tangent=normalize(cross(n,vec3(1,0,0)));
  float sheen=pow(1.-abs(dot(tangent,H))*.79,8.)*sm(.01,.33,dot(n,v));
  vec3 c=mix(vec3(.264,.169,.118),vec3(.945,.796,.544),.124+diffuse*.585+h*.184);
  c*=.891+.209*micro+.056*fine+.104*(h-.5);
  c+=vec3(1.,.962,.847)*(.243*sheen+.066*rim)*(1.06-.32*micro);
  c+=vec3(.04,.082,.073)*sat(-n.y);
  c*=1.-.28*sm(.72,1.,abs(x));
  if(dot(n,v)<0.||underside>.5)c*=.61;
  c*=.942+.145*noise(vec2(pos*19.,y*.44))+.011*(hash(gl_FragCoord.xy)-.5);
  if(abs(bank-1.)<.2 && underside<.5){
    // Offset from the advancing contact in the unrolled octagon.
    float s=.71+mod(advance-21.*unitStep-distanceOnReel-.71,8.*unitStep);
    float lx=P.x-.019-deposited(advance-s);
    float above=dot(vec2(1.503,1.353)-P.yz,vec2(cos(axlePath.y),sin(axlePath.y)));
    float lay=sm(.91,1.53,s)*sm(3.41,2.82,s)*max(sm(.061,.009,above),sm(-.025,.0,s-axlePath.z));
    float shade=sm(.029,.004,abs(lx-.004))+.36*sm(.019,.008,abs(lx+.001));
    c*=1.-.364*shade*lay;
    c+=vec3(.063,.042,.011)*sm(.006,.001,abs(lx+.019))*lay;
  }
  C=vec4(c,focus(P));
}`;
const stage=`
uniform float closeness;
void main(){
 vec2 p=ortho(uv,center);
 vec3 ray=normalize(dir+(side*p.x-up*p.y)*2./lens);
 vec3 q=eye+ray*eye.y/max(.0001,-ray.y);
 float fog=sm(5.,17.,length(q));
 vec3 base=mix(vec3(.108,.23,.234),vec3(.015,.061,.084),sm(.35,1.25,length(p)));
 float a=noise(vec2(q.x*27.,q.z*.82))*.21+.62*noise(vec2(q.x*2.3,q.z*.47));
 vec3 floorColor=vec3(.095,.161,.177)*(.78+.24*a);
 floorColor+=vec3(.29,.31,.26)*exp(-.12*dot(q.xz-vec2(-2.,-2.),q.xz-vec2(-2.,-2.)));
 float vat=length(q.xz-vec2(-.452,1.188));
 float feet=abs(abs(q.x-.05)-1.092);
 float beam=exp(-3.*feet*feet)*sm(.71,-.17,q.z)*sm(-2.21,-1.65,q.z);
 float shade=.41*beam+.66*exp(-.51*(q.x*q.x+(q.z+.4)*(q.z+.4)));
 shade+=.72*sm(1.55,.64,vat);
 float where=max(0.,abs(q.z+.735)-1.219);
 float footAO=length(vec2(feet,where));
 floorColor*=max(.087,1.-shade);
 floorColor*=.34+.66*sm(.072,.35,footAO);
 floorColor*=.72+.28*sm(0.,.6,abs(vat-.779));
 floorColor+=vec3(.038,.025,.01)*(noise(vec2(q.x*.44,q.z*20.5+sin(3.*q.x)*.3))-.4)*sm(7.,2.,length(q));
 floorColor+=.04*exp(-abs(vat-1.04)*6.);
 base=mix(floorColor,base,fog);
 base+=.067*exp(-4.*length(uv-vec2(.32,.13)));
 // An oblique window, projected on a plane above the vat. Its frame and
 // foliage drift at different depths as the lens rises under the guide.
 vec3 daylight=normalize(vec3(-.52,.825,-.37));
 vec3 axis=normalize(vec3(.0,.755,-.66));
 vec2 pane=vec2(ray.x,dot(ray,vec3(.0,-axis.z,axis.y)))/(.37+max(.0,dot(ray,axis)));
 vec2 parallax=vec2(eye.x-.04,dot(eye-vec3(.05,1.505,1.362),vec3(0.,.66,.755)));
 vec2 at=pane+.219*parallax;
 float r=dot(normalize(ray+.081*vec3(parallax.x,parallax.y*.66,parallax.y*.755)),daylight);
 float beam2=pow(sat(r),7.);
 float column=sm(.061,.39,abs(fract(.31+at.x*2.32)-.5));
 float sash=sm(.047,.231,abs(fract(.12+at.y*2.16)-.5));
 vec2 leaf=pane+.085*parallax;
 float dust=fbm(leaf*3.6+vec2(.012,.004)*wall);
 float shafts=sm(.027,.82,ray.y);
 float leafLight=.92*sm(.79,.22,length(leaf+vec2(.29,-.23)))+.55*sm(.68,.21,length(leaf-vec2(.37,.48)));
 vec3 high=vec3(.051,.114,.112)*(.68+.42*dust);
 high+=vec3(.059,.142,.113)*shafts*(.27+.68*column)*(.384+.517*sash);
 high+=vec3(.581,.532,.323)*beam2*(.227+.218*column+.218*column*sash);
 high+=vec3(.228,.248,.173)*pow(sat(r),38.);
 high+=vec3(.206,.311,.164)*leafLight*sm(.32,1.32,dust+.027*column);
 // Defocused pinlights outside the workshop have no screen-space lock.
 float glint=sm(.091,.035,length(leaf-vec2(-.53,.415)))+.86*sm(.048,.026,length(leaf-vec2(-.369,.373)))+
             .53*sm(.084,.052,length(leaf-vec2(-.345,.534)))+.42*sm(.057,.019,length(leaf-vec2(.322,.315)))+
             .48*sm(.103,.042,length(leaf-vec2(.445,.412)));
 high+=vec3(.327,.312,.171)*glint*shafts;
 base=mix(base,high,closeness*sm(-.12,.386,ray.y)); C=vec4(base,.91);
}
`;
// Use the same seven bearing arcs for the soft occlusion in the ceramic.
// The latitude on the glaze and the corresponding centre-line height
// differ by one filament radius measured along the ellipse's normal.
const contactGL=seatGL+`
float contactLight(vec3 p,vec3 normal){
  vec3 q=p-ringCentre;
  float a=dot(q,contour),b=dot(q,lateral),y=dot(q,axis);
  if(a<.024||dot(normal,contour)>.18||abs(y)>.0171)return 1.;
  float dy=clamp(y/.016992,-1.,1.);
  float h=y+channel*normalize(vec2(.0118*dy,.016992*sqrt(max(0.,1.-dy*dy)))).x;
  float phi=atan(b,a),near2=1.;
  for(int i=0;i<7;i++){
    vec4 e=first[i],f=last[i];
    float u=sat((h-e.y)/(f.y-e.y));
    vec2 offset=vec2(.053*(phi-slotAngle(e,f,u)),h-mix(e.y,f.y,u));
    near2=min(near2,dot(offset,offset));
  }
  float d=sqrt(near2);
  return 1.-(.435*sm(.0062,.00135,d)+.091*sm(.012,.003,d))*sm(.028,-.35,dot(normal,contour));
}
`;
const reelFS=contactGL+'uniform sampler2D surfaceMap;\n'+solidFS.replace('C=vec4(varnish(P,n,v,coord,M.rgb,M.w,shade),focus(P));',`
  float ao=mix(.56,1.,sm(.0,.36,P.y));
  float d=length(P.xz-vec2(-.452,1.188));
  vec3 c=varnish(P,n,v,coord,M.rgb,M.w,ao);
  float band=sm(.695,.65,P.y)*sm(.14,.30,P.y);
  if(M.w>1.5&&M.w<2.5){
    c*=.63+.34*sm(.16,.79,P.y);
    float a=atan(P.z-1.188,P.x+.452);
    float pat=abs(cos(a*14.)*.084+.486-P.y);
    c=mix(c,vec3(.133,.298,.265),.58*sm(.012,.002,pat)*band);
    c+=.16*band*sm(.009,.0,abs(pat-.023));
    c+=vec3(.18,.23,.18)*pow(sat(dot(reflect(-v,n),normalize(vec3(-.44,.51,.83)))),55.);
  }
  if(M.w>4.5&&M.w<5.5){
    vec2 q=P.xz-vec2(-.452,1.188);
    float f=length(q-.08);
    vec2 k=q*vec2(6.1,24.);
    float ripple=fbm(k+vec2(motion*3.+wall*.175,.117*sin(.61*wall)));
    ripple=mix(ripple,fbm(k.yx*vec2(.64,1.32)+vec2(-.177,.093)*wall+q.y*1.93),.19);
    float nearest=2.;
    vec2 co[7]=vec2[7](vec2(-.45,-.21),vec2(.35,-.49),vec2(-.72,.23),vec2(.63,.09),vec2(-.08,.52),vec2(.18,.07),vec2(-.31,-.72));
    float glint=0.;
    for(int j=0;j<7;j++){
      float gap=length(q-co[j]);nearest=min(nearest,gap);
      glint+=sin(gap*81.-motion*23.-1.85*wall+float(j))*.5*sm(.65,.14,gap);
    }
    c=mix(vec3(.044,.139,.126),vec3(.343,.58,.513),ripple*.86+.085*glint);
    c*=.44+.56*sm(.102,.212,nearest);
    c+=vec3(.19,.21,.161)*sm(.77,.95,glint)*sm(.12,.22,nearest);
    c+=vec3(.55,.44,.25)*sm(.69,.93,ripple);
    c*=.36+.64*sm(1.18,.86,f);
  }
  if(M.w>3.5&&M.w<4.5){
    c=mix(c*vec3(.86,.845,.80),vec3(1.,.94,.75),.27);
    c*=.52+.48*sm(.68,.77,P.y);
    float macro=sm(3.8,.49,fd);
    vec2 f=P.xz+P.y*vec2(1.7,-1.1);
    float fuzz=fbm(vec2(81.*f.x+22.*f.y,17.*f.y));
    float trace=noise(vec2(f.x*47.,39.*f.x+161.*f.y+3.*fuzz));
    c*=1.+macro*(.148*(fuzz-.72)+.129*(trace-.51));
    float spun=texture(surfaceMap,coord).r-.475;
    float peach=dot(n,normalize(vec3(-.49,.79,-.41)));
    float rim=pow(1.-abs(dot(v,n)),2.);
    float gauze=.21*max(.0,peach)+.05;
    c=vec3(.964,.835,.638)*(.534+.32*sat(dot(n,normalize(vec3(-.41,.85,.36))))+gauze);
    c+=vec3(.657,.685,.461)*rim*(.29+.18*peach);
    c+=vec3(.087,.109,.126)*sat(n.x);
    c*=.46+.54*sm(.666,.767,P.y);
    c*=1.+(.47+.12*macro)*spun+.142*(fuzz-.48)+.096*(trace-.51);
    c-=.62*max(vec3(0),c-.854);
    c*=.91+.086*sm(.69,.785,P.y);
  }
  if(M.w>6.5){
    // Slight wear along the two burnished brass lips, satin glaze inside.
    vec3 L=normalize(vec3(-.33,.92,.52)),R=reflect(-v,n);
    vec3 H=normalize(v+L);
    float line=sm(.13,.024,abs(abs(R.x+.137*R.z)-.28));
    float broad=pow(sat(dot(n,H)),23.);
    float rim=pow(1.-sat(dot(n,v)),3.);
    float streak=noise(vec2(coord.x*4.,coord.y*184.));
    float rough=noise(vec2(coord.x*861.,coord.y*104.));
    if(M.w<7.5){
      vec3 gold=vec3(.66,.327,.123);
      float worn=noise(coord*vec2(83.,9.));
      gold*=mix(.73,1.28,streak*.21+worn*.42+.37*rough);
      float band=sm(.11,.71,R.y);
      vec3 dark=vec3(.116,.059,.028);
      c=mix(dark,gold,.21+.70*sat(dot(L,n)));
      c+=vec3(1.,.804,.439)*(.32*band+.247*line+.51*broad+.173*rim);
      c+=vec3(1.,.94,.797)*pow(sat(dot(R,normalize(vec3(-.595,.621,-.61)))),29.);
      c+=vec3(.029,.07,.052)*sm(.511,.922,1.-worn);
    }else{
      vec3 glaze=M.rgb*vec3(.84,.923,.929);
      float reflected=pow(sat(dot(R,normalize(vec3(.667,.591,-.381)))),14.);
      float mist=fbm(P.xy*365.+P.z*vec2(376.,153.));
      c=glaze*(.348+.312*sat(dot(L,n))+.157*rim+.035*rough+.156*mist);
      c+=vec3(.988,.886,.575)*reflected*.6+vec3(.047,.105,.097)*mist;
      c+=.148*sat(n.y*.5+.5)*vec3(1.,.926,.618);
      c+=vec3(.87,.94,.901)*(.217*pow(sat(dot(n,H)),52.)+.321*line*sm(-.618,.473,R.y)+.114*rim);
      c*=contactLight(P,n);
    }
  }
  C=vec4(c*mix(.79,1.,ao),.5+(focus(P)-.5)*.63);
`);
// Integrate winding in reel radians. The slight easing at the shoulder
// lets one turning slat visibly carry the laid yarn out of the shot.
const flightSeconds=t=>.456+11.544*t;
const fullTurns=1.381310079245;
const marks=[
  [flightSeconds(.49),0,0],[6.76,.671,1.68],[7.64,2.453,2.24],
  [8.51,4.355,1.96],[9.19,5.319,.88],[9.82,5.823,.75],
  [10.29,6.234,1.114],[11.479,8.21,1.50],[12,TAU*fullTurns,0]
];
function turns(t){
  const s=flightSeconds(t);
  if(s<=marks[0][0])return 0;
  if(t>=1)return fullTurns+.3952*phase(1,2,t);
  let i=0;while(i<marks.length-2&&marks[i+1][0]<s)i++;
  const [a,x,v]=marks[i],[b,y,w]=marks[i+1],u=clamp((s-a)/(b-a));
  return (mix(x,y,smooth(u))+(b-a)*u*(1.-u)*((1.-u)*v-u*w))/TAU
}
const reelPeriod=PI*.25,touchR=.06246;
function winding(t,wind){
  const theta=.08+TAU*(2*turns(1)-turns(t))-wind;
  let a=-10,span,index;
  const first=floor(-theta/reelPeriod);
  for(let i=first;i<first+8;i++){
    const k=theta+i*reelPeriod,y=axle[1]-feedStart[1]+radius*cos(k),z=axle[2]-feedStart[2]+radius*sin(k);
    const delta=Math.hypot(y,z);
    const hit=Math.atan2(y,-z)+Math.asin(touchR/delta);
    if(hit>a){a=hit;span=sqrt(delta*delta-touchR*touchR);index=i}
  }
  const k=theta+index*reelPeriod;
  const advance=span+touchR*(a-k+.5*reelPeriod)+(index+21)*(2*radius*sin(reelPeriod*.5)+touchR*reelPeriod);
  const traverse=.753*(advance-span)+1.144;
  const leading=[.030+.048*sin(traverse),span*sin(a),-span*cos(a)];
  return {theta,tip:plus(feedStart,leading),advance,axlePath:[k,a,span,traverse],index};
}
shots[2]={needs:['sericin'],blur:8,origins,cocoons,bowl,reelFS,turns,flightSeconds,guide,guideNormal,axle,winding,feedStart,shoulderRadius:radius+touchR,paint(r,t,ride){
  const {ar,port,detail,offset,eco}=r.s;
  const a=phase(.13,.97,t),b=phase(1,2,t);
  const wind=r.s.wound||0;
  const {theta,tip,advance,axlePath}=winding(t,wind);
  const target=lerp3([-.25,.99,1.13],[.054,1.59,-.14],a);
  const vec=lerp3([.95,2.488,3.08],[3.21,2.51,6.67],a);
  const zoom=(1-.47*detail-.11*b)*(port?max(1.18,1.012/ar):max(1.105,1.47/ar));
  const eye=plus(target,scale(plus(vec,[offset[0]*3.6,offset[1]*1.95,0]),zoom));
  let cam=ride?ride(eye,target):camera(eye,target,34,port?[mix(.508,.554,a),.419]:[mix(.57,.643,a),.443],mix(-.095,.008,a));
  if(this.track&&t<1)cam=this.track(r,cam,t);
  this.cam=cam;this.tip=tip;this.angle=theta;this.advance=advance;this.axlePath=axlePath;
  cam.closeness=phase(4.6,5.76,flightSeconds(t))*phase(11.77,10.62,flightSeconds(t));
  cam.surfaceMap='sericin';
  r.flat('reel-floor',camGL+stage,cam);
  const bath=r.s.bath;
  model(r,'basin',frame,bath?{...cam,...bath.data}:cam,bath?bath.fs:reelFS,bath?'in-bath':'reel');
  model(r,'wheel',wheel,{...cam,rotation:[theta,0,0],base:axle},reelFS,'reel');
  r.grid('wound',veilVS,veilFS,{...cam,angle:theta,advance,axlePath,take:phase(.48,.99,t)},eco?16:40,eco?26:44,48);
  const act=this.rise=t<.538?.024+.514*phase(.364,.538,t):t;
  const silk={...cam,guide,tip,axlePath,advance,rise:act,wound:wind,joined:r.s.singlePass?0:1};
  r.grid('filaments',threadsVS,threadsFS,silk,eco?352:672,eco?12:24,7);
  if(t<.674)r.grid('dew',dewVS,dewFS,silk,eco?10:18,eco?9:16,14);
}};
})();
