// The last red return sits on the outside of the right-hand post.
// Numbers on either side of this shot describe *the same camera*.
// Set the ratio with the weft diameter. The warp spacing subsequently
// closes down as we leave the enlarged diagram. Only the spacing changes.
const postStudy=(()=>{
 const scaleToCloth=shots[7].boatSize;
 const datum=[36.5/56,-.422-.73*scaleToCloth,0];
 const map=p=>plus(datum,scale(p,scaleToCloth));
 function ride(r,u,t){
   const {ar,port,detail,offset}=r.s;
   const start=shots[6].lens(r,1);
   return {
     settled:phase(.367,.537,u),
     rig(dst){
       const pos=map(start.cam.eye),aim=map(start.aim);
       const dest=plus(dst.eye,scale(dst.dir,dst.fd));
       const xBasis=unit(cross(dst.dir,[0,1,0]));
       const roll=Math.atan2(dot(dst.side,cross(xBasis,dst.dir)),dot(dst.side,xBasis));
       const open=max(1,1.29/ar)*(1-.44*detail);
       function at(k,x,y,z,a,b,angle,fov){
         const eye=plus([a,b,0],scale([x+offset[0]*z*.46,y+offset[1]*z*.4,z],open));
         return [k,...eye,a,b,0,angle,fov]
       }
       const [x,y,z,a,b,c,turn,fov]=shots[4].travel([
         [0,...pos,...aim,start.rot,start.fov],
         at(.174,.074,-.216,.359,.654,-.417,-.046,34.4),
         at(.339,.159,-.209,.247,.644,-.419,-.183,35.8),
         at(.477,.142,-.244,.293,.621,-.412,-.223,36.6),
         at(.652,-.008,-.254,.461,.619,-.387,-.121,36.3),
         at(.786,-.218,-.428,.733,.577,-.343,.041,36.5),
         [1,...dst.eye,...dest,roll,36.2]
       ],u);
       const rest=phase(.809,.984,u);
       const center=lerp3(lerp3(start.cam.center,[.51,port?.423:.533],phase(.0,.49,u)),dst.center,phase(.705,.993,u));
       return camera(lerp3([x,y,z],dst.eye,rest),lerp3([a,b,c],dest,rest),mix(fov,36.2,rest),center,mix(turn,roll,rest));
     },
     rows(cam,set){
       if(u>=.552){ r.flat('packing',shots[7].cloth,set);return }
       const under=r.targetAt(1);
       r.flat('packing',shots[7].cloth,set);
       r.targetAt(0);
       r.micro={under,clothMap:'close',ratio:scaleToCloth,basePoint:datum,travel:u,
         pitch:mix(.228,1/(56*scaleToCloth),phase(.01,.469,u)),
         cam:{...cam,eye:scale(minus(cam.eye,datum),1/scaleToCloth),fd:cam.fd/scaleToCloth}};
       try {r.s.motion=1;shots[6].paint(r,1)}
       finally{r.s.motion=t;delete r.micro}
       r.g.clear(r.g.DEPTH_BUFFER_BIT);
     }
   };
 }
 return {ride,datum,scaleToCloth}
})();
function silkVoyage(r,q){
 if(q.j===2){alongSilk(r,q);return}
 const g=r.g,u=legTime(q.x);
 const plate=r.targetAt(0);
 r.s.motion=q.next;
 r.pickStudy=postStudy.ride(r,u,q.next);
 try{shots[7].paint(r,q.next)}
 finally{delete r.pickStudy}
 g.bindFramebuffer(g.FRAMEBUFFER,null);
 r.flat('finish',finishGL,{fromScene:plate,toScene:plate,kind:0,b0:mix(shots[6].blur,shots[7].blur,phase(.25,.97,u)),b1:0,blend:0});
}
