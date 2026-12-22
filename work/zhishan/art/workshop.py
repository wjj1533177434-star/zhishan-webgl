"""A small imaginary Jiangnan weaving room with a treadle loom and a winding rack.
The frame is staged for a long diagonal view of the continuous warp.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *
sc=settings(34,2880,1800,-.27)
world('ccd9d9',.27)
def planks(name,palette,rough=.46):
    return [surface(name,palette,tuple(.63 if i==j else 6.6 for i in range(3)),4.85,rough,0,.16,.011,Coat_Weight=.14) for j in range(3)]
boards=planks('planed elm',['362012','86502f','cc864d'],.42)
cherry=planks('cherry',['23100b','61311e','b66830'])
dark=planks('beams',['160e0c','341913','733b25'],.62)
floorwood=[surface('floor',c,(6,.57,5),3.8,.53,0,.26,.017) for c in [
    ['2e2119','563b2b','895940'],['34211d','624435','97715a'],['24150f','523721','94603b']]]
bone=mat('ivory pin','d6ac67',.39)
bamboo=surface('polished bamboo',['6b421c','ba813b','f7df8b'],(6,5,.49),8,.42,0,.21,.004)
brass=surface('bronze',['744215','c28c3c','ffda81'],(1,1,1),9,.32,.77,.18,.003)
iron=mat('blackened iron','2a231f',.49,.46)
flax=mat('hemp','ab8045',.69)
walls=surface('lime and clay',['726047','aa937f','d0b597'],(1,1,1),4,.82,0,.35,.016)
thread=mat('raw silk','faf1cb',.54,0,Sheen_Weight=.64,Sheen_Roughness=.47)
threads=[mat('warp silk',h,.43,0,Sheen_Weight=.38) for h in ['d2b381','fff1be','f1cc87']]
silks=[surface('dyed skein', [a,b],(2,2,25),5,.32,0,.18,.009,Sheen_Weight=.45) for a,b in [('6b0c05','ea2712'),('034646','4eac89'),('2c160c','995938'),('472207','ffa243'),('0b1d26','365b68'),('a08957','fce6ab')]]
def beam(p,s,m=boards,v=.011,rot=(0,0,0)):
    return cube('tenoned wood',p,s,m[s.index(max(s))] if isinstance(m,list) else m,v,rot)
def spar(a,b,r,m=boards,w=.008):return between('rod',a,b,r,(m[2] if isinstance(m,list) else m),bev=w,n=32)
def cord(a,b,r=.003,ma=flax):curves('cord',[[a,b]],r,ma)
def band(x,y,z,r,w,ma):spar((x-w*.5,y,z),(x+w*.5,y,z),r,ma,.0015)
def peg(x,y,z,sign=1):
    band(x,y,z,.028,.022,iron);band(x+.009*sign,y,z,.018,.012,brass)
def shuttle(p,rotation,l,col):
    # Small bamboo-leaf shuttle, hollowed for the colour bobbin
    group=[]
    ma=bamboo
    for sign in [-1,1]:
        paths=[]
        for j in range(4):
            path=[]
            for i in range(47):
                t=i/46
                x=(t-.5)*l;u=sin(pi*t)**.75
                y=sign*l*.086*u
                path.append((x,y,l*(.013+j*.014+.018*(1-u))))
            paths.append(path)
        group.append(curves('shuttle rails',paths,.009*l,ma,1))
        group.append(ellipse('bamboo tip',(sign*.423*l,0,.036*l),(.094*l,.027*l,.026*l),ma))
    group.append(spar((-.342*l,0,.04*l),(.342*l,0,.04*l),.020*l,bone,.001))
    group.append(spar((-.29*l,0,.04*l),(.29*l,0,.04*l),.057*l,silks[col],.005))
    for ob in group:
        ob.location=V(p)+Quaternion((0,0,1),rotation)@ob.location
        ob.rotation_euler=(Quaternion((0,0,1),rotation)@ob.rotation_euler.to_quaternion()).to_euler()
# Loom base, stretching shafts, wedge-locks and foot pedals.
for sign in (-1,1):
    x=.87*sign
    beam((x,.09,.14),(.138,3.62,.145),cherry)
    beam((x,.05,.84),(.112,3.43,.137))
    for y,h in [(-1.38,1.195),(.445,2.156),(1.60,1.226)]:
        beam((x,y,h/2),(.134,.142,h))
        for z in [.14,.84,1.035]:peg(x+sign*.071,y,z,sign)
        if h>2:
            beam((x,y,h-.061),(.152,.181,.059),cherry)
            beam((x,y,h-.092),(.145,.157,.013),brass)
            for dy in [-1,1]:
                between('brace',(x,y+dy*.55,.84),(x,y,1.44),(.058,.086),cherry[2],box=True,bev=.008)
    for y in [-1.38,1.6]:
        beam((x,y,1.174),(.164,.19,.054),cherry)
        beam((x,y,1.126),(.144,.166,.014),brass)
    for dy in [-.18,.16]:
        beam((x+sign*.07,.445+dy,1.172),(.036,.048,.46),cherry)
    # Iron clutch and brass pin for the cloth beam
    for y in [-1.38,1.6]:
        band(sign*.98,y,1.012,.081,.15,cherry[2])
        band(sign*1.041,y,1.012,.061,.04,brass)
        band(sign*1.071,y,1.012,.033,.024,iron)
    for i in range(19):
        t=tau*i/19
        beam((sign*.809,-1.38+.15*cos(t),1.012+.15*sin(t)),(.045,.042,.062),cherry,.006,(t-.78,0,0))
    band(sign*.808,-1.38,1.012,.152,.058,cherry[2])
    band(sign*.78,-1.38,1.012,.089,.026,brass)
    between('locking arm',(x,-1.18,.844),(x*.945,-1.338,1.18),(.032,.041),iron,box=True,bev=.004)
    beam((x*.28,.14,.225),(.123,2.33,.059),cherry,.015,(.074*sign,0,0))
    for j in range(4):
        beam((x*.28,-.896+j*.052,.255+(-1.036+j*.052)*sin(.074*sign)),(.127,.012,.01),boards,.003)
for y in [-1.32,1.60]:
    beam((0,y,.18),(1.72,.105,.122),cherry)
    for i in range(2):beam((0,y,.21+i*.016),(1.82,.111,.006),boards,.002)
for y in [-1.38,1.60]:
    band(0,y,1.012,.103,2.03,boards[2])
    band(0,y,1.012,.114,1.322,thread)
    for s in [-1,1]:
        for j in range(3):band(s*(.666+j*.027),y,1.012,.107,.012,cherry[2] if j==1 else brass)
beam((0,.445,2.04),(2.25,.138,.114))
beam((0,.445,2.091),(2.11,.145,.013),cherry)
# Heddles alternate, tied to their own lever. Continuous yarn follows the beam surfaces.
for sign in [-1,1]:
    y=.42+.15*sign
    for h in [1.45,.76]:
        spar((-.8,y,h+.076*sign),(.8,y,h+.076*sign),.022,bamboo)
    for x in [-.57,.57]:
        cord((x,y,1.45+.076*sign),(x,.445,2.115),.007)
        cord((x,y,.76+.076*sign),(sign*.24,.37,.241),.0061)
        for i in range(4):band(x+.007*i,y,1.45+.076*sign,.027,.008,flax)
    spar((.695*sign,.445,1.863),(.695*sign,.445,2.066),.012,iron)
    band(.695*sign,.445,1.866,.071,.041,bamboo)
for slot in range(3):
    paths=[]; heddles=[]
    for i in range(slot,352,3):
        x=(i/351-.5)*1.31
        sgn=(i%2)*2-1;z=1.126+.081*sgn;y=.42+.15*sgn
        p=[(x,-1.492,1.012),(x,-1.463,1.093),(x,-1.38,1.128),
           (x,-1.062,1.128),(x,y,z),(x,1.604,1.128),(x,1.705,1.04),(x,1.71,.998)]
        paths.append(p)
        heddles.append([(x,y,.76+sgn*.076),(x,y,z-.024),(x-.001,y-.005,z),(x,y,z+.024),(x,y,1.45+sgn*.076)])
    curves('The full warp',paths,.00105,threads[slot])
    curves('Harness loops',heddles,.00132,bone)
# Reed, rod and cloth at the front
for y in [1.08,1.14]:spar((-.85,y,1.118),(.85,y,1.118),.017,bamboo,.001)
for x in [-.613,.61]:cord((x,1.60,1.14),(x,1.58,.89),.006)
beam((0,-1.18,1.128),(1.328,.354,.012),silks[1],.004)
for i in range(18):
    beam((0,-1.336+i*.009,1.136),(1.322,.007,.004),threads[0] if i%6 else silks[0],.001)
for i,(x,a,c) in enumerate([(-.37,.26,3),(.26,-.12,0),(-.032,-.09,4)]):
    shuttle((x,-1.196+i*.042,1.142),a,.31,c)
# Artisan's stool, polished edges, cross-braces.
for sx in [-1,1]:
    for sy in [-1,1]:
        between('splayed leg',(.47*sx,-1.976+.16*sy,.0),(.392*sx,-1.976+.111*sy,.537),(.064,.065),boards[2],box=True,bev=.012)
    beam((sx*.462,-1.976,.199),(.05,.35,.06),cherry)
beam((0,-1.976,.172),(.969,.055,.055),boards)
beam((0,-1.976,.524),(1.123,.385,.097),cherry,.023)
beam((0,-1.976,.572),(1.003,.307,.008),boards,.002)
# Room with a corner of exposed joinery. The paper screens are open to the garden.
for i in range(-24,22):
    x=.322*i
    for j in range(-2,2):
        beam((x,3.42*j+(i%3)*1.14,.0-.052),(.318,3.418,.105),seed.choice(floorwood),.005)
for x in (-4.48,-1.46,1.56,4.58):
    beam((x,3.41,2.58),(.194,.216,5.16),dark)
    for z in [.15,.91,3.96]:beam((x,3.41,z),(.236,.262,.128),cherry)
for x in (-4.48,4.58):
    beam((x,.07,2.52),(.1,6.88,5.06),walls,.0)
    for y in [-3.1,.31,3.41]:
        beam((x,y,2.25),(.216,.219,4.6),dark)
beam((.02,3.55,.398),(9.12,.16,.821),walls,.0)
beam((3.08,3.58,2.44),(3.06,.15,4.9),walls,.0)
for z in [.14,.819,3.941,4.32]:
    beam((.03,3.411,z),(9.22,.175,.145),dark)
beam((-.04,.52,4.5),(9.6,7.8,.12),dark)
for x in [-4.4,-1.45,1.56,4.5]:beam((x,.5,4.31),(.21,7.8,.29),cherry)
# Narrow repeating lattice. Lit slivers fall over the dark wood.
for ix in [-4.43,-1.41]:
    for j in range(4):
        x=ix+.729*j+.364
        for a in [-.339,.339]:
            beam((x+a,3.46,2.37),(.052,.1,3.091),cherry)
            beam((x+a*.887,3.46,2.37),(.016,.064,3.071),boards)
        for z in [.943,1.299,3.423,3.82]:beam((x,3.46,z),(.683,.078,.052),cherry)
        for z in [1.103,3.611]:
            for a in [-.226,0,.226]:
                beam((x+a,3.462,z),(.018,.052,.294),cherry,.004)
                for ang in [1,-1]:
                    beam((x+a+.073,3.456,z),(.014,.049,.216),cherry,.003,(0,.77*ang,0))
        if j in (0,3):
            for k in range(9):
                z=1.32+k*.26
                beam((x,3.46,z),(.66,.052,.018),cherry,.004)
            for a in [-.14,.14]:beam((x+a,3.46,2.36),(.017,.045,2.14),cherry,.003)
# Near side-table & silk stand
for s in [-1,1]:
    beam((2.87+s*.92,.97,.49),(.089,.093,.98),boards)
    beam((2.87+s*.92,1.75,.49),(.089,.093,.98),boards)
    beam((2.87+s*.96,1.32,1.686),(.071,.078,1.52),cherry)
beam((2.87,1.37,.95),(2.184,.971,.1),cherry,.013)
beam((2.87,1.37,.86),(2.088,.855,.092),boards,.009)
for h in [1.51,2.284]:spar((1.77,1.32,h),(3.98,1.32,h),.036,bamboo)
for i in range(11):
    x=2.046+i*.162
    ma=silks[[0,0,3,5,3,2,1,1,4,5,3][i]]
    lng=U(.49,.815)
    lines=[]
    for j in range(52):
        u=U(.043,.084);phase=U(0,tau)
        pts=[]
        for k in range(45):
            t=tau*k/44
            w=(1-cos(t))*.5
            pts.append((x+.052*sin(phase+w*6)+.019*cos(t*2.+i)*sin(t),
                        1.32+u*sin(t)+.021*w+.019*cos(phase+3*w),
                        2.34-(lng+.03*sin(phase))*w))
        lines.append(pts)
    curves('Hanks',lines,.005,ma,0,True)
    for j in range(3):spar((x,1.32,2.109+.009*j),(x,1.32,2.117+.009*j),.076,flax,.001)
def spool(x,y,z,r,h,idx):
    spar((x,y,z),(x,y,z+h),r*.31,bamboo,.003)
    for b in [z+.003,z+h-.034]:spar((x,y,b),(x,y,b+.032),r*1.1,boards,.008)
    spar((x,y,z+.033),(x,y,z+h-.029),r,silks[idx],.005)
    lines=[]
    for i in range(12):
        a=z+U(.05,h-.05)
        lines.append([(x+r*cos(t),y+r*sin(t),a+.008*sin(t+i)) for t in (tau*j/30 for j in range(31))])
    curves('outer winding',lines,.00175,silks[idx])
for i in range(8):
    spool(2.055+i*.232,1.034+U(-.04,.04),1.0,.083,U(.19,.43),seed.randrange(6))
for i in range(4):spool(1.155+[0,.268,.497,.325][i],-1.99+[0,.122,.16,-.171][i],.005,.095,U(.21,.36),[4,1,0,3][i])
# Split bamboo open basket
def basket(x,y,z,r,h):
    a=[];b=[]
    for i in range(53):
        t=i/53*tau
        path=[]
        for j in range(22):
            w=j/21;q=r*(.76+.23*sin(w*2.03))+.008*(-1)**(j+i)
            path.append((x+q*cos(t),y+q*sin(t),z+h*w))
        a.append(path)
    for j in range(21):
        w=j/20;q=r*(.76+.23*sin(w*2.03))
        b.append([(x+q*cos(t),y+q*sin(t),z+h*w) for t in (i/80*tau for i in range(80))])
    curves('uprights',a,.008,bamboo)
    curves('wrapped cane',b,.0089,flax,1,True)
    curves('bound rim',[b[0],b[-1]],.016,bamboo,2,True)
    for i in range(7):
        t=tau*i/7
        spool(x+r*.6*cos(t),y+r*.6*sin(t),z+.032,r*.233,h*U(.91,1.3),[1,3,1,0,0,5,4][i])
basket(-1.56,-1.48,.014,.414,.42)
basket(1.61,-.56,.014,.374,.35)
# Fluted jar with long-handled brushes on a side bench
celadon=mat('crackle glaze','5a8175',.22,0,Coat_Weight=.64)
beam((-2.67,.76,.914),(1.04,2.98,.094),cherry)
for s in [-1,1]:
    for t in [-1,1]:beam((-2.67+s*.37,.76+t*1.29,.442),(.113,.123,.86),dark)
for i in range(11):
    x=-2.68+U(-.25,.29);ht=U(.25,.42);k=seed.randrange(6)
    if i not in (3,4,5,7,8):spool(x,-.55+i*.24,.966,.105,ht,k)
for i in range(5):
    beam((-2.45,.41,1.01+i*.061),(.576,.523,.056),threads[i%3],.016,(0,0,U(-.13,.14)))
# Milky garden through the windows. Slender bamboo is three-dimensional, casting shadows.
sunwash=emission('white haze','ffeab1',2.46)
garden=cube('Courtyard beyond',(0,11.6,3),(32,.2,19),sunwash)
garden.visible_shadow=False
tints=[emission('Leaf wash',h,u) for h,u in [('536c3f',1.06),('afaf6b',1.24),('c5bd76',1.28),('546245',1.3)]]
for k in range(16):
    x=U(-9,3);y=U(5.8,10.4);a=U(-.4,.4)
    c=seed.choice(tints)
    spar((x,y,0),(x+a,y,6),U(.016,.052),c,0)
    for j in range(6):
        z=U(.44,4.83)
        u=x+z/6*a;sgn=seed.choice([-1,1])
        q=(u+sgn*U(.21,.83),y,z+U(.23,.68))
        cord((u,y,z),q,.005,c)
        for n in range(9):
            phi=U(-1.07,1.3);size=U(.086,.36)
            o=V(q)+V((U(-.22,.22),0,U(-.093,.07)))
            v=V((sgn*cos(phi),U(-.26,.24),-sin(phi)))*size
            m=V((sgn*sin(phi),0,cos(phi)))*size*.098
            mesh('bamboo blade',[o,o+.43*v+m,o+v,o+.46*v-m],[(0,1,2,3)],seed.choice(tints))
lamp((-2.03,3.13,2.93),(0,0,1.13),328,4.2,'ffdeac',sy=2.1)
lamp((-6,7,6),(.6,-1,0),7.4,.061,'ffcc78','SUN')
lamp((1.33,-2.56,3.4),(.5,.0,.76),94,2.9,'addef2')
lamp((.2,1.71,2.88),(.0,0,1.01),56,1.38,'ffe3ad')
lamp((1.35,-1.62,3.65),(2.41,1.06,1.8),93,1.58,'ffd497')
# A celadon bottle and a plum branch by the window.
x0=-2.954;y0=1.228
profile=[(.089,0),(.132,.021),(.154,.088),(.181,.229),(.153,.315),(.077,.411),(.058,.51),(.059,.586),(.082,.6),(.081,.616),(.053,.619),(.046,.56)]
def vase(u,v):
    r,h=profile[round(v*(len(profile)-1))]
    return (x0+r*cos(u*tau),y0+r*sin(u*tau),.966+h)
grid('Celadon',vase,52,len(profile)-1,celadon,True)
blossom=mat('Plum petal','ffe9cf',.71,Subsurface_Weight=.37)
buds=mat('Plum bud','dc6a40',.61)
root=(x0,y0,1.512)
def branch(p,vec,n,rad):
    prev=V(p);vec=V(vec)
    for i in range(n):
        a=(i+1)/n
        q=V(p)+vec*a+V((U(-.036,.028),U(-.04,.039),U(-.04,.03)))
        spar(prev,q,rad*(1-a*.63),dark,.001)
        if rad>.009 and i>0:
            branch(q,(U(-.39,.32),U(-.36,.32),U(.13,.33)),3,rad*.39)
        elif rad<.008 and i>=1:
            ellipse('Bud',q,(.018,.016,.024),buds,seg=10)
            if seed.random()>.31:
                for j in range(5):
                    b=tau*j/5
                    ellipse('Petal',q+V((cos(b)*.023,-.01,sin(b)*.023)),(.022,.011,.015),blossom,(0,-b,0),10)
        prev=q
branch(root,(.076,.29,1.121),7,.014)
branch(root,(-.493,-.16,.686),5,.012)
branch(root,(.423,-.076,.832),6,.0098)
# Cast-off tail of silk on a dark board, close to the camera
for i in range(3):
    pts=[]
    for j in range(110):
        t=j/109
        pts.append((1.34+.17*cos(t*2*pi*1.42+.55)+.482*t,-2.09-.29*sin(t*2*pi)+.13*t,.009+i*.002))
    curves('Silk end',[pts],.0019,silks[0])
# The lattice shapes the morning light through a thin veil of dust.
mist=bpy.data.materials.new('Suspended dust')
mist.use_nodes=True;nt=mist.node_tree;out=nt.nodes.get('Material Output')
nt.nodes.remove(nt.nodes.get('Principled BSDF'))
med=node(nt,'VolumeScatter')
med.inputs['Density'].default_value=.009
med.inputs['Anisotropy'].default_value=.35
med.inputs['Color'].default_value=linear('ffdbaf')
link(nt,med,0,out,'Volume')
cube('Air',(0,-.42,2.23),(9.13,7.62,4.45),mist)
if os.environ.get('UPRIGHT')=='1':
    sc.render.resolution_x=1480;sc.render.resolution_y=2400
    camera((3.75,-7.19,4.06),(.075,-.316,1.20),36,8.16,.73,-.008)
    render('studioP')
else:
    camera((4.84,-7.61,3.73),(.91,.08,1.046),42,8.74,.71,-.013)
    render('studio')
#@END
