#version 300 es
precision highp float; precision highp int;
layout(location=0) out vec4 O0; layout(location=1) out vec4 O1; layout(location=2) out vec4 O2;
uniform vec2 R; uniform int fr; uniform vec3 ro_,fw,rt,up; uniform float tanf,ap,fd,gap,tilt,sigma,rough,glow,couple,oz,flagk,front; uniform bool L;
uint s; float rnd(){s=s*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return float((w>>22u)^w)/4294967296.;}
uint hash(uint x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}
const float PI=3.14159265,XA=-7.4,XB=6.0,RG=.5,RC=.2,FL=-1.012;
// ---- studio: lights and flags are real rectangles at real distances, so reflections taper along the fibre
struct Rect{vec3 c,u,v;float lo,hi,soft;vec3 tint;};
void rect(vec3 o,vec3 d,vec3 c,vec3 u,vec3 v,float e0,float e1,float soft,vec3 tint,inout float bt,inout vec3 col){
  vec3 n=normalize(cross(u,v));float k=dot(d,n);if(abs(k)<1e-5)return;float t=dot(c-o,n)/k;if(t<=0.||t>=bt)return;
  vec3 q=o+d*t-c;float a=dot(q,u)/dot(u,u),b=dot(q,v)/dot(v,v);if(abs(a)>1.||abs(b)>1.)return;
  float m=smoothstep(1.,1.-soft,abs(a))*smoothstep(1.,1.-soft,abs(b));float e=mix(e0,e1,exp(-2.2*(a*a*.6+b*b)));
  if(m<.999){col=mix(col,e*tint,m);if(m>.5)bt=t;}else{col=e*tint;bt=t;}}
const int NL=4;
void light(int i,out vec3 c,out vec3 u,out vec3 v,out float e0,out float e1,out float soft,out vec3 tint){
  if(L){ if(i==0){c=vec3(-4,17,1);u=vec3(19,0,0);v=vec3(0,1.2,5.5);e0=2.4;e1=3.4;soft=.12;tint=vec3(1.,.995,.985);}
    else if(i==1){c=vec3(2,3.2,-20);u=vec3(30,0,0);v=vec3(0,1.5,0);e0=1.5;e1=1.9;soft=.25;tint=vec3(1);}
    else if(i==2){c=vec3(-9,8,16);u=vec3(9,0,3);v=vec3(0,3.2,-1.6);e0=.8;e1=1.5;soft=.3;tint=vec3(1.,.99,.98);}
    else{c=vec3(25,9,-3);u=vec3(0,0,6);v=vec3(-1,3,0);e0=1.2;e1=1.8;soft=.3;tint=vec3(1);} }
  else{ if(i==0){c=vec3(-7,13,-5);u=vec3(17,0,0);v=vec3(0,.9,2.1);e0=5.;e1=8.5;soft=.10;tint=vec3(1.,.975,.985);}
    else if(i==1){c=vec3(6,7,-16);u=vec3(15,0,0);v=vec3(0,.75,0);e0=1.6;e1=3.;soft=.2;tint=vec3(.93,.95,1.);}
    else if(i==2){c=vec3(-6,6.4,15);u=vec3(13,0,2);v=vec3(0,1.5,-.9);e0=.9;e1=1.7;soft=.35;tint=vec3(1.,.96,.97);}
    else{c=vec3(24,4,3);u=vec3(0,0,6);v=vec3(0,3.4,0);e0=.5;e1=.9;soft=.3;tint=vec3(1.,.93,.96);} } }
vec3 env(vec3 o,vec3 d,bool nl){
  float bt=1e9;vec3 c=L?vec3(1.,.992,.996)*mix(.70,.98,smoothstep(-.1,.8,d.y))*mix(1.,front,smoothstep(-.15,.55,d.z)*(1.-.6*smoothstep(.5,1.,d.y))):vec3(1.,.95,.98)*(.012+.022*smoothstep(-.2,1.,d.y));
  if(L){rect(o,d,vec3(2,9.5,-17),vec3(30,0,0),vec3(0,2.6,0),.03,.03,.10,vec3(1),bt,c);rect(o,d,vec3(0,11,19),vec3(26,0,0),vec3(0,1.8,.6),.05,.05,.12,vec3(1),bt,c);}
  if(!nl)for(int i=0;i<NL;i++){vec3 q,u,v,t;float a,b,s_;light(i,q,u,v,a,b,s_,t);rect(o,d,q,u,v,a,b,s_,t,bt,c);}
  return c;}
// ---- coating: an extruded sleeve with a stripped, slightly uneven shoulder
float rag(float a){return 0.*(.022*sin(3.*a+1.)+.016*sin(7.*a+2.4)+.010*sin(17.*a+.3)+.006*sin(41.*a));}
float prof(float u,float r){vec2 q=vec2(-u,r-1.)+.07;return min(max(q.x,q.y),0.)+length(max(q,0.))-.07;}
// p is in the frame of its own fibre; sd picks the left (-1) or right (+1) sleeve
float coatS(vec3 p,float sd){float r=length(p.yz),g=rag(atan(p.z,p.y));return sd<0.?prof(XA-p.x+g,r):prof(p.x-XB+g*.9,r);}
bool inCoat(vec3 p){float g=rag(atan(p.z,p.y));return XA-p.x+g>0.||p.x-XB+g*.9>0.;}
vec3 cnS(vec3 p,float s_){const vec2 e=vec2(1,-1)*.0012;return normalize(e.xyy*coatS(p+e.xyy,s_)+e.yyx*coatS(p+e.yyx,s_)+e.yxy*coatS(p+e.yxy,s_)+e.xxx*coatS(p+e.xxx,s_));}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);float a=fract(sin(i*12.9898)*43758.5),b=fract(sin((i+1.)*12.9898)*43758.5);return mix(a,b,f)*2.-1.;}
bool qcyl(vec3 o,vec3 d,float r,out float t0,out float t1){float A=dot(d.yz,d.yz),B=dot(o.yz,d.yz),C=dot(o.yz,o.yz)-r*r,D=B*B-A*C;if(D<=0.||A<1e-9)return false;D=sqrt(D);t0=(-B-D)/A;t1=(-B+D)/A;return true;}
vec3 offs(float sd){return sd>0.&&gap>0.?vec3(0,0,oz):vec3(0);}
float hitCoat(vec3 o,vec3 d,float tm,out float sd){float best=1e9;sd=-1.;
  for(int k=0;k<2;k++){float s_=k==0?-1.:1.,a,b;vec3 p=o-offs(s_);if(!qcyl(p,d,1.002,a,b)||b<=0.)continue;
    float lim=k==0?XA+.03:XB-.03,q=(lim-p.x)/d.x;float t=max(a,0.),e=min(b,min(tm,best));
    if((p.x-lim)*s_<0.){if(d.x*s_<=0.)continue;t=max(t,q);}else if(d.x*s_<0.)e=min(e,q);
    if(t>e)continue;
    // away from the stripped shoulder the sleeve is a plain cylinder: solve it, do not march it
    {float A=dot(d.yz,d.yz),B=dot(p.yz,d.yz),C=dot(p.yz,p.yz)-1.,D=B*B-A*C;if(D>0.){float h=(-B-sqrt(D))/A;if(h>0.&&(p.x+h*d.x-lim)*s_>.16){if((p.x+t*d.x-lim)*s_>.12||t>=h-.02){if(h<min(tm,best)){best=h;sd=s_;}continue;}}}}
    for(int i=0;i<48;i++){float h=coatS(p+d*t,s_);if(h<.0002){best=t;sd=s_;break;}t+=max(h,.0004);if(t>e)break;}}
  return best;}
float hitGlass(vec3 w,vec3 d,out vec3 n,out float sd){float t=1e9;n=vec3(0);sd=-1.;
  for(int k=0;k<2;k++){float s_=k==0?-1.:1.,a,b;if(k==1&&gap<0.)break;vec3 o=w-offs(s_);
    if(qcyl(o,d,RG,a,b)&&a>1e-4&&a<t){float x=o.x+a*d.x;if(gap<0.||x*s_>gap){t=a;sd=s_;n=vec3(0,(o.yz+a*d.yz)/RG);}}
    if(gap>0.){float q=(s_*gap-o.x)/d.x;if(q>1e-4&&q<t&&d.x*s_>0.){vec2 z=o.yz+q*d.yz;if(dot(z,z)<RG*RG){t=q;sd=s_;n=vec3(-s_,0,0);}}}}
  return t;}
bool open(vec3 p,vec3 d,float m){vec3 n;float s_;if(hitGlass(p,d,n,s_)<m)return false;return hitCoat(p,d,m,s_)>=m;}
float fres(float c,float n1_,float n2_,out float c2){float e=n1_/n2_,k=1.-e*e*(1.-c*c);if(k<=0.){c2=0.;return 1.;}c2=sqrt(k);float rs=(n1_*c-n2_*c2)/(n1_*c+n2_*c2),rp=(n1_*c2-n2_*c)/(n1_*c2+n2_*c);return .5*(rs*rs+rp*rp);}
vec3 sph(){float a=2.*PI*rnd(),z=2.*rnd()-1.,q=sqrt(max(0.,1.-z*z));return vec3(q*cos(a),q*sin(a),z);}
vec3 cosd(vec3 n){return normalize(n*1.0003+sph());}
// OM4 is graded-index: light density falls off as a parabola from the axis
float coreInt(vec3 o,vec3 d,float tm){float A=dot(d.yz,d.yz),B=dot(o.yz,d.yz),C=dot(o.yz,o.yz);if(A<1e-7)return C<RC*RC?(1.-C/(RC*RC))*tm:0.;
  float tc=-B/A,b2=C-B*B/A;if(b2>=RC*RC)return 0.;float h=sqrt((RC*RC-b2)/A),sa=max(-h,-tc),sb=min(h,tm-tc);if(sb<=sa)return 0.;
  return (1.-b2/(RC*RC))*(sb-sa)-A*(sb*sb*sb-sa*sa*sa)/(3.*RC*RC);}
// one light, picked at random, seen from a matt point: E/pi before and after shadowing
void direct(vec3 p,vec3 n,out vec3 free,out vec3 lit){free=lit=vec3(0);float z=rnd();vec4 w=L?vec4(.55,.12,.22,.11):vec4(.62,.13,.20,.05);int i=z<w.x?0:z<w.x+w.y?1:z<w.x+w.y+w.z?2:3;vec3 c,u,v,t;float e0,e1,sf;light(i,c,u,v,e0,e1,sf,t);
  float a=2.*rnd()-1.,b=2.*rnd()-1.;vec3 q=c+a*u+b*v-p;float r2=dot(q,q),r=sqrt(r2);vec3 d=q/r,ln=normalize(cross(u,v));float cs=dot(d,n);if(cs<=0.)return;
  float m=smoothstep(1.,1.-sf,abs(a))*smoothstep(1.,1.-sf,abs(b)),e=mix(e0,e1,exp(-2.2*(a*a*.6+b*b)));vec3 bg=env(p,d,true);
  free=max(e*t-bg,vec3(0))*m*cs*abs(dot(d,ln))*4.*length(u)*length(v)/(r2*PI)/w[i];lit=open(p,d,r)?free:vec3(0);}
vec3 path(vec3 o,vec3 d,bool nl){
  int med=0;bool cg=false;float sd=-1.;vec3 T=vec3(1),A=vec3(0);const vec3 alb=vec3(.888,.600,.762);
  for(int b=0;b<40;b++){
    if(med==2){
      bool out_=false;
      for(int j=0;j<64;j++){
        float l=-log(max(rnd(),1e-7))/sigma,a_,b_,tg=1e9;if(dot(o.yz,o.yz)>RG*RG&&qcyl(o,d,RG,a_,b_)&&a_>1e-5)tg=a_;
        float m=min(l,tg);
        if(coatS(o+d*m,sd)>=0.){out_=true;break;}
        o+=d*m;if(tg<l){med=1;o+=d*2e-4;break;}
        T*=alb;d=sph();float q=max(T.x,max(T.y,T.z));if(j>3){if(rnd()>q)return A;T/=q;}}
      if(med==1)continue;if(!out_)return A;
      float t=0.;for(int i=0;i<10;i++){float h=-coatS(o+d*t,sd);if(h<.0002)break;t+=h;}
      vec3 p=o+d*t,n=cnS(p,sd);float c2,c=max(dot(d,n),.02),f=fres(c,1.5,1.,c2);
      if(rnd()<f){d=reflect(d,n);o=p-n*8e-4;}else{o=p+n*1e-3+offs(sd);vec3 u_,l_;direct(o,n,u_,l_);A+=T*l_;d=cosd(n);nl=true;med=0;}continue;}
    if(med==1){
      float a_,b_;float t=qcyl(o,d,RG,a_,b_)?max(b_,1e-4):1e4;vec3 n=vec3(0,(o.yz+t*d.yz)/RG);bool cap=false;
      if(gap>0.){float X=sd*gap,k=(X-o.x)/d.x;if(k>1e-5&&k<t){t=k;n=vec3(-sd,0,0);cap=true;}}
      t=min(t,80.);float ci=coreInt(o,d,t)*((sd>0.&&gap>0.)?couple:1.);
      if(L){T*=exp(-ci*vec3(.62,1.45,.95)*2.);A+=T*ci*vec3(.72,.27,.47)*glow;}else A+=T*ci*vec3(1.,.40,.66)*glow;
      vec3 p=o+d*t;if(!cap&&inCoat(p)){sd=p.x<0.?-1.:1.;med=2;o=p+d*2e-4;continue;}
      float c2,c=dot(d,n),f=fres(abs(c),1.46,1.,c2);if(c<0.)n=-n,c=-c;
      if(rnd()<f){d=reflect(d,n);o=p-n*3e-4;}else{d=normalize(1.46*d+(c2-1.46*c)*n);o=p+n*3e-4+offs(sd);med=0;nl=false;cg=true;}
      if(b>8){float q=min(1.,max(T.x,max(T.y,T.z))+.05);if(rnd()>q)return A;T/=q;}continue;}
    vec3 ng;float sg,sc,tg=hitGlass(o,d,ng,sg),tc=hitCoat(o,d,tg,sc);float tf=d.y<0.?(FL-o.y)/d.y:1e9;if(tf<1e-4)tf=1e9;
    float t=min(tg,min(tc,tf));if(t>400.)return A+T*env(o,d,nl);
    vec3 p=o+d*t;
    if(t==tf&&L&&cg){float k=flagk*smoothstep(.4,-2.8,p.z)*smoothstep(-14.,-8.,p.z);T*=1.-k;}
    if(t==tf){T*=L?vec3(.90,.89,.895):vec3(.075,.068,.072);o=p+vec3(0,4e-4,0);vec3 u_,l_;direct(o,vec3(0,1,0),u_,l_);A+=T*l_;d=cosd(vec3(0,1,0));nl=true;float q=max(T.x,max(T.y,T.z));if(b>3){if(rnd()>q)return A;T/=q;}continue;}
    if(t==tc){sd=sc;p-=offs(sd);vec3 g=cnS(p,sd),n=g;
      n=normalize(n+vec3(.006*n1(p.x*1.7)+.003*n1(p.x*7.1+3.),0,0)+.003*vec3(0,n1(atan(p.z,p.y)*9.+p.x*.35),n1(atan(p.z,p.y)*7.-p.x*.3+9.))+rough*sph()*sqrt(rnd()));
      if(dot(n,d)>=-.001)n=g;float c2,c=-dot(d,n),f=fres(max(c,.001),1.,1.5,c2);
      if(rnd()<f){if(nl&&b>2)return A;d=reflect(d,n);if(dot(d,g)<0.)d=reflect(d,g);o=p+g*8e-4+offs(sd);nl=false;}else{d=normalize(d/1.5+(c/1.5-c2)*n);o=p-g*1.2e-3;med=2;}continue;}
    sd=sg;p-=offs(sd);float c2,c=-dot(d,ng),f=fres(c,1.,1.46,c2);
    if(abs(ng.x)>.5&&ng.x>0.){float r2=dot(p.yz,p.yz)/(RC*RC);A+=T*vec3(1.,.50,.76)*glow*(L?.35:1.4)*exp(-1.6*r2)*(1.-smoothstep(.9,1.1,r2));}
    if(rnd()<f){d=reflect(d,ng);o=p+ng*3e-4+offs(sd);nl=false;}else{d=normalize(d/1.46+(c/1.46-c2)*ng);o=p-ng*3e-4;med=1;}
  }return A;}
void main(){uvec2 q=uvec2(gl_FragCoord.xy);s=hash(q.x+hash(q.y+hash(uint(fr)+77u)));
  // tent filter, two pixels wide: clean edges without ringing
  float r1=2.*rnd(),r2=2.*rnd();vec2 j=vec2(r1<1.?sqrt(r1)-1.:1.-sqrt(2.-r1),r2<1.?sqrt(r2)-1.:1.-sqrt(2.-r2))*.72;
  vec2 uv=(gl_FragCoord.xy+j-.5*R)/R.x*2.*tanf;vec3 d=normalize(fw+uv.x*rt+uv.y*up);
  // focus plane swung towards the fibre's axis, as a view camera would
  vec3 F=ro_+fw*fd,pn=normalize(mix(fw,normalize(fw-vec3(fw.x,0,0)),tilt));vec3 f=ro_+d*(dot(F-ro_,pn)/dot(d,pn));
  float a=2.*PI*rnd(),r=ap*sqrt(rnd());vec3 o=ro_+r*(cos(a)*rt+sin(a)*up);d=normalize(f-o);
  O0=vec4(0);O1=vec4(0);O2=vec4(0);
  vec3 ng;float s_,tg=hitGlass(o,d,ng,s_),tc=hitCoat(o,d,tg,s_);
  if(min(tg,tc)<1e8){vec3 c=min(path(o,d,false),vec3(L?3.:5.));O0=vec4(c,1);}
  else{float t=(FL-o.y)/d.y;if(d.y<0.&&t<220.){vec3 p=o+d*t+vec3(0,4e-4,0),u_,l_,w=cosd(vec3(0,1,0));direct(p,vec3(0,1,0),u_,l_);vec3 e=env(p,w,true),l=min(path(p,w,true),vec3(4.));O1=vec4(l+l_-e-u_,1);O2=vec4(e+u_,1);}else{O1=vec4(0,0,0,1);O2=vec4(1,1,1,1);}}
}
