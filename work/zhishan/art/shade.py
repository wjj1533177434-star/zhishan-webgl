"""A pair of silhouettes for a soft, stationary wall shadow."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
from math import sin,cos,pi
import random
root=Path(__file__).resolve().parents[1];out=root/'assets'
r=random.Random(573);u=r.uniform
W,H=1728,1080
def leaf(x,y,a,n):
    w=u(.047,.124);bend=u(-.38,.38)
    def p(t,s):
        v=(w*s*sin(t*pi)**.86+bend*t*t)*n
        return x+t*n*cos(a)-v*sin(a),y+t*n*sin(a)+v*cos(a)
    d.polygon([p(i/28,1) for i in range(29)]+[p(i/28,-1) for i in range(28,-1,-1)],fill=r.randint(135,255))
def cane(x,y,length,a,height,depth=2):
    n=12;points=[]
    for i in range(n):
        dx=x+cos(a)*length/n;dy=y+sin(a)*length/n
        d.line(((x,y),(dx,dy)),width=max(1,int(height*(1-.69*i/n))),fill=179)
        x,y=dx,dy
        a+=u(-.085,.085)
        if i%2==0 and i and depth>0:
            b=a+u(.33,1.31)*r.choice([-1,1])
            cane(x,y,length*u(.19,.44),b,height*.31,depth-1)
        if depth==0 and i>=4 and i%2==1:
            leaf(x,y,a+u(-1.02,.94),u(65,212))
            leaf(x,y,a+u(-1.02,.94),u(68,156))
for i in range(2):
    im=Image.new('L',(W,H),0);d=ImageDraw.Draw(im)
    if i==0:
        cane(1801,-50,956,2.39,14,2)
        cane(1614,-45,381,2.98,8,1)
        cane(-110,977,843,-.92,16)
    else:
        cane(84,1128,721,-1.22,9)
        cane(1522,-33,546,1.94,13)
        cane(1670,986,442,3.9,7,1)
    im=im.filter(ImageFilter.GaussianBlur(12 if i==0 else 23))
    if i==0:a=im
    else:b=im
Image.merge('RGB',(a,b,Image.new('L',(W,H),0))).resize((1024,640)).save(out/'shade.webp',lossless=True,method=6)
