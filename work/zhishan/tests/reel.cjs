// Check the actual reel transform and guide geometry. No hardware or numerical
// integration required. Positive projection = take-up, negative = pay-out.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const run=(dir)=>{
 const js=['core','02-frame','02-reel'].map(n=>fs.readFileSync(path.resolve(dir,n+'.js'),'utf8')).join('\n');
 return new Function(js+`
 let theta,guide,tip,axle;
 model=(r,key,build,data)=>{if(key==='wheel'){theta=data.rotation[0];axle=data.base}};
 let r={s:{ar:16/9,offset:[0,0],port:0,detail:0},flat(){},grid(key,v,f,o){if(key==='filaments'){guide=o.guide;tip=o.tip}}};
 let good=0,bad=0,idle=0,angles=[],dots=[],previous;
 for(let k=419;k<=1000;k++){
  shots[2].paint(r,k/1000);
  const x=minus(tip,axle),v=minus(tip,guide);
  if(previous!==undefined&&Math.abs(theta-previous)<1e-10)idle++; else if(previous!==undefined){
   const tangent=unit(cross([theta-previous,0,0],x)),cosine=dot(tangent,unit(v));
   dots.push(cosine);if(cosine>0)good++;else bad++
  }
  previous=theta;angles.push(theta)
 }
 return {start:angles[0],end:angles.at(-1),stationary:idle,positive:good,negativeOrPerpendicular:bad,minCos:Math.min(...dots),maxCos:Math.max(...dots)}
 `)()
};
const root=path.resolve(__dirname,'..'),out={new:run(path.join(root,'src'))};
if(fs.existsSync(path.join(root,'../takeover/src/02-reel.js')))out.before=run(path.join(root,'../takeover/src'));
console.log(out);assert(out.new.stationary===71&&out.new.positive===510&&out.new.negativeOrPerpendicular===0&&out.new.minCos>.85);
fs.writeFileSync(path.join(root,'review/reel-direction.json'),JSON.stringify(out,null,2))

