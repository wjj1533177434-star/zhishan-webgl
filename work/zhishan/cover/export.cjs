const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
(async()=>{
const b=await require('../tests/launch.cjs')(chromium)
try{
const p=await b.newPage(),urls=[];
for(const [width,height,n] of [[1920,1080,'16x9'],[1440,1080,'4x3']]){
await p.setViewportSize({width,height});await p.goto(require('url').pathToFileURL(__dirname+'/poster.html').href);await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
const dest='outputs/织山_'+n+'.jpg';
const raw=await p.screenshot({path:dest,type:'jpeg',quality:97});console.log(dest,raw.length);urls.push('data:image/jpeg;base64,'+raw.toString('base64'))
}
await p.setViewportSize({width:800,height:301});await p.goto('about:blank');await p.setContent('<body style="background:#111;margin:0;display:flex;align-items:center;justify-content:space-around"><img width="440" src="'+urls[0]+'"><img width="330" src="'+urls[1]+'">');await p.screenshot({path:__dirname+'/check.png'})
}finally{await b.close()}
})()
