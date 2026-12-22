"""Two hand-cut intaglio characters and a pressure print. No font or stock stamp."""
from pathlib import Path
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,map_coordinates,distance_transform_edt
from scipy.interpolate import CubicSpline
import numpy as np
import sys
base=Path(__file__).resolve().parents[1]
rng=np.random.default_rng(9951)
W,H=114,207
k=8
w,h=W*k,H*k
yy,xx=np.indices((h,w),dtype=np.float32)/k
def field(a,b=None):
    x=rng.normal(size=(h,w)).astype('f')
    if a:x=gaussian_filter(x,((b or a)*k,a*k))
    return x/(x.std()+1e-7)
def curved(pts,round=False):
    z=np.array(pts,float)*k
    if round:z=np.vstack((z,z[0]))
    t=np.r_[0,np.hypot(*np.diff(z,axis=0).T).cumsum()]
    return [tuple(q) for q in CubicSpline(t,z,bc_type='periodic' if round else 'natural')(np.arange(0,t[-1],.8))]
matrix=Image.new('L',(w,h),0)
D=ImageDraw.Draw(matrix)
D.polygon(curved([(9,6),(30,4.7),(57,5),(94,4.3),(105,5.2),(108.4,11),(108.6,43),
 (108,82),(109.5,137),(108.6,188),(106.2,199),(90.5,201),(64,201.4),(23,202.2),
 (8,200),(5.9,188),(5,139),(6.2,96),(5,54),(5.8,17)],True),255)
def carve(points,width=5.65,loop=False,linear=False):
    line=curved(points,loop) if not linear else [(a*k,b*k) for a,b in points+([points[0]] if loop else [])]
    D.line(line,fill=0,width=round(k*width),joint='curve')
    if not loop:
        for u,v in [line[0],line[-1]]:
            t=k*width*.435
            D.ellipse((u-t,v-t,u+t,v+t),0)
# 糸 is cut as a folded and bound strand. Three loose ends fan left, down and right.
def silk(x,y,a=1.,b=1.,lean=0):
    def cut(p,w=5.4,straight=False):
        carve([(x+a*u+v*lean,y+b*v) for u,v in p],w,linear=straight)
    cut([(19,1),(11,7),(4,15),(3.5,20),(9,22),(21,21)],6.1)
    cut([(32,8),(26,15.5),(15,27),(5.6,36),(4,40),(9,43),(25,42),(34,40)],6.35)
    cut([(29,30),(34,37),(35,47.5)],5.45)
    cut([(19,44),(19.1,59),(18.7,74),(15,79),(11,79.5)],6.)
    cut([(6.8,53),(5.2,65),(1,73.2)],5.65)
    cut([(29,52),(33.6,60.5),(34.6,72.5)],5.8)
silk(12.3,14,.89,1.015,-.008)
# 革. Leave a chisel's bite at both ends of each horizontal.
carve([(52,23.5),(73,23),(100,22.4)],6.35)
carve([(65,13),(65,34.5),(88,34.1),(87.8,12.5)],6.38,linear=True)
carve([(56,47),(96,46.1),(96,64.3),(56.3,64.9)],6.55,True,True)
carve([(76,35),(76.1,57),(76.8,78),(76,94)],6.5)
carve([(52,79),(74,77.7),(99,77)],6.8)
# 絲. Paired strokes have independent twists, angles and terminations.
silk(14.2,108,.993,1.051,.019)
silk(60.6,104.9,1.037,1.123,-.029)
# Broken edges and lacunae left by uneven pressure on fibre.
def chip(x,y,a,b,angle):
    u=np.linspace(0,2*np.pi,27,endpoint=False)
    r=rng.uniform(.62,1.2,len(u))
    A=a*r*np.cos(u);B=b*r*np.sin(u)
    D.polygon([(k*(x+m*np.cos(angle)-n*np.sin(angle)),k*(y+m*np.sin(angle)+n*np.cos(angle))) for m,n in zip(A,B)],0)
chips=[(5,33,3.4,5.3,.5),(7,101,5.9,4.3,-.4),(94,3.9,4.2,4.2,-.2),
 (48,5,8.5,2.5,-.31),(20,5,3.,3.,.19),(8,198,6.4,3.9,.61),
 (62,202,11.3,3.6,.21),(108,82,4.3,9.1,-.02),(108,139,6.4,3.4,-.74),
 (82,201,3.8,4.9,-.46),(108,164,3.2,6.8,.41),(4,145,3.6,8.1,.03),
 (105,197,8.1,5.3,-.31),(106,9,5.2,2.5,.48),(5,10,4.8,6.3,-.16)]
for c in chips:chip(*c)
for x,y,a,b,g in [(8,63,5.3,2.6,-.31),(41,201,12.8,2.8,.73),(26,6,7.8,1.76,-.53),
 (111,51,8.7,4.5,.23),(5,116,5.3,8.2,.29),(109,156,20.7,2.5,.19),(105,16,4.37,5.1,-.28),
 (22,139,2.5,3.6,-.64),(18,89,7.4,.57,-.17),(70,54,3.4,.91,1.36),(88,122,1.1,2.08,-1.5)]:
    chip(x,y,a,b,g)
for i in range(74):
    p,q=rng.uniform(4,109),rng.uniform(6,201)
    if i%3==0:p=rng.choice([6,108])+rng.normal(0,1.54)
    if i%3==1:q=rng.choice([5,201])+rng.normal(0,1.49)
    chip(p,q,rng.uniform(.34,2.47),rng.uniform(.25,1.38),rng.uniform(-2,2))
def displace():
    return .645*field(4.1)+.37*field(1.1)+.202*field(.26)+.122*field(.088)
mask=map_coordinates(np.asarray(matrix).astype('f')/255,[(yy+displace())*k,(xx+displace())*k],order=1)
dust=field(.132)
silkGrain=field(.658,.152)
drag=field(.35,1.29)
scar=field(1.36)
ink=field(4.)+.52*field(9.)
edge=np.exp(-distance_transform_edt(mask>.45)/(k*1.01))
pigment=.314*dust+.32*silkGrain+.301*drag+.264*scar+.385*ink
# Dry islands are clustered, particularly at the margins and upper left.
breakage=1.02+.18*np.cos(xx*.037)+.16*np.sin(yy*.11)+.26*edge
dry=np.clip((pigment+breakage*.89-2.06)*3.14,0,1)
alpha=np.clip(.97-.092*pigment-.069*dust-.038*ink,0,1)*(1.-.974*dry)
plate=np.clip(gaussian_filter(mask,.463)+.139*gaussian_filter(mask,2.)-.05,0,1)*alpha
value=.62*pigment+.372*dust+.344*ink
rgb=np.stack((177+18*value,43+10*value,20+8*value,255*plate),axis=-1)
mark=Image.fromarray(np.clip(rgb,0,255).astype('uint8'))
mark=mark.resize((W*2,H*2),Image.Resampling.LANCZOS)
mark.save(base/'assets/seal.webp',method=6,quality=96,alpha_quality=99)
if '--proof' in sys.argv:
    board=Image.new('RGB',(518,518),(247,229,188))
    for size,x,y in [(260,29,22),(114,342,37),(49,349,291),(23,431,291),(34,405,362)]:
        out=mark.resize((size,round(size*H/W)),Image.Resampling.LANCZOS)
        board.paste(out,(x,y),out)
    board.save(base/'review/controls/print.png')

