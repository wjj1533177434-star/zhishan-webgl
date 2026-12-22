"""Hand-plotted brush lettering and a dry metallic edge. No typeface in this mark."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
from scipy.interpolate import CubicSpline as S,PchipInterpolator
from scipy.ndimage import gaussian_filter
import numpy as np
root=Path(__file__).resolve().parents[1]
K=2
W,H=1024*K,474*K
rng=np.random.default_rng(1023)
canvas=Image.new('L',(W,H),0);d=ImageDraw.Draw(canvas)
def stroke(points,dry=.12):
    # Each knot is x y brush radius. Endpoints and direction are independent.
    a=np.array(points,dtype=float)
    lengths=np.r_[0,np.cumsum(np.sqrt(np.sum(np.diff(a[:,:2],axis=0)**2,axis=1)))]
    t=np.linspace(0,lengths[-1],int(lengths[-1]*.85)+3)
    arr=S(lengths,a,axis=0)(t)
    x,y,r=arr.T
    r=PchipInterpolator(lengths,a[:,2])(t)
    r=np.maximum(.62,r)
    u=np.gradient(x);v=np.gradient(y);m=np.hypot(u,v)
    nx=-v/m;ny=u/m
    r*=.98+.035*np.sin(t*.121)+.019*np.sin(t*.61)
    for i in range(152):
        h=(i/151-.5)*2
        bristles=r*h+rng.normal(0,.72)+np.sin(t*.04+rng.uniform(0,6))*.61
        off=h*r*.31
        posx=(x+nx*bristles+off)*K;posy=(y+ny*bristles+off*.48)*K
        s=t[-1]
        p=int(len(t)*rng.uniform(0,.033))
        e=max(p+1,len(t)-int(len(t)*rng.uniform(0,.031)))
        if abs(h)>.89 and rng.uniform()<.46:
            p=int(len(t)*rng.uniform(.0,.27));e=int(len(t)*rng.uniform(.56,.996))
        data=list(zip(posx[p:e],posy[p:e]))
        if len(data)>1:d.line(data,fill=int(rng.uniform(207,256)),width=int(rng.uniform(2,4)))
    for i in range(int(38*dry)):
        v1,v2=sorted(rng.uniform(.2,1.,2));p=int(v1*len(t));e=int(v2*len(t))
        s=rng.choice([-1.,1.])*rng.uniform(.52,1.18)
        posx=(x+nx*r*s+.27*s*r)*K;posy=(y+ny*r*s+.12*s*r)*K
        data=list(zip(posx[p:e],posy[p:e]))
        if len(data)>1:d.line(data,fill=int(rng.uniform(3,136)),width=int(rng.uniform(1,3)))
stroke([(181,31,1),(196,56,21),(149,123,22),(65,203,15),(58,217,22),(110,207,11),(195,171,2)],.52)
stroke([(204,117,2),(211,138,19),(146,215,21),(84,286,19),(92,296,20),(137,277,15),(217,230,1)],.65)
stroke([(23,372,2),(47,382,24),(72,376,29),(145,327,14),(211,268,1)],.86)
stroke([(232,139,1),(250,156,18),(262,218,22),(266,265,12),(271,277,2)],.32)
stroke([(228,138,2),(268,148,14),(381,109,21),(415,103,22),(440,122,30),(420,150,22),(366,229,8)],.35)
stroke([(261,253,4),(320,233,17),(387,221,18),(412,230,2)],.27)
stroke([(304,277,.5),(317,296,20),(291,336,27),(231,385,14),(153,435,.6)],.81)
stroke([(367,274,1),(401,291,14),(449,342,25),(445,376,4)],.31)
stroke([(697,28,1),(725,51,27),(724,96,34),(690,213,26),(659,333,9)],.56)
stroke([(528,184,1),(535,226,22),(517,323,23),(520,362,31),(555,349,21),(722,301,18),(858,281,11),(928,284,1)],.71)
stroke([(869,132,2),(899,163,31),(892,208,33),(852,316,24),(827,368,2)],.44)
im=np.array(canvas,dtype='f')/255
y,x=np.mgrid[0:H,0:W]
texture=(rng.normal(0,1,(H,W))).astype('f')
s=gaussian_filter(texture,6)*23
speck=gaussian_filter(texture,1.7)*6.7
gold=np.clip((y/H-.713)*2.26+.16*s+.072*texture-.14,0,1)[...,None]
gold+=np.clip((speck-2.52)*.65,0,1)[...,None]
gold=np.clip(gold,0,1)
col=np.array([10,43,42])+(4.*texture+3*s+2.3*speck)[...,None]
col=col*(1.-gold)+np.array([176,103,34])*gold
im1=Image.fromarray(np.dstack((col,np.clip((im-.22)*1.54,0,1)*255)).clip(0,255).astype('uint8'))
im1=im1.resize((1440,667),Image.Resampling.LANCZOS)
im1.save(root/'assets'/'title.webp',quality=94,method=5)
tmp=Image.new('RGB',im1.size,'#f6e3b0');tmp.paste(im1,mask=im1.getchannel('A'))
tmp.resize((952,441)).save(root.parent/'rushes'/'title.png')
