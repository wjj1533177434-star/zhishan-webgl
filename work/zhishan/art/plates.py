"""Colour finish and pack inverse-depth passes from the Blender sets."""
from pathlib import Path
from PIL import Image,ImageFilter
import numpy as np
from scipy.ndimage import gaussian_filter
import struct,sys
root=Path(__file__).resolve().parents[1]
out=root/'assets'; src=root.parent/'rushes'
def develop(name):
    inp=Image.open(src/(name+'.png')).convert('RGB')
    rgb=np.float32(inp)/255
    hot=np.maximum(0,rgb-.60)
    glow=Image.fromarray((hot*255).astype('uint8'))
    rgb+=np.float32(glow.filter(ImageFilter.GaussianBlur(inp.width/90)))/255*.24
    rgb+=np.float32(glow.filter(ImageFilter.GaussianBlur(inp.width/260)))/255*.14
    if name=='cocoon':
        rgb=rgb*np.array([1.02,1.025,1.045],'f')+[.003,.02,.024]
        target=2688
    else:target=1380 if name=='studioP' else 2656
    pic=Image.fromarray(np.clip(rgb*255+.5,0,255).astype(np.uint8))
    pic=pic.resize((target,round(target*inp.height/inp.width)),Image.Resampling.LANCZOS)
    pic.save(out/(name+'.webp'),quality=94,method=6)
    pic.resize((1200,round(1200*pic.height/pic.width))).save(src/(name+'-dev.jpg'),quality=93)
    if (src/(name+'.z16')).exists():
        raw=(src/(name+'.z16')).read_bytes()
        w,h=struct.unpack('<HH',raw[:4]);z=np.frombuffer(raw[4:],'<u2').reshape(h,w).astype('f')*.001
        focus=12.7 if name=='cocoon' else (8.16 if name=='studioP' else 8.9)
        lut=np.clip((focus/np.maximum(z,.1)-1)*1.11+.56,0,1)
        depth=Image.fromarray((gaussian_filter(lut,1.3)*255).astype('uint8'))
        depth.save(out/(name+'Z.webp'),quality=94)
for name in (sys.argv[1:] or ['cocoon','studio']):develop(name)
