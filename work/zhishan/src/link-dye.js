// Ride the camera down to an empty patch among the cocoons. Both sets share
// a lens at the waterline. A moving liquid front joins the two ray fields.
function dyeVoyage(r,q){
 const {ar,port,eco}=r.s, g=r.g;
 const u=legTime(q.x);
 const a=r.targetAt(0);
 const dome=(eye,target,end,v,dist,k,arc)=>{
   const aim=lerp3(target,end,k),vec=minus(eye,target),length=Math.hypot(...vec);
   const ray=unit(lerp3(unit(vec),unit(v),k));
   ray[0]+=sin(k*PI)*arc;
   const reach=length*Math.pow(dist/length,k);
   return [plus(aim,scale(unit(ray),reach)),aim];
 };
 if(q.j===3){
   const left=.343,right=.721;
   const rise=phase(0,.57,u),out=phase(1,.489,u);
   let b=a;
   if(u<right){
     r.s.motion=q.old;
     shots[2].paint(r,q.old,(eye,target)=>{
       const bottom=[-.089,.691,1.699];
       const [point,centre]=dome(eye,target,bottom,[.054,1,.32],.167,rise,.162);
       // Put the downstream filament in the foreground, leaving the machine's
       // real brass guide above and to the side of the descending camera.
       const aim=lerp3(target,bottom,phase(0,.364,u));
       const pos=plus(minus(point,centre),aim);
       return camera(pos,aim,mix(34,42,rise),lerp3(port?[.554,.419]:[.643,.443],[.5,.5],phase(.0,.50,u)),mix(.008,-.384,rise))
     });
   }
   if(u>left){
     if(u<right)b=r.targetAt(1);
     r.s.motion=q.next;
     shots[3].paint(r,q.next,(eye,target,cam)=>{
       const [e,z]=dome(eye,target,[.14,.001,1.071],[.025,1,.32],.208,out,-.075);
       return camera(e,z,mix(37,42,out),lerp3(cam.center,[.5,.5],out),mix(mix(-.147,-.081,phase(.14,.975,q.next)),-.384,out))
     });
   }
   g.bindFramebuffer(g.FRAMEBUFFER,null);
   r.flat('vat-interface',dyeFront,{basin:a,vat:b,spread:(u-left)/(right-left)});
   return
 }
 // The silk itself is the gate. Track in on the outer loop, pass it on
 // the right, and let its real silhouette uncover the window and thread stand.
 const front=u>=.490;
 const near=phase(.0,.503,u),slip=phase(.512,.975,u);
 const spring=phase(.532,.947,u);
 if(front){
   r.s.motion=q.next;
   shots[4].paint(r,q.next,1-phase(ar<.78?.714:.52,1,u));
   // Workshop and hanks use different units and viewpoints. Never let a
   // near shuttle peek through the foreground skein's own depth range.
   g.clear(g.DEPTH_BUFFER_BIT);
 }
 if(u<.94){
   r.s.motion=q.old;
   shots[3].paint(r,q.old,(eye,target,cam,lift)=>{
     // The u=.5, v=.25 sample on the outermost hank. Anchor to the
     // moving surface itself. The last loop opens the room only once.
     const j=4,x=(j-2)*.405;
     const knot=[
       x*(.926+.061*sin(2.85+j))+.042+.5*(.064*sin(2.45+lift*3.6)+.041*sin(4*x+2.8))+.048*sin(j*4.17+.9),
       lift-(2.267+.019*sin(2.9+j*3.9)+.017*sin(8+j*4.1)+.007*sin(16+j)+.083)*.5,
       (1+.45*sin(2.6*x+1.45))/sqrt(1.62)*(.246+.084*sin(2.95)+.144+.011*sin(7.5+j-1.3)+.005*sin(18.5+.34*3.7))+.044*sin(lift*4.2+j*1.83)+.161*sin(2.8)*sin(j+.46)
     ];
     const [e,z]=dome(eye,target,knot,[.04,.09,1],.082,near,-.171);
     const track=[(.94+.53*ar)*slip,.34*slip,0];
     const pos=plus(plus(e,track),[.021*spring,.016*spring,.79*spring]);
     const gaze=plus(z,track);
     const roll=mix(-.081,.121,near)-.128*slip;
     const film=lerp3(port?[.528,.444]:[.37,.518],[.5,.5],phase(0,.445,u));
     const macro=phase(.33,.476,u)*phase(.632,.522,u);
     const fov=mix(mix(37,40,near),min(28,2*Math.atan(.45/ar)*180/PI),macro);
     return {...camera(pos,gaze,fov,film,roll),foreground:front}
   });
 }
 g.bindFramebuffer(g.FRAMEBUFFER,null);
 const blur=mix(shots[3].blur,shots[4].blur,phase(.55,.78,u));
 if(front)filmWorkshop(r,a,blur,phase(.49,.847,u),1);
 else r.flat('finish',finishGL,{fromScene:a,toScene:a,kind:0,b0:blur,b1:blur,blend:0});
}
const dyeFront=finishGL.slice(finishGL.indexOf('vec3 exposed('),finishGL.indexOf('void main()'))+`
uniform sampler2D basin,vat;
uniform float spread;
void main(){
 vec2 p=vec2(uv.x,1.-uv.y);
 vec3 c;
 if(spread<=0.)c=exposed(basin,p,8.);
 else if(spread>=1.)c=exposed(vat,p,12.2);
 else{
   // The reflected red thread reaches the surface. Pigment blooms from that
   // point in rotating, uneven lobes; the meniscus refracts both vessels.
   float t=spread, k=sin(PI*t);
   vec2 v=ortho(uv,vec2(.469,.533));
   float scale=length(vec2(ar,1.));
   float r=length(v);
   vec2 off=normalize(v+vec2(.00002));
   vec2 sw=turn(-1.15*t+2.03*r)*v;
   vec2 curl=vec2(noise(4.4*sw-1.8*t),noise(sw*3.98+1.1*t))-.5;
   float n=fbm(sw*8.2+1.33*curl-t*1.3)-.5;
   float rot=sw.x*sw.y/max(.0001,r*r);
   float radius=scale*mix(-.022,.631,t);
   float f=(r-radius+(.338*n+.046*rot+.063*curl.x)*k*sm(.0,.23,r))/scale;
   float wave=sin(103.*f+4.1*n)*exp(-197.*f*f)*k;
   vec2 displace=off*(.028*wave+.022*n*k)+curl*(.14*k);
   vec2 st=clamp(p+displace/vec2(ar,-1.),.0,1.);
   c=f<0.?exposed(vat,st,12.2):exposed(basin,st,8.);
   float pigment=sm(.105,.0,abs(f))*k;
   vec3 colour=mix(vec3(.57,.026,.002),vec3(.092,.205,.148),sm(-.051,.076,f))*(.79+.68*n+.28*wave);
   c=mix(c,colour,pigment);
   float border=exp(-2700.*f*f);
   c+=vec3(.773,.51,.261)*k*(pow(sat(.52*wave+.62*n+.26),3.)+.18*border*sat(off.y+.2));
   c+=vec3(.428,.016,.0)*k*sm(.113,.0,f)*sm(-.044,.038,f)*sm(.028,.25,n);
 }
 c+=.0125*(hash(gl_FragCoord.xy)-.5);
 C=vec4(c,1.);
}
`;
