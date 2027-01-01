// Every person their own: face and build through the skeleton and mesh, hair, beards and clothes in the shader,
// and glasses, caps, bags and the like merged into one skinned mesh per person. Everything comes from a seeded generator.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// lm: mouth x, mouth y, half mouth width, nose bottom on the 1024 face picture. beard: already painted on.
export const META = {
  Male_Adult_01: { lm: [512, 413, 48, 370] }, Male_Adult_09: { lm: [512, 412, 48, 370] }, Male_Adult_16: { lm: [510, 410, 50, 366] }, Male_Adult_14: { lm: [512, 412, 53, 368] }, Business_Male_07: { lm: [513, 414, 63, 366] }, Security_Male_01: { lm: [512, 415, 47, 366], hat: 1 }, Male_Adult_13: { lm: [512, 411, 52, 366] },
  Male_Adult_17: { lm: [512, 411, 46, 366], beard: 1 }, Male_Adult_04: { lm: [512, 412, 45, 364], beard: 1, big: 1 }, Male_Adult_05: { lm: [512, 414, 48, 370], beard: 1 }, Wood_Male_01: { lm: [512, 408, 46, 364], beard: 1, hat: 1 }, Gardener_Male_01: { lm: [512, 414, 48, 370], beard: 1 },
  Female_Adult_05: {}, Female_Adult_06: { cover: 1, waist: 40 }, Female_Adult_08: {}, Female_Adult_03: {}, Female_Adult_12: {}, Business_Female_03: {}, Chef_Female_01: { hat: 1, white: 1 }
};
const TOPS = ['#ffffff', '#ffd9c8', '#c8dcff', '#d6f0cf', '#ffe9ad', '#e3cdf5', '#b9c4d0', '#f4b8a8'], VIVID = ['#c0392b', '#1f6fb2', '#2e8b57', '#e0a526', '#7d4bb0', '#d9568b', '#138a85', '#e4672b', '#27303f', '#8b1e3f', '#e8e4da', '#55611f'];
const BOTS = ['#8f7a52', '#2b2d33', '#5d626c', '#6f5a48', '#38476b', '#b3a17c'], PATC = ['#f2efe6', '#1d2230', '#d9a52e', '#b5382f', '#2d6a9f', '#1f7a5c', '#6b3fa0'];
const HAIR = { brown: [1, .66, .45, 1.7], henna: [1, .42, .2, 2], grey: [1, .97, .93, 2.2], salt: [.62, .6, .58, 2] };
const MORPHS = ['w', 'h', 'd', 'jaw', 'chin', 'nl', 'nw', 'ns', 'ck', 'br', 'bt', 'eg', 'eh', 'mw', 'lip'];

// who wears what. `who` is the part played, `crowd` adds the things people carry about the campus
export function makeLook(model, r, who, crowd, fixed = {}) {
  const M = META[model] || {}, fem = /Female/.test(model), pick = a => a[r() * a.length | 0], chance = p => r() < p;
  const student = /^student/.test(who), older = /^(uncle|clerk|banker|shopkeeper|cleaner|cook|warden|auto|chechi|prof_)/.test(who);
  const L = { face: {}, build: 0, sh: r() * 2 - 1, tall: r() * 2 - 1, tint: '#ffffff', re: 0, bot: null, tone: '#ffffff', pat: 0, pc: '#ffffff', hair: null, fh: [0, 0, 0, 0], acc: {} };
  for (const k of MORPHS) { const u = r() * 2 - 1; L.face[k] = Math.sign(u) * Math.pow(Math.abs(u), .75); }
  const b = r(); L.build = b < .2 ? -1 : b < .62 ? 0 : b < .86 ? 1 : 2;
  if (fem && L.build > 1) L.build = 1;
  if (who === 'uncle') L.build = 2; else if (who === 'cook' || who === 'warden') L.build = Math.max(1, L.build); else if (who === 'guard') L.build = 0;
  if (!M.white && (student || crowd)) {
    if (chance(.45)) { L.tint = pick(VIVID); L.re = 1; } else L.tint = pick(TOPS);
    if (chance(.4)) L.bot = pick(BOTS);
    if (chance(older ? .4 : .5)) { L.pat = older ? pick([1, 2, 2, 3]) : 1 + (r() * 6 | 0); L.pc = pick(PATC.filter(c => c !== L.tint)); }
  } else if (!M.white && /^(uncle|clerk|shopkeeper)$/.test(who)) { L.tint = pick(TOPS); L.pat = pick([0, 2, 3]); L.pc = pick(PATC); }
  L.tone = pick(['#ffffff', '#ffffff', '#f4e8dd', '#e8d8cc', '#dcc8ba', '#fff6ee', '#f7efe8']);
  // hair
  if (who === 'uncle') L.hair = 'salt'; else if (older) L.hair = chance(.3) ? pick(['grey', 'salt', 'henna']) : null; else if (chance(fem ? .16 : .1)) L.hair = 'brown';
  if (!fem && !M.beard) { const u = r(); L.fh = u < .3 ? [0, 0, 0, 0] : u < .5 ? [0, 0, 0, 1] : u < .66 ? [0, 1, 0, 0] : u < .74 ? [0, .9, 0, 1] : u < .86 ? [1, 1, 0, .6] : u < .93 ? [0, .8, 1, 0] : [1, .25, 0, 1]; }
  // things
  const A = L.acc, free = !M.cover && !M.hat;
  if (chance(who === 'clerk' || who === 'banker' || who === 'phd' ? .9 : .27)) { A.glasses = 1 + (r() * 3 | 0); A.gc = pick(['#15120f', '#15120f', '#4a2d1a', '#7a1f1f', '#223a66', '#9a7b2d']); }
  if (crowd) {
    if (student) {
      if (free && !fem && !M.big && chance(.14)) { A.cap = pick(VIVID); A.back = chance(.25) ? 1 : 0; } else if (free && !M.big && chance(.09)) A.phones = pick(['#15161a', '#e8e6e0', '#b5382f', '#2d6a9f']);
      if (!A.phones && chance(.12)) A.buds = pick(['#15161a', '#d9a52e', '#b5382f']);
      if (chance(.34)) A.bag = pick(['#27303f', '#5a2430', '#23402f', '#3b3b40', '#1f4e79', '#8a5a1e', '#101114']);
      if (chance(.24)) A.lanyard = pick(['#1a5fb4', '#b5382f', '#1f7a5c', '#6b3fa0']);
    }
    if (chance(.3)) A.watch = pick(['#15161a', '#c9ccd1', '#b08d3c']);
    if (fem && !M.cover && chance(.45)) A.studs = pick(['#d9a52e', '#d8dde2', '#c0392b']);
    if (who === 'uncle') { A.apron = '#2f5d4a'; A.towel = '#e9e2cf'; }
    if (who === 'cleaner') A.towel = '#c75b39';
    if (who === 'cook') A.watch = '#c9ccd1';
    if (who === 'clerk' || who === 'banker') A.lanyard = '#b5382f';
    if (who === 'shopkeeper') A.watch = '#b08d3c';
    if (who === 'phd') A.lanyard = '#1a5fb4';
  }
  if (who === 'annan') { Object.assign(L, { tint: '#f4f1ea', re: 1, bot: '#38476b', pat: 7, pc: '#b0202c', tone: '#ffffff', hair: null, fh: [0, 1, 0, .8], build: 1, sh: 1, tall: .9 }); for (const k in A) delete A[k]; Object.assign(A, { glasses: 4, gc: '#0b0b0e', watch: '#d2ab3f' }); L.face.jaw = .6; L.face.br = -.3; }
  return Object.assign(L, fixed, { acc: Object.assign(A, fixed.acc) });
}
export const signature = (model, face, L) => [model, face || '', L.tint, L.bot || '', L.pat && L.pat + L.pc, L.hair || '', L.fh.join(''), Object.keys(L.acc).sort().map(k => k + L.acc[k]).join()].join('|');

// ---- shape of the face: feature bones moved and scaled in the head's own frame (x up, y forward, z to the left)
export function shapeBones(by, L) {
  const F = L.face || {}, v = k => F[k] || 0, at = (n, x, y, z) => { const b = by('Bip01_' + n); if (b) { b.position.x += x; b.position.y += y; b.position.z += z; } }, size = (n, x, y, z) => { const b = by('Bip01_' + n); if (b) { b.scale.x *= x; b.scale.y *= y; b.scale.z *= z; } };
  size('Head', 1 + .055 * v('h'), 1 + .035 * v('d'), 1 + .07 * v('w'));
  at('RMasseter', 0, 0, -.75 * v('jaw')); at('LMasseter', 0, 0, .75 * v('jaw')); size('MJaw', 1 + .02 * v('chin'), 1 + .1 * v('chin'), 1 + .13 * v('jaw'));
  at('MNose', -.26 * v('ns'), .38 * v('nl'), 0); size('MNose', 1 + .16 * v('nl'), 1 + .14 * v('ns'), 1 + .3 * v('nw'));
  for (const [s, z] of [['R', -1], ['L', 1]]) {
    at(s + 'Cheek', 0, .5 * v('ck'), z * .55 * v('ck')); at(s + 'Caninus', 0, .22 * v('ck'), 0);
    at(s + 'InnerEyebrow', .22 * v('br') + .1 * v('bt'), 0, 0); at(s + 'OuterEyebrow', .22 * v('br') - .18 * v('bt'), 0, 0);
    for (const n of ['Eye', 'EyeBlinkTop', 'EyeBlinkBottom']) at(s + n, .14 * v('eh'), 0, z * .17 * v('eg'));
    at(s + 'MouthCorner', 0, 0, z * .34 * v('mw'));
  }
  at('MMiddleEyebrow', .22 * v('br'), 0, 0); size('MUpperLip', 1, 1 + .1 * v('lip'), 1 + .14 * v('mw')); size('MBottomLip', 1, 1 + .1 * v('lip'), 1 + .14 * v('mw'));
  for (const [s, z] of [['R', -1], ['L', 1]]) { const c = by('Bip01_' + s + '_Clavicle'); if (c) c.position.z += z * .75 * (L.sh || 0) + z * .35 * (L.build || 0); }
}

// ---- build: the mesh pushed out or drawn in along smoothed normals (belly in front, then arms and legs)
const INFL = { '-1': [-1.5, -.65], 1: [2.3, .6], 2: [5.4, 1.15] };
export function shapeMesh(g, m, level) {
  if (!INFL[level]) return g;
  const [belly, limb] = INFL[level], P = g.attributes.position.array, N = g.attributes.normal, SI = g.attributes.skinIndex.array, SW = g.attributes.skinWeight.array, names = m.use.map(i => m.bones[i].n);
  const WB = names.map(n => /Pelvis/.test(n) ? .6 : /Spine2/.test(n) ? .25 : /Spine1/.test(n) ? .85 : /Spine$/.test(n) ? 1 : 0);
  const WL = names.map(n => /Thigh/.test(n) ? .85 : /UpperArm/.test(n) ? .9 : /Forearm/.test(n) ? .45 : /Calf/.test(n) ? .35 : /Spine2|Clavicle/.test(n) ? .5 : /Neck/.test(n) ? .35 : /Pelvis/.test(n) ? .5 : 0);
  const key = i => (P[i * 3] * 20 | 0) + ',' + (P[i * 3 + 1] * 20 | 0) + ',' + (P[i * 3 + 2] * 20 | 0), sum = new Map(), n = P.length / 3, mid = m.bones[1].t[1] + 13; // belt height plus a little
  for (let i = 0; i < n; i++) { const k = key(i), s = sum.get(k) || sum.set(k, [0, 0, 0]).get(k); s[0] += N.getX(i); s[1] += N.getY(i); s[2] += N.getZ(i); }
  const out = P.slice();
  for (let i = 0; i < n; i++) {
    let b = 0, l = 0; for (let j = 0; j < 4; j++) { const w = SW[i * 4 + j] / 255; if (w) { b += w * WB[SI[i * 4 + j]]; l += w * WL[SI[i * 4 + j]]; } }
    if (b < .01 && l < .01) continue;
    const s = sum.get(key(i)), q = Math.hypot(...s) || 1, z = P[i * 3 + 2], front = Math.max(0, -s[1] / q), bell = Math.exp(-(((z - mid) / 15) ** 2));
    const d = belly * b * bell * (.4 + .6 * front) + limb * l * (1 - b * bell * .6);
    for (let c = 0; c < 3; c++) out[i * 3 + c] += s[c] / q * d;
  }
  const h = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) h.setAttribute(k, g.attributes[k]); h.setAttribute('position', new THREE.BufferAttribute(out, 3)); h.setIndex(g.index); g.groups.forEach(q => h.addGroup(q.start, q.count, q.materialIndex));
  return h;
}

// ---- materials: beard, moustache, stubble and hair colour on the face; tints and prints on the clothes
const HEAD_FN = `uniform vec4 uLM,uFH,uHT;
float hsh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float strand(vec2 p){ vec2 a=p/vec2(2.2,7.), i=floor(a), f=fract(a); f=f*f*(3.-2.*f); return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y); }
float ell(vec2 p,vec2 c,vec2 r){ return length((p-c)/r); }`;
const HEAD_MAP = `#include <map_fragment>
{ vec2 px=vec2(vMapUv.x,1.-vMapUv.y)*1024.; float lum=pow(max(dot(diffuseColor.rgb,vec3(.3,.5,.2)),0.),.4545), n=strand(px);
 if(uHT.a>0.){ float m=smoothstep(.4,.24,lum)*step(px.y,400.); m*=1.-(1.-smoothstep(135.,165.,abs(px.x-512.)))*smoothstep(205.,245.,px.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,uHT.rgb*pow(clamp(lum*uHT.a+(n-.5)*.22,0.,.78),2.2),m*.85); }
 if(dot(uFH,vec4(1.))>0.){ float w=uLM.z, d=abs(px.x-uLM.x);
  float lips=1.-smoothstep(.85,1.15,ell(px,uLM.xy+vec2(0.,3.),vec2(w,15.)));
  float full=(1.-smoothstep(.93,1.07,ell(px,uLM.xy+vec2(0.,-8.),vec2(2.75,1.75)*w)))*smoothstep(.9,1.1,ell(px,uLM.xy+vec2(0.,-42.),vec2(2.,1.45)*w));
  full=max(full,(1.-smoothstep(w,w*1.25,d))*smoothstep(8.,22.,px.y-uLM.y)*(1.-smoothstep(1.3*w,1.6*w,px.y-uLM.y)));
  full*=clamp((px.y-uLM.y+w*1.5)/(w*.9),0.,1.)*(1.-lips);
  float t=d/(w*1.22), tache=step(t,1.)*smoothstep(0.,7.,px.y-(uLM.w+8.+t*t*16.))*(1.-smoothstep(-4.,3.,px.y-(uLM.y-5.+t*t*17.)))*(1.-smoothstep(.8,1.,t));
  float goat=(1.-smoothstep(.75,1.1,d/w))*smoothstep(10.,22.,px.y-uLM.y)*(1.-smoothstep(1.1*w,1.45*w,px.y-uLM.y));
  float hair=clamp(max(max(full*uFH.x,tache*uFH.y),goat*uFH.z)*(.45+.95*n),0.,.96);
  float shade=max(full,tache*.8)*uFH.w*(.28+.36*hsh(floor(px/2.5)));
  vec3 bc=(uHT.a>0.?uHT.rgb*pow(clamp(.14*uHT.a+(n-.5)*.3,0.,.7),2.2):vec3(.016,.011,.009))*(.6+.8*n);
  diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.028,.022,.022),shade),bc,hair); } }`;
const CLOTH_FN = `uniform sampler2D uM; uniform vec4 uT,uB,uP; uniform vec3 uS,uPC; varying vec3 vBP;
float band(float v,float duty){ float f=fwidth(v), s=smoothstep(-f,f,abs(fract(v)-.5)*2.-(1.-duty)); return mix(s,duty,smoothstep(.25,.6,f)); }`;
const CLOTH_MAP = `#include <map_fragment>
{ float sk=texture2D(uM,vMapUv).r, up=smoothstep(uP.w-1.5,uP.w+1.5,vBP.z), lum=dot(diffuseColor.rgb,vec3(.3,.55,.15));
 vec4 tn=mix(uB,uT,up); if(vBP.z<11.5) tn=vec4(1.,1.,1.,0.);
 vec3 c=mix(diffuseColor.rgb*tn.rgb, tn.rgb*clamp(lum*2.1+.04,0.,1.1), tn.a);
 if(uP.x>6.5){ float gap=mix(8.5,5.,clamp((vBP.z-uP.w)/45.,0.,1.)), fr=1.-smoothstep(-1.,1.,vBP.y), open=(1.-smoothstep(gap-.2,gap+.2,abs(vBP.x)))*fr;
  vec3 sh=mix(uPC,vec3(.012),(band(vBP.x/7.5,.36)+band(vBP.z/7.5,.36))*.42); sh=mix(sh,vec3(.75,.68,.6),(band(vBP.x/7.5+.5,.06)+band(vBP.z/7.5+.5,.06))*.35);
  float edge=(1.-smoothstep(.3,1.,abs(abs(vBP.x)-gap-.5)))*fr; c=mix(c,sh*clamp(lum*.9+.55,0.,1.1)*(1.-edge*.55),smoothstep(uP.w-11.,uP.w-10.,vBP.z)*(1.-open)); }
 else if(uP.x>0.&&up>0.){ float x=(vBP.x+vBP.y*.6)/uP.y, z=vBP.z/uP.y, m=0.;
  if(uP.x<1.5) m=band(z,.45); else if(uP.x<2.5) m=band(x*1.6,.22); else if(uP.x<3.5) m=band(x,.3)*.6+band(z,.3)*.6; else if(uP.x<4.5) m=1.-smoothstep(.22,.34,length(fract(vec2(x,z)*1.2)-.5));
  else if(uP.x<5.5) m=1.-smoothstep(4.,4.6,abs(vBP.z-uP.w-31.)); else m=smoothstep(uP.w+36.,uP.w+37.,vBP.z);
  c=mix(c,uPC*clamp(lum*2.1+.08,0.,1.1),clamp(m,0.,1.)*up*uP.z*(1.-smoothstep(uP.w+52.,uP.w+55.,vBP.z))); }
 diffuseColor.rgb=mix(c,diffuseColor.rgb*uS,sk); }`;
const SKIN = on => `#include <lights_fragment_end>
 #if NUM_DIR_LIGHTS > 0
 { float sk=${on}, nl=dot(normal,directionalLights[0].direction), rim=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.); vec3 sun=directionalLights[0].color*diffuseColor.rgb*sk; reflectedLight.directDiffuse+=sun*vec3(.42,.12,.06)*exp(-nl*nl*9.)*.16; reflectedLight.directDiffuse+=sun*vec3(.5,.16,.08)*pow(max(dot(normalize(vViewPosition),-directionalLights[0].direction),0.),4.)*rim*.35; reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(1.10,.99,.95),sk); }
 #endif`;
const matCache = new Map(), keep = (key, make) => matCache.get(key) || matCache.set(key, make()).get(key);
const v4 = a => new THREE.Vector4(...a), colA = (hex, a) => { const c = new THREE.Color(hex); return new THREE.Vector4(c.r, c.g, c.b, a); };
export function headMat(map, name, L) {
  const M = META[name] || {}, ht = HAIR[L.hair] || [0, 0, 0, 0], fh = M.lm ? L.fh : [0, 0, 0, 0];
  return keep('h' + map.uuid + L.tone + L.hair + fh, () => {
    const a = new THREE.MeshStandardMaterial({ map, roughness: .78, envMapIntensity: .7 }); a.color.set(L.tone);
    a.onBeforeCompile = s => { s.uniforms.uLM = { value: v4(M.lm || [512, 412, 48, 368]) }; s.uniforms.uFH = { value: v4(fh) }; s.uniforms.uHT = { value: v4(ht) }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD_FN).replace('#include <map_fragment>', HEAD_MAP).replace('#include <lights_fragment_end>', SKIN('1.')); };
    a.customProgramCacheKey = () => 'skin2'; return a;
  });
}
export function clothMat(T, name, bipY, L) {
  const M = META[name] || {};
  return keep('b' + name + L.tint + (L.re || 0) + (L.bot || '') + L.tone + (L.pat || 0) + L.pc, () => {
    const a = new THREE.MeshStandardMaterial({ map: T.body, roughness: .88, envMapIntensity: .7 }); if (!T.mask) return a;
    a.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uM: { value: T.mask }, uT: { value: colA(L.tint, L.re || 0) }, uB: { value: L.bot ? colA(L.bot, 1) : colA(L.re ? '#ffffff' : L.tint, 0) }, uS: { value: new THREE.Color(L.tone) }, uPC: { value: new THREE.Color(L.pc) }, uP: { value: v4([L.pat || 0, [0, 7, 5, 9, 6, 1, 1][L.pat] || 1, [0, .8, .7, .55, .85, .95, .9][L.pat] || 0, M.waist || bipY + 10]) } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBP=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + CLOTH_FN).replace('#include <map_fragment>', CLOTH_MAP).replace('#include <lights_fragment_end>', SKIN('texture2D(uM,vMapUv).r'));
    };
    a.customProgramCacheKey = () => 'cloth2'; return a;
  });
}
export function hairMat(map, L) {
  const ht = HAIR[L.hair] || [0, 0, 0, 0];
  return keep('o' + map.uuid + L.hair, () => {
    const h = new THREE.MeshStandardMaterial({ map, alphaTest: .3, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .5 }); h.color.setScalar(1.35);
    h.onBeforeCompile = s => { s.uniforms.uHT = { value: v4(ht) }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uHT;').replace('#include <map_fragment>', '#include <map_fragment>\nif(uHT.a>0.){ float l=pow(max(dot(diffuseColor.rgb,vec3(.3,.5,.2))/1.35,0.),.4545); diffuseColor.rgb=mix(diffuseColor.rgb,uHT.rgb*pow(clamp(l*uHT.a,0.,.8),2.2),.8); }').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(normalize(vNormal)*.6+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*.7); vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular*=.1; reflectedLight.indirectSpecular*=.2;'); };
    h.customProgramCacheKey = () => 'hair2'; return h;
  });
}

// ---- accessories. Everything is drawn in "standing" axes (x to the left, y up in cm from the floor, z forward)
// on the resting body, then hung on a bone, so it follows every pose and every face shape.
let accM; export const ACC_MAT = () => accM ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .08, side: THREE.DoubleSide });
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), tmpC = new THREE.Color();
const paint = (g, hex) => { g.deleteAttribute('uv'); tmpC.set(hex); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) tmpC.toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const box = (w, h, d, x, y, z, c) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
const tube = (pts, r, c, seg = 12) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 5, false), c);
// a rounded box: a ball pushed out towards its corners
function pad(hx, hy, hz, x, y, z, c, k = .5) { const g = new THREE.SphereGeometry(1, 18, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.sign(v) * Math.pow(Math.abs(v), k)); p.setXYZ(i, q[0] * hx, q[1] * hy, q[2] * hz); } g.computeVertexNormals(); return paint(g.translate(x, y, z), c); }
// a flat strap through the points, `w` wide across x
function ribbon(pts, w, c, seg = 20) {
  const cv = new THREE.CatmullRomCurve3(pts), pos = [], idx = []; for (let i = 0; i <= seg; i++) { const p = cv.getPoint(i / seg); pos.push(p.x - w / 2, p.y, p.z, p.x + w / 2, p.y, p.z); if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); return paint(g, c);
}
const profiles = new Map();
function profile(name, g, m) {
  const key = name + g.uuid; if (profiles.has(key)) return profiles.get(key);
  const P = g.attributes.position.array, SI = g.attributes.skinIndex.array, SW = g.attributes.skinWeight.array, names = m.use.map(i => m.bones[i].n.replace('Bip01_', '')), bind = new THREE.Matrix4().fromArray(m.bind), inv = bind.clone().invert();
  const head = m.use.map(i => { for (let b = i; b >= 0; b = m.bones[b].p) if (/_Head$/.test(m.bones[b].n)) return true; return false; }), torso = names.map(n => /Pelvis|Spine|Clavicle|Neck/.test(n)), arm = names.map(n => /^L_(Forearm|Hand)/.test(n));
  const sets = { head: [], torso: [], arm: [] }; for (let i = 0; i < P.length / 3; i++) { let h = 0, t = 0, a = 0; for (let j = 0; j < 4; j++) { const w = SW[i * 4 + j] / 255, b = SI[i * 4 + j]; if (head[b]) h += w; if (torso[b]) t += w; if (arm[b]) a += w; } const p = V3(P[i * 3], P[i * 3 + 2], -P[i * 3 + 1]); if (h > .4) sets.head.push(p); if (t > .4) sets.torso.push(p); if (a > .5) sets.arm.push(p); }
  const where = n => { const k = names.indexOf(n), p = V3().setFromMatrixPosition(inv.clone().multiply(new THREE.Matrix4().fromArray(m.inv[k]).invert())); return V3(p.x, p.z, -p.y); };
  const far = (set, test, f, d) => { let b = null; for (const p of set) if (test(p)) { const v = f(p); if (b === null || v > b) b = v; } return b ?? d; };
  const eye = where('LEye'), ey = eye.y, Pf = {
    k: n => names.indexOf(n), where, sets, eye, top: far(sets.head, () => true, p => p.y, ey + 11),
    front: (y, hw = 7) => far(sets.torso, p => Math.abs(p.y - y) < 3 && Math.abs(p.x) < hw, p => p.z, 10), back: (y, hw = 9) => -far(sets.torso, p => Math.abs(p.y - y) < 3 && Math.abs(p.x) < hw, p => -p.z, 10),
    shoulder: far(sets.torso, p => Math.abs(Math.abs(p.x) - 9) < 2.5, p => p.y, where('Neck').y - 2),
    ear: far(sets.head, p => Math.abs(p.y - ey + 1.5) < 2 && Math.abs(p.z - eye.z + 8) < 3, p => Math.abs(p.x), 8),
    temple: far(sets.head, p => Math.abs(p.y - ey) < 1.5 && p.z > eye.z - 6 && p.z < eye.z - 2.5, p => Math.abs(p.x), 7),
    at: (x, y, side = 1) => side * far(sets.torso, p => Math.abs(p.y - y) < 3.5 && Math.abs(p.x - x) < 3.5, p => side * p.z, side * 8),
    bridge: far(sets.head, p => Math.abs(p.y - ey) < 1.2 && Math.abs(p.x) < 1.4, p => p.z, eye.z + 2.4)
  };
  profiles.set(key, Pf); return Pf;
}
export function dress(name, g, m, L) {
  const A = L.acc; if (!Object.keys(A).length) return null;
  const P = profile(name, g, m), parts = [], toBind = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1);
  const B = { head: P.k('Head'), s2: P.k('Spine2'), s1: P.k('Spine1'), hip: P.k('Pelvis'), lt: P.k('L_Thigh'), rt: P.k('R_Thigh'), lf: P.k('L_Forearm'), neck: P.k('Neck') };
  // `w` is a bone, or a function of the point giving [bone, bone, share of the second]
  const add = (geo, w) => { const p = geo.attributes.position, n = p.count, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const [a, b, k] = typeof w === 'function' ? w(p.getX(i), p.getY(i), p.getZ(i)) : [w, 0, 0]; si[i * 4] = a; si[i * 4 + 1] = b; sw[i * 4] = 1 - k; sw[i * 4 + 1] = k; } geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); parts.push(geo.applyMatrix4(toBind)); };
  const E = P.eye, ey = E.y, ex = Math.abs(E.x), neck = P.where('Neck').y, chest = neck - 20;
  if (A.glasses) {
    const z = P.bridge + .35, r = A.glasses === 4 ? 2.55 : A.glasses === 2 ? 2.25 : 2.15, t = A.glasses > 2 ? .3 : .17, sq = A.glasses === 2 || A.glasses === 3;
    for (const s of [-1, 1]) {
      const ring = new THREE.TorusGeometry(r, t, 5, sq ? 4 : 20); if (A.glasses === 4) { const lens = new THREE.CircleGeometry(r, 20); lens.scale(1.08, .86, 1); ring.scale(1.08, .86, 1); add(paint(lens.translate(s * ex, ey - .15, z), '#08090c'), B.head); add(box(1.5, .24, .05, s * ex - .45, ey + .65, z + .06, '#5a6c8c'), B.head); } if (sq) { ring.rotateZ(Math.PI / 4); ring.scale(1.22, .9, 1); } add(paint(ring.translate(s * ex, ey - .15, z), A.gc), B.head);
      const out = s * (ex + r * .98), side = s * (P.temple + .15); add(tube([V3(out, ey + .45, z), V3(side, ey + .4, z - 3), V3(side, ey, E.z - 8), V3(side * .94, ey - 2, E.z - 9.4)], .16, A.gc, 10), B.head);
    }
    add(tube([V3(-ex + r * .8, ey + .45, z), V3(0, ey + .85, z + .2), V3(ex - r * .8, ey + .45, z)], .17, A.gc, 6), B.head);
  }
  if (A.cap) {
    const y0 = ey + 3.4, Q = P.sets.head.filter(p => p.y > y0); let hx = 7, z0 = -9, z1 = 9; for (const p of Q) { hx = Math.max(hx, Math.abs(p.x)); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    const c = (z0 + z1) / 2, rx = hx + .2, ry = P.top - y0 - .1, rz = (z1 - z0) / 2 + .2; let k = 1; for (const p of Q) k = Math.max(k, Math.hypot(p.x / rx, (p.y - y0) / ry, (p.z - c) / rz)); k = Math.min(k, 1.09) * 1.01;
    const dome = new THREE.SphereGeometry(1, 22, 9, 0, Math.PI * 2, 0, Math.PI * .52); dome.scale(rx * k, ry * k, rz * k); add(paint(dome.translate(0, y0, c), A.cap), B.head);
    const dir = A.back ? -1 : 1, brim = new THREE.CylinderGeometry(rx * k, rx * k, .45, 18, 1, false, -Math.PI / 2, Math.PI); brim.scale(1, 1, .85); if (dir < 0) brim.rotateY(Math.PI); brim.rotateX(dir * .24); add(paint(brim.translate(0, y0 + .5, c + dir * rz * k * .78), tmpC.set(A.cap).multiplyScalar(.7).getStyle()), B.head);
    add(paint(new THREE.SphereGeometry(.8, 8, 6).translate(0, y0 + ry * k, c), A.cap), B.head);
  }
  if (A.phones) {
    const y = ey - 1.6, z = E.z - 8, x = P.ear + .9;
    for (const s of [-1, 1]) { add(paint(new THREE.CylinderGeometry(2.7, 2.9, 1.9, 16).rotateZ(Math.PI / 2).translate(s * x, y, z), A.phones), B.head); add(paint(new THREE.TorusGeometry(2.3, .5, 6, 16).rotateY(Math.PI / 2).translate(s * (x - .9), y, z), '#2a2b30'), B.head); }
    add(tube([V3(-x, y + 2.4, z), V3(-x * .86, P.top - 2, z), V3(0, P.top + .9, z), V3(x * .86, P.top - 2, z), V3(x, y + 2.4, z)], .55, A.phones, 22), B.head);
  }
  if (A.buds) {
    const y = neck - 1, f = s => V3(s * 5.4, y - 3.5, P.front(y - 3.5) + .7), back = P.back(neck + 1, 5);
    add(tube([f(1), V3(6.8, y + 1, (P.front(y) + back) / 2 + 1), V3(0, neck + 3, back - .4), V3(-6.8, y + 1, (P.front(y) + back) / 2 + 1), f(-1)], .6, A.buds, 20), B.s2);
    for (const s of [-1, 1]) { add(tube([f(s), V3(s * 4.4, y - 8, P.front(y - 8) + .8), V3(s * 3.4, y - 13, P.front(y - 13) + .9)], .16, '#15161a', 8), B.s2); add(paint(new THREE.SphereGeometry(.75, 8, 6).translate(s * 3.4, y - 13.4, P.front(y - 13) + .9), A.buds), B.s2); }
  }
  if (A.studs) for (const s of [-1, 1]) add(paint(new THREE.SphereGeometry(.55, 8, 6).translate(s * (P.ear + .05), ey - 3.6, E.z - 8.2), A.studs), B.head);
  if (A.bag) {
    const mid = chest + 2, bz = Math.min(P.back(mid), P.back(mid + 10), P.back(mid - 10)), dk = tmpC.set(A.bag).multiplyScalar(.62).getStyle(), lt = tmpC.set(A.bag).offsetHSL(0, 0, .07).getStyle(), up = (x, y) => [x > 0 ? B.s2 : B.s2, B.s1, Math.max(0, Math.min(1, (chest - y) / 14))];
    add(pad(13.5, 17, 6.6, 0, mid - 2, bz - 5.6, A.bag), up); add(pad(10, 8.5, 2.6, 0, mid - 8, bz - 12, lt), up); add(box(13, .7, .5, 0, mid - 1.5, bz - 14.2, dk), up);
    add(tube([V3(-4, mid + 14, bz - 5), V3(0, mid + 18, bz - 5), V3(4, mid + 14, bz - 5)], .6, dk, 8), up);
    for (const s of [-1, 1]) { const x = s * 9.4, y = P.shoulder; add(ribbon([V3(x * .8, mid + 11, bz - 2), V3(x * .9, y - .6, P.back(y - 4) - .6), V3(x, y + .7, (P.front(y - 5) + P.back(y - 5)) / 2), V3(x, y - 5, P.front(y - 5, 13) + .7), V3(x * 1.05, chest + 2, P.front(chest + 2, 13) + .8), V3(x * 1.25, chest - 8, P.front(chest - 8, 14) + .4), V3(x * 1.5, chest - 12, 0), V3(x, mid - 13, bz - 1)], 3.4, dk, 30), up); }
  }
  if (A.lanyard) {
    const yb = chest - 4;
    for (const s of [-1, 1]) add(ribbon([V3(s * 5.6, neck - 1, P.front(neck - 2, 8) + .2), V3(s * 4, neck - 9, P.front(neck - 9) + .75), V3(s * 1.6, chest + 2, P.front(chest + 2) + .85), V3(s * .7, yb + 4, P.front(yb + 3) + 1)], 1.1, A.lanyard, 14), B.s2);
    const z = P.front(yb) + 1.15; add(box(6.4, 8.6, .35, 0, yb, z, '#f4f2ec'), B.s2); add(box(6.4, 1.9, .4, 0, yb + 3.3, z + .05, A.lanyard), B.s2); add(box(2.6, 3.2, .4, -1.4, yb - .2, z + .05, '#8a6a52'), B.s2); add(box(2.2, .5, .4, 1.4, yb + .6, z + .05, '#3a3d44'), B.s2); add(box(2.2, .5, .4, 1.4, yb - .8, z + .05, '#3a3d44'), B.s2);
  }
  if (A.watch) {
    const a = P.where('L_Forearm'), h = P.where('L_Hand'), d = h.clone().sub(a).normalize(), c = h.clone().addScaledVector(d, -2.2); let r = 2.4;
    for (const p of P.sets.arm) { const q = p.clone().sub(c), t = q.dot(d); if (Math.abs(t) < 1.6) r = Math.max(r, q.addScaledVector(d, -t).length()); }
    r = Math.min(r, 3.8) + .12; const turn = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d);
    add(paint(new THREE.TorusGeometry(r, .45, 5, 16).applyQuaternion(turn).translate(c.x, c.y, c.z), '#1c1d21'), B.lf);
    const out = V3(d.y, -d.x, 0).normalize(); if (out.x < 0) out.negate(); add(paint(new THREE.CylinderGeometry(1.7, 1.7, .9, 14).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), out)).translate(c.x + out.x * r, c.y + out.y * r, c.z), A.watch), B.lf);
  }
  if (A.towel) { const y = P.shoulder, x = 10, up = (x, y, z, side) => V3(x, y, P.at(x, y, side) + side * 1.1); add(ribbon([up(x, chest - 4, 0, 1), up(x, chest + 4, 0, 1), up(x, y - 6, 0, 1), V3(x * .95, y + 1.5, (P.at(x, y - 5) + P.at(x, y - 5, -1)) / 2), up(x, y - 6, 0, -1), up(x, chest + 2, 0, -1)], 6, A.towel, 26), B.s2); }
  if (A.apron) {
    const hip = P.where('Pelvis').y, y1 = chest + 8, y0 = hip - 34, R = 20, C = 8, pos = [], idx = []; let z = 0;
    for (let i = 0; i <= R; i++) { const y = y1 + (y0 - y1) * i / R, hw = y > hip + 12 ? 9 + (y1 - y) * .25 : 17; z = y > hip - 6 ? Math.max(P.front(y, 10), P.front(y - 4, 10), P.front(y + 4, 10)) + 1.7 : z - .06; for (let j = 0; j <= C; j++) { const u = j / C * 2 - 1; pos.push(u * Math.min(17, hw), y, z - u * u * 3); if (i && j) { const q = i * (C + 1) + j; idx.push(q - C - 2, q - C - 1, q - 1, q - 1, q - C - 1, q); } } }
    const ap = new THREE.BufferGeometry(); ap.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ap.setIndex(idx); ap.computeVertexNormals(); ap.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    add(paint(ap, A.apron), (x, y) => y > chest - 8 ? [B.s2, B.s1, Math.max(0, Math.min(1, (chest + 2 - y) / 10))] : y > hip + 2 ? [B.s1, B.hip, Math.max(0, Math.min(1, (chest - 8 - y) / 12))] : [B.hip, x > 0 ? B.lt : B.rt, Math.min(.85, (hip + 2 - y) / 24) * Math.min(1, Math.abs(x) / 5 + .25)]);
    for (const s of [-1, 1]) add(ribbon([V3(s * 8.5, y1 - .5, P.front(y1, 10) + 1), V3(s * 6, neck - 3, P.front(neck - 4, 8) + .6), V3(s * 3, neck + 2, P.back(neck, 6) + 3)], 1.4, A.apron, 10), B.s2);
  }
  if (!parts.length) return null;
  const out = mergeGeometries(parts, false); for (const q of parts) q.dispose();
  return out;
}

// ---- things held in the hand, in metres; one shared shape each
const props = {};
export function prop(kind) {
  if (props[kind]) return new THREE.Mesh(props[kind], ACC_MAT());
  const L = [];
  if (kind === 'cup') L.push(paint(new THREE.CylinderGeometry(.036, .029, .095, 14, 1, true), '#c9ced4'), paint(new THREE.TorusGeometry(.036, .003, 5, 14).rotateX(Math.PI / 2).translate(0, .047, 0), '#e6e9ec'), paint(new THREE.CircleGeometry(.033, 14).rotateX(-Math.PI / 2).translate(0, .034, 0), '#a4642f'), paint(new THREE.CircleGeometry(.029, 14).rotateX(Math.PI / 2).translate(0, -.047, 0), '#aab0b6'));
  if (kind === 'phone') L.push(box(.076, .155, .01, 0, 0, 0, '#121318'), box(.064, .135, .002, 0, 0, -.006, '#5b8fd6'), box(.018, .018, .004, -.02, .055, .006, '#2a2d34'));
  if (kind === 'umbrella') { L.push(paint(new THREE.CylinderGeometry(.007, .007, .78, 6).translate(0, .33, 0), '#b9bec4'), paint(new THREE.TorusGeometry(.035, .01, 6, 10, Math.PI).rotateZ(Math.PI).translate(.035, -.06, 0), '#3a2a1c')); const c = new THREE.ConeGeometry(.56, .2, 10, 1, true); L.push(paint(c.translate(0, .72, 0), '#263b63'), paint(new THREE.ConeGeometry(.012, .06, 5).translate(0, .85, 0), '#b9bec4')); }
  if (kind === 'broom') { L.push(paint(new THREE.CylinderGeometry(.013, .013, 1.1, 7).translate(0, -.34, 0), '#8a6236')); const h = new THREE.ConeGeometry(.15, .34, 12, 4, true); h.scale(1, 1, .45); L.push(paint(h.translate(0, -1.02, 0), '#b58a43'), paint(new THREE.TorusGeometry(.03, .012, 6, 10).rotateX(Math.PI / 2).translate(0, -.87, 0), '#7a2f24')); }
  props[kind] = mergeGeometries(L, false); for (const q of L) q.dispose();
  return new THREE.Mesh(props[kind], ACC_MAT());
}
