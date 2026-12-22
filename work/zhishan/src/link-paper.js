// The camera passes down through the centre dent. Paper peels from
// a spiral under the warp. The lens banks over the roof and climbs
// through a gap among the much finer ends used for tracing.
const pageFlight=(()=>{
const scaleQ=.398, ax=.048,level=-.398;
const world=p=>[ax+scaleQ*p[0],level+scaleQ*p[2],-1-scaleQ*p[1]];
const pageV=`
out vec3 P;
out vec2 coord;
out vec2 curl;
uniform float edge;
void main(){
 coord=vec2((st.x-.5)*7.04,(st.y-.5)*4.40);
 float x=coord.x;
 float start=edge+.066*coord.y*sm(4.,1.,edge);
 float d=max(x-start,0.);
 // Arc length is consumed by a solid roll. Each layer clears the
 // preceding one and the tangent is continuous at release.
 float angle=d/.295;
 float rad=.295-.00094*angle;
 float height=rad*(cos(angle)-1.);
 float plane=min(x,start)+rad*sin(angle);
 P=vec3(.048+.398*plane,-.398+.398*height,-1.-.398*coord.y);
 curl=vec2(angle,plane-start);
 gl_Position=project(P);
}`;
const pageF=shots[5].sheetGL+`
in vec3 P;
in vec2 coord,curl;
uniform sampler2D draft;
void main(){
 float a=curl.x;
 float rel=cos(a);
 vec3 paper=barePaper(draft,coord,1.-rel,1.);
 float rim=sm(.095,.0,abs(abs(coord.y)-2.144));
 paper*=.962+.038*sm(.012,.076,2.2-abs(coord.y));
 paper+=rim*.019;
 float shade=sm(.79,.02,abs(curl.y));
 float b=sin(a)*.83+rel*.73;
 float self=sm(0.,.16,a);
 paper*=1.-shade*.135*sm(.24,.01,a);
 paper*=mix(1.,.409+.711*sat(b),self);
 // The lightest rim travels with the tangent of the paper. Contact
 // shadow comes from the loose sheet above the underlying roll.
 paper+=vec3(.133,.082,.036)*sm(.14,.0,abs(curl.y));
 paper*=1.-.293*sm(-.041,-.241,curl.y)*sm(-.78,-.274,curl.y);
 paper+=vec3(.251,.163,.077)*pow(sat(.884*sin(a)+.466*rel),16.)*self;
 C=vec4(paper,focus(P));
}`;
const lane=-29/43;
function underWarp(r,q){
 const {g,s}=r,u=legTime(q.x);
 let work,sketch;
 r.s.motion=q.next;
 r.onInk=data=>{sketch=data};
 try{shots[5].paint(r,q.next)}finally{delete r.onInk}
 const plate=r.targetAt(0);
 const pivot=.599;
 if(u<pivot){
  r.s.motion=q.old;
  r.warpStage=data=>work={...data,queue:[]};
  try{shots[14].paint(r,q.old)}finally{delete r.warpStage}
  const {cam,roll,target,light,back}=work;
  const lift=phase(0,.296,u),port=s.port;
  const [x,y,z,tx,ty,tz,angle,fov]=shots[4].travel([
    [0,...cam.eye,...target,roll,36],
    [.128,-.127,port?2.56:1.64,1.056,.061,.0,-.167,-.058,43],
    [.223,-.018,.445,.192,.0,-.012,-.556,-.233,52.4],
    [.309,.0,.071,-.213,.0,.0,-.883,-.139,60],
    [.363,.0,-.061,-.447,-.025,-.11,-1.172,.0,64],
    [.428,-.046,-.164,-.693,-.071,-.271,-1.275,.158,66],
    [.524,-.177,-.189,-.854,-.194,-.398,-1.302,.044,51],
    [pivot,...world([lane,-.16,.645]),...world([lane,.54,0]),-.125,46]
  ],u);
  Object.assign(cam,camera([x,y,z],[tx,ty,tz],fov,lerp3(cam.center,[.5,.5],lift),angle));
  r.flat('warp-bay',back,light);
  const edge=shots[4].travel([[0,-4.28],[.118,-4.22],[.256,-1.81],[.357,-.71],[.41,-.295],[.492,.713],[.586,4.27]],u)[0];
  if(edge>-3.86)r.grid('under-draft',pageV,pageF,{...cam,draft:'sketch',edge},318,8,1);
  for(const job of work.queue)job();
 }else{
  // Looking down, all the coarse ends have passed behind the camera.
  // Relative coordinates here are measured in the plane of the cartoon.
  const dst=sketch.cam,dest=plus(dst.eye,scale(dst.dir,dst.fd));
  const roll=Math.atan2(dot(dst.side,cross(unit(cross(dst.dir,[0,1,0])),dst.dir)),dot(dst.side,unit(cross(dst.dir,[0,1,0]))));
  const [x,y,z,tx,ty,tz,angle,fov]=shots[4].travel([
    [pivot,lane,-.16,.645,lane,.54,0,-.125,46],
    [.699,lane,.284,.786,lane,.494,0,-.284,41],
    [.767,lane,.346,.926,lane,.511,0,-.182,36],
    [.862,-.84,-.227,1.437,-.492,.565,.012,.049,34],
    [1,...dst.eye,...dest,roll,38]
  ],u);
  const bump=phase(.874,.988,u),spacing=1.-phase(.634,.902,u);
  const follow=lerp3([x,y,z],dst.eye,bump),gaze=lerp3([tx,ty,tz],dest,bump);
  const lens=camera(follow,gaze,mix(fov,38,bump),lerp3([.5,.5],dst.center,phase(.809,.995,u)),mix(angle,roll,bump));
  sketch.draw(lens,sketch.nib,100,0,spacing);
 }
 g.bindFramebuffer(g.FRAMEBUFFER,null);
 r.flat('finish',finishGL,{fromScene:plate,toScene:plate,b0:mix(shots[14].blur,shots[5].blur,phase(.025,.956,u))+6.*sin(PI*u)**2,b1:0,kind:0,blend:0});
}
return {underWarp}
})();
function underWarp(r,q){return pageFlight.underWarp(r,q)}
