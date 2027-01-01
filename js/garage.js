// The vehicles' shapes (assets/cars.js, made by tools/garage/) and how they are drawn: one draw for the body, one for the glass,
// one for the wheels and one for the shade underneath; far away a single light copy. Lamps, blinkers and the steering wheel move in the shader.
import * as THREE from 'three';
import { canvas, tex, rng } from './tex.js';

await new Promise(done => { const s = document.createElement('script'); s.src = 'assets/cars.js?v=64ccea16'; s.onload = s.onerror = done; document.head.appendChild(s); });
// if the shapes cannot be fetched or unpacked (a very old browser), vehicles.js draws its own simple ones instead
let HEAD = {}, BIN = null;
try {
  const P = window.MM_CARS;
  BIN = await new Response(new Blob([Uint8Array.from(atob(P.b), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  HEAD = P.h; P.b = '';
} catch (e) { console.warn('vehicle shapes not loaded', e); }

const COLOR = { auto: '#f2b40c', hatch: '#b8241f', saloon: '#f0b81a', jeep: '#3f5c3a', bike: '#8d1420', cycle: '#175a3a', bus: '#b3221c' };

/* ---------- one picture for every painted word, tread, weave and number plate ---------- */
let ATLAS = null, BUMP = null;
function atlas() {
  if (ATLAS) return ATLAS;
  const R = rng(9), W = 1024;
  const c = canvas(W, W, g => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, W);
    const box = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const grain = (x, y, w, h, n, lo, hi, s = 2) => { for (let i = 0; i < n; i++) { const v = lo + R() * (hi - lo) | 0; box(x + R() * (w - s), y + R() * (h - s), s, s, `rgb(${v},${v},${v})`); } };
    const text = (t, x, y, size, col, o = {}) => { g.fillStyle = col; g.font = `${o.w || 800} ${size}px ${o.f || 'Arial'}`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = size / 7; g.lineJoin = 'round'; g.strokeText(t, x, y, o.max); } g.fillText(t, x, y, o.max); };
    // tyre tread: slanted cuts
    box(0, 224, 256, 128, '#d8d8d8'); g.strokeStyle = '#5a5a5a'; g.lineWidth = 7; for (let x = -32; x < 300; x += 32) { g.beginPath(); g.moveTo(x, 224); g.lineTo(x + 24, 288); g.lineTo(x, 352); g.stroke(); } grain(0, 224, 256, 128, 900, 140, 240);
    // ribbed floor mat
    box(0, 352, 256, 128, '#cfcfcf'); for (let x = 0; x < 256; x += 12) box(x, 352, 5, 128, '#8a8a8a'); grain(0, 352, 256, 128, 700, 120, 230);
    // canvas and seat cloth
    box(256, 224, 256, 256, '#dedede'); for (let i = 0; i < 256; i += 3) { box(256 + i, 224, 1, 256, 'rgba(0,0,0,.13)'); box(256, 224 + i, 256, 1, 'rgba(255,255,255,.35)'); } grain(256, 224, 256, 256, 3500, 150, 255);
    box(512, 224, 256, 256, '#e4e4e4'); grain(512, 224, 256, 256, 6000, 160, 255); for (const x of [552, 728]) { box(x - 3, 224, 6, 256, 'rgba(0,0,0,.35)'); g.setLineDash([6, 5]); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 7, 224); g.lineTo(x - 7, 480); g.moveTo(x + 7, 224); g.lineTo(x + 7, 480); g.stroke(); g.setLineDash([]); }
    box(768, 224, 256, 128, '#222'); for (let y = 232; y < 352; y += 14) box(768, y, 256, 6, '#999');
    // speedometer and fare meter
    g.fillStyle = '#0d1114'; g.beginPath(); g.arc(832, 416, 62, 0, 7); g.fill(); g.strokeStyle = '#e8e4d8'; for (let i = 0; i <= 16; i++) { const a = (.75 + i / 16 * 1.5) * Math.PI; g.lineWidth = i % 4 ? 2 : 4; g.beginPath(); g.moveTo(832 + Math.cos(a) * (i % 4 ? 50 : 45), 416 + Math.sin(a) * (i % 4 ? 50 : 45)); g.lineTo(832 + Math.cos(a) * 57, 416 + Math.sin(a) * 57); g.stroke(); } text('km/h', 832, 446, 17, '#e8e4d8'); g.strokeStyle = '#ff5533'; g.lineWidth = 4; g.beginPath(); g.moveTo(832, 416); g.lineTo(806, 390); g.stroke();
    box(896, 352, 128, 128, '#16191c'); box(904, 372, 112, 46, '#7fae4e'); text('23.00', 960, 396, 34, '#12240a', { f: 'Courier New' }); text('FARE METER', 960, 362, 14, '#ffd25a'); text('METER? KYA METER?', 960, 446, 12, '#e8e4d8', { max: 118 });
    // number plates (invented)
    const plate = (y, t, bg, fg = '#111') => { box(0, y, 256, 64, bg); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(4, y + 4, 248, 56); text(t, 128, y + 35, 31, fg, { max: 232 }); };
    plate(512, 'KL 01 AT 4207', '#f5c318'); plate(576, 'KL 01 BZ 2591', '#f2f0e8'); plate(640, 'KL 01 TX 0420', '#f5c318'); plate(704, 'KL 01 CJ 7744', '#f2f0e8'); plate(768, 'KL 01 MB 0151', '#f2f0e8'); plate(832, 'KL 01 CS 0830', '#f5c318');
    // the auto's painted back
    box(256, 512, 512, 160, '#6d1410'); g.strokeStyle = '#f5c318'; g.lineWidth = 7; g.strokeRect(263, 519, 498, 146); g.lineWidth = 2; g.strokeRect(274, 530, 476, 124);
    text('BURI NAZAR WALE', 512, 556, 34, '#ffe48a', { max: 420 }); text('TERI ATTENDANCE KAM', 512, 599, 42, '#fff', { edge: '#1c6b3a', max: 456 }); text('★  HORN  OK  PLEASE  ★', 512, 641, 22, '#ffd25a', { max: 420 });
    for (const [x, y] of [[300, 548], [724, 548], [300, 640], [724, 640]]) { for (let k = 0; k < 6; k++) { g.fillStyle = '#e8588a'; g.beginPath(); g.arc(x + Math.cos(k) * 10, y + Math.sin(k) * 10, 7, 0, 7); g.fill(); } g.fillStyle = '#ffd25a'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
    box(256, 672, 512, 64, '#121316'); text('~ CAMPUS SAVARI ~', 512, 705, 40, '#f5c318', { f: 'Georgia', w: 'italic 900' });
    box(512, 736, 256, 64, '#0e0f12'); text('ATTENDANCE EXPRESS', 640, 769, 23, '#ffd25a', { max: 248 });
    // side sticker, taxi sign, jeep lettering
    box(768, 576, 256, 96, '#f5f2e8'); text('CAMPUS', 896, 606, 34, '#b3221c'); text('SAFARI', 896, 646, 34, '#1c3f7a');
    box(768, 512, 256, 64, '#fbf6df'); text('TAXI', 896, 545, 48, '#111');
    box(768, 672, 256, 64, '#f2f0e8'); text('PONMUDI or BUST', 896, 705, 26, '#1d3524', { max: 244 });
    box(768, 736, 256, 64, '#16141a'); text('DhakDhak 151', 896, 760, 34, '#f2c85a', { f: 'Georgia', w: 'italic 900', max: 248 }); text('151 cc  ·  0 ARREARS*', 896, 788, 15, '#e8e4d8', { max: 240 });
    // bus destination board
    box(0, 896, 1024, 128, '#101418'); g.strokeStyle = '#f2a93b'; g.lineWidth = 6; g.strokeRect(5, 901, 1014, 118); text('IISER TVM CAMPUS SHUTTLE', 512, 962, 62, '#ffd25a', { max: 980 });
  });
  ATLAS = tex(c, { repeat: false });
  return ATLAS;
}
function bump() { // the raised weave, ribs and tread, taken from the same picture
  if (!BUMP) { const a = atlas().image; BUMP = tex(canvas(512, 512, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); g.drawImage(a, 0, 224, 768, 256, 0, 112, 384, 128); }), { srgb: false, repeat: false }); }
  return BUMP;
}

/* ---------- materials ---------- */
const SKY = { value: 1 }, low = () => globalThis.G?.quality === 'low' || globalThis.G?.lite;
const VERT = `#include <common>
attribute vec4 mm; varying vec4 vMm; uniform float uSteer, uFork, uCrank, uNoSign; uniform vec3 uPivot, uFPivot, uFAxis, uBB;
vec3 mmRot(vec3 v, vec3 k, float a) { return v * cos(a) + cross(k, v) * sin(a) + k * dot(k, v) * (1. - cos(a)); }`;
const REFLECT = `{ vec3 wn = inverseTransformDirection(normal, viewMatrix), wv = inverseTransformDirection(normalize(vViewPosition), viewMatrix), rf = reflect(-wv, wn);
  float fr = .045 + .955 * pow(1. - saturate(dot(wn, wv)), 5.), gl = 1. - roughnessFactor; gl *= gl;
  vec3 sky = mix(vec3(.74, .82, .9), vec3(.2, .38, .75), smoothstep(.04, .75, rf.y)); sky = mix(vec3(.1, .095, .08), sky, smoothstep(-.14, .04, rf.y)); sky += vec3(.55, .52, .45) * exp(-abs(rf.y - .09) * 16.);
  `;
function skin(m, U, glass) {
  const k = glass ? 1.5 : low() ? .6 : .34;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uSky: SKY });
    s.vertexShader = s.vertexShader.replace('#include <common>', VERT)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
vMm = mm; int mmId = int(mm.w * 255. + .5); vec3 mmAxis = vec3(0., .4078, .9131);
if (mmId == 5) objectNormal = mmRot(objectNormal, mmAxis, uSteer); if (mmId == 7) objectNormal = mmRot(objectNormal, uFAxis, uFork); if (mmId == 9) objectNormal = mmRot(objectNormal, vec3(1., 0., 0.), uCrank);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
if (mmId == 5) transformed = uPivot + mmRot(transformed - uPivot, mmAxis, uSteer); if (mmId == 7) transformed = uFPivot + mmRot(transformed - uFPivot, uFAxis, uFork);
if (mmId == 9) transformed = uBB + mmRot(transformed - uBB, vec3(1., 0., 0.), uCrank); if (mmId == 8 && uNoSign > .5) transformed = vec3(0.); if (mmId > 9 && mmId < 12) transformed.yz += (mmId == 10 ? .17 : -.17) * vec2(cos(uCrank) - 1., sin(uCrank));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vMm; uniform vec3 uPaint; uniform vec4 uLamp; uniform float uDial, uSky;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor *= vColor; diffuseColor.rgb *= mix(vec3(1.), uPaint, vMm.z);' + (glass ? '' : '\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(.03, .027, .025);'))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gl_FrontFacing ? vMm.x : .95;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gl_FrontFacing ? vMm.y : 0.;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= vMm.z;\n#endif')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ int id = int(vMm.w * 255. + .5); float e = id == 1 ? uLamp.x : id == 2 ? uLamp.y : id == 3 ? uLamp.z : id == 4 ? uLamp.w : id == 6 ? uDial : 0.; totalEmissiveRadiance += diffuseColor.rgb * e; }
${REFLECT}${glass ? 'totalEmissiveRadiance += sky * uSky * (.08 + fr * .9); diffuseColor.a = mix(diffuseColor.a, .92, fr);' : `if (gl_FrontFacing) totalEmissiveRadiance += sky * uSky * gl * mix(vec3(fr), diffuseColor.rgb, metalnessFactor) * ${k.toFixed(2)};`} }`);
  };
  m.customProgramCacheKey = () => 'garage' + (glass ? 'g' : 'b') + k;
  return m;
}
function uniforms(color, P) {
  const v = a => new THREE.Vector3(...(a || [0, 0, 0]));
  return { uPaint: { value: new THREE.Color(color) }, uLamp: { value: new THREE.Vector4() }, uDial: { value: 0 }, uSteer: { value: 0 }, uFork: { value: 0 }, uCrank: { value: 0 }, uNoSign: { value: 0 }, uBB: { value: v(P.crank) }, uPivot: { value: v(P.wheel) }, uFPivot: { value: v(P.fork) }, uFAxis: { value: v(P.forkaxis || [0, 1, 0]).normalize() } };
}
function solid(U) {
  const o = { vertexColors: true, map: atlas(), side: THREE.DoubleSide, roughness: 1, metalness: 1 };
  const m = low() ? new THREE.MeshStandardMaterial(o) : new THREE.MeshPhysicalMaterial({ ...o, clearcoat: 1, clearcoatRoughness: .06, bumpMap: bump(), bumpScale: .6 });
  return skin(m, U, false);
}
let GLASSM = null, WHEELM = null, SHADEM = null;
const glassMat = () => GLASSM ||= skin(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 1, metalness: 1 }), uniforms('#ffffff', {}), true);
const wheelMat = () => WHEELM ||= solid(uniforms('#ffffff', {}));
const shadeMat = () => SHADEM ||= new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, map: tex(canvas(128, 128, g => { g.filter = 'blur(11px)'; g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.roundRect(24, 20, 80, 88, 22); g.fill(); g.filter = 'blur(6px)'; g.fillStyle = 'rgba(0,0,0,.34)'; g.beginPath(); g.roundRect(34, 30, 60, 68, 14); g.fill(); }), { repeat: false }) });

/* ---------- shapes, unpacked once and shared by every copy ---------- */
function geo(p) {
  if (!p) return null; const g = new THREE.BufferGeometry(), n = p.nv;
  const q = new Int16Array(BIN, p.p, n * 3), f = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) f[i] = q[i] / 32767 * p.s;
  g.setAttribute('position', new THREE.BufferAttribute(f, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(BIN, p.n, n * 3), 3, true));
  g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(BIN, p.u, n * 2), 2, true));
  g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(BIN, p.c, n * 4), 4, true));
  g.setAttribute('mm', new THREE.BufferAttribute(new Uint8Array(BIN, p.m, n * 4), 4, true));
  g.setIndex(new THREE.BufferAttribute(new (p.w ? Uint32Array : Uint16Array)(BIN, p.i, p.ni), 1));
  g.addGroup(0, p.ni, 0); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
const CACHE = {};
const shapes = kind => CACHE[kind] ||= (d => ({ d, body: geo(d.body), glass: geo(d.glass), far: geo(d.far), wheel: geo(d.wheel), wheel2: geo(d.wheel2), doors: d.doors?.map(o => ({ at: o.at, body: geo(o.body), glass: geo(o.glass) })), shade: new THREE.PlaneGeometry(d.shadow[0], d.shadow[1]).rotateX(-Math.PI / 2).translate(0, .016, d.shadow[2]) }))(HEAD[kind]);
export const has = kind => !!HEAD[kind];

// a material in a list of one is left alone by lean.js fuse(), which would otherwise copy and strip these shapes
function mesh(g, m, cast = true) { const o = new THREE.Mesh(g, [m]); o.castShadow = cast; o.receiveShadow = true; return o; }

export function build(kind, color) {
  const S = shapes(kind), d = S.d, U = uniforms(color || COLOR[kind], d.pivot), mat = solid(U), two = kind === 'bike' || kind === 'cycle';
  U.uNoSign.value = color && color !== COLOR[kind] ? 1 : 0;     // a taxi painted another colour has no taxi sign
  const g = new THREE.Group(), near = new THREE.Group(), body = new THREE.Group(); near.add(body);
  const shell = mesh(S.body, mat); body.add(shell);
  if (S.glass) { const o = mesh(S.glass, glassMat(), false); o.renderOrder = 2; body.add(o); }
  const doors = S.doors?.map(o => { const leaf = new THREE.Group(); leaf.position.set(...o.at); leaf.add(mesh(o.body, mat)); if (o.glass) leaf.add(mesh(o.glass, glassMat(), false)); body.add(leaf); return leaf; });

  const hubs = [], spins = [], steer = []; let im = null, sync = null;
  d.wheels.forEach(([x, y, z, r, st], i) => {
    const h = two ? new THREE.Group() : new THREE.Object3D(), s = two ? new THREE.Group() : new THREE.Object3D(); h.position.set(x, y, z); hubs.push(h); spins.push([s, r]); if (st) steer.push(h);
    if (two) { s.add(mesh(i && S.wheel2 ? S.wheel2 : S.wheel, wheelMat())); h.add(s); near.add(h); }
  });
  if (!two) {
    im = new THREE.InstancedMesh(S.wheel, wheelMat(), hubs.length); im.castShadow = im.receiveShadow = true; near.add(im);
    const o = new THREE.Object3D(); o.rotation.order = 'YXZ';
    const H = hubs.slice(), T = spins.map(s => s[0]);   // own lists: other code may empty the ones in userData
    sync = () => { for (let i = 0; i < H.length; i++) { o.position.copy(H[i].position); o.rotation.set(T[i].rotation.x, H[i].rotation.y, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.instanceMatrix.needsUpdate = true; };
    sync(); im.computeBoundingSphere();
  }
  const far = mesh(S.far, mat), lod = new THREE.LOD(); lod.addLevel(near, 0); lod.addLevel(far, low() ? 28 : 40); g.add(lod);
  const shade = new THREE.Mesh(S.shade, shadeMat()); shade.renderOrder = 1; g.add(shade);

  // lamps: what the driving code last asked for, or by itself for anything that is moving after dark
  const L = { at: -1e9, drive: -1e9, brake: false, head: false, turn: 0 };
  const light = () => {
    const G = window.G, now = performance.now(), driven = now - L.drive < 300, moving = now - L.at < 600;
    SKY.value = G?.state.night ? .12 : G?.state.rain ? .55 : 1;
    const head = driven ? L.head : moving && !!G?.state.night, brake = driven && L.brake, blink = moving && now % 700 < 370 ? 2.4 : 0;
    U.uLamp.value.set(head ? 2.4 : 0, brake ? 3 : head ? .8 : 0, L.turn > .45 ? blink : 0, L.turn < -.45 ? blink : 0); U.uDial.value = head ? .9 : 0;
    if (!moving) U.uSteer.value = U.uFork.value = 0;
    if (kind === 'cycle') for (const c of body.children) if (c.userData.pedal !== undefined) U.uCrank.value = c.userData.pedal;   // the pedals stay under the rider's feet
  };
  shell.onBeforeRender = far.onBeforeRender = light;

  g.userData = {
    paint: color || COLOR[kind], kind, wheels: spins, steer, hubs, r: d.wheels[0][3], body, car: true, ownWheel: kind !== 'bus', sync: () => sync?.(),
    lamps: (brake, head) => { L.drive = performance.now(); L.brake = brake; L.head = head; },
    anim: s => { L.at = performance.now(); L.turn = s; U.uSteer.value = -Math.max(-.95, Math.min(.95, s * 1.7)); U.uFork.value = s * (two ? .3 : .5); }
  };
  if (doors) g.userData.doors = doors;
  return g;
}
