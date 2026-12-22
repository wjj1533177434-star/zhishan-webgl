// Ray-projected plates for the two Cycles sets. Depth is a separate camera pass.
const deepPlate=`
uniform sampler2D imageMap,depthMap;
uniform vec2 pivot,anchor,parallax;
uniform float hf,focusPull,grade,filmAr;
vec2 trace(vec2 base){
  vec2 p=base;
  for(int i=0;i<3;i++){
    float z=textureLod(depthMap,p,1.1).r;
    p=base+parallax*(z-.56);
  }
  return p;
}
void main(){
  vec2 p=pivot+(uv-anchor)*hf*vec2(ar/filmAr,1.);
  vec2 ray=grade>.5?p:trace(p);
  float z=texture(depthMap,ray).r;
  vec3 c=texture(imageMap,ray).rgb;
  vec2 d=uv-vec2(.5);
  c*=1.-.40*dot(d,d);
  if(grade<.5){
    c*=mix(vec3(.91,1.,.98),vec3(1.03,1.,.92),max(.0,1.-length(p-vec2(.66,.5))*2.));
    c+=.07*vec3(1.,.78,.33)*exp(-length(p-vec2(.607,.392))*10.);
    c*=1.-.39*sm(.6,.18,p.x)*(1.-port);
  }else{
    c=pow(c,vec3(.962,.994,1.));
  }
  float edge=max(max(-ray.x,-ray.y),max(ray.x-1.,ray.y-1.));
  c=mix(c,grade<.5?vec3(.015,.072,.054):vec3(.09,.041,.013),sm(-.07,.052,edge)*.88);
  C=vec4(c,.50+clamp((z-.56-focusPull)*2.6,-.5,.5));
}`;
function setPlate(r,name,base,anchor,hf,pan,rack,grade){
 const {ar,port,offset}=r.s;
 const filmAr=name==='studioP'?1380/2238:1.6;
 hf=min(hf,(filmAr-.002)/ar);
 const fw=hf*ar/filmAr;
 const ax=clamp(anchor[0],max(0,1-(1-base[0])/fw),min(1,base[0]/fw));
 const ay=clamp(anchor[1],max(0,1-(1-base[1])/hf),min(1,base[1]/hf));
 let a=[ax,hf>1?anchor[1]:ay];
 r.flat('deep-set',deepPlate,{imageMap:name,depthMap:name+'Z',pivot:base,anchor:a,hf,parallax:pan,focusPull:rack,grade,filmAr});
 return {anchor:a,hf,fw};
}
(()=>{
const filVS=`
out vec3 N,T,P;
out float f,seq;
uniform vec2 origin;
uniform float reach,enlarge;
vec3 spin(float x,float id){
  float a=x*TAU+id*.043;
  float v=x;
  vec2 k=vec2(-.10*sin(PI*x*1.71)+.238*x*x,-x*.76);
  k+=vec2(.013*sin(8.*x),.028*sin(6.*x))*(1.+id*.038);
  k+=(id-3.)*.0042*vec2(cos(9.*x+id),sin(5.*x))*sin(x*PI);
  k.x+=(.055*sin(4.*motion)+.0065*sin(wall*1.42)+.002*sin(wall*2.13))*sin(3.*x);
  k.y+=.0027*sin(wall*1.17)*sin(5.*x);
  return vec3(k,.25+.05*sin(a));
}
void main(){
  float i=float(gl_InstanceID);
  float x=st.x*reach;
  vec3 p=spin(x,i);
  T=normalize(spin(x+.002,i)-spin(x-.002,i));
  vec3 U=normalize(vec3(T.y,-T.x,0));
  N=U*cos(TAU*st.y)+cross(T,U)*sin(TAU*st.y);
  float rad=(i==0.?max(.00091,.64/res.y):max(.00036,.42/res.y))*sm(.0,.09,x);
  P=p+N*rad*enlarge;
  f=x;seq=i;
  gl_Position=vec4((origin+P.xy/vec2(ar,1.))*vec2(2,-2)+vec2(-1,1),.01,1.);
}
`;
const filFS=`
in vec3 N,T,P;
in float f,seq;
uniform float reach,peel;
void main(){
  vec3 c=mix(vec3(.97,.699,.24),vec3(1.,.98,.81),sat(dot(N,normalize(vec3(-.6,.8,.5)))*.6+.6));
  float alpha=sm(.0,.11,f)*(1.-sm(reach-.065,reach,f))*(seq<.5?.92:.52);
  C=vec4(c,alpha*(1.-peel));
}`;
shots[1]={needs:['cocoon','cocoonZ'],blur:11,paint(r,t){
  const {ar,port,offset,detail,eco}=r.s;
  const p=phase(.01,.97,t),exit=phase(1,2,t);
  const aim=port?[.49,.439]:[mix(.54,.664,p),.503];
  const approach=r.s.behindLeaf||0;
  aim[0]+=(.342+.069*port)*approach;
  aim[1]+=(.211+.122*port)*approach;
  const follow=r.s.liftFilament||0;
  aim[0]-=follow*(port?.416:.552);
  aim[1]+=follow*(port?.72:.978);
  const pivot=[.663-p*.004-offset[0]*.054,.48+offset[1]*.061];
  const h=mix(port?clamp(.401/ar,.65,.966):.54,port?max(.99,min(1.26,.514/ar)):.838,p)*(1.-detail*.54)*(1.-.16*exit);
  const pan=[-.041+.066*p+.035*offset[0],.009+.033*offset[1]-.032*p];
  const d=r.s.locate||0;
  const base=lerp3(pivot,r.s.sectorOrigin||pivot,d);
  const size=Math.exp(mix(Math.log(h),Math.log(r.s.sector||h),d));
  const {anchor,hf,fw}=setPlate(r,'cocoon',base,lerp3(aim,[.5,.5],d),size,scale(pan,1-d),.082*(1.-phase(.02,.31,t)),0);
  const start=[anchor[0]+(.632-base[0])/fw,anchor[1]+(.418-base[1])/hf];
  this.start=start;
  let reach=phase(.43,1.27,t);
  if(reach>.005)r.grid('one-end',filVS,filFS,{origin:start,reach,peel:r.s.peel||0,enlarge:1.+d*2.1},122,6,eco?2:5,true);
}};
})();
