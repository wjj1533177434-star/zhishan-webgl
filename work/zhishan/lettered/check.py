import imageio_ffmpeg as ff, subprocess, json, numpy as np
from PIL import Image, ImageDraw
from pathlib import Path
f=ff.get_ffmpeg_exe()
master='../../../outputs/织山_无字连映.mp4'
cards=json.loads(Path('cards.json').read_text('utf8'))
spans=[(0,3.44),(7.6,13.3),(22.1,26.08),(30.7,36.4),(41.4,47.1),(48.8,53.2),(54.8,59.2),(60.8,65.2),(66.8,71.2),(72.8,77.2),(78.8,83.2),(90,95.6),(99.5,103.96),(114.8,119.4),(125.9,130.7),(134,138.4),(140.4,145.2),(153,157)]
def sheet(src,out,tt,overlay=False):
 w,h=448,252
 cmd=[f,'-v','error','-i',src,'-an','-vf','select='+ '+'.join('eq(n\\,%d)'%round(t*50) for t in tt)+',scale=448:252:flags=lanczos','-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','-']
 frames=np.frombuffer(subprocess.check_output(cmd),np.uint8).reshape(-1,h,w,3)
 assert len(frames)==len(tt)
 img=Image.new('RGB',(3*w,((len(tt)+2)//3)*(h+14)))
 draw=ImageDraw.Draw(img)
 for i,t in enumerate(tt):
  fr=Image.fromarray(frames[i])
  if overlay:
   card=Image.open(str(i)+'.png').convert('RGBA').resize(fr.size,Image.Resampling.LANCZOS)
   fr.paste(card,(0,0),card)
  x,y=i%3*w,i//3*(h+14)
  img.paste(fr,(x,y));draw.text((x+3,y+h),str(t))
 img.save(out,quality=94)
if __name__=='__main__':
 sheet(master,'draft.jpg',[round(a+.6,2) for a,b in spans],True)

