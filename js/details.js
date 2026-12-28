// Small things seen in photos: amaltas on the hostel road, flowering shrubs, paver paths with yellow and teal rails, stone walls, the dam wall, the court canopy and the inside of the Indoor Stadium. Exact positions are guesses.
import * as THREE from 'three';
import { canvas, tex, rng, clamp, inside, polyDist, centre } from './tex.js';

const TAU = Math.PI * 2, C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const PAVE = C('#a8483c'), PAVE2 = C('#7e342c'), KERB = C('#b9b2a4'), YEL = C('#e0bc30'), TEAL = C('#2f8f9a'), STONE = [C('#625a52'), C('#4f4a44'), C('#746c62'), C('#3f3b36')], MOSS = C('#4d5a30'), LEAF = [C('#356a22'), C('#4a8028'), C('#28541c')], IVY = [C('#1c3d14'), C('#27501a'), C('#386322')], GOLD = [C('#ffe214'), C('#f6dc1c'), C('#ffee4a')], BARK = C('#77685a'), GRASS = [C('#688819'), C('#7fa022'), C('#57741a')], DAM = C('#2b2e2a'), DAM2 = C('#3a3d38'), LIME = C('#b9c22c'), STEEL = C('#8d9396'), METAL = C('#2a2d2e'), ROOFTOP = C('#9aa0a2'), UNDER = C('#1c1b17'), CLAY = C('#a34a30'), CHALK = C('#e8ddd0'), WHITE = C('#f2f0ea'), RED = C('#b3263a'), BLACK = C('#141414'), SIGN = C('#12835f'), BLOOM = ['#f2c418', '#e8702a', '#a23a8e', '#f2c418', '#d9542c', '#e0559a'].map(C);

// triangles with a colour each, lit from the side their corners are listed on
class Mesh3 {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; }
  tri(a, b, c, col, nm, glow = 0) {
    if (!nm) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; nm = [x / l, y / l, z / l]; }
    this.p.push(...a, ...b, ...c); this.n.push(...nm, ...nm, ...nm); this.c.push(...col, ...col, ...col); this.g.push(glow, glow, glow);
  }
  quad(a, b, c, d, col, nm, glow) { this.tri(a, b, c, col, nm, glow); this.tri(a, c, d, col, nm, glow); }
  // a box at (x, z), long side along (dx, dz), half length l, half width w
  box(x, z, dx, dz, l, w, y0, y1, col, glow) {
    const q = (u, v, y) => [x + dx * u - dz * v, y, z + dz * u + dx * v], P = [[-l, -w], [l, -w], [l, w], [-l, w]];
    for (let i = 0; i < 4; i++) { const [u, v] = P[i], [s, t] = P[(i + 1) % 4]; this.quad(q(u, v, y0), q(u, v, y1), q(s, t, y1), q(s, t, y0), col, null, glow); }
    this.quad(q(-l, -w, y1), q(-l, w, y1), q(l, w, y1), q(l, -w, y1), col, null, glow);
  }
  tube(a, b, r, col, sides = 4, r2 = r) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(), v = new THREE.Vector3().crossVectors(d, u);
    const at = (p, rr, i) => { const t = i / sides * TAU, c = Math.cos(t) * rr, s = Math.sin(t) * rr; return [p[0] + u.x * c + v.x * s, p[1] + u.y * c + v.y * s, p[2] + u.z * c + v.z * s]; };
    for (let i = 0; i < sides; i++) this.quad(at(a, r, i), at(a, r, i + 1), at(b, r2, i + 1), at(b, r2, i), col);
  }
  geo() { const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('glow', this.g, 1); g.computeBoundingSphere(); return g; }
}

export function createDetails(G) {
  const T = G.terrain, P = G.physics, H = (x, z) => T.heightAt(x, z), R = rng(2026), low = G.quality === 'low', uN = { value: 0 }, uT = { value: 0 };
  const pick = a => a[R() * a.length | 0], rnd = (a, b) => a + R() * (b - a);
  // one material for everything: both sides drawn, but lit by the listed normal so leaves and petals do not turn black
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .85 });
  mat.onBeforeCompile = s => { s.uniforms.uN = uN; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGl=glow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGl; uniform float uN;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vGl*uN*2.2;'); };
  mat.customProgramCacheKey = () => 'details';

  /* ---------- where things may stand ---------- */
  const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const boxes = T.lines.map(l => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of l.P) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); } return [a, b, c, d]; });
  const offRoad = (x, z, pad) => T.lines.every((l, i) => { const [a, b, c, d] = boxes[i], m = l.hw + pad; if (x < a - m || x > b + m || z < c - m || z > d + m) return true; for (let k = 1; k < l.P.length; k++) if (segD(x, z, l.P[k - 1], l.P[k]) < m) return false; return true; });
  const keep = []; const avoid = (x, z, r) => keep.push([x, z, r]);
  for (const p of Object.values(G.places)) avoid(p.x, p.z, 4.5);
  for (const [x, z] of G.collect.spots) avoid(x, z, 2);
  for (const g of G.quick.games) avoid(g.spot.x, g.spot.z, g.id === 'bowling' ? 34 : 17);
  avoid(G.ring.x, G.ring.z, 13);
  for (const { id } of G.trials.list) { const d = G.trials.def(id); for (const q of d.gates) avoid(q.x, q.z, 4.5); avoid(d.x, d.z, 7); for (let i = 1; i < d.route.length; i++) { const a = d.route[i - 1], b = d.route[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5); for (let k = 0; k < n; k++) avoid(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, 1.6); } }
  // the garden, the festival bank and the Administrative Complex belong to another file
  avoid(-200, -215, 46); avoid(-46, -46, 34);
  const cells = new Map(); for (const k of keep) for (let i = Math.floor((k[0] - k[2] - 2) / 16); i <= Math.floor((k[0] + k[2] + 2) / 16); i++) for (let j = Math.floor((k[1] - k[2] - 2) / 16); j <= Math.floor((k[1] + k[2] + 2) / 16); j++) { const id = i * 4096 + j; (cells.get(id) || cells.set(id, []).get(id)).push(k); }
  const spare = (x, z, pad) => !(cells.get(Math.floor(x / 16) * 4096 + Math.floor(z / 16)) || []).some(k => Math.hypot(x - k[0], z - k[1]) < k[2] + pad * .5);
  const roofs = [...G.data.buildings, ...G.data.pitches].map(b => ({ p: b.p, c: centre(b.p) })).map(b => ({ ...b, r: Math.max(...b.p.map(q => Math.hypot(q[0] - b.c[0], q[1] - b.c[1]))) }));
  const offRoof = (x, z, pad) => !roofs.some(b => Math.hypot(x - b.c[0], z - b.c[1]) < b.r + pad && (inside(b.p, x, z) || Math.abs(polyDist(b.p, x, z)) < pad));
  const clear = (x, z, pad, road = pad) => spare(x, z, pad) && offRoad(x, z, road) && polyDist(T.dam, x, z) > .8 && offRoof(x, z, pad) && !P.blocked(x, z, pad);

  const zone = (x, z, r, range) => ({ x, z, r, range, m: new Mesh3(), o: null });
  const hostel = zone(-25, 70, 150, 110), acad = zone(-105, -225, 150, 110), dam = zone(-60, 165, 95, 260), sport = zone(-185, 280, 45, 500), zones = [hostel, acad, dam, sport];
  const near = (x, z) => zones.reduce((a, b) => Math.hypot(x - a.x, z - a.z) - a.r < Math.hypot(x - b.x, z - b.z) - b.r ? a : b);
  // walk a road line in short steps: position, unit direction and distance along it
  const along = (l, step) => { const o = []; let s = 0; for (let i = 1; i < l.P.length; i++) { const a = l.P[i - 1], b = l.P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue; const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; for (; s < L; s += step) o.push({ x: a[0] + dx * s, z: a[1] + dz * s, dx, dz }); s -= L; } return o; };
  const side = (q, s, off) => [q.x - q.dz * off * s, q.z + q.dx * off * s];

  /* ---------- leaves, flowers, bushes, grass ---------- */
  const UP = [0, 1, 0];
  const leaf = (M, x, y, z, r, col, flat) => { const a = R() * TAU, t = flat ? 0 : rnd(-.5, .5), u = [Math.cos(a) * r, t * r, Math.sin(a) * r], v = [-Math.sin(a) * r * .6, flat ? 0 : rnd(-.4, .4) * r, Math.cos(a) * r * .6]; M.tri([x + u[0], y + u[1], z + u[2]], [x - u[0] * .5 + v[0], y - u[1] * .5 + v[1], z - u[2] * .5 + v[2]], [x - u[0] * .5 - v[0], y - u[1] * .5 - v[1], z - u[2] * .5 - v[2]], col, UP); };
  // a rounded clump with leaves standing out of it; flowering ones carry blooms on top
  function bush(M, x, z, r, bloom, neat) {
    const y = H(x, z), n = 7, ring = [[.78, .05], [1, .42], [.8, .8], [.36, 1.02]], at = (j, i) => { const [rr, h] = ring[j], a = i / n * TAU + j * .4, w = neat ? 1 : .82 + .36 * Math.abs(Math.sin(i * 2.3 + j + x)); return [x + Math.cos(a) * r * rr * w, y + h * r * (neat ? .95 : 1.05) * w, z + Math.sin(a) * r * rr * w]; };
    const shade = [LEAF[2], LEAF[0], LEAF[1], LEAF[1]], nm = i => { const a = (i + .5) / n * TAU; return [Math.cos(a) * .6, .8, Math.sin(a) * .6]; };
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) M.quad(at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i), shade[j], nm(i));
    for (let i = 0; i < n; i++) M.tri(at(3, i), at(3, i + 1), [x, y + r * 1.08, z], shade[3], UP);
    if (neat) return;
    const spot = () => { const a = R() * TAU, h = rnd(.25, 1.2), w = h > 1 ? rnd(0, .5) : rnd(.7, 1.08); return [x + Math.cos(a) * r * w, y + h * r, z + Math.sin(a) * r * w]; };
    for (let i = 0; i < (low ? 8 : 18); i++) leaf(M, ...spot(), .2, pick(LEAF));
    if (bloom) for (let i = 0; i < (low ? 14 : 28); i++) leaf(M, ...spot(), rnd(.11, .17), bloom);
  }
  function tuft(M, x, z) { const y = H(x, z) - .05; for (let i = 0; i < 5; i++) { const a = R() * TAU, h = rnd(.45, 1.15), bx = x + rnd(-.25, .25), bz = z + rnd(-.25, .25); M.tri([bx - .05, y, bz], [bx + .05, y, bz], [bx + Math.cos(a) * h * .35, y + h, bz + Math.sin(a) * h * .35], GRASS[i % 3], UP); } }

  /* ---------- amaltas: golden shower trees along the hostel road, with petals under them ---------- */
  const trees = [];
  function amaltas(M, x, z) {
    const y = H(x, z), h = rnd(3, 3.6), top = [x + rnd(-.3, .3), y + h, z + rnd(-.3, .3)]; M.tube([x, y - .3, z], top, .32, BARK, 5, .22); P.circle(x, z, .34); trees.push([x, y, z]);
    for (let b = 0; b < 6; b++) { const a = b / 6 * TAU + R(), r = b ? rnd(2, 3.3) : .4, tip = [top[0] + Math.cos(a) * r, top[1] + (b ? rnd(1.4, 2.6) : 3.2), top[2] + Math.sin(a) * r]; M.tube(top, tip, .15, BARK, 4, .05);
      for (let i = 0; i < (low ? 10 : 30); i++) leaf(M, tip[0] + rnd(-1.4, 1.4), tip[1] + rnd(0, 1.1), tip[2] + rnd(-1.4, 1.4), rnd(.3, .48), pick(LEAF));
      // long hanging bunches, wide at the top and thinning to a point
      for (let i = 0; i < (low ? 34 : 44); i++) { const cx = tip[0] + rnd(-1.5, 1.5), cy = tip[1] + rnd(-.2, .9), cz = tip[2] + rnd(-1.5, 1.5), n = low ? 3 : 5, gap = low ? .28 : .19; for (let k = 0; k < n; k++) for (let e = 0; e < (low || k > 2 ? 1 : 2); e++) leaf(M, cx + rnd(-.11, .11), cy - k * gap - rnd(0, .1), cz + rnd(-.11, .11), (low ? .38 : .24) * (1 - k / (n + 2)), pick(GOLD)); } }
    for (let i = 0; i < (low ? 80 : 200); i++) { const a = R() * TAU, r = Math.sqrt(R()) * 4.6, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (T.surface(px, pz) !== 'road') leaf(M, px, H(px, pz) + .08, pz, .12, pick(GOLD), true); }
  }
  const hostelRoad = T.lines[1];
  { let last = -99, s = 1; along(hostelRoad, 2).forEach((q, i) => { if (trees.length >= (low ? 9 : 13) || i - last < 8 || q.z < -5 || q.x < -135) return; for (const e of [s, -s]) { const [x, z] = side(q, e, hostelRoad.hw + rnd(2.8, 3.6)); if (clear(x, z, 1, 2) && Math.abs(H(x, z) - H(q.x, q.z)) < 2.2 && !trees.some(t => Math.hypot(t[0] - x, t[2] - z) < 11)) { amaltas(hostel.m, x, z); last = i; s = -e; return; } } }); }

  /* ---------- paver footpaths, rails, stone walls ---------- */
  function paver(M, a, b, s, i0, o0, o1, i) {
    const pt = (q, o) => { const [x, z] = side(q, s, o); return [x, H(x, z) + .07, z]; }, mid = (o0 + o1) / 2, shift = i % 2 ? .22 : -.22;
    // two halves cut on a slant, swapping colour, give the zigzag
    M.quad(pt(a, o0), pt(a, mid + shift), pt(b, mid - shift), pt(b, o0), i % 2 ? PAVE : PAVE2, UP); M.quad(pt(a, mid + shift), pt(a, o1), pt(b, o1), pt(b, mid - shift), i % 2 ? PAVE2 : PAVE, UP);
  }
  const railSpans = [];
  function footpath(id, s, rail) {
    const l = T.lines[id], S = along(l, low ? 1.6 : .8), o0 = l.hw + .3, o1 = l.hw + 1.75, M = near(S[S.length >> 1].x, S[S.length >> 1].z).m;
    const ok = (q, o, pad) => { const [x, z] = side(q, s, o); return clear(x, z, pad, .15); };
    for (let i = 0; i < S.length - 1; i++) { const a = S[i], b = S[i + 1]; if (Math.hypot(b.x - a.x, b.z - a.z) < 2.5 && [o0, o1].every(o => { const [x, z] = side(a, s, o); return offRoad(x, z, .05) && offRoof(x, z, .3) && Math.hypot(x + 200, z + 215) > 46 && Math.hypot(x + 46, z + 46) > 34; })) { paver(M, a, b, s, 0, o0, o1, i); const [x, z] = side(a, s, o1), [u, v] = side(b, s, o1); M.quad([x, H(x, z) + .07, z], [u, H(u, v) + .07, v], [u, H(u, v) - .1, v], [x, H(x, z) - .1, z], KERB, UP); } }
    if (!rail) return;
    const o = o1 + .2, every = low ? 2 : 3; let n = 0;
    for (let i = 0; i + every < S.length; i += every) { const a = S[i], b = S[i + every]; if (!ok(a, o, .35) || !ok(b, o, .35) || !ok(S[i + (every >> 1)], o, .35)) continue; if (++n % 11 === 0) continue; // a way through every so often
      const [x, z] = side(a, s, o), [u, v] = side(b, s, o); if (Math.hypot(u - x, v - z) > 3.6) continue; const y = H(x, z), w = H(u, v), col = (n >> 1) % 2 ? YEL : TEAL;
      M.tube([x, y - .2, z], [x, y + 1.02, z], .045, col); M.tube([u, w - .2, v], [u, w + 1.02, v], .045, col); for (const h of [.55, 1]) M.tube([x, y + h, z], [u, w + h, v], .04, col); P.wall(x, z, u, v); railSpans.push([(x + u) / 2, (z + v) / 2]); }
  }
  function stone(M, x, z, dx, dz, len, h, y0, y1, ivy) {
    const col = pick(STONE), top = y1 + h, yb = Math.min(y0, y1) - .4;
    M.box(x, z, dx, dz, len / 2, .25, yb, top, col); M.box(x, z, dx, dz, len / 2, .3, top, top + .09, STONE[3]);
    const nx = -dz, nz = dx; for (const e of [-1, 1]) for (let i = 0; i < (low ? 4 : 9); i++) { const u = rnd(-.4, .4) * len, yy = rnd(yb + .45, top - .1), w = rnd(.14, .34), t = rnd(.1, .22), at = (a, b) => [x + dx * (u + a) + nx * e * .265, yy + b, z + dz * (u + a) + nz * e * .265]; M.quad(at(-w, -t), at(w * .7, -t * .8), at(w, t * .7), at(-w * .6, t), R() < .25 ? MOSS : pick(STONE), [nx * e, 0, nz * e]); }
    if (ivy) for (let i = 0; i < ivy; i++) { const u = rnd(-.52, .52) * len, yy = Math.max(rnd(yb + .5, top + .25), rnd(yb + .5, top + .25)), o = .31 + R() * .12, px = x + dx * u + nx * o * ivySide, pz = z + dz * u + nz * o * ivySide, r = rnd(.07, .13), a = R() * TAU; M.tri([px + dx * Math.cos(a) * r, yy + Math.sin(a) * r, pz + dz * Math.cos(a) * r], [px + dx * Math.cos(a + 2.2) * r, yy + Math.sin(a + 2.2) * r, pz + dz * Math.cos(a + 2.2) * r], [px + dx * Math.cos(a + 4.1) * r, yy + Math.sin(a + 4.1) * r, pz + dz * Math.cos(a + 4.1) * r], pick(IVY), [nx * ivySide * .7, .7, nz * ivySide * .7]); }
  }
  let ivySide = 1, creeper = null;
  // one creeper-covered wall with the red hydrant pipe and the green walking sign, on the first academic road with room for it
  function creeperWall(id, s) {
    const l = T.lines[id], S = along(l, 2), o = l.hw + 3, M = acad.m;
    for (let i = 3; i + 6 < S.length; i++) {
      const run = [0, 1, 2, 3, 4, 5].map(k => S[i + k]); if (!run.every(q => { const [x, z] = side(q, s, o); return clear(x, z, .5, 2); })) continue;
      ivySide = -s;
      for (let k = 0; k < 5; k++) { const [x, z] = side(run[k], s, o), [u, v] = side(run[k + 1], s, o), L = Math.hypot(u - x, v - z); stone(M, (x + u) / 2, (z + v) / 2, (u - x) / L, (v - z) / L, L + .1, 2.3, H(x, z), H(u, v), low ? 440 : 520); P.wall(x, z, u, v); }
      const q = run[2], nx = q.dz * s, nz = -q.dx * s, at = (f, up, off = 0) => { const [x, z] = side(q, s, o - off); return [x + q.dx * f, H(...side(q, s, o)) + up, z + q.dz * f]; };
      M.tube(at(0, 1.9, .25), at(0, 1.9, .62), .15, RED, 8); M.tube(at(0, 1.98, .62), at(0, .8, .62), .15, RED, 8); M.tube(at(0, .85, .62), at(.55, .85, .62), .15, RED, 8); for (const y of [1.28, 1.4]) M.tube(at(0, y - .03, .62), at(0, y + .03, .62), .23, RED, 8); M.tube(at(.5, .85, .62), at(.64, .85, .62), .23, RED, 8); for (const y of [.73, .99]) M.tube(at(.64, y, .62), at(.76, y, .62), .085, BLACK, 6);
      // green diamond with two little walkers on steps
      const S0 = (f, up) => at(1.9 + f, 1.75 + up, 1.05), face = [nx, 0, nz]; M.tube(at(1.9, -.2, 1), at(1.9, 1.35, 1), .035, STEEL, 5); M.quad(S0(0, -.45), S0(.45, 0), S0(0, .45), S0(-.45, 0), SIGN, face);
      const W = (f, up, w, h) => { const b = (a, c) => at(1.9 + f + a, 1.75 + up + c, 1.07); M.quad(b(-w, -h), b(w, -h), b(w, h), b(-w, h), WHITE, face); };
      for (const [f, up] of [[-.13, .04], [.14, -.05]]) { W(f, up + .14, .03, .03); W(f, up + .03, .028, .07); W(f - .04, up - .08, .016, .05); W(f + .04, up - .08, .016, .05); }
      W(-.14, -.11, .11, .013); W(.13, -.2, .11, .013);
      creeper = { x: q.x, z: q.z, dx: q.dx, dz: q.dz, s, o, id }; return true;
    }
    return false;
  }
  // low rough retaining walls where the ground climbs beside a road
  function retaining(id, offset, max) {
    const l = T.lines[id], S = along(l, 2); let n = 0;
    for (const s of [-1, 1]) { let run = [];
      const flush = () => { if (run.length >= 4 && n < max) { const h = rnd(.75, .95); for (const [x, z, u, v] of run.slice(0, 14)) { const L = Math.hypot(u - x, v - z); stone(near(x, z).m, (x + u) / 2, (z + v) / 2, (u - x) / L, (v - z) / L, L + .1, h, H(x, z), H(u, v)); P.wall(x, z, u, v); n++; } } run = []; };
      for (let i = 0; i + 1 < S.length; i++) { const a = S[i], b = S[i + 1], o = l.hw + offset, [x, z] = side(a, s, o), [u, v] = side(b, s, o), L = Math.hypot(u - x, v - z), [fx, fz] = side(a, s, o + 2.5);
        if (L < .8 || L > 3.2 || H(fx, fz) - H(a.x, a.z) < .45 || !clear(x, z, .45, 1.6) || !clear(u, v, .45, 1.6)) flush(); else run.push([x, z, u, v]); if (run.length >= 14) { flush(); i += 3; } }
      flush(); }
  }
  creeperWall(28, 1) || creeperWall(28, -1) || creeperWall(33, 1) || creeperWall(33, -1) || creeperWall(30, 1);
  // the path goes on the lower side of each road, so the wall and the rail face each other
  const lowSide = id => { const l = T.lines[id]; let s = 0; for (const q of along(l, 4)) { const [a, b] = side(q, 1, l.hw + 4), [c, d] = side(q, -1, l.hw + 4); s += H(a, b) - H(c, d); } return s > 0 ? -1 : 1; };
  for (const id of [28, 33, 30]) footpath(id, creeper?.id === id ? -creeper.s : lowSide(id), true);
  footpath(1, lowSide(1), false);
  for (const id of [28, 33, 30]) retaining(id, 2.6, low ? 30 : 45); retaining(1, 2.4, 30);

  /* ---------- shrubs ---------- */
  function row(id, step, off, max, fn) { const l = T.lines[id]; let n = 0; for (const [i, q] of along(l, step).entries()) { if (n >= max) break; const s = i % 3 ? 1 : -1, [x, z] = side(q, s, l.hw + off + rnd(0, 1.2)); if (clear(x, z, .7, 2.2)) { fn(x, z); n++; } } }
  for (const id of [28, 33, 30]) row(id, 6, 3.2, low ? 8 : 16, (x, z) => bush(near(x, z).m, x, z, rnd(.55, .95), pick(BLOOM)));
  row(2, 5, 2.4, low ? 8 : 14, (x, z) => bush(near(x, z).m, x, z, rnd(.6, 1), pick(BLOOM)));
  // round clipped bushes along the walls of the hostels and the academic blocks
  { let n = 0; for (const b of G.data.buildings) { if (!/Ponmudi|Agasthya|Sispara|PhD Hostel|Physics|Chemistry|Lecture|Academic/.test(b.n || '')) continue; const Q = b.p; let m = 0; for (let i = 0; i < Q.length && m < (low ? 5 : 9); i++) { const a = Q[i], c = Q[(i + 1) % Q.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); for (let t = 3; t < L - 3 && m < (low ? 5 : 9); t += 2.4) { let x = a[0] + (c[0] - a[0]) * t / L, z = a[1] + (c[1] - a[1]) * t / L, nx = (c[1] - a[1]) / L, nz = -(c[0] - a[0]) / L; if (inside(Q, x + nx, z + nz)) { nx = -nx; nz = -nz; } x += nx * 1.7; z += nz * 1.7; if (clear(x, z, .8, 1.5)) { bush(near(x, z).m, x, z, rnd(.45, .6), null, true); m++; n++; } } } } }

  /* ---------- reservoir: stained dam wall, ladder, rail, bright grass ---------- */
  let damMid;
  { const M = dam.m, D = T.dam, L0 = T.level, top = L0 + 1.55;
    const piece = (i, ladder) => { const a = D[i], b = D[(i + 1) % D.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, ox = dz, oz = -dx, at = (t, o) => [a[0] + dx * t + ox * o, a[1] + dz * t + oz * o];
      const n = Math.max(1, Math.round(L / 3)); for (let k = 0; k < n; k++) { const [x, z] = at(L * (k + .5) / n, -.35); M.box(x, z, dx, dz, L / n / 2 + .02, .55, L0 - 2, top, k % 3 === 1 ? DAM2 : DAM); M.box(x, z, dx, dz, L / n / 2 + .02, .66, top, top + .14, DAM2);
        for (let j = 0; j < 4; j++) { const t = L * (k + R()) / n, y = L0 + rnd(.2, 1.2), w = rnd(.08, .3), [p, q] = at(t, -.91), [u, v] = at(t + w, -.91); M.quad([p, y - rnd(.3, .9), q], [u, y - .5, v], [u, y, v], [p, y, q], R() < .5 ? MOSS : DAM2, [-ox, 0, -oz]); } }
      for (let t = 0; t <= L; t += 2) { const [x, z] = at(Math.min(t, L - .05), -.7); M.tube([x, top + .1, z], [x, top + 1.1, z], .04, LIME); }
      for (const h of [.6, 1.08]) M.tube([...at(0, -.7).slice(0, 1), top + h, at(0, -.7)[1]], [at(L, -.7)[0], top + h, at(L, -.7)[1]], .04, LIME);
      if (ladder) { const t = L * .5, rail = (s, y) => { const [x, z] = at(t + s, -1.05); return [x, y, z]; }; for (const s of [-.28, .28]) M.tube(rail(s, L0 - .6), rail(s, top + .9), .035, STEEL); for (let y = L0 - .3; y < top + .2; y += .3) M.tube(rail(-.28, y), rail(.28, y), .022, STEEL); damMid = { x: at(t, 0)[0], z: at(t, 0)[1], ox, oz }; } };
    piece(9, true); piece(10); piece(11); piece(12); piece(13);
    let n = 0; const want = low ? 260 : 520; for (let tries = 0; tries < 4000 && n < want; tries++) { const i = R() * D.length | 0; if (i >= 9 && i <= 13) continue; const a = D[i], b = D[(i + 1) % D.length], t = R(), dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), o = rnd(-.15, 1.9), x = a[0] + dx * t + dz / L * o, z = a[1] + dz * t - dx / L * o; if (o > .5 && !(offRoad(x, z, .8) && offRoof(x, z, .5))) continue; tuft(M, x, z); n++; }
    let b = 0; for (let tries = 0; tries < 900 && b < (low ? 16 : 30); tries++) { const i = R() * D.length | 0, a = D[i], c = D[(i + 1) % D.length], t = R(), dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), o = rnd(2, 5), x = a[0] + dx * t + dz / L * o, z = a[1] + dz * t - dx / L * o; if (clear(x, z, .8, 1.6)) { bush(M, x, z, rnd(.6, 1.15), pick(BLOOM)); b++; } } }

  /* ---------- sports terrace: red clay, a dark barrel canopy, chain-link fence, floodlights, a lattice tower ---------- */
  let court, fenceMesh;
  { const M = sport.m, p = G.data.pitches.find(q => /^Volleyball Court/.test(q.n || '')) || G.data.pitches.find(q => /Volleyball/.test(q.n || '') && q.p[0][1] > 150), Q = p.p, c = centre(Q);
    // u runs along the long side, v across
    let a = Q[0], b = Q[1]; for (let i = 0; i < 4; i++) { const s = Q[i], t = Q[(i + 1) % 4]; if (Math.hypot(t[0] - s[0], t[1] - s[1]) > Math.hypot(b[0] - a[0], b[1] - a[1])) { a = s; b = t; } }
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, hl = L / 2, hw = Math.abs((c[0] - a[0]) * -dz + (c[1] - a[1]) * dx), at = (u, v) => [c[0] + dx * u - dz * v, c[1] + dz * u + dx * v];
    let base = -1e9; for (const u of [-hl, 0, hl]) for (const v of [-hw, 0, hw]) base = Math.max(base, H(...at(u, v)));
    const g = (u, v, lift) => { const [x, z] = at(u, v); return [x, H(x, z) + lift, z]; };
    for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) { const u0 = -hl - 1 + (L + 2) * i / 12, u1 = -hl - 1 + (L + 2) * (i + 1) / 12, v0 = -hw - 1 + (hw * 2 + 2) * j / 8, v1 = -hw - 1 + (hw * 2 + 2) * (j + 1) / 8; M.quad(g(u0, v0, .08), g(u0, v1, .08), g(u1, v1, .08), g(u1, v0, .08), CLAY, UP); }
    const line = (u0, v0, u1, v1) => { const n = 8; for (let i = 0; i < n; i++) { const p0 = [u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n], p1 = [u0 + (u1 - u0) * (i + 1) / n, v0 + (v1 - v0) * (i + 1) / n], du = u1 - u0, dv = v1 - v0, l = Math.hypot(du, dv), eu = -dv / l * .05, ev = du / l * .05; M.quad(g(p0[0] - eu, p0[1] - ev, .11), g(p1[0] - eu, p1[1] - ev, .11), g(p1[0] + eu, p1[1] + ev, .11), g(p0[0] + eu, p0[1] + ev, .11), CHALK, UP); } };
    const cu = hl - 1.6, cv = hw - 1.6; line(-cu, -cv, cu, -cv); line(-cu, cv, cu, cv); line(-cu, -cv, -cu, cv); line(cu, -cv, cu, cv); line(0, -cv, 0, cv);
    // canopy: thin columns down both long sides, a shallow arch across, dark underneath and pale on top
    const eave = base + 6, rise = 2.6, W = hw + 1.2, arc = (v, lift) => base + 6 + lift + rise * (1 - (v / W) ** 2), N = 14, U = hl + .6;
    for (const s of [-1, 1]) for (let k = 0; k <= 4; k++) { const [x, z] = at(-hl + L * k / 4, s * W); if (!spare(x, z, .2) || !offRoad(x, z, .6)) continue; M.tube([x, H(x, z) - .3, z], [x, eave, z], .11, METAL, 6); P.circle(x, z, .2); }
    const q = (u, v, lift) => { const [x, z] = at(u, v); return [x, arc(v, lift), z]; };
    for (let i = 0; i < N; i++) { const v0 = -W - .3 + (W + .3) * 2 * i / N, v1 = -W - .3 + (W + .3) * 2 * (i + 1) / N; M.quad(q(-U, v0, 0), q(U, v0, 0), q(U, v1, 0), q(-U, v1, 0), UNDER, [0, -1, 0]); M.quad(q(-U, v0, .14), q(-U, v1, .14), q(U, v1, .14), q(U, v0, .14), ROOFTOP); for (const u of [-U, U]) M.quad(q(u, v0, -.05), q(u, v1, -.05), q(u, v1, .19), q(u, v0, .19), ROOFTOP, [dx * Math.sign(u), 0, dz * Math.sign(u)]); }
    for (let k = 0; k <= 4; k++) { const u = -hl + L * k / 4; for (let i = 0; i < N; i++) { const v0 = -W + W * 2 * i / N, v1 = -W + W * 2 * (i + 1) / N; M.tube(q(u, v0, -.12), q(u, v1, -.12), .06, METAL); } M.tube(q(u, -W, -.2), q(u, W, -.2), .035, METAL); }
    for (const s of [-1, 1]) M.tube(q(-U, s * W, -.05), q(U, s * W, -.05), .08, METAL);
    // fence round three sides and part of the fourth
    const fp = [], fu = [], fi = [], FW = W + 1.6, FL = hl + 2.6;
    const fence = (u0, v0, u1, v1) => { const n = Math.ceil(Math.hypot(u1 - u0, v1 - v0) / 3); for (let k = 0; k < n; k++) { const [x, z] = at(u0 + (u1 - u0) * k / n, v0 + (v1 - v0) * k / n), [u, v] = at(u0 + (u1 - u0) * (k + 1) / n, v0 + (v1 - v0) * (k + 1) / n), y = H(x, z), w = H(u, v); if (![[x, z], [u, v], [(x + u) / 2, (z + v) / 2]].every(([px, pz]) => spare(px, pz, .2) && offRoad(px, pz, .6) && !P.blocked(px, pz, .2))) continue; const i = fp.length / 3, l = Math.hypot(u - x, v - z); fp.push(x, y, z, u, w, v, u, w + 2.6, v, x, y + 2.6, z); fu.push(0, 0, l * 2, 0, l * 2, 5.2, 0, 5.2); fi.push(i, i + 1, i + 2, i, i + 2, i + 3); M.tube([x, y - .2, z], [x, y + 2.7, z], .045, C('#1f3b2e')); M.tube([x, y + 2.65, z], [u, w + 2.65, v], .035, C('#1f3b2e')); P.wall(x, z, u, v); } };
    fence(-FL, -FW, FL, -FW); fence(-FL, FW, FL, FW); fence(-FL, -FW, -FL, FW); fence(FL, -FW, FL, -2.5); fence(FL, 2.5, FL, FW);
    const ft = tex(canvas(64, 64, g2 => { g2.strokeStyle = 'rgba(70,110,90,.95)'; g2.lineWidth = 4; g2.beginPath(); for (const [p0, p1] of [[[0, 0], [64, 64]], [[64, 0], [0, 64]]]) { g2.moveTo(...p0); g2.lineTo(...p1); } g2.stroke(); }));
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2)); fg.setIndex(fi); fg.computeVertexNormals();
    fenceMesh = new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ map: ft, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    // floodlight masts with a two by two lamp frame
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const u = su * (FL + .7), v = sv * (FW + .7), [x, z] = at(u, v); if (!spare(x, z, .4) || !offRoad(x, z, .8) || P.blocked(x, z, .3)) continue; const y = H(x, z), top = base + 14; M.tube([x, y - .4, z], [x, top + 1.5, z], .16, METAL, 6, .09); P.circle(x, z, .25);
      const l = Math.hypot(c[0] - x, c[1] - z), ix = (c[0] - x) / l, iz = (c[1] - z) / l, sx = -iz, sz = ix, f = (a2, up, o = .12) => [x + sx * a2 + ix * o, top + up, z + sz * a2 + iz * o];
      for (const up of [0, .75, 1.5]) M.tube(f(-.85, up), f(.85, up), .045, METAL); for (const a2 of [-.85, 0, .85]) M.tube(f(a2, 0), f(a2, 1.5), .045, METAL);
      for (const a2 of [-.43, .43]) for (const up of [.38, 1.12]) M.quad(f(a2 - .28, up - .2, .2), f(a2 + .28, up - .2, .2), f(a2 + .28, up + .2, .28), f(a2 - .28, up + .2, .28), C('#d9d8c8'), [ix, -.2, iz], 1); }
    // grey lattice mast behind the court
    for (let r = 14, done = false; r < 50 && !done; r += 2) { const [x, z] = at(-FL - r, -FW - 2); if (!clear(x, z, 2.4, 2)) continue; done = true; const y = H(x, z) - .3, h = 27, leg = (k, t) => { const s = 1.7 - t * 1.25, a2 = k * TAU / 4 + TAU / 8; return [x + Math.cos(a2) * s, y + h * t, z + Math.sin(a2) * s]; };
      for (let k = 0; k < 4; k++) { M.tube(leg(k, 0), leg(k, 1), .09, STEEL); for (let j = 0; j < 9; j++) { M.tube(leg(k, j / 9), leg(k + 1, (j + 1) / 9), .035, STEEL, 3); M.tube(leg(k, (j + 1) / 9), leg(k + 1, (j + 1) / 9), .035, STEEL, 3); } }
      for (let k = 0; k < 3; k++) { const a2 = k * TAU / 3; M.box(x + Math.cos(a2) * .75, z + Math.sin(a2) * .75, -Math.sin(a2), Math.cos(a2), .18, .06, y + h - 2.4, y + h - .6, WHITE); } M.tube([x, y + h, z], [x, y + h + 2, z], .05, RED); P.circle(x, z, 1.8); }
    court = { x: c[0], z: c[1], dx, dz, hl, hw, y: base }; }

  /* ---------- meshes ---------- */
  for (const Z of zones) { if (!Z.m.p.length) continue; const o = Z.o = new THREE.Mesh(Z.m.geo(), mat); o.receiveShadow = true; o.castShadow = G.quality === 'high' && (Z === hostel || Z === sport); o.matrixAutoUpdate = false; G.scene.add(o); Z.tris = Z.m.p.length / 9; Z.m = null; }
  fenceMesh.matrixAutoUpdate = false; G.scene.add(fenceMesh);
  // petals drifting down under the amaltas, moved by the graphics card
  const petals = (() => { const per = low ? 10 : 22, p = [], s = []; for (const [x, y, z] of trees) for (let i = 0; i < per; i++) { p.push(x + rnd(-3.2, 3.2), y, z + rnd(-3.2, 3.2)); s.push(R()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(s, 1)); const m = new THREE.PointsMaterial({ color: '#f4d714', size: .14 });
    m.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float seed; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat k=fract(seed*7.31+uT*(.07+seed*.05)); transformed.y+=(1.-k)*4.6+.1; transformed.x+=sin(uT*1.3+seed*40.)*.45+k*.8; transformed.z+=cos(uT*.9+seed*23.)*.45;'); };
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.visible = false; G.scene.add(o); return o; })();

  /* ---------- inside the Indoor Stadium, and twenty seconds of free throws ---------- */
  const door = stadiumDoor(G), hall = stadiumHall(G, mat, R);
  let shoot = null, ball = null, flying = 0, made = false, t = 0;
  const bar = Array.from({ length: 11 }, (_, i) => ({ text: 'Shoot when the dot is in the middle  ' + Array.from({ length: 11 }, (__, k) => k === i ? '●' : k === 5 ? '┃' : '·').join(''), fn: () => throwBall() }));
  const start = { text: 'Free throws (20 seconds)', fn: () => { shoot = { left: 20, score: 0, n: 0, v: 0 }; G.ui.toast('20 seconds. Press when the dot is in the middle.'); } };
  const enter = { text: 'Enter the Indoor Stadium', fn: () => G.enter('stadium', 'stadium') };
  G.on('exit', () => { if (hall.visited) { hall.visited = false; G.teleport(door.x, door.z, door.heading); } });
  G.on('enter', ({ id }) => { if (id === 'stadium') hall.visited = true; shoot = null; });
  function throwBall() { if (flying > 0 || !shoot) return; const v = Math.abs(shoot.v - 5); made = v === 0 || (v === 1 && Math.random() < .55); flying = .9; shoot.n++; const p = G.player.pos; ball.userData.from.set(p.x - hall.ox, 1.9, p.z - hall.oz); ball.userData.miss = made ? 0 : (Math.random() < .5 ? -1 : 1) * (.45 + Math.random() * .5); ball.visible = true; G.audio?.thump?.(); }
  function finish() { const { score, n } = shoot; shoot = null; G.ui.toast(`${score} of ${n}. ` + (!n ? 'A bold strategy: not shooting at all.' : score === 0 ? 'The hoop would like to report that it was never in danger.' : score < 3 ? 'Respectable, for someone who sits for a living.' : score < 6 ? 'The sports secretary has noticed. He will forget.' : 'Please consider a career change. CGPA permitting.'), score > 2 ? 'good' : undefined); }
  ball = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 9), new THREE.MeshStandardMaterial({ color: '#c8631f', roughness: .7 })); ball.visible = false; ball.userData.from = new THREE.Vector3(); hall.g.add(ball);

  let show = 0;
  return {
    door, hall, trees, court, creeper, dam: damMid, zones, rails: railSpans,
    get shooting() { return shoot; },
    get offer() {
      const p = G.player.pos;
      if (G.player.inside === 'stadium') { if (Math.hypot(p.x - hall.ox - hall.line[0], p.z - hall.oz - hall.line[1]) > 2.4) { if (shoot) finish(); return null; } return shoot ? bar[shoot.v] : start; }
      if (!G.player.inside && !G.player.vehicle && !G.trials.active && !G.missions.current && Math.hypot(p.x - door.x, p.z - door.z) < 2.2) return enter;
      return null;
    },
    update(dt) {
      t += dt; uT.value = t; uN.value = G.state.night ? 1 : 0;
      if (shoot) { shoot.left -= dt; shoot.v = Math.round(5 - Math.cos(t * 4.6) * 5); if (shoot.left <= 0 && flying <= 0) finish(); }
      if (flying > 0) { flying -= dt; const k = 1 - Math.max(0, flying) / .9, f = ball.userData.from, to = hall.hoop; ball.position.set(f.x + (to[0] + ball.userData.miss - f.x) * k, f.y + (to[1] - f.y) * k + Math.sin(k * Math.PI) * 1.9, f.z + (to[2] - f.z) * k);
        if (flying <= 0) { ball.visible = false; if (made && shoot) { shoot.score++; G.ui.toast('Swish. ' + shoot.score, 'good'); G.audio?.chime?.(shoot.score); } } }
      if (show++ % 6) return;
      const c = G.camera.position, out = !G.player.inside;
      for (const Z of zones) if (Z.o) Z.o.visible = out && Math.hypot(c.x - Z.x, c.z - Z.z) < Z.r + Z.range * (G.lite && Z.range < 200 ? .7 : 1);
      fenceMesh.visible = out && Math.hypot(c.x - sport.x, c.z - sport.z) < 180;
      petals.visible = out && Math.hypot(c.x - hostel.x, c.z - hostel.z) < 170;
    }
  };
}

// a door in one of the stadium's long red panels, on the side that faces the road (same frame as the building in buildings.js)
function stadiumDoor(G) {
  const st = G.data.pitches.find(p => /Indoor Stadium/.test(p.n)), P = st.p; let best = 0, dir = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > best) { best = l; dir = Math.atan2(b[1] - a[1], b[0] - a[0]); } });
  const c = Math.cos(dir), s = Math.sin(dir), [cx, cz] = centre(P); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const p of P) { const x = p[0] - cx, z = p[1] - cz, u = x * c + z * s, v = -x * s + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  u0 += 3; u1 -= 3; v0 += 3; v1 -= 3; const W = (u, v) => [cx + u * c - v * s, cz + u * s + v * c], road = G.places.stadium;
  let pick = null; for (const [v, e] of [[v0, -1], [v1, 1]]) for (const q of [2, 4]) { const u = u0 + (u1 - u0) * (q + .5) / 7, [x, z] = W(u, v + e * 1.6), d = Math.hypot(x - road.x, z - road.z) + (G.physics.blocked(x, z, .5) || Math.hypot(x - G.ring.x, z - G.ring.z) < 9 ? 1e4 : 0); if (!pick || d < pick.d) pick = { d, u, v, e, x, z }; }
  const { u, v, e } = pick, y = st.base, m = new Mesh3(), at = (du, o) => W(u + du, v + e * o), box = (du, o, hu, ho, y0, y1, col, glow) => m.box(...at(du, o), c, s, hu, ho, y0, y1, col, glow);
  const foot = Math.min(y, G.terrain.heightAt(pick.x, pick.z)) - .3;
  box(0, .3, 1.05, .08, foot, y + 2.75, WHITE); for (const k of [-1, 1]) box(k * .46, .4, .42, .03, foot, y + 2.55, C('#2f6f78')); for (const k of [-1, 1]) box(k * .1, .45, .025, .03, y + 1, y + 1.3, STEEL); box(0, .9, 1.5, .75, y + 2.85, y + 3.05, RED); box(0, .36, .8, .03, y + 3.15, y + 3.5, C('#f2a93b'), 1); box(0, .9, 1.3, .7, foot, y + .08, KERB);
  const o = new THREE.Mesh(m.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 })); o.matrixAutoUpdate = false; G.scene.add(o);
  return { x: pick.x, z: pick.z, heading: Math.atan2(-s * e, c * e), mesh: o };
}

// the hall: corrugated roof on curved steel trusses, a gridded translucent end wall, stands, two hoops
function stadiumHall(G, mat, R) {
  G.physics.layer(1);
  const r = G.interiors.room('stadium', 1600, 0), M = new Mesh3(), lit = new Mesh3(), W = 30, D = 40, hw = W / 2, hd = D / 2, eave = 6.4, rise = 7.4, N = 20;
  const arc = i => { const a = Math.PI * i / N; return [-Math.cos(a) * hw, eave + Math.sin(a) * rise]; }, UPn = [0, 1, 0];
  const floor = tex(canvas(768, 1024, g => { const k = 25.6; for (let x = 0; x < 768; x += 16) { const v = 150 + R() * 34 | 0; g.fillStyle = `rgb(${v + 30},${v - 8},${v - 62})`; g.fillRect(x, 0, 16, 1024); } g.strokeStyle = '#f4efe2'; g.lineWidth = 4; const X = m => 384 + m * k, Y = m => 512 + m * k; g.strokeRect(X(-7.5), Y(-14), 15 * k, 28 * k); g.beginPath(); g.moveTo(X(-7.5), Y(0)); g.lineTo(X(7.5), Y(0)); g.stroke(); g.beginPath(); g.arc(X(0), Y(0), 1.8 * k, 0, TAU); g.stroke(); for (const e of [-1, 1]) { g.fillStyle = '#8c3b2c'; g.fillRect(X(-2.45), Math.min(Y(e * 14), Y(e * 8.2)), 4.9 * k, 5.8 * k); g.strokeRect(X(-2.45), Math.min(Y(e * 14), Y(e * 8.2)), 4.9 * k, 5.8 * k); g.beginPath(); g.arc(X(0), Y(e * 8.2), 1.8 * k, 0, TAU); g.stroke(); g.beginPath(); g.arc(X(0), Y(e * 12.6), 6.3 * k, e > 0 ? Math.PI : 0, e > 0 ? TAU : Math.PI); g.stroke(); } }), { repeat: false });
  r.floor(W, D, new THREE.MeshStandardMaterial({ map: floor, roughness: .45 }));
  // walls (and their physics), high windows along the sides
  const wall = C('#8f8a7c'), dado = C('#6d5236');
  for (const [x0, z0, x1, z1] of [[-hw, -hd, hw, -hd], [hw, -hd, hw, hd], [hw, hd, -hw, hd], [-hw, hd, -hw, -hd]]) { G.physics.wall(r.ox + x0, r.oz + z0, r.ox + x1, r.oz + z1); M.quad([x0, 0, z0], [x1, 0, z1], [x1, 3, z1], [x0, 3, z0], dado); M.quad([x0, 3, z0], [x1, 3, z1], [x1, eave, z1], [x0, eave, z0], wall); }
  for (const s of [-1, 1]) for (let z = -15; z <= 15; z += 6) for (const k of [-.75, .75]) lit.box(s * (hw - .06), z + k, 0, 1, .55, .02, 4.2, 5.4, C('#f3d58a'));
  // roof sheet with corrugations: alternate strips of two greys
  for (let i = 0; i < N; i++) { const [xa, ya] = arc(i), [xb, yb] = arc(i + 1); for (let z = -hd, k = 0; z < hd - .1; z += .8, k++) M.quad([xa, ya, z], [xb, yb, z], [xb, yb, z + .8], [xa, ya, z + .8], k % 2 ? C('#5d6468') : C('#7b8287')); }
  // trusses: two curved chords and a zigzag between them
  for (let z = -hd + 4; z < hd; z += 6.4) for (let i = 0; i < N; i++) { const [xa, ya] = arc(i), [xb, yb] = arc(i + 1), a = [xa * .985, ya - .15, z], b = [xb * .985, yb - .15, z], c = [xa * .93, ya - 1, z], d = [xb * .93, yb - 1, z]; M.tube(a, b, .07, C('#c9cfc8')); M.tube(c, d, .07, C('#c9cfc8')); M.tube(a, d, .04, C('#aab0aa')); M.tube(b, d, .04, C('#aab0aa')); }
  for (let i = 2; i < N; i += 3) { const [x, y] = arc(i); M.tube([x * .99, y - .1, -hd], [x * .99, y - .1, hd], .05, C('#b8beb6')); }
  // end walls: translucent gridded gable with cross bracing
  for (const e of [-1, 1]) { const z = e * (hd - .02); for (let i = 0; i < N; i++) { const [xa, ya] = arc(i), [xb, yb] = arc(i + 1); lit.quad([xa, eave, z], [xb, eave, z], [xb, yb, z], [xa, ya, z], C(e < 0 ? '#cfdcd6' : '#9aa8a4')); }
    const zf = e * (hd - .1), topAt = x => eave + Math.sqrt(Math.max(0, 1 - (x / hw) ** 2)) * rise; for (let x = -hw + 1.5; x < hw; x += 1.5) M.tube([x, eave, zf], [x, topAt(x), zf], .035, C('#3d4442')); for (let y = eave; y < eave + rise; y += 1.3) { const h = hw * Math.sqrt(Math.max(0, 1 - ((y - eave) / rise) ** 2)); M.tube([-h, y, zf], [h, y, zf], .035, C('#3d4442')); }
    for (const x of [-7.5, 4.5]) { M.tube([x, eave, zf], [x + 3, eave + 3.9, zf], .06, C('#262b2a')); M.tube([x + 3, eave, zf], [x, eave + 3.9, zf], .06, C('#262b2a')); } }
  // stepped stands along both sides
  for (const s of [-1, 1]) { for (let k = 0; k < 5; k++) { const x = s * (9 + k * 1.15); M.box(x, 0, 0, 1, hd - 3, .575, 0, .45 * (k + 1), C(k % 2 ? '#8b8780' : '#7a766f')); for (let z = -15; z <= 15; z += 1.3) M.box(x + s * .2, z, 0, 1, .42, .17, .45 * (k + 1), .45 * (k + 1) + .12, C(k % 2 ? '#2c5c8f' : '#8f3a34')); } G.physics.wall(r.ox + s * 8.4, r.oz - hd + 3, r.ox + s * 8.4, r.oz + hd - 3); G.physics.wall(r.ox + s * 8.4, r.oz - hd + 3, r.ox + s * hw, r.oz - hd + 3); G.physics.wall(r.ox + s * 8.4, r.oz + hd - 3, r.ox + s * hw, r.oz + hd - 3); }
  // hoops: post, boards with a white frame, orange rim and net
  for (const e of [-1, 1]) { const z = e * 14; M.tube([0, 0, z + e * 1.4], [0, 2.9, z + e * 1.4], .12, C('#596066'), 8); M.tube([0, 2.9, z + e * 1.4], [0, 3.35, z + e * .1], .09, C('#596066'), 6); G.physics.circle(r.ox, r.oz + z + e * 1.4, .25);
    M.box(0, z, 1, 0, .9, .03, 2.9, 3.95, C('#aebfc4')); for (const [x, y, w, h] of [[0, 2.92, .9, .03], [0, 3.93, .9, .03], [-.88, 3.42, .03, .5], [.88, 3.42, .03, .5], [0, 3.06, .3, .025], [0, 3.5, .3, .025], [-.29, 3.28, .025, .22], [.29, 3.28, .025, .22]]) M.box(x, z - e * .05, 1, 0, w, .012, y - h, y + h, WHITE);
    for (let i = 0; i < 12; i++) { const p = k => [Math.cos(k / 12 * TAU) * .23, 3.05, z - e * .3 + Math.sin(k / 12 * TAU) * .23]; M.tube(p(i), p(i + 1), .02, C('#e8641e')); M.tube(p(i), [p(i + 1)[0] * .65, 2.62, z - e * .3 + (p(i + 1)[2] - z + e * .3) * .65], .006, WHITE, 3); } }
  // the way out
  lit.box(4, hd - .1, 1, 0, .8, .02, 2.5, 2.9, C('#1d7a48')); M.box(4, hd - .08, 1, 0, 1, .03, 0, 2.35, C('#2f6f78'));
  for (const x of [-6, 6]) for (const z of [-12, 0, 12]) lit.box(x, z, 1, 0, .7, .25, 9.6, 9.75, C('#fff6df'));
  r.add(M.geo(), mat); r.add(lit.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  for (const x of [-5, 5]) for (const z of [-11, 1, 13]) r.light(x, 6, z, 42, 18);
  r.people = [['student_m', -4.5, -10, 2.4], ['senior', 9.2, 3, -1.57]]; r.spawn = [4, 17.6, Math.PI]; r.wake = r.spawn; r.exit = [4, 19, 1.6];
  G.physics.layer(G.player.inside ? 1 : 0);
  r.line = [0, -9.5]; r.hoop = [0, 3.05, -13.7]; r.visited = false;
  return r;
}
