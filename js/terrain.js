// Real ground: heights from Mapzen/SRTM tiles, levelled under the real building outlines and roads from OpenStreetMap.
import * as THREE from 'three';
import { pic } from './actors.js';
export const surf = (n, srgb = true, an = 8) => { const t = new THREE.Texture(pic(n)); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; t.needsUpdate = true; return t; };
import { canvas, tex, noiseTexture, clamp, smooth, lerp, inside, polyDist, resample, centre, area } from './tex.js';
export const AREA = { x0: -760, z0: -760, step: 4, nx: 321, nz: 321 }; // 1280 m square
export const WIDTH = { tertiary: 7.5, unclassified: 6, service: 5.6, residential: 5.6, track: 3, footway: 2.6, steps: 3.4, path: 1.8 };
const HARD = k => k === 'tertiary' || k === 'unclassified' || k === 'service' || k === 'residential';
export { HARD as isRoad };
export function createTerrain(G) {
  const { data } = G, A = AREA, N = data.near, F = data.far;
  const grid = (S, x, z) => { const fx = clamp((x - S.x0) / S.step, 0, S.n - 1.001), fz = clamp((z - S.z0) / S.step, 0, S.n - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, h = S.h, k = j * S.n + i; return lerp(lerp(h[k], h[k + 1], u), lerp(h[k + S.n], h[k + S.n + 1], u), v); };
  const near = (x, z) => grid(N, x, z), far = (x, z) => grid(F, x, z);
  let H = new Float32Array(A.nx * A.nz); const at = (i, j) => H[j * A.nx + i];
  for (let j = 0; j < A.nz; j++) for (let i = 0; i < A.nx; i++) H[j * A.nx + i] = near(A.x0 + i * A.step, A.z0 + j * A.step);
  for (let k = 0; k < 4; k++) { const O = H.slice(); for (let j = 1; j < A.nz - 1; j++) for (let i = 1; i < A.nx - 1; i++) { const c = j * A.nx + i; H[c] = (O[c] * 2 + O[c - 1] + O[c + 1] + O[c - A.nx] + O[c + A.nx]) / 6; } }
  const raw = (x, z) => { const fx = clamp((x - A.x0) / A.step, 0, A.nx - 1.001), fz = clamp((z - A.z0) / A.step, 0, A.nz - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j; // same diagonal as the mesh
    const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); };
  const inArea = (x, z, m = 0) => x > A.x0 + m && z > A.z0 + m && x < A.x0 + (A.nx - 1) * A.step - m && z < A.z0 + (A.nz - 1) * A.step - m;
  const heightAt = (x, z) => inArea(x, z) ? raw(x, z) : near(x, z);
  const box = (P, m, f) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of P) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); } const i0 = Math.max(0, Math.floor((a - m - A.x0) / A.step)), i1 = Math.min(A.nx - 1, Math.ceil((b + m - A.x0) / A.step)), j0 = Math.max(0, Math.floor((c - m - A.z0) / A.step)), j1 = Math.min(A.nz - 1, Math.ceil((d + m - A.z0) / A.step)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * A.nx + i, A.x0 + i * A.step, A.z0 + j * A.step); };
  // reservoir
  const dam = data.water.find(w => w.n === 'dam').p.slice(0, -1); if (area(dam) < 0) dam.reverse();
  const rim = dam.map(p => raw(p[0], p[1])).sort((a, b) => a - b), level = rim[Math.floor(rim.length * .25)] - .4;
  box(dam, 26, (k, x, z) => { const d = polyDist(dam, x, z); if (d < 0) H[k] = level - .4 - 3.2 * smooth(0, 14, -d); else { const w = 1 - smooth(4, 26, d); H[k] = lerp(H[k], Math.max(level + .9 + d * .12, H[k] * .5 + (level + 1) * .5), w); } });
  // level pads under buildings and courts
  const W = new Float32Array(H.length), S = new Float32Array(H.length), M = new Float32Array(H.length);
  const pads = []; for (const b of [...data.buildings, ...data.pitches]) { const [cx, cz] = centre(b.p); if (!inArea(cx, cz, 30)) continue; if (area(b.p) < 0) b.p.reverse(); let s = 0, n = 0, lo = 1e9; for (const p of b.p) { const h = raw(p[0], p[1]); s += h; n++; lo = Math.min(lo, h); } const c = raw(cx, cz); b.base = lerp((s + c * 2) / (n + 2), lo, .35); pads.push(b); }
  const ana = data.buildings.find(b => /Anamudi/.test(b.n || '')); for (const b of pads) if (b !== ana && inside(ana.p, ...centre(b.p))) b.base = ana.base; // the courtyard is one level
  for (const b of pads) box(b.p, 16, (k, x, z) => { const d = polyDist(b.p, x, z), w = 1 - smooth(3.5, 16, d); if (w > 0 && polyDist(dam, x, z) > 1.5) { const q = w * w * w + 1e-5; W[k] += q; S[k] += q * b.base; M[k] = Math.max(M[k], w); } });
  for (let k = 0; k < H.length; k++) if (M[k] > 0) H[k] = lerp(H[k], S[k] / W[k], M[k]);
  // roads cut gently into the slope
  W.fill(0); S.fill(0); M.fill(0); const lines = [];
  for (const r of data.roads) { const P = resample(r.p, 3), hs = P.map(p => heightAt(p[0], p[1])), hw = WIDTH[r.k] / 2 || 1.5; const q = r.k === 'steps' ? 1 : HARD(r.k) ? 5 : 2; let s = hs; for (let t = 0; t < 3; t++) { const o = s; s = o.map((_, i) => { let a = 0, n = 0; for (let d = -q; d <= q; d++) if (o[i + d] !== undefined) { a += o[i + d]; n++; } return a / n; }); } lines.push({ r, P, h: s, hw });
    P.forEach((p, i) => { const R = hw + 7; box([p], R, (k, x, z) => { const d = Math.hypot(x - p[0], z - p[1]); if (d > R) return; const w = 1 - smooth(hw + 1.5, R, d), e = w * w * w / (1 + d * d * .15); W[k] += e; S[k] += e * s[i]; M[k] = Math.max(M[k], w); }); }); }
  const keep = new Float32Array(H.length).fill(1); for (const b of pads) if (b.n !== 'Parking') box(b.p, 7, (k, x, z) => { keep[k] = Math.min(keep[k], b === ana && polyDist(b.p, x, z) < -18 ? 0 : smooth(1.5, 6, polyDist(b.p, x, z))); });
  for (let k = 0; k < H.length; k++) if (M[k] > 0) H[k] = lerp(H[k], S[k] / W[k], M[k] * keep[k]);
  box(dam, 0, (k, x, z) => { const d = polyDist(dam, x, z); if (d < -4) H[k] = Math.min(H[k], level - 1.2); });
  for (let q = 0; q < 3; q++) { const O = H.slice(); for (let j = 1; j < A.nz - 1; j++) for (let i = 1; i < A.nx - 1; i++) { const c = j * A.nx + i, w = Math.min(1, M[c] * 1.4) * keep[c]; if (w > 0) H[c] = lerp(O[c], (O[c] * 2 + O[c - 1] + O[c + 1] + O[c - A.nx] + O[c + A.nx] + (O[c - 1 - A.nx] + O[c + 1 - A.nx] + O[c - 1 + A.nx] + O[c + 1 + A.nx]) * .5) / 8, w); } }
  for (let j = 0; j < A.nz; j++) for (let i = 0; i < A.nx; i++) { const e = Math.min(i, j, A.nx - 1 - i, A.nz - 1 - j); if (e < 6) H[j * A.nx + i] = lerp(near(A.x0 + i * A.step, A.z0 + j * A.step), H[j * A.nx + i], e / 6); }

  // painted ground mask: red = asphalt, green = paving, blue = bare laterite
  const SZ = G.quality === 'low' ? 2048 : 4096, sc = SZ / ((A.nx - 1) * A.step), px = p => [(p[0] - A.x0) * sc, (p[1] - A.z0) * sc];
  const stroke = (g, P, w, col) => { g.strokeStyle = col; g.lineWidth = w * sc; g.beginPath(); P.forEach((p, i) => { const q = px(p); i ? g.lineTo(...q) : g.moveTo(...q); }); g.stroke(); };
  const fill = (g, P, col, grow = 0) => { g.fillStyle = g.strokeStyle = col; g.lineWidth = grow * 2 * sc; g.beginPath(); P.forEach((p, i) => { const q = px(p); i ? g.lineTo(...q) : g.moveTo(...q); }); g.closePath(); g.fill(); if (grow) g.stroke(); };
  const order = ['path', 'track', 'footway', 'steps', 'residential', 'service', 'unclassified', 'tertiary'];
  const mask = canvas(SZ, SZ, g => { g.fillStyle = '#000'; g.fillRect(0, 0, SZ, SZ); g.lineCap = g.lineJoin = 'round';
    for (const l of lines) if (HARD(l.r.k)) stroke(g, l.P, l.hw * 2 + 2.6, '#0000a0');
    for (const b of pads) if (b.p && b.s !== 'parking' && b.n !== 'FootBall Field') fill(g, b.p, '#00c000', b.n ? 2.6 : 1.2);
    for (const k of order) for (const l of lines) if (l.r.k === k) stroke(g, l.P, l.hw * 2, HARD(k) ? '#f00' : k === 'path' || k === 'track' ? '#0000ff' : '#0f0');
    for (const b of pads) if (b.s === 'parking') fill(g, b.p, '#f00', 1); });
  const occ = canvas(640, 640, g => { g.scale(640 / SZ, 640 / SZ); g.fillStyle = '#000'; g.fillRect(0, 0, SZ, SZ); g.lineCap = g.lineJoin = 'round'; for (const l of lines) stroke(g, l.P, l.hw * 2 + (HARD(l.r.k) ? 5 : 3), '#f00'); for (const b of pads) fill(g, b.p, '#f00', 5); fill(g, dam, '#f00', 6); }).getContext('2d').getImageData(0, 0, 640, 640).data;
  const free = (x, z) => { if (!inArea(x, z, 2)) return true; return occ[((((z - A.z0) / 2) | 0) * 640 + (((x - A.x0) / 2) | 0)) * 4] < 60; };
  const m2 = 1024, sm = canvas(m2, m2, g => { g.drawImage(mask, 0, 0, m2, m2); }).getContext('2d').getImageData(0, 0, m2, m2).data;
  const surface = (x, z) => { if (!inArea(x, z, 2)) return 'grass'; const k = (((z - A.z0) / 1280 * m2 | 0) * m2 + ((x - A.x0) / 1280 * m2 | 0)) * 4; return sm[k] > 100 ? 'road' : sm[k + 1] > 80 ? 'paving' : sm[k + 2] > 110 ? 'dirt' : 'grass'; };

  const U = { uMask: { value: tex(mask, { srgb: false, repeat: false }) }, uNoise: { value: noiseTexture(512) }, uWet: { value: 0 }, uTime: { value: 0 }, tGr: { value: surf('leafy_grass_diff') }, tDi: { value: surf('forest_ground_04_diff') }, tAs: { value: surf('asphalt_02_diff') }, tPa: { value: surf('diamond_concrete_pavers_diff') }, nGr: { value: surf('leafy_grass_nor_gl', false) }, nAs: { value: surf('asphalt_02_nor_gl', false) }, nPa: { value: surf('diamond_concrete_pavers_nor_gl', false) } }; U.uMask.value.flipY = false;
  const groundMat = inner => { const m = new THREE.MeshStandardMaterial({ roughness: .95 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position; vWN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; varying vec3 vWN; uniform sampler2D uMask,uNoise; uniform float uWet; float gRough; float gH; uniform sampler2D tGr,tDi,tAs,tPa,nGr,nAs,nPa; vec4 gW;
vec3 tx(sampler2D s, vec2 q, float n){ return mix(texture2D(s,q).rgb,texture2D(s,mat2(.8,.6,-.6,.8)*q*.37+.31).rgb,n); }`)
    .replace('#include <map_fragment>', `
vec2 p=vW.xz; float dist=distance(cameraPosition,vW); vec3 nA=texture2D(uNoise,p*.0043).rgb, nB=texture2D(uNoise,p*.031).rgb, nC=texture2D(uNoise,p*.23).rgb; float nD=texture2D(uNoise,p*1.37).b;
float far1=smoothstep(60.,400.,dist); float fine=mix(nC.g*.45+nD*.5,.5,far1);
vec3 grass=tx(tGr,p*.31,clamp(nB.g*1.3-.15,0.,1.))*mix(vec3(.42,.66,.30),vec3(.60,.76,.34),nA.r); grass*=.72+.5*nB.g; grass=mix(grass,grass*vec3(1.3,1.08,.8),smoothstep(.66,.95,nA.g)*.35);
vec3 forest=mix(vec3(.020,.050,.014),vec3(.060,.105,.028),nB.r*.6+nC.g*.5); 
vec3 lat=tx(tDi,p*.27,nB.b)*mix(vec3(1.35,.70,.42),vec3(1.7,.98,.66),nB.g);
float slope=1.-normalize(vWN).y; vec3 col=grass; gRough=.96;
${inner ? `vec3 mk=texture2D(uMask,vec2((p.x+760.)/1280.,(p.y+760.)/1280.)).rgb;
float jag=(nC.g-.5)*.22; float dirt=smoothstep(.30,.62,mk.b+jag*2.+ (nB.g-.5)*.5); dirt=max(dirt,smoothstep(.105,.24,slope+(nB.g-.5)*.10)*.9); col=mix(col,lat,dirt);
float pave=smoothstep(.42,.56,mk.g+jag*.4); vec3 pc=tx(tPa,p*.42,0.)*mix(vec3(2.5,2.55,2.6),vec3(3.6,3.6,3.5),nB.g); pc=mix(pc,vec3(.07,.10,.035),smoothstep(.66,.95,nB.r)*.38); col=mix(col,pc,pave); gRough=mix(gRough,.82,pave);
float road=smoothstep(.40,.54,mk.r+jag*.35); vec3 as=tx(tAs,p*.24,clamp(nB.b*1.4-.3,0.,1.))*mix(.52,.78,nB.g*.6+nA.r*.4); as=mix(as,lat*.6,smoothstep(.72,.98,nA.g+nB.b*.2)*.22); col=mix(col,as,road); gRough=mix(gRough,.86,road);
gW=vec4(road,pave*(1.-road),(1.-dirt)*(1.-max(road,pave)),0.); float puddle=smoothstep(.50,.62,nB.r*.65+nA.g*.45)*max(road,pave*.8)*uWet; gRough=mix(gRough,.42,uWet*max(road,pave)); gRough=mix(gRough,.04,puddle); col*=1.-uWet*.35; col=mix(col,col*.5,puddle);` : `col=mix(forest,grass*.8,smoothstep(.60,.80,nA.r)*.35); col=mix(col,vec3(.17,.16,.115),smoothstep(.24,.42,slope+(nB.g-.5)*.12)*.75);`}
diffuseColor.rgb=col;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;')
    .replace('#include <normal_fragment_maps>', `{ float e=.05; float k=(1.-smoothstep(10.,45.,dist))*mix(.22,.06,uWet); float h0=texture2D(uNoise,p*.31).b+texture2D(uNoise,p*1.1).g*.5, hx=texture2D(uNoise,(p+vec2(e,0.))*.31).b+texture2D(uNoise,(p+vec2(e,0.))*1.1).g*.5, hz=texture2D(uNoise,(p+vec2(0.,e))*.31).b+texture2D(uNoise,(p+vec2(0.,e))*1.1).g*.5; vec3 wn=normalize(vWN)-vec3(hx-h0,0.,hz-h0)*k*.8; ${inner ? `if(dist<55.){ float kk=1.-smoothstep(25.,55.,dist); vec2 tn=(texture2D(nAs,p*.24).xy-.5)*gW.x*1.3+(texture2D(nPa,p*.42).xy-.5)*gW.y*2.2+(texture2D(nGr,p*.31).xy-.5)*gW.z*2.; wn+=vec3(tn.x,0.,-tn.y)*kk; }` : ``} wn=normalize(wn); normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`); };
    m.customProgramCacheKey = () => 'ground' + inner; return m; };
  const build = (x0, z0, step, nx, nz, hf, skip) => { const P = new Float32Array(nx * nz * 3), I = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * step, z = z0 + j * step, k = (j * nx + i) * 3; P[k] = x; P[k + 1] = hf(x, z); P[k + 2] = z; } for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { if (skip && skip(x0 + i * step, z0 + j * step)) continue; const a = j * nx + i; I.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const group = new THREE.Group(); G.scene.add(group);
  const T = 80, mIn = groundMat(true); // inner ground in 16 tiles, so tiles behind the camera cost nothing
  const whole = build(A.x0, A.z0, A.step, A.nx, A.nz, raw), all = whole.index.array; for (let tj = 0; tj < 4; tj++) for (let ti = 0; ti < 4; ti++) { const I = []; for (let j = tj * T; j < (tj + 1) * T; j++) { const o = (j * (A.nx - 1) + ti * T) * 6; for (let q = 0; q < T * 6; q++) I.push(all[o + q]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', whole.attributes.position); g.setAttribute('normal', whole.attributes.normal); g.setIndex(I); const c = new THREE.Vector3(A.x0 + (ti + .5) * T * 4, 140, A.z0 + (tj + .5) * T * 4); g.boundingSphere = new THREE.Sphere(c, 260); g.boundingBox = new THREE.Box3().setFromCenterAndSize(c, new THREE.Vector3(330, 400, 330)); const m = new THREE.Mesh(g, mIn); m.receiveShadow = true; group.add(m); }
  const mOut = groundMat(false), s = 20, ring = (x, z) => x >= A.x0 && z >= A.z0 && x + s <= A.x0 + 1280 && z + s <= A.z0 + 1280;
  const o1 = new THREE.Mesh(build(-1400, -1400, 20, 141, 141, near, ring), mOut); o1.receiveShadow = true; group.add(o1);
  const o2 = new THREE.Mesh(build(-16000, -16000, 250, 129, 129, (x, z) => { const m = Math.max(Math.abs(x), Math.abs(z)); return m <= 1300 ? near(x, z) - 25 : far(x, z) - (m < 1600 ? 6 : 0); }), mOut); group.add(o2);
  // courts with painted lines
  const court = { basketball: ['#8d3b2a', '#2f6a4b'], volleyball: ['#a9683c', '#a9683c'], tennis: ['#2f6a4b', '#2c4f7c'], futsal: ['#3f7a35', '#478a3c'], soccer: ['#5c7f35', '#668a3a'] };
  for (const p of data.pitches) { if (p.s === 'parking' || p.base === undefined || p.p.length < 4) continue; const col = court[p.s] || (/Kabaddi/.test(p.n) ? ['#a5673a', '#b0733f'] : /Cricket/.test(p.n) ? ['#4d7a35', '#5a8a3c'] : null); if (!col) continue; let q = p.p; if (q.length !== 4) { const [cx, cz] = centre(q); let best = 0, dir = 0; q.forEach((a, i) => { const b = q[(i + 1) % q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > best) { best = l; dir = Math.atan2(b[1] - a[1], b[0] - a[0]); } }); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; const c = Math.cos(dir), sn = Math.sin(dir); for (const a of q) { const x = a[0] - cx, z = a[1] - cz, u = x * c + z * sn, v = -x * sn + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } q = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [cx + u * c - v * sn, cz + u * sn + v * c]); }
    const a = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), b = Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]); if (b > a) q = [q[1], q[2], q[3], q[0]]; const c = canvas(1024, 640, g => { g.fillStyle = col[0]; g.fillRect(0, 0, 1024, 640); g.fillStyle = col[1]; g.fillRect(90, 80, 844, 480); if (p.s === 'soccer' || p.s === 'futsal') for (let i = 0; i < 8; i += 2) { g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(90 + i * 105.5, 80, 105.5, 480); } g.strokeStyle = 'rgba(245,240,225,.9)'; g.lineWidth = p.s === 'soccer' ? 3 : 6; g.strokeRect(90, 80, 844, 480); g.beginPath(); g.moveTo(512, 80); g.lineTo(512, 560); if (p.s !== 'tennis' && p.s !== 'volleyball') { g.moveTo(582, 320); g.arc(512, 320, 70, 0, 7); g.moveTo(90, 200); g.lineTo(240, 200); g.lineTo(240, 440); g.lineTo(90, 440); g.moveTo(934, 200); g.lineTo(784, 200); g.lineTo(784, 440); g.lineTo(934, 440); } else { g.moveTo(300, 80); g.lineTo(300, 560); g.moveTo(724, 80); g.lineTo(724, 560); } g.stroke(); grainy(g); });
    const geo = new THREE.BufferGeometry(), n = 16, V = [], UV = [], I = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / n, x = lerp(lerp(q[0][0], q[1][0], u), lerp(q[3][0], q[2][0], u), v), z = lerp(lerp(q[0][1], q[1][1], u), lerp(q[3][1], q[2][1], u), v); V.push(x, raw(x, z) + .05, z); UV.push(u, 1 - v); if (i < n && j < n) { const k = j * (n + 1) + i; I.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } } geo.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setIndex(I); geo.computeVertexNormals(); const me = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex(c, { repeat: false }), roughness: .92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); me.receiveShadow = true; group.add(me); p.quad = q; }
  function grainy(g) { for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,240,210'},${Math.random() * .07})`; g.fillRect(Math.random() * 1024, Math.random() * 640, 2 + Math.random() * 14, 2 + Math.random() * 6); } }
  return { heightAt, raw, inArea, free, surface, lines, pads, dam, level, U, near, far, group };
}
