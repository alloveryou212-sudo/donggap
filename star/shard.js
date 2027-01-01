// 별조각: what the light of a birthday becomes once it has burst. One piece of the tree, hard and clear, with the years still running through it.
// Each pixel is a ray that goes into the piece, bends, runs on inside from wall to wall and comes out again, red, green and blue each by a way of
// its own; nothing here is a picture with a sparkle laid on it. The years are one field of rings in space, the same kind as on the page's tree, and every wall of the piece
// cuts through that field, so they go on round each edge as they do in split wood.
// Eight kinds, drawn by chance (star/aura.js), and eight different pieces: another outline, another body, another thing inside.
// No library, no model file. Where WebGL is missing, on a slow phone and for who wants no movement there are four still pictures (star/shard/*.webp) drawn by this same code.

// A piece is what is left of a block after it broke along these planes [x, y, z, distance], and no further out than the ellipsoid `e`, which wears the points down.
const cut = (...rows) => rows.map(([x, y, z, d]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, d]; });
export const PIECES = [
  // pearl: a curved flake of shell, round outside, with two clean breaks that show its layers
  { e: [1.22, 1.2, 0.58], c: [0, 0, 0], planes: cut([0.16, 0.12, 1, 0.3], [-0.95, 0.66, 0.34, 0.5], [0.5, -1, 0.42, 0.52], [1, -0.08, 0.5, 0.78], [-0.72, -0.9, 0.2, 0.9], [0.5, 0.9, 0.42, 0.98], [-0.3, 1, 0.75, 0.84]), axis: [0.25, 0.2, 1], from: [-0.62, -0.72, 0], freq: 8.5 },
  // sunset: a tall splinter, heavy at the foot and drawn out to a leaning point
  { e: [0.8, 1.34, 0.74], c: [0, 0.02, 0], planes: cut([1, 0.3, 0.28, 0.46], [-1, 0.36, 0.34, 0.42], [0.25, 0.16, 1, 0.4], [-0.35, 0.2, -1, 0.4], [0.72, 0.12, -0.8, 0.46], [-0.5, 0.05, 0.9, 0.44], [0.3, -1, 0.25, 0.92], [-0.8, -0.75, 0.2, 0.78], [0.9, 0.95, 0.3, 0.72], [0.1, -0.7, -0.8, 0.8], [0.6, -0.5, 0.65, 0.66]), axis: [0.1, 1, 0.12], from: [-0.2, 0, -0.34], freq: 10 },
  // aurora: a wide thin blade with a slanting edge
  { e: [1.16, 1.1, 0.5], c: [0, 0, 0], planes: cut([0.12, 0.08, 1, 0.26], [-0.1, -0.06, -1, 0.26], [0.62, 1, 0.22, 0.66], [-1, 0.5, 0.3, 0.72], [-0.75, -0.9, 0.25, 0.76], [1, -0.28, 0.34, 0.72], [0.3, -1, -0.3, 0.86], [-0.35, 1, -0.5, 0.84], [0.5, 0.1, 0.9, 0.42], [-0.6, 0.2, 0.85, 0.5], [0.8, 0.5, -0.7, 0.62]), axis: [0.15, 0.1, 1], from: [0.15, -1.25, 0], freq: 7 },
  // double rainbow: clear as water, many walls, and a second point grown out of its shoulder
  { e: [1.0, 1.28, 0.9], c: [0, 0, 0], planes: cut([1, 0.42, 0.3, 0.6], [-1, 0.5, 0.42, 0.58], [0.2, 0.34, 1, 0.56], [-0.3, 0.34, -1, 0.56], [0.78, 0.3, -0.75, 0.6], [-0.72, 0.1, -0.7, 0.62], [0.68, -0.05, 0.75, 0.6], [-0.62, 0.0, 0.8, 0.6], [0.5, -0.9, 0.3, 0.72], [-0.55, -0.9, 0.25, 0.72], [0.1, -0.9, -0.62, 0.72], [0.05, -0.8, 0.7, 0.74], [0.35, 1, 0.25, 0.94], [-0.5, 1, -0.1, 0.9]), axis: [0.1, 0.2, 1], from: [0, -0.78, 0], freq: 9 },
  // dew: a drop that has only just set, round nearly everywhere, with one side it was broken from
  { e: [0.84, 1.02, 0.78], c: [0, 0, 0], worn: 0.24, planes: cut([-0.9, 0.55, 0.5, 0.64], [0.85, 0.9, 0.3, 0.84], [0.3, -1, 0.3, 0.86], [0.95, -0.5, 0.45, 0.72], [0.1, 0.2, -1, 0.62]), axis: [0.2, 0.15, 1], from: [0.1, -0.2, 0], freq: 7 },
  // halo: a milky tablet with the moon's ring afloat in it
  { e: [1.04, 1.04, 0.56], c: [0, 0, 0], worn: 0.1, planes: cut([0.1, 0.1, 1, 0.34], [-0.1, 0.06, -1, 0.34], [-0.86, 0.9, 0.28, 0.78], [1, 0.22, 0.3, 0.8], [-0.7, -1, 0.3, 0.8], [0.6, -0.95, 0.25, 0.86], [0.5, 1, 0.3, 0.9]), axis: [0.05, 0.05, 1], from: [0, 0, 0], freq: 9 },
  // galaxy: a long black stone with a river of stars deep inside
  { e: [0.98, 1.34, 0.84], c: [0, 0, 0], worn: 0.05, planes: cut([1, 0.34, 0.5, 0.5], [-1, 0.16, 0.42, 0.52], [0.12, 0.3, 1, 0.46], [-0.2, 0.1, -1, 0.5], [0.86, -0.62, 0.3, 0.62], [-0.72, -0.9, 0.36, 0.72], [0.4, 1, 0.3, 0.94], [-0.95, 0.8, 0.3, 0.72], [0.2, -1, 0.5, 0.9], [0.8, 0.2, -0.8, 0.56]), axis: [0.3, 0.35, 1], from: [-0.35, -0.95, 0], freq: 9 },
  // eclipse: a black sun. Round, with a few worn breaks; what burns is not in it but behind it
  { e: [0.655, 0.655, 0.6], c: [0, 0, 0], worn: 0.10, planes: cut([0.5, 0.62, 0.9, 0.50], [-0.8, 0.2, 0.85, 0.49], [0.15, -0.9, 0.8, 0.49], [0.9, -0.35, 0.6, 0.53], [-0.45, 0.95, 0.5, 0.54], [0.1, 0.1, -1, 0.5], [-0.6, -0.7, 0.3, 0.60], [1, 0.3, -0.2, 0.61]), axis: [0, 0, 1], from: [0, 0, 0], freq: 15 },
];
const NP = 16, LOOK = [      // bend, spread of the colours, mirror, years; the night round it from below to above; what every further wall leaves of the light; how proud the years stand
  { c: [1.5, 0.02, 0.05, 0.5], e: [[0.10, 0.07, 0.16], [0.34, 0.34, 0.46]], w: [1, 1, 1], r: 0.10 }, { c: [1.5, 0.022, 0.05, 0.5], e: [[0.03, 0.008, 0.07], [0.15, 0.05, 0.09]], w: [0.72, 0.5, 0.5], r: 0.045 },
  { c: [1.46, 0.02, 0.045, 0.4], e: [[0.004, 0.01, 0.05], [0.015, 0.07, 0.10]], w: [0.55, 0.8, 0.85], r: 0.045 }, { c: [1.56, 0.05, 0.065, 0.3], e: [[0.010, 0.006, 0.04], [0.035, 0.045, 0.11]], w: [0.95, 0.95, 0.95], r: 0.045 },
  { c: [1.36, 0.016, 0.05, 0.16], e: [[0.05, 0.065, 0.09], [0.17, 0.20, 0.25]], w: [0.9, 0.97, 1], r: 0.05 }, { c: [1.34, 0.012, 0.05, 0.12], e: [[0.10, 0.12, 0.20], [0.26, 0.31, 0.44]], w: [0.6, 0.66, 0.75], r: 0.03 },
  { c: [1.55, 0.03, 0.05, 0.3], e: [[0.006, 0.005, 0.02], [0.02, 0.018, 0.06]], w: [0.2, 0.2, 0.28], r: 0.05 },
  { c: [1.5, 0, 0.045, 0], e: [[0.004, 0.004, 0.006], [0.02, 0.02, 0.028]], w: [0, 0, 0], r: 0 },
];

const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
export const FRAG = (fine = true) => `
precision highp float;
#define NP ${NP}
#define STEPS ${fine ? 9 : 5}
#define WALLS ${fine ? 4 : 3}
uniform vec2 R; uniform mat3 M; uniform float T, G, Q; uniform vec4 P[NP]; uniform vec3 E, U, O; uniform float Y, K, RL, WN; uniform vec4 C; uniform vec3 E0, E1, WT; uniform sampler2D TX; uniform vec2 INK; uniform vec3 TU, TV, TN;      // K: which of the four. C: how much it bends, how far it spreads the colours, how much it mirrors, how bright the years are
const float FAR = 1e4;
float h1(float n){ return fract(sin(n * 91.345) * 47453.5453); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float n = dot(i, vec3(1., 57., 113.));
  return mix(mix(mix(h1(n),h1(n+1.),f.x),mix(h1(n+57.),h1(n+58.),f.x),f.y),mix(mix(h1(n+113.),h1(n+114.),f.x),mix(h1(n+170.),h1(n+171.),f.x),f.y),f.z); }
vec3 hue(float x){ return .5 + .5*cos(6.28318*(x + vec3(0., .33, .67))); }
// two bows round the heart: the inner one red outside, the outer one the other way round, and the dark band between them
vec3 spec(float x){ vec3 c = clamp(abs(fract(.02 + .78*x + vec3(0., .667, .333))*6. - 3.) - 1., 0., 1.); return pow(c*c*(3. - 2.*c), vec3(1.15)) * vec3(1.05,.82,1.1); }
vec3 bow(float r){ float a = (r - .30)/.46, b = (r - .90)/.44; return spec(1. - a)*smoothstep(0.,.12,a)*smoothstep(1.,.88,a)*1.25 + spec(b)*smoothstep(0.,.12,b)*smoothstep(1.,.86,b)*.8; }
vec3 wide(float x){ vec3 c = clamp(abs(fract(-.015 + .80*x + vec3(0., .667, .333))*6. - 3.) - 1., 0., 1.); c = c*c*(3. - 2.*c); return c*vec3(1.35,.80,1.15) + vec3(.18,0.,0.)*smoothstep(.24,.0,x); }
vec3 crisp(float r){ float a = (r - .48)/.33, b = (r - .98)/.28; return wide(1. - a)*smoothstep(0.,.10,a)*smoothstep(1.,.94,a)*1.12 + wide(b)*smoothstep(0.,.06,b)*smoothstep(1.,.88,b)*.74; }
// the room the piece hangs in: night, one large window, a long lamp at the side, a warm one low behind
float box(vec3 d, vec3 c, vec3 u, vec2 s, float b){ float z = dot(d, c); if (z < .05) return 0.; vec3 v = normalize(cross(c, u)), w = cross(v, c); vec2 q = abs(vec2(dot(d, v), dot(d, w)) / z) - s; return smoothstep(b, -b, max(q.x, q.y)); }
vec3 env(vec3 d){
  float up = .5 + .5*d.y;
  vec3 c = mix(E0, E1, up);
  c += vec3(1.,.98,.95) * (1.2 + 3.*smoothstep(.0,1.,dot(d, normalize(vec3(-.75,.62,.3))))) * box(d, normalize(vec3(-.55,.75,.5)), vec3(0.,1.,0.), vec2(.34,.42), .16);
  c += vec3(.72,.84,1.) * (.7 + 1.9*up) * box(d, normalize(vec3(.95,.15,.25)), vec3(0.,1.,0.), vec2(.13,.9), .07);
  c += vec3(1.,.72,.5) * 1.25 * box(d, normalize(vec3(.3,-.6,-.75)), vec3(0.,1.,0.), vec2(.6,.22), .16);
  c += vec3(.8,.85,1.) * 1.5 * box(d, normalize(vec3(-.5,.25,-.85)), vec3(0.,1.,0.), vec2(.3,.34), .12);
  return c;
}
// in and out of the piece: every plane, then the ellipsoid
void hull(vec3 o, vec3 d, out float tn, out float tf, out vec3 nn, out vec3 nf){
  tn = -FAR; tf = FAR; nn = nf = vec3(0.,0.,1.);
  for (int i = 0; i < NP; i++) { vec4 p = P[i]; float dn = dot(p.xyz, d), h = p.w - dot(p.xyz, o); if (abs(dn) < 1e-5) { if (h < 0.) tn = FAR; continue; } float t = h / dn; if (dn < 0.) { if (t > tn) { tn = t; nn = p.xyz; } } else if (t < tf) { tf = t; nf = p.xyz; } }
  vec3 oe = o / E, de = d / E; float a = dot(de, de), b = dot(oe, de), c = dot(oe, oe) - 1., q = b*b - a*c; if (q < 0.) { tn = FAR; return; } q = sqrt(q); float t0 = (-b - q)/a, t1 = (-b + q)/a;
  if (t0 > tn) { tn = t0; nn = normalize((o + d*t0)/(E*E)); } if (t1 < tf) { tf = t1; nf = normalize((o + d*t1)/(E*E)); }
}
// edges are worn: close to a neighbouring wall the surface already leans over to it
vec3 worn(vec3 p, vec3 n, float w){ vec3 s = n; for (int i = 0; i < NP; i++) { float g = P[i].w - dot(P[i].xyz, p); if (g < w && dot(P[i].xyz, n) < .999) s += P[i].xyz * .8 * (1. - clamp(g/w, 0., 1.)); } return normalize(s); }
// the years: how far a place is from the heart of the tree, counted in rings
float year(vec3 p){ vec3 q = p - O; float r = length(q - U*dot(q, U)); return (r + .05*n3(p*2.3) + .018*n3(p*7.)) * Y; }
// one fine line where a year ends; some years are wider than others, and one of them is lit: the year of whoever's day it was
vec2 rings(vec3 p, float soft){ float y = year(p), k = floor(y), f = y - k, w = .1 + soft; float at = .5 + .28*(h1(k) - .5), a = exp(-pow((f - at)/w, 2.)); return vec2(a * (.35 + .65*h1(k + 7.)), k == 5. ? exp(-pow((f - at)/(w*1.7), 2.)) : 0.); }
vec3 RING(vec3 p){
  if (K < .5) return vec3(.85,.62,.72); if (K < 1.5) return vec3(1.,.66,.34); if (K < 2.5) return mix(vec3(.30,1.,.66), vec3(.72,.52,1.), smoothstep(-.35,.75,p.y));
  if (K > 3.5) return K < 4.5 ? vec3(.62,.88,1.) : K < 5.5 ? vec3(1.,.94,.80) : K < 6.5 ? vec3(.62,.60,1.) : vec3(1.,.74,.42);
  vec3 q = p - O; float r = length(q - U*dot(q, U)); return bow(r) + vec3(.07,.08,.11);
}
float stars(vec3 o, vec3 d, float t1, out vec3 tint){ float s = 0.; tint = vec3(0.); for (int i = 0; i < 7; i++) { float z = -.42 + .14*float(i), t = (z - o.z)/d.z; if (t < 0. || t > t1) continue; vec3 p = o + d*t; vec2 g = (p.xy + float(i)*.37)*9., c = floor(g); float h = h1(dot(c, vec2(17.3, 91.7)) + float(i)*7.1);
    float band = exp(-pow(dot(p, vec3(.60,-.74,.30)) + .16*sin(p.y*2.3 + 1.), 2.)*7.); if (h > .36 + .5*(1. - band)) { vec2 q = fract(g) - .5 - .32*(vec2(h1(h*71.), h1(h*133.)) - .5)*2.; float b = pow(h1(h*311.), 4.), r = .05 + .09*b, v = exp(-dot(q, q)/(r*r)) * (.5 + 2.6*b); v += b*.5*(exp(-abs(q.x)*34. - abs(q.y)*7.) + exp(-abs(q.y)*34. - abs(q.x)*7.)); s += v; tint += v*mix(vec3(.72,.82,1.), vec3(1.,.80,.72), h1(h*517.)); } } return s; }
// what shines and what darkens inside, gathered along the way from one wall to the next
void inside(vec3 a, vec3 b, inout vec3 tr, inout vec3 sum, float w){
  vec3 s = (b - a) / float(STEPS); float l = length(s);
  for (int i = 0; i < STEPS; i++) { vec3 p = a + s*(float(i) + .5), em = vec3(0.), ab = vec3(0.);
    if (K < 1.5) { float y = clamp(.5 + .42*p.y + .1*p.x, 0., 1.); vec3 c = mix(mix(vec3(.20,.07,.78), vec3(.96,.16,.56), smoothstep(.0,.48,y)), vec3(1.,.60,.07), smoothstep(.40,.86,y));
    ab = (1.04 - c) * 1.9; float sun = exp(-dot(p - vec3(.02,-.12,0.), p - vec3(.02,-.12,0.)) * 5.5); em = c * c * (.20 + 1.25*sun) + vec3(1.,.42,.16)*sun*.55; }
    else if (K < 2.5) { ab = vec3(1.25,.70,.42); float x = p.x + .22*sin(p.y*2.1 + .5*T + 2.*p.z) + .1*sin(p.y*5. - .3*T), v = pow(.5 + .5*sin(x*7.5 + 2.2*n3(vec3(p.x*2., p.y*.7, .1*T))), 3.), hgt = clamp(.5 + .55*p.y, 0., 1.);
    em = mix(vec3(.10,1.,.58), mix(vec3(.16,.62,1.), vec3(.86,.22,1.), smoothstep(.5,.85,hgt)), smoothstep(.2,.62,hgt)) * v * (1.5*smoothstep(-.02,.22,hgt)*(1.15 - .35*hgt)); em += vec3(.004,.035,.06); }
    else if (K > 5.5) { float d = dot(p, vec3(.60,-.74,.30)) + .16*sin(p.y*2.3 + 1.) + .10*(n3(p*3.1) - .5), f = .55*n3(p*3.4 + 5.) + .3*n3(p*7.3) + .15*n3(p*15.); ab = vec3(2.3,2.4,1.9);
      vec3 c = mix(mix(vec3(.16,.22,1.), vec3(.78,.26,1.), smoothstep(-.5,.45,p.y + .5*(f - .5))), vec3(1.,.72,.66), smoothstep(.52,.8,f)); em = c * exp(-d*d*34.) * smoothstep(.36,.78,f) * 5.4 + vec3(1.,.86,.9)*exp(-d*d*150.)*smoothstep(.46,.74,f)*2.6 + vec3(.006,.006,.03); }
    else if (K > 4.5) { float q = length(p - U*dot(p, U)), z = dot(p, U); ab = vec3(1.5,1.28,1.0); em = vec3(.50,.60,.86)*(.95 + .5*p.y) + vec3(1.,.90,.70)*exp(-pow((q - .56)/.055, 2.))*exp(-z*z*26.)*5.5 + vec3(.95,.90,1.)*exp(-pow((q - .56)/.17, 2.))*exp(-z*z*12.)*.9 + vec3(1.,.96,.88)*exp(-q*q*34.)*exp(-z*z*20.)*4.; em *= mix(vec3(1.), vec3(.72,.80,1.06), smoothstep(.56,.2,q)*(1. - exp(-q*q*20.))*.6); }
    else if (K > 3.5) { ab = vec3(.30,.10,.05); em = vec3(.018,.026,.034) + vec3(.55,.85,1.)*exp(-dot(p - vec3(.20,-.52,.1), p - vec3(.20,-.52,.1))*9.)*.9; }
    else { ab = vec3(.22,.20,.14); vec3 q = p - O; em = bow(length(q - U*dot(q, U))) * .25 * exp(-p.z*p.z*9.) + vec3(.01,.012,.028); }
    sum += tr * em * l * w; tr *= exp(-ab * l); }
}
float fres(float c, float f0){ return f0 + (1. - f0)*pow(1. - clamp(c, 0., 1.), 5.); }
// the name cut into the piece. It lies a little under the front of it and bends with the years (TX: red the letters, green the breath of light round them).
// INK.x: is anything cut; INK.y: 1 where the piece stands still, so all of it is lit. Else it is faint, and the light runs over it as the piece turns.
void cutIn(vec3 p, vec3 d, vec3 n, vec3 front, inout vec3 col){ if (INK.x < .5) return; float on = smoothstep(.12, .5, dot(n, TN)); if (on <= 0.) return;
  vec3 w = p + refract(d, n, .72)*(K > 5.5 ? .012 : .045); vec2 q = vec2(dot(w, TU), dot(w, TV)), t = q*.5 + .5, e = vec2(.0032, 0.); vec4 m = texture2D(TX, t); vec2 g = vec2(texture2D(TX, t + e.xy).r - texture2D(TX, t - e.xy).r, texture2D(TX, t + e.yx).r - texture2D(TX, t - e.yx).r);
  float at = front.x*2.1 + .12, run = exp(-pow((q.x + .25*q.y - at)/.34, 2.)), lit = max(run, INK.y*.7), side = dot(g, vec2(-.55,.84)), lip = max(side, 0.), wall = max(-side, 0.);      // a groove: the side towards the light is in shadow, the far lip catches it
  if (K < .5 || (K > 3.5 && K < 5.5)) { vec3 dye = K < .5 ? vec3(.24,.06,.12) : K < 4.5 ? vec3(.03,.13,.27) : vec3(.05,.08,.30); col = mix(col, col*dye, clamp(m.r*.92 + wall*.5, 0., 1.)*on); col += (vec3(1.,.98,.94)*lip*(.45 + .5*lit) + vec3(1.,.78,.42)*m.r*run*.40)*on; }
  else { vec3 ink = K < 1.5 ? vec3(1.,.92,.70) : K < 2.5 ? vec3(.86,1.,.94) : K < 3.5 ? vec3(1.,.99,.95) : K < 6.5 ? vec3(.88,.90,1.) : vec3(1.,.82,.52); col *= 1. - clamp((K > 5.5 && K < 6.5 ? 1.25 : .50)*m.g + .8*wall, 0., .92)*on; col += ink*(m.r*(.30 + 1.05*lit) + m.g*.10*lit + lip*(.25 + .45*lit))*on; } }
// what burns behind the black sun: years again, rings of fire this time, one outside the other, longer in some directions than in others. s: the one point on its rim where the light breaks through
vec4 crown(vec2 v, float r0, vec3 s){ float r = length(v), x = max(0., (r - r0)/(1. - r0)); vec3 a = vec3(v/max(r, .001), 0.);
  float th = dot(a.xy, normalize(vec2(.86,.50))), wing = pow(abs(th), 3.), f1 = n3(a*2.2 + vec3(4.,1.,.05*T)), f2 = n3(a*8. + vec3(0.,7.,r*1.2 - .07*T)), f3 = n3(a*30. + vec3(3.,1.,r*2.)), far = .17 + .50*wing + .40*f1*f1*f1;
  float y = pow(x, .72)*6.2 + 1.25*(f1 - .5) + .16*(n3(a*5.) - .5), k = floor(y), f = y - k, line = exp(-pow((f - .5)/.20, 2.))*(.35 + .65*h1(k + 11.)), body = exp(-x/far);
  vec3 c = vec3(1.,.95,.86)*exp(-x*30.)*3.4 + vec3(1.,.36,.40)*exp(-x*75.)*1.4 + mix(vec3(1.,.93,.74), mix(vec3(1.,.70,.34), vec3(.80,.52,1.), smoothstep(.4,.95,x)), smoothstep(.02,.5,x))*body*(.16 + .6*f2*f3 + 1.9*line*(.45 + .7*f2));
  float h = length(s.xy); vec2 q = v - s.xy/max(h, .001)*(r0 + .012), t = vec2(dot(q, s.xy), dot(q, vec2(-s.y, s.x)))/max(h, .001); float on = .35 + .65*smoothstep(.5,.95,h), e = dot(q, q);
  c += on*(vec3(1.,.98,.94)*(exp(-e*190.)*16. + exp(-e*26.)*1.7 + 2.4*exp(-abs(t.x)*64. - abs(t.y)*5.4) + 2.4*exp(-abs(t.y)*64. - abs(t.x)*4.6)) + vec3(1.,.72,.46)*exp(-e*12.)*.42);
  float end = smoothstep(1., .76, r); c *= end; return vec4(c, .62*exp(-x*2.6)*end); }
vec3 tone(vec3 c){ c *= 1.02; return pow(clamp((c*(2.51*c + .03))/(c*(2.43*c + .59) + .14), 0., 1.), vec3(1./2.2)); }
void main(){
  vec2 uv = (gl_FragCoord.xy*2. - R)/min(R.x, R.y); vec3 o = vec3(uv*.18, 5.2), d = normalize(vec3(uv*1.3, 0.) - o); mat3 W = M; vec3 ov = o, dv = d; o = W*o; d = W*d;
  float tn, tf; vec3 nn, nf; hull(o, d, tn, tf, nn, nf); float px = 2.7/min(R.x, R.y);
  vec4 fire = vec4(0.); vec2 spot = vec2(9.); float lit = 0.; if (K > 6.5) { vec3 s = normalize(vec3(.66,.74,.14)); s = vec3(dot(W[0], s), dot(W[1], s), dot(W[2], s)); spot = s.xy/max(length(s.xy), .001)*.517; lit = .35 + .65*smoothstep(.5,.95,length(s.xy)); fire = crown(uv, .505, s); vec3 c = tone(fire.rgb*Q*Q); fire = vec4(c, max(max(c.r, max(c.g, c.b)), fire.a*Q)); if (tf <= tn) { gl_FragColor = fire*G; return; } }
  if (tf <= tn) { gl_FragColor = vec4(0.); return; }
  float cover = smoothstep(0., px*2.4, tf - tn);
  vec3 p = o + d*tn, flat_ = nn, n = worn(p, nn, WN); vec2 rg = rings(p, px*Y*1.2); vec3 col;
  // on a break the years stand a little proud of each other and catch the light
  vec3 g = p - O; g = normalize(g - U*dot(g, U)); n = normalize(n + g * (rg.x - .4) * RL); if (dot(n, d) > -.02) n = normalize(n - d*(dot(n, d) + .03));
  vec3 rf = reflect(d, n); float ca = -dot(n, d);
  // light from the room is told in the room's own directions, so it stays while the piece turns
  mat3 B = mat3(W[0][0], W[1][0], W[2][0], W[0][1], W[1][1], W[2][1], W[0][2], W[1][2], W[2][2]);
  if (K > 6.5) { float edge = pow(1. - ca, 2.5); vec3 m = env(B*rf); col = m*(fres(ca, .05)*.55 + .012) + vec3(.006,.006,.010) + vec3(1.,.74,.52)*edge*edge*.7; cutIn(p, d, flat_, B*TN, col); col = tone(col)*smoothstep(0.,.5,Q); vec2 q2 = uv - spot; float e2 = dot(q2, q2); col += vec3(1.,.97,.92)*(exp(-e2*210.)*1.6 + exp(-e2*30.)*.34)*Q*lit; gl_FragColor = mix(fire, vec4(min(col, 1.), 1.), cover*smoothstep(0.,.3,Q))*G; return; }
  if (K < .5) { vec3 und = vec3(n3(p*2.1 + 3.), n3(p*2.1 + 11.), n3(p*2.1 + 27.)) - .5; n = normalize(n + und*.62); rf = reflect(d, n); ca = clamp(-dot(n, d), 0., 1.); vec3 wn = B*n, key = normalize(vec3(-.55,.75,.6)); float df = clamp(.5 + .5*dot(wn, key), 0., 1.), yr = year(p), film = 1.15*ca + .07*yr + .22*n3(p*1.7);
  vec3 nacre = mix(vec3(.96,.86,.84), hue(film*1.5)*.72 + .26, .46 + .4*pow(1. - ca, 1.2)), deep = mix(vec3(.58,.36,.62), vec3(1.), smoothstep(.1,.95,df)); float lay = rg.x;
  float soul = exp(-dot(p - vec3(.05,-.05,.02), p - vec3(.05,-.05,.02))*1.5); col = nacre * deep * (.20 + .62*df*df) + mix(vec3(1.,.66,.62), hue(film*1.5 + .1), .35) * (.10 + .34*soul) * (.45 + .55*ca); col *= 1. - .34*lay*vec3(.45,.8,.55); col += nacre * nacre * .20 * pow(1. - ca, 1.5); col += vec3(1.,.72,.42)*rg.y*.75;
  float depth = clamp((tf - tn)*1.1, 0., 1.); col += vec3(1.,.72,.66) * (1. - depth) * .16;
  vec3 mr = env(B*rf); col += mr / (1. + .25*mr) * mix(vec3(1.), nacre, .5) * fres(ca, .09) * 1.3; vec3 hv = normalize(key - dv); col += vec3(1.) * pow(max(dot(wn, hv), 0.), 90.) * 1.3 + vec3(1.,.95,.92) * pow(max(dot(wn, hv), 0.), 14.) * .22;
  col += hue(film*2. + .2)*pow(max(dot(wn, hv), 0.), 7.)*.20;
  } else { float ior = C.x, sp = C.y, F0 = C.z, F = fres(ca, F0); col = env(B*rf)*F;
  vec3 got = vec3(0.), glow = vec3(0.);
  for (int c = 0; c < 3; c++) { vec3 mask = c == 0 ? vec3(1.,0.,0.) : c == 1 ? vec3(0.,1.,0.) : vec3(0.,0.,1.); float e = 1./(ior + sp*(float(c) - 1.)); vec3 r = refract(d, n, e), q = p - flat_*.002, tr = vec3(1.); float w = 1.;
    for (int k = 0; k < WALLS; k++) { float a, b; vec3 na, nb; hull(q, r, a, b, na, nb); b = max(b, 0.); vec3 z = q + r*b; if (k < 2) inside(q, z, tr, glow, c == 1 ? w : 0.); else tr *= WT;
      // the years, drawn on the wall the ray has come to
      vec2 rr = rings(z, px*Y*(1.2 + float(k))); vec3 line = RING(z)*rr.x*C.w + vec3(1.,.82,.5)*rr.y*1.5; got += mask * line * tr * w * (k == 0 ? 1. : .4);
      vec3 m = k == 0 ? worn(z, nb, WN*.7) : nb; vec3 gg = z - O; gg = normalize(gg - U*dot(gg, U)); m = normalize(m + gg*(rr.x - .4)*.05); if (dot(m, r) < .02) m = nb;
      vec3 outw = refract(r, -m, 1./e); float fo = 1.; if (dot(outw, outw) > .01) { fo = fres(dot(outw, m), F0); got += mask * env(B*outw) * tr * w * (1. - fo); }
      w *= fo; if (w < .03) break; r = reflect(r, -m); q = z - nb*.002; }
    got += mask * env(B*r) * tr * w * .5;
    if (K > 2.5 && K < 3.5) { vec3 r0 = refract(d, n, e); float h = -dot(p, U)/dot(r0, U); vec3 s = p + r0*h; float a, b; vec3 na, nb; hull(p - flat_*.002, r0, a, b, na, nb); if (h > 0. && h < b) { vec3 v = s - O; float q = length(v - U*dot(v, U)), m = smoothstep(.0,.3,q)*smoothstep(-.34,.02,v.y); vec3 bw = crisp(q); float k = clamp(max(bw.r, max(bw.g, bw.b)), 0., 1.)*m; got = got*(1. - mask*k*.72) + mask*bw*m*1.25; } } }
  if (K > 5.5) { vec3 r0 = refract(d, n, 1./ior), tint; float a, b; vec3 na, nb; hull(p - flat_*.002, r0, a, b, na, nb); stars(p, r0, max(b, 0.), tint); got = got*.34 + tint*1.5; col *= .5; }
  if (K > 4.5 && K < 5.5) got *= .55;
  col += (got + glow) * (1. - F); col += RING(p) * rg.x * .05 + vec3(1.,.8,.5)*rg.y*.12; }
  // edges catch a hair of light
  float ed = 1. - dot(n, flat_); col += vec3(1.)*smoothstep(.02,.2,ed)*.10; if (K > 5.5) col *= .12 + .88*smoothstep(.02, .5, max(col.r, max(col.g, col.b))); if (K > 5.5) col = max(mix(vec3(dot(col, vec3(.3,.55,.15))), col, 1.75), 0.); if (K > 5.5) col += mix(vec3(.34,.38,1.), vec3(.9,.5,1.), .5 + .5*p.y) * (pow(1. - ca, 3.)*.7 + .006); if (K > 4.5 && K < 5.5) col += vec3(.75,.85,1.)*pow(1. - ca, 2.)*.28;
  cutIn(p, d, flat_, B*TN, col);
  // while it sets, it is light first and gets its body afterwards
  float q = 1. - Q; col = col*(1. + 2.2*q) + (RING(p)*.5 + vec3(.35)) * q * (.35 + 1.2*pow(1. - ca, 1.4)); col = tone(col);
  gl_FragColor = vec4(col, 1.) * cover * G;
}`;

// Where on each piece the name is cut: round which point (null: the heart its own years go round), at what radius, how far along, how long and how high it may be, and where the date stands: under it (0) or across from it, as on a coin (1)
const PLACE = [[null, 1.02, 0.56, 0.86, 0.17, 0], [[0, -1.3], 1.12, 0, 0.62, 0.15, 0], [null, 1.3, -0.04, 1.02, 0.17, 0], [null, 0.83, 0, 0.92, 0.155, 0], [null, 0.36, 0, 0.98, 0.17, 1], [null, 0.33, 0, 0.96, 0.17, 1], [[-0.1, -1.25], 1.065, 0.03, 0.8, 0.17, 0], [null, 0.315, 0, 0.9, 0.165, 1]];
const SEGS = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null, each = (t) => (SEGS ? [...SEGS.segment(t)].map((x) => x.segment) : Array.from(t));
// What is cut into piece k, as white lines on an empty square of side S. Thin, with air between the letters, as inside a ring; a sign in colours (an emoji) becomes its shape. e: { name, sub, font }; mk(w, h) gives an empty canvas
function lines(S, k, e, mk) {
  const cv = mk(S, S), ctx = cv.getContext('2d'), [at, rad, along, W, H, coin] = PLACE[k], f = turn(...POSE[k]), O = PIECES[k].from, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], u = S / 2, c = at || [dot(O, f.slice(0, 3)), dot(O, f.slice(3, 6))], cx = (1 + c[0]) * u, cy = (1 - c[1]) * u, AIR = 0.1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.fillStyle = ctx.strokeStyle = '#FFF';
  const set = (px) => { ctx.font = `500 ${px}px ${e.font}`; }, wide = (t, px, air) => { set(px); return each(t).reduce((a, x) => a + ctx.measureText(x).width + px * air, -px * air); };
  // one line along the years: at radius r, its middle at the angle a. under: along the lower side, still to be read from left to right
  const line = (t, r, a, px, air, under, how) => { set(px); const all = wide(t, px, air); let q = (under ? 1 : -1) * all / 2 / r; for (const x of each(t)) { const m = ctx.measureText(x).width, go = (m / 2) / r, s = under ? -1 : 1; q += s * go; ctx.save(); ctx.translate(cx, cy); ctx.rotate(a + q); ctx.translate(0, under ? r : -r); how(x, px); ctx.restore(); q += s * (go + px * air / r); } };
  let px = H * u, rows = [e.name.trim()]; const need = wide(rows[0], px, AIR), room = W * u, tight = coin ? 1.5 : 1.1;      // a second line lies further in, where the same words take a wider bend
  if (need > room) { const one = px * room / need, parts = rows[0].split(' '); let best = null; for (let i = 1; i < parts.length; i++) { const two = [parts.slice(0, i).join(' '), parts.slice(i).join(' ')], q = Math.min(px * 0.8, px * room / Math.max(wide(two[0], px, AIR), wide(two[1], px, AIR) * tight)); if (!best || q > best[0]) best = [q, two]; } if (best && best[0] > one * 1.12) { [px, rows] = best; } else px = one; }
  const r0 = rad * u + (rows.length === 2 ? px * 0.55 : 0), sub = Math.max(H * u * 0.46, S * 0.027), all = (how) => { rows.forEach((t, i) => line(t, r0 - i * px * 1.22, along, px, AIR, false, how)); if (e.sub) { if (coin) line(e.sub, rad * u + sub * 0.72, 0, sub, 0.14, true, how); else line(e.sub, r0 - (rows.length - 1) * px * 1.22 - px * 0.34 - sub * 1.1, along, sub, 0.14, false, how); } };
  all((x) => ctx.fillText(x, 0, 0)); ctx.globalCompositeOperation = 'destination-out'; all((x, q) => { if (q > H * u * 0.6) { ctx.lineWidth = q * 0.022; ctx.strokeText(x, 0, 0); } });      // drawn finer than the letters of the page
  return cv;
}
const inked = (m, col, mk) => { const c = mk(m.width, m.height), x = c.getContext('2d'); x.drawImage(m, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; };
// for the live piece: red the lines, green the breath round them, on black
export function engrave(S, k, e, mk) { const m = lines(S, k, e, mk), c = mk(S, S), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.globalCompositeOperation = 'lighter'; x.drawImage(inked(m, '#F00', mk), 0, 0); x.shadowColor = '#0F0'; x.shadowBlur = S * 0.02; x.drawImage(inked(m, '#0F0', mk), 0, 0); return c; }
// and for a picture of it: the still piece `img` with the same lines cut in, on a square of side S
export function carved(img, S, k, e, mk) {
  const c = mk(S, S), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, S, S); if (!e || !e.name) return c; const m = lines(S, k, e, mk), z = S / 1.2, o = (S - z) / 2, d = S / 640, pale = k === 0 || k === 4 || k === 5;
  const lay = (col, dx, dy, al) => { x.globalAlpha = al; x.drawImage(inked(m, col, mk), o + dx * d, o + dy * d, z, z); }; if (k === 6) for (let i = 0; i < 24; i++) lay('#1E0E42', (i % 2 ? 4 : 9) * Math.cos(i * 0.262), (i % 2 ? 4 : 9) * Math.sin(i * 0.262), 0.085);      // the cloud behind it is as bright as the letters: a breath of night round them
  lay('#05060F', -0.9, -1.1, 0.55); lay('#FFFFFF', 0.9, 1.1, pale ? 0.9 : 0.35); lay(['#8E4B5C', '#FFF1CF', '#E6FFF4', '#FFFFFF', '#27506F', '#4A57A0', '#F0F0FF', '#FFDFA8'][k], 0, 0, pale ? 0.86 : 0.94); x.globalAlpha = 1; return c;
}
const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
// how it lies in the hand at first, and how it turns: y round the upright, x towards the eye
export const POSE = [[0.42, 0.06], [0.35, 0.08], [0.02, -0.12], [0.16, 0.04], [0.25, 0.05], [0.28, 0.14], [-0.6, -0.2], [0, 0]];
export const turn = (ry, rx, rz = 0) => { const [a, b, c, d, e, f] = [Math.cos(ry), Math.sin(ry), Math.cos(rx), Math.sin(rx), Math.cos(rz), Math.sin(rz)];
  const Y = [a, 0, -b, 0, 1, 0, b, 0, a], X = [1, 0, 0, 0, c, d, 0, -d, c], Z = [e, f, 0, -f, e, 0, 0, 0, 1], mul = (A, B) => { const o = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) o.push(A[i] * B[j * 3] + A[3 + i] * B[j * 3 + 1] + A[6 + i] * B[j * 3 + 2]); return o; }; return mul(Y, mul(X, Z)); };
// One program draws all four, so it can be made ready while the finger still rests and nobody knows yet which one comes.
// gl: a WebGL context. Gives back { ready(), kind(k), draw({ w, h, rot, t, body, show }) }; ready() is null while it is being made, then true, or false where it does not come to life
export function shardGL(gl, fine = true) {
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, pr = gl.createProgram(), side = gl.getExtension('KHR_parallel_shader_compile');
  const vs = make(gl.VERTEX_SHADER, VERT), fs = make(gl.FRAGMENT_SHADER, FRAG(fine)); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  let ok = null, u = null, now = -1, asked = 0; const names = ['R', 'M', 'T', 'G', 'Q', 'P[0]', 'E', 'U', 'O', 'Y', 'K', 'C', 'E0', 'E1', 'WT', 'RL', 'WN', 'TX', 'INK', 'TU', 'TV', 'TN'];
  const ready = (must = false) => {
    if (ok != null) return ok; if (!must && side && !gl.getProgramParameter(pr, side.COMPLETION_STATUS_KHR) && asked++ < 400) return null; ok = !!gl.getProgramParameter(pr, gl.LINK_STATUS); if (!ok) return ok;
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0);
    u = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(pr, n)])); return ok;
  };
  const kind = (k) => { if (!ready(true) || now === k) return; now = k; const p = PIECES[k], l = LOOK[k], pl = []; for (let i = 0; i < NP; i++) pl.push(...(p.planes[i] || [0, 1, 0, 50]));
    gl.uniform4fv(u['P[0]'], new Float32Array(pl)); gl.uniform3fv(u.E, p.e); gl.uniform3fv(u.U, norm(p.axis)); gl.uniform3fv(u.O, p.from); gl.uniform1f(u.Y, p.freq); gl.uniform1f(u.K, k); gl.uniform4fv(u.C, l.c); gl.uniform3fv(u.E0, l.e[0]); gl.uniform3fv(u.E1, l.e[1]); gl.uniform3fv(u.WT, l.w); gl.uniform1f(u.RL, l.r); gl.uniform1f(u.WN, p.worn || 0.05); const f = turn(...POSE[k]); gl.uniform3fv(u.TU, f.slice(0, 3)); gl.uniform3fv(u.TV, f.slice(3, 6)); gl.uniform3fv(u.TN, f.slice(6)); };
  // the name: a square picture of it (a canvas, or plain bytes with its side), or null for none
  let tex = null, cutNow = false; const name = (src, side) => { if (!ready(true)) return; cutNow = !!src; if (!src) return; if (!tex) tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); if (side) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, side, side, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.uniform1i(u.TX, 0); };
  const draw = ({ w, h, rot, t = 0, body = 1, show = 1, still = 0 }) => { gl.uniform2f(u.INK, cutNow ? 1 : 0, still); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(u.R, w, h); gl.uniformMatrix3fv(u.M, false, new Float32Array(rot)); gl.uniform1f(u.T, t); gl.uniform1f(u.G, show); gl.uniform1f(u.Q, body); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  // A processor that imitates a graphics card draws this too, but far too slowly. Some browsers say so and some do not, so it is measured: a small piece, drawn and read back
  const quick = () => { const info = gl.getExtension('WEBGL_debug_renderer_info'), name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''; if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return false; const px = new Uint8Array(4), c = gl.canvas, [w, h] = [c.width, c.height]; c.width = c.height = 256; kind(3); const t = []; for (let i = 0; i < 4; i++) { const a = performance.now(); draw({ w: 256, h: 256, rot: turn(i, 0.2), t: 1 }); gl.readPixels(128, 128, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a); } gl.clear(gl.COLOR_BUFFER_BIT); c.width = w; c.height = h; return Math.min(...t) < 24; };
  return { ready, kind, name, draw, quick, why: () => gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(pr) };
}

// A piece in its place on the page: the canvas `cv` is drawn live where the device can. Where it cannot, where the graphics are only imitated by the processor, where drawing
// falls behind, or where somebody has asked for less movement, the picture `img` beside it stands there in its stead (data-show on `box`: 'live' | 'still' | '').
// show(k, form, e): which one, how far it has set, 0..1, and what is cut into it { name, sub, font, v }; hide(); push(v): a turn from outside. soft: take imitated graphics too (the tests and the film)
export const STILL = ['pearl', 'sunset', 'aurora', 'rainbow', 'dew', 'halo', 'galaxy', 'eclipse'];
export function mountShard(box, cv, img, { at, quiet = false, soft = false, on = () => {} }) {
  let words = null, told = '', held = ''; const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, sign = () => (words ? [kind, words.name, words.sub, words.v].join('|') : '');
  let gl = null, S = null, kind = null, form = 1, yaw = 0, pitch = 0, vy = 0, vx = 0, id = null, lx = 0, ly = 0, raf = 0, last = 0, k = 1, slow = 14, rest = 0; const t0 = performance.now();
  if (!quiet) { try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: !soft }); S = gl && shardGL(gl, !soft); } catch { S = null; } }
  const set = (v) => { if (box.dataset.show !== v) { box.dataset.show = v; on(v); } }, fall = () => { S = null; if (raf) cancelAnimationFrame(raf); raf = 0; if (kind != null) still(); }, still = () => { const src = at(kind), s = sign(); if (held !== kind + s) { held = kind + s; img.src = src; if (words) { const k = kind, e = words, i = new Image(); i.onload = () => { if (held === k + s) { try { img.src = carved(i, 640, k, e, mk).toDataURL('image/png'); } catch { /* the piece alone */ } } }; i.src = src; } } img.style.opacity = form; set('still'); };      // the picture, with the same name cut into it
  const paint = (now) => { const w = Math.max(40, Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1) * k)); if (cv.width !== w) cv.width = cv.height = w; const t = (now - t0) / 1000, q = 1 - Math.pow(1 - form, 3), sway = id == null ? Math.sin(t * 0.55) * 0.34 : 0; if (id == null) rest += (sway - rest) * 0.03; const [ry, rx] = POSE[kind]; S.kind(kind); if (told !== sign()) { told = sign(); S.name(words ? engrave(1024, kind, words, mk) : null); }
    S.draw({ w, h: w, rot: turn(ry + yaw + rest + (1 - q) * 4.2, rx + pitch + Math.sin(t * 0.4) * 0.05), t, body: Math.min(1, Math.max(0, form * 1.7 - 0.7)), show: Math.min(1, form * 3) }); set('live'); };
  if (S && !soft) { const wait = () => { if (!S) return; const ok = S.ready(); if (ok === null) { setTimeout(wait, 60); return; } if (!ok || !S.quick()) fall(); }; setTimeout(wait, 30); }      // found out while the ring still closes
  const step = (now) => { raf = 0; if (kind == null || !S) return; const ok = S.ready(); if (ok === false) { fall(); return; }
    if (ok) { const gap = last ? now - last : 0; if (gap > 0 && gap < 400 && !soft) { slow += (gap - slow) * 0.06; if (slow > 30 && k * Math.min(2, devicePixelRatio || 1) > 1.15) { k *= 0.82; slow = 18; } else if (slow > 42) { fall(); return; } }
      const dt = Math.min(0.1, gap / 1000); last = now; if (id == null) { yaw += vy * dt; pitch += vx * dt; const f = Math.exp(-dt * 1.9); vy *= f; vx *= f; pitch *= Math.exp(-dt * 0.5); } paint(now); }
    raf = requestAnimationFrame(step); };
  let seen = true; const go = () => { if (kind != null && S && !raf && seen) { last = 0; raf = requestAnimationFrame(step); } }; new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; if (seen) go(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } }).observe(box);
  cv.addEventListener('pointerdown', (e) => { if (!e.isPrimary || e.button) return; e.stopPropagation(); id = e.pointerId; lx = e.clientX; ly = e.clientY; vy = vx = 0; try { cv.setPointerCapture(id); } catch { /* fine without */ } });
  cv.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const w = cv.clientWidth, dx = (e.clientX - lx) / w * 3.4, dy = (e.clientY - ly) / w * 2.6; lx = e.clientX; ly = e.clientY; yaw += dx; pitch = Math.max(-1.1, Math.min(1.1, pitch + dy)); vy = vy * 0.6 + dx * 24; vx = vx * 0.6 + dy * 24; });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, (e) => { if (e.pointerId === id) id = null; });
  cv.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]; if (!d) return; e.preventDefault(); vy += d[0]; vx += d[1]; });
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fall(); });
  return { show(n, f = 1, e = null) { words = e; if (n !== kind) { kind = n; yaw = pitch = vy = vx = rest = 0; held = ''; if (S) img.removeAttribute('src'); } form = f; if (!S) still(); else go(); }, hide() { kind = null; if (raf) cancelAnimationFrame(raf); raf = 0; set(''); }, push(v) { vy += v; } };
}
