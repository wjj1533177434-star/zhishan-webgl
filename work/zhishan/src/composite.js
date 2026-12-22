const finishGL=`
uniform sampler2D fromScene,toScene;
uniform float blend,b0,b1;
uniform int kind;
vec3 exposed(sampler2D data,vec2 p,float blur){
 vec4 a=texture(data,p);
 float coc=blur*abs(a.a-.5)*res.y/1100.;
 vec3 c=a.rgb;
 if(coc>.732 && eco<.5){
   vec2 dr=vec2(.65,.76);
   for(int i=0;i<10;i++){
     dr=mat2(-.737,.675,-.675,-.737)*dr;
     c+=texture(data,p+dr*sqrt((float(i)+.5)*.1)*coc/res).rgb;
   }
   c/=11.;
 }else if(eco<.5){
   // Smooth only high-contrast silhouettes, keeping the weave in the focal plane.
   vec2 h=vec2(.58,0.)/res;
   vec3 u=texture(data,p+vec2(0.,.58/res.y)).rgb;
   vec3 d=texture(data,p-vec2(0.,.58/res.y)).rgb;
   vec3 l=texture(data,p+h).rgb,r=texture(data,p-h).rgb;
   float alpha=sm(.176,.58,max(length(r-l),length(u-d)));
   c=mix(c,(r+u+d+l)*.25,alpha*.55);
 }
 return c;
}
void main(){
 vec2 p=vec2(uv.x,1.-uv.y);
 vec3 c=exposed(fromScene,p,b0);
 c+=.0125*(hash(gl_FragCoord.xy)-.5);
 C=vec4(c,1.);
}
`;
const workshopGL=finishGL.replace('void main(){',atelierLens+'\nuniform float sunlight,nearby;\nvoid main(){').replace('c+=.0125*','c=mix(c,atelier(fromScene,p,c,nearby),sunlight);c+=.0125*');
function filmWorkshop(r,a,b0,sunlight,close){
 r.flat('room-grade',workshopGL,{fromScene:a,toScene:a,kind:0,b0,b1:b0,blend:0,sunlight,nearby:close})
}
function optionsFor(i,ar){

 return shots[i].needs
}
function sceneIds(q){
 return q.x<=.00001?[q.i]:q.x>=.99999?[q.j]:[q.i,q.j]
}
function compose(r,q,detail,offset,eco,wall=0,wound=0,treadles=0){
  const g=r.g,w=r.canvas.width,h=r.canvas.height,ar=w/h;
  let id=sceneIds(q);
  r.s={res:[w,h],ar,port:ar<.93?1:0,wall,wound,treadles,detail,offset,eco};
  r.tick++;
  function draw(i,t,index){
    const tex=r.targetAt(index);
    r.s.motion=t;shots[i].paint(r,t);
    return tex
  }
  if(id.length===2){
    if(q.j===1)leafVoyage(r,q);
    else if(q.j===3||q.j===4)dyeVoyage(r,q);
    else if(q.j===5)underWarp(r,q);
    else if(q.j===15)pickUpVoyage(r,q);
    else if(q.j===6)castOff(r,q);
    else if(q.j===9)toBeam(r,q);
    else if(q.j>=10&&q.j<=14){
       warpVoyage(r,q)
    }
    else if(q.j===16||q.j===17||q.j===8)finishVoyage(r,q);
    else silkVoyage(r,q);
    r.prune();return;
  }

  const a=draw(id[0],id[0]===q.i?q.old:q.next,0);
  g.bindFramebuffer(g.FRAMEBUFFER,null);
  const b0=shots[id[0]].blur||0;
  if(id[0]===4)filmWorkshop(r,a,b0,1,1.-phase(.33,.69,q.i===4?q.old:q.next));
  else r.flat('finish',finishGL,{fromScene:a,toScene:a,kind:0,b0,b1:0,blend:0});
  r.prune();
}
