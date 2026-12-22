// Two shuttles, two separate wefts. Local X follows the carved rail. Z is
// normal to the cloth. A single clock drives the shed, picks and brass eyes.
// From the pavilion to the far selvedge, the return to the bench is the
// same length of silk. In the winding room E is fixed in the actual eye.
const benchSeam=.796,layBack=.202,raisedEdge=.061+.402*(1.58-.736);
const firstWarp=(55*.228+raisedEdge-layBack).toFixed(6);
const slackGL=`
const vec3 packedCorner=vec3(-12.601,.658,-.0335);
vec3 cubicLead(vec3 a,vec3 b,vec3 c,vec3 d,float f){
  float g=1.-f;
  return a*g*g*g+3.*b*f*g*g+3.*c*f*f*g+d*f*f*f;
}
vec3 looseCurve(float f,vec3 A,vec3 E,float mir,float h,float drape){
  vec3 low=E+vec3((.22+.315*h+.065*drape)*mir,-(.602+.215*h+.253*drape),0.);
  low.z=mix(.052,-.192,h);
  vec3 v=vec3(-mir*(.093+.051*h),-.254-.148*h-.057*drape,0.);
  return f>.63?cubicLead(E,E+vec3(mir*(.142+.16*h),0.,0.),low-v*(.37/.63),low,(1.-f)/.37):
             cubicLead(A,A+vec3(mir*(.38+.71*h),.0,.0),low+v,low,f/.63);
}`;
(()=>{
const vs=`
out vec3 P,N,T;
out vec4 uvw;
flat out int kind;
uniform int threadKind;
uniform vec4 scarlet,jade; // course, first beat, return beat, shed opening
uniform vec3 eyeRed,eyeBlue;
uniform vec4 nearRed,nearBlue;
// One radius from the bobbin through the eye to every packed pick.
const float pitch=.228,rad=.0335,dy=.036,lip=.061,threadR=${silkSize.radius};
float incline(float y){
 float p=max(0.,y-.736);
 return p<.91?p:.91+.296*(1.-exp((.91-p)/.296));
}
float fan(float y){return .402*incline(y);}
vec3 laid(float u,float row,float mir,vec4 pick){
  float phi=sat(u)*PI;
  float k=max(0.,max(-u,u-1.));
  float x=lip+pitch*k-rad*sin(phi);
  float y=.73+dy*(sm(.0,1.,u)-1.-2.*row);
  float z=mir*rad*cos(phi)*cos(PI*k);
  if(row<.5){
    // The return leg fans out as the eye travels. Once the eye is
    // through, a shallow sweep settles over several successive ends.
    float span=2.13+6.45*sm(1.,21.,pick.x);
    float air=mix(1.-pick.y,(1.-pick.z)*sm(1.,1.+span,u),sm(0.,1.,u));
    y+=air*mix(.886,.85,sm(.0,1.,u));
    z*=1.-sm(.10,.79,air);
  }
  return vec3((x+fan(y)*(1.-pick.z))*mir,y,z);
}
float wavy(float y,float n,vec4 pick){
  return pick.w*incline(y)*cos(n*PI)+.009*sin(n*9.2)*sm(1.9,4.,y);
}
${slackGL}
// Until the trailing eye enters the shed, one strand runs from the last
// packed edge, down onto the bench and through the brass guide. Its
// subdivision between edge and lead is invisible and travels with the silk.
const float seam=${benchSeam};
float reserve(vec4 pick,vec3 E){
  return pick.x<=-55.?sm(${firstWarp},14.75,abs(E.x)):0.;
}
vec3 bight(float f,vec4 pick,float mir,vec3 E){
  vec3 A=laid(56.,1.,mir,pick);
  float h=sm(12.88,16.55,abs(E.x));
  float drape=sm(15.78,16.56,abs(E.x));
  return looseCurve(f,A,E,mir,h,drape);
}
// Keep the bend on the outside of the moving eye until a warp can
// support it. Both sides of the split share this offset and tangent.
float overhang(vec4 pick,vec3 E){
  return pick.x<=-55.?max(0.,abs(E.x)-${firstWarp}):0.;
}
vec3 weft(float u,float row,float mir,vec4 pick){
  vec3 p=laid(u,row,mir,pick);
  vec3 E=mir<0.?eyeRed:eyeBlue;
  if(row<.5&&u<=-55.&&pick.x<=-55.){
    p.x+=mir*overhang(pick,E);
    p=mix(p,bight(seam,pick,mir,E),reserve(pick,E));
  }
  return p;
}
vec3 selvedge(float f,float row,vec4 pick,float mir){
  vec3 A=laid(56.,row+1.,mir,pick),B=laid(-55.,row,mir,pick);
  float h=sm(0.,1.,f),y=mix(A.y,B.y,h);
  float b=.041+.255*sm(.0,.64,B.y-.694);
  float z=mix(mir*rad*cos(PI*f),B.z,sm(.65,1.,f));
  vec3 p=vec3(A.x+mir*(fan(y)*(1.-pick.z)+b*sin(PI*f)),y,z);
  vec3 E=mir<0.?eyeRed:eyeBlue;
  if(row<.5&&pick.x<=-55.){
    p.x+=mir*overhang(pick,E)*h;
    p=mix(p,bight(f*seam,pick,mir,E),reserve(pick,E));
  }
  return p;
}
vec3 lead(float s,vec4 pick,float mir,vec3 E){
  float u=pick.x;
  vec3 start=laid(u,0.,mir,pick);
  vec3 tan0=normalize(laid(u+.002,0.,mir,pick)-laid(u-.002,0.,mir,pick));
  start.x+=mir*overhang(pick,E);
  float reach=length(start-E);
  float easing=sm(-1.13,-.01,u)*sm(2.13,1.01,u);
  float around=sm(-.16,-.012,u)*sm(.51,.18,u);
  vec3 head=start+tan0*min(.33*reach,mix(.117,.021+.039*around,easing));
  // During the turn the eye is in the slit. Keep the slack on this
  // colour's side until the next set of warp threads has lifted.
  float pull=sm(-.46,-.02,u)*sm(1.46,1.02,u);
  vec3 tail=mix(start,E,.76);
  tail.x=mix(tail.x,mir*.033,pull);tail.y-=.021*pull;
  tail.z=mix(tail.z,start.z,.84*around);
  float theta=mir<0.?nearRed.w:nearBlue.w;
  vec3 axial=vec3(-cos(theta),-sin(theta),0.);
  float bent=sm(.7,-.37,dot(normalize(start-E),axial));
  float arm=clamp(.31*reach,.039,.132)+.114*bent;
  float slit=sm(-1.35,-.55,u)*sm(2.35,1.55,u)*sm(.02,.86,pick.y);
  tail=mix(tail,E+arm*axial,mix(1.,sm(.61,.99,s),slit));
  vec3 work=cubicLead(start,head,tail,E,s);
  if(u<=-55.)work=mix(work,bight(mix(seam,1.,s),pick,mir,E),reserve(pick,E));
  return work;
}
void main(){
  int i=gl_InstanceID;
  float a=TAU*st.y,s=sin(a),c=cos(a);
  float mir=i%2==0?-1.:1.;
  vec4 pick=mir<0.?scarlet:jade;
  vec3 O,U,V;
  float r;
  kind=i%2+1;
  if(threadKind==0||threadKind==3){
    float row=float(i/2)+(threadKind==3?1.:0.);
    float u=st.x*111.-55.;
    if(row<.5)u=min(u,pick.x);
    O=weft(u,row,mir,pick);
    T=normalize(laid(u+.004,row,mir,pick)-laid(u-.004,row,mir,pick));
    U=normalize(cross(vec3(0,1,0),T));V=cross(T,U);
    r=threadR;
    uvw=vec4(u,st.y,row,mir);
  }else if(threadKind==4){
    float row=float(i/2);
    O=selvedge(st.x,row,pick,mir);
    T=normalize(selvedge(st.x+.001,row,pick,mir)-selvedge(st.x-.001,row,pick,mir));
    U=normalize(cross(vec3(.16*mir,.67,1.),T));V=cross(T,U);
    r=threadR;
    uvw=vec4(-56.+st.x,st.y,row+1.-st.x,mir);
  }else if(threadKind==2){
    vec3 E=mir<0.?eyeRed:eyeBlue;
    float u=st.x;
    O=lead(u,pick,mir,E);
    T=normalize(lead(u+.002,pick,mir,E)-lead(u-.002,pick,mir,E));
    vec3 face=normalize(vec3(.16*mir,.67,1.));
    U=normalize(cross(face,T));V=cross(T,U);
    r=threadR;
    uvw=vec4(pick.x+u,st.y,0.,mir);
  }else{
    kind=0;
    float n=float(i/2);
    float y=st.x<.5?mix(-12.,.726,2.*st.x):st.x<.75?mix(.726,1.93,4.*(st.x-.5)):mix(1.93,18.,4.*(st.x-.75));
    float x=(lip+pitch*n+fan(y)*(1.-pick.z))*mir;
    O=vec3(x,y,wavy(y,n,pick));
    T=normalize(vec3((fan(y+.005)-fan(y-.005))*mir*(1.-pick.z),.01,wavy(y+.005,n,pick)-wavy(y-.005,n,pick)));
    U=normalize(cross(T,vec3(0.,0.,1.)));V=cross(T,U);
    r=.014;
    uvw=vec4(y,st.y,n,mir);
  }
  N=U*c+V*s;P=O+r*N;gl_Position=project(P);
}
`;
const fs=`
in vec3 P,N,T;
in vec4 uvw;
flat in int kind;
uniform float bay;
uniform vec4 nearRed,nearBlue;
float hairs(float s,float phase,float n){
  float u=(s+phase)*n;
  float f=fwidth(u);
  return sin(u*TAU)*(1.-sm(.16,.58,f));
}
void main(){
  bool white=kind==0,red=kind==1;
  vec3 n=normalize(N),t=normalize(T),b=normalize(cross(t,n)),v=normalize(eye-P);
  float s=uvw.y;
  float len=uvw.x;
  float a=s-(white?.63:.167)*len+uvw.z*.1421+uvw.w*.074;
  float h=hairs(a,.0,4.);
  float hairs1=hairs(a,.018*sin(len*2.1+s),23.);
  float hairs2=hairs(a,.014*cos(len*3.3+s*2.),54.);
  float hairs3=hairs(a,.003*sin(len*7.),114.);
  float grit=hash(gl_FragCoord.xy)*2.-1.;
  float fibre=hairs(a,.007*sin(6.*len+2.*uvw.z),10.);
  float weave=.55*hairs1+.44*hairs2+.25*hairs3+.27*fibre;
  n=normalize(n+b*(.097*h+.185*weave+.041*grit));
  t=normalize(t+b*(white?.13:.16)+n*(.052*weave+.026*grit));
  vec3 base=white?vec3(.93,.82,.56):red?vec3(.80,.121,.055):vec3(.035,.46,.42);
  if(!white){
    base*=.90+.135*hash(vec2(uvw.z,uvw.w));
    base+=red?vec3(.035,-.012,.014)*sin(uvw.z*3.7+1.1):vec3(.002,.048,.03)*cos(uvw.z*7.5+.3);
  }
  vec3 l=normalize(vec3(-.47+.106*sin(wall*.63),.84,.55+.07*sin(wall*.79)));
  vec3 f=normalize(vec3(.82,-.18,.46));
  vec3 back=normalize(vec3(.23,.87,-.57));
  float dn=dot(l,n),nv=sat(dot(n,v));
  float ao=1.;
  if(!white){
    float d=abs(fract((abs(P.x)-.061-.402*min(.937,max(0.,P.y-.736)))/.228+.5)-.5)*.228;
    float under=length(vec2(d,P.z));
    ao*=.55+.45*sm(.004,.034,under);
    ao*=mix(.42+.58*sm(-.051,.025,P.z),1.,sm(12.67,13.24,abs(P.x)));
    float w=1.-sm(.79,.985,abs(N.y));
    ao*=.74+.26*w;
    // Occlusion inside the short U turn and at the foot of the newly laid row.
    float roll=sm(-.22,.2,len)*sm(1.22,.8,len);
    ao*=1.-.34*roll*sat(sign(P.x)*n.x);
    ao*=1.-.21*sm(.52,.97,-n.y)*sm(.46,.20,P.y);
  }else{
    float y=min(.73,P.y);
    float dy=abs(fract((y-.73)/.036+.5)-.5)*.036;
    ao*=.42+.58*max(sm(.735,1.1,P.y),sm(.005,.018,dy));
  }
  // Cast the narrow silhouette of each passing shuttle onto the far warps.
  if(white){
    vec4 hull=P.x<0.?nearRed:nearBlue;
    vec3 ds=P-hull.xyz;
    vec2 turn=vec2(cos(hull.w),sin(hull.w));
    vec2 co=ds.xy-ds.z*vec2(-.19,.52);
    float pen=.11+.23*abs(ds.z);
    float d=length(co-turn*clamp(dot(co,turn),-.69,.69));
    ao*=1.-.675*sm(pen+.15,.0,d)*sm(-.04,-.23,ds.z);
    ao*=1.-.217*sm(.48,.043,d)*sm(.04,.36,ds.z);
  }
  vec3 hlf=normalize(l+v);
  float key=pow(max(0.,1.-pow(abs(dot(t,hlf)),2.)),37.)*pow(sat(.22+.78*dot(n,hlf)),5.);
  float pair=pow(max(0.,1.-pow(abs(dot(t,normalize(v+f))),2.)),45.)*pow(sat(dot(n,normalize(v+f))),4.);
  float rim=pow(1.-nv,2.)*(.21+.79*sat(dot(n,back)));
  vec3 color=base*(.29+.75*sat(dn*.69+.34)+.22*sat(dot(f,n)))*vec3(1.,.988,.96);
  color+=vec3(.46,.38,.25)*key+vec3(.27,.23,.20)*pair;
  color+=base*(.32*pow(sat(dot(n,hlf)),17.))+.32*rim*vec3(1.,.88,.56);
  float lustre=.54+.46*sin(a*TAU*3.+.72*sin(len*3.7));
  color+=base*.089*lustre*pow(sat(dot(n,hlf)),6.);
  color*=ao*(1.+.043*grit+.128*weave+.041*h);
  // A narrow window reflection on the silk lying over the dark board.
  if(!white)color+=vec3(.17,.086,.044)*sm(12.7,13.76,abs(P.x))*sm(.09,-.085,P.z)*pow(sat(dot(n,normalize(v+back))),14.);
  color+=vec3(.012,.026,.041);
  // The oblique entrance runs the length of the warp. Let the remote end
  // vanish into the same unlit bay, instead of terminating in a hard edge.
  vec2 sky=(gl_FragCoord.xy/res)*vec2(1.,-1.)+vec2(0,1);
  vec2 ray=ortho(sky,vec2(.65,.56));
  vec3 abyss=mix(vec3(.005,.028,.049),vec3(.046,.138,.161),exp(-2.*dot(ray,ray)))+.019*noise(ray*4.);
  color=mix(color,abyss,max(sm(9.51,12.752,abs(P.x))*(P.x<0.?sm(.29,.484,motion):1.),max(sm(8.,16.,abs(P.y)),sm(1.,12.,P.x)*bay)));
  C=vec4(color,focus(P));
}`;
// Preserve the last pavilion reflection while the long silk drops
// onto the darker bench. Both cameras see the same point on the curve.
const benchFS=strandColour+fs.replace('uniform float bay;',`uniform float bay,light;
uniform int threadKind;`)
.replace('  C=vec4(color,focus(P));',`
 if(light>0.){
   vec3 tg=-normalize(T),ng=normalize(N);
   vec3 A=normalize(cross(vec3(0.,0.,1.),tg)),B=cross(tg,A);
   float wrap=.5+atan(dot(ng,A),dot(ng,B))/TAU;
   float f=threadKind==4?(uvw.x+56.)*${benchSeam}:mix(${benchSeam},1.,uvw.x+55.);
   color=mix(color,dyedCord(ng,tg,v,vec2((.858-f)*235.,wrap),1.),light);
 }
 C=vec4(color,focus(P));`);
const backdrop=`
void main(){
  vec2 p=ortho(uv,vec2(.65,.56));
  float a=exp(-2.*dot(p,p));
  vec3 c=mix(vec3(.005,.028,.049),vec3(.046,.138,.161),a);
  c+=.019*noise(p*4.);
  C=vec4(c,1.);
}`;
// When we leave the magnified thread model, keep its exact projection
// and material position. Only subpixel fibres revert to the woven surface.
const materialVS=vs.replace('const float pitch=.228,rad=', 'uniform float pitch; const float rad=');
const materialFS=fs.replace('uniform float bay;',`uniform float bay,ratio,travel,pitch;
uniform sampler2D clothMap,under;
uniform vec3 basePoint;`)
.replace('/.228+.5)-.5)*.228;','/pitch+.5)-.5)*pitch;')
.replace('  C=vec4(color,focus(P));',`
 vec2 q=basePoint.xy+ratio*P.xy;
 vec3 sampleDye=texture(clothMap,.5+q*vec2(1.,-1.)/vec2(7.04,4.4)).rgb;
 float dist=length((P.xy-vec2(.0,.73))*vec2(1.,.54));
 float mapping=sm(.081,.417,travel+.045*min(4.,dist)*sm(.0,.18,travel));
 
 vec3 tint=sampleDye*(.27+dot(color,vec3(.53,.78,.28)))+.14*color;
 if(!white)color=mix(color,tint,mapping);
 vec4 surface=texture(under,gl_FragCoord.xy/res);
 // Equivalent to a footprint filter centred on the last return.
 float lod=sm(.264,.547,travel+.041*max(.0,dist-.83)*sm(.031,.317,travel));
 C=mix(vec4(color,focus(P)),surface,lod);
`);
const slotFS=backdrop.replace('void main(){','uniform sampler2D under; uniform float travel; void main(){')
.replace('C=vec4(c,1.);',`vec4 f=texture(under,gl_FragCoord.xy/res);
 C=mix(vec4(c,1.),f,sm(.136,.487,travel+.048*length(p)*sm(.0,.2,travel)));`);
// Set each pick at a fixed distance behind its bore. The shuttle is turned
// lengthways in the slit, drawn up, then inserted into the opposite shed.
function action(t){
 // There is only one pair of heddles. Adjacent ends either side of the
 // slit have opposite parity. The red shuttle waits for the jade one.
 const beat=phase(.514,.559,t),again=phase(.92,.979,t);
 const turn=phase(.559,.617,t),swap=phase(.554,.615,t);
 const lift=.562*(1.-2.*swap)*(1.-again);
 function boat(blue){
  const mir=blue?1:-1;
  const [a,b,c,d,e]=blue?[.462,.526,.651,.731,.920]:[.371,.442,.621,.699,.858];
  const spin=(phase(a,b,t)+phase(c,d,t))*PI*.5;
  const angle=blue?PI-spin:spin;
  const reach=blue?
     [[0,15.03],[.241,14.65],[.325,8.33],[.397,2.876],[a,1.117],[b,.17],[c,.17],[d,1.117],[.789,2.908],[.862,6.664],[e,14.32],[1,15.73]]:
     [[0,15.73],[.076,15.39],[.14,13.33],[.223,9.147],[.309,4.542],[a,1.117],[b,.17],[c,.17],[d,1.117],[.721,1.788],[.793,8.12],[e,14.32],[1,15.73]];
  const x=mir*((t>a&&t<d)?.17+.947*abs(cos(spin)):shots[4].travel(reach,t)[0]);
  const raise=sin(PI*phase(b,c,t));
  const base=[x,1.58+.711*sin(spin)+.053*raise,-.10-(blue?0:.111*(1-phase(0,.091,t)))+(blue?-.397:.412)*raise];
  const eye=plus(base,[-silkSize.bore*cos(angle),-silkSize.bore*sin(angle),silkSize.eye[2]]);
  // The last laid point trails the eye by .202 in either direction.
  // On the way back it lies towards the slit, behind the wooden shuttle.
  const inset=raisedEdge+(t>c?layBack:-layBack);
  const delta=clamp((eye[0]*mir-inset)/.228,0,55);
  const mark=t<b?-delta:t>c?1+delta:turn;
  return {angle,base,eye,pick:[mark,beat,again,-mir*lift]};
 }
 return {red:boat(false),blue:boat(true)}
}
// Change basis for the entire assembly, including the spindle and the lead.
function local(cam,ship){
 const c=cos(ship.angle),s=sin(ship.angle);
 const vec=p=>[p[0]*c+p[1]*s,p[1]*c-p[0]*s,p[2]];
 return {...cam,eye:vec(minus(cam.eye,ship.base)),side:vec(cam.side),up:vec(cam.up),dir:vec(cam.dir)};
}
function lens(r,t,state=action(t)){
 const {port,ar,detail,offset}=r.s;
 const {red,blue}=state;
 const [dx,dy,dz,gx,gy,gz,roll,fov]=shots[4].travel([
   [0,-.584,-.65,2.,.18,1.58,.021,.04,37],
   [.208,-2.422,.476,1.067,.018,1.49,.033,-.173,46],
   [.301,-1.34,-.845,2.766,.074,1.328,.071,-.11,38.4],
   [.373,.213,-1.236,3.88,.071,1.541,.0,.054,37],
   [.433,.946,-1.04,4.574,.0,1.881,.156,.129,37],
   [.519,1.091,-.99,4.448,.0,1.845,.062,.085,36],
   [.614,1.318,-.728,4.562,.0,1.848,.06,.066,36],
   [.686,.268,.363,4.387,.0,1.684,.0,-.104,38.4],
   [.732,-.93,1.117,3.978,-.039,1.426,.0,-.161,39.4],
   [.792,-1.743,.112,2.916,.041,1.485,.0,.021,39],
   [.851,-2.41,-1.308,3.958,-.213,1.155,.0,.135,37],
   [.959,-.446,-.37,2.179,.0,.641,.0,.209,34],
   [1,-.257,-.26,1.718,.0,.64,.0,.106,32.72]
 ],t);
 const follow=red.base[0]*phase(.44,.354,t)+blue.base[0]*phase(.676,.765,t)*phase(.895,.807,t);
 const aim=[follow+gx,gy,gz];
 const size=mix(1,max(1,1.41/ar),.84+.16*phase(.81,1,t)+.43*phase(.641,.711,t)*phase(.817,.749,t))*(1-.46*detail);
 const offsetEye=scale([dx+offset[0]*2.26,dy+offset[1]*2.26,dz],size);
 const home=phase(.87,.983,t);
 const center=lerp3([.5,.5],port?[.5,.37]:[mix(.54,.657,phase(1,1.49,ar)),mix(.55,.635,phase(1.21,1.52,ar))],home);
 const rot=roll+.165*offset[0];
 return {cam:camera(plus(aim,offsetEye),aim,fov,center,rot),aim,rot,fov};
}
shots[6]={
  needs:[],blur:9,action,lens,local,
  benchLead(r,cam,light=0){
    const {red,blue}=action(0);
    const o={...cam,eye:plus(cam.eye,red.base),motion:0,light,
      scarlet:red.pick,jade:blue.pick,eyeRed:red.eye,eyeBlue:blue.eye,bay:1,
      nearRed:[...red.base,red.angle],nearBlue:[...blue.base,blue.angle]};
    r.grid('threaded-eye',vs,benchFS,{...o,threadKind:4},128,16,1);
    r.grid('threaded-eye',vs,benchFS,{...o,threadKind:2},96,16,1);
  },
  paint(r,t){
    const {detail,eco}=r.s;
    const state=action(t),{red,blue}=state;
    const alt=r.micro;
    const cam=alt?.cam||r.inShed||lens(r,t,state).cam;
    const o={...cam,scarlet:red.pick,jade:blue.pick,eyeRed:red.eye,eyeBlue:blue.eye,bay:phase(.469,.143,t),nearRed:[...red.base,red.angle],nearBlue:[...blue.base,blue.angle],...alt};
    this.cam=cam;
    if(alt)r.flat('on-draft',slotFS,alt);else r.flat('loom-dark',backdrop);
    function layer(threadKind,nx,ny,count){
      r.grid(alt?'in-fabric':'silk',alt?materialVS:vs,alt?materialFS:fs,{...o,threadKind},nx,ny,count);
    }
    layer(1,eco?112:184,eco?6:10,112);
    layer(0,eco?888:1776,eco?8:12,2);
    layer(3,eco?444:666,eco?5:7,eco?116:154);
    const carry=()=>{
      layer(4,t<.212?128:48,eco?7:14,t<.268&&!alt?48:2);
      layer(2,96,16,2);
    };
    if(r.inShed)r.afterDesk=carry;
    else carry();
    if(alt)return;
    if(!r.inShed&&t<.89)shots[15].serving(r,local(cam,red),red.pick);
    if(t>.195){
      const ob=local(cam,blue);
      shots[15].serving(r,ob,blue.pick,true);
    }
  }
};
})();
