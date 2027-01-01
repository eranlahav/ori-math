/* VOX: a small WebGL2 block-world engine (first made for the reading app's sketches). Original pixel textures, no libraries.
   Space: x, y on the ground, z up. 1 unit = 1 block.  */
(() => {
const S = 16;
const hash = (x, y = 0, z = 0) => { let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const rgb = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const noise2 = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), f = t => t * t * (3 - 2 * t), a = f(x - xi), b = f(y - yi), l = (p, q, t) => p + (q - p) * t; return l(l(hash(xi, yi), hash(xi + 1, yi), a), l(hash(xi, yi + 1), hash(xi + 1, yi + 1), a), b); };
const fbm = (x, y, o = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += a * noise2(x, y); t += a; a *= .5; x = x * 2 + 17; y = y * 2 + 9; } return s / t; };

/* ---------- textures: every tile is a function (x, y) -> palette colour ---------- */
const pick = (pal, r) => pal[Math.min(pal.length - 1, Math.floor(r * pal.length))];
const P = { grass: ['#4b8a34', '#54963a', '#5ea241', '#69ae49', '#78bb55'], dirt: ['#6b4529', '#7a5131', '#885c39', '#966843'], stone: ['#6f7480', '#7b808c', '#878c98', '#9499a4'], deep: ['#3f4350', '#494d5b', '#535867', '#5e6373'], sand: ['#dcc387', '#e6cf95', '#efdba6', '#f6e6b8'], wood: ['#a4713c', '#b37f47', '#c08c52', '#cc9a60'], bark: ['#4d3420', '#5b3f28', '#6a4a30', '#795739'], leaf: ['#1f5426', '#2f6f2e', '#3e8638', '#4e9a43', '#66ad52'], snow: ['#e4eef7', '#eef5fb', '#f7fbfe', '#ffffff'], moss: ['#4c7a35', '#5b8d3d', '#6a9f47', '#79b052'] };
const nz = (s, x, y) => hash(x + s * 131, y + s * 57, s);
const blob = (s, x, y, k) => { let v = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) v += nz(s, Math.floor(((x + i + S) % S) / k), Math.floor(((y + j + S) % S) / k)); return v / 9; }; // soft, tiles
const mix = (pal, s, x, y) => pick(pal, Math.max(0, Math.min(.999, (blob(s, x, y, 2) - .28) * 1.6 * .65 + nz(s + 1, x, y) * .35)));
const T = {
  grass_top: (x, y) => mix(P.grass, 1, x, y),
  grass_side: (x, y) => { const h = 3 + Math.floor(nz(2, x, 0) * 3.4); return y < h ? pick(P.grass, nz(3, x, y) * .75 + (y === 0 ? .25 : 0)) : y === h ? '#5a3a22' : T.dirt(x, y); },
  dirt: (x, y) => nz(9, x, y) > .95 ? '#b08459' : mix(P.dirt, 4, x, y),
  stone: (x, y) => { const v = blob(5, x, Math.floor(y * 1.6), 3); return pick(P.stone, Math.min(.99, Math.max(0, (v - .3) * 2 + (nz(6, x, y) - .5) * .3))); },
  deep: (x, y) => pick(P.deep, Math.min(.99, Math.max(0, (blob(7, x, Math.floor(y * 1.5), 3) - .3) * 2 + (nz(8, x, y) - .5) * .3))),
  cobble: (x, y) => { const cx = [[3, 3], [10, 2], [14, 7], [6, 8], [1, 12], [11, 12], [6, 15], [15, 15]]; let b = 99, b2 = 99, bi = 0; cx.forEach(([a, c], i) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const d = Math.max(Math.abs(x - a - ox), Math.abs(y - c - oy)) + .35 * Math.min(Math.abs(x - a - ox), Math.abs(y - c - oy)); if (d < b) { b2 = b; b = d; bi = i; } else if (d < b2) b2 = d; } }); return b2 - b < .9 ? '#50555f' : pick(P.stone, Math.min(.99, .2 + hash(bi, 4) * .5 + nz(10, x, y) * .3 + (b < 2 ? .1 : 0))); },
  brick: (x, y) => { const r = Math.floor(y / 4), o = (x + (r % 2) * 4) % 8; return y % 4 === 3 || o === 7 ? '#5a5f6b' : pick(P.stone, .25 + hash(Math.floor((x + (r % 2) * 4) / 8), r) * .4 + nz(11, x, y) * .3 + (y % 4 === 0 ? .05 : 0)); },
  sand: (x, y) => mix(P.sand, 12, x, y),
  plank: (x, y) => { const r = Math.floor(y / 4); return y % 4 === 3 ? '#7d5229' : (x === (r * 5 + 3) % 16 ? '#8d5f31' : pick(P.wood, Math.min(.99, blob(13 + r, x, 0, 3) * .7 + nz(14, Math.floor(x / 2), y) * .3))); },
  dark_plank: (x, y) => { const r = Math.floor(y / 4); return y % 4 === 3 ? '#2f1f16' : pick(['#4b3224', '#573b2a', '#634431', '#6f4d38'], blob(43 + r, x, 0, 3) * .6 + nz(44, Math.floor(x / 2), y) * .4); },
  log_side: (x, y) => pick(P.bark, Math.min(.99, nz(15, x, 0) * .65 + nz(16, x, Math.floor(y / 3)) * .35)),
  log_top: (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d > 6.6 ? pick(P.bark, nz(17, x, y)) : Math.floor(d) % 2 ? '#a57a48' : '#c79a62'; },
  leaves: (x, y) => mix(P.leaf, 18, x, y),
  leaves_pink: (x, y) => pick(['#d86f9e', '#e588b1', '#f0a3c4', '#f7bfd7', '#ffdbe9'], mixv(19, x, y)),
  leaves_gold: (x, y) => pick(['#c9771f', '#dc8f2a', '#eaa83a', '#f4c052'], mixv(20, x, y)),
  snow: (x, y) => mix(P.snow, 21, x, y), snow_side: (x, y) => { const h = 4 + Math.floor(nz(22, x, 0) * 3); return y < h ? pick(P.snow, nz(23, x, y)) : T.dirt(x, y); },
  moss: (x, y) => mix(P.moss, 24, x, y), mossy_stone: (x, y) => blob(25, x, y, 3) > .56 ? pick(P.moss, nz(26, x, y)) : T.stone(x, y), mossy_cobble: (x, y) => blob(27, x, y, 3) > .54 ? pick(P.moss, nz(26, x, y)) : T.cobble(x, y),
  water: (x, y) => pick(['#2f7fd0', '#3a8cdb', '#4a9be6', '#66b2f0'], Math.min(.99, blob(28, x, Math.floor(y * 1.8), 3) * .9 + (nz(29, x, y) > .94 ? .3 : 0))),
  lava: (x, y) => pick(['#a92a0c', '#dd4a10', '#f77a1c', '#ffa52e', '#ffd75a'], mixv(30, x, y)),
  obsidian: (x, y) => nz(31, x, y) > .93 ? '#8a62d8' : pick(['#1d1430', '#271b40', '#322350', '#3e2c63'], mixv(32, x, y)),
  portal: (x, y) => { const v = Math.sin(x * .7 + Math.sin(y * .5) * 2) * .5 + .5; return pick(['#6d1fd6', '#8b35ec', '#a653f7', '#c582ff', '#e6bcff'], Math.min(.99, v * .7 + nz(33, x, y) * .3)); },
  gold: (x, y) => x === 0 || y === 0 ? '#fff2a0' : x === 15 || y === 15 ? '#c98a18' : pick(['#f0b72c', '#f7c63e', '#fdd658'], (x + y) % 11 / 11), iron: (x, y) => x === 0 || y === 0 ? '#ffffff' : x === 15 || y === 15 ? '#9aa1ab' : pick(['#cfd5dc', '#dbe0e6', '#e6eaef'], nz(34, x >> 1, y)),
  diamond_ore: (x, y) => ore(35, x, y, ['#2cc3cf', '#5de3ea', '#c9fbff']), gold_ore: (x, y) => ore(36, x, y, ['#d99a1e', '#f5c33c', '#fff0a4']), emerald_ore: (x, y) => ore(37, x, y, ['#1fa858', '#3fd47c', '#b2ffd0']),
  crystal: (x, y) => pick(['#7c4ae0', '#9a6bf2', '#bb95ff', '#dcc6ff'], Math.min(.99, ((x + y) % 8) / 9 + nz(38, x, y) * .15)),
  glow: (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d > 6.6 ? '#7a4b1e' : d < 3 ? '#fff6cf' : pick(['#ffb638', '#ffc85a', '#ffdb80'], nz(39, x, y)); },
  white: (x, y) => '#fbf7ee', // the clean reading face: flat on purpose
  white_edge: (x, y) => x === 0 || y === 0 ? '#ffffff' : x === 15 || y === 15 ? '#e2dac8' : '#fbf7ee',
  roof: (x, y) => { const r = Math.floor(y / 4); return y % 4 === 3 ? '#7c2f28' : pick(['#a8433a', '#b85046', '#c65f53'], hash(Math.floor((x + r * 3) / 5), r) * .7 + nz(40, x, y) * .3); },
  glass: (x, y) => x === 0 || y === 0 || x === 15 || y === 15 ? '#5b3f28' : (x + y) % 9 < 2 ? '#fff3c4' : '#ffd77a',
  red: (x, y) => mix(['#b3322c', '#c23d35', '#d04a40'], 41, x, y), blue: (x, y) => mix(['#2f62b8', '#3a71c9', '#4781d8'], 42, x, y), cloud: () => '#ffffff',
  grain: (x, y) => { const v = Math.round(226 + (mixv(45, x, y) - .5) * 44); const h = v.toString(16).padStart(2, '0'); return '#' + h + h + h; } // neutral pixel grain, multiplied with a box colour
};
function mixv(s, x, y) { return Math.max(0, Math.min(.999, (blob(s, x, y, 2) - .28) * 1.2 + nz(s + 1, x, y) * .3)); }
function ore(s, x, y, c) { const k = [[3, 4], [10, 3], [6, 10], [12, 11]]; for (const [a, b] of k) { const dx = x - a, dy = y - b; if (dx >= 0 && dy >= 0 && dx < 3 && dy < 3 && !(dx === 2 && dy === 2)) return c[dx + dy === 0 ? 2 : dx + dy < 3 ? 1 : 0]; } return T.stone(x, y); }
/* ---------- the mine's own tiles ---------- */
const SPOTS = [[2, 3], [9, 2], [5, 8], [12, 7], [2, 12], [10, 12]];
const vein = (base, c, k = SPOTS) => (x, y) => { for (const [a, b] of k) { const dx = x - a, dy = y - b; if (dx >= 0 && dy >= 0 && dx < 3 && dy < 3 && !(dx === 2 && dy === 2) && !(dx === 0 && dy === 0 && a % 2)) return c[dx + dy < 2 ? 2 : dx + dy === 2 ? 1 : 0]; } return base(x, y); };
const edged = (f, hi, lo) => (x, y) => y === 0 || x === 0 ? hi : y === 15 || x === 15 ? lo : f(x, y);
Object.assign(T, {
  coal_ore: vein(T.stone, ['#1d1f27', '#2b2e38', '#454957']), iron_ore: vein(T.stone, ['#b9774f', '#dba27a', '#f7d3b4']), gold_vein: vein(T.stone, ['#d99a1e', '#f5c33c', '#fff0a4']),
  red_ore: vein(T.deep, ['#8f1016', '#d8232b', '#ff7a6a']), deep_diamond: vein(T.deep, ['#2cc3cf', '#5de3ea', '#d6fdff']), copper: vein(T.sand, ['#b5622f', '#dd8a4c', '#5fc2a0']),
  sandstone: (x, y) => y % 8 === 7 ? '#c8ab6c' : mix(P.sand, 61, x, Math.floor(y / 2)),
  root_dirt: (x, y) => (x === 4 + Math.floor(y / 5) || (x === 11 - Math.floor(y / 6) && y < 10)) ? '#c9a277' : T.dirt(x, y),
  ice: (x, y) => (x + y * 2) % 23 === 0 || (x * 2 - y + 40) % 29 === 0 ? '#e9f8ff' : pick(['#6fb0e6', '#7fbdee', '#93cbf4', '#a9d8f8'], mixv(62, x, y)), packed_ice: (x, y) => pick(['#4c86c6', '#5a94d2', '#69a2dc'], mixv(64, x, y)),
  geode: (x, y) => pick(['#3a2f58', '#453868', '#514278', '#5d4d87'], mixv(66, x, y)),
  bedrock: (x, y) => pick(['#23242b', '#3a3c46', '#565964', '#7b7e8a'], Math.min(.99, nz(68, x >> 1, y >> 1) * .7 + nz(69, x, y) * .3)),
  plate: edged(() => '#fbf3df', '#ffffff', '#cdbf9f'), plate5: edged(() => '#ffe2a6', '#fff3d2', '#cda463'), plate10: edged(() => '#ffc93f', '#fff0a4', '#b9791a'), blank: edged((x, y) => pick(['#373248', '#3c374e'], nz(70, x, y)), '#4d4763', '#262235'),
  iron_dark: edged((x, y) => pick(['#4c5160', '#535969'], nz(71, x, y)), '#747b8d', '#333744'),
});
const TN = Object.keys(T), TI = Object.fromEntries(TN.map((n, i) => [n, i]));
/* block -> [top, side, bottom] tiles + flags */
const B = { grass: ['grass_top', 'grass_side', 'dirt'], snowy: ['snow', 'snow_side', 'dirt'], log: ['log_top', 'log_side', 'log_top'], lantern: ['glow', 'glow', 'glow'] };
const tilesOf = n => B[n] || [n, n, n];
const EMIT = { lava: 1.5, portal: 1.7, glow: 1.6, lantern: 1.6, glass: 1.1, crystal: .5, white: 0 };

/* ---------- maths ---------- */
const M = { mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  persp(f, as, n, fr) { const t = 1 / Math.tan(f / 2); return new Float32Array([t / as, 0, 0, 0, 0, t, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0]); },
  ortho(l, r, b, t, n, f) { return new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]); },
  look(e, c, up = [0, 0, 1]) { const n = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const z = n([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), s = n(x(up, z)), u = x(z, s); return new Float32Array([s[0], u[0], z[0], 0, s[1], u[1], z[1], 0, s[2], u[2], z[2], 0, -d(s, e), -d(u, e), -d(z, e), 1]); },
  quat(ax, a) { const l = Math.hypot(...ax) || 1, s = Math.sin(a / 2) / l; return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(a / 2)]; },
  qmul(a, b) { return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; },
  qrot(q, v) { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; } };

/* ---------- shaders ---------- */
const COMMON = `#version 300 es
precision highp float; precision highp sampler2DArray; precision highp sampler2DShadow;`;
const FS = COMMON + `
in vec3 vP; in vec2 vUV; flat in float vL; flat in vec3 vN; in float vAO; in vec4 vC; flat in float vE; out vec4 o;
uniform sampler2DArray tex; uniform sampler2DShadow sh; uniform mat4 uSV; uniform vec3 uSun,uSunC,uAmbT,uAmbB,uFogC,uEye; uniform vec4 uFog; uniform float uTime,uAlpha,uExpo,uWater,uSat; uniform vec4 uLP[8]; uniform vec3 uLC[8]; uniform float uStep;
float shadow(vec3 p,float nl){ vec4 q=uSV*vec4(p,1.); vec3 c=q.xyz*.5+.5; if(any(lessThan(c,vec3(0.)))||any(greaterThan(c,vec3(1.)))) return 1.; float b=.0012, s=0., t=1./2048.; for(int i=0;i<4;i++){ vec2 d=vec2(float(i&1)-.5,float(i>>1)-.5)*1.3*t; s+=texture(sh,vec3(c.xy+d,c.z-b)); } vec2 e=smoothstep(vec2(.5),vec2(.42),abs(c.xy-.5)); return mix(1.,s*.25,e.x*e.y); }
void main(){ vec2 uv=vUV; if(uWater>.5) uv+=vec2(floor(sin(uTime*.6+vP.y*.7)*2.)/16.,floor(uTime*1.5)/16.);
 vec4 t=texture(tex,vec3(uv,vL)); vec3 a=pow(t.rgb,vec3(2.2))*vC.rgb; float nl=max(dot(vN,uSun),0.); float s=nl>0.?shadow(vP+vN*.03,nl):0.;
 float ao=mix(.42,1.,vAO); vec3 amb=mix(uAmbB,uAmbT,vN.z*.5+.5)*(1.-.16*abs(vN.x)); vec3 l=amb*ao+uSunC*nl*s*mix(.75,1.,vAO);
 for(int i=0;i<8;i++){ if(uLP[i].w<=0.) continue; vec3 d=uLP[i].xyz-vP; if(uStep>.5) d=uLP[i].xyz-(floor(vP*2.+vN*.02)+.5)/2.; float r=length(d); float f=max(0.,1.-r/uLP[i].w); if(uStep>.5) f=ceil(f*12.)/12.*step(.001,f); l+=uLC[i]*f*f*(.45+.55*max(0.,dot(vN,normalize(d))))*ao; }
 vec3 c=a*l+a*vE; if(uWater>.5){ vec3 v=normalize(uEye-vP); vec3 h=normalize(v+uSun); float g=pow(max(h.z,0.),90.)*s; c+=uSunC*g*.7; float fr=pow(1.-max(v.z,0.),3.); c=mix(c,uFogC,fr*.45); }
 float ds=distance(uEye,vP); float f=clamp((ds-uFog.x)/(uFog.y-uFog.x),0.,1.); f=max(f*f,uFog.z>0.?clamp((uFog.w-vP.z)*uFog.z,0.,.85):0.); c=mix(c,uFogC,f*(1.-min(vE*.4,.6)));
 c*=uExpo; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,uSat); o=vec4(c,uAlpha*vC.a); }`;
const VS_MESH = COMMON + `
layout(location=0) in vec3 p; layout(location=1) in vec4 a; layout(location=2) in vec2 b; uniform mat4 uVP; uniform vec3 uOff; out vec3 vP; out vec2 vUV; flat out float vL; flat out vec3 vN; out float vAO; out vec4 vC; flat out float vE;
const vec3 N[6]=vec3[6](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1));
void main(){ vP=p+uOff; vUV=a.xy; vL=a.z; vN=N[int(a.w+.5)]; vAO=b.x; vE=b.y; vC=vec4(1.); gl_Position=uVP*vec4(vP,1.); }`;
const VS_BOX = COMMON + `
layout(location=0) in vec3 p; layout(location=1) in vec4 a; layout(location=3) in vec3 iP; layout(location=4) in vec3 iS; layout(location=5) in vec4 iQ; layout(location=6) in vec4 iC; layout(location=7) in vec4 iT; uniform mat4 uVP,uGM; out vec3 vP; out vec2 vUV; flat out float vL; flat out vec3 vN; out float vAO; out vec4 vC; flat out float vE;
const vec3 N[6]=vec3[6](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1));
vec3 rot(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
void main(){ vec3 n=N[int(a.w+.5)]; vec3 w=iP+rot(iQ,p*iS); vec4 g=uGM*vec4(w,1.); vP=g.xyz; vec3 sc=iS; vec2 k=abs(n.x)>.5?sc.yz:abs(n.y)>.5?sc.xz:sc.xy; vUV=iT.w>0.?a.xy*k*iT.w:a.xy; vL=n.z>.5?iT.x:n.z<-.5?iT.z:iT.y; vN=normalize(mat3(uGM)*rot(iQ,n)); vAO=1.; vE=0.; vC=iC; if(iC.a>1.){ vE=iC.a-1.; vC.a=1.; } gl_Position=uVP*vec4(vP,1.); }`;
const FS_SH = COMMON + `void main(){}`;
const VS_SKY = COMMON + `const vec2 q[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3)); out vec2 v; void main(){ v=q[gl_VertexID]; gl_Position=vec4(v,.99999,1.); }`;
const FS_SKY = COMMON + `in vec2 v; out vec4 o; uniform vec3 uTop,uHor,uSunC,uSunDisc; uniform vec3 uR,uU,uF,uSun; uniform vec2 uTan; uniform float uStars,uSunSize; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
void main(){ vec3 d=normalize(uF+uR*v.x*uTan.x+uU*v.y*uTan.y); float e=clamp(d.z,0.,1.); vec3 c=mix(uHor,uTop,pow(floor(e*48.)/48.,.55)); float g=max(dot(d,uSun),0.); c+=uSunC*(pow(g,12.)*.18+pow(g,60.)*.25);
 vec3 r=normalize(cross(vec3(0,0,1),uSun)), u=cross(uSun,r); vec2 q=vec2(dot(d,r),dot(d,u))/max(dot(d,uSun),.001); float m=max(abs(q.x),abs(q.y)); if(dot(d,uSun)>0.){ if(m<uSunSize) c=uSunDisc; else if(m<uSunSize*1.5) c=mix(c,uSunDisc,.35); else if(m<uSunSize*2.1) c=mix(c,uSunDisc,.15); }
 if(uStars>0.&&d.z>0.){ vec2 s=vec2(atan(d.y,d.x)*60.,d.z*70.); if(h(floor(s))>.988) c+=uStars*h(floor(s)+3.); } c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); }`;
const VS_GL = COMMON + `layout(location=0) in vec4 g; layout(location=1) in vec4 c; uniform mat4 uVP; uniform vec3 uR,uU; out vec2 v; out vec4 vC; const vec2 q[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1)); void main(){ v=q[gl_VertexID%6]; vC=c; gl_Position=uVP*vec4(g.xyz+(uR*v.x+uU*v.y)*g.w,1.); }`;
const FS_GL = COMMON + `in vec2 v; in vec4 vC; out vec4 o; void main(){ float d=length(v); float a; if(vC.a>0.){ a=pow(max(0.,1.-d),2.)*vC.a; } else a=-vC.a; o=vec4(vC.rgb*a,a*0.); }`;

/* ---------- unit cube ---------- */
const FACES = [ // normal index, 4 corners (0..1) with uv (u right, v down) as seen from outside
  [0, [[1, 1, 1, 1, 0], [1, 0, 1, 0, 0], [1, 0, 0, 0, 1], [1, 1, 0, 1, 1]]], [1, [[0, 0, 1, 1, 0], [0, 1, 1, 0, 0], [0, 1, 0, 0, 1], [0, 0, 0, 1, 1]]],
  [2, [[0, 1, 1, 1, 0], [1, 1, 1, 0, 0], [1, 1, 0, 0, 1], [0, 1, 0, 1, 1]]], [3, [[1, 0, 1, 1, 0], [0, 0, 1, 0, 0], [0, 0, 0, 0, 1], [1, 0, 0, 1, 1]]],
  [4, [[0, 0, 1, 0, 0], [1, 0, 1, 1, 0], [1, 1, 1, 1, 1], [0, 1, 1, 0, 1]]], [5, [[0, 1, 0, 0, 0], [1, 1, 0, 1, 0], [1, 0, 0, 1, 1], [0, 0, 0, 0, 1]]]];
const NV = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/* ---------- block grid ---------- */
class World { constructor() { this.m = new Map(); }
  k(x, y, z) { return (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512); }
  set(x, y, z, b) { const k = this.k(x, y, z); b ? this.m.set(k, b) : this.m.delete(k); return this; }
  get(x, y, z) { return this.m.get(this.k(x, y, z)); }
  fill(x0, y0, z0, x1, y1, z1, b) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.set(x, y, z, typeof b === 'function' ? b(x, y, z) : b); return this; }
  top(x, y, from = 80) { for (let z = from; z > -40; z--) if (this.get(x, y, z)) return z + 1; return 0; } // z to stand on
  each(f) { for (const [k, b] of this.m) f(Math.floor(k / 1048576) - 512, Math.floor(k / 1024) % 1024 - 512, k % 1024 - 512, b); } }
const SEE = new Set(['water', 'portal', 'cloud']);

function create(canvas, opt = {}) {
  const gl = canvas.getContext('webgl2', { antialias: opt.antialias !== false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.preserve }); if (!gl) throw new Error('no webgl2');
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); } return { p, u }; };
  const pm = prog(VS_MESH, FS), pb = prog(VS_BOX, FS), sm = prog(VS_MESH, FS_SH), sb = prog(VS_BOX, FS_SH), ps = prog(VS_SKY, FS_SKY), pg = prog(VS_GL, FS_GL);
  const tex = gl.createTexture(); { const d = new Uint8Array(TN.length * S * S * 4); TN.forEach((n, i) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const c = rgb(T[n](x, y)); d.set([c[0], c[1], c[2], 255], (i * S * S + y * S + x) * 4); } });
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, S, S, TN.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST); }
  const SH = opt.shadowSize || 2048, shT = gl.createTexture(), shF = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, shT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SH, SH); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shT, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  // unit cube buffer (centred)
  const cube = gl.createBuffer(); { const d = []; for (const [n, q] of FACES) for (const i of [0, 1, 2, 0, 2, 3]) { const c = q[i]; d.push(c[0] - .5, c[1] - .5, c[2] - .5, c[3], c[4], 0, n); } gl.bindBuffer(gl.ARRAY_BUFFER, cube); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); }

  /* static mesh from a World: hidden faces culled, corner AO. water/portal go to a transparent pass */
  function mesh(w, o = {}) { const solid = [], clear = []; const occ = (x, y, z) => { const b = w.get(x, y, z); return b && !SEE.has(b) ? 1 : 0; };
    w.each((x, y, z, b) => { const see = SEE.has(b), t = tilesOf(b), out = see && b !== 'cloud' ? clear : solid, e = EMIT[b] || 0;
      for (const [n, q] of FACES) { const [nx, ny, nz] = NV[n]; const nb = w.get(x + nx, y + ny, z + nz); if (nb && (!SEE.has(nb) || nb === b)) continue; if (o.floor != null && n === 5 && z <= o.floor) continue;
        const L = TI[t[n === 4 ? 0 : n === 5 ? 2 : 1]]; if (L == null) throw new Error('no tile for ' + b); const v = q.map(c => { let ao = 1; if (!see && !e) { const p = [x + nx, y + ny, z + nz], a = [c[0] ? 1 : -1, c[1] ? 1 : -1, c[2] ? 1 : -1], ax = [0, 1, 2].filter(i => !NV[n][i]); const s1 = p.slice(), s2 = p.slice(), s3 = p.slice(); s1[ax[0]] += a[ax[0]]; s2[ax[1]] += a[ax[1]]; s3[ax[0]] += a[ax[0]]; s3[ax[1]] += a[ax[1]]; const A = occ(...s1), C = occ(...s2), D = occ(...s3); ao = A && C ? 0 : (3 - A - C - D) / 3; } const lo = b === 'water' && c[2] === 1 && !w.get(x, y, z + 1) ? -.12 : 0; return [x + c[0], y + c[1], z + c[2] + lo, c[3], c[4], L, n, ao, e]; });
        const f = v[0][7] + v[2][7] < v[1][7] + v[3][7]; for (const i of f ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3]) out.push(...v[i]); } });
    const mk = a => { if (!a.length) return null; const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 36, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 36, 28); gl.bindVertexArray(null); return { vao, buf, n: a.length / 9 }; };
    return { kind: 'mesh', solid: mk(solid), clear: mk(clear), off: [0, 0, 0], visible: true, shadow: o.shadow !== false, faces: (solid.length + clear.length) / 54 }; }

  /* moving boxes: b = {p:[centre], s:[size], q:[quat], c:'#hex' or [r,g,b] multiplier, tile|block, e: emissive, a: alpha, px: pixels follow size} */
  function boxes(list, o = {}) { const F = 17, vao = gl.createVertexArray(), buf = gl.createBuffer(); let cap = 0, data = new Float32Array(0), n = 0; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, cube); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); gl.bindBuffer(gl.ARRAY_BUFFER, buf); [[3, 3, 0], [4, 3, 3], [5, 4, 6], [6, 4, 10], [7, 3, 14]].forEach(([l, c, f]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, (F + 1) * 4, f * 4); gl.vertexAttribDivisor(l, 1); }); gl.disableVertexAttribArray(7); gl.enableVertexAttribArray(7); gl.vertexAttribPointer(7, 4, gl.FLOAT, false, (F + 1) * 4, 14 * 4); gl.bindVertexArray(null); const FF = F + 1;
    const col = c => { if (!c) return [1, 1, 1]; if (typeof c === 'string') return rgb(c).map(v => Math.pow(v / 255, 2.2) * 1.28); return c; };
    const D = { kind: 'boxes', vao, get n() { return n; }, m: null, visible: true, shadow: o.shadow !== false, list, clear: !!o.clear,
      update(l = D.list) { D.list = l; n = l.length; if (n * FF > data.length) { cap = Math.ceil(n * 1.3) + 8; data = new Float32Array(cap * FF); } let i = 0; for (const b of l) { if (b.hide) { n--; continue; } const t = b.block ? tilesOf(b.block) : b.tile ? [b.tile, b.tile, b.tile] : ['grain', 'grain', 'grain']; const c = b._c || (b._c = col(b.c)), e = b.e != null ? b.e : (b.block || b.tile ? EMIT[b.block || b.tile] || 0 : 0); data.set(b.p, i); data.set(b.s || [1, 1, 1], i + 3); data.set(b.q || [0, 0, 0, 1], i + 6); data[i + 10] = c[0]; data[i + 11] = c[1]; data[i + 12] = c[2]; data[i + 13] = e > 0 ? 1 + e : (b.a == null ? 1 : b.a); data[i + 14] = TI[t[0]]; data[i + 15] = TI[t[1]]; data[i + 16] = TI[t[2]]; data[i + 17] = b.block || b.tile ? (b.px || 0) : (b.px || 1); i += FF; } gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * FF), gl.DYNAMIC_DRAW); return D; } };
    return D.update(list); }

  const I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); let glowBuf = null, glowVao = null;
  const lin = c => typeof c === 'string' ? rgb(c).map(v => Math.pow(v / 255, 2.2)) : c;
  /* scene = {eye,target,up?,fov(deg)|ortho(half height), near,far, sun:[dir to sun], sunColor, sunPower, ambTop, ambBottom, amb, sky:{top,horizon,sun,stars,sunSize}, fog:{color,near,far,ground,height}, lights:[{p,r,c,k}], stepped, exposure, sat, shadow:{center,radius}, draw:[mesh|boxes...], glows:[{p,r,c,k,square}], time} */
  function render(s) { const dpr = Math.min(opt.dpr || 1.5, window.devicePixelRatio || 1), W = Math.round((opt.w || canvas.clientWidth || 1280) * dpr), H = Math.round((opt.h || canvas.clientHeight || 800) * dpr); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const nrm = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, sun = nrm(s.sun || [.4, .3, .8]), as = W / H, fov = (s.fov || 45) * Math.PI / 180;
    const V = M.look(s.eye, s.target, s.up), Pj = s.ortho ? M.ortho(-s.ortho * as, s.ortho * as, -s.ortho, s.ortho, s.near || .1, s.far || 400) : M.persp(fov, as, s.near || .1, s.far || 400), VP = M.mul(Pj, V);
    const sc = s.shadow || { center: s.target, radius: 30 }, R = sc.radius, c = sc.center, up = Math.abs(sun[2]) > .95 ? [0, 1, 0] : [0, 0, 1], SV = M.mul(M.ortho(-R, R, -R, R, 1, R * 6), M.look([c[0] + sun[0] * R * 3, c[1] + sun[1] * R * 3, c[2] + sun[2] * R * 3], c, up));
    const list = (s.draw || []).filter(d => d && d.visible !== false);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.cullFace(gl.FRONT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    for (const d of list) { if (!d.shadow) continue; if (d.kind === 'mesh') { if (!d.solid) continue; gl.useProgram(sm.p); gl.uniformMatrix4fv(sm.u.uVP, false, SV); gl.uniform3fv(sm.u.uOff, d.off); gl.bindVertexArray(d.solid.vao); gl.drawArrays(gl.TRIANGLES, 0, d.solid.n); } else if (!d.clear && d.n) { gl.useProgram(sb.p); gl.uniformMatrix4fv(sb.u.uVP, false, SV); gl.uniformMatrix4fv(sb.u.uGM, false, d.m || I); gl.bindVertexArray(d.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, d.n); } }
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.cullFace(gl.BACK); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); const fg = s.fog || {}, fc = lin(fg.color || '#bfe0f5'); gl.clearColor(...fc, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const right = [V[0], V[4], V[8]], upv = [V[1], V[5], V[9]], fwd = [-V[2], -V[6], -V[10]], sk = s.sky, sunC = lin(s.sunColor || '#fff0d0').map(v => v * (s.sunPower == null ? 1.75 : s.sunPower));
    if (sk) { gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.useProgram(ps.p); const u = ps.u; gl.uniform3fv(u.uTop, lin(sk.top || '#3f8fe0')); gl.uniform3fv(u.uHor, lin(sk.horizon || '#cfeafa')); gl.uniform3fv(u.uSunC, sunC); gl.uniform3fv(u.uSunDisc, lin(sk.sun || '#fff4c2').map(v => v * 1.6)); gl.uniform3fv(u.uR, right); gl.uniform3fv(u.uU, upv); gl.uniform3fv(u.uF, fwd); gl.uniform3fv(u.uSun, sun); const th = Math.tan(fov / 2); gl.uniform2f(u.uTan, th * as, th); gl.uniform1f(u.uStars, sk.stars || 0); gl.uniform1f(u.uSunSize, sk.sunSize == null ? .06 : sk.sunSize); gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
    const LP = new Float32Array(32), LC = new Float32Array(24); (s.lights || []).slice(0, 8).forEach((l, i) => { LP.set([...l.p, l.r], i * 4); LC.set(lin(l.c).map(v => v * (l.k == null ? 2 : l.k)), i * 3); });
    const amb = s.amb == null ? 1 : s.amb, use = (g, alpha, water) => { gl.useProgram(g.p); const u = g.u; gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform1i(u.tex, 0); gl.uniform1i(u.sh, 1); gl.uniformMatrix4fv(u.uSV, false, SV); gl.uniform3fv(u.uSun, sun); gl.uniform3fv(u.uSunC, sunC); gl.uniform3fv(u.uAmbT, lin(s.ambTop || '#a9cdf0').map(v => v * amb)); gl.uniform3fv(u.uAmbB, lin(s.ambBottom || '#8a7a6a').map(v => v * amb)); gl.uniform3fv(u.uFogC, fc); gl.uniform3fv(u.uEye, s.eye); gl.uniform4f(u.uFog, fg.near == null ? 60 : fg.near, fg.far == null ? 200 : fg.far, fg.ground || 0, fg.height || 0); gl.uniform1f(u.uTime, s.time || 0); gl.uniform1f(u.uAlpha, alpha); gl.uniform1f(u.uExpo, s.exposure || 1); gl.uniform1f(u.uWater, water ? 1 : 0); gl.uniform1f(u.uSat, s.sat == null ? .92 : s.sat); gl.uniform4fv(u.uLP, LP); gl.uniform3fv(u.uLC, LC); gl.uniform1f(u.uStep, s.stepped ? 1 : 0); return u; };
    let u = use(pm, 1, false); for (const d of list) if (d.kind === 'mesh' && d.solid) { gl.uniform3fv(u.uOff, d.off); gl.bindVertexArray(d.solid.vao); gl.drawArrays(gl.TRIANGLES, 0, d.solid.n); }
    u = use(pb, 1, false); for (const d of list) if (d.kind === 'boxes' && !d.clear && d.n) { gl.uniformMatrix4fv(u.uGM, false, d.m || I); gl.bindVertexArray(d.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, d.n); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); u = use(pm, s.waterAlpha || .82, true); for (const d of list) if (d.kind === 'mesh' && d.clear) { gl.uniform3fv(u.uOff, d.off); gl.bindVertexArray(d.clear.vao); gl.drawArrays(gl.TRIANGLES, 0, d.clear.n); }
    u = use(pb, 1, false); for (const d of list) if (d.kind === 'boxes' && d.clear && d.n) { gl.uniformMatrix4fv(u.uGM, false, d.m || I); gl.bindVertexArray(d.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, d.n); }
    const G = s.glows || []; if (G.length) { const a = new Float32Array(G.length * 48); G.forEach((g, i) => { const c = lin(g.c), k = g.k == null ? .6 : g.k; for (let j = 0; j < 6; j++) a.set([...g.p, g.r, ...c, g.square ? -k : k], i * 48 + j * 8); }); if (!glowVao) { glowVao = gl.createVertexArray(); glowBuf = gl.createBuffer(); gl.bindVertexArray(glowVao); gl.bindBuffer(gl.ARRAY_BUFFER, glowBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); } gl.bindVertexArray(glowVao); gl.bindBuffer(gl.ARRAY_BUFFER, glowBuf); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); gl.useProgram(pg.p); gl.uniformMatrix4fv(pg.u.uVP, false, VP); gl.uniform3fv(pg.u.uR, right); gl.uniform3fv(pg.u.uU, upv); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, G.length * 6); gl.depthMask(true); gl.enable(gl.CULL_FACE); }
    gl.disable(gl.BLEND); gl.bindVertexArray(null);
    return { VP, project(p) { const x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; return [(x / w * .5 + .5) * (opt.w || 1280), (.5 - y / w * .5) * (opt.h || 800), w]; } }; }
  return { gl, mesh, boxes, render, free(d) { if (!d) return; for (const q of [d.solid, d.clear]) if (q) { gl.deleteBuffer(q.buf); gl.deleteVertexArray(q.vao); } if (d.kind === 'boxes') gl.deleteVertexArray(d.vao); }, destroy() { const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } };
}

/* ---------- content helpers ---------- */
/* place a list of boxes: turn by angle `a` about z, scale k, move to p. returns new boxes */
function place(l, p, a = 0, k = 1) { const q = M.quat([0, 0, 1], a), c = Math.cos(a), s = Math.sin(a); return l.map(b => ({ ...b, p: [p[0] + (b.p[0] * c - b.p[1] * s) * k, p[1] + (b.p[0] * s + b.p[1] * c) * k, p[2] + b.p[2] * k], s: b.s.map(v => v * k), q: b.q ? M.qmul(q, b.q) : q })); }
function tree(w, x, y, z, o = {}) { const h = o.h || 5, r = o.r || 2, leaf = o.leaf || 'leaves'; for (let i = 0; i < h; i++) w.set(x, y, z + i, 'log'); for (let dz = -2; dz <= 1; dz++) { const rr = dz >= 0 ? r - 1 : r; for (let dx = -rr; dx <= rr; dx++) for (let dy = -rr; dy <= rr; dy++) { if (Math.abs(dx) === rr && Math.abs(dy) === rr && (dz === 1 || hash(x + dx, y + dy, z + dz) > .5)) continue; const Z = z + h + dz; if (!w.get(x + dx, y + dy, Z)) w.set(x + dx, y + dy, Z, leaf); } } }
/* blocky clouds as a mesh-able world, flat slabs at height z */
function clouds(w, z, x0, x1, y0, y1, seed = 3, cut = .6, cell = 6) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) if (fbm(Math.floor(x / cell) * .37 + seed, Math.floor(y / cell) * .37, 3) > cut) w.set(x, y, z, 'cloud'); return w; }
const ease = { io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out: t => 1 - Math.pow(1 - t, 3), back: t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2), clamp: t => Math.max(0, Math.min(1, t)), lerp: (a, b, t) => a + (b - a) * t };
/* a tile as a data-URI for CSS: background-image, use with image-rendering: pixelated */
const uris = {}; function tileURI(n) { if (uris[n]) return uris[n]; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { g.fillStyle = T[n](x, y); g.fillRect(x, y, 1, 1); } return uris[n] = c.toDataURL(); }
window.VOX = { create, World, M, hash, noise2, fbm, place, tree, clouds, ease, tileURI, tiles: TN, defineTile(n, f) { if (!TI[n]) { T[n] = f; TI[n] = TN.length; TN.push(n); } }, defineBlock(n, t) { B[n] = t; } };
})();
