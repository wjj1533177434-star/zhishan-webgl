// Analytic check in model units. Sample actual vertices, not a bounding sphere.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const js=['core','02-frame','04-workshop','07-packing'].map(n=>fs.readFileSync(path.join(root,'src',n+'.js'),'utf8')).join('\n');
const verdict=new Function(js+`
const loom=shots[4], r={s:{wall:0,treadles:0,ar:1.777,port:0,detail:0,eco:0,offset:[0,0]},grid(){},flat(){}};
let shuttle,feet=[],heddles=[],mesh;
model=(r,key,build,data)=>{
 if(key==='loom-verm'){
  shuttle=data;
  if(!mesh){mesh=new Lathe();build(mesh)}
 }
 if(key==='loom-foot')feet.push(data);
 if(key==='loom-harness')heddles.push(data)
};
function render(t){
 feet=[];heddles=[];loom.paint(r,t);
 if(!shuttle||feet.length!==2||heddles.length!==2)throw Error('check model names');
}
let minimum=1,at=0,tracked=0,worst=null,footError=0,opposition=0,positions=[],checks=0,perFrame=0;
render(0);
const bed=1.127;
for(let i=0;i<=650;i++){
 const t=i/1000;
 r.s.wall=7.0336; // nearly minimum aperture
 render(t);
 const {base,rotation,sz}=shuttle;
 const s=sin(rotation[0]),c=cos(rotation[0]),s2=sin(rotation[1]),c2=cos(rotation[1]);
 const v=mesh.v;
 if(t>0 && i%50===0)positions.push([t,...base]);
 let any=false;
 const h=abs(loom.shed);
 for(let j=0;j<v.length;j+=12){
  const a=v[j]*sz[0],b=v[j+1]*sz[1],d=v[j+2]*sz[2];
  const X=base[0]+a*c2+(d*c+b*s)*s2,Y=base[1]+b*c-d*s,Z=base[2]+(d*c+b*s)*c2-a*s2;
  if(abs(X)>.655||Z>1.007)continue;
  // The two planes are the actual pieces in bedVS, from the forward
  // cloth beam to the two slightly staggered heddles.
  const gap=min(bed+h*(1.007-Z)/(1.431-.068)-Y,Y-bed+h*(1.007-Z)/(1.431+.068));
  if(gap<minimum){at=t;minimum=gap;worst=[X,Y,Z]}
  any=true;checks++
 }
 if(any){tracked++;perFrame=i}
}
let idleMax=-1,idleMin=1,fixed=0;
for(let i=0;i<=512;i++){
 r.s.treadles=i*.032;r.s.wall=i*.032;
 render(1);
 idleMax=max(idleMax,loom.shed);idleMin=min(idleMin,loom.shed);
 fixed=max(fixed,Math.hypot(...minus(shuttle.base,[.32,1.15,1.159])));
 opposition=max(opposition,abs(heddles[0].base[1]+heddles[1].base[1]));
 for(let j=0;j<2;j++)footError=max(footError,abs(-sin(feet[j].rotation[0])*1.177-heddles[j].base[1]));
}
return {vertices:mesh.v.length/12,samples:651,at,minimum,worst,tracked,checks,lastInShedMsNormalized:perFrame,idleSamples:513,idleMax,idleMin,footError,opposition,shuttleDrift:fixed};
`)();
console.log(verdict);
verdict.passed=verdict.idleMax>.09&&verdict.idleMin<-.09&&verdict.footError<1e-8&&verdict.opposition<1e-8&&verdict.shuttleDrift<1e-8&&verdict.minimum>0&&verdict.checks>10000;
fs.writeFileSync(path.join(root,'review/loom/mechanics.json'),JSON.stringify(verdict,null,2));assert(verdict.passed);
