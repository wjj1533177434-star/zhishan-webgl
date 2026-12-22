// A change of scale hidden by a real surface. No slide, dissolve or bitmap
// enlargement here. The two camera paths meet on the same seven-petal boss.
function toBeam(r,q){
 const g=r.g,{ar,port}=r.s;
 const u=legTime(q.x);
 const roll=.786+1.48*(u-.50);
 const middle=min(27,2*Math.atan(1.49/ar)*180/PI);
 const a=r.targetAt(0);
 if(u<.5){
   r.s.motion=q.old;
   const start=shots[4].lens(r,q.old);
   const aim=plus(start.eye,scale(start.dir,start.fd));
   const [x,y,z,tx,ty,tz]=shots[4].travel([
     [0,...start.eye,...aim],
     [.121,mix(start.eye[0],2.964,.78),mix(start.eye[1],2.24,.74),mix(start.eye[2],3.66,.682),.636,1.18,-.734],
     [.229,2.86,1.826,1.12,1.003,1.066,-1.408],
     [.336,2.104,1.325,-.781,1.081,1.023,-1.60],
     [.404,1.515,1.091,-1.461,1.096,1.012,-1.6],
     [.461,1.24,1.012,-1.60,1.096,1.012,-1.6],
     [.50,1.163,1.012,-1.60,1.096,1.012,-1.6]
   ],u);
   const f=2*Math.atan(1/start.lens)*180/PI;
   const lens=mix(f,middle,phase(.264,.491,u))+5.1*phase(0,.19,u)*phase(.391,.214,u);
   const center=lerp3(start.center,[.5,.5],phase(0,.361,u));
   r.orbitLoom=camera([x,y,z],[tx,ty,tz],lens,center,mix(-.008,roll,phase(.138,.491,u)));
   try{shots[4].paint(r,q.old)}finally{delete r.orbitLoom}
   g.bindFramebuffer(g.FRAMEBUFFER,null);
   const grade=phase(.473,.206,u);
   filmWorkshop(r,a,mix(3.8,shots[4].blur,grade),grade,0);
 }else{
   r.s.motion=q.next;
   let stage;
   r.warpStage=data=>stage={...data,splice:[0,0,0,0],queue:[]};
   try{shots[9].paint(r,q.next)}finally{delete r.warpStage}
   const {cam,target,back,light}=stage;
   const [x,y,z,tx,ty,tz]=shots[4].travel([
     [.5,2.2085,0,0,2.041,0,0],
     [.54,2.397,0,0,2.041,0,0],
     [.603,2.877,.142,.212,2.041,0,0],
     [.71,3.563,.836,1.433,1.877,.006,-.048],
     [.871,mix(2.66,cam.eye[0],.46),mix(1.71,cam.eye[1],.59),mix(3.34,cam.eye[2],.61),1.035,.121,-.137],
     [1,...cam.eye,...target]
   ],u);
   const lens=mix(middle,36,phase(.516,.91,u));
   const center=lerp3([.5,.5],cam.center,phase(.673,1.,u));
   const angle=mix(roll,stage.roll,phase(.524,.994,u));
   Object.assign(cam,camera([x,y,z],[tx,ty,tz],lens,center,angle));
   r.flat('warp-bay',back,light);
   for(const task of stage.queue)task();
   g.bindFramebuffer(g.FRAMEBUFFER,null);
   r.flat('finish',finishGL,{fromScene:a,toScene:a,kind:0,b0:mix(3.8,shots[9].blur,phase(.61,1.,u)),b1:0,blend:0})
 }
}
