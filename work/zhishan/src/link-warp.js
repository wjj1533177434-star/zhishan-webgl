// One set, one set of ends. Each following move departs from the preceding
// lens and reuses the full geometry rather than exchanging two cropped views.
function warpVoyage(r,q){
 const g=r.g,a=r.targetAt(0);
 r.s.motion=q.next;
 shots[q.j].paint(r,q.next);
 g.bindFramebuffer(g.FRAMEBUFFER,null);
 r.flat('finish',finishGL,{fromScene:a,toScene:a,kind:0,b0:mix(shots[q.i].blur,shots[q.j].blur,q.x),b1:0,blend:0})
}

