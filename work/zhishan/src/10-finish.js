// Three inserts, evaluated from shot time. All dimensions are explanatory.
// Keep the shuttle hull, painting and woven shader identical to the adjacent shots.
(()=>{
function setCam(r,aim,vector,span,roll=0){
 const {ar,port,offset,detail}=r.s;
 const center=ar<=1.25?[.501,port?.384:.394]:[mix(.624,.658,phase(1.,1.5,ar)),.498];
 const orbit=plus(vector,[offset[0]*.44,offset[1]*.41,0]);
 const eye=plus(aim,scale(unit(orbit),span*1.592*(1.-detail*.47)));
 return camera(eye,aim,34.87,center,roll)
}
const desk=camGL+`
vec2 plane(vec2 st,float z){
 vec3 ray=normalize(dir+(st.x*side-st.y*up)*2./lens);
 return eye.xy-ray.xy*((eye.z-z)/ray.z);
}
float seg(vec2 p,vec2 v){
 return length(p-v*sat(dot(p,v)/dot(v,v)));
}
float boxDist(vec2 p,vec2 h){
 vec2 d=abs(p)-h;
 return length(max(d,0.))+min(0.,max(d.x,d.y));
}
vec3 bench(vec2 p){
 vec2 f=turn(-.19)*p;
 float muck=fbm(f*vec2(1.75,4.3));
 float grain=noise(vec2(f.x*21.,f.y*287.+muck*17.));
 vec3 c=mix(vec3(.023,.039,.045),vec3(.113,.238,.213),.81*muck+.19*grain);
 c+=vec3(.291,.24,.124)*exp(-4.*dot(p-vec2(-.216,.108),p-vec2(-.216,.108)));
 c*=1.-.29*dot(uv-.5,uv-.5);
 return c;
}
vec3 film(vec3 c){
 float g=hash(gl_FragCoord.xy)-.5;
 return c*(1.-.46*(1.-port)*sm(.39,.0,uv.x))+.017*g;
}`;
const station=desk+slackGL+`
uniform vec3 tube,threadEye,dockAt;
uniform float contact;
// Occlusion spreads and fades as the loop lifts off the work surface.
// Evaluate only the portion over the table and close to the silk.
float benchShadow(vec2 p){
  if(contact<=0.||threadEye.x>-14.8||p.y>-.02||p.y< -1.54||p.x< -1.77)return 0.;
  float h=sm(12.88,16.55,abs(threadEye.x)),drape=sm(15.78,16.56,abs(threadEye.x));
  vec3 A=looseCurve(.17,packedCorner,threadEye,-1.,h,drape)-dockAt;
  vec2 slope=vec2(.217,-.505);
  float shade=0.;
  for(int j=1;j<=18;j++){
    vec3 B=looseCurve(.17+.044*float(j),packedCorner,threadEye,-1.,h,drape)-dockAt;
    vec2 d=B.xy-A.xy+slope*(B.z-A.z);
    vec2 v=p-A.xy-slope*A.z;
    float u=sat(dot(v,d)/max(dot(d,d),.000001));
    float z=mix(A.z,B.z,u);
    float halo=.016+.35*z;
    shade=max(shade,(1.-sm(.0,halo*1.55,length(v-u*d)))*sm(.207,.006,z));
    A=B;
  }
  return .53*shade*contact*sm(14.80,15.48,abs(threadEye.x));
}
uniform float rollOut,daylight;
void main(){
 vec2 st=ortho(uv,center);
 vec2 p=plane(st,0.);
 vec3 ray=normalize(dir+(st.x*side-st.y*up)*2./lens);
 float lip=2.23+8.*sm(1.,.0,rollOut);
 if(rollOut>.0&&(p.x>lip||ray.z>-.0001))discard;
 vec3 c=bench(p);
 // An inset work surface with a double gold fillet.
 vec2 local=turn(.046)*p;
 float edge=boxDist(local,vec2(1.138,.479));
 vec3 oak=vec3(.25,.123,.062)*(.54+.67*fbm(local*vec2(3.9,71.)));
 c=mix(c,oak,sm(-.012,.001,edge)*sm(.089,.054,edge));
 c+=vec3(.61,.373,.093)*(sm(.004,.0,abs(edge-.017))+.65*sm(.003,.0,abs(edge-.033)));
 float shadow=seg(p+vec2(.638,.042),vec2(1.331,.0));
 c*=1.-.63*sm(.271,.07,shadow)*(1.-sm(.0,.73,rollOut));
 vec2 q=p-tube.xy-vec2(.217,-.505)*tube.z;
 c*=1.-(.67-.77*tube.z)*sm(.102+tube.z*.51,.018,seg(q+vec2(.45,.0),vec2(.90,.0)))*(1.-sm(.0,.78,rollOut));
 if(rollOut>.0){
   float a=lip-p.x;
   c=mix(c,vec3(.213,.081,.024)*(.83+.25*noise(p*vec2(192.,5.))),sm(.116,.102,a));
   c+=vec3(.72,.537,.288)*sm(.018,.004,abs(a-.082));
   c*=.57+.43*sm(.0,.047,a);
 }
 vec2 pp=vec2(.025,.055);
 float carve=abs(length((p-pp)*vec2(1.,2.2))-.904);
 c+=vec3(.083,.061,.016)*sm(.007,.0,carve);
 c*=1.-benchShadow(p);
 float window=sm(.49,.0,abs(p.x+.317*p.y-.91*sin(wall*.29)));
 c+=vec3(.011,.013,.009)*window*sm(1.09,.0,abs(p.y));
 if(daylight>.0){
   // Above the desk the long window is seen obliquely, out of focus.
   float h=ray.y>0.?ray.z/max(.31,ray.y):-.4;
   float x=ray.x+.073*eye.x;
   float bar=pow(.5+.5*cos(x*26.+.4),3.);
   float pane=pow(.5+.5*sin(x*10.),2.);
   float fog=sm(-.26,.008,h);
   float gleam=exp(-3.15*abs(x+.34))*(.609+.29*pane-.163*bar);
   vec3 farWall=vec3(.042,.081,.08)+vec3(.717,.521,.31)*gleam;
   float halo=exp(-3.47*length(vec2(x+.061,1.41*(h-.16))));
   farWall+=vec3(.255,.184,.095)*halo;
   farWall+=vec3(.105,.157,.145)*sm(-.3,.69,x)*(.9-.42*bar+.11*sin(17.*h));
   farWall*=.482+.518*sm(-.076,.136,h);
   c=mix(c,farWall,fog*daylight);
 }
 C=vec4(film(c),.76);
}`;
// A wound outer layer. The radius of the tube is also used for the line
// through the bore, the free lead and the packed pick. A material point
// on the tube has fixed turn number x and rotates with the spindle.
const coilV=`
out vec3 P,N,T,radial;
out vec2 winding;
uniform vec3 tube;
uniform float feed,theta,bed;
const float lengthX=${silkSize.span},count=${silkSize.turns.toFixed(1)},yarnR=${silkSize.radius};
vec3 centre(float f){
 float a=TAU*count*f+theta;
 float x=lengthX*(.5-f);
 float r=.031+.020*sm(.44,.16,abs(x))+yarnR;
 return vec3(x,-sin(a)*r,cos(a)*r);
}
void main(){
 float f=st.x*feed;
 vec3 mid=centre(f);
 if(bed>.5){
   float r=length(mid.yz)-.0027;
   radial=N=vec3(.0,-sin(TAU*st.y),cos(TAU*st.y));
   P=tube+vec3(mid.x,0.,0.)+radial*r;
   T=vec3(.0,-cos(TAU*st.y),-sin(TAU*st.y));
   winding=vec2(f*count,.246);gl_Position=project(P);return;
 }
 T=normalize(centre(f+.00003)-centre(f-.00003));
 vec3 B=normalize(cross(T,vec3(1,0,0))),A=cross(B,T);
 N=B*cos(TAU*st.y)+A*sin(TAU*st.y);
 radial=normalize(vec3(.0,mid.yz));
 P=tube+mid+yarnR*N;
 winding=vec2(f*count,st.y);
 gl_Position=project(P);
}`;
const coilF=`
in vec3 P,N,T,radial;
in vec2 winding;
uniform float jade,bed;
void main(){
 vec3 n=normalize(N),v=normalize(eye-P),t=normalize(T);
 vec3 l=normalize(vec3(-.215,.656+.093*sin(wall*.67),.853));
 vec3 rad=normalize(radial);
 float turn=winding.x,phi=winding.y;
 float u=phi*18.+turn*3.1;
 float nap=sin(TAU*u)*(1.-sm(.11,.48,fwidth(u)));
 float fuzz=noise(vec2(turn*4.,phi*32.));
 // Soft contact between neighbouring turns. A broad silk reflection
 // spans the bobbin, crossed by much smaller highlights along the ply.
 float cv=pow(sat(dot(n,rad)),.26);
 float thread=phi*6.-turn*1.21;
 float stria=cos(TAU*thread)*(1.-sm(.11,.56,fwidth(thread)));
 float thread2=phi*23.+.81*turn;
 float wisp=sin(TAU*thread2)*(1.-sm(.06,.51,fwidth(thread2)));
 vec3 tangent=normalize(cross(t,n));
 n=normalize(mix(n,rad,.46)+tangent*(.082*stria+.168*wisp+.136*(fuzz-.5)));
 float light=.54+.197*dot(rad,l)+.203*dot(n,l)+.051*nap+.076*stria+.129*wisp+.093*fuzz;
 vec3 base=mix(vec3(.806,.084,.041),vec3(.037,.47,.428),jade);
 vec3 c=base*light*(.752+.248*cv);
 vec3 mid=normalize(l+v);
 float strip=pow(sat(1.-abs(dot(t,mid))),6.);
 float high=pow(sat(dot(n,mid)),19.);
 vec3 warm=mix(vec3(.995,.637,.345),vec3(.477,.939,.763),jade);
 c+=warm*(.177*high+.248*strip*cv+.04*pow(sat(1.-abs(dot(n,v))),3.)*cv);
 float reflected=pow(sat(dot(rad,normalize(v+vec3(.27,.597,.61)))),15.);
 c+=warm*reflected*.113*(.36+cv*.59+.15*stria);
 c*=1.-bed*.34;
 c+=.056*base*exp(-28.*pow(abs(turn*.04-.5-.39*sin(.49*wall)),2.))*sat(n.z);
 c*=.62+.38*sm(-.22,.73,rad.z);
 C=vec4(c,focus(P));
}`;
function spindle(m){
 silkSize.shaft(m,0);
 for(const s of [-1,1]){
   m.rod([s*.542,0,0],[s*.569,0,0],.032,0x6e2d14,0,32);
   m.ring([s*.531,0,0],[1,0,0],.031,.003,0xe5aa49,1,28);
   m.rod([s*.58,0,0],[s*.584,0,0],.016,0x2f1912,0,24);
 }
}
function loaded(r,cam,feed=1,theta=-TAU*silkSize.turns*feed,tube=[0,0,.108],start=plus(tube,silkSize.helix(1,feed)),end=silkSize.eye,dock=1,loose=true,jade=false){
 model(r,'empty-shuttle',m=>shots[7].boat(m),{...cam,base:[0,0,.1]},shots[7].shuttleFS,'shuttle');
 model(r,'tube',spindle,{...cam,base:tube,rotation:[theta,0,0]});
 const layer={...cam,tube,feed,theta,jade:jade?1:0,bed:1};
 r.grid('coil',coilV,coilF,layer,72,20);
 r.grid('coil',coilV,coilF,{...layer,bed:0},r.s.eco?600:900,r.s.eco?8:14);
 if(loose&&jade){
   r.grid('blue-feed',carryVS,carryFS.replace('vec4(c,focus(P))','vec4(c.g*.4,c.r*.62,c.r*.586,focus(P))'),{...cam,start,end,rad:silkSize.radius,split:.142,lift:1,ink:0,sag:0},104,12,1);
 }else if(loose)pickUp(r,cam,start,end,silkSize.radius,.142,1.,0,.15*(1.-dock));
}
// The take-up is compressed along with the expanded teaching diagram.
// Rewinding and manual seeks derive twist from the same working pick.
function serving(r,cam,pick,jade=false){
 const amount=clamp((pick[0]+55.)/111.);
 const feed=1.-.264*amount;
 loaded(r,cam,feed,undefined,undefined,undefined,undefined,1,true,jade)
}
// On a phone the supply arc needs the diagonal of the frame.
function bankAt(t,ar){
 return mix(-.372,.214,phase(.184,.934,t))-.77*phase(1.31,.67,ar);
}
shots[15]={needs:[],blur:6,loaded,serving,bankAt,paint(r,t){
 const {ar,port}=r.s;
 const feed=mix(.033,1.,phase(.429,.774,t)),dock=phase(.747,.913,t);
 const theta=-TAU*silkSize.turns*feed;
 const tube=[0,.14*(1.-dock),.108+.327*(1.-dock)];
 const pan=phase(.184,.934,t);
 const span=mix(port?2.022/ar:max(1.207,2.971/ar),port?2.34/ar:max(1.266,3.16/ar),pan)*(1.-.047*phase(1,2,t));
 const aim=[mix(.044,port?-.112:.019,pan),tube[1]*.76,tube[2]-.018];
 let cam=setCam(r,aim,[mix(.165,-.072,pan),mix(-.884,-.432,pan),1.],span,bankAt(t,ar));
 cam.center[1]-=.102*phase(1.31,.67,ar);
 const start=plus(tube,silkSize.helix(1,feed));
 const end=silkSize.eye;
 const voyage=r.atPavilion&&r.atPavilion(cam,tube,start,end);
 if(voyage)cam=voyage.camera;
 this.cam=cam;this.tube=tube;this.start=start;this.end=end;
 const rest=shots[6].action(0).red,dockAt=rest.base;
 if(r.castOff){
   const trip=r.castOff(cam);
   cam=trip.boat;
   if(trip.desk)r.flat('threading',station,{...trip.desk,tube,dockAt,threadEye:trip.threadEye,contact:1,rollOut:trip.raise,daylight:0})
   trip.carry();
 }else r.flat('threading',station,{...cam,tube,dockAt,threadEye:rest.eye,contact:voyage?voyage.contact:1,rollOut:0,daylight:voyage?voyage.day:0});
 if(voyage)voyage.draw();
 loaded(r,cam,feed,theta,tube,start,end,dock,true);
 if(!r.castOff&&!voyage)shots[6].benchLead(r,cam);
}};


// The pivot travels in the same cloth coordinates as the last shuttle.
function blade(m,s){
 // Local x axis runs along the inside cutting edge. A raised spine gives
 // the blade a bevel and avoids using a flat sprite at grazing angles.
 const brass=0xc38638,ebony=0x351b17,steel=0xa7aea8;
 const section=[[0,.001],[.215,.011],[.898,.013],[1,.01],[1,0],[0,0]];
 m.surface(44,5,(u,v)=>{
   let a=v*5,i=min(4,floor(a)),[y,z]=lerp3(section[i],section[i+1],a-i);
   let f=sin(PI*(u*.824+.003))**.748;
   return [mix(-.556,.031,u),s*y*.077*f,s*z]
 },steel,7,[2.,1.]);
 m.rope(u=>[-.55+.534*u,(.012+.001*cos(u*8.))*s,.0121*s],.0017,0xedddbe,1,26,6);
 const arm=u=>[.388*u,-s*(.005+.086*phase(.16,.99,u)),.015*s+.027*u];
 m.rope(arm,u=>.026-.007*sin(PI*u),brass,1,38,12);
 m.rope(u=>arm(.24+.414*u),.021,ebony,0,19,13);
 const rim=(u,r=1.)=>[.541+.186*r*cos(TAU*u),-s*.158+r*.122*sin(TAU*u),.015*s+.027+.016*cos(TAU*u)];
 m.rope(u=>rim(u),.026,ebony,0,78,17);
 m.rope(u=>rim(u,.878),.009,brass,1,78,10);
 m.rope(u=>plus(rim(u),[0,0,.025]),.0039,brass,1,75,6);
 m.rod([0,0,.001*s],[0,0,.028*s],.062,0x5d421f,1,41);
}
const gleam=solidFS.replace('C=vec4(varnish(P,n,v,coord,M.rgb,M.w,shade),focus(P));',`
 vec3 c=varnish(P,n,v,coord,M.rgb,M.w,shade);
 if(M.w>6.5){
   vec3 h=reflect(-v,n);
   float band=.5+.5*cos(21.*h.x+12.*h.y+4.*P.x+P.y*6.);
   c=vec3(.311,.344,.361)+vec3(.478,.461,.419)*band+vec3(.116,.111,.092)*noise(vec2(coord.x*18.,coord.y*224.));
   c+=vec3(.27,.288,.21)*sm(.174,.043,coord.y);
   c*=.73+.27*sm(.982,.62,coord.y);
 }else c=min(vec3(.978,.864,.626),c);
 C=vec4(c,focus(P));
`);
function rivet(m){
 m.rod([0,0,-.028],[0,0,.041],.039,0xe4ae57,1,36);
 m.ell([0,0,.044],[.033,.033,.017],0xce8d37,1,26);
 m.box([-.021,0,.058],[.021,0,.058],.006,.008,0x432710,0);
}
shots[16]={needs:['close','silk','sketch'],blur:7,paint(r,t){
 const {ar,port}=r.s;
 const k=phase(.12,.941,t),inward=phase(.238,.436,t),away=phase(.563,.902,t);
 const cut=phase(.392,.514,t),drop=phase(.514,.778,t);
 const axis=.346+.116*(1.-inward)+.172*away;
 const open=.235*(1.-cut)+.135*away;
 const root=shots[7].root,trip=r.toScissors??1;
 const shift=1.-phase(.549,.96,trip);
 const hinge=plus(root,[.395*cos(axis)+.255*(1.-inward)+.122*away+shift*2.54,.395*sin(axis)-.051*(1.-inward)+.174*away+shift*1.38,.042+.106*(1.-inward)+.087*away+shift*.62]);
 const pinch=phase(.334,.487,t)*phase(.796,.528,t);
 const span=mix(port?1.677/ar:max(1.138,2.357/ar),port?1.941/ar:max(1.38,2.819/ar),k)*(1.-.264*pinch-.068*phase(1.,2.,t));
 const cam=setCam(r,plus(root,[mix(.278,.217,k)+.101*(1.-inward)-.141*pinch,mix(.114,.144,k)-.071*pinch,.035]),[mix(-.221,.09,k),mix(-.918,-.469,k),1.],span,mix(-.123,.078,k)+(port?.234:0));
 if(r.lastMove){
   r.lastMove.rig(cam);
   hinge[0]+=2.61*r.lastMove.clear;
   hinge[1]+=.687*r.lastMove.clear;
   hinge[2]+=.159*r.lastMove.clear;
 }
 cam.center[0]-=pinch*.07*(1.-port);
 const saved=r.s.motion;r.s.motion=1;
 const actual=shots[7].paint(r,1,{cam,hinge,open,axis,trip,drop,matchRim:r.lastMove?.matchRim||0});
 r.s.motion=saved;
 for(const side of [-1,1]){
   model(r,'shears'+side,m=>blade(m,side),{...actual,base:hinge,rotation:[0,0,axis-side*open]},gleam,'steel');
 }
 model(r,'snip-pin',rivet,{...actual,base:hinge,rotation:[0,0,axis-open]},gleam,'steel');
 this.trace={open,axis,hinge,drop,cam:actual};
}};

// Flat mounting before the scroll reprise. Build the backing, silk and four
// mitred mouldings at separate depths. Their shadow moves with the rail.
const mounts=desk+wovenGL+`
uniform sampler2D art;
uniform vec2 halfArt;
uniform float paper,sides,crossbar,upright;
void main(){
 vec2 f=ortho(uv,center);
 vec2 p=plane(f,-.158);
 vec2 h=halfArt+vec2(.186,.214);
 vec3 c=bench(p*vec2(.58,.69));
 float d=boxDist(p-vec2(.065,-.09),h+.134);
 c*=.286+.714*sm(-.096,.189,d);
 vec2 q=plane(f,0.);
 float edge=boxDist(q,h+.074);
 vec2 mat=turn(.785398)*q;
 float aa=fwidth(mat.x)*26.;
 float brocade=cos(mat.x*26.*TAU)*cos(mat.y*26.*TAU)*(1.-sm(.088,.46,aa));
 float pat=abs(fract((mat.x+mat.y)*3.7)-.5);
 vec3 mount=mix(vec3(.584,.342,.169),vec3(1.,.921,.701),.663+.289*noise(mat*11.4)+.067*brocade-.123*sm(.045,.002,pat));
 mount*=.73+.27*sm(.0,-.067,edge);
 float lip=boxDist(q,halfArt);
 mount*=1.-.42*sm(.023,.003,abs(lip-.062));
 mount+=vec3(.231,.164,.061)*sm(.004,.001,abs(lip-.057));
 mount*=1.-.285*sm(.067,.0,abs(lip-paper*.15))*sm(.32,.05,paper);
 vec2 img=plane(f,.009+paper*.246);
 vec2 tc=.5+img*vec2(.5,-.5)/halfArt;
 tc.x=mix(tc.x,.651+(tc.x-.5)*.35,upright);
 vec3 cloth=woven(texture(art,tc).rgb,img,112.);
 cloth*=vec3(.983,.959,.924);
 float inside=boxDist(img,halfArt);
 c=mix(c,mount,sm(.003,-.003,edge));
 c=mix(c,cloth,sm(.003,-.003,inside));
 c*=1.-.275*sm(.012,.0,abs(inside));
 vec2 g=abs(q-vec2(.062,-.053))-h-vec2(sides,crossbar);
 c*=1.-.625*sm(.242,.026,abs(g.x-.082))*sm(.285,.137,g.y+crossbar);
 c*=1.-.591*sm(.226,.018,abs(g.y-.071))*sm(.301,.088,g.x+sides);
 c*=1.-.27*sm(.652,1.,uv.y)*port;
 C=vec4(film(c),.5+(focus(vec3(p,0.))-.5)*.67);
}`;
function rail(m,h,v,s){
 const k=v?1:0;
 const p=(x,d,z)=>v?[s*(h[0]+d),x,z]:[x,s*(h[1]+d),z];
 const section=[[.0,-.123],[.0,.063],[.009,.085],[.018,.091],[.047,.113],[.069,.141],[.083,.164],[.101,.172],[.117,.168],[.132,.144],[.141,.138],[.151,.153],[.164,.154],[.176,.133],[.176,-.146],[.0,-.146],[.0,-.123]];
 m.surface(16,20,(u,t)=>{
   const f=u*16,i=min(15,floor(f)),[d,z]=lerp3(section[i],section[i+1],f-i);
   return p((t*2.-1.)*(h[k]+d-.00053),d,z)
 },0x8a3d1a,0,[1,h[k]*2]);
 for(const sign of [-1,1]){
   m.surface(16,1,(u,t)=>{
     const f=u*16,i=min(15,floor(f)),[d,z]=lerp3(section[i],section[i+1],f-i);
     const q=mix(.085,d,t);
     return p(sign*(h[k]+q-.00053),q,mix(-.014,z,t));
   },0x552713,6);
 }
 // Pairs of fine inlaid brass pins mark the assembly ends.
 for(let sign of [-1,1]){
   for(let delta of [.086,.161]){
     m.ell(p(sign*(h[k]-delta),.098,.17),[.015,.015,.006],0xd5a04a,1,15);
   }
 }
}
const finishRail=solidFS.replace('C=vec4(varnish(P,n,v,coord,M.rgb,M.w,shade),focus(P));',`
 vec3 c=varnish(P,n,v,coord,M.rgb,M.w,shade);
 if(M.w<.5){
   // The gilt edge is inlaid in the profile, so it never intersects the wood.
   float x=coord.x*16.;
   float aa=min(2.6,fwidth(x)*.53);
   float d=min(abs(x-3.06),abs(x-11.2));
   float fillet=sm(.22+aa,.05-aa,d)*min(1.,.37/max(.01,aa));
   c=mix(c,vec3(.91,.655,.316)*(.78+.25*sat(n.z)),fillet);
   c+=vec3(.061,.034,.013)*sm(1.,.02,d);
   c*=1.-.24*sm(.43+aa,.0,abs(x-4.8));
 }
 C=vec4(min(c,vec3(.928,.728,.499)),focus(P));`);
shots[17]={needs:['silk'],blur:5,paint(r,t){
 const {ar,port}=r.s;
 const halfArt=port?[.843,1.384]:[1.64,.9225];
 const h=plus(halfArt,[.186,.214]);
 const paper=1.-phase(.071,.451,t);
 const sides=.509*(1.-phase(.317,.736,t)),crossbar=.634*(1.-phase(.452,.834,t));
 const k=phase(.027,.752,t),exit=phase(1.,2.,t);
 const target=lerp3([-.66*h[0],-.571*h[1],.105],[.045,.012,.038],phase(.02,.603,t));
 const span=mix(port?2.188/ar:1.996,port?max(6.748,3.13/ar):max(4.266,(ar<=1.25?5.762:7.68)/ar),k)*(1.-.069*exit);
 const cam=setCam(r,target,[mix(-.73,.373,k),mix(-1.28,-.417,k),1.],span,mix(-.254,.102,k));
 if(r.lastMove)r.lastMove.rig(cam,.009+paper*.246);
 r.flat('mounts',mounts,{...cam,halfArt,paper,sides,crossbar,upright:port,art:'silk'});
 for(const v of [0,1])for(const s of [-1,1]){
   const base=v?[s*sides,0,0]:[0,s*crossbar,0];
   model(r,'rail-'+port+'-'+v+'-'+s,m=>rail(m,h,v,s),{...cam,base},finishRail,'wood-rails');
 }
}};
})();
