// A card to keep: what somebody gets when a piece is given to them. It is a slice of the tree the piece came from, cut along the trunk, so the rings run as grain,
// flow round the piece as water does round a stone, and close behind it. Light runs along the grain when the card is tilted, as it does in real figured wood:
// the fibres rise and fall a little, and only those that lie square to the light shine. The date is not printed: in its figures the fibres lie crosswise, so it
// shines when the ground rests and rests when the ground shines. No two cards have the same grain (it grows from the names and the day).
import { SLIP } from './draw.js'; import { lines } from './letter.js'; import { POSE, turn } from './shard.js';
export const KW = 1080, KH = 1512, AT = [0.5, 0.445], AT2 = [0.5, 0.345];      // the face of the card in its own units, and where the piece is set (parts of the width and the height)
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), lin = (c) => hex(c).map((v) => v ** 2.2);
export const seedOf = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 9973) / 9973; };
const VERT = 'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}';
const FRAG = `precision highp float;varying vec2 v;
uniform vec2 R,A,S;uniform vec3 C0,C1,C2,C3,C4,INK,G0,G1,G2,G3;uniform sampler2D WX;uniform float BAKE;uniform vec2 O,GP;uniform float GS,GK;uniform float FULL,Z,N,SEED,GROW,PALE,T,GEM,SAY;uniform sampler2D TX,GX;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.55+ns(p*2.03+7.1)*.28+ns(p*4.1+3.7)*.17;}
vec3 pal(float t){t=fract(t)*4.;vec3 c=mix(G0,G1,smoothstep(0.,1.,t));c=mix(c,G2,smoothstep(1.,2.,t));c=mix(c,G3,smoothstep(2.,3.,t));return mix(c,G0,smoothstep(3.,4.,t));}
const float H=1.4;
// across the grain (x) and along it (y), for a place on the card: the lines of a stream that parts round the piece
vec2 grain(vec2 p){vec2 q=p-S;q.x+=(fb(vec2(p.y*.9+SEED*31.,SEED*17.))-.5)*.34+(fb(vec2(p.x*2.+SEED*9.,p.y*1.7+SEED*5.))-.5)*.05;
  float r2=max(dot(q,q),1e-4),k=.045*GK*GK;return vec2(q.x*(1.-k/r2),q.y*(1.+k/r2));}
float ring(vec2 g){float y=g.y*.16+(SEED-.5)*.25;return sqrt(g.x*g.x+y*y+.0016);}
vec3 wood(vec2 p,out float fig,out float r){
  r=length(p-S);vec2 g=grain(p);float d=ring(g),n=d*N*1.42+(ns(vec2(g.x*7.,g.y*1.1)+SEED*40.)-.5)*.5,i=floor(n),f=fract(n),e=fwidth_(p,N);
  float late=smoothstep(.35,.93,f)*(1.-smoothstep(1.-max(.05,e),1.,f)),w=h1(vec2(i,SEED*91.));
  vec3 c=mix(C2,mix(C1,C3,w),.75);c=mix(c,C0,late*(.62+.3*w));
  float fib=ns(vec2(g.x*260.,g.y*7.))*.6+ns(vec2(g.x*520.+9.,g.y*15.))*.4;c*=1.+(fib-.5)*(PALE>.5?.07:.16);
  float cr=fb(vec2(g.x*4.2+SEED*13.,g.y*1.5+SEED*71.)),wv=sin(g.y*(15.+5.*SEED)+cr*9.+g.x*3.5+SEED*6.);fig=(cr-.5)*.9+wv*.34*(.55+.9*ns(vec2(g.x*3.,g.y*1.3+9.)))+(fib-.5)*.34+(w-.5)*.10;
  return c;}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
// what stands on the card at p, seen from the front; e: how far the eye has moved for things that lie above it
vec3 face(vec2 p,vec2 e,out float cover){
  vec2 uv=vec2(p.x+.5,.5-p.y/H);vec4 wd=texture2D(WX,vec2(uv.x,1.-uv.y));float fig=(wd.a-.5)*2.6,r=length(p-S);vec3 c=pow(wd.rgb,vec3(2.2));vec4 tx=texture2D(TX,uv);float din=smoothstep(.16,.46,SAY),num=tx.g*din;
  vec2 g=vec2(0.,1.);vec2 q=p-S;float a=atan(fig*.55),b=num>.01?1.:0.;
  vec3 hh=normalize(vec3(A.x*1.5+q.x*.25,A.y*1.5+.16+q.y*.22,1.));
  float al=abs(hh.y*cos(a)+hh.z*sin(a)),ac=abs(hh.x*cos(a*1.15+.16)+hh.z*sin(a*1.15+.16));
  float sg=pow(max(0.,1.-al*al),72.)+.28*pow(max(0.,1.-al*al),14.),sn=pow(max(0.,1.-ac*ac),40.),s=mix(sg,sn,num);
  vec3 hue=pal(p.y*.42+p.x*.25+A.x*.7+A.y*.5+SEED+T*.012+num*.35),li=mix(hue,C4*1.5,PALE>.5?.25:.30);
  float k=PALE>.5?.52:.56;c*=PALE>.5?.95:.80;c=mix(c,c*(PALE>.5?.60:.50),num*(PALE>.5?.52:.56));c+=(PALE>.5?(li*1.06-c)*s*k:li*s*k*.60);
  float ed=(texture2D(TX,uv+vec2(.0012,.0009)).g-texture2D(TX,uv-vec2(.0012,.0009)).g)*din;c+=ed*(PALE>.5?-.16:.13);      // the lip where the inlaid figures meet the ground
  // the piece throws its colours on the wood, away from the light, and a soft shadow close by
  vec2 o=q+A*.24+vec2(0.,.035);float sh=exp(-dot(o*vec2(1.,1.18),o*vec2(1.,1.18))/(.030*GK*GK))*GEM;c*=1.-sh*(PALE>.5?.42:.62);
  vec2 l=q+A*.62+vec2(.015,.17);float ll=length(l*vec2(1.,.72)),th=atan(l.y,l.x);float ca=exp(-pow((ll-.13*GK-.03*sin(th*3.+SEED*9.+A.x*3.))/.055,2.))*(.45+.55*fb(vec2(th*2.4+A.x*2.,ll*16.+A.y*2.)));
  vec3 cq=pal(ll*3.2+th*.10+SEED);c+=(PALE>.5?cq:mix(cq,C4*1.6,.6))*ca*GEM*(PALE>.5?.16:.34);
  // varnish: one broad window that slides over everything
  float win=dot(p,normalize(vec2(.55,.83)))-(A.x*1.5-A.y*1.9+.34);c+=(PALE>.5?.10:.055)*smoothstep(.17,.0,abs(win))*(.6+.4*smoothstep(.02,.0,abs(abs(win)-.15)));
  // where words stand the light is quieter
  float low=smoothstep(-.36,-.62,p.y)*.8+smoothstep(.50,.66,p.y)*.55;c=mix(c,PALE>.5?mix(c,C3,.55):c*.62+C0*.10,low);
  // the light that runs out from the piece turns the dark blank into wood
  float fr=GROW*1.9-.06,rw=r+(fb(q/max(r,1e-3)*1.5+SEED*9.+r*.8)-.5)*.26*smoothstep(.1,.5,r)+(fig)*.05,on=smoothstep(fr+.01,fr-.07,rw),front=(exp(-pow((rw-fr)/.018,2.))+.30*exp(-max(0.,fr-rw)/.10)*step(rw,fr)+.10*exp(-max(0.,rw-fr)/.04)*step(fr,rw))*step(.001,GROW)*(1.-smoothstep(.85,1.,GROW));
  front=max(0.,front-.03);cover=clamp(on+front*.6,0.,1.);c=c*on+mix(pal(r*1.3+SEED),vec3(1.),.25)*front*(PALE>.5?.55:.80);
  // ink lies a hair above the varnish: first who, then the day, and the words last, written from the left with a little light at the point of the pen
  vec2 ui=vec2(p.x+e.x*.018+.5,.5-(p.y+e.y*.018)/H);vec4 t2=texture2D(TX,ui);float wr=step(.02,t2.b),pen=wr>.5?(SAY-.50)*2.3:ui.y<.3?SAY*3.6:(SAY-.34)*3.6,at=wr>.5?ui.x*.55+(ui.y-.6)*1.5:ui.x,show=1.-smoothstep(pen-.10,pen,at);
  c=mix(c,INK,t2.r*show*on);c+=mix(C4*1.3,vec3(1.),.5)*t2.r*exp(-pow((at-pen+.03)/.045,2.))*step(.001,SAY)*step(SAY,.999)*on*(PALE>.5?0.:.55);
  // the piece, well above the card
  vec2 pg=p+e*.11-S-GP;vec2 gu=pg/(.56*GK*GS)+.5;if(gu.x>0.&&gu.x<1.&&gu.y>0.&&gu.y<1.){vec4 m=texture2D(GX,gu);c=c*(1.-m.a*GEM)+pow(m.rgb,vec3(2.2))*GEM*(m.a>0.?1.:0.);cover=cover+(1.-cover)*m.a*GEM;}
  return c;}
void main(){
  if(BAKE>.5){vec2 p=v*vec2(.5,.5*H);float fig,r;vec3 c=wood(p,fig,r);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),clamp(fig/2.6+.5,0.,1.));return;}
  vec2 s=(v-O)*vec2(R.x/R.y,1.);
  if(FULL>.5){vec2 p=v*vec2(.5,.5*H);float g;vec3 c=face(p,A,g);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);return;}
  float cy=cos(A.x),sy=sin(A.x),cx=cos(A.y),sx=sin(A.y);mat3 M=mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy)*mat3(1.,0.,0.,0.,cx,sx,0.,-sx,cx);      // card to world
  vec3 ro=vec3(0.,0.,3.4),rd=normalize(vec3(s*Z*R.y/R.x,-3.4));vec3 lo=(ro)*M,ld=rd*M;float px=Z*2./R.x*1.1;
  float t0=-lo.z/ld.z,t1=(-.022-lo.z)/ld.z;vec2 p=(lo+ld*t0).xy,pb=(lo+ld*t1).xy;vec2 b=vec2(.5,.5*H);float d=box(p,b,.040),db=box(pb,b,.040);
  if(d>.24&&db>.24){gl_FragColor=vec4(0.);return;}
  float f=1.-smoothstep(-px,px,d),side=max(0.,1.-smoothstep(-px,px,min(db,box((p+pb)*.5,b,.040)))-f);
  float g=0.;vec3 c=vec3(0.);if(d<px)c=face(p,A,g);float fr=GROW*1.9-.06,on=GROW>.999?1.:smoothstep(fr+.01,fr-.07,length(p-S)),rim=on*exp(-pow((d+.0045)/.0032,2.));vec2 nn=normalize(p+1e-4);c+=rim*(PALE>.5?.16:.22)*(.45+.55*dot(nn,normalize(vec2(-A.x,A.y+.25)+1e-3)));
  float sd=box((ro+rd*(-(ro.z+.16)/rd.z)).xy*vec2(1.)+vec2(A.x*.10,.045-A.y*.06),b*vec2(1.,1.),.07),sh=.42*(1.-smoothstep(-.10,.13,sd));
  vec3 sc=mix(C0*.34,C4,.10+.25*clamp(A.x*2.,0.,1.));side*=on;sh*=on;float al=f*g+side;vec3 o=c*f+sc*side;gl_FragColor=vec4(pow(clamp(o,0.,1.),vec3(1./2.2)),al+(1.-al)*sh);
}`.replace('float ring(', 'float uvy(vec2 u){return u.y*.55+.25;}\nfloat fwidth_(vec2 p,float n){return n*1.42*2.4/R.x*(FULL>.5?1.:Z*2.);}\nfloat ring(');
// What pours out when the envelope opens: grains of the piece's own light. They leap from the mouth, fill the whole screen each in the manner of their kind
// (pearls roll out and hang; drops of dew fall and stretch; flakes of evening blow from violet to gold; ice stands in a ring round the piece; beads lay two bows;
// curtains of aurora hang; the galaxy turns; the rarest is a thin ring of fire in the dark), then each goes to its own place on the card and lies down there,
// and where they have lain down there is wood. Every path is worked out from the time alone, so the telephone has nothing to keep in mind.
const POUR = [[900, 2.8, 2.7, 1.5, 1.55, 7.8], [1100, 2.8, 2.8, 1.5, 1.55, 9], [330, 1.3, 1.6, 0.3, 2.4, 42], [1300, 1.9, 2.5, 0.8, 1.8, 5.4], [1000, 2.7, 3.0, 2.2, 1.5, 9.5], [1000, 1.9, 2.3, 0.9, 1.8, 4.8], [2600, 1.45, 3.3, 3.6, 1.1, 5.2], [700, 1.6, 1.3, 0.1, 2.2, 3.8]];      // how many, how wide, how hard, weight, drag, size
const PV = `precision highp float;attribute vec4 a;attribute vec2 b;uniform float T,KD,Z,AS,DP,SZ;uniform vec2 M,S,O,LAND;uniform vec4 P;varying vec4 K;varying vec3 Q;
void main(){float tb=.98+a.x*(KD>6.5?.7:1.25),g0=T-tb,ag=max(g0,0.),D=KD>4.5?mix(.55,1.7,a.w*a.w*a.w):mix(.46,1.65,pow(a.w,KD>1.5&&KD<2.5?1.5:5.)),an=(a.y-.5)*2.,sp=P.y*(.5+.8*fract(a.z*7.3)),th=0.;
  vec2 v=vec2(sin(an*P.x),cos(an*P.x))*sp;float E=(1.-exp(-P.w*ag))/P.w;vec2 p=M+v*E*mix(1.,D,.45)-vec2(0.,P.z)*(ag-E)/P.w+(KD>1.5&&KD<2.5?.006:.022)*vec2(sin(T*1.7+a.x*40.),cos(T*1.3+a.z*40.))*min(ag,1.);
  vec2 q=p;float fm=smoothstep(.35,1.5,ag);
  if(KD>6.5){th=a.y*6.2832+T*.5;q=S+vec2(cos(th),sin(th))*(.285+.012*(a.x-.5)+pow(a.z,5.)*.26);}
  else if(KD>5.5){float rr=.16+pow(a.z,.7)*1.30;th=floor(a.y*2.)*3.1416+rr*4.6+(fract(a.y*2.)-.5)*(1.1+.9*fract(a.x*9.))*1.6-T*.22/(.35+rr);q=S+mat2(.94,-.34,.34,.94)*(vec2(cos(th)*.86,sin(th))*rr);fm=smoothstep(.75,2.1,ag)*.9;}
  else if(KD>4.5){float far=step(.74,a.z),u=fract(a.z*13.);th=a.y*6.2832+T*mix(.12,-.07,far);q=S+vec2(cos(th),sin(th))*(mix(.40,.66,far)+(u-.5)*(u-.5)*(u>.5?1.:-.35)*.30);}
  else if(KD>2.5&&KD<3.5){float two=step(.66,a.w);th=a.y*3.1416;q=S+vec2(0.,-.20)+vec2(-cos(th),sin(th)*1.08)*mix(.52+.15*a.z,.82+.11*(1.-a.z),two);}
  else if(KD>1.5&&KD<2.5){float x=(a.y-.5)*2.3*Z;q=vec2(x,S.y+.02+.30*sin(x*3.1+a.z*.9+T*.25)+.10*sin(x*8.+T*.4)+(a.z-.5)*.24+(a.z>.66?.62:a.z>.33?.06:-.52));}
  p=mix(p,q,fm);
  float r=length(b-S),tl=LAND.x+(r+.06)/1.9*LAND.y,g=smoothstep(tl-1.05-.35*a.z,tl,T);g=g*g*(1.8-.8*g);float w=g*(1.-g)*2.2;vec2 d=p-S;d=mat2(cos(w),sin(w),-sin(w),cos(w))*d;p=S+mix(d,b-S,g);
  float al=smoothstep(0.,.14,g0)*(1.-smoothstep(tl-.02,tl+.34,T)),tw=.5+.5*sin(T*(2.+3.*a.z)+a.x*50.);
  float k=1.;if(KD>1.5&&KD<2.5){al*=smoothstep(.1,.9,fm);k=mix(1.,.16,smoothstep(.55,1.,g));}else if(KD>5.5&&KD<6.5)k=a.x>.93?4.2:1.;else if(KD>4.5&&KD<5.5)k=a.x>.9?2.6:1.;
  gl_PointSize=max(1.5,SZ*D*k*mix(1.,.62,g)*DP);gl_Position=vec4(vec2(p.x/Z,p.y/(Z*AS))+O,0.,1.);
  float beh=fract(a.y*7.)<.55?1.:0.;al*=1.-beh*(1.-smoothstep(.13,.19,length((p-S)*vec2(1.,.85))))*(1.-g);
  Q=vec3(a.z,a.x,clamp((p.y-S.y)*.9+.5,0.,1.));K=vec4(al,tw,clamp((length(v)*exp(-P.w*ag)*.5+P.z*ag*.22)*(1.-fm*.8)*(1.-g),0.,1.),a.w);}`;
const PF = `precision highp float;uniform float KD,T;uniform vec3 G0,G1,G2,G3;varying vec4 K;varying vec3 Q;
vec3 pal(float t){t=fract(t)*4.;vec3 c=mix(G0,G1,smoothstep(0.,1.,t));c=mix(c,G2,smoothstep(1.,2.,t));c=mix(c,G3,smoothstep(2.,3.,t));return mix(c,G0,smoothstep(3.,4.,t));}
vec3 run(float t){t=clamp(t,0.,1.)*3.;vec3 c=mix(G0,G1,clamp(t,0.,1.));c=mix(c,G2,clamp(t-1.,0.,1.));return mix(c,G3,clamp(t-2.,0.,1.));}
void main(){vec2 q=gl_PointCoord*2.-1.;q.y=-q.y;float r=length(q),A=0.,G=0.;vec3 c=vec3(0.),l=vec3(0.);float near=smoothstep(.86,1.,K.w),sf=mix(.10,.60,near);
  if(KD<.5){float R=.72,d=1.-smoothstep(R-sf,R+.02,r);float z=sqrt(max(0.,1.-r*r/R/R));vec3 n=vec3(q/R,z);vec3 h=pal(n.x*.35+n.y*.5+Q.y*2.+z*.6);c=mix(vec3(1.,.97,.93),h,.52)*(.42+.58*clamp(dot(n,normalize(vec3(-.35,.6,.72))),0.,1.));c+=pow(max(0.,dot(n,normalize(vec3(-.3,.55,.78)))),26.)*.8;c+=h*pow(1.-z,2.)*.28;A=d;l=h;G=.16*exp(-r*r*2.6)*(1.-d);}
  else if(KD<1.5){float w=T*(1.4+2.*Q.x)+Q.y*40.,k=mix(.20,1.,abs(cos(w))),ca=cos(Q.y*6.+T*.5),sa=sin(Q.y*6.+T*.5);vec2 f=mat2(ca,-sa,sa,ca)*q;f.x/=k;float d=1.-smoothstep(.66-sf,.70,length(f*vec2(1.,.8)+vec2(0.,f.x*f.x*.25)));vec3 h=run(1.15-Q.z*1.15+(Q.x-.5)*.25);c=h*(.62+.55*abs(sin(w)));A=d*.92;l=h;G=.20*exp(-r*r*3.)*(1.-d);}
  else if(KD<2.5){float x=q.x*9.,d=exp(-x*x)*smoothstep(-1.,-.35,q.y)*pow(max(0.,1.-max(0.,q.y+.35)/1.35),1.5);vec3 h=run(.05+(q.y+1.)*.42+(Q.x-.5)*.3);l=h;G=d*(.56+.10*K.y)+.05*exp(-r*r*5.);}
  else if(KD<3.5){float d=1.-smoothstep(.66-sf,.72,r),z=sqrt(max(0.,1.-r*r*1.9));vec3 h=run(Q.x);c=h*(.62+.5*z)+pow(max(0.,1.-length(q-vec2(-.22,.28))*2.4),3.)*.7;A=d;l=h;G=.18*exp(-r*r*3.)*(1.-d);}
  else if(KD<4.5){vec2 f=q*vec2(1.+.7*K.z,1.);f.x*=1.+.35*smoothstep(0.,.8,f.y)*K.z;float e=length(f),R=.74,d=1.-smoothstep(R-.10-near*.5,R+.02,e),rim=smoothstep(.35,R,e)*d;vec3 h=pal(Q.y+q.y*.3);float cau=pow(max(0.,1.-length(f-vec2(.20,-.30))*1.9),2.),hi=pow(max(0.,1.-length(f-vec2(-.24,.32))*3.6),1.5);c=h*(.34+.75*rim)+vec3(hi*1.2)+cau*.9*h;A=d*(.30+.55*rim+hi*.6+cau*.5);l=h;G=.05*exp(-r*r*3.);}
  else if(KD<5.5){float a=Q.y*6.+T*.6;vec2 f=abs(mat2(cos(a),-sin(a),sin(a),cos(a))*q);float hx=max(f.x*.866+f.y*.5,f.y),gl=pow(.5+.5*sin(T*(1.5+2.*Q.x)+Q.y*60.),5.),d=1.-smoothstep(.55-sf,.62,hx);vec3 h=mix(pal(Q.y),vec3(1.),.55);c=h*(.45+.8*gl);A=d*(.30+.6*gl);l=h;G=(.10+.25*gl)*exp(-r*r*4.);}
  else if(KD<6.5){bool big=Q.y>.93;vec3 h=mix(Q.x<.45?G1:Q.x<.8?G2:G3,vec3(1.),.35);float d=exp(-r*r*(big?3.4:16.)),co=exp(-r*r*60.);l=h;G=big?d*.15:d*.55*(.55+.45*K.y)+co*1.1;}
  else{vec3 h=mix(vec3(1.,.42,.10),vec3(1.,.90,.66),K.y*.6+.2*Q.x);l=h;G=exp(-r*r*14.)*.60+exp(-r*r*70.);}
  float al=A*K.x;gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*al+pow(clamp(l,0.,1.),vec3(1./1.6))*G*K.x,al+G*K.x*.12);}`;
// gl: a WebGL context that the card and its piece share. S: shardGL(gl)
export function cardGL(gl, S) {
  const mk = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return s; }, pr = gl.createProgram(), vs = mk(gl.VERTEX_SHADER, VERT), fs = mk(gl.FRAGMENT_SHADER, FRAG);
  gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(pr));
  const u = {}; for (const n of ['R', 'A', 'S', 'C0', 'C1', 'C2', 'C3', 'C4', 'INK', 'G0', 'G1', 'G2', 'G3', 'FULL', 'Z', 'N', 'SEED', 'GROW', 'PALE', 'T', 'GEM', 'SAY', 'TX', 'GX', 'WX', 'BAKE', 'O', 'GP', 'GS', 'GK']) u[n] = gl.getUniformLocation(pr, n);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const TX = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); const GX = tex(), fb = gl.createFramebuffer(), WX = tex(), wb = gl.createFramebuffer(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, KW, KH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, wb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, WX, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); let side = 0, c = null, baked = null;
  const pp = gl.createProgram(), pf = mk(gl.FRAGMENT_SHADER, PF), pv = mk(gl.VERTEX_SHADER, PV); gl.attachShader(pp, pv); gl.attachShader(pp, pf); gl.bindAttribLocation(pp, 0, 'a'); gl.bindAttribLocation(pp, 1, 'b'); gl.linkProgram(pp); if (!gl.getProgramParameter(pp, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(pv) + gl.getShaderInfoLog(pf) + gl.getProgramInfoLog(pp));
  const pu = {}; for (const n of ['T', 'KD', 'Z', 'AS', 'DP', 'M', 'S', 'O', 'LAND', 'P', 'SZ', 'G0', 'G1', 'G2', 'G3']) pu[n] = gl.getUniformLocation(pp, n); const gb = gl.createBuffer(); let many = null;
  const ready = () => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.disable(gl.BLEND); gl.useProgram(pr); };
  return {
    // c: { kind, fam, n (how many rings: whose birthday it was, the years they had then), seed }, face: a canvas (or { data, width, height }) from drawFace
    set(card, face) { c = card; baked = null; gl.bindTexture(gl.TEXTURE_2D, TX); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (face.data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, face.width, face.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, face.data); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, face); },
    // the grains at t seconds from the touch; m: where the mouth of the envelope is, in the card's own units; dp: pixels to a point; few: for a slow telephone
    pour({ w, h, t, zoom, off = [0, 0], m = [0, 0.3], dp = 2, few = 1 }) {
      if (t < 0.95 || t > LAND[0] + LAND[1]) return; const k = POUR[c.kind], n = k[0], at = c.lead === 'word' ? AT2 : AT; gl.bindBuffer(gl.ARRAY_BUFFER, gb);
      if (many !== c) { many = c; let q = Math.floor(c.seed * 9973) + 1; const rnd = () => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296; }, d = new Float32Array(n * 6); for (let i = 0; i < n; i++) d.set([rnd(), rnd(), rnd(), rnd(), (rnd() - 0.5) * 0.97, (rnd() - 0.5) * 1.37], i * 6); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); }
      gl.useProgram(pp); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.viewport(0, 0, w, h);
      const p = SLIP[c.kind]; [0, 1, 2, 3].forEach((i) => gl.uniform3fv(pu['G' + i], lin(p[Math.round(i * (p.length - 1) / 3)]))); gl.uniform1f(pu.T, t); gl.uniform1f(pu.KD, c.kind); gl.uniform1f(pu.Z, zoom); gl.uniform1f(pu.AS, h / w); gl.uniform1f(pu.DP, dp); gl.uniform2f(pu.M, m[0], m[1]); gl.uniform2f(pu.S, at[0] - 0.5, (0.5 - at[1]) * KH / KW); gl.uniform2f(pu.O, off[0], off[1]); gl.uniform2f(pu.LAND, LAND[0], LAND[1]); gl.uniform4f(pu.P, k[1], k[2], k[3], k[4]); gl.uniform1f(pu.SZ, k[5] * 2);
      gl.drawArrays(gl.POINTS, 0, Math.round(n * few)); gl.disable(gl.BLEND); gl.disableVertexAttribArray(1);
    },
    // tilt: [across, up] in radians; grow, say, gem: 0..1, how far the grain has run, the words have come, the piece has set; full: the face alone, edge to edge, for the picture
    draw({ w, h, tilt = [0, 0], spin = 0, t = 0, grow = 1, say = 1, gem = 1, full = false, zoom = 0.62, into = null, gemSize = 512, off = [0, 0], gemAt = [0, 0], gemBy = 1 }) {
      if (side !== gemSize) { side = gemSize; gl.bindTexture(gl.TEXTURE_2D, GX); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, side, side, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, GX, 0); }
      ready();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); const [ry, rx] = POSE[c.kind], q = 1 - (1 - gem) ** 3; S.kind(c.kind); S.draw({ w: side, h: side, rot: turn(ry + spin + tilt[0] * 1.6 + (1 - q) * 4.2, rx + tilt[1] * 1.3), t, body: Math.min(1, Math.max(0, gem * 1.7 - 0.7)), show: Math.min(1, gem * 3) });
      gl.useProgram(pr); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, baked === c ? WX : null); gl.uniform1i(u.WX, 2); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, GX); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TX); gl.uniform1i(u.TX, 0); gl.uniform1i(u.GX, 1);
      const at = c.lead === 'word' ? AT2 : AT; gl.uniform2f(u.O, off[0], off[1]); gl.uniform2f(u.GP, gemAt[0], gemAt[1]); gl.uniform1f(u.GS, gemBy); gl.uniform1f(u.GK, c.lead === 'word' ? 0.74 : 1); const f = c.fam, p = SLIP[c.kind], pale = f.key === 'bone' || f.key === 'yellow'; f.tones.forEach((x, i) => gl.uniform3fv(u['C' + i], lin(x))); gl.uniform3fv(u.INK, lin(f.fg)); [0, 1, 2, 3].forEach((i) => gl.uniform3fv(u['G' + i], lin(p[Math.round(i * (p.length - 1) / 3)])));
      gl.uniform2f(u.R, w, h); gl.uniform2f(u.A, tilt[0], tilt[1]); gl.uniform2f(u.S, at[0] - 0.5, (0.5 - at[1]) * KH / KW); gl.uniform1f(u.FULL, full ? 1 : 0); gl.uniform1f(u.Z, zoom); gl.uniform1f(u.N, Math.max(14, Math.min(64, c.n))); gl.uniform1f(u.SEED, c.seed); gl.uniform1f(u.GROW, grow); gl.uniform1f(u.SAY, say); gl.uniform1f(u.GEM, Math.min(1, gem * 2)); gl.uniform1f(u.PALE, pale ? 1 : 0); gl.uniform1f(u.T, t);
      if (baked !== c) { gl.bindFramebuffer(gl.FRAMEBUFFER, wb); gl.viewport(0, 0, KW, KH); gl.uniform2f(u.R, KW, KH); gl.uniform1f(u.FULL, 1); gl.uniform1f(u.BAKE, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); baked = c; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, WX); gl.activeTexture(gl.TEXTURE0); gl.uniform2f(u.R, w, h); gl.uniform1f(u.FULL, full ? 1 : 0); }      // the grain never changes: it is drawn once and then only lit
      gl.uniform1f(u.BAKE, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
// what is written on it, as a mask: red for ink, green for the figures of the date that are laid into the wood, blue for the words themselves, which are written last.
// One frame for everybody; c.lead says what is large in it: the piece ('piece', for friends who know what it is) or the words ('word', for a mother, who reads them)
export function drawFace(ctx, c, F) {
  const W = KW, H = KH, m = 78, big = c.lead === 'word', at = big ? AT2 : AT, put = (s, x, y, w, size, fam, track = 0, al = 1, right = false) => { ctx.font = `${w} ${size}px ${fam}`; ctx.letterSpacing = `${track}em`; ctx.textAlign = right ? 'right' : 'left'; ctx.globalAlpha = al; ctx.fillText(s, x, y); ctx.globalAlpha = 1; };
  const fits = (s, w, size, fam, max, min, track = 0) => { for (let z = size; z > min; z -= 1) { ctx.font = `${w} ${z}px ${fam}`; ctx.letterSpacing = `${track}em`; if (ctx.measureText(s).width <= max) return z; } return min; };
  ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter'; ctx.textBaseline = 'alphabetic';
  // the month on one side, the day on the other, and the piece between them stands where the point would
  ctx.fillStyle = '#00FF00'; const room = big ? 318 : 292, z = Math.min(...c.md.map((n) => fits(String(n), 900, big ? 400 : 640, F.digits, room, 200, -0.03))), ins = big ? 62 : 46; c.md.forEach((n, i) => { ctx.font = `900 ${z}px ${F.digits}`; ctx.letterSpacing = '-0.03em'; ctx.textAlign = 'center'; ctx.fillText(String(n), i ? W - ins - room / 2 : ins + room / 2, H * at[1] + z * 0.335); });
  // who, to whom
  ctx.fillStyle = '#FF0000'; const hs = fits(c.head, 900, big ? 86 : 88, F.gothic, W - 2 * m, 40, -0.035); put(c.head, m - 2, 78 + hs * 0.86, 900, hs, F.gothic, -0.035);
  // the foot: the day in full, where the piece came from, and over them the words. Where the words lead they are as large as the card lets them be
  // What AI said of the name, in the same two signs as on the tree: along the edge one point for every answer of that week, lit where an answer called the name, and a larger one, low in the
  // middle, for the one who gives the card, who called it too. Under the words the same in a sentence, and at the very foot whose numbers they are and of which week
  let y = H - m; if (c.calls) {
    const [n, of] = c.calls, e = 30, r = 30, a = W - 2 * e - 2 * r, b = H - 2 * e - 2 * r, q = Math.PI * r / 2, all = 2 * (a + b) + 4 * q;
    const at = (s) => { s = ((s % all) + all) % all; for (const [len, x0, y0, dx, dy, cx, cy, w] of [[a / 2, W / 2, H - e, -1, 0], [q, 0, 0, 0, 0, e + r, H - e - r, 0.5], [b, e, H - e - r, 0, -1], [q, 0, 0, 0, 0, e + r, e + r, 1], [a, e + r, e, 1, 0], [q, 0, 0, 0, 0, W - e - r, e + r, 1.5], [b, W - e, e + r, 0, 1], [q, 0, 0, 0, 0, W - e - r, H - e - r, 0], [a / 2, W - e - r, H - e, -1, 0]]) { if (s <= len) { if (w == null) return [x0 + dx * s, y0 + dy * s]; const t = (w + s / len / 2) * Math.PI; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; } s -= len; } return [W / 2, H - e]; };
    const dot = (s, size, al) => { const [x, v] = at(s); ctx.globalAlpha = al; ctx.beginPath(); ctx.arc(x, v, size, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }, lit = new Set(); let z = Math.floor(c.seed * 9973) + 7; for (let i = 0; i < n; i++) { z = (Math.imul(z, 1664525) + 1013904223) >>> 0; let k = Math.min(of - 1, Math.floor((i + 0.15 + 0.7 * z / 4294967296) * of / n)); while (lit.has(k)) k = (k + 1) % of; lit.add(k); }
    if (of <= 1500) { for (let i = 0; i < of; i++) { dot(28 + (i + 0.5) * (all - 56) / of, lit.has(i) ? 5.4 : 1.9, lit.has(i) ? 1 : 0.5); } dot(0, 10, 1); }
  }
  if (c.src) { const s = fits(c.src, 700, big ? 30 : 26, F.gothic, W - 2 * m, 16, -0.02); put(c.src, m, y, 700, s, F.gothic, -0.02, 0.8); y -= big ? 52 : 46; }
  put(c.date, m, y, 900, big ? 50 : 33, F.digits, 0.01, 0.92); put(c.brand, W - m, y, 900, big ? 36 : 27, F.gothic, -0.03, 0.92, true); y -= big ? 66 : 46; const fs = fits(c.from, 700, big ? 46 : 29, F.gothic, W - 2 * m, 20, -0.025); put(c.from, m, y, 700, fs, F.gothic, -0.025, big ? 0.94 : 0.86); if (c.call) { y -= fs + (big ? 18 : 14); const s = fits(c.call, 900, big ? 52 : 38, F.gothic, W - 2 * m, 20, -0.035); put(c.call, m, y, 900, s, F.gothic, -0.035); y -= s + (big ? 44 : 34); } else y -= fs + (big ? 44 : 34);
  const whole = (ls) => { const o = [...ls]; for (let i = 0; i < o.length - 1; i++) { const q = o[i].split(' '); if (q.length > 1 && /^(이|그|저|한|내|네|제|참|더|안|못|꼭|잘|다)$/.test(q[q.length - 1])) { o[i + 1] = `${q.pop()} ${o[i + 1]}`; o[i] = q.join(' '); } } return o; };
  if (c.word) { let s = big ? 172 : 82, ls; for (; s > 40; s -= 2) { ctx.font = `900 ${s}px ${F.gothic}`; ctx.letterSpacing = '-0.045em'; ls = whole(lines(c.word, W - 2 * m, (t) => ctx.measureText(t).width)); if (ls.every((l) => ctx.measureText(l).width <= W - 2 * m) && ls.length <= (big ? (s > 132 ? 2 : 3) : s > 62 ? 1 : 2)) break; } ls = ls.slice(0, 3); ctx.fillStyle = '#FF00FF'; ls.reverse().forEach((l, i) => put(l, m - 4, y - i * s * 1.17 - (big ? s * 0.11 : 0), 900, s, F.gothic, -0.045)); }
}

// the envelope the card comes in. Paper the colour of bone, lined with the tree's own grain, closed with a slice of the tree. Light leaks from its seams: the same
// white light whatever is inside, so that nobody can tell the piece before it is opened. flap 0..1: shut, open; it stands in a box of w by h round (cx, cy)
// paper: long fibres pressed every which way, seen only where the light grazes them. Made once
let fibre = null; const fibres = () => { if (fibre || typeof document === 'undefined') return fibre; const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 420; let n = 7; const u = () => (n = (n * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { const x = u() * 420, y = u() * 420, a = u() * 6.28, l = 8 + u() * 34; q.strokeStyle = u() > 0.5 ? 'rgba(255,255,255,.34)' : 'rgba(92,70,34,.10)'; q.lineWidth = 0.4 + u() * 0.5; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + u() * 6, y + Math.sin(a) * l * 0.5 + u() * 6, x + Math.cos(a) * l, y + Math.sin(a) * l); q.stroke(); } return (fibre = c); };
export function drawEnvelope(ctx, { cx, cy, w, h, seal = null, lining = null, flap = 0, leak = 0, glow = 0, beam = 0, fam, to, by, F, seed = 0.3 }) {
  const x = cx - w / 2, y = cy - h / 2, dip = h * 0.34, tip = h * 0.40, rr = 7, paper = '#EFEAE0', open = Math.cos(Math.PI * flap), warm = (a) => `rgba(255,248,232,${a})`;      // open: 1 shut, -1 open
  const tri = (d) => { ctx.beginPath(); ctx.moveTo(x + 2, y); ctx.lineTo(x + w - 2, y); ctx.lineTo(x + w * 0.535, y + d * 0.955); ctx.quadraticCurveTo(cx, y + d * 1.03, x + w * 0.465, y + d * 0.955); ctx.closePath(); };
  ctx.save(); ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.34)'; ctx.shadowBlur = 44; ctx.shadowOffsetY = 20; ctx.fillStyle = fam.tones[0]; ctx.beginPath(); ctx.roundRect(x, y, w, h, rr); ctx.fill(); ctx.restore();
  if (open < 0) { const d = tip * open; ctx.save(); tri(d); ctx.clip(); ctx.fillStyle = fam.tones[1]; ctx.fillRect(x, y - h, w, h); if (lining) { ctx.drawImage(lining, x, y + d, w, w * lining.height / lining.width); const q = ctx.createLinearGradient(0, y, 0, y + d); q.addColorStop(0, warm(0.34)); q.addColorStop(0.5, warm(0)); ctx.fillStyle = q; ctx.fillRect(x, y + d, w, -d); } else { ctx.strokeStyle = fam.tones[4]; ctx.lineWidth = 1; ctx.globalAlpha = 0.55; for (let i = -40; i < 40; i++) { ctx.beginPath(); for (let j = 0; j <= 14; j++) { const q = j / 14 * d, a = cx + i * 7.5 + Math.sin(j * 0.55 + seed * 9) * 9 + Math.sin(i * 0.5 + seed * 20) * 5; j ? ctx.lineTo(a, y + q) : ctx.moveTo(a, y + q); } ctx.stroke(); } } ctx.restore(); ctx.save(); tri(d); ctx.strokeStyle = paper; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.stroke(); ctx.globalAlpha = 0.35 * (1 + open); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore(); }
  // the light inside, seen through the mouth
  const inside = Math.max(beam, flap * 0.8) * (flap > 0 ? 1 : 0); if (inside > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 2, w - 4, dip * 1.1); ctx.clip(); const q = ctx.createRadialGradient(cx, y + dip * 0.72, 4, cx, y + dip * 0.5, w * 0.62); q.addColorStop(0, warm(inside)); q.addColorStop(0.45, warm(0.62 * inside)); q.addColorStop(1, warm(0)); ctx.fillStyle = q; ctx.fillRect(x, y, w, dip * 1.2); ctx.restore(); }
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#E7E1D5'); g.addColorStop(0.4, paper); g.addColorStop(1, '#F5F1E9');
  ctx.save(); ctx.shadowColor = leak > 0 && flap <= 0 ? warm(0.9 * leak) : 'rgba(20,14,4,.30)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = -3; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x + w * 0.47, y + dip * 0.96); ctx.quadraticCurveTo(cx, y + dip * 1.03, x + w * 0.53, y + dip * 0.96); ctx.lineTo(x + w, y + 4); ctx.lineTo(x + w, y + h - rr); ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h); ctx.lineTo(x + rr, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - rr); ctx.closePath(); ctx.fill(); ctx.restore();
  const fb = fibres(), press = (clip) => { if (!fb) return; ctx.save(); clip(); ctx.clip(); ctx.globalAlpha *= 0.7; ctx.drawImage(fb, x, y, w, w); ctx.drawImage(fb, x, y + w, w, w); ctx.restore(); }; press(() => { ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(cx, y + dip * 1.01); ctx.lineTo(x + w, y + 4); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); });
  ctx.save(); ctx.strokeStyle = 'rgba(60,45,20,.20)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x + 2, y + h - 3); ctx.lineTo(x + w * 0.47, y + dip * 1.02); ctx.moveTo(x + w - 2, y + h - 3); ctx.lineTo(x + w * 0.53, y + dip * 1.02); ctx.globalAlpha = 0.55; ctx.stroke(); ctx.restore();
  if (open >= 0) {
    const d = tip * open, L = Math.max(leak, glow) * (1 - flap);
    // what leaks: a soft light on the paper under the flap and a bright hair along its edge
    if (L > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.lineJoin = 'round'; for (const [lw, a] of [[34, 0.16], [20, 0.24], [10, 0.42], [4.5, 1]]) { tri(d); ctx.strokeStyle = warm(a * L); ctx.lineWidth = lw; ctx.stroke(); } ctx.restore(); }
    ctx.save(); ctx.shadowColor = L > 0 ? warm(0.9 * L) : 'rgba(20,14,4,.3)'; ctx.shadowBlur = 14 + 30 * flap; ctx.shadowOffsetY = (L > 0 ? 1 : 4) + 16 * flap; const k = ctx.createLinearGradient(0, y, 0, y + d + 1); k.addColorStop(0, '#F6F2EA'); k.addColorStop(1, '#E9E3D7'); ctx.fillStyle = k; tri(d); ctx.fill(); ctx.restore(); press(() => tri(d)); ctx.save(); tri(d); ctx.globalAlpha = Math.min(1, flap) * 0.8; ctx.fillStyle = '#8A7550'; ctx.fill(); ctx.restore();
    // the seal
    const R = w * 0.102; ctx.save(); ctx.translate(cx, y + d * 0.90); ctx.scale(1, Math.max(0.02, open)); if (L > 0) { const q = ctx.createRadialGradient(0, 0, R * 0.7, 0, 0, R * (1.9 + 1.5 * glow)); q.addColorStop(0, warm(0.95 * L)); q.addColorStop(1, warm(0)); ctx.fillStyle = q; ctx.fillRect(-R * 4, -R * 4, R * 8, R * 8); }
    const blob = (r, e) => { ctx.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, q = r * (1 + e * (Math.sin(a * 3 + seed * 9) * 0.5 + Math.sin(a * 5 + seed * 21) * 0.3)); i ? ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q) : ctx.moveTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath(); };
    ctx.save(); ctx.shadowColor = 'rgba(10,8,20,.45)'; ctx.shadowBlur = 9; ctx.shadowOffsetY = 4; if (!seal) { ctx.fillStyle = fam.tones[0]; blob(R, 0.05); ctx.fill(); } ctx.restore(); if (seal) { const e = R * 1.34; ctx.save(); ctx.shadowColor = 'rgba(10,8,20,.5)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4; ctx.drawImage(seal, -e, -e, e * 2, e * 2); ctx.restore(); ctx.restore(); } else { for (let i = 8; i > 0; i--) { ctx.fillStyle = fam.tones[[2, 3, 1, 4, 2, 3, 1, 2][i - 1]]; blob(R * (i / 9) * 0.97, 0.05); ctx.fill(); } ctx.fillStyle = 'rgba(255,250,236,.9)'; blob(R * 0.10, 0); ctx.fill(); ctx.restore(); }
  }
  // to whom, and from whom
  ctx.fillStyle = '#1A160F'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.letterSpacing = '-0.035em'; const s = fitText(ctx, to, 900, w * 0.105, F.gothic, w * 0.83); ctx.font = `900 ${s}px ${F.gothic}`; ctx.fillText(to, x + w * 0.085, y + h * 0.875); ctx.globalAlpha = 0.66; ctx.letterSpacing = '-0.02em'; ctx.font = `700 ${w * 0.046}px ${F.gothic}`; ctx.fillText(by, x + w * 0.088, y + h * 0.932); ctx.globalAlpha = 1;
  // and the light that stands over the open mouth
  if (beam > 0) { const q = ctx.createRadialGradient(cx, y + dip * 0.5, 6, cx, y + dip * 0.1, w * 0.95); q.addColorStop(0, warm(0.85 * beam)); q.addColorStop(0.25, warm(0.38 * beam)); q.addColorStop(1, warm(0)); ctx.fillStyle = q; ctx.fillRect(x - w, y - h, w * 3, h * 3); }
  ctx.restore();
}
const fitText = (ctx, t, w, size, fam, max) => { let s = size; for (; s > 12; s -= 0.5) { ctx.font = `${w} ${s}px ${fam}`; if (ctx.measureText(t).width <= max) break; } return s; };
const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), ease = (k) => k * k * (3 - 2 * k);
// the opening in seconds from the touch: where everything is at t. Nothing blinks: each light comes up once and goes down once
export const LAND = [3.5, 1.4], OPENS = 7.0, openAt = (t) => ({ glow: ease(seg(t, 0, 0.6)), flap: ease(seg(t, 0.48, 1.08)), beam: ease(seg(t, 0.55, 1.15)) * (1 - ease(seg(t, 1.5, 2.5))), dusk: ease(seg(t, 0.25, 1.2)) * (1 - ease(seg(t, 3.75, 5.3))), rise: ease(seg(t, 1.02, 2.0)), away: seg(t, 1.45, 2.5) ** 2, gem: seg(t, 1.02, 2.5), set: ease(seg(t, 3.4, 4.2)), grow: t < LAND[0] ? 0 : t > LAND[0] + LAND[1] ? 1 : (t - LAND[0]) / LAND[1], say: seg(t, 4.55, 6.9) });
export const STAGE = { blue: '#131F4E', red: '#5A1F14', yellow: '#8A6114', bone: '#A39B8A', ink: '#0C0B09' };      // the room each family of cards lies in
// can this browser write a film that every messenger plays (H.264)?
const filmType = () => (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? '' : ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1.4D401F', 'video/mp4;codecs=avc1', ...(MediaRecorder.isTypeSupported('video/webm') ? [] : ['video/mp4'])].find((x) => MediaRecorder.isTypeSupported(x)) || '');
export const canFilm = () => !!filmType();
// one moment of it: the card, its piece and the grains. m: the mouth of the envelope in the card's units
export function paintAt(C, c, t, { w, h, zoom, off = [0, 0], m = [0, 0.3], tilt = [0, 0], dp = 2, few = 1, clock = t, gemSize = 512 }) {
  const o = openAt(t), at = c.lead === 'word' ? AT2 : AT, sy = (0.5 - at[1]) * KH / KW, q = o.rise, big = (0.28 + 1.02 * q) * (1 - o.set) + o.set;
  C.draw({ w, h, zoom, off, tilt: [tilt[0] * o.set, tilt[1] * o.set], t: clock, gem: o.gem, grow: o.grow, say: o.say, gemSize, gemAt: [0, (m[1] - sy) * (1 - q) + 0.05 * Math.sin(q * Math.PI) + 0.018 * Math.sin(t * 1.9) * (1 - o.set)], gemBy: big }); C.pour({ w, h, t, zoom, off, m, dp, few }); return o;
}
// The card on the page. `cv` lies over the whole screen and draws the card, its piece and the grains; `env` under it draws the envelope; `dusk` is a dark sheet
// under both. Nothing asks for leave to read how the telephone is held: a finger turns the card, and left alone it sways by itself. Where the device tells its
// tilt without being asked (most Android telephones), that is taken too. Where the telephone is slow there are fewer grains and fewer pixels.
export function mountKeep({ cv, env, dusk, stage, card, F, shardGL, quiet = false, opened = false, steady = false, onOpen = () => {}, onLast = () => {}, ratio = 2 }) {
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true }); if (!gl) return null; const S = shardGL(gl, true); if (!S.ready(true)) return null; const C = cardGL(gl, S);
  const pen = document.createElement('canvas'); pen.width = KW; pen.height = KH; drawFace(pen.getContext('2d', { willReadFrequently: true }), card, F); C.set(card, pen);
  let at = opened ? -1e9 : null, raf = 0, tilt = [0, 0], want = [0, 0], held = null, lean = null, idle = 0, last = 0, stop = false, done = opened, scale = Math.min(ratio, devicePixelRatio || 1), few = 1, slow = 0, shut = null, drawn = '', first = 0; const spans = [];
  const box = () => { const b = cv.getBoundingClientRect(), s = stage.getBoundingClientRect(), cw = Math.min(440, s.width * 0.90, (s.height - 86) / 1.4); return { W: b.width, H: b.height, cw, cx: s.left - b.left + s.width / 2, cy: s.top - b.top + s.height / 2 - 14 }; };
  const paper = (b, t, o, now) => {
    const r = Math.min(2, devicePixelRatio || 1), w = Math.min(310, b.cw * 0.86), h = w * 1.4, e = { cx: b.cx, cy: b.cy, w, h, fam: card.fam, to: card.toLine, by: card.by, F, seed: card.seed, seal: card.seal, lining: card.lining }, x = env.getContext('2d'); if (env.width !== Math.round(b.W * r) || env.height !== Math.round(b.H * r)) { env.width = Math.round(b.W * r); env.height = Math.round(b.H * r); shut = null; drawn = ''; }
    if (at == null) { if (!shut) { shut = [0, 1].map((leak) => { const c = document.createElement('canvas'); c.width = env.width; c.height = env.height; const q = c.getContext('2d'); q.scale(r, r); drawEnvelope(q, { ...e, leak }); return c; }); } x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, env.width, env.height); x.drawImage(shut[0], 0, 0); x.globalAlpha = quiet ? 0.7 : 0.55 + 0.40 * Math.sin(now / 900); x.drawImage(shut[1], 0, 0); x.globalAlpha = 1; drawn = 'shut'; }
    else if (o.away < 1) { x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, b.W, b.H); drawEnvelope(x, { ...e, cy: b.cy + o.away * (b.H - b.cy + h), flap: o.flap, glow: o.glow, beam: o.beam, leak: 0.7 }); drawn = 'open'; } else if (drawn !== 'none') { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, env.width, env.height); drawn = 'none'; } return h;
  };
  const paint = (now) => {
    raf = 0; if (stop) return; const gap = last ? now - last : 16, dt = Math.min(0.05, gap / 1000); last = now; if (at != null && !first) { first = 1; at = now; }
    if (at != null && gap < 2500 && !steady) { spans.push(gap); if (spans.length >= 8 || (spans.length === 3 && Math.min(...spans) > 220)) { const m = [...spans].sort((a, b) => a - b)[spans.length >> 1]; spans.length = 0; if (m > 220) { slow = 4; scale = Math.min(scale, 0.75); few = 0.4; } else if (m > 26 && slow < 4) { slow++; scale = Math.max(m > 60 ? 0.75 : 1, scale * (m > 60 ? 0.6 : 0.78)); few = Math.max(0.4, few * 0.72); } } }
    const calm = quiet || slow > 3;      // a telephone that cannot keep up is not asked to draw a card that lies still
    const b = box(), w = Math.round(b.W * scale), h = Math.round(b.H * scale); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (quiet && at != null && !done) { done = true; onOpen(); } const t = done ? 99 : at == null ? 0 : (now - at) / 1000, o = openAt(t), eh = paper(b, t, o, now); dusk.style.opacity = quiet ? 0 : (o.dusk * (card.kind === 7 ? 0.95 : 0.76)).toFixed(3); if (!done && at != null && t > OPENS) { done = true; onOpen(); } if (!done && at != null && t > OPENS - 2.4) onLast();
    if (at != null || done) {
      if (held == null) idle += dt * (o.say > 0.5 || done ? 1 : 0); const a = Math.min(1, idle / 2), sway = calm ? [0.05, 0.02] : [0.20 * Math.sin(idle * 0.95) * a, 0.12 * Math.sin(idle * 0.67) * a], go = held != null ? want : [want[0] + (lean || sway)[0], want[1] + (lean || sway)[1]]; if (held == null) want = want.map((v) => v * Math.exp(-dt * 1.6)); const f = 1 - Math.exp(-dt * (held != null ? 16 : 5)); tilt = [tilt[0] + (go[0] - tilt[0]) * f, tilt[1] + (go[1] - tilt[1]) * f];
      paintAt(C, card, t, { w, h, zoom: b.W / b.cw / 2, off: [2 * b.cx / b.W - 1, 1 - 2 * b.cy / b.H], m: [0, (eh * 0.5 - eh * 0.13) / b.cw], tilt, dp: scale, few, clock: now / 1000, gemSize: slow > 2 ? 256 : slow > 1 ? 384 : 512 });
    }
    if (!((calm && done || quiet) && (at == null || (done && held == null && Math.hypot(...want) < 0.002 && Math.hypot(tilt[0] - 0.05, tilt[1] - 0.02) < 0.004)))) raf = requestAnimationFrame(paint);
  };
  const go = () => { if (!raf && !stop) { last = 0; raf = requestAnimationFrame(paint); } }; go(); addEventListener('resize', go); const away = [() => removeEventListener('resize', go)];
  let p0 = null; stage.addEventListener('pointerdown', (e) => { if (!e.isPrimary || !done) return; held = e.pointerId; p0 = [e.clientX, e.clientY, tilt[0], tilt[1]]; want = [...tilt]; try { stage.setPointerCapture(held); } catch { /* fine without */ } go(); });
  stage.addEventListener('pointermove', (e) => { if (e.pointerId !== held) return; const w = stage.clientWidth, lim = (v, m) => m * Math.tanh(v / m); want = [lim(p0[2] + (e.clientX - p0[0]) / w * 1.5, 0.62), lim(p0[3] + (e.clientY - p0[1]) / w * 1.2, 0.46)]; });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(n, (e) => { if (e.pointerId === held) { held = null; idle = Math.max(idle, 2); go(); } });
  stage.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-0.3, 0], ArrowRight: [0.3, 0], ArrowUp: [0, -0.25], ArrowDown: [0, 0.25] }[e.key]; if (!d || !done) return; e.preventDefault(); want = [want[0] + d[0], want[1] + d[1]]; go(); });
  if (!quiet && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission !== 'function') { let z = null; const hear = (e) => { if (e.gamma == null || stop) return; z = z || [e.gamma, e.beta]; z = [z[0] + (e.gamma - z[0]) * 0.01, z[1] + (e.beta - z[1]) * 0.01]; const c = (v, m) => Math.max(-m, Math.min(m, v)); lean = [c((e.gamma - z[0]) / 42, 0.5), c((e.beta - z[1]) / 46, 0.38)]; }; addEventListener('deviceorientation', hear); away.push(() => removeEventListener('deviceorientation', hear)); }
  const flat = (w, h, t, q) => C.draw({ w, h, tilt: t, spin: q, t: 3, full: true, gemSize: 1024 });
  return {
    open() { if (at == null && !done) { at = performance.now(); go(); } else if (!done) at = -1e9; }, get isOpen() { return done; }, get begun() { return at != null; }, state: () => ({ scale, few, slow }), destroy() { stop = true; away.forEach((f) => f()); if (raf) cancelAnimationFrame(raf); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
    // the face alone, edge to edge, as a picture of 1080 by 1512
    async picture() { const o = document.createElement('canvas'); o.width = KW; o.height = KH; cv.width = KW; cv.height = KH; flat(KW, KH, [0.08, -0.05], 0); o.getContext('2d').drawImage(cv, 0, 0); go(); return new Promise((ok) => o.toBlob(ok, 'image/png')); },
    // the same face with the light going once along the grain and back to where it began: four seconds as an mp4, where the browser can write one that every messenger plays (H.264); null where it cannot
    async moving(say = () => {}) {
      const type = filmType(); if (!type) return null;
      const o = document.createElement('canvas'), x = o.getContext('2d'); o.width = 720; o.height = 1008; stop = true; cv.width = 720; cv.height = 1008; const one = (k) => { const a = k * Math.PI * 2; flat(720, 1008, [0.20 * Math.sin(a), 0.15 * Math.cos(a) - 0.05], 0.30 * Math.sin(a)); x.drawImage(cv, 0, 0); };
      try { one(0); const rec = new MediaRecorder(o.captureStream(30), { mimeType: type, videoBitsPerSecond: 6e6 }), parts = []; rec.ondataavailable = (e) => e.data.size && parts.push(e.data); const end = new Promise((ok) => { rec.onstop = ok; }); rec.start(); const t0 = performance.now(); await new Promise((ok) => { const f = (n) => { const k = Math.min(1, Math.max(0, (n - t0) / 4000)); one(k); say(k); if (k < 1) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); }); rec.stop(); await end; return parts.length ? new Blob(parts, { type: 'video/mp4' }) : null; } finally { stop = false; go(); }
    },
  };
}
