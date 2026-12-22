"""Weave a pentatonic chamber score and the foley track. All voices are synthesized.
No samples or sound banks. 'seconds' are measured relative to each chapter.
"""
from pathlib import Path
import numpy as np, math, subprocess, wave, json
import scipy.signal as sig
import imageio_ffmpeg
root=Path(__file__).resolve().parents[1];cache=root.parent/'rushes';cache.mkdir(exist_ok=True)
SR=44100
# Read the same release geometry, ink lifts and time mapping as the projector.
# No duplicated timing table for the drops. Node runs these local files only.
metadata = subprocess.check_output(['node','-e',r"""
const fs=require('node:fs');
const files=['core','02-frame','02-reel','03-dye','04-workshop','05-inkpath','05-drawing','07-packing','09-warp','story','link-reel'];
const body=files.map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n');
const js=body+`
const lead=stops.slice(0,-1).map((t,i)=>{
 const m=cut((t+stops[i+1])*.5);
 return (m.k-m.next)/(1-m.next);
});
const index=order.indexOf(9);
let a=stops[index-1],b=stops[index];
for(let j=0;j<46;j++){const x=.5*(a+b);if(cut(x).x<.5)a=x;else b=x}
const finishGL='',dry={flat(){},grid(){},capture(){},targetAt(){return 1},g:{bindFramebuffer(){}}};
const crossings=[[-1,.228,.338],[1,.36,.477]].map(([s,lo,hi])=>{
 for(let n=0;n<35;n++){
   const middle=(lo+hi)/2,q=cut(stops[1]+(stops[2]-stops[1])*middle);
   dry.s={port:0,ar:16/9,detail:0,wound:0,offset:[0,0]};shellFlight(dry,q);
   if((shots[2].cam.eye[1]-.691)*s<0)lo=middle;else hi=middle
 }
 return cut(stops[1]+(stops[2]-stops[1])*(lo+hi)/2).next
});
// Follow the actual dolly. A change of framing never moves the sound
// of crossing the bearing to a transition percentage or a title cue.
const W=shots[2], loEye=W.guide, normal=W.guideNormal;
function bisect(fn){
 let a=.49,b=1;
 if(fn(a)>0 || fn(b)<0)throw Error('unbracketed reeling cue');
 for(let j=0;j<39;j++){
   const k=(a+b)/2;if(fn(k)<0)a=k;else b=k
 }
 return (a+b)/2
}
dry.s={port:0,ar:16/9,detail:0,wound:0,offset:[0,0]};
const guideTime=bisect(t=>{
  W.paint(dry,t);
  return dot(minus(W.cam.eye,loEye),normal)
});
// The centre of a crossbar passes the take-up normal when the thread
// is tangent to that bar at the midpoint of its rounded shoulder.
const {theta}=W.winding(0,0),step=PI/4;
const [_,y,z]=minus(W.axle,W.feedStart);
const shoulder=Math.atan2(y,-z)+Math.asin(W.shoulderRadius/Math.hypot(y,z));
const start=((theta-shoulder)%step+step)%step;
const windings=[0,1,3,5,6,7,8,9,10].map(i=>bisect(t=>W.turns(t)*TAU-start-step*i));
const layTime=windings[5];
console.log(JSON.stringify({order,stops,lead,crossings,windings,guideTime,layTime,packing:shots[7].contacts,loom:shots[4].contacts,coil:shots[9].coilRange,steps:shots[10].timing,stations:shots[10].stopsAt,cap:cut(.5*(a+b)).next,rain:shots[3].rain,brushTiming:shots[5].brushTiming,brush:inkPath.map(a=>a.slice(0,2))}));
`;
new Function(js)();
"""],cwd=root)
film=json.loads(metadata)
stops=film['stops']
sync=[]
def local(t):return d*(lead+t*(1-lead))
def mark(event,t):
    offset=local(t)
    assert 0<=offset<=d
    sync.append(dict(event=event,shot=shot,motion=t,second=offset+stops[n],sample=round((offset+stops[n])*SR)))
    return offset
def invert(value):
    # Invert smoothstep without quantising the result to a frame boundary.
    return .5-math.sin(math.asin(1.-2.*value)/3.)

rng=np.random.default_rng(105818)
U=rng.uniform
def tseries(d):return np.arange(round(SR*d),dtype=np.float64)/SR
def smooth(t):
    u=np.clip(t,0,1)
    return u*u*(3-2*u)
def filt(w,bounds):
    return sig.sosfilt(sig.butter(2,bounds,fs=SR,btype='bandpass',output='sos'),w)
def noise(d,lo,hi):
    x=filt(rng.normal(0,1,round(SR*d)),[lo,hi])
    return x/(np.std(x)+1e-9)
def freq(m):return 440.*2**((m-69)/12.)
def gate(t,a,r):
    return smooth(t/a)*smooth((t[-1]-t)/r)
def put(at,x,g,pan=0,texture=False):
    a=int(round(at*SR));b=min(len(cue),a+len(x))
    if a>=b:return
    v=x[:b-a]*g
    track=friction if texture else cue
    track[a:b,0]+=v*np.sqrt(1-pan)
    track[a:b,1]+=v*np.sqrt(1+pan)
def silk(at,m,g=.52,d=3.2,p=0,bend=0,bright=1.):
    # A plucked string with a slightly detuned partner, a moving left hand, and a bridge.
    t=tseries(d); f=freq(m);w=np.zeros_like(t)
    attacks.append(at)
    det=1+.0028*np.exp(-45*t)+.0014*np.sin(2*np.pi*4.28*t)*smooth((t-.32)/.7)
    det*=2**(bend/12*smooth((t-.17)/.42))
    phase=2*np.pi*np.cumsum(det)*f/SR
    pos=U(.166,.226)
    for j in range(1,17):
        k=j*math.sqrt(1+.000054*j*j)
        if k*f>13700:break
        amp=math.sin(pos*j*math.pi)/(j**1.31)*(1 if j==1 else bright)
        decay=np.exp(-t*(.935+.357*j+.027*j*j)*(.72 if m<58 else 1))
        phi=U(-.03,.03)
        w+=amp*decay*(np.sin(phase*k+phi)+.288*np.sin(phase*k*1.00247-phi))
    w*=gate(t,.004,.18)
    w+=noise(d,690,3580)*np.exp(-92*t)*.041*smooth(t/.001)
    # Short wooden body resonances
    w+=.041*np.sin(2*np.pi*183*t)*np.exp(-19*t)*gate(t,.012,.04)
    put(at,w,.53*g,p)
def bell(at,m,g=.21,d=3.95,p=.12):
    t=tseries(d);w=t*0
    for i,(a,h) in enumerate([(1,1),(2.003,.26),(2.794,.17),(3.014,.112),(4.29,.144),(6.3,.087),(8.1,.037)]):
        w+=h*np.sin(2*np.pi*freq(m)*a*t)*np.exp(-t*(1.33+i*.57))
    put(at,w*gate(t,.008,.45),g*.55,p)
def reed(at,m,d,g=.23,p=.13,orn=0):
    # Narrow breath band, irregular wind and a small scoop into the first note
    t=tseries(d);vib=(.0018+.0036*smooth(t/.47))*np.sin(2*np.pi*5.12*t+.26*np.sin(t*2))
    wind=noise(d,4,12)
    shape=1.-.019*np.exp(-t*26)+vib+.00112*wind
    shape*=2**(orn*smooth((t-.11)/.151)/12)
    ph=2*np.pi*freq(m)*np.cumsum(shape)/SR
    w=np.sin(ph)+.253*np.sin(2*ph+.1)+.089*np.sin(3*ph)+.024*np.sin(4*ph-.1)
    w*=.89+.04*wind+.10*np.sin(t*6.71)
    w+=.053*noise(d,630,3640)+.063*noise(d,freq(m)*.84,freq(m)*1.21)
    put(at,w*gate(t,min(d*.36,.22),min(d*.45,.44)),g*.67,p)
def air(at,m,d,g=.16,p=0):
    t=tseries(d);w=t*0;f=freq(m)
    for j,x in enumerate([-.003,.0022,.0]):
        for n in range(1,6):
            a=U(0,math.tau)
            env=.51+.17*np.sin(t*2.28+a)+.32*smooth(t/.52)
            w+=env*(.25/n**1.72)*np.sin(2*np.pi*t*f*n*(1.+x)+a+.15*np.sin(t*(1.61+x)+a))
    w+=.032*noise(d,f*.68,f*3.12)
    put(at,w*gate(t,.85,min(1.67,d*.41)),g,p)
def wind(at,d,lo=135,hi=1900,g=.062,p=0):
    t=tseries(d);w=noise(d,lo,hi);u=noise(d,4,13)
    put(at,w*gate(t,min(d*.54,.91),min(d*.61,.76))*(.716+.114*u+.122*np.sin(t*11.3)),g*.414,p,texture=True)
def knock(at,g=.249,p=.13,f=268):
    t=tseries(.43)
    w=(np.sin(t*math.tau*f)*np.exp(-31*t)
       +.38*np.sin(t*math.tau*f*1.91)*np.exp(-43*t)
       +.27*np.sin(t*math.tau*f*2.753)*np.exp(-54*t))
    w+=noise(.43,330,3820)*.28*np.exp(-84*t)
    put(at,w*gate(t,.0011,.058),g,p)
def water(at,g=.126,p=-.24,f=510):
    t=tseries(.31);v=math.tau*f*(t+1.72*t*t+.00036*np.sin(167*t))
    w=(np.sin(v)+.30*np.sin(v*1.936))*np.exp(-23*t)
    w+=.32*np.sin(2.65*v+.39)*np.exp(-49*t)
    w+=noise(.31,1400,6420)*np.exp(-44*t)*.19
    put(at,w*gate(t,.003,.032),g,p)
def hit(at,g=.16,f=73,p=-.08):
    t=tseries(1.7)
    put(at,(np.sin(math.tau*f*t+2.19*(1-np.exp(-t*20)))+.3*np.sin(math.tau*f*1.43*t))*np.exp(-4*t)*gate(t,.003,.14),g,p)
def room(length,side):
    t=tseries(length)
    # Early reflections and a decorrelated soft hall
    ir=noise(length,105,6350)*smooth((t-.025)/.061)*np.exp(-4.1*t)
    ir/=np.linalg.norm(ir)
    for n,g in [(.021,.29),(.042,.25),(.068,.17),(.106,.13),(.163,.09)]:ir[int(SR*n*(1.15 if side else 1))]+=g
    return ir
space=[room(1.85,i) for i in range(2)]
def mix(d):
    # Attenuate friction around the attack of a plucked note, not the droplets.
    duck=np.ones(len(cue))
    for when in attacks:
        l=max(0,round(SR*(when-.047)));r=min(len(cue),round(SR*(when+.297)))
        t=np.arange(l,r)/SR-when
        duck[l:r]=np.minimum(duck[l:r],1.-.52*smooth((t+.047)/.042)*smooth((.297-t)/.211))
    cue[:]+=friction*duck[:,None]
    stem=cue[:round(d*SR)].copy()
    mono=cue.mean(axis=1)
    for k in range(2):
        wet=sig.fftconvolve(mono,space[k])[:len(stem)]
        stem[:,k]+=wet*.236
    stem=sig.sosfilt(sig.butter(2,35,btype='highpass',fs=SR,output='sos'),stem,axis=0)
    t=tseries(d)
    if shot==2:
        # Preserve the fundamental through the dive. Only the upper band and
        # direct stereo width briefly close as the lens goes under the water.
        a,b=[local(x) for x in film["crossings"]]
        wet=(smooth((t-a+.105)/.224)*smooth((b-t+.073)/.209))[:,None]
        bath=sig.sosfilt(sig.butter(2,1065,btype='lowpass',fs=SR,output='sos'),stem,axis=0)
        stem=stem*(1-.74*wet)+wet*.74*(.769*bath+.182*bath.mean(axis=1)[:,None])
    stem*=gate(t,.053,.57 if d<=7 else 1.08)[:,None]
    return stem
def ground(chords,d):
    for m,g,p in chords:air(.0,m,d-.08,g,p)
def phrase(notes):
    for at,m,g,*opt in notes:
        b=opt[0] if opt else 0
        silk(at,m,g,d=3.8,p=U(-.39,.34),bend=b)
suite=[];slate=[]
for n,shot in enumerate(film['order'][1:]):
    d=stops[n+1]-stops[n];cue=np.zeros((round((d+2)*SR),2))
    lead=film['lead'][n];friction=np.zeros_like(cue);attacks=[]
    i=shot-1
    if i==0:
        ground([(38,.132,-.07),(45,.122,.41),(62,.069,-.32)],d)
        wind(.37,5.26,390,2120,.022,-.34)
        wind(1.73,2.13,2210,6900,.014,.26)
        wind(2.26,1.61,1120,4700,.013,-.24)
        phrase([(.14,50,.57),(.48,57,.33),(1.205,62,.42),(2.12,69,.39),(2.38,71,.29),(3.79,66,.38),
                (5.51,45,.38),(7.875,59,.36),(8.46,62,.33),(9.25,64,.31,-2)])
        reed(3.81,78,1.58,.13,-.22);reed(5.28,76,2.05,.135,-.23);reed(7.09,71,2.46,.131,-.24)
        bell(6.46,81,.119)
        wind(6.59,3.8,1900,7430,.009)
        state=rng.bit_generator.state
        wind(4.69,1.162,511,3620,.022,.19)
        bell(3.92,88,.062,1.48,-.21)
        rng.bit_generator.state=state
    if i==1:
        ground([(47,.134,.11),(54,.119,-.21),(62,.058,.12)],d)
        wind(.042,5.11,290,2010,.021,-.41)
        for j in range(27):water(U(1.01,5.17),U(.009,.031),U(-.7,.25),U(421,921))
        phrase([(.143,59,.48),(1.14,62,.33),(1.777,66,.41),(2.24,71,.27),(3.79,78,.244),
                (5.05,47,.47),(6.23,54,.34),(6.957,62,.314),(8.625,66,.45,3),(10.18,62,.263)])
        # Let the eyelet breathe. Two passes under the guide are left unaccented.
        for j,t in enumerate(film["windings"],1):
            at=mark("reel",t)
            knock(at,(.098 if j%2==0 else .055)*U(.85,1.11),.36,186+(j%2)*75+U(-6,6))
            wind(at-.061,.48,570,1700,.012,.24)
        state=rng.bit_generator.state
        down=mark("immerse",film["crossings"][0])
        up=mark("surface",film["crossings"][1])
        wind(down-.317,.697,88,486,.057,-.31)
        wind(down-.164,up-down+.37,63,281,.029,.217)
        water(down,.059,-.239,279)
        water(down+.083,.017,-.427,491)
        water(down+.225,.026,.037,362)
        wind(up-.116,.484,358,2201,.041,.29)
        water(up-.018,.041,.276,423)
        water(up+.149,.014,.392,639)
        bell(up+.055,83,.135)
        eye=mark("guide",film["guideTime"])
        land=mark("lay",film["layTime"])
        wind(eye-1.06,1.34,560,2420,.026,-.24)
        wind(eye-.36,.76,2350,7240,.038,.11)
        bell(eye-.007,86,.079,1.62,-.036)
        wind(eye+.02,1.59,1230,4720,.021,.27)
        wind(land-.47,.73,410,2310,.029,-.09)
        knock(land+.012,.032,-.116,359)
        rng.bit_generator.state=state
    if i==2:
        ground([(43,.148,.17),(50,.124,-.31),(59,.061,.41)],d)
        hit(1.87,.153,73);wind(.51,4.25,95,820,.057,-.29)
        wind(3.07,3.97,1660,7134,.013,-.38)
        phrase([(.09,55,.44),(1.841,50,.46),(2.34,59,.21),(3.143,62,.28),(4.09,66,.27),(5.613,69,.46,2),(7.62,62,.268),(8.01,54,.37)])
        reed(3.71,71,2.08,.137,.28);reed(5.45,69,2.44,.15,.27)
        for drop in film["rain"]:
            at=mark("water",drop["hit"])
            size=drop['r']/.04
            # Larger drops sound darker. Pan and pitch still vary in close pairs.
            water(at,U(.054,.093)*size**1.18,-.23+drop["x"]*.32,U(443,583)/size)
        bell(9.375,78,.145)
    if i==3:
        ground([(38,.141,-.08),(57,.11,.36),(66,.067,-.42)],d)
        wind(.13,5.8,220,1720,.026,.25)
        m=film["loom"]
        enter=mark('shuttle-enter',m['glide'][0])
        exit_=mark('shuttle-clear',m['glide'][1])
        wind(enter,exit_-enter,610,2460,.037,-.11)
        wind(exit_-.79,1.06,1880,5530,.016,.22)
        rest=mark('shuttle-rest',m['land'][1])
        knock(rest,.066,-.18,302)
        knock(rest+.031,.033,-.24,431)
        for j,t in enumerate(m['pedal'][1::2]):
            at=mark('treadle',t)
            pan=[-.32,.115][j]
            wind(at-.57,.64,193,1120,.032,pan)
            knock(at,.092,pan,[166,202][j])
            knock(at+.033,.049,-.46*pan,291)
        phrase([(.51,50,.44),(1.024,57,.37),(1.61,62,.36),(3.58,54,.39),(4.01,59,.24),
                (4.93,66,.34),(6.26,69,.34),(7.57,64,.263),(8.064,62,.39)])
        reed(3.67,78,1.37,.119,.351);reed(4.83,76,1.54,.123,.34);reed(6.01,74,2.71,.127,.3)
    if i==4:
        ground([(45,.112,-.34),(52,.088,.25),(59,.046,-.18)],d)
        phrase([(.17,57,.35),(1.118,64,.36),(2.23,69,.41),(3.68,76,.251),(4.56,74,.26),
                (6.32,66,.26),(7.33,62,.32),(8.17,64,.27),(9.62,57,.36),(10.49,71,.28,-2)])
        # Follow the drawing under the warp. A short paper sound moves
        # with its curled edge, then the silk hushes as the sheet lifts.
        wind(1.662,1.28,594,3216,.042,-.48)
        wind(mark("unfurl",.169),1.463,1086,6875,.058,-.117)
        wind(2.603,1.048,730,3758,.044,.41)
        wind(mark("through-warp",.311),1.337,815,3964,.033,.14)
        touch,trace=film['brushTiming']
        for start,end in film['brush']:
            at=mark("brush",touch+trace*start)
            wind(at,max(.13,local(touch+trace*end)-at),1146,5760,.015,.236)
        bell(11.37,81,.104)
    if i==5:
        ground([(47,.126,.18),(54,.119,-.21),(59,.086,.27)],d)
        hit(1.54,.131,62)
        wind(.675,3.5,190,1200,.039,.3);wind(3.84,2.98,400,4100,.024,-.21)
        wind(8.24,2.91,296,2901,.023,.28)
        phrase([(.15,47,.46),(.84,59,.36),(1.562,62,.34),(2.51,66,.4),(3.72,71,.28),(4.591,69,.28),
                (5.418,71,.35),(6.577,74,.39),(7.39,78,.28),(8.325,76,.276),(9.157,69,.42),
                (10.35,66,.36),(11.04,62,.34),(12.112,59,.31),(12.681,54,.27)])
        # The red boat rolls edge-on and comes back through the second
        # shed. Silk brushes precede the beat, first red, then jade.
        for value,g,f,side in [(.442,.059,184,-.21),(.526,.069,324,.314),(.559,.113,251,-.06),(.617,.078,212,.07),(.715,.047,176,-.41),(.979,.107,231,.217)]:
            at=mark("return",value)
            knock(at,g,side,f)
        for start,span,p in [(.153,1.9,-.33),(.349,1.23,.21),(.431,1.13,.27),(.63,1.18,-.38),(.719,1.22,.214)]:
            wind(local(start),span,672,5331,.029,p)
        bell(7.78,83,.144);bell(11.91,76,.096)
    if i==6:
        ground([(43,.131,.22),(50,.124,-.25),(59,.061,.4)],d)
        phrase([(.3,55,.42),(1.28,62,.51),(2.84,69,.32),(3.71,71,.28),(4.66,74,.36),(6.09,71,.33),
                (7.51,69,.37),(8.1,64,.39),(9.04,62,.31),(10.56,50,.46)])
        for contact in film["packing"]:
            at=mark("press",contact)
            knock(at,U(.141,.186),.15,238+U(-8,9));knock(at+U(.053,.081),.078,-.19,337)
            wind(at-.45,.46,620,2941,.021,.0)
        reed(4.51,81,1.511,.117,-.27,-2);reed(5.69,78,1.489,.132,-.31)
        reed(7.08,76,1.749,.139,-.32);reed(8.57,74,2.73,.151,-.29)
    if i==7:
        ground([(38,.153,.06),(45,.102,-.35),(62,.066,.37)],d)
        wind(.74,5.05,261,3141,.024,.32)
        phrase([(.134,50,.51),(.459,57,.28),(1.187,62,.42),(2.119,69,.38),(2.389,71,.28),(3.791,66,.35),
               (5.981,62,.26),(7.529,57,.33),(8.051,50,.31),(8.774,62,.37)])
        reed(3.78,78,1.37,.146,-.153)
        reed(4.92,76,1.36,.155,-.18);reed(5.989,74,2.79,.173,-.19)
        bell(8.765,81,.133);bell(9.752,74,.098)
    # Six short variations. Lay the warp with a common drone and change the
    # spacing and instrumentation, so pausing between them still resolves.
    if 9<=shot<=14:
        root_note=[38,38,43,47,43,45][shot-9]
        ground([(root_note,.115,-.12),(57,.084,.32),(62,.061,-.29)],d)
        phrase([
          [(.19,50,.41),(.85,57,.29),(1.58,62,.33),(2.31,66,.32),(3.74,62,.32)],
          [(.24,62,.38),(1.31,59,.29),(1.69,57,.24),(2.73,50,.4),(3.32,54,.23),(3.94,57,.31)],
          [(.16,55,.45),(.63,62,.33),(1.53,67,.24),(2.81,71,.27),(3.21,69,.22),(4.15,62,.33)],
          [(.33,59,.35),(.82,66,.28),(1.38,71,.29),(1.84,74,.22),(2.38,71,.28),(3.67,66,.27)],
          [(.18,55,.39),(1.36,62,.32),(2.21,69,.34),(3.35,71,.27,-2),(4.17,62,.27)],
          [(.24,57,.37),(.81,64,.29),(1.54,69,.29),(2.44,66,.27),(3.10,62,.21),(3.85,57,.28)]
        ][shot-9])
        if shot in [9,12,14]:bell(3.75,81 if shot!=12 else 83,.083)
        if shot in [10,11,13]:
            reed(1.22,74 if shot!=13 else 71,1.65,.097,.19)
            reed(2.61,69 if shot!=11 else 71,1.93,.091,.21)
        wind(.74,3.75,470,3650,.014,-.19)
        if shot==9:
            glint=mark("brass",film["cap"])
            bell(glint,81,.058,1.54,.042)
            a,b=film['coil']
            for j in range(1,5):
                at=mark("wind",a+(b-a)*invert(j/4.4))
                knock(at,.049,-.14,226+j*5)
                wind(at-.31,.42,230,1500,.017,.08)
        if shot==10:
            for j in range(26):
                # Actual distance from resting tips to the knotting bar.
                a,b=film['steps']['thread']
                run=film['stations']['front']-.312-film['stations']['reed']+.19
                t=a+(b-a)*invert(.68*j/25+.011+.291*invert(.19/run))
                at=mark("reed",t)
                wind(at-.08,.174,1282,4200,U(.006,.011),-.41+.82*j/25)
        if shot==11:
            for j in range(7):
                a,b=film['steps']['tie']
                at=mark("knot",a+(b-a)*invert(.54+.449*j/6))
                wind(at-.31,.37,616,2117,.013,-.35+.70*j/6)
                knock(at,.028,-.35+.70*j/6,237+9*j)
        if shot==12:
            for t,p in zip(film['steps']['pick'][1::2],[-.17,.25]):
                at=mark("lease rod",t)
                wind(at-1.34,1.32,521,2419,.016,p)
                knock(at,.092,p,366)
        if shot==13:
            for j,t in enumerate(film['steps']['heddle'][1::2]):
                at=mark("heddle",t)
                wind(at-.58,.56,380,2315,.021,.17)
                knock(at,.117,-.24,221+j%2*69)
                knock(at+.03,.053,.21,247)
        if shot==14:
            for j in range(1,7):
                a,b=film['steps']['loom']
                at=mark("foundation",a+(b-a)*invert(j/6))
                wind(at-.51,.5,580,2171,.016,.23*(-1)**(j-1))
                knock(at,.06,.25*(-1)**(j-1),215+47*(j%2))
    if shot==15:
        ground([(45,.109,-.08),(54,.079,.32),(62,.048,-.29)],d)
        phrase([(.21,57,.41),(.72,62,.25),(1.26,66,.31),(2.18,71,.33),(3.11,74,.23),(3.59,71,.27),(4.64,59,.33)])
        bell(4.55,83,.083)
        state=rng.bit_generator.state
        wind(2.191,1.963,387,2621,.017,.23)
        bell(3.061,88,.076,1.73,-.204)
        rng.bit_generator.state=state
        wind(.83,3.87,420,3110,.025,.22)
        at=mark("bobbin",.913)
        knock(at,.122,.19,272);knock(at+.035,.074,.24,458)
    if shot==16:
        ground([(43,.105,.08),(50,.072,-.27),(62,.062,.19)],d)
        phrase([(.18,55,.36),(.63,62,.27),(1.46,69,.32),(2.17,66,.24),(4.31,62,.29),(5.01,59,.26)])
        bell(4.47,81,.094,2.95)
        at=mark("snip",.514)
        wind(at-.33,.38,1034,5012,.019,.17)
        t=tseries(.19)
        blade=.092*noise(.19,2420,7480)*np.exp(-98*t)+.052*np.sin(math.tau*1554*t)*np.exp(-49*t)
        put(at,blade*gate(t,.001,.051),.58,.15)
        knock(at+.012,.048,.18,523)
    if shot==17:
        ground([(38,.114,.08),(45,.103,-.27),(62,.057,.19)],d)
        phrase([(.16,50,.42),(.52,57,.32),(1.27,62,.31),(2.53,66,.27),(2.83,69,.22),(3.79,62,.26),(4.52,50,.31)])
        reed(1.68,74,1.72,.11,-.13);reed(3.19,69,2.21,.115,-.14)
        at=mark("frame",.834)
        wind(at-1.44,1.47,190,810,.028,-.08)
        knock(at,.137,-.05,158);knock(at+.048,.079,.22,246)
    q=mix(d);suite.append(q)
    slate.append({'from':stops[n],'to':stops[n+1],'shot':shot,'peak':float(np.max(np.abs(q))),'rms':float(np.sqrt(np.mean(q*q)))})
music=np.concatenate(suite)
music=.865*np.tanh(music*1.83)
pcm=(music.clip(-1,1)*32767.).round().astype('<i2')
with wave.open(str(cache/'score.wav'),'wb') as f:
    f.setnchannels(2);f.setframerate(SR);f.setsampwidth(2);f.writeframes(pcm.tobytes())
cmd=[imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-y','-i',str(cache/'score.wav'),'-map_metadata','-1','-c:a','libmp3lame','-b:a','128k','-write_xing','1','-id3v2_version','0',str(root/'assets'/'score.mp3')]
subprocess.run(cmd,check=True)
(cache/'mix.json').write_text(json.dumps(slate,indent=2))
(cache/'sound-events.json').write_text(json.dumps(sync,indent=2))
print(f'{len(suite)} cues, {len(sync)} contacts, {len(pcm)/SR:.2f}s', flush=True)
