// The round garden beside the cafe and the green science block with its festival lights, both laid out from photos. Where they stand is a best guess.
import * as THREE from 'three';
import { canvas, tex, lerp, clamp, smooth, rng, inside, polyDist, segDist, offset, area } from './tex.js';

// garden: the wedge between two roads south-east of the courts; bank: the slope between the Biology block and the road below it
const GARDEN = [[-18, -20], [-45, -26], [-60, -31.5], [-73, -38], [-73, -74], [-60, -66], [-45, -56], [-30, -46], [-19, -35]];
const RD = [.758, .652], RN = [.652, -.758], road = (s, o) => [30.9 + RD[0] * s + RN[0] * o, -79.4 + RD[1] * s + RN[1] * o]; // s along the road, o metres towards the block
const S0 = 17, S1 = 80, WO = 5.6, TOP = 21.5;
const BANK = [road(S0, 3), road(S1, 3), road(S1, TOP), road(S0, TOP)];
export const SITES = [GARDEN, BANK];
export const onSite = (x, z) => x > -74 && x < 106 && z > -76 && z < 2 && SITES.some(P => inside(P, x, z));
// the garden is graded to one gentle plane, like a building pad, fading out before the roads
export function levelSite(H, A, lines, pads) {
  const cake = pads.find(b => b.n === 'Cake World'); if (!cake) return; const b = cake.base, near = [];
  for (const l of lines) for (const p of l.P) if (p[0] > -90 && p[0] < 0 && p[1] > -90 && p[1] < 0) near.push([p[0], p[1], l.hw]);
  for (let j = 0; j < A.nz; j++) for (let i = 0; i < A.nx; i++) { const x = A.x0 + i * A.step, z = A.z0 + j * A.step; if (x < -84 || x > -8 || z < -84 || z > -8) continue;
    let w = 1 - smooth(1, 8, polyDist(GARDEN, x, z)); if (w <= 0) continue; let r = 1e9; for (const p of near) r = Math.min(r, Math.hypot(x - p[0], z - p[1]) - p[2]); w *= smooth(.3, 4, r);
    const c = 1 - smooth(1, 5, polyDist(cake.p, x, z)), k = j * A.nx + i; H[k] = lerp(H[k], lerp(b + .07 * (x + 60.5) - .06 * (z + 57), b, c), Math.max(w, c)); }
}

const col = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const CREAM = col('#d9cfb4'), DARK = col('#181a1c'), WHITE = col('#e8e6df'), RUST = col('#74332a'), BARK = col('#4a3a2c'), LEAF = col('#3f6a26'), LAWN = col('#4a762a');
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
class Mesher { constructor() { this.p = []; this.c = []; this.k = []; }
  tri(a, b, c, col, k = 0) { this.p.push(...a, ...b, ...c); this.c.push(...col, ...col, ...col); this.k.push(k, k, k); }
  quad(a, b, c, d, col, k) { this.tri(a, b, c, col, k); this.tri(a, c, d, col, k); }
  // a box at (x,z), long axis along angle a, half length l, half depth d
  box(x, z, a, l, d, y0, y1, col) { const u = [Math.cos(a) * l, Math.sin(a) * l], v = [-Math.sin(a) * d, Math.cos(a) * d], P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [x + u[0] * s + v[0] * t, z + u[1] * s + v[1] * t]);
    for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4]; this.quad([p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], [q[0], y0, q[1]], col); } this.quad(...[0, 3, 2, 1].map(i => [P[i][0], y1, P[i][1]]), col); }
  beam(a, b, r0, r1, col, n = 5) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(d.z, 0, -d.x); if (u.lengthSq() < .01) u.set(1, 0, 0); u.normalize(); const v = d.clone().cross(u), at = (p, r, i) => { const t = i / n * 6.283, c = Math.cos(t) * r, s = Math.sin(t) * r; return [p[0] + u.x * c + v.x * s, p[1] + u.y * c + v.y * s, p[2] + u.z * c + v.z * s]; };
    for (let i = 0; i < n; i++) this.quad(at(a, r0, i), at(a, r0, i + 1), at(b, r1, i + 1), at(b, r1, i), col); }
  geo(lamps) { const g = new THREE.BufferGeometry(), P = this.p, lit = new Float32Array(P.length / 3);
    if (lamps) for (let i = 0; i < lit.length; i++) { let v = 0; for (const [x, z, w] of lamps) { const d = Math.hypot(P[i * 3] - x, P[i * 3 + 2] - z); if (d < 8) v += (1 - d / 8) ** 2 * w; } lit[i] = Math.min(1.1, v); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(this.k, 1)); g.setAttribute('lit', new THREE.BufferAttribute(lit, 1)); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
}

export function createCampus(G) {
  const T = G.terrain, P = G.physics, H = (x, z) => T.heightAt(x, z), R = rng(77), uN = { value: 0 }, uT = { value: 0 };
  const sites = [{ x: -45, z: -45, g: new THREE.Group() }, { x: 80, z: -75, g: new THREE.Group() }]; for (const s of sites) G.scene.add(s.g);
  // the ground and everything solid on both sites are one mesh each, so from a distance they cost two draws; small things show only near by
  const still = { g: new THREE.Group() }; G.scene.add(still.g);
  const [garden, green] = sites, mesh = (site, geo, mat, cast) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !!cast; m.receiveShadow = true; site.g.add(m); return m; };
  // lamp light is painted into the vertices, so the game needs no new lights
  const lamplit = m => { m.onBeforeCompile = s => { s.uniforms.uN = uN; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lit; varying float vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=lit;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uN; varying float vL;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.5)*vL*uN;'); }; return m; };
  const solid = lamplit(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .85 })); solid.customProgramCacheKey = () => 'campus-solid';

  // ---------- garden plan: circles, and the walks that join them
  const C = [[-27, -30.5, 5.4], [-40.5, -41.5, 6.6], [-49.5, -31.5, 3.6], [-57.5, -41.5, 3]], OCT = [-27.5, -43], W = 1.9;
  const at = (i, a, r = C[i][2] + W / 2) => [C[i][0] + Math.cos(a) * r, C[i][1] + Math.sin(a) * r], face = (i, j) => Math.atan2(C[j][1] - C[i][1], C[j][0] - C[i][0]);
  const SEG = [[[-19, -25], at(0, face(0, 2) + 2.6)], [at(0, face(0, 1)), at(1, face(1, 0))], [at(1, face(1, 3)), at(3, face(3, 1))], [at(3, face(3, 2)), at(2, face(2, 3))], [at(2, face(2, 0)), at(0, face(0, 2))], [at(1, face(1, 2)), at(2, face(2, 1))], [[-28.5, -40.5], at(1, 0)], [at(3, -2), [-55.5, -52]], [[-28, -45.5], [-33, -50]]];
  const uC = C.map(c => new THREE.Vector3(...c)), uS = SEG.map(([a, b]) => new THREE.Vector4(...a, ...b));
  // one ground shader for lawn and walks (0), chequered pavement (1), brick pavement (2) and the grass bank (3)
  const ground = lamplit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), lit = ground.onBeforeCompile;
  ground.onBeforeCompile = s => { lit(s); Object.assign(s.uniforms, { uC: { value: uC }, uS: { value: uS }, uNoise: T.U.uNoise });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind; varying float vK; varying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=kind; vP=position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vK; varying vec2 vP; uniform vec3 uC[4]; uniform vec4 uS[${SEG.length}]; uniform sampler2D uNoise;
vec3 brick(vec2 q){ q*=vec2(3.2,6.4); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q), id=floor(q); float h=fract(sin(dot(id,vec2(12.9,78.2)))*43758.5), m=step(.07,f.x)*step(.14,f.y); return mix(vec3(.16,.09,.07),mix(vec3(.22,.055,.035),vec3(.33,.10,.06),h),m); }`).replace('#include <color_fragment>', `#include <color_fragment>
 { float n=texture2D(uNoise,vP*.11).g, f=texture2D(uNoise,vP*.9).b; vec3 c=diffuseColor.rgb*(.62+.45*n+.35*f);
  if(vK<.5){ float d=1e3; for(int i=0;i<4;i++) d=min(d,abs(length(vP-uC[i].xy)-uC[i].z-${(W / 2).toFixed(2)})-${(W / 2).toFixed(2)}); for(int i=0;i<${SEG.length};i++){ vec2 pa=vP-uS[i].xy, ba=uS[i].zw-uS[i].xy; d=min(d,length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-.95); }
    c*=.93+.1*step(.5,fract((vP.x+vP.y*.6)*.35)); if(d<.16) c=vec3(.55,.49,.36)*(.85+.3*f); if(d<0.) c=brick(vP)*(.8+.4*n); }
  else if(vK<1.5){ vec2 q=vec2(vP.x*${RD[0]}+vP.y*${RD[1]}, vP.x*${RN[0]}+vP.y*${RN[1]})*2.4; q.x+=floor(mod(q.y,4.)<2.?mod(q.y,2.):2.-mod(q.y,2.)); float k=mod(floor(q.x)+floor(q.y),2.); c=mix(vec3(.07,.075,.08),vec3(.34,.34,.33),k)*(.85+.3*f); }
  else if(vK<2.5) c=brick(vP.yx)*(.8+.4*n);
  diffuseColor.rgb=c; }`); };
  ground.customProgramCacheKey = () => 'campus-ground';

  // ---------- garden
  const GG = new Mesher(), M = new Mesher(), BG = GG, K = M, glow = new Mesher(), lamps = [], seats = [];
  const edge = (x, z) => { if (inside(GARDEN, x, z)) return [x, z]; let best, d = 1e9; GARDEN.forEach((a, i) => { const b = GARDEN[(i + 1) % GARDEN.length], u = b[0] - a[0], v = b[1] - a[1], t = clamp(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v), 0, 1), p = [a[0] + u * t, a[1] + v * t], e = Math.hypot(x - p[0], z - p[1]); if (e < d) { d = e; best = p; } }); return best; };
  for (let x = -74; x < -17; x++) for (let z = -75; z < -19; z++) { const c = [[x, z], [x, z + 1], [x + 1, z + 1], [x + 1, z]]; if (c.some(p => inside(GARDEN, ...p))) { const q = c.map(p => { const [a, b] = edge(...p); return [a, H(a, b) + .05, b]; }); GG.quad(...q, LAWN, 0); } }
  // the stepped ring: rises outwards from the middle, then slopes back to the lawn
  const [ax, az, ar] = C[1], STEP = [[2.4, 0], [3.8, .24], [5.2, .48], [ar, .72]], rise = d => { if (d >= ar) return 0; if (d > ar - .9) return .72 * (ar - d) / .9; for (const [r, h] of STEP) if (d < r) return h; return .72; };
  { const n = 44, ring = (r0, y0, r1, y1, c) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = (r, t, y) => { const x = ax + Math.cos(t) * r, z = az + Math.sin(t) * r; return [x, H(x, z) + .08 + y, z]; }; M.quad(p(r0, a, y0), p(r0, b, y0), p(r1, b, y1), p(r1, a, y1), c); } };
    ring(0, 0, 2.4, 0, col('#7a6a55')); let y = 0; for (let k = 1; k < 4; k++) { const r0 = STEP[k - 1][0], r1 = k < 3 ? STEP[k][0] : ar - .9, h = STEP[k][1]; ring(r0, y, r0, h, CREAM); ring(r0, h, r0 + .45, h, CREAM); ring(r0 + .45, h, r1, h, LAWN); y = h; } ring(ar - .9, .72, ar - .65, .7, CREAM); ring(ar - .65, .7, ar, -.05, LAWN); }
  const floorAt = (x, z) => H(x, z) + rise(Math.hypot(x - ax, z - az));
  // curved cream benches: an arc of short blocks
  const arc = (cx, cz, r, a0, a1, sit = 2) => { const n = Math.max(3, Math.round((a1 - a0) * r / .9)); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + .5) / n, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, y = H(x, z), l = (a1 - a0) * r / n / 2 + .03; M.box(x, z, a + Math.PI / 2, l, .3, y - .3, y + .44, CREAM); M.box(cx + Math.cos(a) * (r + .34), cz + Math.sin(a) * (r + .34), a + Math.PI / 2, l + .03, .09, y - .3, y + .82, CREAM); P.circle(x, z, .36); }
    for (let k = 0; k < sit; k++) { const a = a0 + (a1 - a0) * (k + .5) / sit; seats.push({ x: cx + Math.cos(a) * (r - .12), z: cz + Math.sin(a) * (r - .12), h: Math.atan2(-Math.cos(a), -Math.sin(a)) }); } };
  { const [x, z] = C[0]; arc(x, z, 4.2, .5, 2.2, 3); arc(x, z, 4.2, 3.55, 5.3, 3); }
  { const [x, z] = C[2]; arc(x, z, 2.6, 2.2, 4.9, 2); }
  // eight sided seat
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.2832, x = OCT[0] + Math.cos(a) * 1.85, z = OCT[1] + Math.sin(a) * 1.85, y = H(x, z); M.box(x, z, a + Math.PI / 2, .8, .34, y - .4, y + .46, CREAM); M.box(OCT[0] + Math.cos(a) * 2.22, OCT[1] + Math.sin(a) * 2.22, a + Math.PI / 2, .94, .09, y - .4, y + .7, WHITE); if (i % 2) seats.push({ x: OCT[0] + Math.cos(a) * 1.95, z: OCT[1] + Math.sin(a) * 1.95, h: Math.atan2(Math.cos(a), Math.sin(a)) }); }
  P.circle(...OCT, 2.1);
  // trees: a trunk, a few limbs and a loose crown of leaf cards
  const tree = (x, z, h, r, n, lift = 0) => { const y = H(x, z) + lift, top = [x + (R() - .5), y + h, z + (R() - .5)]; M.beam([x, y - .3, z], top, h * .035, h * .018, BARK, 6); P.circle(x, z, h * .04 + .1);
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + R(), t = .55 + R() * .4, from = [lerp(x, top[0], t), y + h * t, lerp(z, top[2], t)], to = [x + Math.cos(a) * r * .7, y + h * (.85 + R() * .3), z + Math.sin(a) * r * .7]; M.beam(from, to, h * .014, .02, BARK, 3);
      for (let i = 0; i < n / 6; i++) { const c = [to[0] + (R() - .5) * r * 1.1, to[1] + (R() - .5) * r * .7, to[2] + (R() - .5) * r * 1.1], s = .16 + R() * .2, q = R() * 6.3, u = [Math.cos(q) * s, (R() - .5) * s, Math.sin(q) * s], v = [-Math.sin(q) * s * .6, (R() - .5) * s * 1.6, Math.cos(q) * s * .6], k2 = .7 + R() * .7; M.quad(add(c, u, -1), add(c, v), add(c, u), add(c, v, -1), LEAF.map(e => e * k2)); } } };
  const few = G.lite ? .55 : 1;
  tree(C[0][0], C[0][1], 3.4, 1.9, 420 * few); tree(ax, az, 3, 1.5, 300 * few, .04);
  for (const [x, z, h] of [[-47, -40.5, 10], [-51, -37.5, 11.5], [-42.5, -28.5, 9], [-55, -35, 8], [-36, -27.5, 7.5], [-66, -44, 9.5], [-63, -37, 7]]) tree(x, z, h, h * .34, 380 * few);
  // black posts with warm globes
  const globe = (x, y, z, r) => { const p = (i, j) => { const a = i / 8 * 6.2832, e = (j / 4 - .5) * 3.1416, c = Math.cos(e) * r; return [x + Math.cos(a) * c, y + Math.sin(e) * r, z + Math.sin(a) * c]; }; for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) glow.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), [1, 1, 1]); };
  for (const [x, z] of [[-21, -23], [-20.5, -30], [-24, -38], [-32.5, -27], [-33, -36], [-33, -47.5], [-41, -51.5], [-49.5, -48], [-48.5, -37], [-44.5, -26.5], [-55.5, -30], [-62, -41], [-52.5, -45.5], [-21, -34.5]]) { const y = H(x, z); M.beam([x, y - .2, z], [x, y + 3.1, z], .08, .05, DARK); M.box(x, z, 0, .14, .14, y - .1, y + .25, DARK); globe(x, y + 3.3, z, .2); M.box(x, z, 0, .12, .12, y + 3.5, y + 3.6, DARK); P.circle(x, z, .12); lamps.push([x, z, .75]); }
  // the dry joke
  const signAt = [-23.5, -23.6], signY = H(...signAt);
  { const [x, z] = signAt; for (const s of [-.6, .6]) { const px = x + s * .5 - .07, pz = z - s * .86 - .04; M.beam([px, signY - .2, pz], [px, signY + 1.2, pz], .04, .04, DARK); }
    const c = canvas(512, 256, g => { g.fillStyle = '#e9e0c4'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#2f4a2c'; g.lineWidth = 12; g.strokeRect(8, 8, 496, 240); g.fillStyle = '#2f4a2c'; g.textAlign = 'center'; g.font = '700 46px Georgia,serif'; g.fillText('AMPHITHEATRE', 256, 70); g.font = '32px Georgia,serif'; g.fillText('Capacity: 200.', 256, 128); g.fillText('Audience so far: one monkey,', 256, 172); g.fillText('and it left early.', 256, 214); });
    const m = mesh(garden, new THREE.PlaneGeometry(1.5, .75), new THREE.MeshStandardMaterial({ map: tex(c, { repeat: false }), side: THREE.DoubleSide, roughness: .6 })); m.position.set(x, signY + 1.25, z); m.rotation.y = 1.05; P.circle(x, z, .35); }
  // the road on the upper side: brick pavement and a white post-and-rail fence, open in front of the cafe door
  const lineAt = (l, x0, x1) => { const out = []; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 1.25); for (let k = 0; k < n; k++) { const x = lerp(a[0], b[0], k / n), z = lerp(a[1], b[1], k / n); if (x >= x0 && x <= x1) out.push([x, z]); } } return out; };
  const upper = [[-87.4, -90.8], [-30.2, -52.7], [-13, -37.5]], nrm = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
  { const pts = lineAt(upper, -80, -14); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = nrm(a, b), o = (p, d) => { const x = p[0] + n[0] * d, z = p[1] + n[1] * d; return [x, H(x, z) + .07, z]; };
      GG.quad(o(a, 3), o(a, 4.7), o(b, 4.7), o(b, 3), col('#888'), 2);
      const p = o(a, 4.9), q = o(b, 4.9), mx = (a[0] + b[0]) / 2; if (mx > -63 && mx < -45.5) continue;
      M.box(p[0], p[2], 0, .11, .11, p[1] - .3, p[1] + 1.15, WHITE); M.box(p[0], p[2], 0, .15, .15, p[1] + 1.15, p[1] + 1.27, WHITE); for (const h of [.45, .72, .98]) M.beam([p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], .035, .035, WHITE, 4); P.wall(p[0], p[2], q[0], q[2]); } }
  // zebra crossing on the lower road
  { const a = [-59.6, -25.2], b = [-20.4, -11.7], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], v = [-u[1], u[0]], c = [a[0] + u[0] * 19, a[1] + u[1] * 19];
    for (let k = -2.4; k <= 2.5; k += .96) { const o = (s, t) => { const x = c[0] + v[0] * k + v[0] * t + u[0] * s, z = c[1] + v[1] * k + v[1] * t + u[1] * s; return [x, H(x, z) + .06, z]; }; for (let s = -1.6; s < 1.5; s += .8) M.quad(o(s, -.24), o(s, .24), o(s + .8, .24), o(s + .8, -.24), col('#c9cbc4')); } }
  // the cafe: cream front with lit arches and a flat dark roof
  const cake = G.data.buildings.find(b => b.n === 'Cake World'), door = G.places.cakeworld?.door;
  if (cake && door) { const y = cake.base, Q = area(cake.p) < 0 ? [...cake.p].reverse() : cake.p;
    Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 3) return; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [u[1], -u[0]]; const o = (s, h, d) => [a[0] + u[0] * s + n[0] * d, y + h, a[1] + u[1] * s + n[1] * d];
      M.quad(o(-.2, -3.5, .14), o(-.2, 4.9, .14), o(L + .2, 4.9, .14), o(L + .2, -3.5, .14), CREAM); M.quad(o(-.3, 4.9, .34), o(-.3, 5.1, .34), o(L + .3, 5.1, .34), o(L + .3, 4.9, .34), DARK);
      if (n[0] * door.nx + n[1] * door.nz > .7) return; const k = Math.max(2, Math.floor(L / 3.2)), w = Math.min(1.1, L / k * .36);
      for (let j = 0; j < k; j++) { const s = L * (j + .5) / k, pt = (t, r, d) => o(s - Math.cos(t) * r, 2.3 + Math.sin(t) * r, d); glow.quad(o(s - w, .45, .18), o(s - w, 2.3, .18), o(s + w, 2.3, .18), o(s + w, .45, .18), [1, .93, .8]);
        for (let q = 0; q < 8; q++) { const t = q / 8 * Math.PI, t1 = (q + 1) / 8 * Math.PI; glow.tri(o(s, 2.3, .18), pt(t, w, .18), pt(t1, w, .18), [1, .93, .8]); M.quad(pt(t, w, .22), pt(t, w + .2, .22), pt(t1, w + .2, .22), pt(t1, w, .22), WHITE); }
        for (const e of [-w - .1, 0, w + .1]) M.quad(o(s + e - (e ? .1 : .03), .2, .22), o(s + e - (e ? .1 : .03), e ? 2.3 : 2.3 + w, .22), o(s + e + (e ? .1 : .03), e ? 2.3 : 2.3 + w, .22), o(s + e + (e ? .1 : .03), .2, .22), e ? WHITE : DARK);
        const p = o(s, 0, 1.6); lamps.push([p[0], p[2], .5]); } });
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) M.tri(...[i, k, j].map(q => [Q[q][0], y + 4.0, Q[q][1]]), col('#2b2e2c')); }
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); mesh(garden, glow.geo(), glowMat);

  // ---------- green block: the grass bank, its stone wall, the pavement below and the trimmings on Biology
  const bio = G.data.buildings.find(b => /Biology/.test(b.n || '')), base = bio.base, TOPY = base + 4 * 3.35 + .5;
  const dry = lamps, bulbs = [], bulb = (p, k = 0) => { if (!G.lite || k || R() < .55) bulbs.push(...p, R()); };
  const foot = s => H(...road(s, WO)), wallTop = s => clamp(foot(s) + 2.5, foot(s) + .8, Math.max(foot(s) + .8, base - .4));
  const bankY = (s, o) => { const t = clamp((o - WO) / (TOP - WO), 0, 1); return Math.max(lerp(wallTop(s), base + .15, t), H(...road(s, o)) + .25); };
  const bp = (s, o, lift = 0) => { const [x, z] = road(s, o); return [x, bankY(s, o) + lift, z]; };
  for (let s = S0; s < S1; s += 1.5) { const e = Math.min(S1, s + 1.5);
    for (let k = 0; k < 10; k++) { const o0 = lerp(WO, TOP, k / 10), o1 = lerp(WO, TOP, (k + 1) / 10); BG.quad(bp(s, o0), bp(e, o0), bp(e, o1), bp(s, o1), col('#2c5a1c'), 3); }
    // split stone wall: courses of uneven grey blocks and a red coping
    const g = (t, y, o = WO) => { const [x, z] = road(t, o); return [x, y, z]; }, h0 = wallTop(s) - foot(s), h1 = wallTop(e) - foot(e);
    for (let j = 0; j < 12; j++) { let t = s; while (t < e - .02) { const u = Math.min(e, t + .3 + R() * .7), v = R(), f = q => (q - s) / (e - s), y = (q, r) => lerp(foot(s), foot(e), f(q)) + lerp(h0, h1, f(q)) * r; const c = [.085, .08, .072].map(x => x * (.55 + v * 2.1));
          K.quad(g(t, y(t, j / 12), WO - .02 - v * .05), g(t, y(t, (j + .9) / 12), WO - .02 - v * .05), g(u - .02, y(u - .02, (j + .9) / 12), WO - .02 - v * .05), g(u - .02, y(u - .02, j / 12), WO - .02 - v * .05), c); t = u; } }
    K.quad(g(s, foot(s) - .4, WO + .02), g(s, wallTop(s), WO + .02), g(e, wallTop(e), WO + .02), g(e, foot(e) - .4, WO + .02), DARK);
    K.quad(g(s, wallTop(s) + .14, WO - .2), g(s, wallTop(s) + .14, WO + .3), g(e, wallTop(e) + .14, WO + .3), g(e, wallTop(e) + .14, WO - .2), RUST); K.quad(g(s, wallTop(s) - .06, WO - .2), g(s, wallTop(s) + .14, WO - .2), g(e, wallTop(e) + .14, WO - .2), g(e, wallTop(e) - .06, WO - .2), RUST);
    P.wall(...road(s, WO), ...road(e, WO)); }
  for (const s of [S0, S1]) { for (let k = 0; k < 10; k++) { const o0 = lerp(WO, TOP, k / 10), o1 = lerp(WO, TOP, (k + 1) / 10), [x, z] = road(s, o0), [x1, z1] = road(s, o1); K.quad([x, H(x, z) - .3, z], bp(s, o0), bp(s, o1), [x1, H(x1, z1) - .3, z1], col('#6c6c66')); } P.wall(...road(s, WO), ...road(s, TOP - 1)); }
  // chequered pavement, a grass strip and green and yellow kerb stones along the road
  for (let s = 10; s < 80; s += 1.25) { const q = (t, o) => { const [x, z] = road(t, o); return [x, H(x, z) + .08, z]; }, e = Math.min(80, s + 1.25);
    BG.quad(q(s, 3.05), q(e, 3.05), q(e, 4.55), q(s, 4.55), col('#999'), 1); BG.quad(q(s, 4.55), q(e, 4.55), q(e, WO), q(s, WO), col('#2c5a1c'), 3);
    const [x, z] = road((s + e) / 2, 2.93), y = H(x, z); K.box(x, z, Math.atan2(RD[1], RD[0]), (e - s) / 2 - .02, .15, y - .2, y + .2, col(Math.round((s - 10) / 1.25) % 2 ? '#e8bd22' : '#1f7a4a')); }
  // young palms in the grass strip, spiralled with lights
  for (let s = 22; s < 79; s += 11) { const [x, z] = road(s, 5), y = H(x, z), h = 4.6 + R() * 1.4, top = [x, y + h, z]; K.beam([x, y - .2, z], top, .13, .08, col('#5d5340'), 6); P.circle(x, z, .2);
    for (let k = 0; k < 9; k++) { const a = k * .7 + R(), L = 1.7 + R() * .8; let p = top; for (let i = 1; i <= 5; i++) { const t = i / 5, q = [x + Math.cos(a) * L * t, y + h + Math.sin(t * 2.5) * .9 - t * t * .5, z + Math.sin(a) * L * t], w = (1 - t * .75) * .34, sx = -Math.sin(a) * w, sz = Math.cos(a) * w; K.tri(p, [(p[0] + q[0]) / 2 + sx, (p[1] + q[1]) / 2 - .18, (p[2] + q[2]) / 2 + sz], q, LEAF); K.tri(p, q, [(p[0] + q[0]) / 2 - sx, (p[1] + q[1]) / 2 - .18, (p[2] + q[2]) / 2 - sz], LEAF.map(e => e * 1.3)); p = q; if (k % 2 === 0) bulb(q, 1); } }
    for (let i = 0; i < 56; i++) { const t = i / 56, a = i * .55, r = .3 + .2 * Math.sin(i * .3); bulb([x + Math.cos(a) * r, y + .3 + t * (h - .4), z + Math.sin(a) * r], 1); } }
  // bollard lamps on the bank
  for (const s of [30, 52, 72]) { const p = bp(s, WO + 2.2); K.beam(p, add(p, [0, .9, 0]), .09, .09, DARK); K.box(p[0], p[2], 0, .13, .13, p[1] + .9, p[1] + 1.15, col('#e9d9a8')); dry.push([p[0], p[2], .9]); }
  // rows of bulbs running down the grass
  for (let s = S0 + 1; s < S1 + 6; s += 1.3) for (let k = 0; k < 48; k++) { const t = k / 47, q = s - t * 8, o = lerp(WO + .5, TOP - 2.5, t); if (q > S0 + .3 && q < S1 - .3) bulb(bp(q, o, .12)); }
  // on the block itself: brackets and a wider tiled eave, the tall dark window, the red grille wall and the low glass wing
  const Q = area(bio.p) < 0 ? [...bio.p].reverse() : bio.p.map(p => [...p]);
  for (let i = 0; i < Q.length && Q.length > 4; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 9) { Q[i] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; Q.splice((i + 1) % Q.length, 1); i--; } }
  const E0 = offset(Q, 1.3), E1 = offset(Q, 2.5), wash = { p: [], u: [] };
  Q.forEach((a, i) => { const j = (i + 1) % Q.length, b = Q[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) return; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [u[1], -u[0]], o = (s, y, d) => [a[0] + u[0] * s + n[0] * d, y, a[1] + u[1] * s + n[1] * d];
    const y0 = TOPY - .45; K.quad([E0[i][0], y0 + .06, E0[i][1]], [E1[i][0], y0 - .4, E1[i][1]], [E1[j][0], y0 - .4, E1[j][1]], [E0[j][0], y0 + .06, E0[j][1]], col('#8c3f2c')); K.quad([E1[i][0], y0 - .4, E1[i][1]], [E1[i][0], y0 - .56, E1[i][1]], [E1[j][0], y0 - .56, E1[j][1]], [E1[j][0], y0 - .4, E1[j][1]], col('#c9d8c4'));
    for (let s = 2; s < L - 1; s += 3.4) { K.beam(o(s, TOPY - 2.3, .05), o(s, y0 - .42, 2.2), .07, .07, WHITE, 4); K.beam(o(s, y0 - .5, .05), o(s, y0 - .5, 2.2), .05, .05, WHITE, 4); }
    if (n[0] * -.82 + n[1] * -.57 < .9 && n[0] * -.64 + n[1] * .77 < .9) return; const up = base - 3; const w = [o(0, up, .34), o(0, TOPY - .6, .34), o(L, TOPY - .6, .34), o(L, up, .34)]; for (const [k, s, v] of [[0, 0, 0], [1, 0, 1], [2, L, 1], [0, 0, 0], [2, L, 1], [3, L, 0]]) { wash.p.push(...w[k]); wash.u.push(s + i * 37, v); }
    if (n[1] < 0) { const s = L * .36, q = (ds, y, d = .3) => o(s + ds, y, d); K.quad(q(-1.1, base + 1), q(-1.1, TOPY - .8), q(1.1, TOPY - .8), q(1.1, base + 1), col('#0d1718')); for (let y = base + 1; y < TOPY - .7; y += 1.1) K.quad(q(-1.1, y, .36), q(-1.1, y + .08, .36), q(1.1, y + .08, .36), q(1.1, y, .36), col('#6e8a80')); for (const e of [-1.1, 0, 1.1]) K.quad(q(e - .06, base + 1, .38), q(e - .06, TOPY - .8, .38), q(e + .06, TOPY - .8, .38), q(e + .06, base + 1, .38), col('#6e8a80')); } });
  { const a = road(56, 16.5), b = road(88, 16.5), L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(RD[1], RD[0]), y = Math.min(bankY(56, 16.5), bankY(80, 16.5)) - .3, o = s => road(56 + s, 16.5);
    K.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ang, L / 2, .25, y - 3, y + 1.5, col('#a5604a')); for (const h of [2.4, 3.3, 4.2]) K.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ang, L / 2, .2, y + h, y + h + (h > 4 ? .55 : .14), RUST);
    for (let s = 0; s <= L; s += 1.6) { const [x, z] = o(s); K.box(x, z, ang, .14, .24, y + 1.5, y + 4.2, RUST); K.box(...o(s + .7), ang, .05, .1, y + 1.5, y + 4.2, col('#cfc4ae')); }
    for (let s = .4; s < L; s += 1.3) for (let h = .4; h < 4.6; h += .34) { const [x, z] = road(56 + s, 16.1); bulb([x, y + h + Math.sin(s * 9) * .08, z]); }
    P.wall(...a, ...b); dry.push([...o(8), .5]); }
  { const n = [-.82, -.57], u = [-.57, .82], c = [86.5 + n[0] * 5, -115.8 + n[1] * 5], ang = Math.atan2(u[1], u[0]), y = base, o = (s, d) => [c[0] + u[0] * s + n[0] * d, c[1] + u[1] * s + n[1] * d];
    K.box(...c, ang, 7, 3.6, y - 7, y + .4, col('#8fa89a')); K.box(...c, ang, 6.8, 3.4, y + .4, y + 3.4, col('#d99a72')); K.box(...c, ang, 7.6, 4.2, y + 3.4, y + 3.8, col('#cfe0c8')); K.box(...c, ang, 7.6, 4.2, y + 3.8, y + 4.2, RUST);
    for (let s = -6.6; s <= 6.7; s += 1.65) { const [x, z] = o(s, 3.45); K.box(x, z, ang, .07, .08, y + .4, y + 3.4, WHITE); if (s < 6) { const q = (ds, h) => { const [px, pz] = o(s + ds, 3.43); return [px, y + h, pz]; }; K.quad(q(.1, .9), q(.1, 2.7), q(1.55, 2.7), q(1.55, .9), col('#16323a')); } }
    for (const [i, j] of [[[-7, -3.6], [7, -3.6]], [[7, -3.6], [7, 3.6]], [[7, 3.6], [-7, 3.6]], [[-7, 3.6], [-7, -3.6]]]) P.wall(...o(i[0], -i[1]), ...o(j[0], -j[1])); }
  mesh(still, GG.geo(lamps), ground); const hard = mesh(still, M.geo(lamps), solid, true);
  // festival only: a green wash with slow blue and violet patterns, and every bulb in one call
  const washGeo = new THREE.BufferGeometry(); washGeo.setAttribute('position', new THREE.Float32BufferAttribute(wash.p, 3)); washGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wash.u, 2));
  const washMat = new THREE.ShaderMaterial({ uniforms: { uT }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uT; varying vec2 v; void main(){ float x=v.x+sin(uT*.11)*3., y=v.y*16.; vec3 c=vec3(.02,.2,.07)*(1.1-v.y*.55)*(.75+.25*sin(v.x*1.55));
      vec2 q=vec2(mod(x,17.)-8.5, y-9.-sin(uT*.23+floor(x/17.)*2.3)*2.5); float r=length(q), a=atan(q.y,q.x)+uT*.14; float k=floor(r/.9)*4.+4., u=(fract(a*k/6.2832)-.5)*6.2832*max(r,.3)/k; float pet=smoothstep(.34,.2,length(vec2(u*1.5,(fract(r/.9)-.5)*.9)))*smoothstep(4.6,3.,r)*step(.7,r);
      c+=mix(vec3(.05,.1,.75),vec3(.4,.12,.65),.5+.5*sin(uT*.17+floor(x/17.)*1.7))*pet; gl_FragColor=vec4(c,1.); }` });
  const washMesh = mesh(green, washGeo, washMat); washMesh.receiveShadow = false;
  const bg = new THREE.BufferGeometry(), bn = bulbs.length / 4, bpos = new Float32Array(bn * 3), ph = new Float32Array(bn); for (let i = 0; i < bn; i++) { bpos.set(bulbs.slice(i * 4, i * 4 + 3), i * 3); ph[i] = bulbs[i * 4 + 3]; }
  bg.setAttribute('position', new THREE.BufferAttribute(bpos, 3)); bg.setAttribute('ph', new THREE.BufferAttribute(ph, 1)); bg.computeBoundingSphere(); const uH = { value: 700 };
  const lights = new THREE.Points(bg, new THREE.ShaderMaterial({ uniforms: { uT, uH }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute float ph; uniform float uT,uH; varying float vB; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; vB=.75+.25*sin(uT*(1.5+ph*2.5)+ph*40.); gl_PointSize=clamp(.15*uH/-m.z,1.6,11.); }`,
    fragmentShader: 'varying float vB; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.15,d); gl_FragColor=vec4(mix(vec3(1.,.62,.2),vec3(1.,.95,.75),smoothstep(.5,0.,d))*vB*a,1.); }' }));
  green.g.add(lights);

  // ---------- people on the benches
  const sitters = [], want = [0, 1];
  if (G.people) { const p = G.places.cakeworld, old = G.people.list.filter(n => n.behaviour === 'sit' && p && Math.hypot(n.pos.x - p.x, n.pos.z - p.z) < 10);
    want.forEach((k, i) => { const s = seats[k], n = old[i] || G.people.spawn(i % 2 ? 'student_f' : 'student_m', s.x, s.z, { behaviour: 'sit', idleMode: i < 2 ? 'talk' : 'idle', heading: s.h });
      n.pos.set(s.x, G.heightAt(s.x, s.z), s.z); n.heading = s.h; n.human.group.rotation.y = s.h; if (n.bench) n.bench.visible = false; n.human.group.traverse(o => { o.castShadow = false; }); s.taken = true; sitters.push(n); }); }

  // ---------- sitting down
  let seat = null, rest = -99, offer = null, time = 0;
  const stand = () => { if (!seat) return; const s = seat; seat = null; const x = s.x + Math.sin(s.h) * .7, z = s.z + Math.cos(s.h) * .7, q = P.resolve(x, z, .4); G.player.pos.set(q.x, G.heightAt(q.x, q.z), q.z); };
  const sit = s => { seat = s; if (time - rest > 60) { rest = time; G.state.caffeine = clamp(G.state.caffeine + 4, 0, 100); G.ui.toast('You sit. Nothing is due for one whole minute. Calm, and caffeine +4.'); } };

  // ---------- festival nights: the first one you see, then every third
  let nights = 0, told = false, was = false, fest = false; try { nights = +localStorage.getItem('mm-nights') || 0; told = !!localStorage.getItem('mm-fest'); } catch { }
  const api = { sites: [...sites, still], get offer() { return offer; }, get seated() { return !!seat; }, get festival() { return fest; }, set festival(v) { fest = v; }, seats, sitters, stand,
    floor(x, z) { if (x < -74 || x > 106 || z < -100 || z > 2) return null; if (Math.abs(x - ax) < ar && Math.abs(z - az) < ar) return floorAt(x, z); const dx = x - 30.9, dz = z + 79.4, s = dx * RD[0] + dz * RD[1], o = dx * RN[0] + dz * RN[1]; return s > S0 && s < S1 && o > WO && o < TOP ? bankY(s, o) : null; },
    update(dt) {
      time += dt; uT.value = time % 3600; const S = G.state, p = G.player, night = !!S.night;
      if (night && !was) { nights++; fest = nights % 3 === 1; try { localStorage.setItem('mm-nights', nights); } catch { } } if (!night) fest = false; was = night;
      uN.value = night ? 1 : 0; glowMat.color.set(night ? '#ffd596' : '#8d918c');
      const cam = G.camera.position, dg = Math.hypot(cam.x - garden.x, cam.z - garden.z), db = Math.hypot(cam.x - green.x, cam.z - green.z); garden.g.visible = !p.inside && dg < 100; green.g.visible = !p.inside && db < 150; still.g.visible = !p.inside && Math.min(dg, db) < 480; hard.castShadow = Math.min(dg, db) < 90;
      lights.visible = washMesh.visible = fest && night; uH.value = G.renderer.domElement.height;
      if (fest && night && !told && G.ui.playing && !p.inside) { told = true; G.ui.subtitle('Campus', "Festival lights by the Biology block. Electricity bill: next semester's problem.", 6); try { localStorage.setItem('mm-fest', '1'); } catch { } }
      offer = null;
      if (seat) { const t = G.ui.touch?.move, moving = t && (Math.abs(t.x) > .3 || Math.abs(t.y) > .3) || ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'Space'].some(k => G.debug?.keys.has(k));
        if (moving || p.inside || p.vehicle || p.human.down || Math.hypot(p.pos.x - seat.x, p.pos.z - seat.z) > 1) { if (!p.inside && !p.vehicle && moving) stand(); else seat = null; return; }
        p.pos.set(seat.x, G.heightAt(seat.x, seat.z), seat.z); p.heading = seat.h; p.speed = 0; p.human.group.position.copy(p.pos); p.human.group.rotation.y = seat.h; p.human.setPose('sit', 0, dt); offer = { text: 'Stand up', fn: stand }; return; }
      if (!p.inside && !p.vehicle && garden.g.visible) for (const s of seats) if (!s.taken && Math.hypot(s.x - p.pos.x, s.z - p.pos.z) < 1.5) { offer = { text: 'Sit on the bench', fn: () => sit(s) }; break; }
    } };
  return api;
}
