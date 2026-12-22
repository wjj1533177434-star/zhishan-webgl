// A silk landscape becomes a single serrated mulberry leaf, seen first
// by reflected light and then through its curled, translucent reverse.
const leafSpace=`
uniform float flight,scaleLeaf,azimuth,tilt,roll,fold,air,nearScale,firstAngle;
uniform vec2 centre;
vec3 world(vec3 p){
 p.yz=turn(roll)*p.yz;
 p.xz=turn(tilt)*p.xz;
 p.xy=turn(azimuth)*p.xy;
 return p*scaleLeaf+vec3(centre,0.);
}
float widthAt(float x,float y){
 float side=sign(y);
 float q=pow(sat(x),.731);
 float w=pow(abs(sin(PI*q)),.662)*(.399-.065*x);
 float cut=x*32.+.107*side+.228*sin(29.*x+side)+.123*cos(67.*x+.77*side);
 float d=fract(cut), tooth=d<.244?1.-sqrt(d/.244):pow((d-.244)/.756,1.42);
 tooth*=sm(.78,.989,abs(y))*(.821+.34*sin(39.*x+side));
 w*=.969+.028*sin(17.*x-.2)+.029*side*cos(9.*x+1.)+.026*tooth;
 return w;
}
vec3 lamina(float x,float y){
 float side=sign(y),b=abs(y),r=widthAt(x,y);
 float sideBend=sin(PI*x);
 float l=cos(13.*x-6.*flight+.6*y);
 float s=x-.5-.113*sm(.202,.0,x)*b+.048*x*x*b;
 float w=r*y;
 float flex=fold*(.065*sideBend+.026*sin(5.8*x+6.*flight))+air*.121*sin(6.3*x-4.*flight);
 float z=flex+fold*(.127*b*b-.051*b+.014*b*b*l)*r/.34;
 z+=fold*(.008*sin(38.2*x+y+6.*flight)+.006*cos(31.*x-8.*y))*pow(b,3.);
 z+=fold*(.010*sin(26.*x-3.*flight)+.0045)*sideBend*y;
 z+=fold*.0046*exp(-64.*abs(w));
 float curve=fold*.274*sin(5.6*x-3.8*flight)+air*1.1*(x-.43);
 vec2 twist=turn(curve)*vec2(w,z);
 return vec3(s,twist.x+.049*fold*sideBend,twist.y);
}
vec4 leafProject(vec3 p){
 float d=2.16-p.z;
 return vec4(p.xy*vec2(4.32/ar,-4.32),d-.261,d);
}
`;
const leavesVS=leafSpace+`
out vec3 pos,normal;
out vec2 leafPt,artPt;
void main(){
 float x=st.x,y=st.y*2.-1.;
 vec3 p=lamina(x,y);
 pos=world(p);
 vec3 a=world(lamina(x+.0014,y))-world(lamina(x-.0014,y));
 vec3 b=world(lamina(x,y+.004))-world(lamina(x,y-.004));
 normal=normalize(cross(a,b)+vec3(.0,.0,1.e-16));
 leafPt=vec2(x,y);
 vec2 paper=vec2(p.x,y*widthAt(x,y)+.089);
 artPt=turn(firstAngle)*paper*nearScale/vec2(ar,1.);
 gl_Position=leafProject(pos);
}`;
const leavesFS=shots[0].surface+`
uniform float flight,air,fold;
in vec3 pos,normal;
in vec2 leafPt,artPt;
float cord(float v,float radius,float px){
 return sm(radius+px*.61,radius-px*.61,abs(v));
}
float web(vec2 p){
 vec2 k=floor(p),f=fract(p);
 float a=16.,b=16.;
 for(int i=-1;i<=1;++i)for(int j=-1;j<=1;++j){
    vec2 h=vec2(i,j),u=k+h;
    vec2 q=h-f+vec2(hash(u),hash(u+17.76))*.76;
    float r=dot(q,q);
    b=min(max(a,r),b);a=min(a,r);
 }
 return sqrt(b)-sqrt(a);
}
void main(){
 float x=leafPt.x,y=leafPt.y,v=abs(y);
 float w=pow(abs(sin(PI*pow(sat(x),.731))),.662)*(.399-.065*x);
 float t=flight,open=sm(.102,.541,t),curl=sm(.468,.792,t);
 vec3 n=normalize(normal);
 vec3 eye=normalize(vec3(-pos.xy,2.16-pos.z));
 float face=dot(eye,n);
 vec3 L=normalize(vec3(-.39,-.522,.869));
 float light=dot(n,L);
 float filmLight=pow(sat(dot(n,normalize(eye+L))),9.);
 float rim=1.-sat(abs(face));
 vec2 panel=.5+artPt*(1.-.454*open);
 vec2 p=vec2(x,w*y);
 vec2 grain=vec2(21.,56.)*p;
 float silk=fbm(grain+7.)-.5, fibre=fbm(grain*vec2(1.67,4.2))-.5;
 float key=dot(p,vec2(62.,316.)), hz=fwidth(key);
 float weft=(.49+.45*sin(TAU*(key+.083*sin(51.*p.x))))*sm(.54,.12,hz);
 float px=max(.0002,fwidth(y*w));
 // Unequal oblique veins split from a gently tapered midrib.
 float middle=p.y+.0015*sin(7.8*x);
 float mid=cord(middle,.0021*(1.-.741*x),px);
 float trunk=exp(-abs(middle)*38.);
 float fan=x-.213*v*(.845+.39*x)-.105*v*v+.03*sign(y)-.0042*sin(21.*x+v*17.);
 float branch=fan*7.2+.21*sin(PI*2.6*fan)+.251;
 float edge=fract(branch+.5)-.5;
 float vein=abs(edge)*.065;
 float local=fwidth(branch)*.058;
 float blade=sm(-.041,.052,fan)*sm(.97,.86,x);
 float rib=cord(vein,.00094*(1.-.76*v),local)*blade;
 float third=fract(34.*(w*v+.115*x)+.91*abs(edge))-.5;
 float hair=cord(third,.027,fwidth(w*v+.115*x)*32.)*sm(.015,.245,v)*.148;
 hair*=sm(.171,.023,abs(edge)*.37)*blade;
 float cap=web(p*vec2(88.,99.)+.198*abs(edge));
 float pattern=1.-sm(.007,.057+px*4.,cap);
 float paint=sm(.12,.62,t);
 float arriving=.157+abs(x-.622)*.49+.25*v;
 float veins=sm(arriving-.073,arriving+.038,t);
 float gild=max(max(mid,rib*.84),cord(1.-v,.006,fwidth(v)));
 gild=max(gild,.65*cord(1.-v-.024,.0024,fwidth(v)));
 vec3 c=view(panel);
 // Keep the painted focus clear of gilt branches in both framings.
 float clearance=length((panel-vec2(mix(.583,.517,port),mix(.509,.545,port)))*vec2(ar*.94,1.16));
 gild*=mix(.044,1.,sm(.074,.215,clearance));
 vec3 green=mix(vec3(.011,.141,.117),vec3(.205,.364,.202),.412+.28*y+.39*silk);
 green+=vec3(.157,.161,.071)*sat(.52+silk+fibre);
 float amt=sm(.246,.8,abs(panel.y-.5))*.41;
 float selvedge=max(abs(panel.y-.5)*1.871,abs(panel.x-.5)*1.61*mix(1.,.594,port))+silk*.13;
 float margin=sm(.726,1.021,selvedge)*.916+sm(.72,.986,v)*.497;
 float leaf=mix(paint*sat(margin+.139+amt),.973,sat(sm(.57,.806,t)+sm(.29,-.38,face)));
 float warp=sm(.292,.501,beyond+.045*silk+.062*cos(13.*x+5.*p.y));
 float selvage=max(sm(.414,.51,beyond),.79*warp);
 c=mix(c,green,sat(max(leaf,selvage*sm(.079,.29,t))));

 float shimmer=sm(.109,.376,t);
 c*=1.+shimmer*(.132*silk+.129*fibre+.084*(weft-.48)+.055*cos(7.*v-17.*x-6.*flight));
 c+=vec3(.043,.068,.042)*pattern*paint*sm(.64,.27,hz*.42);
 c*=1.-shimmer*.28*(.4*trunk+.358*exp(-132.*vein)*blade+.36*sm(.83,1.,v));
 vec3 amber=mix(vec3(.526,.258,.067),vec3(1.,.852,.479),sat(.55+.363*light+fibre+.069*sin(key)));
 c=mix(c,amber,sat(gild*veins*(.81+.177*face)+hair*paint));
 float bright=sm(.0,.55,t);
 float gl=exp(-382.*pow(abs(t-arriving),2.));
 float flash=exp(-33.*pow(abs(x+.27*y+t*3.31-2.31),2.))*sm(.273,.555,t);
 float pleat=sin(9.*x+1.8*y-2.7*t);
 c*=1.+open*(.084*pleat-.175*sat(-light));
 c+=vec3(.884,.693,.408)*flash*(gild*.556+pattern*.076+.109);
 c*=mix(1.,.665+.421*abs(light),bright);
 c+=vec3(1.,.844,.578)*bright*(.09*filmLight+.354*gl*gild+.064*rim);
 c+=vec3(.47,.325,.091)*sm(.012,-.56,face)*(.588+.36*light)*(.69+.203*pattern+.27*mid);
 // A few wetted points share this leaf's material coordinates. The sky
 // reflected by their curved meniscus moves with the true surface normal.
 if(t>.216&&t<.892&&eco<.5){
   float wet=sm(.216,.434,t)*sm(.892,.689,t)*sm(-.211,.117,face);
   vec3 tangent=normalize(cross(n,vec3(.0,1.,.0)));
   vec3 bitangent=normalize(cross(tangent,n));
   for(int i=0;i<6;i++){
     vec3 drop=i==0?vec3(.288,.094,.0187):i==1?vec3(.249,.078,.0064):
       i==2?vec3(.752,-.106,.0106):i==3?vec3(.391,-.228,.0079):
       i==4?vec3(.334,.103,.0049):vec3(.615,.134,.0045);
     float travel=sm(.447,.844,t);
     drop.x-=travel*travel*(i==0?.129:.039);
     drop.y+=.009*travel*sin(float(i)+2.8);
     vec2 q=(p-drop.xy)*vec2(1.,1.06)/drop.z;
     float r=length(q);
     if(r<2.24){
       float halo=length(q-vec2(.375,.419));
       c*=1.-.338*sm(1.52,.67,halo)*wet;
       vec3 b=normalize(tangent*q.x+bitangent*q.y+n*sqrt(max(.0,1.-dot(q,q))));
       float caustic=exp(-6.8*length(q-vec2(.363,.429)));
       float f=pow(1.-sat(dot(b,eye)),3.);
       vec3 sky=reflect(-eye,b);
       float sun=pow(sat(dot(sky,L)),21.);
       float splinter=pow(sat(dot(sky,normalize(vec3(.49,-.61,.582)))),39.);
       vec3 inside=c*(.792+.211*q.y)+vec3(.073,.119,.086)+vec3(1.,.921,.724)*caustic*1.32;
       vec3 water=mix(inside,vec3(.04,.11,.074)+.39*sat(-sky.y),f);
       water+=vec3(1.,.932,.767)*(sun*1.52+splinter+.231*f);
       c=mix(c,water,wet*sm(1.05,.939,r));
     }
   }
 }
 float coc=sm(.712,.923,t)*.455+open*sm(.119,.351,abs(pos.z))*.169;
 C=vec4(c,.5+sat(coc)*sm(.0,.064,t));
}`;


const underLeaf=`
uniform sampler2D room;
uniform float flight;
void main(){
 vec2 q=vec2(uv.x,1.-uv.y);
 vec4 a=texture(room,q);
 float reveal=sm(.656,.892,flight);
 float far=1.-sm(.634,.977,flight);
 float opening=sm(.605,.834,flight);
 float shade=sm(.243,.676,uv.x*.78-.364*uv.y+opening*1.69-.691);
 vec3 c=a.rgb*(1.-vec3(.597,.532,.57)*far)*(1.-.307*(1.-shade));
 c+=vec3(.19,.127,.041)*shade*(1.-shade)*2.;
 c+=vec3(.042,.083,.068)*far;
 float shine=exp(-4.1*length(uv-vec2(.15+flight*.25,.08)));
 c+=vec3(.184,.158,.079)*shine*far;
 C=vec4(c,mix(.953,a.a,reveal));
}`;
function leafVoyage(r,q){
 const g=r.g,{ar,port,eco}=r.s,u=legTime(q.x);
 const cocoon=r.targetAt(1);
 r.s.motion=q.next;r.s.behindLeaf=1.-phase(.529,.968,u);shots[1].paint(r,q.next);delete r.s.behindLeaf;
 const tex=r.targetAt(0);
 r.flat('under-leaf',underLeaf,{room:cocoon,flight:u});
 const p=phase(1.12,.558,ar),firstAngle=.153+1.07*p;
 const nearScale=max(ar*2.524,3.75),width=mix(min(1.159,.886*ar),min(.691,1.093*ar),p);
 const size=shots[4].travel([[0,nearScale],[.117,nearScale*.936],[.406,1.298*width],[.531,width*.962],[.628,width*.951],[.827,width*1.59],[1,width*1.93]],u)[0];
 const [x,y,tilt,azimuth,roll]=shots[4].travel([
    [0,0,0,0,firstAngle,0],
    [.159,.035,.014,-.056,firstAngle+.087,-.091],
    [.411,.002,-.072,-.227,firstAngle+.032,.247],
    [.572,.025,-.039,.08,firstAngle+.147,-.082],
    [.719,-.035,-.067,.411,firstAngle+.401,-1.063],
    [.852,-.577+.253*p,-.447,.534,firstAngle+.266-.116*p,-2.389],
    [1,-1.54*ar-.49*p,-1.57,.43,firstAngle+.359-.273*p,-2.958]],u);
 const air=phase(.513,.905,u);
 const lean=.089*size*(1.-phase(.124,.482,u));
 const o={sky:'sky',jade:'jade',terrace:'terrace',pine:'pine',flight:u,motion:q.old,air,azimuth,firstAngle,nearScale,scaleLeaf:size,centre:[x+sin(firstAngle)*lean,y+cos(firstAngle)*lean],fold:phase(.003,.357,u),tilt,roll};
 r.grid('turned-leaf',leavesVS,leavesFS,o,eco?188:408,eco?42:88);
 const h=port?mix(.975,1.085,phase(.66,.36,ar)):min(.82,1.773/ar*.986);
 const fw=h*ar*.5625;
 const anchor=port?.532:(.6266667-clamp(.6266667-fw*mix(.70,.648,phase(1.26,2.01,ar)),0,max(0,1-fw)))/fw;
 const clos=max(phase(1,2,q.old)*.8,r.s.detail),factor=1.-clos*.59;
 const eave=[mix(anchor,.5,.86*clos)+(.0415-r.s.offset[0]*.034)/(fw*factor),
             mix(port?.629:.49,.51,.86*clos)-(.0003+r.s.offset[1]*.028)/(h*factor)];
 r.grid('leaf-trace',stemVS,stemFS,{...o,eave},eco?64:128,eco?7:13,6);
 g.bindFramebuffer(g.FRAMEBUFFER,null);
 const blur=11+20*phase(.095,.467,u)*phase(.989,.621,u);
 r.flat('finish',finishGL,{fromScene:tex,toScene:tex,kind:0,b0:blur,b1:0,blend:0})
}


// The maroon silk at the right corner of the lower eave is lifted by
// its actual projected point, unwinds, and settles in the gilt midrib.
const stemVS=leafSpace+`
uniform vec2 eave;
out vec3 normal,where,params;
vec3 rootPoint(){
 vec2 r=turn(-firstAngle)*((eave-.5)*vec2(ar,1.))/(nearScale*(1.-.454*sm(.102,.541,flight)));
 float x=r.x+.5;
 float y=r.y-.089;
 return vec3(x,clamp(y/max(.031,widthAt(x,y)),-.872,.872),.0);
}
vec3 stem(float t){
 vec3 start=lamina(.0,.0);
 return start+vec3(-1.45*t,.124*sin(PI*t)-.05*t,.35*sin(t*4.+.85*flight)-.35*sin(.85*flight)-.69*t);
}
vec3 run(float x,float id){
 if(id==.0)return world(stem(x));
 vec3 r=rootPoint();
 float grip=sm(.002,.36,flight);
 float tuck=sm(.211,.533,flight);
 float lift=sin(PI*grip);
 float lineX=mix(r.x,.049,x*grip);
 float lineY=mix(r.y,.0,sm(.0,.476,x*grip+tuck*.501));
 float z=sin(x*PI);
 float twist=x*TAU*4.+1.571*id-16.*flight;
 float radius=.00187*z*(1.-tuck);
 if(id==1.)radius=0.;
 vec3 p=lamina(lineX,lineY)+vec3(.0,.0,.0019);
 p.xyz+=vec3(.011*sin(TAU*x),(-.073-.058*sin(TAU*x+.194))*z*(1.-.72*grip),.094*z)*lift;
 p.y+=radius*cos(twist);
 p.z+=radius*sin(twist)+.0065*sin(8.*x)*z*lift;
 return world(p);
}
void main(){
 float id=float(gl_InstanceID),x=st.x;
 float bloom=sm(.004,.096,flight)*sm(.592,.409,flight);
 vec3 p=run(x,id);
 vec3 t=normalize(run(x+.00056,id)-run(x-.00056,id)+vec3(1.e-8));
 vec3 side=normalize(cross(t,vec3(.0,.0,1.)));
 normal=side*cos(TAU*st.y)+cross(t,side)*sin(TAU*st.y);
 float r=(.0075+.002*sin(9.*x)-.002*x)*(.91-.73*exp(-41.*x));
 float delta=.61/res.y*(2.16-p.z)/2.16;
 if(id>.0)r=max(delta,(id==1.?.00109:.00042)*scaleLeaf)*bloom*sm(1.,.939,x)*sm(.0,.017,x)/scaleLeaf;
 where=p+normal*scaleLeaf*r;
 params=vec3(id,x,st.y);
 gl_Position=leafProject(where);
}`;
const stemFS=`
uniform float flight;
in vec3 normal,where,params;
void main(){
 vec3 n=normalize(normal);
 vec3 l=normalize(vec3(-.341,-.619,.809));
 float sun=.511+.467*dot(l,n);
 float rim=1.-abs(dot(n,normalize(vec3(-where.xy,2.16-where.z))));
 float glint=pow(sat(dot(n,normalize(vec3(-.23,-.461,.911)))),13.);
 float hair=sin(TAU*(params.z*7.+params.y*4.));
 vec3 c;
 if(params.x<.5){
   c=mix(vec3(.091,.119,.021),vec3(.446,.504,.183),sun*.81+hair*.038);
   c+=vec3(.61,.549,.31)*(.38*glint+.12*rim);
 }else{
   float gold=sm(.077,.242,flight+.144*params.y-.043);
   vec3 a=mix(vec3(.816,.072,.032),vec3(.975,.781,.406),gold);
   c=a*(.543+.41*sun+.068*hair);
   c+=vec3(1.,.814,.519)*(.418*glint+.136*rim+.06*sun);
 }
 C=vec4(c,.5+.43*sm(.679,.958,flight));
}`;

