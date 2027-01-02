// The wood itself: one cut of the tree, drawn by the telephone's own graphics in a single pass and then kept as a picture.
// The same rings as in draw.js (the same outline, the same pith, the same width for every year); what is new is what they are made of:
// late wood that stands a little proud of the early wood, fibres that run out from the heart, the curl that silk and maple share, and a low light from the upper left.
// Where there is no WebGL the flat tones of draw.js stay, and everything else on the page is the same.
import { shapeOf, toneOf } from './draw.js';
const lin = (c) => [1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2);
const seedOf = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return (h % 9973) / 9973; };
const VERT = 'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}';
const HEAD = `precision highp float;varying vec2 v;
uniform vec2 E,OFF;uniform vec3 W1,W2;uniform vec3 C0,C1,C2,C3,C4;uniform float Z,PX,SEED,PALE,RT,NEAR;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.55+ns(p*2.03+7.1)*.28+ns(p*4.1+3.7)*.17;}
float wob(float a){return 1.+W1.x*cos(2.*a+W2.x)+W1.y*cos(3.*a+W2.y)+W1.z*cos(5.*a+W2.z);}
// which ring a place lies on, and where round it: the rings share one outline but not one centre, so the answer is found in a few steps
vec2 at(vec2 p){float r=length(p),a=0.;for(int i=0;i<8;i++){vec2 d=p-E*(1.-r);a=atan(d.x,-d.y);r=length(d)/wob(a);}return vec2(r,a);}
`;
// first pass, once for a tree: BAKE 1 the colour of the wood and, in the last place, how the fibres lie; BAKE 2 what the light needs (the slope of the ridges, the fibres, the bark, the outline)
const WOOD = HEAD + `uniform float BAKE;uniform sampler2D TX;
float around(float a,float k,float y,float s){return ns(vec2(sin(a)*k+s,cos(a)*k+y));}
vec3 tone(float t){return t<1.?mix(C0,C1,t):t<2.?mix(C1,C2,t-1.):t<3.?mix(C2,C3,t-2.):mix(C3,C4,min(1.,t-3.));}
void main(){
  vec2 p=vec2(v.x,-v.y*RT)*Z+OFF,q=at(p);float r=q.x,a=q.y,S=SEED*37.;
  float lean=(fb(p*1.7+S)-.5)*mix(.105,.05,NEAR)+(ns(p*9.+S)-.5)*.0075,rr=r+lean*smoothstep(.03,.2,r)*(1.-smoothstep(.93,1.,r));
  vec4 k=texture2D(TX,vec2(clamp(rr/1.05,0.,1.),.5));float t=k.r*4.,f=k.g,w=k.b*.25,stand=k.a>.45?1.:0.,wpx=w/PX;
  float aa=min(.45,1.2/max(wpx,1.)),late=smoothstep(.40,1.-aa*.6,f)*(1.-smoothstep(1.-aa,1.,f)),n1=r*150.+fb(p*4.+S)*6.,fine=((.5+.5*sin(n1*2.094))*.55+(.5+.5*sin(n1*4.83+2.))*.35)*smoothstep(.9,2.6,.012/PX)*.45;
  float ar=a*max(r,.16)/.5,sa=sin(a),ca0=cos(a),fib=ns(vec2(rr*190.+sa*1.3,ca0*2.3+S))*.55+ns(vec2(rr*410.+ca0*1.7,sa*3.1+S*2.))*.45,ray=smoothstep(.78,.97,ns(vec2(a*64.,r*2.2+S)))*smoothstep(.16,.5,r);
  float ra=a+(fb(p*2.1+S*3.)-.5)*.30,rad=ns(vec2(ra*26.,r*2.6+S))*.45+ns(vec2(ra*71.,r*4.1+S*2.))*.35+ns(vec2(ra*170.,r*6.+S))*.20;
  // seen whole, the threads run out from the heart; seen from very near (a door), they flow along the years
  // the curl: how far the fibres lean in and out of the cut. It runs in flames from the heart to the bark and breaks where a branch once stood
  // fig: how far a place is ahead of or behind the fold of silk that crosses it. Broad and slow over the slab, and frayed along the lines of the years, where every thread catches the light a little later than the next
  float year=h1(vec2(floor(rr*58.),SEED*91.)),warp=(ns(p*1.25+S*1.7)-.5)*1.9+(ns(p*2.8+S)-.5)*.6,thread=mix((rad-.5)*1.0+(fib-.5)*.05,(fib-.5)*.72+(year-.5)*.16+(fine-.4)*.22,NEAR),fig=warp+thread*(.55+.9*ns(p*1.9+S*2.));
  float rough=around(a,7.,S,S)*.020+around(a,21.,S*2.,S)*.012+around(a,60.,S,S*3.)*.005,edge=1.008+rough,b=smoothstep(.984,.992,r+lean*.6),bt=clamp((r-.988)/(edge-.988),0.,1.),crk=around(a,34.,r*40.,S)*.6+around(a,88.,r*60.,S)*.4,al=1.-smoothstep(edge-PX,edge+PX,r);
  float ck=0.;for(int i=0;i<4;i++){float fi=float(i),ca=2.1+fi*.62+h1(vec2(fi,SEED))*.5,len=.15+.26*h1(vec2(fi+3.,SEED)),da=abs(mod(a-ca+3.14159,6.28318)-3.14159+(ns(vec2(r*16.,fi+S))-.5)*.08),wd=.0050*(1.-r/len);ck=max(ck,(1.-smoothstep(wd*.4,wd+PX*1.2,da*r))*step(r,len)*smoothstep(.02,.07,r));}
  float slope=(smoothstep(.35,.9,f)-smoothstep(.9,1.,f)*1.9)*.5+(fine-.4)*.35;
  if(BAKE>1.5){gl_FragColor=vec4(clamp(slope*.4+.5,0.,1.),clamp(late*.28+mix(rad*.62+fib*.08,fib*.56,NEAR)+ray*.2,0.,1.)*smoothstep(.02,.20,r),b>0.?.5+.5*bt*(.3+.7*crk):0.,al);return;}
  vec3 c=tone(t);float body=mix((rad-.5)*.24,(fib-.5)*.26,NEAR)+(fine-.4)*.13-late*(.34-.14*stand);c*=1.+body*(PALE>.5?.50:1.);
  c*=1.-smoothstep(.34,.04,r)*(PALE>.5?.12:.30);c*=1.-ck*.6;c=mix(c,C0*(.40+.55*crk)*mix(1.2,.7,bt),b);
  gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),clamp(fig/2.6+.5,0.,1.));
}`;
// second pass, whenever the light moves: silk that wakes where the fibres face the light, a low sun on the ridges, varnish, and the edge of the slab
const LIGHT = HEAD + `uniform sampler2D T1,T2;uniform vec2 A;uniform vec3 G0,G1,G2,G3,BU;uniform float T,LIT,RL,DIM;
vec3 pal(float t){t=fract(t)*4.;vec3 c=mix(G0,G1,smoothstep(0.,1.,t));c=mix(c,G2,smoothstep(1.,2.,t));c=mix(c,G3,smoothstep(2.,3.,t));return mix(c,G0,smoothstep(3.,4.,t));}
void main(){
  vec2 uv=v*.5+.5,p=vec2(v.x,-v.y*RT)*Z+OFF,q=at(p);vec4 a=texture2D(T1,uv),b=texture2D(T2,uv);float r=q.x,an=q.y,fig=(a.a-.5)*2.6,slope=(b.r-.5)*2.5,bark=b.b>.25?1.:0.,bt=(b.b-.5)*2.;vec3 c=pow(a.rgb,vec3(2.2));
  vec2 o=normalize(p-E*(1.-r)+1e-5),tn=vec2(-o.y,o.x),L=normalize(vec2(-.62,-.78)+A*.8);
  // the silk lies in two or three folds across the slab, and the light goes from fold to fold as it moves
  float u=(dot(p,vec2(-.72,.86))+.10)*3.5+fig*3.1+(SEED-.5)*1.2+A.x*4.2-A.y*3.,w0=.5+.5*cos(u),s=1.05*pow(w0,9.)+.42*pow(w0,2.6);s*=smoothstep(.0,.16,r);
  float reach=smoothstep(1.25,.15,length(p-vec2(-.36,-.44)-A*.9)),low=1.-smoothstep(.94,1.,r);
  vec3 hue=pal(dot(p,vec2(.34,.26))+fig*.10+A.x*.45+SEED+T*.010);if(PALE>.5)hue=mix(hue,vec3(1.),LIT*.34);
  c*=PALE>.5?vec3(.97,.93,.875):vec3(.70);c*=1.-dot(o,L)*slope*-1.*(PALE>.5?.13:.34);
  c+=(PALE>.5?(hue*1.06-c)*.66:hue*.74)*s*(.30+.95*reach)*(.66+.60*b.g)*low;
  // varnish: one broad soft window across the slab
  float win=dot(p,normalize(vec2(.55,-.83)))-(A.x*.9-A.y*1.1+.10);c+=(PALE>.5?.09:.045)*smoothstep(.30,.0,abs(win))*low;
  c*=PALE>.5?mix(vec3(1.10),vec3(.86,.82,.77),smoothstep(-.8,1.1,dot(p,-L))):vec3(mix(1.14,.56,smoothstep(-.8,1.1,dot(p,-L))));
  // the bark and the lip of the slab: a rim of light towards the sun, colour on the far side
  float fc=dot(o,L);c+=bark*(mix(C4,hue,.35)*pow(clamp(fc,0.,1.),1.4)*bt*.55+hue*pow(clamp(-fc,0.,1.),3.)*bt*.20);
  c+=exp(-pow((r-.982)/.0042,2.))*(hue*.30+.10)*(.30+.70*clamp(fc,0.,1.))*(PALE>.5?.5:1.);
  c*=mix(vec3(1.),PALE>.5?vec3(.70,.60,.50):vec3(.34,.32,.42),DIM);
  // a ring that burns lights its neighbours: the ridges that face it, the fibres, the silk
  if(LIT>0.){float d=abs(r-RL),g=exp(-d*3.2)*.55+exp(-d*12.)*.9,ca=b.g*.75+.25*max(0.,(r>RL?-slope:slope))+s*.55;vec3 gl=pal(an*.318+T*.02+r*.3);if(PALE>.5)gl=mix(gl,vec3(1.),.30)*.55;c+=gl*g*ca*LIT*(1.-bark*.4);}
  c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(h1(gl_FragCoord.xy*.37+SEED)-.5)/255.;gl_FragColor=vec4(c,1.)*b.a;
}`;
// every radius of the tree, told to the shader: which tone, how far across its year, how wide that year is
const N = 2048;
function table(fam, sc, rings) {
  const d = new Uint8Array(N * 4), stand = new Set(rings.filter((k) => k.st === 'stand' || k.day || (k.ev && k.st !== 'fan')).map((k) => k.y)), put = (r0, r1, tone, st) => { const i0 = Math.max(0, Math.floor(r0 / sc.R / 1.05 * N)), i1 = Math.min(N, Math.ceil(r1 / sc.R / 1.05 * N)); for (let i = i0; i < i1; i++) { const r = (i + 0.5) / N * 1.05 * sc.R; if (r < r0 || r >= r1) continue; d.set([tone / 4 * 255, (r - r0) / (r1 - r0) * 255, Math.min(255, (r1 - r0) / sc.R / 0.25 * 255), st ? 255 : 0], i * 4); } };
  put(0, sc.r0, 0, 0); put(sc.R, sc.R * 1.06, 0, 0);
  for (let y = sc.Y0; y < sc.from; y++) put(sc.inner(y), sc.outer(y), Math.floor(y / 10) % 2 ? 1 : 0.35, 0);
  for (let y = sc.from; y <= sc.Y1; y++) put(sc.inner(y), sc.outer(y), stand.has(y) ? 3.7 : fam.tones.indexOf(toneOf(fam, y)), stand.has(y)); return d;
}
// the colours that wake in the silk of each family, before a midnight brings its own
export const SILK = { blue: ['#5C6BFF', '#A98BFF', '#6FD6FF', '#FF9FDC'], red: ['#FF8A52', '#FFC46B', '#FF6E92', '#FFB48F'], yellow: ['#FFF6CC', '#FFD25A', '#FF9F78', '#FFEFD8'], bone: ['#FFFAF2', '#FFCDB4', '#B9CEFF', '#E6C4FF'], ink: ['#D9B46E', '#7F93C6', '#F0D9A8', '#7A66B8'] };
export function plateGL(gl) {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const prog = (fr) => { const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fr)); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('plate'); const at = {}; return { pr, u: (n) => (n in at ? at[n] : (at[n] = gl.getUniformLocation(pr, n))) }; };
  const wood = prog(WOOD), light = prog(LIGHT); let cur = null; const use = (x) => { cur = x; gl.useProgram(x.pr); }, f = (n, ...x) => gl['uniform' + x.length + 'f'](cur.u(n), ...x);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.disable(gl.BLEND);
  const tex = (m) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, m], [gl.TEXTURE_MAG_FILTER, m], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); return t; };
  const tx = tex(gl.NEAREST), t1 = tex(gl.LINEAR), t2 = tex(gl.LINEAR), fb = gl.createFramebuffer(); let S = null;
  const shape = (o) => { const g = shapeOf(o.id); f('E', g.ex, g.ey); f('W1', g.a2, g.a3, g.a5); f('W2', g.p2, g.p3, g.p5); o.fam.tones.forEach((c, i) => f('C' + i, ...lin(c))); f('Z', o.half); f('OFF', ...o.off); f('PX', 2 * o.half / o.w); f("SEED", seedOf(o.id)); f("RT", o.h / o.w); f('NEAR', o.half < 0.8 ? 1 : 0); f('PALE', o.fam.key === 'bone' || o.fam.key === 'yellow' ? 1 : 0); };
  return {
    // half: how many radii from the middle of the picture to its edge; off: where that middle lies, in radii from the middle of the tree
    set({ w, h = w, id, fam, sc, rings = [], half = 1.085, off = [0, 0] }) {
      S = { w, h, id, fam, half, off }; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, table(fam, sc, rings));
      for (const t of [t1, t2]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }
      use(wood); shape(S); gl.uniform1i(cur.u('TX'), 0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h);
      [t1, t2].forEach((t, i) => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); f('BAKE', i + 1); gl.drawArrays(gl.TRIANGLES, 0, 3); }); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    draw({ A = [0, 0], t = 0, lit = 0, ring = 0, cols = null, dim = 0 } = {}) {
      use(light); shape(S); gl.viewport(0, 0, S.w, S.h); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t2); gl.uniform1i(cur.u('T1'), 0); gl.uniform1i(cur.u('T2'), 1);
      (cols || SILK[S.fam.key]).forEach((c, i) => f('G' + i, ...lin(c))); f('A', ...A); f('T', t); f('LIT', lit); f('RL', ring); f('DIM', dim); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

// The shop: one graphics context for the whole page. Ask for a tree and a picture of it comes back, kept until it is asked for in another size or another light.
// A telephone that would need long for it gets a smaller picture, and one that cannot draw it at all gets none (null), and draw.js lays its flat tones.
export const tally = {};      // what the telephone's graphics took, in milliseconds: the checks read it
export function woodshop({ canvas = () => document.createElement('canvas'), force = false, most = 1170, budget = 160 } = {}) {
  let gl = null, P = null, cv = null, set = '', rate = 0, dead = false, sure = false, late = 0; const kept = new Map();
  const open = () => {
    if (P || dead) return !!P; try { cv = canvas(); cv.width = cv.height = 96; gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl) { dead = true; return false; } cv.addEventListener('webglcontextlost', () => { P = null; dead = true; }); P = plateGL(gl); } catch { dead = true; P = null; } return !!P;
  };
  const px1 = new Uint8Array(4), now = () => performance.now();
  return function wood(o, light = {}, key = '') {
    if (!open()) return null; const half = o.half || 1.085, off = o.off || [0, 0], ask = Math.round(o.px), rat = (o.pxh || o.px) / o.px, sig = [o.id, o.fam.key, o.sc.R.toFixed(1), o.sc.from, o.rings.map((k) => k.y + k.st + (k.day ? 'd' : '') + (k.ev ? '*' : '')).join(','), half, off, rat.toFixed(3)].join('|'), name = sig + '/' + key;
    if (key && kept.has(name)) { const k = kept.get(name); if (Math.abs(ask / k.ask - 1) < 0.1) { kept.delete(name); kept.set(name, k); return k.c; } }      // a tree that shrinks a little under the finger is not cut again for every frame of it
    try {
      if (!rate) { const trial = (n) => { cv.width = cv.height = n; const t = now(); P.set({ w: n, h: n, id: o.id, fam: o.fam, sc: o.sc, rings: o.rings }); P.draw({}); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1); return now() - t; }; trial(96); const a = Math.min(trial(96), trial(96)), b = trial(320); rate = Math.max(1e-7, (b - a) / (320 * 320 - 96 * 96)); set = ''; Object.assign(tally, { small: a, mid: b, ask, guess: rate * ask * ask * rat, cuts: [] }); }      // two sizes, so that what every question to the graphics costs, however small, is not taken for the work itself
      let w = Math.min(ask, most), h = Math.round(w * rat); if (!force && rate * w * h > budget) { const k = Math.sqrt(budget / (rate * w * h)); w = Math.round(w * k); h = Math.round(h * k); if (w < Math.min(ask, most) * 0.6) return null; }      // rather the flat tones than a blurred cut
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; set = ''; } if (set !== sig + w) { P.set({ w, h, id: o.id, fam: o.fam, sc: o.sc, rings: o.rings, half, off }); set = sig + w; } const t0 = now(); P.draw(light); if (!sure || key) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1); let t = now() - t0; if (!sure && t > 1.25 * budget) { const t1 = now(); P.draw(light); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1); t = Math.min(t, now() - t1); if (t > 1.25 * budget) late = 2; } else if (t > 1.5 * budget) late += t > 3 * budget ? 2 : 1; sure = true; tally.cuts.push([w, Math.round(t), Math.round(t0)]); if (!force && late > 1) { dead = true; P = null; return null; } } if (!key) return cv;      // the small trial promised more than the telephone keeps, once at the start or twice later on: then the flat tones stay
      const c = canvas(); c.width = w; c.height = h; c.getContext('2d').drawImage(cv, 0, 0); kept.set(name, { c, ask }); if (kept.size > 10) kept.delete(kept.keys().next().value); return c;
    } catch { dead = true; P = null; return null; }
  };
}
