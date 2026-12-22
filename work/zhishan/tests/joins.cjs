// Check the surface change itself, away from the ordinary frame interval.
// Use the same atmosphere for both images to isolate the cut.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
const file=path.resolve(process.argv[2]||'../../outputs/织山_典藏版.html');
const root=path.resolve(__dirname,'../review/voyage');fs.mkdirSync(root,{recursive:true});
const report={sha256:require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),errors:[],views:{}};
(async()=>{
const browser=await require('./launch.cjs')(chromium);
try{
 const pg=await browser.newPage({offline:true});
 pg.on('pageerror',e=>report.errors.push(e.message));
 await pg.goto(pathToFileURL(file).href);await pg.waitForFunction(()=>studio?.tick);
 await pg.evaluate(async()=>{
   resting=true;stillAir();
   const imgs={};
   for(const [k,v] of Object.entries(DATA)){let im=new Image(); im.src='data:image/webp;base64,'+v;await im.decode();imgs[k]=im}
   const out=document.createElement('canvas'),r=new Studio(out,k=>imgs[k]);
   window.sampleJoins=(w,h)=>{
    const g=r.g;r.size(w,h);
    const checks=[[0,legTime(.00001)],[0,.976],[0,legTime(.99999)],[1,legTime(.00001)],...shellFlight.thresholds.map(t=>[1,t]),[1,legTime(.99999)],[2,.343],[2,.721],[3,.49],[4,.5],...[5,6,7,8,9,10,12,13,14,15,16].flatMap(n=>[[n,legTime(.00001)],[n,legTime(.99999)]]),[10,.599],[11,legTime(.00001)],[11,.5],[11,.756],[11,.844],[11,.899],[11,legTime(.99999)]];
    const proof=document.createElement('canvas');proof.width=w*2;proof.height=h*checks.length;
    const ctx=proof.getContext('2d');
    const rows=checks.map(([n,k],row)=>{
      const render=(t,side)=>{
        let a=stops[n],b=stops[n+1];for(let i=0;i<35;i++){let m=(a+b)/2;if(legTime(cut(m).x)<t)a=m;else b=m}
        compose(r,cut((a+b)*.5),0,[0,0],0,3.75,.28,.73);
        const data=new Uint8Array(w*h*4);
        g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,data);if(g.getError())throw Error('GL');
        ctx.drawImage(out,w*side,h*row);
        return data
      };
      const a=render(k-.0000008,0),b=render(k+.0000008,1);
      let sum=0,max=0,above=0;
      for(let i=0;i<a.length;i+=4){let u=abs(a[i]-b[i])+abs(a[i+1]-b[i+1])+abs(a[i+2]-b[i+2]);sum+=u;max=Math.max(max,u);if(u>=24)above++}
      return {n,k,transition:BOOK[n].short+'→'+BOOK[n+1].short,mean:+(sum/(3*w*h)).toFixed(5),above8:+(100*above/(w*h)).toFixed(4),max}
    });
    return {rows,proof:proof.toDataURL('image/jpeg',.9).split(',')[1]}
   }
 });
 for(let [w,h] of [[640,360],[256,552],[508,234],[398,398]]){
   const key=w+'x'+h;
   await pg.setViewportSize({width:w,height:h});
   const a=await pg.evaluate(([w,h])=>window.sampleJoins(w,h),[w,h]);
   report.views[key]=a.rows;
   console.log(key,a.rows.map(x=>x.mean).join(' '));
   fs.writeFileSync(path.join(root,'joins-'+key+'.jpg'),Buffer.from(a.proof,'base64'))
 }
 report.maximumOfMeans=Math.max(...Object.values(report.views).flat().map(r=>r.mean));
 report.passed=!report.errors.length&&report.maximumOfMeans<1;assert(report.passed)
}finally{
 fs.writeFileSync(path.join(root,'joins.json'),JSON.stringify(report,null,2));await browser.close()
}
})().catch(e=>{console.error(e);process.exitCode=1})
