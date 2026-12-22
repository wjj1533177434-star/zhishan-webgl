"""Label the TV-range BT.709 master and extract the reeling and shuttle studies.
No additional video coding. Run after tools/reel.cjs. A second run is safe."""
from pathlib import Path
import json, hashlib, os, subprocess
root=Path(__file__).resolve().parents[1]
out=root.parents[1]/'outputs'
record=root/'review'/'print'/'render.json'
data=json.loads(record.read_text('utf8'))
def sha(p):
    with p.open('rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()
ff=os.getenv('FFMPEG')
if not ff:
    import imageio_ffmpeg
    ff=imageio_ffmpeg.get_ffmpeg_exe()
master=out/'织山_无字连映.mp4'
preview=out/'织山_双梭近景.mp4'
flight=out/'织山_寻丝到合绪.mp4'
cache=root.parent/'rushes'/('print-'+data['sha256'][:10]+'-'+data['script'][:6])
wave=root.parent/'rushes'/'score.wav'
assert data['sha256']==sha(out/'织山_典藏版.html')
assert data['audioSha']==sha(wave)
base=[ff,'-nostdin','-loglevel','error','-y']
tags=['-c:v','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0',
      '-color_trc','bt709','-color_primaries','bt709','-colorspace','bt709','-movflags','+faststart+write_colr']
def remux(src,dest,short=None):
    name=dest.with_suffix('.building.mp4')
    extra=['-ss',str(short[0]),'-t',str(short[1]),'-i',str(wave),'-map','0:v:0','-map','1:a:0','-c:a','aac','-b:a','256k','-ar','44100','-metadata','title=织山 · '+short[2]] if short else ['-map','0:v:0','-map','0:a:0','-c:a','copy']
    subprocess.run([*base,'-i',str(src),*extra,*tags,str(name)],check=True)
    desc=subprocess.run([ff,'-hide_banner','-i',str(name)],capture_output=True).stderr.decode('utf8')
    assert 'yuv420p(tv, bt709,' in desc and '50 fps' in desc and 'Audio: aac' in desc
    os.replace(name,dest)

if __name__=='__main__':
    assert data['passed'] and not data['errors'] and data['movie']==sha(master)
    if 'beforeColourTag' not in data:
        data['beforeColourTag']=data['movie']
        remux(master,master)
        data['movie']=sha(master)
        data['bytes']=master.stat().st_size
        record.write_text(json.dumps(data,indent=2),encoding='utf8')
    for key,dest,index,start,seconds,title in (
            ('preview',preview,12,102,15,'双梭近景'),
            ('flight',flight,1,12,12,'寻丝到合绪')):
        leg=data['segments'][index]
        assert (leg['start'],leg['end'],leg['frames'])==(start,start+seconds,seconds*data['fps'])
        study=cache/f'{index:02d}.mp4'
        assert sha(study)==leg['sha']
        remux(study,dest,(start,seconds,title))
        data[key]={'sha256':sha(dest),'bytes':dest.stat().st_size,'sourceStart':start,'seconds':seconds}
    data['taggingScript']=sha(Path(__file__))
    record.write_text(json.dumps(data,indent=2),encoding='utf8')
    for p in [master,preview,flight]:print(p.name,p.stat().st_size,sha(p))

