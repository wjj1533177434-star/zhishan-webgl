// Follow the loaded boat off the winding bench, down to the open shed.
// Both shots share the actual hull and the same camera before the edit.
function castOff(r,q){
 const g=r.g,texture=r.targetAt(0);
 const t=legTime(q.x);
 const {port,ar}=r.s,study=q.next;
 r.s.motion=q.old;
 r.castOff=source=>{
   const dock=shots[6].action(0).red.base;
   const state=shots[6].action(study),ride=shots[6].lens(r,study,state);
   const start=plus(source.eye,dock);
   const aim=plus(start,scale(source.dir,source.fd));
   const [x,y,z,tx,ty,tz]=shots[4].travel([
    [0,...start,...aim],
    [.224,-16.24,1.082,port?5.62:2.68,-15.66,1.58,-.07],
    [.457,-16.673,1.407,port?4.64:1.989,-14.887,1.58,.001],
    [.684,-14.786,1.761,port?4.19:1.889,-12.81,1.57,.0],
    [1,-10.58,1.89,port?3.06:1.725,-9.71,1.54,0]
   ],t);
   const gaze=phase(.461,.937,t);
   const tall=phase(1.31,.67,ar);
   const centers=lerp3(source.center,ride.cam.center,phase(.076*tall,.302+.385*tall,t));
   const rot=mix(shots[15].bankAt(1,ar),ride.rot,phase(.343*tall,.834,t))-.094*sin(PI*phase(.012,.834,t));
   // Follow the low curve across the edge of the bench. This slight
   // pullback frames the guide and the packed edge in one continuous move.
   const open=phase(.172,.538,t)*phase(.918,.542,t);
   const view=lerp3([x,y,z],ride.cam.eye,gaze);
   const mark=lerp3([tx,ty,tz],ride.aim,gaze);
   const rise=open*phase(.53,1.65,ar);
   const wide=phase(.008,.376,t)*phase(.921,.62,t)*tall;
   view[2]+=.62*rise+wide*1.48/max(ar,.36);
   mark[0]-=.237*wide;
   mark[1]-=.44*rise;
   const cam=camera(view,mark,mix(34.87,ride.fov,gaze),centers,rot);
   r.inShed=cam;r.s.motion=study;
   try{shots[6].paint(r,study)}finally{delete r.inShed;r.s.motion=q.old}
   const line=r.afterDesk;delete r.afterDesk;
   const carry=()=>{r.s.motion=study;try{line()}finally{r.s.motion=q.old}};
   return {carry,threadEye:state.red.eye,boat:shots[6].local(cam,state.red),desk:t<.809?{...cam,eye:minus(cam.eye,dock)}:null,raise:phase(.085,.319,t)}
 };
 try{shots[15].paint(r,q.old)}finally{delete r.castOff}
 g.bindFramebuffer(g.FRAMEBUFFER,null);
 r.flat('finish',finishGL,{fromScene:texture,toScene:texture,kind:0,b0:mix(6.,shots[6].blur,q.x),b1:0,blend:0});
}
