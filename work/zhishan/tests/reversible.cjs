// Compare the real offline shaders twice, using the same story coordinates and
// a fixed environmental phase. Tests the image itself, including the depth buffer.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
const file=path.resolve(process.argv[2]||'../../outputs/织山_典藏版.html');
const root=path.resolve(__dirname,'../review/voyage');fs.mkdirSync(root,{recursive:true});
const result={sha256:require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),errors:[],views:{}};
const write=()=>fs.writeFileSync(path.join(root,'reversible.json'),JSON.stringify(result,null,2));
(async()=>{
 const b=await require('./launch.cjs')(chromium);
 try{
 for(const [W,H,S,eco] of [[720,405,248,0],[390,844,134,1]]){
   const key=W+'x'+H;
   const page=await b.newPage({offline:true,viewport:{width:W,height:H}});
   page.on('pageerror',e=>result.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')result.errors.push(m.text().slice(0,160))});
   await page.goto(pathToFileURL(file).href);await page.waitForFunction(()=>studio?.tick);
   const rows=result.views[key]=[];
   await page.evaluate(async ([w,h,eco])=>{
     resting=true;stillAir();
     const imgs={};
     for(const [k,v] of Object.entries(DATA)){let im=new Image(); im.src='data:image/webp;base64,'+v;await im.decode();imgs[k]=im}
     const out=document.createElement('canvas');
     const r=new Studio(out,k=>imgs[k]);r.size(w,h);
     window.cueProof=(n,cell)=>{
       const g=r.g;
       let start=stops[n],end=stops[n+1],width=end-start;
       const find=x=>{let a=start,b=end;for(let i=0;i<38;i++){let m=(a+b)/2;if(cut(m).x<x)a=m;else b=m}return (a+b)/2};
       const inT=find(.0000101),outT=find(.9999899);
       // Sample equally in elapsed time, including just inside and outside the joins.
       const t=[find(.0000099),inT,...Array.from({length:25},(_,k)=>mix(inT,outT,(k+1)/26)),outT,find(.9999901)];
       const bucket=[0,5,9,14,19,23,28];
       const contact=document.createElement('canvas');contact.width=cell*bucket.length;contact.height=Math.round(h/w*cell);
       const ctx=contact.getContext('2d');ctx.imageSmoothingQuality='high';
       function read(when){
         compose(r,cut(when),0,[0,0],eco,3.75,.28,.73);
         const data=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,data);
         if(g.getError())throw Error('WebGL '+n);
         return data
       }
       const diff=(a,b,skip=4)=>{
        let sum=0,max=0,count=0,changed=0;
        for(let i=0;i<a.length;i+=skip){
          const d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
          sum+=d;if(d>max)max=d;if(d)changed++;count++
        }
        return [+(sum/(count*3)).toFixed(5),max,changed]
       };
       let ref=[],deltas=[];
       for(let i=0;i<t.length;i++){
         const buf=read(t[i]);if(i!==0)deltas.push(diff(ref.at(-1),buf,32)[0]);
         if(bucket.includes(i))ctx.drawImage(out,cell*bucket.indexOf(i),0,cell,contact.height);
         ref.push(buf);
       }
       let maxDiff=0,mismatch=0,repeats=0,control=0,at=null;
       for(let i=t.length-1;i>=0;i--){
        const m=diff(ref[i],read(t[i]));if(m[2]){const duplicate=diff(ref[i],read(t[i]));repeats+=duplicate[2];control=Math.max(control,duplicate[1]);at=+t[i].toFixed(4)}
        maxDiff=Math.max(maxDiff,m[1]);mismatch+=m[2]
       }
       const peak=Math.max(...deltas);
       return {row:{n,from:BOOK[n].short,to:BOOK[n+1].short,enter:+inT.toFixed(4),exit:+outT.toFixed(4),tested:t.length,maxRGBSumDifference:maxDiff,pixelsUnmatched:mismatch,lastMismatch:at,repeatsUnmatched:repeats,repeatMaximum:control,
       adjacentMeanDifferences:deltas,entryDiff:deltas[0],exitDiff:deltas.at(-1),peakDiff:peak,peakAt:+t[deltas.indexOf(peak)+1].toFixed(4)},img:contact.toDataURL('image/jpeg',.945).split(',')[1]};
     }
   },[W,H,eco]);
   for(let n=0;n<17;n++){
     const {row,img}=await page.evaluate(([i,s])=>cueProof(i,s),[n,S]);
     fs.writeFileSync(path.join(root,key+'-'+String(n+1).padStart(2,'0')+'.jpg'),Buffer.from(img,'base64'));
     rows.push(row);write();console.log(key,n,row.pixelsUnmatched,row.entryDiff,row.exitDiff,row.peakDiff)
   }
   await page.close()
 }
 const stats=Object.values(result.views).flat();
 result.identical=stats.every(v=>!v.pixelsUnmatched);
 result.withinOneCodeValue=stats.every(v=>v.maxRGBSumDifference<=1);
 result.deltaPixels=stats.reduce((a,x)=>a+x.pixelsUnmatched,0);
 assert(!result.errors.length);assert(result.withinOneCodeValue);result.passed=true
 }finally{write();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

