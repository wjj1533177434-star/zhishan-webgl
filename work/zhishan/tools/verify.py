"""Full decode, stream descriptions, sound alignment and contact sheets.
Input is the final mux. Both studies must match the master frame for frame."""
from pathlib import Path
import json, os, re, subprocess, hashlib, wave
import numpy as np
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parents[1]
out=root.parents[1]/'outputs'
folder=root/'review'/'print'
render=json.loads((folder/'render.json').read_text('utf8'))
ff=os.getenv('FFMPEG')
if not ff:
    import imageio_ffmpeg
    ff=imageio_ffmpeg.get_ffmpeg_exe()
def sha(p):
    with p.open('rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()
def ffout(*a):
    return subprocess.check_output([ff,'-nostdin','-nostats','-loglevel','error','-xerror',*map(str,a)])
def desc(p):
    raw=subprocess.run([ff,'-hide_banner','-i',str(p)],capture_output=True).stderr.decode('utf8')
    return [s.strip() for s in raw.splitlines() if 'Duration:' in s or 'Stream #' in s]
def strip(p,at,fn,ncol,width,offset=0):
    frames=[round(t*50) for t in at]
    height=round(width*9/16)
    select='+'.join('eq(n\\,'+str(x)+')' for x in frames)
    contents=ffout('-i',p,'-map','0:v:0','-an','-vf','select='+select+',scale='+str(width)+':'+str(height)+':flags=lanczos',
        '-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','-')
    each=width*height*3
    assert len(contents)==each*len(at)
    img=Image.new('RGB',(ncol*width,(height+20)*((len(at)+ncol-1)//ncol)),(15,27,27))
    draw=ImageDraw.Draw(img); hashes=[]
    for i,n in enumerate(frames):
        block=contents[i*each:(i+1)*each]
        hashes.append(hashlib.sha256(block).hexdigest())
        frame=Image.frombytes('RGB',(width,height),block)
        x,y=i%ncol*width,i//ncol*(height+20)
        img.paste(frame,(x,y));n+=round(50*offset)
        draw.text((x+6,y+height+2),'%02d:%02d.%02d'%(n//3000,n//50%60,n%50*2),fill=(250,218,155))
    img.save(folder/fn,quality=95,subsampling=0)
    return hashes
def still(movie,study,at,name):
    """Save an exact release frame. Check both independently seeked streams."""
    assert abs(at*50-round(at*50))<1e-7
    def decode(src,t):
        return ffout('-ss',f'{t:.2f}','-i',src,'-map','0:v:0','-frames:v','1','-an','-pix_fmt','rgb24','-f','rawvideo','-')
    rgb=decode(movie,at)
    assert len(rgb)==1920*1080*3 and rgb==decode(study,at-102)
    blob=ffout('-ss',f'{at:.2f}','-i',movie,'-map','0:v:0','-frames:v','1','-an','-pix_fmt','rgb24','-c:v','png','-f','image2pipe','-')
    dst=out/name
    tmp=dst.with_suffix('.new.png')
    tmp.write_bytes(blob)
    with Image.open(tmp) as i:
        assert i.size==(1920,1080) and i.tobytes()==rgb
    os.replace(tmp,dst)
    return {'file':name,'second':at,'frameZeroBased':round(at*50),'sha256':sha(dst)}
def video_md5(p,start,duration):
    return ffout('-ss',start,'-t',duration,'-i',p,'-map','0:v:0','-an','-pix_fmt','yuv420p','-f','md5','-').decode().strip()
def check(p,seconds,at,sha256):
    assert sha(p)==sha256
    lines=desc(p)
    assert len(lines)==3 and ('00:%02d:%02d.00'%(seconds//60,seconds%60)) in lines[0]
    assert 'Video: h264' in lines[1] and '1920x1080' in lines[1] and '50 fps' in lines[1] and 'yuv420p(tv, bt709,' in lines[1]
    assert 'Audio: aac' in lines[2] and '44100 Hz, stereo' in lines[2]
    txt=ffout('-progress','pipe:1','-i',p,'-map','0:v:0','-map','0:a:0','-f','null','-').decode()
    res=dict(line.split('=',1) for line in txt.splitlines() if '=' in line)
    assert int(res['frame'])==seconds*50 and res['progress']=='end' and int(res['drop_frames'])==0 and int(res['dup_frames'])==0
    audio=np.frombuffer(ffout('-i',p,'-map','0:a:0','-vn','-f','f32le','-'),dtype='<f4').reshape(-1,2)
    with wave.open(str(root.parent/'rushes/score.wav'),'rb') as inp:
        assert inp.getsampwidth()==2 and inp.getnchannels()==2 and inp.getframerate()==44100
        inp.setpos(44100*at)
        wavepart=np.frombuffer(inp.readframes(44100*seconds),dtype='<i2').reshape(-1,2).astype('f')/32768
    assert abs(len(audio)-len(wavepart))<1025 and len(audio)>=len(wavepart)
    correlation=float((wavepart*audio[:len(wavepart)]).mean()/(wavepart.std()*audio[:len(wavepart)].std()))
    peak=float(20*np.log10(abs(audio).max()))
    assert correlation>.98 and peak<0
    s={'sha256':sha256,'streams':lines,'seconds':seconds,'frames':int(res['frame']),'audioFramesInclPadding':len(audio),
       'samplePeakDbFS':round(peak,3),'zeroLagStereoCorrelationWithPCM':round(correlation,6),'dupFrames':int(res['dup_frames']),'dropped':int(res['drop_frames']),'end':res['progress']}
    print(p.name,s['frames'],s['samplePeakDbFS'],s['zeroLagStereoCorrelationWithPCM'],flush=True)
    return s
movie=out/'织山_无字连映.mp4'
study=out/'织山_双梭近景.mp4'
flight=out/'织山_寻丝到合绪.mp4'

if __name__=='__main__':
    report={'ffmpeg':ffout('-version').decode().splitlines()[0],'sha256':render['sha256']}
    report['master']=check(movie,157,0,render['movie'])
    report['study']=check(study,15,102,render['preview']['sha256'])
    report['studyPixels']=video_md5(study,0,15)
    assert report['studyPixels']==video_md5(movie,102,15)
    report['flight']=check(flight,12,12,render['flight']['sha256'])
    report['flightPixels']=video_md5(flight,0,12)
    assert report['flightPixels']==video_md5(movie,12,12)
    report['sameDecodedPixels']=True
    report['stills']=[still(movie,study,s,n) for s,n in [(104.76,'织山_梭眼出线.png'),(107.98,'织山_单纬同框.png')]]
    strip(movie,[38.52,39.22,99.36,101.68,102,103.88,104.52,104.76,105.28,105.56,106.4,107.98],'threading.jpg',2,572)
    strip(flight,[.04,1.54,2.91,3.42,4.29,4.91,5.24,5.69,6.17,6.55,6.95,7.17,7.32,7.48,7.69,7.96,8.49,9.05,9.25,9.57,9.96,10.38,10.93,11.96],'flight.jpg',4,408,12)
    strip(flight,[5.67,6.3,7.1,7.38,7.64,8.56,9.61,11.26],'eye.jpg',2,532,12)
    strip(study,[.02,1.84,2.82,3.74,4.32,5.98,6.65,7.38,8.28,8.8,9.38,10.51,11.62,12.49,13.89,14.98],'study.jpg',4,352)
    strip(movie,[.06,5.7,12,16,19.5,23.4,30.4,35,39.27,43.48,46,52,56,64,70,76,82,84.92,89.82,95,97.39,99.21,102,107.11,110.4,117,119.74,122.54,126.42,130,133.74,134.21,137,144,150.53,156.98],'master.jpg',4,312)
    strip(movie,[131.4,132.65,133.12,133.62,133.76,133.88,134.26,134.94],'trim.jpg',2,472)
    report['passed']=True
    (folder/'verify.json').write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf8')

