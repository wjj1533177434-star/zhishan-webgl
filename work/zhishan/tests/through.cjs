// Track the real WebGL vertex shader, including its coarse grid on phones.
// The camera, seven curves, ceramic ring and slats use one coordinate system.
// Run against the release by default, or pass --src while testing a new path.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),src=path.join(root,'src'),dev=process.argv.includes('--src');
const file=path.resolve(process.argv[2]||'../../outputs/织山_典藏版.html');
const report=dev?{draft:true}:{sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')};
const save=path.join(root,dev?'../eye-studies/probe.json':'review/flight/through.json');
(async()=>{
 const browser=await require('./launch.cjs')(chromium);
 try{
  const p=await browser.newPage({offline:true,viewport:{width:960,height:540}});
  if(dev){
    const files=['core.js','story.js',...fs.readdirSync(src).filter(n=>/^\d\d.*js$/.test(n)).sort(),
        'composite.js',...fs.readdirSync(src).filter(n=>/^link-.*js$/.test(n)).sort()];
    await p.addScriptTag({content:files.map(f=>fs.readFileSync(path.join(src,f),'utf8')).join('\n')});
  }else{
    await p.goto(pathToFileURL(file).href);await p.waitForFunction(()=>studio?.tick);
    await p.evaluate(()=>{resting=true;stillAir()});
  }
  report.measurements=await p.evaluate(()=>{
    const gl=document.createElement('canvas').getContext('webgl2');
    const W=shots[2],n=W.guideNormal,G=W.guide;
    let filament;
    const dry={canvas:{width:1920,height:1080},tick:0,g:{bindFramebuffer(){},clear(){}},
       flat(){},prune(){},capture(){},targetAt(){return 1},
       grid(id,vs,frag,options,nx,ny,count){
         if(id==='filaments')filament={vs,vars:{...this.s,...options},nx,ny,count}
       }};
    const read=(s,wind=0,eco=0,zoom=0,pan=[0,0])=>{
       filament=null;compose(dry,cut(s),zoom,pan,eco,s,wind);
       if(filament?.count!==7||!filament.vars.joined)throw Error('missing filament at '+s);
       return filament.vars
    };
    const dist=(a,b)=>Math.hypot(...minus(a,b)),aperture=p=>dot(minus(p,G),n);
    const result={units:'scene lengths, seconds and degrees',frames:0,transits:0,
      maxBoreRadius:0,innerRadius:.0645-.0118,minGlazeGap:10,maxBearingGap:0,minLensGap:10,minSpoolSkin:10,separation:10,
      maxSourceDeviation:0,maxFeedError:0,maxMaterialStep:0,maxTurnError:0,formats:[]};
    read(18);
    const pr=gl.createProgram();
    function attach(type,src){
      const sh=gl.createShader(type);
      gl.shaderSource(sh,'#version 300 es\n'+src);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(pr,sh)
    }
    const vs=filament.vs.replace('void main(){',
      'out vec4 measured; out float station; uniform float samples; void main(){vec2 st=vec2(float(gl_VertexID)/samples,.0);')
      .replace('gl_Position=project(P);','gl_Position=project(P);measured=vec4(p,r);station=s;');
    attach(gl.VERTEX_SHADER,commonGL+camGL+vs);
    attach(gl.FRAGMENT_SHADER,'precision highp float;out vec4 C;void main(){C=vec4(1.);}');
    gl.transformFeedbackVaryings(pr,['measured','station'],gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(pr);
    if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);gl.enable(gl.RASTERIZER_DISCARD);
    const uniforms=Array.from({length:gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS)},(_,i)=>{
      const {name}=gl.getActiveUniform(pr,i);
      return [name,gl.getUniformLocation(pr,name)]
    });
    const tf=gl.createBuffer();
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,tf);
    const sample=(s,wind,eco)=>{
      const o=read(s,wind,eco),nx=filament.nx;
      o.samples=nx;
      for(const [key,loc] of uniforms){
        let v=o[key];if(v===undefined)throw Error('missing '+key);
        if(typeof v==='number')gl.uniform1f(loc,v);
        else gl['uniform'+v.length+'fv'](loc,v)
      }
      gl.drawArraysInstanced(gl.POINTS,0,nx+1,7);
      return {s,nx,o,angle:W.angle}
    };
    // The porcelain section is an ellipse. Measure shortest distance in
    // world units by projecting along its normal, not by scaling one axis.
    function toRim(rho,height){
      const x=rho-.0645,y=height,a=.0118**2,b=.016992**2;
      let k=0;
      for(let i=0;i<8;i++){
        const u=a*x*x/((k+a)*(k+a)),v=b*y*y/((k+b)*(k+b));
        if(i===0&&u+v<1)return -1;
        k+=(u+v-1)*.5/(u/(k+a)+v/(k+b))
      }
      return Math.sqrt((x*k/(k+a))**2+(y*k/(k+b))**2);
    }
    function check(frame,points,base){
      const {s,o,nx,angle}=frame;
      const [k,a,span]=o.axlePath;
      const pivot=plus(W.axle,[0,1.164*cos(k),1.164*sin(k)]);
      const barNormal=[0,cos(a),sin(a)];
      result.maxTurnError=max(result.maxTurnError,Math.abs(dot(minus(o.tip,pivot),barNormal)-.06246),
        Math.abs(dot(minus(o.tip,W.feedStart),barNormal)));
      // Sample the full chord on neighbouring paths, not just equal
      // parameter values. The seven approaches have different lengths.
      if(s>19.145&&s<19.845&&s%.1<.025){
        for(let i=0;i<7;i++)for(let j=0;j<7;j++)if(i!==j){
          const u=base+5*i*(nx+1),v=base+5*j*(nx+1);
          for(let a=u+5*floor(nx*.105);a<=u+5*floor(nx*.405);a+=5){
            const x=points[a],y=points[a+1],z=points[a+2];
            for(let b=v+5*floor(nx*.082);b<=v+5*floor(nx*.419);b+=5){
              if(Math.abs(points[b+4]-points[a+4])>.145)continue;
              const dx=x-points[b],dy=y-points[b+1],dz=z-points[b+2];
              const vx=points[b+5]-points[b],vy=points[b+6]-points[b+1],vz=points[b+7]-points[b+2];
              const r=clamp((dx*vx+dy*vy+dz*vz)/max(1e-15,vx*vx+vy*vy+vz*vz));
              const d=Math.sqrt((dx-vx*r)**2+(dy-vy*r)**2+(dz-vz*r)**2);
              if(d<result.separation){
                result.separation=d;
                result.closestPair=[i,j,s,points[a+4],points[b+4]]
              }
            }
          }
        }
      }
      result.frames++;
      for(let id=0;id<7;id++){
        let hits=0,seated=0;
        const start=base+5*id*(nx+1);
        const origin=W.origins[id];
        result.maxSourceDeviation=max(result.maxSourceDeviation,
          Math.hypot(points[start]-origin[0],points[start+1]-origin[1],points[start+2]-origin[2]));
        let last=0;
        for(let j=0;j<=nx;j++){
          const u=start+j*5,x=points[u],y=points[u+1],z=points[u+2],r=points[u+3],d=points[u+4];
          const X=x-G[0],Y=y-G[1],Z=z-G[2];
          const h=X*n[0]+Y*n[1]+Z*n[2];
          if(h>=0&&last<0){
            hits++;
            const beta=h/(h-last);
            const rad=Math.hypot(X+(points[u-5]-x)*beta,Y+(points[u-4]-y)*beta,Z+(points[u-3]-z)*beta)+r;
            result.maxBoreRadius=max(result.maxBoreRadius,rad);
          }
          if(Math.abs(h)<.044){
            const rho=Math.sqrt(max(0,X*X+Y*Y+Z*Z-h*h));
            const gap=toRim(rho,h)-r;
            if(Math.abs(d)<.0199){
              result.maxBearingGap=max(gap,result.maxBearingGap);
              seated++
            }
            if(gap<result.minGlazeGap){result.minGlazeGap=gap;result.closestGlaze=[s,id,d]}
          }
          last=h;
          if(j>0){
            const vx=points[u-5]-x,vy=points[u-4]-y,vz=points[u-3]-z;
            const dx=o.eye[0]-x,dy=o.eye[1]-y,dz=o.eye[2]-z;
            const t=clamp((dx*vx+dy*vy+dz*vz)/max(1e-15,vx*vx+vy*vy+vz*vz));
            const xx=dx-vx*t,yy=dy-vy*t,zz=dz-vz*t;
            const delta=Math.sqrt(xx*xx+yy*yy+zz*zz)-max(r,points[u-2]);
            if(delta<result.minLensGap){result.minLensGap=delta;result.closestLens=[s,id,d]}
            if(id===6&&d>=span&&points[u-1]<span){
              const m=(d-span)/(d-points[u-1]);
              result.maxFeedError=max(result.maxFeedError,dist([x+vx*m,y+vy*m,z+vz*m],o.tip))
            }
          }
        }
        if(seated<8)throw Error('insufficient surface samples: '+[s,id,seated]);
        if(hits!==1)throw Error('the thread misses the bore: '+[s,id,hits]);
        result.transits++;
        // Distance to the nearest side of the rotating octagon. Each
        // filament end must be buried in the silk pack, clear of the rod.
        const end=start+nx*5,y=points[end+1]-W.axle[1],z=points[end+2]-W.axle[2];
        const x=points[end]-W.axle[0],r=points[end+3];
        let gap=10;
        for(let i=0;i<8;i++){
          const phi=angle+i*PI*.25;
          const u=1.164*cos(phi),v=1.164*sin(phi),du=1.164*cos(phi+PI*.25)-u,dv=1.164*sin(phi+PI*.25)-v;
          const b=clamp(((y-u)*du+(z-v)*dv)/(du*du+dv*dv));
          gap=min(gap,Math.hypot(y-u-du*b,z-v-dv*b))
        }
        const skin=.054-.0092*Math.pow((Math.abs(x)+.0047)/.125,2)-.00048;
        result.minSpoolSkin=min(result.minSpoolSkin,skin-gap-r,gap-.0393-r)
      }
    }
    for(let [width,height,eco] of [[1920,1080,0],[390,844,1],[844,390,1],[1440,900,0]]){
      dry.canvas={width,height};
      const ar=width/height,table=[];
      let prev,pass=0,crossed=null,speed=0,safe=1,delta=0;
      let span=0,sevenInFrame=0,wheelMargin=1,minLensToGlaze=10,guideDefocus=0;
      for(let i=0;i<=875;i++){
        const t=17+i*.008;
        const cam=read(t,0,eco);
        if(prev){
          speed=max(speed,Math.acos(clamp(dot(prev.dir,cam.dir),-1,1))*(180/PI)/.008);
          if(aperture(prev.eye)<0&&aperture(cam.eye)>=0){
            pass++;
            const q=aperture(cam.eye)/(aperture(cam.eye)-aperture(prev.eye));
            crossed={time:t-q*.008,radius:dist(lerp3(cam.eye,prev.eye,q),G)}
          }
          if(t>18.14){
            delta=cam.advance-prev.advance;
            result.maxMaterialStep=max(result.maxMaterialStep,delta);
            if(delta<-.000001)throw Error('reversed take-up at '+t)
          }
        }
        if(t>=17.08&&t<19.23){
          const [x,y]=project(cam,G,ar);
          safe=min(safe,x,1-x,y,1-y)
        }
        // Duration with seven visible origins and the aperture in frame.
        if(t>=17.265&&t<=18.39){
          const margin=Math.min(...[G,...W.origins].map(p=>{
            const [x,y]=project(cam,p,ar);
            return min(x,y,1-x,1-y)
          }));
          span=margin>.026?span+.008:0;
          sevenInFrame=max(sevenInFrame,span)
        }
        if(t>=17.54&&t<=17.914){
          guideDefocus=max(guideDefocus,Math.abs(dot(minus(G,cam.eye),cam.dir)-cam.fd)/cam.fd)
        }
        if(t>=19.46&&t<=22.145){
          const [x,y]=project(cam,cam.tip,ar);
          wheelMargin=min(wheelMargin,x,y,1-x,1-y);
        }
        const h=aperture(cam.eye);
        if(Math.abs(h)<.049){
          const rho=Math.sqrt(max(0,dist(cam.eye,G)**2-h*h));
          minLensToGlaze=min(minLensToGlaze,toRim(rho,h))
        }
        prev=cam
      }
      result.formats.push({width,height,eco,pass,crossed,speed,safe,sevenInFrame,wheelMargin,minLensToGlaze,guideDefocus});
      const times=width===1920?Array.from({length:351},(_,j)=>17+j*.02):
                 Array.from({length:83},(_,j)=>17+j*.085);
      for(let t of times)table.push([t,0,eco]);
      for(let w of [.133,.301,.473,.616,3.25,12.3]){
        for(let j=0;j<=21;j++)table.push([19.33+j*.028,w,eco]);
        for(let t of [20.89,21.59,22.35,23.82])table.push([t,w,eco])
      }
      read(18,0,eco);
      const size=(filament.nx+1)*7*5,chunk=18;
      const buf=new Float32Array(size*chunk);
      gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,buf.byteLength,gl.DYNAMIC_READ);
      for(let j=0;j<table.length;j+=chunk){
        gl.beginTransformFeedback(gl.POINTS);
        const frames=table.slice(j,j+chunk).map(args=>sample(...args));
        gl.endTransformFeedback();
        gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,buf,0,size*frames.length);
        const err=gl.getError();if(err)throw Error('GL '+err);
        frames.forEach((f,index)=>check(f,buf,size*index))
      }
      const normal=read(19.55,0,eco),zoomed=read(19.55,0,eco,1,[.3,-.2]);
      if(dist(normal.eye,zoomed.eye)>1e-8||zoomed.lens<normal.lens*1.35)throw Error('unsafe lens')
    }
    return result
  });
  const q=report.measurements;
  console.log(JSON.stringify(q,null,1));
  assert(q.frames*7===q.transits);
  assert(q.maxBoreRadius<q.innerRadius&&q.minGlazeGap>0&&q.minLensGap>0);
  assert(q.maxBearingGap<.0002&&q.minLensGap>.02);
  assert(q.separation>.0056&&q.separation<.00612);
  assert(q.maxSourceDeviation<.004&&q.minSpoolSkin>0);
  assert(q.maxFeedError<.001&&q.maxMaterialStep<.03&&q.maxTurnError<1e-7);
  for(let format of q.formats){
    assert.equal(format.pass,1);
    assert(format.sevenInFrame>.298&&format.wheelMargin>.055&&format.minLensToGlaze>.015);
    assert(format.guideDefocus<.245);
    assert(format.crossed.radius<.002&&format.safe>.01&&format.speed<140)
  }
  const events=JSON.parse(fs.readFileSync(path.join(root,fs.existsSync(path.join(root,'../rushes/sound-events.json'))?'../rushes/sound-events.json':'review/dye/sound-events.json'),'utf8'));
  const cues=name=>events.filter(o=>o.shot===2&&o.event===name).map(o=>o.second);
  const [gate]=cues('guide'),[contact]=cues('lay'),reel=cues('reel');
  assert(q.formats.every(view=>Math.abs(gate-view.crossed.time)<.001));
  assert(contact>gate&&contact<22&&reel.includes(contact));
  assert(reel.length===9&&reel.slice(1).every((s,k)=>s-reel[k]>.2));
  report.sound={gate,contact,reel};
  report.passed=true
 }finally{
  fs.mkdirSync(path.dirname(save),{recursive:true});
  fs.writeFileSync(save,JSON.stringify(report,null,2));await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})

