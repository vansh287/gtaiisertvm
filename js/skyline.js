// The skyline seen in photos: the sharp peak and the far double hump, the white water tower, the cream hill tower, the main gate, dawn mist and a rainbow.
import * as THREE from 'three';
import { rng, clamp, lerp } from './tex.js';
import { Mesher, col } from './buildings.js';

export const PATCH = { x0: 1250, x1: 2750, z0: -1750, z1: 1750 }; // this part of the coarse far mesh is replaced
const WATER = [110, 60], HILL = [80, -420], HOUSES = [-15.5, 11]; // gatehouses either side of the road, the left one beyond the lane that runs past the gate
const sq = (x, z, r) => ({ p: [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]] });
export const KEEP = [sq(...WATER, 6), sq(...HILL, 7), sq(-225, 223, 16)]; // no trees here

const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const along = (T, s) => { if (s <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (s <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (s - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };
const noise = (x, z) => { const h = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); }, i = Math.floor(x), j = Math.floor(z), u = sm(0, 1, x - i), v = sm(0, 1, z - j); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); };
const lines = list => { const o = [list[0][0]]; for (const [a, b, s] of list) { const n = Math.round((b - a) / s); for (let i = 1; i <= n; i++) o.push(a + (b - a) * i / n); } return o; };

// drop below the summit (metres) against distance south of it: long shoulder, small step, sharp top, steep face, long ridge
const PEAK = [[-1500, 370], [-1100, 320], [-850, 290], [-595, 252], [-430, 205], [-275, 136], [-160, 70], [-87, 33], [-43, 8], [0, 0], [43, 10], [72, 35], [116, 78], [135, 107], [155, 145], [305, 205], [500, 265], [900, 345], [1400, 405], [1750, 440]];
function ridge(G, T) {
  const low = G.quality === 'low', xs = lines([[1250, 1500, 62.5], [1500, 2000, low ? 41.7 : 31.25], [2000, 2750, 93.75]]), zs = lines([[-1750, -550, low ? 100 : 60], [-550, 150, low ? 35 : 25], [150, 1750, low ? 100 : 61.5]]);
  return sheet(T, xs.length, zs.length, (i, j) => {
    const x = xs[i], z = zs[j], dz = z + 250, far = T.farMesh(x, z), c = 905 - along(PEAK, dz), k = 1 - sm(140, 420, Math.abs(dz)), d = x - 1750, u = Math.abs(d), s = lerp(.55, 1.08, k);
    const shape = c - (d < 0 ? (u < 95 ? u * s : 95 * s + (u - 95) * .56) : u * .6);
    let base = far; if (d < 300) base = Math.min(base, d < -60 ? c - 110 - (-d - 60) * .6 : c - 15 + Math.max(0, d - 60) * .5);
    const bare = k * sm(c - 120, c - 40, shape) * (1 - sm(110, 200, u)), h = Math.max(base, shape) + (noise(x / 47, z / 41) - .5) * 17 * (1 - bare * .8) + (noise(x / 150, z / 170) - .5) * 26 * sm(70, 220, u + Math.abs(dz) * .6);
    const inset = Math.min(x - 1400, PATCH.x1 - x, z - PATCH.z0, PATCH.z1 - z), y = lerp(far, h, sm(0, 200, inset));
    // rock on the summit block, with a few pale bands lower on the face
    const rock = Math.max(k * Math.max(.5 * sm(850, 900, y), .95 * sm(5, 55, dz) * sm(715, 780, y) * (1 - sm(170, 260, dz))), .75 * sm(.58, .75, noise(x / 60, z / 90 + 9)) * sm(640, 730, y) * (1 - sm(150, 380, Math.abs(dz))) * (d < 40 ? 1 : 0));
    return [x, y, z, rock, sm(0, 350, inset) * sm(480, 700, y)];
  });
}
// the second, smaller mountain far to the right: two humps
function hump(G, T) {
  const A = 106 * Math.PI / 180, cx = 4500 * Math.sin(A), cz = -4500 * Math.cos(A), tx = Math.cos(A), tz = Math.sin(A), ss = lines([[-1500, -600, 150], [-600, 500, G.quality === 'low' ? 68.75 : 45.8], [500, 1500, 125]]), ws = lines([[-1100, -200, 150], [-200, 200, 66.7], [200, 1100, 150]]);
  const P = [[-1500, 500], [-800, 1100], [-520, 1275], [-330, 1360], [-245, 1315], [-120, 1440], [-30, 1380], [55, 1370], [165, 1430], [270, 1390], [430, 1270], [750, 1160], [1500, 500]];
  return sheet(T, ws.length, ss.length, (i, j) => { const w = ws[i], s = ss[j], x = cx - w * tz + s * tx, z = cz + w * tx + s * tz, far = T.farMesh(x, z), c = along(P, s), h = c - Math.abs(w) * .75 + (noise(x / 70, z / 70) - .5) * 24; return [x, h < far ? far - 45 : h, z, sm(c - 90, c - 20, h) * sm(1320, 1400, c) * .8, sm(1100, 1300, h) * .7]; });
}
function sheet(T, nx, nz, f) {
  const P = new Float32Array(nx * nz * 3), R = new Float32Array(nx * nz * 2), I = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, [x, y, z, r, c] = f(i, j); P.set([x, y, z], k * 3); R.set([r, c], k * 2); }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; I.push(a, c, b, b, c, d); }
  // both sheets must face upwards, whichever way their rows run
  const ux = P[3] - P[0], uz = P[5] - P[2], vx = P[nx * 3] - P[0], vz = P[nx * 3 + 2] - P[2]; if (vz * ux - vx * uz < 0) I.reverse();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('rock', new THREE.BufferAttribute(R, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// both mountains are one mesh, so one draw
function join(a, b) {
  const g = new THREE.BufferGeometry(), n = a.attributes.position.count; for (const k of ['position', 'normal', 'rock']) { const A = a.attributes[k], B = b.attributes[k], v = new Float32Array(A.array.length + B.array.length); v.set(A.array); v.set(B.array, A.array.length); g.setAttribute(k, new THREE.BufferAttribute(v, A.itemSize)); }
  g.setIndex([...a.index.array, ...Array.from(b.index.array, i => i + n)]); return g;
}
function rockMat(T) {
  const m = T.groundMat(false), was = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { was(s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rock; varying float vRock;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRock=rock.x;')
      // the summits stand out of the haze, fading in gradually so there is no seam
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_FOG\nvFogW=cameraPosition+(vFogW-cameraPosition)*(1.-.5*rock.y);\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRock;\nfloat rn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5453); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }').replace('float roughnessFactor=gRough;', `{ vec3 a=texture2D(uNoise,vec2((vW.x+vW.z)*.0061,vW.y*.0019)).rgb, b=texture2D(uNoise,vec2(vW.z,vW.y)*.017).rgb; float k=smoothstep(.18,.62,vRock+(b.g-.5)*.55);
 float st=rn(vec2((vW.x+vW.z*1.3)/21.,vW.y/85.))*.65+rn(vec2(vW.z/9.,vW.y/13.))*.35; vec3 rc=mix(vec3(.018,.015,.015),vec3(.125,.098,.082),smoothstep(.3,.68,st)); rc=mix(rc,vec3(.025,.042,.016),smoothstep(.62,.8,rn(vec2(vW.z/33.,vW.y/21.)))*.85); float tr=texture2D(uNoise,vec2(vW.x+vW.z,vW.z+vW.y*1.6)*.0125).b; diffuseColor.rgb=mix(diffuseColor.rgb*mix(.55,1.15,smoothstep(.3,.7,b.g))*mix(.7,1.2,smoothstep(.3,.7,tr)),rc,k); }
float roughnessFactor=gRough;`); };
  m.customProgramCacheKey = () => 'peak'; return m;
}

// where the gate stands and which way the road runs through it
function gateAxis(G) {
  const p = G.places.gate, l = G.terrain.lines.find(q => q.P.some(a => Math.hypot(a[0] - p.x, a[1] - p.z) < .1)), i = l ? Math.min(l.P.length - 2, l.P.findIndex(a => Math.hypot(a[0] - p.x, a[1] - p.z) < .1)) : 0, a = l ? Math.atan2(l.P[i + 1][0] - l.P[i][0], l.P[i + 1][1] - l.P[i][1]) : 0;
  return { p, l, a, y: G.heightAt(p.x, p.z) };
}
// its two boards join the building name boards, so they cost no extra draw
export function gateSigns(G) { const { p, a, y } = gateAxis(G); return [0, Math.PI].map(k => ['IISER TVM CAMPUS  ·  CARRY YOUR ID (AND HOPE)', p.x + Math.sin(a + k) * 2.34, y + 6.3, p.z + Math.cos(a + k) * 2.34, a + k, 9]); }

export function createSkyline(G, T, B) {
  const R = rng(91), group = new THREE.Group(); B.group.add(group);
  const wide = new THREE.Group(); G.scene.add(wide);
  wide.add(new THREE.Mesh(join(ridge(G, T), hump(G, T)), rockMat(T)));
  const plain = new Mesher(), roof = new Mesher(), glow = new Mesher(), C = Object.fromEntries(Object.entries({ white: '#f2efe8', cream: '#ecd9a6', red: '#a63a2e', tile: '#ffffff', dark: '#3a3d42', grey: '#8d8a84', green: '#3f6b2c', trunk: '#8b7a62', lamp: '#ffc779', strip: '#fff1d2', pane: '#ffb558' }).map(([k, v]) => [k, col(v)]));
  const ngon = (x, z, r, n, a0 = Math.PI / n) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; });
  const prism = (M, x, z, r, n, y0, y1, k) => { const P = ngon(x, z, r, n); for (let i = 0; i < n; i++) M.wall(P[(i + 1) % n], P[i], y0, y1, k, [0, 0, r, (y1 - y0) * .3]); M.cap(P, y1, k); };
  const cone = (x, z, r, n, y, h, k) => { const P = ngon(x, z, r, n); for (let i = 0; i < n; i++) { const a = P[(i + 1) % n], b = P[i], L = Math.hypot(a[0] - b[0], a[1] - b[1]) * .55; roof.tri([a[0], y, a[1]], [b[0], y, b[1]], [x, y + h, z], [0, 0], [L, 0], [L / 2, Math.hypot(r, h) * .55], k); plain.tri([b[0], y, b[1]], [a[0], y, a[1]], [x, y, z], [0, 0], [1, 0], [0, 1], C.cream); } };
  const foot = (x, z) => T.heightAt(x, z) - .8;
  // white water tower with a red cap
  { const [x, z] = WATER, y = T.heightAt(x, z); for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) plain.box(x + sx * 2.6, z + sz * 2.6, 1, 0, .34, .34, foot(x, z) - 1, y + 36, C.white, .3); for (let h = 9; h < 36; h += 9) for (const [dx, dz] of [[1, 0], [0, 1]]) for (const s of [-1, 1]) plain.box(x + dz * s * 2.6, z + dx * s * 2.6, dx, dz, 2.6, .16, y + h, y + h + .35, C.white, .3);
    prism(plain, x, z, 4.6, 10, y + 36, y + 37, C.white); prism(plain, x, z, 4, 10, y + 37, y + 43, C.white); prism(plain, x, z, 4.5, 10, y + 43, y + 43.6, C.red); cone(x, z, 5, 10, y + 43.6, 2.8, C.tile); G.physics.circle(x, z, 3.8); }
  // small cream tower with a red pyramid roof on the wooded hill
  { const [x, z] = HILL, y = T.heightAt(x, z), P = sq(x, z, 4.2).p; plain.box(x, z, 1, 0, 4.2, 4.2, foot(x, z) - 1, y + 25, C.cream, .3); plain.box(x, z, 1, 0, 4.6, 4.6, y + 20.4, y + 20.9, C.white, .3); cone(x, z, 8, 4, y + 25, 5.2, C.tile); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const s of [-1.6, 1.6]) glow.box(x + a * 4.22 + b * s, z + b * 4.22 - a * s, b, -a, .6, .05, y + 21.8, y + 23.4, C.pane); for (let i = 0; i < 4; i++) G.physics.wall(P[i][0], P[i][1], P[(i + 1) % 4][0], P[(i + 1) % 4][1]); }
  // main gate: a wide white portal under a red sloping roof, gatehouses either side, palms and warm lamps along the road
  { const { p, l, a, y } = gateAxis(G), fx = Math.sin(a), fz = Math.cos(a), rx = fz, rz = -fx, at = (s, f) => [p.x + rx * s + fx * f, p.z + rz * s + fz * f];
    const box = (M, s, f, hs, hf, y0, y1, k) => M.box(...at(s, f), rx, rz, hs, hf, y0, y1, k, .3);
    // a roof with two slopes across the road and closed ends
    const gable = (s, hs, hf, y0, h, k) => { const q = (u, v, yy) => { const [x, z] = at(s + u, v); return [x, yy, z]; }, L = hs * 1.1, S = Math.hypot(hf, h) * .55; for (const e of [-1, 1]) { const A = q(-hs * e, hf * e, y0), Bb = q(hs * e, hf * e, y0), Cc = q(hs * e * .86, 0, y0 + h), D = q(-hs * e * .86, 0, y0 + h); roof.tri(A, Bb, Cc, [0, 0], [L, 0], [L, S], k); roof.tri(A, Cc, D, [0, 0], [L, S], [0, S], k); plain.tri(q(hs * e, -hf * e, y0), q(hs * e * .86, 0, y0 + h), q(hs * e, hf * e, y0), [0, 0], [.5, 1], [1, 0], C.white); plain.tri(A, q(-hs * e, hf * e, y0), Bb, [0, 0], [0, 0], [1, 0], C.white); } box(plain, s, 0, hs, hf, y0 - .22, y0 + .02, C.white); };
    for (const s of [-1, 1]) { for (const f of [-1.5, 1.5]) box(plain, s * 5.6, f, .45, .45, y - 1, y + 6.2, C.white); box(plain, s * 5.6, 0, .55, 2.2, y - 1, y + .7, C.grey); G.physics.circle(...at(s * 5.6, 0), .65); G.physics.circle(...at(s * 5.6, 1.5), .5); G.physics.circle(...at(s * 5.6, -1.5), .5); }
    box(plain, 0, 0, 6.9, 2.3, y + 6.2, y + 7.5, C.white); gable(0, 9, 3.6, y + 7.5, 2.4, C.tile); box(glow, 0, 0, 5.4, 1.7, y + 6.08, y + 6.2, C.strip); for (const f of [-2.32, 2.32]) box(glow, 0, f, 5.3, .03, y + 6.2, y + 6.34, C.strip);
    for (const u of HOUSES) { box(plain, u, 0, 3.4, 2.6, foot(...at(u, 0)), y + 3.3, C.white); gable(u, 4.3, 3.5, y + 3.3, 1.7, C.tile); for (const e of [-1, 1]) for (const w of [-1.7, 1.7]) { box(plain, u + w, e * 2.6, .75, .04, y + 1.05, y + 2.45, C.dark); box(glow, u + w, e * 2.66, .55, .02, y + 1.2, y + 2.3, C.pane); }
      const P = [[-3.4, -2.6], [3.4, -2.6], [3.4, 2.6], [-3.4, 2.6]].map(([v, f]) => at(u + v, f)); for (let k = 0; k < 4; k++) G.physics.wall(...P[k], ...P[(k + 1) % 4]); }
    // palms and lamps follow the approach road on both sides of the gate
    const road = []; if (l) for (let k = 0; k < l.P.length; k++) { const q = l.P[k], d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d > 17 && d < 78) road.push(k); }
    let last = null, n = 0; for (const k of road) { const q = l.P[k], o = l.P[Math.min(l.P.length - 1, k + 1)], m = l.P[Math.max(0, k - 1)], L = Math.hypot(o[0] - m[0], o[1] - m[1]) || 1, nx = (o[1] - m[1]) / L, nz = -(o[0] - m[0]) / L; if (last && Math.hypot(q[0] - last[0], q[1] - last[1]) < 11) continue; last = q; n++;
      for (const s of [-1, 1]) { const x = q[0] + nx * s * (l.hw + 2), z = q[1] + nz * s * (l.hw + 2); if (T.surface(x, z) === 'road' || G.physics.blocked(x, z, .5)) continue; const g = T.heightAt(x, z);
        if ((n + (s > 0)) % 2) { const h = 6.5 + R() * 2; prism(plain, x, z, .2, 5, g - .4, g + h, C.trunk); for (let f = 0; f < 9; f++) { const t = f / 9 * 6.283 + R() * .5, ux = Math.cos(t), uz = Math.sin(t), top = [x, g + h, z], mid = (r, up, w) => [x + ux * r - uz * w, g + h + up, z + uz * r + ux * w], tip = mid(3.5, -1.1, 0); for (const [u, v, w] of [[top, mid(1.2, .6, .34), mid(1.2, .6, -.34)], [mid(1.2, .6, -.34), mid(1.2, .6, .34), mid(2.5, .35, .26)], [mid(1.2, .6, -.34), mid(2.5, .35, .26), mid(2.5, .35, -.26)], [mid(2.5, .35, -.26), mid(2.5, .35, .26), tip]]) { plain.tri(u, v, w, [0, 0], [1, 0], [.5, 1], C.green); plain.tri(u, w, v, [0, 0], [.5, 1], [1, 0], C.green); } } G.physics.circle(x, z, .3); }
        else { prism(plain, x, z, .09, 4, g - .3, g + 4.2, C.dark); glow.box(x, z, 1, 0, .2, .2, g + 4.2, g + 4.55, C.lamp); G.physics.circle(x, z, .2); } } } }
  const gm = new THREE.MeshBasicMaterial({ vertexColors: true });
  const cast = G.quality !== 'low'; const lit = glow.mesh(gm, false); for (const m of [plain.mesh(B.mats.plain, cast), roof.mesh(B.mats.roof, cast), lit]) if (m) group.add(m);

  // mist lying in the trees at the foot of the mountain
  const low = G.quality === 'low', N = low ? 16 : 40, mU = { uCol: { value: new THREE.Color() }, uA: { value: 0 }, uT: { value: 0 } };
  const mist = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: mU, transparent: true, depthWrite: false, vertexShader: `uniform float uT; varying vec2 v; varying float vS, vD; void main(){ vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); vec2 s=vec2(instanceMatrix[0].x,instanceMatrix[1].y); vS=fract(s.x*.137); c.x+=sin(uT*.03+vS*40.)*14.; c.xy+=position.xy*s; v=position.xy; vD=-c.z; gl_Position=projectionMatrix*c; }`, fragmentShader: `uniform vec3 uCol; uniform float uA, uT; varying vec2 v; varying float vS, vD;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ vec2 q=v*vec2(3.2,1.7)+vS*30.+vec2(uT*.012,0.); float w=n(q)*.6+n(q*2.3)*.4; float a=smoothstep(1.,.15,length(v*vec2(1.,1.25))+(w-.5)*1.1)*smoothstep(.2,.75,w)*uA*smoothstep(40.,160.,vD); if(a<.005) discard; gl_FragColor=vec4(uCol,a);
#include <colorspace_fragment>
}` }), N);
  { const o = new THREE.Object3D(); for (let i = 0; i < N; i++) { const near = i % 3 === 0, x = near ? 210 + R() * 300 : 420 + R() * 800, z = near ? 80 + R() * 520 : -650 + R() * 1300, s = near ? 35 + R() * 40 : 70 + R() * 80; o.position.set(x, T.heightAt(x, z) + 14 + R() * 12, z); o.scale.set(s, s * (.16 + R() * .14), 1); o.updateMatrix(); mist.setMatrixAt(i, o.matrix); } mist.frustumCulled = false; mist.visible = false; wide.add(mist); }

  // a faint rainbow over the hills for a minute after rain stops by day
  const bow = (() => { const n = 48, P = [], K = [], I = [], band = [[0, 0, 0], [.35, 0, .5], [0, .15, .75], [0, .6, .25], [.75, .7, 0], [.8, .3, 0], [.6, 0, 0], [0, 0, 0]]; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI, f = Math.min(1, Math.sin(t) * 2.5); band.forEach((c, j) => { const r = 1 + (j - 3.5) * .009; P.push(Math.cos(t) * r, Math.sin(t) * r, 0); K.push(c[0] * f, c[1] * f, c[2] * f); if (i < n && j < band.length - 1) { const a = i * band.length + j; I.push(a, a + band.length, a + 1, a + 1, a + band.length, a + band.length + 1); } }); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.visible = false; G.scene.add(m); return m; })();

  let wet = false, shown = 0, t = 0;
  return { parts: [group, wide], update(dt) {
    const s = G.state, inside = !!G.player.inside, h = s.clock / 60, mode = G.sky.mode;
    t += dt; wide.visible = !inside;
    gm.color.setScalar(s.night ? 1.5 : 1.1); lit.visible = mode !== 'day';
    const want = inside ? 0 : mode === 'dusk' ? .7 : mode === 'eve' ? (h < 9 || h > 17 ? .58 : 0) : mode === 'night' ? .45 : 0;
    mU.uA.value += (want - mU.uA.value) * Math.min(1, dt * .8); mist.visible = !inside && mU.uA.value > .02; if (mist.visible) { mU.uT.value = t; mU.uCol.value.copy(G.scene.fog.color).multiplyScalar(mode === 'night' ? 1.5 : 1.05); }
    if (wet && !s.rain && h > 6.5 && h < 18) shown = 60; wet = s.rain; shown = s.rain ? 0 : Math.max(0, shown - dt);
    bow.visible = shown > 0 && !inside;
    if (bow.visible) { const r = 5200; bow.material.opacity = .34 * Math.min(1, shown / 10, (60 - shown) / 5 + .05); const c = G.camera.position; bow.position.set(c.x + r * .99, c.y - r * .12, c.z - r * .14); bow.scale.setScalar(r * .62); bow.rotation.y = -Math.PI / 2 - .14; }
  } };
}
