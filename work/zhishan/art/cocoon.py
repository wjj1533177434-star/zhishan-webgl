"""Silk cocoon between mulberry leaves. Run in Blender, see tools/renders.py."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *
import numpy as np
sc=settings(22,2880,1800,-.15)
world('aec3b2',.16)
# The silk is spun in loops that touch an imperfect surface of revolution.
co=V((1.46,.02,.01))
rot=Quaternion((0,1,0),.47) @ Quaternion((1,0,0),-.13)
def shell(th,la,r=0):
    t=cos(la);sx=sin(la)
    rho=.962*(1+.054*sin(2.7*t)+.055*cos(t*7.35+2.85)-.044*t*t)
    rho*=1+.012*cos(th*5+3*t)+.009*sin(11*th-7*t)+.005*sin(th*23+16*t)
    return co+rot@V(((rho+r)*sx*cos(th),(.91*rho+r)*sx*sin(th),(1.54+r)*t))
ma=surface('Unreeled silk',['cf995d','fff0c9','fffde9'],(1,1,1),42,.6,0,.27,.015,Subsurface_Weight=.23,Subsurface_Scale=.17,Sheen_Weight=.42)
grid('Sericin shell',lambda u,v:shell(u*tau,.001+(pi-.002)*v),164,103,ma,True,True)
fils=[
    mat('Honey silk','eac182',.46,0,Sheen_Weight=.25),
    mat('Ivory silk','ffedc8',.43,0,Sheen_Weight=.52),
    mat('Outer floss','fff8dc',.37,0,Sheen_Weight=.57),
    mat('Stray floss','fbe3a0',.42,0,Sheen_Weight=.63)]
for k,(count,thick,offset) in enumerate([(1120,.00187,.003),(2130,.00152,.009),(820,.00135,.018),(275,.00119,.034)]):
    lines=[]
    for i in range(count):
        t=U(-pi,pi);a=U(.05,pi-.05);length=U(.43,1.31)
        wave=U(3.3,7); tilt=U(-pi,pi);pp=[]
        for j in range(27):
            l=j/26
            u=t+length*l*cos(tilt)+sin(l*wave)*.107+sin(17*l+tilt)*.014
            v=a+length*l*sin(tilt)*.92+sin(1.85*wave*l)*.036
            d=offset*(.57+sin(pi*l)*U(.71,1.01)*(1.8 if k==3 else 1))+U(-.001,.0028)
            pp.append((*shell(u,v,d),.42+.58*sin(pi*l)**.41))
        lines.append(pp)
    curves('Spun fibres '+str(k),lines,thick,fils[k])
# A bark-covered support, the stem and the fork holding the cocoon.
wood=surface('Mulberry bark',['1e190e','62401b','9d7830'],(.62,1.7,3),7,.73,0,.4,.06)
stem=surface('Stalks',['354019','868232','a0a039'],(4,4,1),3,.48,0,.25,.02)
def arc(a,b,c,x):
    return V(a)*(1-x)**2+V(b)*2*x*(1-x)+V(c)*x*x
def twig(a,b,c,r,t,ma):
    pts=[]
    for i in range(24):
        x=i/23
        pos=arc(a,b,c,x)+V([.013*sin(x*19),.018*sin(x*11),.01*cos(x*22)])
        pts.append((*pos,(1-x*(1-t))*(.97+.034*sin(x*21))))
    curves('Supporting twig',[pts],r,ma,3)
twig((-5,.6,-3.45),(.41,.26,-1.99),(6,.05,-.65),.26,.64,wood)
twig((-.23,.42,-1.92),(2.61,.36,-1.24),(4.18,.19,3.53),.13,.4,wood)
twig((3.35,.25,1.21),(3.75,.14,1.8),(5,-.13,2.08),.08,.37,stem)
twig((-.43,.29,-2.1),(-2,.8,-.95),(-2.56,.43,2.48),.12,.38,wood)
twig((3.09,.34,.97),(2.73,.5,1.44),(2.48,.73,1.68),.045,.07,wood)
# Loose anchor silk across the fork
spun=[]
for i in range(121):
    p1=shell(U(-2,1.77),U(.5,2.72),.042)
    if i%2: p2=arc((-.23,.42,-1.92),(2.61,.36,-1.24),(4.18,.19,3.53),U(.41,.83))
    else:p2=arc((-5,.6,-3.45),(.41,.26,-1.99),(6,.05,-.65),U(.43,.72))
    c=(p1+p2)*.5+V((U(-.42,.35),U(-.28,.27),U(-.26,-.007)))
    spun.append([(*arc(p1,c,p2,j/14),U(.47,1.0)) for j in range(15)])
curves('Anchor web',spun,.0019,fils[-1])
# Thin leaf skin, branching veins, heart-shaped base and saw-tooth margin.
green=surface('Mulberry cuticle',['072420','164433','73913d'],(1,1,1),7,.5,0,.27,.027,Sheen_Weight=.09,Subsurface_Weight=.085,Subsurface_Scale=.034)
n=green.node_tree;bs=n.nodes['Principled BSDF'];output=n.nodes['Material Output']
tr=node(n,'BsdfTranslucent');tr.inputs['Color'].default_value=linear('55923b')
mx=node(n,'MixShader');mx.inputs[0].default_value=.195
link(n,bs,0,mx,1);link(n,tr,0,mx,2);link(n,mx,0,output,0)
connect=mat('Leaf veins','6c8439',.48,Subsurface_Weight=.1)
dew=mat('Morning dew','eefbe6',.044,0,Transmission_Weight=1,IOR=1.335)
def leaf(base,tip,normal,rm=.372,drops=0):
    base=V(base);axis=V(tip)-base;le=axis.length;ex=axis.normalized()
    side=V(normal).cross(ex).normalized();up=ex.cross(side)
    amp=U(-.105,.12);rot=U(-.25,.25);phase=U(0,pi)
    def point(t,r):
        w=max(.00001,sin(t**.78*pi))**.67
        w=w*rm*(.85+.31*cos(t*pi))
        w*=1+abs(r)**4*(.052*sin(t*121+phase)+.029*sin(40*t)+.026*sin(t*244+phase))
        h=amp*sin(pi*t)+rot*r*w*(t-.51)+w*(.124*abs(r)+r*r*.102*sin(5*t+phase)+.057*abs(r)*sin(t*28+r*8))
        h+=.014*w*sin(t*76-40*abs(r)+phase)*r*r
        return base+le*(ex*(t-.13*r*r*sin(t**.33*pi))+side*(w*r+.049*sin(t*7))+up*h)
    grid('Serrated mulberry leaf',lambda u,v:point(u,v*2-1),182,30,green)
    mid=[(*point(i/70,0),1.0-i/78) for i in range(71)]
    curves('Central vein',[mid],.0052*le,connect,1)
    ser=[];sec=[]
    for i in range(8):
        for k in [-1,1]:
            m=.056+i*.106+U(-.024,.024);dx=U(.178,.248)*(1-.66*m)
            def vpt(u):return point(clamp(m+dx*u**1.33),k*u)
            ser.append([(*(vpt(j/30)+up*.0019*le),1-j/31) for j in range(31)])
            for j in range(3,10):
                u=j/11
                sec.append([(*(point(min(.998,m+dx*u**1.33+n*.010),k*(u+.010*n))+up*le*.0009),1-n/9)for n in range(9)])
    curves('Secondary veins',ser,.00215*le,connect,1);curves('Tertiary veins',sec,.00093*le,connect)
    for i in range(drops):
        p=point(U(.2,.82),U(-.82,.82))
        r=le*U(.004,.018)
        ellipse('Dewdrop',p+up*r*.49,(r,r*.9,r*.83),dew,up.to_track_quat('Z','Y').to_euler(),22)
leaf((3.57,.07,2.20),(-.56,1.25,3.07),(.2,-.61,.73),.254,16)
leaf((3.23,.24,.95),(5.48,.42,-2.02),(-.32,-.73,.67),.406,19)
leaf((3.36,.25,-.97),(-.17,-1.23,-2.01),(-.04,-.61,.87),.451,23)
leaf((-.45,.36,-1.93),(-4.62,-1.33,-.14),(-.19,-.53,.95),.36,12)
leaf((-.47,.46,-2.01),(-1.64,1.43,.41),(-.44,-1,.14),.42,7)
leaf((3.61,.21,-.78),(4.51,-2.5,-3.73),(-.31,-.85,.33),.32,2)
leaf((-2.46,.34,1.9),(-4.99,-1.29,1.23),(-.55,-.93,.46),.39,1)
# Out-of-focus greenery in the orchard behind the focus plane
for i in range(9):
    x=U(-7,7);y=U(3.3,8.2);z=U(-3,3)
    leaf((x,y,z),(x+U(-2.3,2.3),y+U(-1,1),z+U(-3.6,3)),(0,-1,U(-.48,.85)),U(.21,.44))
far=[emission('Canopy '+str(i),c,w) for i,(c,w) in enumerate([('101f17',.45),('123b2f',.34),('386c53',.49),('7d9f6a',.91),('f6cb73',1.53),('fff6c9',2.87)])]
cube('Deep shade',(0,12,0),(38,.1,26),far[0])
for i in range(273):
    x=U(-10,10);y=U(6.8,10);z=U(-6,5);m=U(.19,1.85)
    k=int(clamp((x*.25+z*.32+U(0,2.6)),0,4))
    if seed.random()<.19:m=U(.024,.34);k=4+seed.randrange(2)
    ellipse('Blur', (x,y,z),(m,m*.2,m*U(.45,1.46)),far[k],(0,U(-.8,.8),0),12)
for i in range(37):
    x=U(-5,5);z=U(-.4,3.5);m=U(.015,.26)
    ellipse('Leaf light',(x,U(2.55,4.3),z),(m,m*.25,m),far[seed.choice([2,3,3,4,5])],seg=18)
lamp((1.4,2.65,3.5),co,620,2.6,'ffe7a9')
lamp((-.51,-3.6,3.5),co,194,3.3,'fff9ea')
lamp((-.48,1.85,1.25),co,320,1.16,'ffdb99')
lamp((3.91,-.8,1.33),co,46,1.46,'e8fbee')
lamp((-2.8,-1.7,-.13),co,45,2.43,'76b895')
camera((0,-13.2,1.38),(0,.0,.0),52,12.59,.088)
render('cocoon')
