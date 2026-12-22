// Trace actual GPU centre lines from the two workshops through the brass
// guides. The workshop uses a tilted model in room units. The working
// shuttles each have their own travelling frame in the enlarged diagram.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.join(__dirname,'..'),src=path.join(root,'src');
const dev=process.argv.includes('--src');
const file=path.resolve(process.argv[2]||'../../outputs/织山_典藏版.html');
const report=dev?{draft:true}:{sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')};
const save=path.join(root,dev?'../eye-studies/shuttle-probe.json':'review/shuttles/eye.json');
(async()=>{
 const b=await require('./launch.cjs')(chromium);
 try{
 const p=await b.newPage({offline:true,viewport:{width:960,height:540}});
 if(dev){
   const files=['core.js','story.js',...fs.readdirSync(src).filter(n=>/^\d\d.*js$/.test(n)).sort(),
                'composite.js',...fs.readdirSync(src).filter(n=>/^link-.*js$/.test(n)).sort()];
   await p.addScriptTag({content:files.map(f=>fs.readFileSync(path.join(src,f),'utf8')).join('\n')});
 }else{
   await p.goto(pathToFileURL(file).href);await p.waitForFunction(()=>studio?.tick);
   await p.evaluate(()=>{resting=true;stillAir()});
 }
 report.model=await p.evaluate(()=>{
   const gl=document.createElement('canvas').getContext('webgl2');
   const N=257,values=new Float32Array(N*8),prg=new Map(),buf=gl.createBuffer();
   gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buf);
   gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,values.byteLength,gl.DYNAMIC_READ);
   gl.enable(gl.RASTERIZER_DISCARD);
   function compile(id,v){
     const pr=gl.createProgram();
     function stage(type,src){
       const sh=gl.createShader(type);gl.shaderSource(sh,'#version 300 es\n'+src);gl.compileShader(sh);
       if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
       gl.attachShader(pr,sh);
     }
     const center=id==='silk'||id==='threaded-eye'?'O':'p';
     const test=v.replace('void main(){','out vec4 measure;void main(){vec2 st=vec2(float(gl_VertexID)/256.,fract(float(gl_VertexID)*.8623));')
          .replace('gl_Position=project(P);','gl_Position=project(P);measure=vec4('+center+',length(P-'+center+'));');
     stage(gl.VERTEX_SHADER,commonGL+camGL+test);
     stage(gl.FRAGMENT_SHADER,'precision highp float;out vec4 C;void main(){C=vec4(1.);}');
     gl.transformFeedbackVaryings(pr,['measure'],gl.INTERLEAVED_ATTRIBS);gl.linkProgram(pr);
     if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
     const keys=[];
     for(let i=0;i<gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);i++){
       const a=gl.getActiveUniform(pr,i);keys.push([a.name,a.type,gl.getUniformLocation(pr,a.name)]);
     }
     prg.set(id,{pr,keys});
   }
   function read(id,vs,opt,count){
     if(!prg.has(id))compile(id,vs);
     const {pr,keys}=prg.get(id);gl.useProgram(pr);
     for(const [name,type,u] of keys){
       const v=opt[name];
       if(v==null)continue;
       if(type===gl.INT)gl.uniform1i(u,v);
       else if(typeof v==='number')gl.uniform1f(u,v);
       else gl['uniform'+v.length+'fv'](u,v);
     }
     gl.beginTransformFeedback(gl.POINTS);gl.drawArraysInstanced(gl.POINTS,0,N,count);gl.endTransformFeedback();
     gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,values,0,N*4*count);
     return Array.from({length:count},(_,k)=>Array.from({length:N},(_,j)=>{
       const i=4*(k*N+j);
       return [values[i],values[i+1],values[i+2],values[i+3]];
     }));
   }
   // Read the metal centre and helix endpoint from the production part,
   // not from the variables passed to the thread shader.
   let guide,inner,coil,step,pose;
   const part=new Lathe();
   part.ring=(p,n,r,w)=>{if(p[0]<-.7)guide={p,r,w}};
   part.rope=(f,r,c,tag)=>{if(tag===4){coil=inner;inner=f}};
   shots[7].boat(part,0xe7230b);
   const bore=plus(guide.p,[0,0,.1]);
   const oldModel=model;
   model=(r,key,build,o)=>{if(key==='loom-verm')pose=o};
   const norm=a=>Math.hypot(...a),d=(a,b)=>norm(minus(a.slice(0,3),b));
   const fix=(a,b,c)=>[a[0]*c-a[1]*b,a[1]*c+a[0]*b,a[2]];
   const dry={canvas:{width:1920,height:1080},tick:0,flat(){},capture(){},targetAt(){return 1},prune(){},g:{bindFramebuffer(){},clear(){}},
     grid(id,v,f,o){
       let key=id,num=1;
       if(id==='silk'||id==='threaded-eye'){
         if(![2,4].includes(o.threadKind))return;
         key=o.threadKind===2?'lead':'edge';num=id==='silk'?2:1;
       }else if(id==='pavilion'){if(o.first!==417)return}
       else if(!['eave-feed','blue-feed','loom-feed'].includes(id))return;
       step[key]={o,rows:read(id,v,{...this.s,...o},num)};
     }};
   const res={frames:0,passages:{},innerToBore:0,outerToBore:0,inOut:0,turnToCoil:0,
      radiusDrift:0,packedGap:0,loopGap:0,minClearance:1,minAxial:1,minBoard:1,spindle:1,views:[]};
   function check(seq,origin,axis,size,sign,t,tag){
     const a=seq.at(-1),b=seq.at(-2);
     const gap=d(origin,a)/size;
     const axial=dot(unit(minus(b.slice(0,3),a)),axis)*sign;
     if(sign===1&&gap>res.outerToBore){res.outerToBore=gap;res.worstBore={t,tag,origin,a}}
     if(sign!==1)res.innerToBore=max(res.innerToBore,gap);
     if(axial<res.minAxial){res.minAxial=axial;res.angleAt={t,tag}}
     if(tag!=='silk-pavilion')res.radiusDrift=max(res.radiusDrift,abs(a[3]/size-silkSize.radius));
     for(const point of seq){
       const v=scale(minus(point.slice(0,3),origin),1/size);
       if(norm(v)>.097)continue;
       const gap=Math.hypot(dot(v,axis),norm(cross(axis,v))-guide.r)-guide.w-point[3]/size;
       if(gap<0){
         res.hits??={};let v=res.hits[tag]??={from:t};v.to=t;
       }
       if(gap<res.minClearance){res.minClearance=gap;res.clearanceAt={t,tag,origin,axis,v,index:seq.indexOf(point)}}
     }
     res.passages[tag]=(res.passages[tag]||0)+1;
   }
   function at(t,w=1920,h=1080){
     step={};pose=null;dry.canvas.width=w;dry.canvas.height=h;
     compose(dry,cut(t),0,[0,0],0,t);
   }
   try{
     // Independent rotations in X, Y, Z order, as applied to the actual wood.
     for(let i=0;i<=450;i++){
       const t=37.25+i/50;at(t);
       const {base,rotation:[a,b,c],sz:[k]}=pose;
       const turn=([x,y,z])=>{
         let Y=y*cos(a)-z*sin(a),Z=z*cos(a)+y*sin(a);
         return fix([x*cos(b)+Z*sin(b),Y,Z*cos(b)-x*sin(b)],sin(c),cos(c));
       };
       const pin=plus(base,scale(turn(guide.p),k)),axis=turn([-1,0,0]);
       const path=step['loom-feed'].rows[0];
       check(path,pin,axis,k,1,t,'workshop');
       res.turnToCoil=max(res.turnToCoil,d(coil(1),inner(0)));
       res.innerToBore=max(res.innerToBore,d(guide.p,inner(1)));
       res.inOut=max(res.inOut,d(path.at(-1),plus(base,scale(turn(inner(1)),k)))/k);
       res.frames++;
     }
     for(let frame=0;frame<=895;frame++){
       const t=98.56+frame/50;at(t);
       const state=shots[6].action(sceneIds(cut(t)).includes(6)?cut(t).next:0);
       for(const [id,ship,k] of [['eave-feed',state.red,0],['blue-feed',state.blue,1]]){
         if(!step[id])continue;
         const {o,rows:[ins]}=step[id];
         check(ins,bore,[-1,0,0],1,-1,t,'inside');
         for(const [x,y,z,r] of ins){
           if(x<-.582)continue;
           let gap=Math.hypot(y-(shots[15].tube?.[1]||0),z-(shots[15].tube?.[2]||.108))-silkSize.stockRadius(x)-r;
           if(gap<res.spindle){res.spindle=gap;res.woodAt={x,t}}
         }
         const s=sin(ship.angle),c=cos(ship.angle);
         const pin=plus(ship.base,fix(bore,s,c)),axis=[-c,-s,0];
         if(step.pavilion){
           const {o,rows:[seq]}=step.pavilion;
           const port=plus(o.leadRoot,pin);
           check(seq,port,axis,1,1,t,'silk-pavilion');
           res.inOut=max(res.inOut,d(seq.at(-1),plus(o.leadRoot,plus(ship.base,fix(ins.at(-1),s,c)))));
           continue;
         }
         const outside=step.lead.rows[k],edge=step.edge.rows[k];
         check(outside,pin,axis,1,1,t,k?'jade':'red');
         res.inOut=max(res.inOut,d(outside.at(-1),plus(ship.base,fix(ins.at(-1),s,c))));
         res.packedGap=max(res.packedGap,d(edge[0],[k?12.601:-12.601,.658,k?.0335:-.0335]));
         if(ship.pick[0]<=-55.){
           res.loopGap=max(res.loopGap,d(outside[0],edge.at(-1)));
           if(k===0)for(const q of [...edge,...outside])res.minBoard=min(res.minBoard,q[2]+.211-q[3]);
         }
       }
       res.frames++;
     }
     for(const [w,h] of [[1440,900],[1920,1080],[1432,768],[390,844],[320,720],[820,820]]){
       let best=-Infinity,from,to;
       for(let j=0;j<=64;j++){
         const t=104.4+.02*j;at(t,w,h);
         let margin=1;
         for(const key of ['edge','lead']){
           const {rows,o}=step[key];
           for(const pos of rows[0]){
             const [x,y]=project(o,pos.slice(0,3),w/h);
             margin=min(margin,x,y,1-x,1-y);
           }
         }
         if(margin>0){from??=t;to=t}
         best=max(best,margin);
       }
       res.views.push({w,h,best,from,to});
     }
     if(gl.getError())throw Error('feedback error');
   }finally{model=oldModel}
   return res;
 });
 const s=report.model;
 report.passed=s.frames>1300&&s.passages.workshop>=450&&s.passages.red>600&&s.passages.jade>300&&s.passages['silk-pavilion']>40&&
   Math.max(s.inOut,s.innerToBore,s.outerToBore,s.turnToCoil,s.radiusDrift,s.loopGap,s.packedGap)<.000004&&
   s.minClearance>0&&s.minAxial>.92&&s.minBoard>=0&&s.spindle>-.0001&&s.views.every(v=>v.best>.01);
 console.log(JSON.stringify(report));assert(report.passed);
 }finally{fs.writeFileSync(save,JSON.stringify(report,null,2));await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
