// Painted depth planes move on an off-axis rostrum camera.
// Every later image of the pattern is sampled from the same wide composition.
(()=>{
const image=`
uniform sampler2D sky,jade,terrace,pine;
uniform vec2 offset;
vec3 over(vec3 c,vec4 a){return mix(c,a.rgb,a.a);}
vec3 field(vec2 p){
  vec2 a=clamp(p,.001,.999);
  vec3 c=texture(sky,a).rgb;
  if(p.y<0.)c=mix(c,vec3(.998,.908,.736),sm(.0,-.097,p.y));
  return c;
}
float beyond;
vec3 view(vec2 uv){
  vec2 nearP=vec2(.6266667,.4837);
  float e=sm(1.,2.,motion);
  float h=port>.5?mix(.975,1.085,sm(.66,.36,ar)):min(.82,1.773/ar*.986);
  vec2 fr=vec2(h*ar*.5625,h);
  vec2 q=mix(vec2(mix(.70,.648,sm(1.26,2.01,ar)),.49),vec2(.532,.629),port);
  vec2 origin=nearP-fr*q;
  if(port<.5){
    origin.x=clamp(origin.x,.0,max(.0,1.-fr.x));
    origin.y=clamp(origin.y,.0,1.-fr.y);
  }
  q=(nearP-origin)/fr;
  vec2 shift=offset*vec2(.042,.035);
  float close=max(e*.80,detail);
  vec2 f=(uv-mix(q,vec2(.5,.51),.86*close))*fr;
  vec2 bg=nearP+f*(1.-close*.45)+shift*.17;
  vec3 c=field(bg);
  vec2 pj=nearP+f*(1.-close*.52)+shift*.47;
  c=over(c,texture(jade,pj));
  vec2 k=pj*vec2(6,32);
  float mist=sm(.16,.93,fbm(k+vec2(.44,-.12)*(motion+.033*wall)+1.3));
  float shape=sm(.245,.615,pj.y)*sm(.89,.56,pj.y);
  c=mix(c,vec3(.988,.916,.727),mist*shape*.49);
  vec2 pt=nearP+f*(1.-close*.59)+shift*.81;
  c=over(c,texture(terrace,pt));
  float m2=sm(.14,1.,fbm(k+vec2(.692,.1)*(motion+.044*wall)-12.8))*sm(.56,.894,pt.y)*.54;
  c=mix(c,vec3(.965,.864,.638),m2);
  vec2 pp=nearP+f*(1.-.77*close)+shift*1.74;
  c=over(c,texture(pine,pp));
  beyond=max(max(abs(bg.x-.5),abs(bg.y-.5)),max(max(abs(pj.x-.5),abs(pj.y-.5)),max(abs(pt.x-.5),abs(pt.y-.5))));
  // Mineral pigments and sparse gold threads in the paper grain.
  float g=hash(floor(uv*res));
  c+=.025*(g-.43);
  c*=1.-.108*dot(uv-.5,uv-.5);
  c=mix(c,c*vec3(.57,.731,.816)+vec3(.0,.024,.036),sm(.568,1.,uv.y)*.58);
  return c;
}
void main(){C=vec4(view(uv),.5);}
`;
shots[0]={surface:image.split('void main(){')[0],needs:['sky','jade','terrace','pine'],paint(r){r.flat('hills',image,{sky:'sky',jade:'jade',terrace:'terrace',pine:'pine'})}};
})();
