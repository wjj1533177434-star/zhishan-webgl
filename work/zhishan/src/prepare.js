// Prepare static solids from the same modelling code while the show runs.
// A restricted file viewer can refuse blob workers. model() then builds on demand.
function prepareModels(){
 if(!studio||!window.Worker)return;
 const kernel=$('modelcode').textContent;
 const job=`
 model=(r,key,build)=>{
  if(r.pool[key])return;
  let m=new Lathe();build(m);
  const v=new Float32Array(m.v),f=new Uint32Array(m.f);
  self.postMessage({key,v,f},[v.buffer,f.buffer]); r.pool[key]=true;
 };
 const mock={pool:{},flat(){},grid(){},s:{offset:[0,0],eco:0,detail:0,ar:16/9,port:0}};
 for(const i of [2,3,4,9,10,11,12,13,14,5,15,7,16,17,8]){
  mock.s.port=0;mock.s.ar=16/9;shots[i].paint(mock,1);
  if(i===8||i===17){mock.s.port=1;mock.s.ar=.46;shots[i].paint(mock,1)}
 }
 self.close();
 `;
 try{
  const url=URL.createObjectURL(new Blob([kernel,job],{type:'text/javascript'}));
  const worker=new Worker(url);URL.revokeObjectURL(url);
  worker.onmessage=({data:{key,v,f}})=>{
   if(!studio||studio.pool[key])return;
   const m=new Lathe();m.v=v;m.f=f;
   studio.pool[key]=m.bake(studio);
  };
  worker.onerror=e=>{e.preventDefault();console.warn('按镜建模',e.message);worker.terminate()}
 }catch{ /* In-thread fallback. */ }
}

// Collect through the actual paint routes, including transition-only programs.
// No draw, image allocation, simulation advance or visible playback is involved.
function prepareShaders(){
 if(!studio)return;
 if(!studio.tick||document.hidden){setTimeout(prepareShaders,300);return}
 const device=studio,gl=device.g,job=new Map();
 const ext=gl.getExtension('KHR_parallel_shader_compile');
 const capture=(id,vs,fs)=>{if(!device.programs.has(id)&&!job.has(id))job.set(id,[vs,fs])};
 const dry={
   canvas:{width:960,height:540},tick:0,capture,
   g:{bindFramebuffer(){},clear(){}},targetAt(){return 1},prune(){},
   flat(id,fs){capture(id,planeVS,'in vec2 uv;out vec4 C;\n'+fs)},
   grid(id,vs,fs){capture(id,'layout(location=0) in vec2 st;\n'+camGL+vs,'out vec4 C;\n'+camGL+fs)}
 };
 try{
  for(let n=1;n<stops.length;n++){
    let a=stops[n-1],b=stops[n];
    for(let k=0;k<16;k++){const m=(a+b)/2;if(cut(m).x<.5)a=m;else b=m}
    for(const t of [(a+b)/2,mix(stops[n-1],stops[n],.574),stops[n]])compose(dry,cut(t),0,[0,0],0)
  }
 }catch(err){console.warn('按镜载入',err.message)}
 const backlog=[...job.keys()],waiting=[];
 const idle=window.requestIdleCallback?fn=>requestIdleCallback(fn,{timeout:126}):fn=>setTimeout(fn,32);
 function feed(){
   if(studio!==device||gl.isContextLost())return;
   if(document.hidden){setTimeout(feed,650);return}
   // Keep submissions small on tiled mobile GPUs. Avoid flushing the user's frame.
   if(backlog.length&&waiting.length<4){
     const id=backlog.shift();
     if(!device.programs.has(id)){
       const code=device.submit(id,...job.get(id));if(ext)waiting.push(code);
     }
   }
   if(waiting.length){
     const deep=waiting[0];
     if(deep.u||gl.getProgramParameter(deep.p,ext.COMPLETION_STATUS_KHR)){
        waiting.shift();
        try{device.program(deep.id)}catch(e){console.warn(e.message.slice(0,96))}
     }
   }
   if(backlog.length||waiting.length)idle(feed)
 }
 idle(feed)
}
