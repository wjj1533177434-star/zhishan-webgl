"""Original mineral-pigment landscape. Coordinates in nominal 1920 x 1080 stage.
The three plates and the loom cartoon all come from this one scene.
Python 3.12 / NumPy / Pillow / SciPy. No downloaded picture assets.
"""
from pathlib import Path
import math, random, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageColor, ImageOps
from scipy.interpolate import PchipInterpolator as Spline
from scipy.ndimage import gaussian_filter1d, map_coordinates
from math import sin,cos,pi,tau
root=Path(__file__).resolve().parents[1]
out=root/'assets'
cache=root.parent/'rushes'
cache.mkdir(exist_ok=True)
S=float(os.environ.get('ART_SCALE','1.85'))
W,H=int(2400*S),int(1350*S)
X0,Y0=240,135
rand=random.Random(7312); rng=np.random.default_rng(4321)
R=rand.uniform
def lerp(a,b,t): return a+(b-a)*t
def col(c): return np.float32(ImageColor.getrgb(c)[:3] if isinstance(c,str) else c)
def rgb(c): return tuple(np.clip(np.round(c),0,255).astype(int))
def mix(a,b,t):
    u=np.asarray(t,dtype=np.float32)[...,None]
    return a*(1-u)+b*u
def sat(x): return np.clip(x,0,1)
def smooth(x):
    x=sat(x)
    return x*x*(3-2*x)
def P(x,y):return ((x+X0)*S,(y+Y0)*S)
def points(pp):return [P(*p) for p in pp]
def poly(pp,c): d.polygon(points(pp),fill=c)
def line(pp,c,w=1):
    d.line(points(pp),fill=c,width=max(1,round(S*w)),joint='curve')
def oval(x,y,rx,ry,c):d.ellipse([P(x-rx,y-ry),P(x+rx,y+ry)],fill=c)
def box(l,t,r,b,c):d.rectangle([P(l,t),P(r,b)],fill=c)
def start():
    global im,d
    im=Image.new("RGBA",(W,H),(0,0,0,0));d=ImageDraw.Draw(im)
def noise(x,y,dx,dy):
    x,y=np.broadcast_arrays(x,y)
    u,v=x/dx,y/dy
    u=u-u.min()+1;v=v-v.min()+1
    cells=rng.standard_normal((int(v.max()+3),int(u.max()+3)),dtype='f')
    return map_coordinates(cells,(v,u),order=1,mode='nearest')
def n1(x,scale):
    u=(x-x.min())/scale
    return np.interp(u,np.arange(math.ceil(u.max())+2),rng.standard_normal(math.ceil(u.max())+2)).astype('f')
def sky():
    start()
    y,x=np.ogrid[:H,:W]; y=y.astype('f')/S-Y0;x=x.astype('f')/S-X0
    v=(noise(x,y,245,120)*.55+noise(x,y,84,34)*.28+noise(x,y,37,15)*.13+noise(x,y,9,6)*.065+noise(x,y,2,2)*.042)
    a=1-np.exp(-((x-455)/1300)**2-((y-370)/540)**2)
    c=mix(col('#fff4cf'),col('#dca974'),sat(a*.87+.087*v))
    c=mix(c,col('#8ea599'),smooth((y-540)/550)*.79)
    strip=noise(x,y+v*2,180,11)+noise(x,y,60,3)*.3
    c+=strip[...,None]*1.2
    c+=rng.normal(0,1.6,(H,W,1)).astype('f')
    im.paste(Image.fromarray(np.clip(c,0,255).astype('uint8')))
    # tiny pieces of mineral pigment scattered in the ground
    for k in range(6000):
        u=R(-240,2160);v=R(-100,1100)
        s=R(.1,1)**3
        oval(u,v,s*1.4,s,rand.choice(['#e4c894','#ffe7ab','#f6dda3','#faf4d2']))
def ridge(knots,base,rough,tip,mid,ink,edge,fade=0, trees=0,sd=0,veins=1,cliff=0,descent=0.0):
    """Eroded ridgeline with vertical rock ribs. Light faces upper left."""
    l=int(max(-X0,knots[0][0])); r=int(min(W/S-X0,knots[-1][0]))
    left=round((l+X0)*S);ww=round((r-l)*S)
    x=np.arange(ww,dtype='f')/S+l
    silhouette=Spline(*zip(*knots))
    lineY=silhouette(x)
    for m,k in [(51,.62),(21,.42),(8,.234),(3.1,.098),(1.4,.055),(.58,.027)]:
        lineY+=n1(x,m)*k*rough
    lineY=gaussian_filter1d(lineY,S*.44).astype('f')
    top=max(-Y0,math.floor(lineY.min()-4))
    b=min(base,int(H/S-Y0));hh=round((b-top)*S)
    yy=np.arange(hh,dtype='f')[:,None]/S+top
    h=yy-lineY[None,:]
    v=h/max(1,base-top)
    x=x[None,:]
    # Flow-field bend in the stone, hierarchically folded channels.
    ux=x+descent*(yy-top)+np.sin(yy/88+x/174)*10
    grain=noise(x,yy,23,37)
    scarp=noise(ux,yy,48,113)
    bent=ux+grain*3.3+scarp*8+noise(x,yy,6,12)*1.85+noise(x,yy,1.7,4)*.86
    n2=noise(bent,yy,17,61); n3=noise(bent,yy,6,24); n4=noise(bent,yy,2.36,13)
    g=(scarp*.52+n2*.39+n3*.20+n4*.09)
    rib=1-np.abs(np.sin((bent*.081+n2*.44+n4*.094)))
    side=gaussian_filter1d(np.gradient(lineY)*S,S*8)[None,:]
    slope=np.arctan(side)*.37
    t=0.16+smooth(h/(60+24*cliff))*.43+smooth(v*1.26)*.48
    t=t+(.12*g+.075*n2+.050*n3+.03*n4+rib*.18+slope*.66)*veins
    pigment=mix(col(tip),col(mid),smooth(t/.73))
    pigment=mix(pigment,col(ink),smooth((t-.64)/.49))
    dry=smooth((noise(x,yy,16,10)*.4+grain*.63+g*.33-1.1)*2)
    pigment=mix(pigment,col(edge),(.15*dry+.115*sat(g*n3)*sat(slope+.5))*veins)
    inkCrack=smooth((rib-.59)*3.1)*smooth((g+.58)*1.6)
    pigment=mix(pigment,col(ink)*.67,(inkCrack*.33+smooth((n4-1.55)*2.0)*.19)*veins)
    pigment+=rng.normal(0,2.86,(hh,ww,1)).astype('f')
    pigment=mix(pigment,col(edge),sat(1.15-h*.59)*.87)
    a=sat(h*S+.63)
    if fade:
        mist=yy+noise(x,yy,157,35)*14+grain*3-13*np.sin(x/160)
        a*=1-smooth((mist-(base-fade))/fade)
    patch=np.empty((hh,ww,4),dtype='uint8')
    patch[:,:,:3]=np.clip(pigment,0,255)
    patch[:,:,3]=np.round(a*255)
    im.alpha_composite(Image.fromarray(patch),(left,round((top+Y0)*S)))
    def sy(px):return float(lineY[min(ww-1,max(0,round((px-l)*S)))])
    # Dry brush on the high ridges
    for i in range(int((r-l)*(.155 if cliff else .059)*veins)):
        px=R(l,r);py=sy(px)+R(1,16)
        if py>=base-fade*.88-9:continue
        le=min(R(3,17+24*cliff),base-py-fade*.8)
        cl=rgb(lerp(col(tip),col(ink),R(.18,.95)))
        pt=[]; slope=R(-.34,.34)
        for j in range(9):
            px+=R(-1.5,1.5)+slope*.12*le;py+=le/9
            if py>sy(px):pt.append((px,py))
        if len(pt)>1:line(pt,cl,R(.39,.95))
    if trees>0:
        for i in range(int((r-l)*trees*.095)):
            tx=R(l,r); ty=sy(tx)
            if ty>base-fade*.90-12 or abs(sy(tx+4)-ty)>18:continue
            ct=rgb(lerp(col(mid),col(ink),R(.1,.98)))
            if sd>0 and rand.random()<.35:
                pine(tx,ty+3,R(sd*.54,sd*1.2),ct,edge,R(-.32,.48))
            else:
                ht=R(1.4,3.5)*max(1,sd*.20)
                line([(tx,ty+2),(tx,ty-ht*.8)],ct,.85)
                for _ in range(6):
                    yy=R(.23,1)
                    oval(tx+R(-.27,.27)*ht,ty-ht*yy,R(.07,.22)*ht,R(.08,.21)*ht,ct)
    return sy
def pine(x,y,sz,ink,lit,lean=0):
    c=col(ink);light=col(lit);bark=rgb(c*.72)
    trunk=[(x,y)]
    for i in range(1,9):trunk.append((x+sz*(i/8*lean+R(-.082,.082)),y-sz*i/8))
    for i,(ux,uy) in enumerate(trunk[1:]):
        w=sz*(.044-.0038*i)
        line([trunk[i],(ux,uy)],bark,w)
        if sz>43:line([(trunk[i][0]-w*.25,trunk[i][1]),(ux-w*.25,uy)],rgb(c*.8+light*.2),w*.2)
        if i<2:continue
        side=(-1 if i%2==0 else 1)
        ex=ux+R(.12,.43)*sz*side*(1.3-i*.08);ey=uy-sz*R(.025,.18)
        if i==7:ex=ux;ey=uy-sz*.06
        line(bezier((ux,uy),(ux+(ex-ux)*.28,uy-sz*.062),(ex,uy+sz*.059),(ex,ey),12),bark,sz*.0145)
        for j in range(4):
            vx=ex+sz*R(-.13,.13);vy=ey+sz*R(-.04,.015)
            rx=sz*R(.065,.128);ry=sz*R(.031,.079)
            line([(ex,ey+sz*.034),(vx,vy)],bark,sz*.009)
            m=rgb(lerp(c,light,R(.0,.13)))
            oval(vx,vy,rx,ry,m)
            if sz>32:
                for q in range(12):
                    theta=R(-pi,0);ux2=vx+rx*cos(theta);uy2=vy+ry*sin(theta)
                    oval(ux2,uy2,rx*.22,ry*.33,m)
                    if rand.random()>.48:
                        line([(ux2,uy2),(ux2+rx*.1,uy2-ry*.19)],rgb(lerp(c,light,R(.12,.6))),sz*.008)
                if sz>48:
                    # tufts of needles; the salt-gold tips face the high left sky
                    hsr=random.Random(int(vx*3887+vy*1335))
                    for k in range(int(min(175,sz*.28))):
                        a=hsr.uniform(0,tau);b=hsr.uniform(.35,1.11)
                        ux2=vx+rx*cos(a)*b;uy2=vy+ry*sin(a)*b
                        w=sz*hsr.uniform(.006,.019)
                        tone=rgb(lerp(c,light,hsr.uniform(.035,.41)*max(.10,.65-.68*sin(a))))
                        for k in [-1,0,1]:
                            line([(ux2,uy2),(ux2+w*k,uy2-w*(1.3-.43*abs(k)))],tone,sz*.003)
def bezier(a,b,c,e,n=60):
    return [tuple(a[j]*(1-t)**3+3*b[j]*t*(1-t)**2+3*c[j]*t*t*(1-t)+e[j]*t**3 for j in (0,1)) for t in (i/n for i in range(n+1))]
def cloud(x,y,s,flip=1,ink='#bd874b',highlight='#fff1b8'):
    # Long silk-ribbon cloud with two coiled ends
    def seg(*args,z=0):return [(x+u*s*flip,y+(v+z)*s) for u,v in bezier(*args)]
    for z,w,c in [(0,1.9,highlight),(1.4,.84,ink),(5.6,.82,highlight)]:
        path=seg((-291,8),(-230,9),(-91,7),(-61,5),z=z)
        path+=seg((-61,5),(-57,-10),(-44,-10),(-41,-8),z=z)
        path+=seg((-41,-8),(-37,-35),(10,-37),(13,-7),z=z)
        path+=seg((13,-7),(24,-14),(35,-9),(38,0),z=z)
        path+=seg((38,0),(58,2),(107,5),(168,3),z=z)
        line(path,c,w*s)
    line(seg((-83,15),(-37,14),(117,17),(241,13)),ink,.64*s)
    line(seg((1,4),(17,-24),(-35,-31),(-32,-2)),ink,.82*s)
    line(seg((-32,-2),(-24,12),(-8,1),(-19,-6)),ink,.92*s)
    line(seg((141,-6),(158,-6),(197,-6),(215,-7)),highlight,s)
def pavilion(cx=1264,cy=608,s=1.0,only=False):
    # Section lines here are also the source of the brush cartoon.
    def p(x,y):return (cx+x*s,cy+y*s)
    def l(arr,c,w=1):line([p(*v) for v in arr],c,w*s)
    def f(arr,c):poly([p(*v) for v in arr],c)
    def b(l,t,r,u,c):box(*p(l,t),*p(r,u),c)
    red='#c72d19';sun='#ff7137';dark='#662211';ink='#242e2d';gold='#ffe39b';brass='#cc9349'
    # Stone terrace and steps
    b(-83,-5,83,3,'#725b3c');b(-87,-8,87,-5,gold);b(-79,-14,79,-8,ink)
    for i in range(5):b(-25-i*2,-12+i*4,25+i*2,-10+i*4,brass if i%2 else gold)
    for x in (-49,-23,23,49):b(x-2,-71,x+2,-13,dark)
    for x in (-62,-31,31,62):
        b(x-3,-75,x+3,-13,red);b(x-3,-75,x-1,-13,sun)
        b(x-4,-22,x+4,-18,brass);b(x-5,-16,x+5,-13,ink)
        for i in range(3):b(x-4-i*4,-61-i*4,x+4+i*4,-58-i*4,red if i%2 else dark)
        l([(x,-49),(x-13,-62),(x+15,-62),(x,-49)],dark,1.4)
    for x in [-75,-62,-49,-36,-23,23,36,49,62,75]:
        b(x-1.3,-32,x+1.3,-12,red);l([(x-1,-32),(x-1,-13)],sun,.8);b(x-1.6,-33,x+1.6,-31,gold)
    for sign in [-1,1]:
        for v in [-29,-24,-16]:
            l([(sign*75,v),(sign*23,v)],dark,2.8)
            l([(sign*75,v-1),(sign*23,v-1)],sun,1.25)
    b(-74,-74,74,-65,dark);b(-72,-68,72,-64,red)
    b(-69,-64,69,-62,brass)
    for x in range(-66,68,5): b(x,-69,x+2,-66,gold)
    b(-14,-66,14,-55,dark);b(-12,-65,12,-56,ink)
    for x in range(-8,11,7):b(x,-63,x+2,-59,brass)
    def roof(y,w,h):
        for a in (-1,1):
            def path(shift):
                return [(a*u*w,y+v*h+shift) for u,v in bezier((0,-1),(.21,-.54),(.71,-.03),(1,-.515))]
            def under(shift):return [(a*u*w,y+v*h+shift)for u,v in bezier((0,-.02),(.53,-.02),(.86,.039),(1,-.515))]
            f(path(1)+under(5)[::-1],dark)
            f(path(0)+under(0)[::-1],red)
            for i in range(45):
                z=(i+.5)/45
                x=a*z*w
                if z<.99:
                    l([(x,y+h*(z**5*-.488-.03)),(x*.86,y+h*(z**5*-.488-.14))],rand.choice(['#981c12',sun,'#de4720']),.95)
            l(path(-2),ink,4.5);l(path(-4),gold,1.65)
            l(under(2),dark,4);l(under(0),gold,1.2)
            l([(a*w*.96,y-.42*h),(a*w*1.025,y-.67*h),(a*w*1.03,y-.53*h)],ink,2.1)
            l([(a*w*.99,y-.49*h),(a*w*.99,y-.18*h)],dark,1)
            oval(*p(a*w*.99,y-.18*h),1.6*s,2*s,brass)
    roof(-71,110,47)
    b(-32,-119,32,-99,dark)
    for x in range(-30,31,6):b(x,-116,x+2,-102,sun if x%12 else red)
    b(-35,-113,35,-111,gold)
    roof(-118,67,41)
    l([(0,-184),(0,-157)],ink,2.6)
    for y,w in [(-161,7),(-166,5),(-172,2)]:
        oval(*p(0,y),w*s,3*s,brass);oval(*p(-w*.35,y-1),w*.46*s,1.35*s,gold)
def cascade(px,py,height,bend):
    for i in range(32):
        x=px+R(-7,7);y=py+R(-3,3)
        pp=bezier((x,y),(x-.1*height,y+.2*height),(x+bend,y+height*.58),(x+bend+R(-7,4),y+height))
        c=rand.choice(['#e0d4a1','#f9e9b9','#fff5cf','#afd4ba','#d2e0bb'])
        line(pp[:rand.randint(40,61)],c,R(.48,1.5))
def flock(x,y,size,n=7):
    for i in range(n):
        px=x+i*size*2.2+R(-.6,.6)*size;py=y+abs(i-n*.6)*.85*size+R(-.4,.4)*size
        s=size*R(.51,1.28)
        line([(px-s,py-.36*s),(px-.45*s,py-.29*s),(px,py+.13*s),(px+.33*s,py-.19*s),(px+s*.84,py-.36*s)],'#35494a',max(.7,.127*s))
def save(n,quality=92):
    global im
    print('plate',n,flush=True)
    im.save(cache/(n+'.png'),compress_level=2)
    im.resize((2400,1350),Image.Resampling.LANCZOS).save(out/(n+'.webp'),quality=quality,method=5)
sky()
far=[(100,440),(280,530),(430,510),(790,360),(908,278),(1017,335),(1105,226),(1173,284),(1207,193),(1288,170),(1387,96),(1512,158),(1621,241),(1725,199),(1986,59),(2180,277)]
ridge(far,635,29,'#edcb92','#c5ad81','#cca676','#fce3a5',fade=355,veins=.65)
ridge([(-260,157),(-134,225),(-69,164),(89,370),(198,592),(379,645),(559,564),(790,455),(872,352),(955,401),(1078,326),(1211,415),(1525,153),(1660,252),(1851,114),(1992,177),(2155,82)],783,22,'#d4bb84','#919f89','#859787','#f5d695',fade=354,trees=.5,sd=7)
ridge([(240,704),(548,579),(639,622),(802,480),(842,540),(942,359),(974,274),(1004,315),(1088,350),(1127,448),(1183,454),(1225,510),(1397,448),(1624,333),(1859,485),(2161,303)],802,21,'#d9d297','#649e93','#598085','#ead992',fade=377,trees=.63,sd=9,cliff=.4)
ridge([(1234,564),(1314,305),(1360,313),(1382,192),(1424,83),(1471,109),(1501,197),(1564,302),(1650,236),(1722,414),(1830,288),(1895,274),(2011,433),(2160,366)],766,22,'#b8cf8c','#338780','#26505e','#edce82',fade=335,trees=.9,sd=12,cliff=1,descent=.19)
ridge([(-248,396),(-42,326),(116,547),(225,599),(336,757),(648,706),(768,619),(926,487),(1050,616),(1141,669),(1489,540),(1692,578),(1788,435),(2031,293),(2160,497)],958,25,'#abc794','#287979','#234f5f','#e9c177',fade=344,trees=.8,sd=14,cliff=.54,descent=-.1)
cloud(1137,219,.77,-1)
cloud(649,412,.82,1)
cloud(127,173,.84,-1)
cloud(1676,359,1.02,1)
cloud(1842,377,.63,-1)
flock(815,191,8,7)
flock(712,260,4,5)
save('sky',91)
start()
ridge([(727,954),(801,805),(914,848),(1000,672),(1060,750),(1242,665),(1308,716),(1436,458),(1522,456),(1614,246),(1675,234),(1726,378),(1771,529),(1820,497),(1877,562),(2070,344),(2164,475)],1111,21,'#97bd76','#1e716f','#103750','#fddd8e',fade=301,trees=1.13,sd=18,cliff=1.12,descent=-.1)
cascade(1492,471,288,-17)
ridge([(1323,918),(1418,677),(1616,709),(1742,482),(1792,597),(1945,360),(2032,432),(2160,349)],1151,22,'#6d9e62','#146463','#103847','#facc73',fade=340,trees=.87,sd=24,cliff=1.17)
ridge([(-244,528),(-130,393),(89,715),(302,809),(525,731),(606,708),(728,729),(811,612),(863,578),(984,708),(1052,664),(1161,854),(1318,890)],1060,15,'#a7b673','#46857a','#215564','#ecc377',fade=320,trees=.9,sd=16,cliff=.4)
cloud(809,681,.83,-1)
cloud(1662,608,.88,1)
cloud(588,733,.65,1)
save('jade')
start()
ridge([(474,1074),(593,984),(786,773),(914,815),(976,757),(1044,703),(1118,660),(1186,613),(1262,612),(1346,611),(1393,682),(1461,769),(1638,910),(1789,1132)],1149,9,'#e0b368','#328270','#123a4a','#ffde8e',fade=269,trees=.9,sd=18,cliff=1.16,descent=.16)
# Overhanging gold-edged terraces
ridge([(855,1008),(940,933),(986,797),(1073,756),(1133,649),(1204,609),(1264,611),(1338,608),(1364,623),(1372,705),(1391,808),(1519,1055)],1206,6,'#d59b47','#2c7661','#123a4b','#f3ce7c',fade=213,cliff=1.46,descent=-.22)
for i in range(10):
    pine(1155-i*8,628+i*5,R(45,111),'#113d3b','#f1c768',R(-.63,-.12))
pine(1351,615,112,'#123e3c','#d6c578',.58)
pine(1378,662,75,'#153938','#e2c36d',.65)
for i in range(7):
    tx=R(1083,1195)
    pine(tx,630+(1183-tx)*.51,R(29,72),rand.choice(['#b84218','#a64c14','#ce6324']),'#ffce75',-.16)
pavilion()
for i in range(93):
    x=1264-i*2.69+18*sin(i*.17);y=614+i*2.56
    line([(x-10,y+1),(x+10,y+.7)],'#74552c',2.36)
    line([(x-9,y),(x+10,y-.5)],'#fbd586' if i%2 else '#d3a357',1.22)
    if i%6==0:
        line([(x-9.5,y+1),(x-9.5,y-6)],'#583818',1.65)
        line([(x-10,y-5),(x-8,y-5)],'#fed38b',1.4)
for i in range(25):
    tx=R(1030,1110)
    pine(tx,802+(1110-tx)*.43,R(21,86),'#103831','#e2bb67',R(-.72,.29))
for i in range(35):
    tx=R(1254,1500);ty=R(651,713)+max(0,tx-1333)*.91
    pine(tx,ty,R(16,58),rand.choice(['#15473a','#276351','#8f531b']),'#f3c670',R(-.15,.51))
cloud(1464,815,.96,1)
cloud(1515,833,.45,-1)
save('terrace',94)
start()
ridge([(-246,401),(-161,456),(-83,589),(37,668),(137,825),(250,792),(423,947),(553,974),(686,891),(761,920),(857,912),(963,1034),(1055,965),(1302,1100),(1455,973),(1635,770),(1702,861),(1823,681),(1928,624),(2125,425),(2160,524)],1215,18,'#85985b','#135248','#09283a','#ffd986',trees=1.2,sd=28,cliff=1,descent=-.3)
ridge([(-260,612),(-139,600),(12,864),(112,812),(274,1002),(566,1104),(804,1021),(1015,1146),(1455,1130),(1644,918),(1863,787),(2160,603)],1215,17,'#5b804b','#0e4442','#091f2d','#eaba5a',trees=.7,sd=34,cliff=.7,descent=.27)
for i in range(22):
    tx=R(-95,320)
    pine(tx,815+tx*.65+R(55,125),R(52,163),'#0b302f','#deaa54',.25)
for i in range(16):
    tx=R(1600,2180)
    pine(tx,958-(tx-1538)*.54+R(-10,149),R(94,177),'#0e2e2f','#dbb854',-.32)
pine(1948,917,348,'#0a292b','#eab562',-.61)
pine(1970,906,247,'#0d292a','#d8ac55',-.51)
pine(-61,933,321,'#0d3030','#d7a15a',.42)
cloud(338,871,1.16,-1)
cloud(880,964,.63,-1)
save('pine')
start();pavilion()
im.crop([round(v) for v in (*P(1144,415),*P(1384,626))]).save(cache/'kiosk.png')
v=Image.open(cache/'sky.png')
for n in ['jade','terrace','pine']:v.alpha_composite(Image.open(cache/(n+'.png')))
v=v.convert('RGB')
v.crop([round(q) for q in (*P(0,0),*P(1920,1080))]).resize((1920,1080),Image.Resampling.LANCZOS).save(cache/'panorama.jpg',quality=95)
v.save(cache/'cartoon.png',compress_level=2)
#@END
#@END
