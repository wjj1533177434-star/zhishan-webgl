// Museum hanging. The lower roller unwinds as the camera exits the painted valley.
// In portrait we mount the vertical cut used on the opening rostrum.
(()=>{
const wallFS=camGL+`
uniform sampler2D shadeTex;
uniform vec2 size;
uniform float low;
float sdf(vec2 p,vec2 r){
  vec2 d=abs(p)-r;return length(max(d,0.))+min(0.,max(d.x,d.y));
}
void main(){
  vec2 f=ortho(uv,center);
  vec3 ray=normalize(dir+(side*f.x-up*f.y)*2./lens);
  vec3 p=eye-ray*(eye.z+.22)/ray.z;
  vec2 tc=.5+(p.xy*vec2(1.,-1.)+vec2(1.13,0.))*vec2(.103,.175);
  float grit=hash(gl_FragCoord.xy)-.5;
  vec2 leaf=texture(shadeTex,clamp(tc,.003,.997)).rg;
  float cloud=fbm(p.xy*vec2(.998,1.3));
  vec3 c=mix(vec3(.75,.61,.414),vec3(1.,.933,.781),sm(5.8,1.6,length(p.xy*vec2(.78,.98)+vec2(.88,0.))));
  c*=.955+.059*cloud+.012*noise(p.xy*58.);
  float border=.47*leaf.r+.18*leaf.g;
  border+=.245*sm(2.48,3.54,p.x*.52+p.y);
  c=mix(c,c*vec3(.53,.584,.61),border);
  float halfH=(size.y*.5-low)*.5;
  vec2 middle=vec2(.092,.5*size.y-halfH-.098);
  float d=sdf(p.xy-middle,vec2(size.x*.5,halfH));
  c*=1.-.374*sm(.207,-.083,d)-.121*sm(.479,-.052,d);
  vec2 near=p.xy-vec2(.078,low-.111);
  c*=1.-.39*sm(.16,.0,sdf(near,vec2(.5*size.x+.178,.082)));
  vec2 apex=p.xy-vec2(.07,size.y*.5+.39-.12);
  float slope=.39/(size.x*.396);
  float dist=abs(apex.y+abs(apex.x)*slope);
  c*=1.-.24*sm(.046,.0,dist)*sm(size.x*.43,size.x*.366,abs(apex.x));
  c+=.022*grit;
  C=vec4(c,.61);
}
`;
const silkVS=`
out vec3 P,N;
out vec2 coord;
uniform vec2 size;
uniform float low,flutter,flatten;
vec3 sheet(vec2 st){
 float x=(st.x-.5)*size.x,y=mix(low,size.y*.5,st.y);
 float bend=(sin(6.1*x+y*.64)+.5*sin(13.*x-.5*y))*(.007+.018*flutter);
 bend+=.111*flutter*sin(3.77*y+motion*11.+x*.35);
 bend+=.026*sin(2.5*st.y+st.x*3.+motion*4.+.57*wall);
 float z=bend*sin(st.y*PI)+.069*sm(.21,.0,y-low)+.056*sm(.16,0.,size.y*.5-y);
 return vec3(x,y,z*(1.-flatten));
}
void main(){
 P=sheet(st);N=normalize(cross(sheet(st+vec2(.001,0))-P,sheet(st+vec2(0,.001))-P));
 coord=P.xy;gl_Position=project(P);
}
`;
const silkFS=wovenGL+`
in vec3 P,N;
in vec2 coord;
uniform vec2 size,art;
uniform sampler2D pattern;
uniform float upright,low;
float braid(vec2 p){
  vec2 st=turn(.785398)*p;
  vec2 q=abs(fract(st*15.)-.5);
  float k=max(q.x,q.y);
  return sm(.06,.0,abs(k-.345))+.66*sm(.11,.014,abs(k-.141));
}
void main(){
 vec2 p=coord;
 vec2 uv=.5+vec2(1.,-1.)*p/art;
 vec2 border=art*.5-abs(p);float g=min(border.x,border.y);
 vec2 tc=mix(uv,vec2(.662+(uv.x-.5)*.361,uv.y),upright);
 vec3 pigment=texture(pattern,tc).rgb;
 float mist=sm(.55,.83,tc.y)*sm(.965,.79,tc.y);
 pigment=mix(pigment,vec3(.94,.862,.639),mist*fbm(tc*vec2(7.,24.))*.38);
 float speckle=hash(gl_FragCoord.xy);
 vec3 field=mix(vec3(.048,.15,.16),vec3(.13,.262,.252),.3+.48*braid(p)+.13*speckle);
 field*=.83+.17*noise(p*vec2(48.,86.));
 vec3 gild=vec3(.85,.628,.307)+.11*speckle;
 float line=sm(-.006,-.014,g)*sm(-.066,-.058,g);
 field=mix(field,gild,.88*line);
 field=mix(field,vec3(.41,.225,.107),sm(.008,.0,abs(g+.026)));
 float trim=sm(.031,.022,size.x*.5-abs(p.x));
 field=mix(field,vec3(.44,.302,.162),trim);
 float edge=sm(.005,.0,abs(g+.079));
 field=mix(field,gild,edge);
 vec3 c=woven(mix(field,pigment,sm(-.003,.003,g)),p,176.);
 vec3 n=normalize(N),l=normalize(vec3(-.58,.78,.47));
 float gloss=pow(sat(dot(n,normalize(normalize(eye-P)+l))),16.);
 c*=.962+.797*(dot(l,n)-l.z);
 c+=gloss*.115*vec3(1.,.93,.65);
 float high=max(c.r,max(c.g,c.b));
 if(high>.844)c*=(.844+.156*(1.-exp(-6.4*(high-.844))))/high;
 c*=.73+.27*sm(.022,.176,min(p.y-low,.5*size.y-p.y));
 c+=.026*(speckle-.5);
 C=vec4(c,focus(P));
}`;
function axle(o,w){
  const sandalwood=0x562619,brass=0xc89042;
  o.rod([-w/2-.16,0,0],[w/2+.16,0,0],.087,sandalwood,0,42);
  for(let s of [-1,1]){
    for(let [d,l,r,c,m] of [[.0,.031,.092,brass,1],[.026,.051,.083,0x311e17,0],[.063,.034,.103,brass,1],[.093,.103,.115,0x203c32,2],[.177,.02,.118,brass,1],[.198,.04,.099,0x3c2015,0],[.232,.019,.076,brass,1]]){
       o.rod([s*(w/2+d),0,0],[s*(w/2+d+l),0,0],r,c,m,42)
    }
  }
}
function hanging(o,w,h){
  for(let s of [-1,1]){
    let x=s*w*.399;
    for(let i=0;i<3;i++)o.rope(u=>[mix(0,x,u),.5*h+.428*(1-u)-.025*sin(PI*u)+.0078*sin(76*u+i*2.1),-.042+.0078*cos(76*u+i*2.1)],.0074,0x9c4821,3,96,6);
    o.ring([x,h*.5,-.004],[1,0,0],.094,.013,0xbd7b37,1);
  }
  o.rod([0,h*.5+.421,-.225],[0,h*.5+.421,.015],.024,0x7f5925,1);
  o.ell([0,h*.5+.421,.018],[.064,.064,.044],0xc49744,1);
}
function fringe(o){
  const rnd=rng(713);
  for(let i=-1;i<=1;i++){
    o.rope(u=>[u*.137-.019*sin(u*PI)+i*.009,.0-u*.349,.012*sin(u*32+i)],.009,0x942619,3,40);
  }
  o.ell([.137,-.352,0],[.046,.063,.047],0xb82713,4);
  o.rod([.137,-.383,0],[.137,-.426,0],.046,0xd09e43,1);
  for(let i=0;i<57;i++){
    let k=rnd()*TAU,v=rnd(),b=rnd();
    o.rope(u=>{
      let r=(.028+.046*u)*(.4+.67*v);
      return [.137+r*cos(k)+.022*u*u+.006*sin(k*2.+u*3.),-.423-u*(.284+.046*b),r*sin(k)]
    },.0043,i%4?0xb9210d:0xeb5621,4,16,5)
  }
}
shots[8]={needs:['silk','shade'],blur:2.6,paint(r,t){
 const {ar,port,offset,detail}=r.s;
 const upright=ar<.98, iw=upright?2.083:4.57, ih=upright?3.36:iw*9/16;
 const w=iw+.264,h=ih+(upright?.631:.523);
 const low=-h*.5+(upright?1.173:1.056)*(1.-phase(.032,.867,t));
 const k=phase(.065,.946,t),angle=phase(.0,1.,t);
 const spread=ar>1.27;
 const aim=upright?[.5,.422]:spread?[mix(.505,.659,k),.539]:[.50,.459];
 const vh=upright?max(h/.563,(w+.77)/ar):spread?max(h/.648,(w+.91)/(ar*.612)):max(h/.539,(w+.855)/(ar*.91));
 const target=[(upright?0:.718)*(1.-k),.136*(1.-k),0];
 const eye=plus(target,scale(unit([.27*(1.-k)+.016+offset[0]*.42,-.481*(1.-k)-.023+offset[1]*.38,1]),mix(1.924,vh*1.685,k)*(1.-detail*.52)));
 const cam=camera(eye,target,33.05,aim,-.116*(1.-k));
 if(r.lastMove)r.lastMove.rig(cam);
 const o={...cam,flatten:r.lastMove?.flatten||0,low,size:[w,h],art:[iw,ih],upright:upright?1:0};
 r.flat('wall',wallFS,{...o,shadeTex:'shade'});
 const name=upright?'tall':'wide';
 model(r,'silkcord'+name,m=>hanging(m,w,h),cam);
 r.grid('scroll',silkVS,silkFS,{...o,pattern:'silk',flutter:sin(PI*angle)},94,69);
 for(let y of [h*.5,low])model(r,'spindle'+name,m=>axle(m,w),{...cam,base:[0,y,.002],rotation:[y===low?-low*8.:0,0,0]});
 model(r,'tassel',fringe,{...cam,base:[w*.5+.137,h*.5,.03],rotation:[0,.078,.035+.19*sin(13*t)*sin(PI*angle)]});
}};
})();
