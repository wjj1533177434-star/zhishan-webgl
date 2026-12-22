"""Periodic displacement for a spun cocoon. Intrinsic surface coordinates.
The paths in this atlas, like those of the free 3D bow hairs, are original.
"""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter as soften
rng=np.random.default_rng(317117)
U=rng.uniform
h,w=2400,3600
layers=[]
for layer,num in enumerate([4300,1430,517]):
    base=Image.new("L",(w,h),105)
    draw=ImageDraw.Draw(base)
    s=np.linspace(-1,1,37)
    for _ in range(num):
        x,y=U(0,w),U(-300,h+300)
        tilt=U(-np.pi,np.pi) if U()<.58 else rng.normal(.11,.43)
        b=U(110,690)
        a=rng.normal(0,.26)*b
        fall=U(-50,50)
        # A spun filament returns across earlier courses at a different angle.
        leg=s*b+np.cos(3.66*s+U(0,7))*fall
        cur=a*(s*s-.43)+12*np.sin(U(2,8)*s+U(0,7))
        u=x+leg*np.sin(tilt)-cur*np.cos(tilt)
        v=y+leg*np.cos(tilt)+cur*np.sin(tilt)
        width=int(U(1.6,5.7))
        shade=int(U(119,248) if layer else U(50,229))
        for off in [0]+([w] if min(u)<2 else [])+([-w] if max(u)>w-2 else []):
            draw.line(list(zip(u+off+1.25,v+1.9)),fill=round(92-.29*shade),width=width+3,joint='curve')
            draw.line(list(zip(u+off,v)),fill=shade,width=width,joint='curve')
    layers.append(soften(np.asarray(base,np.float32),[2.2,1.3,.7][layer],mode='wrap'))
p=(layers[0]*.61+layers[1]*.86+layers[2]*1.0)
f=p-soften(p,17,mode="wrap")
out=Image.fromarray(np.clip(123+f*.906+rng.normal(0,3.6,(h,w)),0,255).astype('uint8'))
out.resize((1800,1200),Image.Resampling.LANCZOS).save(Path(__file__).resolve().parent.parent/'assets/sericin.webp',quality=88,method=6)
