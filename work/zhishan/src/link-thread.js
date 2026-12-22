// The last brush stroke, an ephemeral pavilion of silk and the winding
// spindle share one camera, one desk and one depth buffer, in both directions.
function pickUpVoyage(r,q){
 const g=r.g,tex=r.targetAt(0),u=legTime(q.x),{ar,port,detail}=r.s;
 const version=globalThis.pavilionStudy||2;
 let drawing;
 r.onInk=data=>drawing=data;
 r.s.motion=q.old;
 try{shots[5].paint(r,q.old)}finally{delete r.onInk}
 const {cam:beg,nib,draw}=drawing;
 const bank=[0,4.68,0], keep=phase(0,.291,u);
 const throwInk=phase(.044,.245,u);
 const day=phase(.02,.239,u)*phase(.933,.734,u);
 r.atPavilion=(end,tube,contact,tail)=>{
   const src=beg.eye,dst=plus(end.eye,bank);
   const startAim=plus(src,scale(beg.dir,beg.fd)),endAim=plus(dst,scale(end.dir,end.fd));
   const ratio=clamp(1.36/ar,1,3.74),p=phase(1.43,.53,ar);
   const farView=1+.479*(ratio-1),wrap=1+.44*p;
   const rest=shots[15].bankAt(q.next,1.5);
   const a=[0,...src,...startAim,-.137,38],b=[1,...dst,...endAim,rest,34.87];
   const main=[
    a,
    [.121,1.529*farView,-1.998*wrap,3.361*wrap,.18,-.003,.155,-.049,35.7+6*p],
    [.251,2.698*farView,-3.113*farView,2.139*wrap,.039,-.076,.711,-.032,37+7*p],
    [.394,1.332*farView,-3.786*farView,1.35*wrap,.062,-.012,.816,.014,37+6*p],
    [.497,.264,-3.314*farView,.995,.037,-.063,.754,-.024,37+7*p],
    [.591,-.056,-1.53,.469,-.048,.039,.353,-.061,54+12*p],
    [.68,-.067,-.217,.41,.077,1.085,.356,-.054,61+12*p],
    [.751,.02,.881,.485,-.04,2.518,.339,.082,55+16*p],
    [.824,.163,1.893,.813,-.263,4.161,.426,.142,42+18*p],
    [.913,.581,2.641-.633*p,1.768*wrap,-.136,4.724,.437,.025,37+10*p],
    b];
   const track=version===1?[a,[.181,1.412,-1.391,2.03,.47,.081,.107,.07,40],
      [.412,1.86,-.817,1.042,.32,.406,.32,-.13,48],[.67,.27,.266,.721,-.047,2.216,.322,-.17,54],
      [.821,-.472,2.239,.708,-.333,4.67,.418,.16,48],b]:
     version===3?[a,[.146,-.186,-2.437*wrap,3.152*wrap,.151,.104,.113,-.36,38],
      [.272,-1.74*farView,-2.834*farView,1.72,.11,.0,.72,-.19,39+9*p],
      [.409,-2.577*farView,-.213,1.339,.011,.0,.831,.143,39+11*p],
      [.561,-1.587,1.386,1.758,.0,.06,.717,.37,51+11*p],
      [.683,-1.482,.799,2.981,-.146,1.057,.291,.272,55+9*p],
      [.805,-.726,.936,1.814,-.061,3.311,.324,-.193,47+12*p],
      [.907,.129,2.064,1.239,-.238,4.61,.437,-.399,36+6*p],b]:main;
   const [x,y,z,tx,ty,tz,roll,fov]=shots[4].travel(track,u);
   const center=lerp3(lerp3(beg.center,[.5,.486],keep),end.center,phase(.778,1,u));
   const eye=[x,y,z],aim=[tx,ty,tz];
   // Use height above the sketch as the horizon during the skim. In the
   // doorway the usual up-vector becomes parallel to the viewing direction.
   const horizon=phase(.018,.221,u)*phase(.977,.771,u);
   const view=camera(eye,aim,fov,center);
   const horizontal=unit(cross(view.dir,[0,1.-horizon,horizon]));
   const banked=Math.atan2(dot(horizontal,view.up),dot(horizontal,view.side));
   const bow=(shots[15].bankAt(q.next,ar)-rest)*phase(.637,1,u);
   const cam=camera(eye,aim,fov,center,roll+banked+bow);
   const dock=shots[6].action(0).red;
   const landing=plus(bank,tail);
   const origin=minus(bank,dock.base);
   const local={...cam,eye:minus(cam.eye,bank)};
   return {camera:local,contact:phase(.827,.889,u),day:phase(.002,.182,u)*phase(1,.887,u),draw(){
      if(u<.899){
        const tip=plus(nib,scale([2.244,1.74,1.23],throwInk));
        const rim=1.6+8.8*(1.-phase(.013,.22,u));
        draw(cam,tip,rim,day);
        const params={...cam,take:u,shade:day,leadEnd:landing,leadRoot:origin,edgeY:rim,flight:version};
        silkPavilion(r,params);
      }else shots[6].benchLead(r,local,1-phase(.899,.991,u));
   }};
 };
 r.s.motion=q.next;
 try{shots[15].paint(r,q.next)}finally{delete r.atPavilion}
 g.bindFramebuffer(g.FRAMEBUFFER,null);
 const blur=mix(shots[5].blur,shots[15].blur,u)+sin(PI*u)*(2.6+7.*phase(.456,.625,u)*phase(.862,.723,u));
 r.flat('finish',finishGL,{fromScene:tex,toScene:tex,b0:blur,b1:0,kind:0,blend:0})
}
