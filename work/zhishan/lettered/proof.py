from check import *
stage=Path('../../../outputs/织山_有字连映.mp4')
import hashlib,shutil,re
def call(*a):return subprocess.check_output([f,'-v','error','-xerror',*map(str,a)])
def audio(p):return call('-i',p,'-map','0:a:0','-c:a','copy','-f','hash','-')
def sha(p):
 with p.open('rb') as fp:return hashlib.file_digest(fp,'sha256').hexdigest()
s=subprocess.run([f,'-hide_banner','-i',str(stage)],capture_output=True).stderr.decode('utf8')
print(s[:850])
assert all(x in s for x in ['1920x1080','50 fps','00:02:37.00','Audio: aac','44100 Hz','stereo','bt709','Video: h264'])
stats=call('-progress','pipe:1','-i',stage,'-map','0:v','-map','0:a','-f','null','-').decode()
print(stats[-240:])
assert 'frame=7850\n' in stats and 'progress=end' in stats and 'drop_frames=0' in stats and 'dup_frames=0' in stats
assert audio(master)==audio(stage)
tt=[round((a+b)/2,2) for a,b in spans]
sheet(stage,'proof.jpg',tt)
sheet(stage,'action.jpg',[3.6,19.5,22.7,25.5,26.3,38.5,104.76,110,133.76])
print('audio',audio(stage),sha(stage))

