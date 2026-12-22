// Close view on the loom. The beater, the leading row of weft and its shadow
// all use the same fell line. The drawing underneath is the same as in shot 6.
const wovenGL=`
vec3 woven(vec3 pigment,vec2 p,float dens){
  vec2 k=p*vec2(1.,1.94)*dens;
  vec2 w=fwidth(k);
  vec2 u=fract(k)-.5;
  vec2 fade=vec2(1.)-smoothstep(vec2(.132),vec2(.473),w);
  float thin=pow(sat(1.-abs(2.*u.y)),.39);
  float rib=cos(TAU*u.x);
  float alternate=sin(k.x*PI)*sin(PI*k.y);
  float weave=1.+fade.y*(thin-.711)*.46+fade.x*(rib*.065+.073*alternate*fade.y);
  float fuzz=hash(floor(k))-.5;
  float silk=sin(PI*(p.x*2.73-p.y*.46)+.13*noise(p*2.5)+.36*sin(.57*wall));
  vec3 base=pigment*(weave+.091*fuzz*fade.x*fade.y);
  base+=vec3(1.,.866,.558)*pow(sat(silk*.5+.5),2.)*(.039+fade.x*.058*mix(.712,thin,fade.y));
  base+=vec3(.014,.008,.002);
  base*=1.+.019*sin(wall*.64-p.x*2.+p.y*.3);
  return base;
}
`;
(()=>{
const cloth=camGL+wovenGL+`
uniform sampler2D pattern,draft,big;
uniform float fell,press,trip,open,axis,matchRim;
uniform vec3 hinge,anchor;
uniform vec3 red,blue,comb,edge,origin;
uniform float combSize,boatSize,load,grade,settled;
uniform vec2 fore;
float capsule(vec2 p, vec2 a,vec2 b){
  vec2 d=b-a;
  return length(p-a-d*sat(dot(p-a,d)/dot(d,d)));
}
float halfShade(vec2 p,float hand){
  vec2 point=turn(axis-hand*open)*(p-hinge.xy-vec2(.34,-.57)*hinge.z);
  float blade=capsule(point,vec2(-.552,0),vec2(0));
  float arm=capsule(point,vec2(0),vec2(.394,-.121*hand));
  float bow=abs(length((point-vec2(.541,-hand*.158))*vec2(.666,1.))-.121);
  float d=min(blade,min(arm,bow));
  return sm(.106,.002,d)*.45+sm(.044,.0,d)*.29;
}
float shadow(vec3 at,float ang,vec2 p,float size){
  float d=capsule(turn(ang)*(p-at.xy-vec2(.27,-.49)*at.z),vec2(-.662*size,0),vec2(.662*size,0));
  return sm(.224*size+at.z*.73,.052*size,d)*sm(.61,.193,at.z);
}
void main(){
 vec2 st=ortho(uv,center);
 vec3 ray=normalize(dir+(st.x*side-st.y*up)*2./lens);
 vec3 p=eye-ray*(eye.z/ray.z);
 vec2 q=p.xy;
 vec2 tc=q*vec2(1.,-1.)/vec2(7.04,4.4)+.5;
 // Yarn coordinates are on the same grid as the scissors' root.
 float loom=sm(3.172,3.12,abs(q.x));
 float f=hash(gl_FragCoord.xy)-.5;
 vec2 aa=fwidth(q)*vec2(56.,95.);
 vec2 quant=(floor(q*vec2(56.,95.))+.5)/vec2(56.,95.);
 vec2 uvb=tc+vec2(1.,-1.)*(quant-q)/vec2(7.04,4.4)*.24*(1.-smoothstep(vec2(.29),vec2(.67),aa));
 vec3 pigment=textureGrad(pattern,uvb,dFdx(tc),dFdy(tc)).rgb;
 vec2 full=(vec2(912.,298.)+uvb*vec2(704.,440.))/vec2(1920.,1080.);
 pigment=mix(pigment,textureGrad(big,full,dFdx(tc)*vec2(.36667,.40741),dFdy(tc)*vec2(.36667,.40741)).rgb,sm(.462,.495,max(abs(uvb.x-.5),abs(uvb.y-.5))));
 // One colour field returns against the next. Resolve individual picks at
 // the active comb and the accelerated regional passes beyond its reach.
 float isRed=sm(.046,.203,pigment.r-max(pigment.g,pigment.b));
 float isMountain=sm(.002,.121,pigment.g-pigment.r);
 // Each coloured area has its own start and cadence. The paths only
 // advance, even when the comb leaves one colour to pack its neighbour.
 float lane=floor(quant.x*5.7);
 float notch=noise(vec2(lane,3.42))-.5;
 float delay=.139*notch+.076*isMountain-.033*isRed+.041*sin(5.9*quant.x+.3);
 float unitClock=sm(.094+delay,.851+delay*.719,motion);
 float count=unitClock*9.;
 float courses=(floor(count)+sm(.04,.934,fract(count)))/9.;
 float run=mix(unitClock,courses,.63);
 float distant=mix(-.83,1.108,run)+sm(.0,.973,unitClock)*sm(1.,.781,unitClock)*.184*notch;
 distant+=max(0.,fell-1.108);
 float outside=mix(fore.x,fore.y,sm(-.34,.367,q.x));
 outside=mix(distant,outside,.28);
 float arm=sm(.646,1.086,abs(quant.x));
 float house=sm(.057,.137,abs(quant.x-.62))*(1.-isRed);
 float line=mix(fell,outside,arm+(1.-arm)*house*.33);
 // Delay the last row at the eave until the eye has reached it.
 float eave=sm(.315,.377,q.y)*sm(.56,.478,q.y)*sm(.18,.399,q.x)*sm(.68,.6,q.x)*isRed;
 float setByEye=sm(quant.x-.017,quant.x+.006,red.x-boatSize*.82);
 line=mix(line,min(line,.354+.095*setByEye*sm(.642,.814,motion)),eave*sm(.884,.849,motion));
 // Set the cloth immediately under each live return. Other fields have
 // separate timing and must not run past a colour boundary with the comb.
 float aroundBlue=sm(.172,.032,abs(q.x-edge.x))*sm(1.8,1.17,motion)*sm(3.13,2.93,edge.x);
 float aroundRed=sm(.053,.013,abs(q.x-origin.x))*sm(.801,.718,motion)*sm(.052,.129,motion);
 line=mix(line,max(line,edge.y+.003),aroundBlue);
 line=mix(line,max(line,origin.y-.001),aroundRed);
 float cell=floor(line*95.+.5)/95.;
 line=mix(cell,line,sm(.004,.012,fwidth(q.y)));
 float y=q.y-line;
 vec3 silk=woven(pigment,q,56.);
 float w=q.x*56.,uvY=q.y*95.;
 float glint=1.-sm(.134,.468,fwidth(uvY));
 float rib=cos(TAU*uvY+1.3*sin(PI*(w-.5)));
 float shift=.5+.5*noise(vec2(w*3.,uvY*26.));
 silk*=1.+.102*glint*rib;
 silk+=glint*(.046+.06*shift)*pow(sat(rib),3.)*vec3(1.,.712,.396);
 silk*=vec3(1.01,.976,.914);
 silk+=vec3(.073,.038,.003)*pow(sat(1.-abs(uv.x-.3)),5.);
 silk*=.92+.08*sm(-.007,-.157,y);
 vec3 back=vec3(.157,.068,.032)*(.33+fbm(q*vec2(8.2,1.481)));
 float ribEdge=abs(fract(w)-.5);
 float k=settled*(1.-sm(.125,.435,fwidth(w)));
 vec3 raw=mix(vec3(.33,.185,.091),vec3(1.,.866,.621),mix(.55,sm(.412,.031,ribEdge),k));
 raw*=.75+.25*sm(.0,.188,y);
 raw*=1.-.82*texture(draft,tc).b;
 raw*=.986+.014*noise(vec2(floor(w),6.3));
 vec3 c=mix(silk,raw,sm(-.005,.001,y));
 c=mix(back,c,loom);
 float loose=sm(.949,.75,motion)*(1.-press)*sm(.64,.11,abs(q.x-comb.x)/combSize);
 float knot=.004+.014*loose*(.69+.31*noise(vec2(q.x*6.,3.1)));
 float prog=sm(.0,.006,y)*sm(knot+.008,knot-.003,y);
 c=mix(c,pigment*.87,prog*.77*loom);
 c*=1.-.44*shadow(red,.16,q,boatSize)-.49*shadow(blue,-.25,q,boatSize);
 vec2 local=(q-comb.xy-vec2(.29,-.42)*comb.z)/combSize-vec2(.012,-.024);
 c*=1.-.42*sm(.77,.58,abs(local.x))*sm(.236,.093,abs(local.y-.179));
 c*=1.-.36*sm(.73,.61,abs(local.x))*sm(.101,.005,abs(local.y))*sm(.204,.0,comb.z);
 c*=1.-.32*sm(.33,.068,capsule(local,vec2(.016,.181),vec2(.142,1.32)));
 // A contact shadow travels below the loose silk, ahead of the teeth.
 float span=sm(1.01,.93,abs(q.x-comb.x)/(.585*combSize));
 c*=1.-.22*span*sm(.028,.0,abs(y-.018-.022*load))*grade;
 c*=.61+.39*sm(3.06,2.05,abs(q.x));
 c*=.72+.28*sm(.964,.26,abs(q.y)*.541);
 c=mix(c,back*.53,sm(2.76,4.26,abs(q.y)));
 c*=1.-.31*dot(uv-.5,uv-.5);
 c+=.032*f;
 if(trip>0.){
   vec2 local=q-anchor.xy;
   c*=1.-max(halfShade(q,-1.),halfShade(q,1.))*sm(.35,.058,hinge.z);
   c*=1.-.23*exp(-length(local)*62.)*trip;
   c*=mix(1.,.795+.216*exp(-1.83*dot(local,local)),trip);
   c+=trip*vec3(.049,.029,.014)*sm(.367,.0,length(local));
 }
 if(matchRim>0.){
    vec2 z=(vec2(912.,298.)+tc*vec2(704.,440.))/vec2(1920.,1080.);
    vec2 point=mix((z-.5)*vec2(3.28,-1.845),(z-vec2(.651,.5))*vec2(4.81714,-2.768),port);
    c=mix(c,woven(texture(big,z).rgb,point,112.)*vec3(.983,.959,.924),matchRim);
 }
 C=vec4(c,.5+(focus(p)-.5)*mix(1.24,.77,trip));
}
`;
function boat(m,color=null){
  const wood=0xac642e,inside=0x6a3118,inlay=0xf9ca73;
  for(let s of [-1,1]){
    m.surface(52,22,(u,v)=>{
      let a=PI*u,w=Math.pow(max(.0001,sin(a)),.74),g=TAU*v;
      let c=Math.sign(cos(g))*Math.pow(abs(cos(g)),.48),
          h=Math.sign(sin(g))*Math.pow(abs(sin(g)),.48);
      return [(u-.5)*1.752,s*(.119*w+.022*c),.061*h+.034*(1-w)]
    },wood,0,[.75,1.4]);
    m.rope(u=>[(u-.5)*1.723,s*.119*Math.pow(abs(sin(PI*u)),.74),.063+.033*(1.-sin(PI*u))],.0041,inlay,1,48);
    m.ell([s*.681,0,.014],[.159,.059,.052],inside,0,26);
    m.ell([s*.789,0,.042],[.086,.032,.036],wood,0,25);
    const x=s*silkSize.bore,z=silkSize.eyeHeight;
    m.rod([x,0,.052],[x,0,z-silkSize.ringR],.014,0xb67838,1,13,.95,.69);
    m.ring([x,0,z],[1,0,0],silkSize.ringR,silkSize.wireR,0xebb769,1,44);
    m.rod([s*.552,0,.006],[s*.641,0,.006],.044,inside);
  }
  if(color===null)return;
  silkSize.shaft(m,.008);
  const sign=color===0x107774?-1:1;
  // The workshop and the later wide view carry the same full outer layer.
  const coil=u=>{
    const [x,y,z]=silkSize.helix(u);
    return [x*sign,y*sign,.008+z]
  };
  m.rope(coil,silkSize.radius,color,4,600,9,[1,0,0]);
  const first=coil(1),last=[-sign*silkSize.bore,0,silkSize.eyeHeight];
  const a=plus(first,[-.0083*sign,-.069*sign,0]),b=plus(last,[.126*sign,0,0]);
  m.rope(u=>{
    const p=lerp3(first,a,u),q=lerp3(a,b,u),r=lerp3(b,last,u);
    return lerp3(lerp3(p,q,u),lerp3(q,r,u),u)
  },silkSize.radius,color,4,62,16,[0,0,1]);
}
// Use the same carved rails and bore for the earlier winding close-up.
const shuttleFS=solidFS.replace('vec3 n=normalize(N),v=normalize(eye-P);',`
  vec3 n=normalize(N),v=normalize(eye-P);
  if(M.w>3.5&&M.w<4.5){
    float pick=coord.y*9.+coord.x*43.;
    float fibre=cos(TAU*pick)*(1.-sm(.14,.48,fwidth(pick)));
    float k=pow(sat(dot(n,normalize(v+vec3(-.22,.63,.57)))),19.);
    vec3 dye=M.rgb*(.53+.52*sat(n.y*.73+n.z*.66)+.086*fibre+.15*noise(coord*vec2(6.,33.)));
    C=vec4(dye+.224*k*vec3(1.,.74,.55)+.019*cos(pick*.241),focus(P)); return;
  }
`).replace('varnish(P,n,v,coord,M.rgb,M.w,shade)','min(vec3(.974,.766,.48),varnish(P,n,v,coord,M.rgb,M.w,shade))');
function beater(m){
  const wood=0x91451e;
  m.box([-.661,.214,.039],[.661,.214,.039],.159,.105,wood);
  m.box([-.636,.178,.088],[.636,.178,.088],.009,.01,0xf1bc66,1);
  for(let k=0;k<43;k++){
    const x=(k-21)*.029;
    m.rod([x,.169,.041],[x,.001,.016],.0121,0xe0ae62,0,7,1,.44)
  }
  m.rod([0,.2,.04],[0,1.516,.27],.105,wood,0,32,1,.68);
  m.rod([0,.292,.062],[0,.387,.077],.106,0xd39037,1);
}
const tailVS=`
out vec3 P,N;
uniform vec3 begin,terminal;
uniform float sgn;
void main(){
  float u=st.x;
  vec3 p=mix(begin,terminal,u);
  p.xy+=sin(PI*u)*vec2(.046*sgn,-.027+.011*sin(TAU*u));
  p.z=mix(begin.z,terminal.z,sm(.04,.88,u))+.041*sin(PI*u);
  vec3 A=normalize(vec3((begin-terminal).yx*vec2(1,-1),0));
  N=A*sin(st.y*TAU)+vec3(0.,0.,cos(TAU*st.y));
  P=p+N*.00478;
  gl_Position=project(P);
}`;
const tailFS=`
in vec3 P,N;
uniform vec3 shade;
void main(){if(P.z<.0)discard;C=vec4(shade*(.7+.33*abs(N.z)),focus(P));}`;
// The uncut yarn is one curve. The near section and the long one share
// H exactly, including while the eye clears the shot. Only closure lets
// the section above H run back towards the shuttle.
const lastVS=`
uniform vec3 origin,eyelet;
uniform float relax,part,drawn,raised;
out vec3 N,P,T;
out vec2 fibre;
vec3 strand(float s){
 vec3 H=origin+vec3(0.,0.,.042);
 vec3 point;
 if(part<.5){
   vec3 shank=mix(origin,H,s)-vec3(.002,.01,.0)*s*(1.-s);
   vec3 rest=origin+vec3(-.039*s,.007*sin(PI*s),.004*sm(.0,.56,s));
   point=mix(shank,rest,relax)+vec3(-.01,.008,.009)*sin(PI*relax)*s;
 }else{
   float t=mix(relax,1.,s);
   vec3 a=H+mix(vec3(.012,.006,.074),vec3(-.012,.054,.169),drawn);
   vec3 b=mix(H,eyelet,.631)+vec3(.047,-.072,.051);
   b+=drawn*vec3(.061,-.164,.054);
   float v=1.-t;
   point=v*v*v*H+3.*v*v*t*a+3.*v*t*t*b+t*t*t*eyelet;
   float pull=drawn*(1.-relax);
   point+=sin(PI*t)*pull*vec3(-.077*sin(TAU*t+.37),-.052,.031*sin(4.76*t));
   point+=vec3(-.185,.07,.081)*sin(PI*relax)*v*sin(9.58*t+.42);
 }
 // Untrimmed fibre lies low while the shuttle is still in the shed.
 // Both parts use the same parameter at the joint throughout the lift.
 float u=part<.5?s*.23:mix(.23,1.,s);
 vec3 d=eyelet-origin;
 // Relaxed cubic at the cloth, aligned with the feed at the eye.
 float g=sm(.019,.062,length(d));
 float arm=min(.043,.29*length(d));
 vec3 c1=origin+vec3(arm,.0,arm*.34);
 vec3 c2=eyelet-vec3(.63*arm,.03*arm,.19*arm);
 float a0=1.-u;
 vec3 lay=mix(mix(origin,eyelet,u),a0*a0*a0*origin+3.*a0*u*(a0*c1+u*c2)+u*u*u*eyelet,g);
 lay+=g*sin(PI*u)*sin(PI*u)*(vec3(.001,-.005,.001)+abs(d.y)*vec3(.021,-.043,.015));
 return mix(lay,point,raised);
}
void main(){
 float s=st.x;
 vec3 p=strand(s);
 T=normalize(strand(s+.0007)-strand(s-.0007)+vec3(0,1e-8,0));
 vec3 A=normalize(cross(T,vec3(.23,-.72,.41))),B=cross(T,A);
 N=A*cos(TAU*st.y)+B*sin(TAU*st.y);
 float split=sm(.02,.53,relax)*(part>.5?sm(.079,.0,s):sm(.63,1.,s));
 float theta=TAU*float(gl_InstanceID)/3.;
 float rad=gl_InstanceID==0?.00478:.00112;
 vec3 torsion=(A*cos(theta+s*11.7)+B*sin(theta+s*11.7));
 if(gl_InstanceID>0)p+=torsion*(.0033+split*.00517);
 P=p+N*rad*(1.-.36*split);
 fibre=vec2(s*(part<.5?.042:length(eyelet-origin)),st.y);
 gl_Position=project(P);
}`;
const lastFS=`
in vec3 N,P,T;
in vec2 fibre;
void main(){
 if(P.z<-.0008)discard;
 vec3 n=normalize(N),v=normalize(eye-P);
 float band=fibre.y+fibre.x*6.45;
 float hair=cos(TAU*band*6.)*(1.-sm(.021,.104,fwidth(band)));
 vec3 L=normalize(vec3(-.34,.64,.883));
 vec3 c=vec3(.857,.083,.039)*(.61+.46*dot(n,L)+.12*hair);
 c+=vec3(.452,.217,.089)*pow(sat(dot(n,normalize(L+v))),14.);
 c+=.041*hash(gl_FragCoord.xy);
 C=vec4(c,focus(P));
}`;
const root=[33.5/56,39.5/95,0.];
function handoff(cam,dst,u,port){
 const dest=plus(dst.eye,scale(dst.dir,dst.fd));
 const aim=plus(cam.eye,scale(cam.dir,cam.fd));
 const [x,y,z,tx,ty,tz,angle,fov]=shots[4].travel([
   [0,...cam.eye,...aim,.105,36.2],
   [.33,1.37,-.836,port?4.56:2.17,.968,.426,.062,.146,34],
   [.58,.422,-.579,port?2.59:1.17,.67,.545,.06,.035,32],
   [.77,.137,-.416,port?2.927:1.36,.707,.549,.038,-.064,34],
   [1,...dst.eye,...dest,-.119+(port?.234:0),34.87]
 ],u);
 const arrive=phase(.734,.993,u);
 const tilt=Math.atan2(dot(dst.side,cross(unit(cross(dst.dir,[0,1,0])),dst.dir)),dot(dst.side,unit(cross(dst.dir,[0,1,0]))));
 const cen=lerp3(lerp3(cam.center,[.5,.524],phase(0,.433,u)),dst.center,phase(.568,1,u));
 return camera(lerp3([x,y,z],dst.eye,arrive),lerp3([tx,ty,tz],dest,arrive),fov,cen,mix(angle,tilt,arrive));
}
// The spacing of the teeth is a whole warp interval at working scale.
const onWarp=1/(56*.029),boatSize=.00478/silkSize.radius;
const contacts=[.176,.298,.397,.496,.618,.846];
// Local ends of the highlighted pick, its height on the draft, and the
// centre of the fork. On the last pick the right end is the cutting anchor.
const stages=[
 [.587,.646,-.422,35/56],
 [.587,.646,-.336,34/56],
 [.302,.873,-.087,35/56],
 [-.236,.018,.052,-6/56],
 [-.384,.221,.338,-5/56],
 [.554,root[0],root[1],18/56]
];
const layV=`
uniform vec2 bounds;
uniform vec3 marker;
uniform float fell,load,grade;
out vec3 N,P;
out vec2 dyeAt;
vec3 bent(float s){
 float x=mix(bounds.x,bounds.y,s);
 float loose=load*4.*s*(1.-s);
 float z=.0047+.0032*cos((56.*x-.5)*PI);
 // Turn the incoming end under the previous pick. The outgoing end
 // stays tangent to the last bend and shares a vertex with the live yarn.
 float dist=(bounds.y-bounds.x)*s;
 float bend=sm(.014,.0,dist);
 vec3 p=vec3(x-.0035*sin(PI*bend),fell+.002+loose*(.013+.012*sm(.0,.291,bounds.y-bounds.x))-.009*bend,
             z+loose*.0045-.014*bend-(1.-grade)*.028);
 vec3 end=vec3(bounds.y,fell+.002,.0047+.0032*cos((56.*bounds.y-.5)*PI)-(1.-grade)*.028);
 p+=(marker-end)*sm(.015,.0,bounds.y-x);
 return p;
}
void main(){
 vec3 p=bent(st.x);
 vec3 T=normalize(bent(st.x+.001)-bent(st.x-.001));
 vec3 U=normalize(cross(T,vec3(0.,0.,1.))),V=cross(U,T);
 N=U*cos(st.y*TAU)+V*sin(st.y*TAU);
 P=p+.00478*N;
 dyeAt=vec2(p.x,fell);
 gl_Position=project(P);
}`;
const layF=`
uniform sampler2D pattern;
uniform float grade;
in vec3 N,P;
in vec2 dyeAt;
void main(){
 vec3 base=texture(pattern,.5+dyeAt*vec2(1.,-1.)/vec2(7.04,4.4)).rgb;
 base=mix(base,vec3(.783,.129,.057),.86);
 vec3 v=normalize(eye-P),n=normalize(N),l=normalize(vec3(-.524,.735,.86));
 vec3 c=base*(.69+.53*dot(l,n));
 c+=vec3(.451,.247,.132)*pow(sat(dot(n,normalize(v+l))),14.);
 c+=.042*(hash(gl_FragCoord.xy)-.5);
 if(P.z<.0)discard;
 C=vec4(c,focus(P));
}`;
function rhythm(t,clear){
  const run=shots[4].travel;
  let index=0;
  while(index<contacts.length-1&&t>.5*(contacts[index]+contacts[index+1]))index++;
  const dt=t-contacts[index],period=dt<0?.052:.041;
  const press=phase(-period,0,dt)*phase(period,0,dt);
  const grade=phase(-.046,-.026,dt)*phase(.023,.004,dt);
  const load=1.-phase(-.037,0,dt);
  const [fell,x]=run([[0,-.422,.622],...stages.flatMap(([a,b,y,x],k)=>[[contacts[k]-.042,y,x],[contacts[k]+.017,y,x]]),[.909,.522,.391],[.978,1.065,.062],[1,1.108,.022]],t);
  const fore=run([[0,-.812,-.675],[.177,-.749,-.637],[.241,-.39,-.552],[.319,-.261,-.136],[.437,.126,-.023],[.5,.156,.341],[.608,.427,.494],[.707,.837,.633],[.84,1.,1.082],[.98,1.108,1.108]],t);
  const comb=[x,fell+.009+.14*(1.-press)+.124*phase(.857,1.,t)+.41*phase(.145,.073,t)+3.27*clear,
       .0006+.094*(1.-press)+.298*phase(.84,.988,t)+.32*clear];
  const [a,b]=stages[index];
  const marker=index===5?root:[b,fell+.002,.0047+.0032*cos((b*56.-.5)*PI)];
  // Keep the free end fixed to its own colour before and after the teeth hit.
  const pin=phase(-.049,-.046,dt)*phase(.031,.023,dt);
  return {press,load,grade,pin,marker,fell:fell+4.65*clear,bounds:[a,b],comb,fore:fore.map(a=>a+4.65*clear),combSize:onWarp,boatSize}
}
function paintingCam(r,t){
  const {ar,port,offset,detail}=r.s,wide=ar>1.25;
  const [tx,ty,vx,vy,vz,roll]=shots[4].travel([
    [0,.65,-.422,.141,-.247,.481,-.123],
    [.213,.563,-.351,-.367,-.602,.904,.046],
    [.303,.444,-.294,-.539,-.817,1.488,.079],
    [.429,.156,-.111,-.891,-1.692,2.115,.096],
    [.557,-.126,.047,-.856,-2.426,2.87,.062],
    [.713,.072,.217,.177,-2.534,3.166,-.057],
    [.803,.227,.294,.928,-2.013,2.71,-.027],
    [.859,.275,.327,1.094,-1.893,2.538,.022],
    [1,.0,.001,1.208,-2.846,4.214,.105]
  ],t);
  const target=[tx,ty,0],form=phase(.362,1.,t);
  const size=mix(max(1.,1.43/ar),port?max(1.2,1.329/ar):max(1.123,(wide?1.953:1.651)/ar),form);
  const v=plus([vx,vy,vz],[offset[0]*vz*.42,offset[1]*vz*.47,0]);
  const eye=plus(target,scale(v,size*(1.-.53*detail)));
  const src=camera(eye,target,36.2,port?[.504,.436]:[mix(.5,wide?.388:.50,form),mix(.479,wide?.498:.379,form)],roll);
  return r.pickStudy?.rig(src)||src;
}
function boats(t,fell,clear,beat=rhythm(t,clear)){
  const run=shots[4].travel;
  // The guide always stays on the free side of the last red end.
  // Pause on each colour boundary for the entire time the pick is visible.
  const [ax]=run([[0,2.155],[.079,1.592],[.104,.858],[.122,.646],
    ...stages.flatMap(([a,b],i)=>[[contacts[i]-.046,b],[contacts[i]+.023,b]]),
    [1,root[0]]],t);
  const [reach,y,z,rot]=run([
    [0,.406,-.599,.03,.115],
    [.079,.372,-.512,.041,.078],
    [.104,.313,-.426,.036,.084],
    [.13,.257,-.486,.028,.076],
    [.161,.307,-.505,.032,.123],
    [.193,.349,-.499,.042,.118],
    [.217,.279,-.451,.045,.057],
    [.251,.261,-.394,.061,-.034],
    [.289,.327,-.423,.043,.054],
    [.318,.289,-.402,.051,.153],
    [.363,.254,-.217,.064,.077],
    [.403,.329,-.184,.055,.092],
    [.452,.260,-.042,.059,.143],
    [.493,.354,-.028,.052,.178],
    [.542,.264,.087,.058,.204],
    [.579,.257,.179,.056,.134],
    [.621,.339,.248,.046,.104],
    [.683,.256,.313,.071,.096],
    [.726,.31,.34,.044,.102],
    [.795,.269,.409,.049,.127],
    [.838,.372,.338,.042,.17],
    [.856,.387,.36,.046,.178],
    [.909,.416,.541,.061,.169],
    [1,.534,.622,.093,.16]
  ],t);
  const x=ax+reach;
  const [bx,by]=run([[0,1.528,-.848],[.177,1.306,-.703],[.268,1.228,-.543],[.341,1.642,-.235],[.423,1.254,-.131],[.51,.979,.165],[.576,1.433,.246],[.661,1.062,.51],[.711,1.387,.626],[.771,1.899,.836],[.843,2.545,1.038],[.983,4.567,1.587]],t);
  const red=[x+.23*clear,y+3.84*clear,z+.42*clear];
  // Slide the two hulls past one another with room for both brass eyes.
  const dx=bx-x-.516;
  const bxClear=bx+.5*(sqrt(dx*dx+.093*.093)-dx);
  const blue=[bxClear+clear*4.91,by,.042+.03*sin(t*33.)**2];
  const q=phase(.631,.731,t);
  const settled=phase(.779,.84,t);
  const height=mix(min(.349,fell+.001),.389+.027*phase(.345,root[0],ax),q);
  const level=.0047+.0032*cos((ax*56.-.5)*PI);
  const joined=lerp3(lerp3([ax,height+.001,level-.007*(1.-beat.grade)],root,settled),beat.marker,beat.pin);
  // On arrival the short end is tucked into the shuttle. The brass eye
  // enters first. Pay out the thread as it catches the edge of the post.
  const tucked=plus(red,[-.815*boatSize*cos(rot),-.815*boatSize*sin(rot),.08*boatSize]);
  const origin=lerp3(tucked,joined,phase(.113,.13,t));
  const edge=[bxClear+.094,min(beat.fore[1]-.024,by+.07),-.003];
  return {red,blue,rot,origin,edge}
}
shots[7]={boat,shuttleFS,root,contacts,boatSize,cloth,paintingCam,rhythm,boats,needs:['close','sketch','silk'],blur:8.5,paint(r,t,trim=null){
  if(t>1){t=1;r.s.motion=1}
  const trip=trim?.trip||0,clear=phase(.14,.819,trip),rim=trim?.matchRim||0;
  const src=paintingCam(r,t);
  const cam=trip>=1?trim.cam:trim?handoff(src,trim.cam,trip,r.s.port):src;
  const hinge=trim?.hinge||[4,5,1];
  const pattern=rhythm(t,clear);
  const {comb,press,fell,grade}=pattern;
  const {red,blue,origin,rot,edge}=boats(t,fell,clear,pattern);
  const set={...cam,...pattern,settled:r.pickStudy?.settled??1,draft:'sketch',pattern:'close',big:'silk',red,blue,origin,edge,
    trip,anchor:root,hinge,open:trim?.open||0,axis:trim?.axis||0,matchRim:rim};
  if(r.pickStudy)r.pickStudy.rows(cam,set);
  else r.flat('packing',cloth,set);
  if(t<.066&&r.pickStudy)return cam;
  if(grade>0.)r.grid('loose-pick',layV,layF,set,162,12,1);
  if(trip<.97)model(r,'reed',beater,{...cam,base:comb,rotation:[.212+press*.054,0,.012*(1.-press)],sz:[onWarp,onWarp,onWarp]});
  const relax=trim?.drop||0;
  for(let i=0;i<2;i++){
    const pos=i?blue:red,sgn=i?1:-1,shade=i?0x107774:0xcb2917;
    const heading=i?-.25:rot,size=boatSize;
    const dest=plus(pos,[sgn*silkSize.bore*cos(heading)*size,sgn*silkSize.bore*sin(heading)*size,silkSize.eyeHeight*size]);
    if(trip<.97)model(r,'shuttle'+i,m=>boat(m,shade),{...cam,base:pos,rotation:[0,0,heading],sz:[size,size,size]},shuttleFS,'shuttle');
    if(i){
      if(trip<.97)r.grid('tail',tailVS,tailFS,{...cam,begin:edge,terminal:dest,sgn,shade:hex(shade)},64,8);
      continue;
    }
    this.trace={cam,origin,eyelet:dest,hinge,trip,relax,pattern};
    for(let part=0;part<2;part++){
      if(part&&relax>=1)continue;
      r.grid('last-pick',lastVS,lastFS,{...cam,origin,eyelet:dest,relax,part,drawn:clear,raised:phase(.869,.953,t)},part?137:36,12,relax>0?4:1);
    }
  }
  return cam;
}};
})();

