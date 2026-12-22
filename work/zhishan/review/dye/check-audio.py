"""Inspect the embedded soundtrack source after building it with art/score.py.
Run from any directory with the score's Python environment and Node on PATH.
Reads ../rushes when available. The packaged sound-events.json is a fallback.
"""
from pathlib import Path
import hashlib, json, subprocess
import imageio_ffmpeg, numpy as np, scipy.signal as sig
here=Path(__file__).resolve().parent
root=here.parents[1]
sr=44100
def decode(f):
    data=subprocess.check_output([imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-i',str(f),'-ar',str(sr),'-ac','2','-f','f32le','-'])
    return np.frombuffer(data,dtype='<f4').reshape(-1,2)
def db(v):return round(float(20*np.log10(max(v,1.e-10))),2)
def rms(a):return db(np.sqrt(np.mean(a.astype(np.float64)**2)))
def peak(a):return db(np.max(np.abs(a)))
mp3=root/'assets'/'score.mp3'
music=decode(mp3)
script=r"""
const fs=require('node:fs');
const body=['core','02-frame','03-dye','story'].map(s=>fs.readFileSync('src/'+s+'.js','utf8')).join('\n');
new Function(body+`
const start=stops[order.indexOf(3)-1],end=stops[order.indexOf(3)];
const kinematic=shots[3].rain.map(d=>{
 const {r,x,y,z,t,hit}=d;
 const below=y-r*.66-4.6*13.5*13.5*(hit-t)*(hit-t)-r*1.12;
 let a=start,b=end;
 for(let i=0;i<40;i++){
  const mid=(a+b)*.5;
  if(cut(mid).next<hit)a=mid;
  else b=mid;
 }
 return {below,hit,sec:(a+b)*.5}
});
console.log(JSON.stringify({stops,order,kinematic}));
`)();
"""
state=json.loads(subprocess.check_output(['node','-e',script],cwd=root))
stops=state['stops']
assert len(music)==sr*stops[-1] and np.max(np.abs(music))<1
marks=root.parent/'rushes'/'sound-events.json'
cues=json.loads((marks if marks.exists() else here/'sound-events.json').read_text())
water=[m for m in cues if m["event"]=="water"]
assert len(water)==len(state['kinematic'])==16
residual=max(abs(w['sample']-sr*k['sec']) for w,k in zip(water,state['kinematic']))
assert residual<.501 and max(abs(k['below']) for k in state['kinematic'])<1e-6
rows=[]
for n,(a,b) in enumerate(zip(stops,stops[1:])):
    part=music[sr*a:sr*b]
    tail=peak(part[-441:])
    assert tail< -60, (a,b,tail)
    rows.append({'shot':state['order'][n+1],'start_s':a,'end_s':b,'rms_dBFS':rms(part),'peak_dBFS':peak(part),'last_10_ms_peak_dBFS':tail})
def intro(x):
    v=x[round(1.72*sr):round(3.90*sr)]
    h=sig.sosfilt(sig.butter(4,[3000,8000],fs=sr,btype='bandpass',output='sos'),v,axis=0)
    return {'full_rms_dBFS':rms(v),'3_to_8_kHz_rms_dBFS':rms(h)}
reports={'sha256':hashlib.sha256(mp3.read_bytes()).hexdigest(),'frames':len(music),'rate':sr,'channels':2,'duration':len(music)/sr,'peak_dBFS':peak(music),'waterevent_count':len(water),'max_drop_offset_samples':residual,'intro':intro(music),'cues':rows}
for name in ['before','takeover']:
    path=root.parent/name/('assets/score.mp3' if name=='takeover' else 'score.mp3')
    if path.exists():reports['intro_'+name]=intro(decode(path))
print(json.dumps(reports,indent=2))
