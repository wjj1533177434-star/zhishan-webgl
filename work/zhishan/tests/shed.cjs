// Numerical checks of the loaded hull, aperture, brass eye and framing.
// Run from the editable project with node tests/shed.cjs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'src');
const files=['core.js','story.js',...fs.readdirSync(dir).filter(n=>/^\d+.*\.js$/.test(n))];
const code=files.map(n=>fs.readFileSync(path.join(dir,n),'utf8')).join('\n');
const result=new Function(code+`
const sh=shots[6],sides=['red','blue'],m=new Lathe();
shots[7].boat(m,0xcf2303);
const mesh=m.v;
let best=8,minimum={},checks=0,drift=0,err=0,interference=0;
const views=[1.865,16/9,1.22,.98,.76,390/844,320/720].map(ar=>({ar,out:0,edge:0,worst:1,at:0,frames:0}));
function incline(y){const u=max(0,y-.736);return u<.91?u:.91+.296*(1-Math.exp((.91-u)/.296))}
for(let i=0;i<=1200;i++){
 const t=i/1200,state=sh.action(t);
   if(abs(state.red.pick[3]+state.blue.pick[3])>1e-7||state.red.pick[1]!==state.blue.pick[1]||state.red.pick[2]!==state.blue.pick[2])throw Error('separate sheds');

 for(let key of sides){
   const {angle,base,eye,pick}=state[key];
   let c=cos(angle),s=sin(angle);
   const inv=sh.local({eye,side:[1,0,0],up:[0,1,0],dir:[0,0,-1]},state[key]);
   drift=max(drift,Math.hypot(...minus(inv.eye,silkSize.eye)));
   let lo=Infinity,hi=-Infinity;
   for(let j=0;j<mesh.length;j+=12){
     const x=mesh[j]*c-mesh[j+1]*s+base[0],y=mesh[j]*s+mesh[j+1]*c+base[1],z=mesh[j+2]+base[2]+.1;
     const open=1.-(x<0?state.red:state.blue).pick[2];
     const n=clamp(round((abs(x)-.061-.402*open*incline(y))/.228),0,55);
     lo=min(lo,x);hi=max(hi,x);
     
     const dx=abs(x)-.061-.402*open*incline(y)-.228*n;
     if(abs(dx)>.25)continue;
     const myWarp=(x<0?state.red:state.blue);
     const dz=z-myWarp.pick[3]*incline(y)*(n%2?-1:1)-.009*sin(n*9.2)*phase(1.9,4,y);
     // Bound the distance to the sloped warp using its maximum slope.
     const dist=sqrt((dx*dx+dz*dz)/(1+.86*.86))-.014;
     if(dist<best){best=dist;minimum={key,t,x,y,z,n,dx,dz}}
     checks++;
   }
   if(key==='red')state.latest=hi;
   else interference=max(interference,state.latest-lo);
 }
 if(t>=.2155&&t<=.808)for(const row of views){
   const {ar}=row,cam=sh.lens({s:{ar,port:ar<.93?1:0,offset:[0,0],detail:0}},t,state).cam;
   let visible=-Infinity;
   for(const ship of [state.red,state.blue]){
     let margin=1;const s=sin(ship.angle),c=cos(ship.angle);
     for(const [x,y] of [[-.876,0],[.876,0],[0,.141],[0,-.141]]){
       const [u,v]=project(cam,plus(ship.base,[x*c-y*s,x*s+y*c,.1]),ar);
       margin=min(margin,u,1-u,v,1-v);
     }
     visible=max(visible,margin);
   }
   if(visible<row.worst){row.worst=visible;row.at=t}
   if(visible<0)row.edge++;
   if(visible<-.25)row.out++;
   row.frames++;
 }
}
return {hullVertices:mesh.length/12,frames:1201,checks,clearance:best,minimum,eyeError:drift,interference,views}
`)();
result.passed=result.clearance>0&&result.eyeError<1e-9&&result.interference<1e-7&&result.views.every(x=>x.edge===0);
const output=path.join(root,'review/shuttles');fs.mkdirSync(output,{recursive:true});
fs.writeFileSync(path.join(output,'measure.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result));assert(result.passed);
