const fs=require('fs'),{chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path');
(async()=>{
const browser=await require('../tests/launch.cjs')(chromium);
try{
const p=await browser.newPage({offline:true,viewport:{width:1920,height:1080}});
await p.goto(pathToFileURL(path.resolve(__dirname,'../../../outputs/织山_典藏版.html')).href);
await p.waitForFunction(()=>studio?.tick&&!dirty);
await p.addStyleTag({content:'html,body,#stage{background:transparent!important}body>:not(#stage),#stage>:not(#caption){display:none!important}#caption{opacity:1!important;transform:none!important} #verse #words{font-size:1.48vw} #verse .captionline{font-size:1.17vw} #verse{text-shadow:0 2px 6px #020c0fe6} body[data-s="5"] #verse,body[data-s="8"] #verse{text-shadow:0 1px 5px #fff0cb} body[data-s="15"] #verse{top:18%}'});
const cues=await p.evaluate(async()=>{resting=true;stillAir();await document.fonts.ready;return BOOK.map((c,i)=>({at:c.at,tag:c.short,title:c.title,shot:c.shot,win:Array.from({length:1571},(_,q)=>q/10).filter(t=>{const a=cut(t);return a.who===i&&a.alpha>.48})})).map(x=>({...x,win:[x.win[0],x.win.at(-1)]}))});
for(const [i,c] of cues.entries()){
c.xy=await p.evaluate(async i=>{tr.jump(i);caption(cut(stops[i]));await document.fonts.ready;await new Promise(requestAnimationFrame);let r=document.getElementById(i?'verse':'intro').getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)},i);
console.log(i,c.at,c.title,c.win,c.xy);
await p.screenshot({path:path.join(__dirname,i+'.png'),omitBackground:true,animations:'disabled'});
}
fs.writeFileSync(path.join(__dirname,'cards.json'),JSON.stringify(cues,null,2))
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
