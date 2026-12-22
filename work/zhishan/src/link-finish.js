// A continuous rostrum: one point in the 1920-by-1080 painting is found
// independently on the loom, underneath the shears, in the frame and on the scroll.
// Orbit and lens travel through these matched coordinates before the set changes.
function finishVoyage(r,q){
 const {port,ar}=r.s;
 if(q.j===16){
   const layer=r.targetAt(0);
   r.toScissors=legTime(q.x);r.s.motion=q.next;
   try{shots[16].paint(r,q.next)}finally{delete r.toScissors}
   r.g.bindFramebuffer(r.g.FRAMEBUFFER,null);
   r.flat('finish',finishGL,{fromScene:layer,toScene:layer,b0:mix(shots[7].blur,shots[16].blur,q.x),b1:0,kind:0,blend:0});
   return;
 }
 const p=.5-sin(Math.asin(clamp(1.-2.*q.x,-1,1))/3);
 const mount=q.j===17,w=p-.5;
 const u=mount?.598-.236*w:.657-.058*w;
 const v=mount?.571+.12*w:.479-.067*w;
 const span=mount?.256*Math.exp(w*2.9):(port?.286:.181);
 const tilt=mount?.046-.827*w:-.133-.439*w;
 const normal=unit(mount?[-.398-.363*w,-.323-.821*w,1]:[-.112-.565*w,.138-.448*w,1]);
 const hand=phase(.433,.567,p);
 function render(id,t,index,leaving){
   const tex=r.targetAt(index);
   const weight=leaving?phase(0,.45,p):phase(1,.55,p);

   r.lastMove={
     clear:leaving?phase(.035,.389,p):phase(.965,.519,p),
     flatten:weight,
     matchRim:mount?weight:0,
     rig(cam,z=0){
       // Construct both rigs from the same point, view normal and projected height.
       // Keep native lens, centre and tilt intact at the two ends.
       let uv,dy;
       if(id===16){
         uv=[19.2*u-12.64,5.18-10.8*v,0];
         dy=10.8;
       } else if(id===17) {
         dy=port?2.768:1.845;
         uv=[port?(u-.651)*1.686/.35:(u-.5)*3.28,(.5-v)*dy,z];
       } else {
         dy=ar<.98?3.36:4.57*9/16;
         uv=[ar<.98?(u-.662)*2.083/.361:(u-.5)*4.57,(.5-v)*dy,0];
       }
       const axis=unit(cross(cam.dir,[0,1,0])), up=cross(axis,cam.dir);
       const roll=Math.atan2(dot(cam.side,up),dot(cam.side,axis));
       const aim=lerp3(plus(cam.eye,scale(cam.dir,cam.fd)),uv,weight);
       const direction=unit(lerp3(scale(cam.dir,-1),normal,weight));
       const fov=mix(Math.atan(1/cam.lens)*360/PI,34,weight);
       const h=Math.exp(mix(Math.log(2*cam.fd/cam.lens),Math.log(span*dy),weight));
       const distance=.5*h/Math.tan(PI*fov/360);
       const eye=plus(aim,scale(direction,distance));
       Object.assign(cam,camera(eye,aim,fov,lerp3(cam.center,[.5,port?.46:.502],weight),mix(roll,tilt,weight)));
     }
   };
   r.s.motion=t;
   try{shots[id].paint(r,t)}finally{delete r.lastMove}
   return tex;
 }
 // Only the hand-off needs a second colour target. The rest is one 3D set.
 const a=hand<1?render(q.i,q.old,0,true):null;
 const b=hand>0?render(q.j,q.next,a?1:0,false):null;
 const g=r.g;
 g.bindFramebuffer(g.FRAMEBUFFER,null);
 const b0=shots[q.i].blur||0,b1=shots[q.j].blur||0;
 if(!a||!b){
   r.flat('finish',finishGL,{fromScene:a||b,toScene:a||b,kind:0,b0:a?b0:b1,b1,blend:0});
   return;
 }
 const optics=finishGL.slice(0,finishGL.indexOf('void main()'))+`
 void main(){
   vec2 p=vec2(uv.x,1.-uv.y);
   vec3 a=exposed(fromScene,p,b0);
   vec3 b=exposed(toScene,p,b1);
   float hit=kind==17?1.-uv.x+.29*(uv.y-.5):uv.y+.154*(uv.x-.5);
   float glint=0.;
   if(kind==8){
     // Luminous valley vapour lit from behind, following the descending gaze.
     float mist=fbm(uv*vec2(4.,8.)+vec2(-.54,.13)*blend);
     hit+=.182*(mist-.5);
     glint=mist*.27;
   }else{
     float nap=noise(vec2(floor(uv.y*res.y*.35),.7));
     hit+=.021*(nap-.5);
     glint=.096+.045*nap;
   }
   float d=blend*1.74-.37-hit;
   vec3 c=mix(a,b,sm(-.17,.17,d));
   c+=vec3(1.,.783,.446)*glint*exp(-d*d*57.)*sin(blend*PI);
   c+=.0125*(hash(gl_FragCoord.xy)-.5);
   C=vec4(c,1.);
 }`;
 r.flat('matched-paint',optics,{fromScene:a,toScene:b,b0,b1,kind:q.j,blend:hand});
}
