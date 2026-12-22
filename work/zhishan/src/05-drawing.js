// Wet ink and the brush share an arc parameter, including every lift-off.
(()=>{
function brushAt(t){
  let last=inkPath[0][2][0],end=-.10;
  for(let [a,b,path] of inkPath){
    if(t<a){
      let u=clamp((t-end)/(a-end));
      return [...lerp3(last,path[0],smooth(u)),sin(PI*u)*.197+.006]
    }
    if(t<=b){
      let v=clamp((t-a)/(b-a))*(path.length-1),k=min(path.length-2,floor(v));
      return [...lerp3(path[k],path[k+1],v-k),.005]
    }
    last=path[path.length-1];end=b;
  }
  const f=phase(.965,1.23,t);return plus([...last,.006],scale([.42,.16,.48],f))
}
function brush(m){
  // Hand-turned bamboo handle, black lacquer, bound ferrule and tapered bristles.
  m.vase([0,0,0],[[.001,.002],[.016,.034],[.031,.08],[.058,.157],[.067,.23],[.064,.311],[.057,.377],[.057,.406]],0x21170e,0);
  m.vase([0,0,0],[[.072,.36],[.078,.38],[.083,.564],[.073,.62],[.062,.65]],0x231810,1);
  m.rod([0,.57,0],[0,3.92,0],.074,0xaf6834,0,44,1,.79);
  for(let [h,r] of [[.366,.074],[.395,.079],[.535,.083],[.566,.082],[.612,.077],[.815,.075],[.842,.075],[1.53,.072],[1.556,.072]]){
    m.ring([0,h,0],[0,1,0],r,.0059,0xe4ae55,1,46)
  }
  m.rod([0,.82,0],[0,1.561,0],.0736,0x431711,1,47,1,.981);
  const random=rng(4768);
  for(let i=0;i<53;i++){
    let a=i*TAU/53,rad=.069+.0035*random();
    m.rope(u=>{
      let k=rad*Math.pow(sin(u*1.904),.8);
      return [k*cos(a+.056*u),.014+u*.371,k*sin(a+.056*u)]
    },.00098,i%5?0x61402b:0x967353,0,12,4);
  }
}
// Paper fibres and the registration drawing are evaluated in the very
// same coordinates on the rolling leaf and on the glass-flat tracing bed.
const sheetGL=`
vec3 barePaper(sampler2D source, vec2 xy, float relief, float separation){
  vec2 q=xy*vec2(1.,-1.)/vec2(7.04,4.40)+.5;
  vec3 sampleInk=texture(source,clamp(q,.002,.998)).rgb;
  float room=sm(.5,.395,max(abs(q.x-.5),abs(q.y-.5)));
  float red=sampleInk.r, lamp=.54+.31*noise(xy*1.5+.67);
  vec3 base=mix(vec3(.754,.559,.308),vec3(.995,.911,.722),lamp);
  float spine=max(red*.242,sampleInk.b*.421)*room;
  float wash=fbm(xy*5.41);
  base*=.961+.082*wash;
  base+=vec3(.047,.034,.016)*(hash(floor(xy*357.))-.5);
  base-=vec3(.031,.038,.018)*noise(xy*vec2(80.,18.));
  vec3 c=mix(base,vec3(.166,.142,.106),sat(spine));
  vec2 f=xy*vec2(.41,.57);
  c*=1.-.23*sm(.52,1.77,length(f));
  float shade=cos(6.283185*((xy.x+.109)*3.618+relief*.826-.112*separation));
  c*=.954-.049*shade*sm(.04,.34,separation);
  c*=.831+.143*sm(-1.3,.041,xy.x+.126*xy.y);
  c+=vec3(.068,.053,.039)*exp(-4.1*pow(abs(xy.x-.28*xy.y+.375),2.));
  return c;
}
`;
const ink=camGL+sheetGL+`
uniform sampler2D draft;
uniform vec3 nib;
uniform float arrived,edgeY,shadowStage,space;
float gap(vec2 p,vec2 b){
  float v=sat(dot(p,b)/dot(b,b));
  return length(p-b*v);
}
void main(){
  vec2 st=ortho(uv,center);
  vec3 ray=normalize(dir+2.*(st.x*side-st.y*up)/lens);
  vec3 p=eye-ray*eye.z/ray.z;
  if(ray.z>=-.0001||p.y>edgeY)discard;
  vec2 q=p.xy*vec2(1.,-1.)/vec2(7.04,4.40)+.5;
  float room=sm(.5,.395,max(abs(q.x-.5),abs(q.y-.5)));
  vec3 art=texture(draft,clamp(q,.002,.998)).rgb;
  // The paper stays still while the pen is down. It slips away only
  // as the last stroke lifts, so the fresh ink remains fixed to the silk.
  float release=sm(.958,1.144,arrived);
  vec2 registerUV=q+release*vec2(.00178,-.0041);
  float dark=texture(draft,clamp(registerUV,.002,.998)).b*room;
  float time=(255.*art.g/max(.006,art.r)-6.)/244.;
  float age=arrived-time;
  float draw=sm(-.006,.006,age)*art.r;
  float wet=sm(.0,.005,age)*sm(.103,.01,age)*art.r;
  float dust=hash(gl_FragCoord.xy)-.5;
  vec3 silkPlane=eye-ray*(eye.z-space)/ray.z;
  vec2 warp=vec2(silkPlane.x*43.,silkPlane.y);
  float aa=fwidth(warp.x),fine=1.-sm(.107,.395,aa);
  float x=warp.x+.018*noise(silkPlane.xy*3.41);
  float seq=hash(vec2(floor(x),1.43));
  float s=fract(x);
  float strand=.734+(.245*cos(TAU*(s-.5))+.04*cos(2.*TAU*s)*(1.-sm(.105,.21,aa)))*fine;
  float shine=.268+.29*fine*cos(TAU*(s-.317+.038*sin(.71*wall)));
  float line=mix(.78-.19*cos(TAU*s),sm(.071-.56*aa,.126+.56*aa,min(s,1.-s)),1.-sm(.105,.22,aa));
  float g=fbm(p.xy*2.1);
  vec3 paper=mix(vec3(.783,.633,.438),vec3(.998,.92,.746),.22+.72*g);
  float fall=length((p.xy-vec2(-.47,.14))*vec2(.45,.54));
  paper*=1.-.126*sm(.52,1.42,fall);
  vec3 f=vec3(.97,.876,.714)*(.94+.075*(seq-.5)*fine);
  f*=.78+.23*strand+.075*shine+.026*sin(.68*wall+uv.x*5.8-uv.y);
  paper*=.963-.384*dark;
  paper+=vec3(.023,.016,.002)*fbm(p.xy*vec2(76.,93.));
  float thin=sm(.015,.26,dark);
  float old=dark*(.28+.295*thin)*mix(.82,.62,release);
  old*=1.-.77*art.r*sm(.02,.831,arrived);
  old*=.6+.4*sm(1.52,1.22,length(p.xy));
  float inky=sat(old+draw*1.261);
  f=mix(f,vec3(.06,.085,.077)+vec3(1.,.31,.04)*.066*mix(.5,seq,fine),inky);
  f+=vec3(.067,.045,.024)*shine*inky;
  f+=wet*(.055+.154*pow(shine*1.75,4.))*vec3(.65,.844,.917);
  paper-=vec3(.086,.063,.038)*draw*sm(.126,.0,age);
  vec3 c=mix(paper,f,.735+.126*draw);
  c=mix(c,mix(paper*.78,f,line),fine*.88);
  c+=.03*dust;
  if(shadowStage>.0){
    vec2 base=(p.xy-vec2(.121,-.147))*vec2(.8,1.02);
    c*=1.-shadowStage*(.34*exp(-1.7*dot(base,base))+.19*sat(.63-.47*p.x+.51*p.y));
    float r=edgeY-p.y;
    c*=.72+.28*sm(.0,.07,r);
    c+=vec3(.26,.18,.07)*(sm(.004,.0,abs(r-.056))+.62*sm(.002,.0,abs(r-.076)));
  }
  vec2 local=p.xy-nib.xy;
  float dist=gap(local,vec2(2.8,-1.48));
  float dist2=gap(local,vec2(2.3,-.178));
  float penumbra=.06+nib.z*.26+.22*length(local);
  float pen=exp(-pow(dist/penumbra,2.))*.31+.11*exp(-dist2*3.3);
  pen+=.42*exp(-length(local)*33.)*sm(.22,.0,nib.z);
  c*=1.-pen;
  float beam=sm(-3.9,.42,p.x-.4*p.y)*sm(3.29,1.7,p.x-.4*p.y);
  c*=vec3(.94,.938,.911)+beam*vec3(.09,.075,.068);
  c*=1.-.15*dot(uv-.5,uv-.5);
  float coc=.5+(focus(p)-.5)*.84;
  if(space>0.){
    float lift=sm(.0,.122,space);
    vec3 page=barePaper(draft,p.xy,.0,space);
    float gap=abs(s-.5);
    float core=mix(.183,.417,sm(.641,.047,space));
    float solid=eye.z>space?sm(core+.025+.28*aa,core-.025-.28*aa,gap):0.;
    float backLight=cos(TAU*(p.x-.278*space)*43.);
    page*=1.-sm(.57,.025,space)*.153*(.5-.5*backLight)*(1.-sm(.09,.51,fwidth(p.x)*43.));
    vec3 ivory=vec3(.991,.883,.708)*(.79+.196*strand+.088*shine);
    vec3 yarn=mix(f,ivory,sm(.03,.322,space))*(.714+.263*sm(core,.012,gap));
    yarn+=vec3(.072,.056,.024)*sm(.233,.011,abs(gap-.153));
    c=mix(c,mix(page,yarn,solid),lift);
    coc=mix(coc,mix(focus(p),focus(silkPlane),solid),lift);
  }
  C=vec4(c,coc);
}
`;
const brushTiming=[.401,.610];
shots[5]={sheetGL,brushTiming,needs:['sketch'],blur:8,paint(r,t){
 const {ar,port,offset,detail}=r.s;
 const lead=phase(.008,.257,t),exit=phase(1,2,t);
 const z=phase(.035,.99,t),tape=clamp((t-brushTiming[0])/brushTiming[1],0,1.2);
 const nib=plus(brushAt(tape),scale([1.22,.677,1.89],1.-phase(.322,.404,t)));
 const target=[mix(-.336,0.,lead),mix(.521,.023,phase(.09,.57,t)),0];
 const toward=lerp3([-1.22,-3.06,3.21],[.78,-1.7,4.43],z);
 const ey=plus(target,scale(plus(toward,[offset[0]*1.39,offset[1]*1.39,0]),(port?max(1.21,.923/ar):max(1,1.195/ar))*(1.-.48*detail-.41*exit)));
 let cam=camera(ey,target,38,port?[.5,.421]:[mix(.514,.661,z),.509],mix(.099,-.137,z));
 this.cam=cam;this.nib=nib;
 const rot=[.687+.052*sin(t*7),.105,-.523-.105*sin(t*5)];
 const draw=(lens,tip=nib,edgeY=100,shadowStage=0,space=0)=>{
   r.flat('cartoon',ink,{...lens,draft:'sketch',nib:tip,arrived:tape,edgeY,shadowStage,space});
   model(r,'brush',brush,{...lens,base:tip,rotation:rot})
 };
 if(r.onInk){r.onInk({cam,nib,draw});return}
 draw(cam);
}};
})();
