// The pinked-in lower eave and the vermilion feed share one thread model.
// The cubic is the one used by art/pattern.py, expressed in the drawing plane.
const carryVS=`
uniform vec3 start,end;
uniform float lift,ink,rad,split,sag;
out vec3 P,N,T;
out vec2 twine;
vec3 cord(float u){
 vec3 p=mix(start,end,u);
 if(ink>.5){
   float t=abs(u*2.-1.);
   float v=1.-t;
   float x=1.1*sign(u-.5)*t*(.63*v*v+2.13*t*v+t*t);
   float y=.47*(v*v*v+1.62*t*v*v+.09*t*t*v+.515*t*t*t)-.16;
   y-=.087*pow(max(0.,1.-abs(x)/.379),2.);
   float h=sm(.0,1.,lift);
   p=mix(vec3(x,y,.006),p,h);
   p.z-=.205*pow(abs(2.*u-1.),2.)*(1.-sm(.58,.921,lift))*h;
 }else{
   // As the loose silk comes into the bore, turn tangentially off the
   // last wrap, retaining its thickness along the whole bend.
   float r=sm(.0,.15,sag);
   float draw=.069+.201*r;
   vec3 shoulder=start-draw*vec3(.114,1.,0.);
   vec3 guide=end+vec3(.126+.082*r,0.,0.);
   float v=1.-u;
   p=start*v*v*v+3.*u*v*(v*shoulder+u*guide)+end*u*u*u;
   p+=sin(PI*u)*sin(PI*u)*vec3(.016*sin(7.*u+motion*12.+wall*.66),-.18*sag+.002*sin(wall*.87),-.21*sag)*sm(.0,.045,sag);
   p+=sin(PI*u)*sin(PI*u)*sm(.847,.998,motion)*vec3(.0016*sin(.87*wall),.0048*sin(.95*wall),.0026*cos(.61*wall));
 }
 return p;
}
void main(){
 float u=st.x;
 vec3 p=cord(u);
 T=normalize(cord(u+.00023)-cord(u-.00023));
 vec3 U=normalize(cross(vec3(0,0,1),T)),V=normalize(cross(T,U));
 N=V*cos(TAU*(st.y-.5))+U*sin(TAU*(st.y-.5));
 float r=rad*mix(1.,sm(.0,.174,lift),ink);
 float safe=mix(.0,.62,1.-ink)*dot(p-eye,dir)/(lens*res.y);
 P=p+N*max(r,safe);
 twine=vec2((u-split)*length(end-start)/rad,st.y);
 gl_Position=project(P);
}`;
const strandColour=`
vec3 dyedCord(vec3 n,vec3 t,vec3 v,vec2 twine,float lift){
 vec3 Y=normalize(cross(vec3(0,0,1),t)),Z=cross(t,Y);
 vec3 L=normalize(Y*.76+Z*.83-t*.21);
 float u=twine.x,turn=twine.y-.023*u;
 float cord=sin(TAU*(turn*5.+.07*sin(u*1.92)));
 float fibre=sin(TAU*(turn*99.+.094*sin(TAU*turn*13.+u*.73)));
 float twist=sin(TAU*(turn*8.+.36*sin(.635*u+turn*9.)));
 float coarseness=sm(.061,.008,fwidth(u));
 float shine=pow(sat(dot(n,normalize(L+v))),19.);
 float nap=noise(vec2(u*.68,turn*161.));
 vec3 dye=vec3(.774,.057,.019)*(.38+.55*sat(dot(n,L))+.16*sat(dot(n,v)));
 dye+=vec3(.073,.024,.008)*sm(.9,.1,abs(dot(n,v)));
 dye+=vec3(.332,.152,.074)*shine;
 dye*=1.+.057*cord*sm(.64,.12,fwidth(u))+(.124*fibre+.431*(nap-.5)+.049*twist)*coarseness;
 vec3 black=vec3(.089,.071,.056)+vec3(.049,.042,.036)*shine;
 float color=sm(.217,.658,lift-.212*tanh(.077*u));
 vec3 c=mix(black,dye,color);
 c+=.018*(hash(gl_FragCoord.xy)-.5);
 return c;
}`;
const carryFS=strandColour+`
in vec3 P,N,T;
in vec2 twine;
uniform float lift,ink,rad;
void main(){
 vec3 n=normalize(N),v=normalize(eye-P),t=normalize(T);
 vec3 c=dyedCord(n,t,v,twine,lift);
 C=vec4(c,focus(P));
}`;
function pickUp(r,cam,start,end,rad,split,lift,ink,sag){
 r.grid('eave-feed',carryVS,carryFS,{...cam,start,end,rad,split,lift,ink,sag},ink?152:104,ink||r.yarnLens?36:16,1)
}
