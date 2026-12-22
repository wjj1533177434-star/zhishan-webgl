// All calls use monotonic milliseconds. The sound player follows this clock.
// Every journey owns one deadline. A previous callback can never park a new trip.
class Transport{
 constructor(change=()=>{},now=()=>performance.now(),timer=globalThis){
   this.changed=change;this.now=now;this.timer=timer;
   this.t=0;this.goal=null;this.dir=1;this.rate=1;this.epoch=0;
   this.base=0;this.started=0;this.deadline=null;this.playing=false;
 }
 read(){
   const {t,goal,dir,rate,playing,epoch}=this;
   return {t,goal,dir,rate,playing,epoch,chapter:chapter(t)};
 }
 leave(){
   if(this.deadline!==null)this.timer.clearTimeout(this.deadline);
   this.deadline=null;this.playing=false;this.epoch++
 }
 finish(){
   if(this.goal!==null)this.t=stops[this.goal];
   this.goal=null;this.leave();this.dir=1;this.rate=1;this.changed('park');
 }
 advance(time=this.now()){
   if(!this.playing)return this.t;
   const end=stops[this.goal],next=this.base+this.dir*this.rate*max(0,time-this.started)*.001;
   if((next-end)*this.dir>=-1e-7)this.finish();
   else this.t=next;
   return this.t;
 }
 run(goal,rate=1,time=this.now()){
   this.leave();
   this.goal=goal;this.dir=stops[goal]>=this.t?1:-1;
   this.rate=this.dir<0?4:rate;
   if(abs(stops[goal]-this.t)<1e-6){this.finish();return}
   this.playing=true;this.base=this.t;this.started=time;
   const epoch=this.epoch;
   const expire=()=>{
     if(!this.playing||this.epoch!==epoch)return;
     this.advance();
     if(this.playing)this.deadline=this.timer.setTimeout(expire,max(2,Math.ceil(this.remaining()*1000)))
   };
   this.deadline=this.timer.setTimeout(expire,Math.ceil(this.remaining()*1000));
   this.changed('play');
 }
 remaining(){return this.goal===null?0:abs(stops[this.goal]-this.t)/this.rate}
 step(dir,time=this.now()){
   if(this.playing){
     const same=dir===this.dir;
     this.advance(time);
     // A key-down at the exact end of a slow frame must not start another chapter.
     if(!this.playing)return;
     if(same){
       if(dir>0&&this.rate===1)this.run(this.goal,4,time);
       return
     }
   }
   let i=0;
   if(dir<0){i=stops.length-1;while(i>=0&&stops[i]>=this.t-1e-6)i--}
   else while(i<stops.length&&stops[i]<=this.t+1e-6)i++;
   if(i===-1||i===stops.length){
     if(this.playing||this.goal!==null)this.seek(dir<0?0:duration,'park');
     return
   }
   this.run(i,1,time)
 }
 pause(time=this.now()){
   if(!this.playing)return;
   this.advance(time);if(!this.playing)return;
   this.leave();this.changed('pause')
 }
 toggle(time=this.now()){
   if(this.playing)this.pause(time);
   else if(this.goal!==null)this.run(this.goal,this.rate,time);
   else this.step(1,time)
 }
 seek(t,why='seek'){
   this.leave();this.t=clamp(t,0,duration);this.goal=null;
   this.rate=1;this.dir=1;this.changed(why)
 }
 jump(i){this.seek(stops[clamp(i,0,stops.length-1)],'jump')}
}
