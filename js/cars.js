// Two invented cars, lofted from cross-sections: a small hatchback and a rounded old-style saloon (the campus taxi). No real makes.
// Close up six draws (paint, trim, glass, lamps, plates, four wheels in one); far away one.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvas, tex } from './tex.js';
import { fuse } from './lean.js';

const std = (color, roughness = .6, metalness = .1) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const M = { trim: std('#141416', .75), chrome: std('#d4d8dc', .18, .92), seat: std('#6e5139', .8), liner: std('#2a2724', .9), tyre: std('#19191a', .95), rim: std('#b9bdc2', .28, .85) };
const GLASS = new THREE.MeshStandardMaterial({ color: '#86a9b8', roughness: .04, metalness: .5, transparent: true, opacity: .3, depthWrite: false });
const LOFT = {
  // keys: z (forward), half width, top height, roundness
  hatch: { plate: 'KL 99 AB 1234', paint: '#c9382e', low: [[-1.72, .56, .72, 2.6], [-1.64, .72, .94, 3.6], [-1.25, .78, .98, 4], [-.2, .78, .93, 4.5], [.75, .77, .92, 4.5], [1.25, .75, .84, 3.6], [1.6, .69, .74, 3], [1.74, .5, .6, 2.4]],
    top: [[-1.66, .66, .98, 3.5], [-1.5, .69, 1.36, 3.6], [-1.1, .71, 1.53, 3.8], [-.3, .72, 1.57, 3.8], [.25, .71, 1.5, 3.8], [.9, .68, .93, 3.5]], roof: [-1.45, .25], post: [-.28], quarter: [-1.66, -1.18], base: .24, axle: [1.15, -1.14], r: .31, arch: .39, hw: .7, taxi: false },
  saloon: { plate: 'KL 99 TX 0420', paint: '#e8c53a', low: [[-2.08, .34, .66, 2.2], [-1.95, .66, .88, 2.6], [-1.5, .8, 1.0, 3], [-.95, .82, .94, 3.4], [.55, .82, .94, 3.4], [1.1, .72, 1.02, 2.5], [1.7, .66, .94, 2.3], [2.02, .52, .78, 2.2], [2.1, .3, .6, 2]],
    top: [[-1.38, .66, .98, 2.6], [-1.15, .71, 1.34, 2.6], [-.75, .74, 1.6, 2.8], [-.2, .75, 1.68, 2.9], [.3, .73, 1.62, 2.8], [.8, .68, .95, 2.6]], roof: [-1.12, .32], post: [-.34], quarter: [-1.38, -.98], base: .28, axle: [1.36, -1.32], r: .33, arch: .42, hw: .74, taxi: true }
};
const spline = (K, z) => {
  let i = 0; while (i < K.length - 2 && z > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], p = K[i - 1] || a, q = K[i + 2] || b, t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0])));
  return a.map((_, k) => { const m0 = (b[k] - p[k]) / ((b[0] - p[0]) || 1) * (b[0] - a[0]), m1 = (q[k] - a[k]) / ((q[0] - a[0]) || 1) * (b[0] - a[0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * m1; });
};
const pw = (v, e) => Math.sign(v) * Math.abs(v) ** (2 / e);
// a point on the lower body or the glass house at length z and angle a round the cross-section
const lowAt = D => (z, a) => { const [, w, yt, e] = spline(D.low, z); let yb = D.base; for (const za of D.axle) { const d = Math.abs(z - za); if (d < D.arch) yb = Math.max(yb, D.r + Math.sqrt(D.arch * D.arch - d * d)); } yb = Math.min(yb, yt - .08); return [w * pw(Math.cos(a), e), (yt + yb) / 2 + (yt - yb) / 2 * pw(Math.sin(a), e), z]; };
const topAt = (D, k = 1) => (z, a) => { const [, w, yt, e] = spline(D.top, z), yb = .86, h = Math.max(.02, yt - yb), s = Math.max(0, pw(Math.sin(a), e)); return [w * pw(Math.cos(a), e) * (1 - .17 * s) * k, yb + h * s * k, z]; };
// a smooth sheet over z0..z1 and angle a0..a1; `flip` faces it inwards, `ends` closes the two ends
function sheet(f, z0, z1, a0, a1, n, m, { ends = false, flip = false } = {}) {
  const P = [], I = [];
  for (let i = 0; i <= n; i++) { const u = i / n, z = z0 + (z1 - z0) * (ends ? u - Math.sin(u * 6.2832) / 9 : u); for (let j = 0; j <= m; j++) P.push(...f(z, a0 + (a1 - a0) * j / m)); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + 1, c = a + m + 1, d = c + 1; flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
  if (ends) for (const [row, front] of [[0, 0], [n, 1]]) { const s = row * (m + 1), c = P.length / 3; let x = 0, y = 0; for (let j = 0; j < m; j++) { x += P[(s + j) * 3]; y += P[(s + j) * 3 + 1]; } P.push(x / m, y / m, P[s * 3 + 2]); for (let j = 0; j < m; j++) front ? I.push(c, s + j, s + j + 1) : I.push(c, s + j + 1, s + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const add = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const tube = (pts, r, seg = 16) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 6);
const run = (f, z0, z1, a, n = 10) => Array.from({ length: n + 1 }, (_, i) => f(z0 + (z1 - z0) * i / n, a));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const ball = (r, n = 14) => new THREE.SphereGeometry(r, n, 10);

function wheelGeo(r) {
  const g = new THREE.Group(), rot = Math.PI / 2;
  add(g, new THREE.TorusGeometry(r - .085, .085, 10, 24), M.tyre, 0, 0, 0, 0, rot);
  add(g, new THREE.CylinderGeometry(r - .13, r - .13, .13, 20), M.rim, 0, 0, 0, 0, 0, rot);
  for (const s of [-1, 1]) { add(g, ball(r * .3), M.chrome, s * .065, 0, 0).scale.x = .45; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; add(g, new THREE.CylinderGeometry(.028, .028, .02, 8), M.trim, s * .068, Math.cos(a) * r * .42, Math.sin(a) * r * .42, 0, 0, rot); } }
  fuse([g]); return g.children[0];
}
// white lamps at the front, red at the back: one mesh, colours change in place
function lampMesh(parts) {
  const geos = [], mark = [];
  for (const [g, x, y, z, kind, sz] of parts) { const q = g.toNonIndexed(); q.deleteAttribute('uv'); q.scale(1, 1, sz); q.translate(x, y, z); geos.push(q); mark.push([kind, q.attributes.position.count]); }
  const geo = mergeGeometries(geos), col = new Float32Array(geo.attributes.position.count * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })), C = new THREE.Color(); let was = '';
  mesh.userData.set = (brake, head) => {
    const k = '' + +brake + +head; if (k === was) return; was = k; let i = 0;
    for (const [kind, n] of mark) { if (kind === 'H') C.set(head ? '#fffbe8' : '#aeb4b6'); else if (kind === 'R') C.set(brake ? '#ff2a14' : head ? '#c01c12' : '#a8180f'); else C.set('#d97a12'); if ((kind === 'H' && head) || (kind === 'R' && brake)) C.multiplyScalar(1.8); for (let j = 0; j < n; j++, i++) C.toArray(col, i * 3); }
    geo.attributes.color.needsUpdate = true;
  };
  mesh.userData.set(false, false); return mesh;
}

export function carModel(kind, color) {
  const D = LOFT[kind], q = globalThis.G?.quality || 'med';
  const paint = q === 'low' ? std(color || D.paint, .3, .25) : new THREE.MeshPhysicalMaterial({ color: color || D.paint, roughness: .32, metalness: .28, clearcoat: 1, clearcoatRoughness: .07, envMapIntensity: 1.35 });
  const g = new THREE.Group(), near = new THREE.Group(), body = new THREE.Group(); near.add(body);
  const low = lowAt(D), top = topAt(D), skin = topAt(D, 1.015), z0 = D.low[0][0], z1 = D.low[D.low.length - 1][0], t0 = D.top[0][0], t1 = D.top[D.top.length - 1][0], PI = Math.PI;
  // lower body: the part of the top inside the cabin is the dark parcel shelf, not paint
  const shell = sheet(low, z0, z1, -PI / 2, PI * 1.5, 72, 40, { ends: true }), pos = shell.attributes.position, ix = shell.index.array, out = [], inn = [];
  for (let i = 0; i < ix.length; i += 3) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { x += pos.getX(ix[i + k]) / 3; y += pos.getY(ix[i + k]) / 3; z += pos.getZ(ix[i + k]) / 3; } const [, w, yt] = spline(D.low, z); (z > t0 + .08 && z < t1 - .04 && y > yt - .04 && Math.abs(x) < w * .8 ? inn : out).push(ix[i], ix[i + 1], ix[i + 2]); }
  const inside = shell.clone(); inside.setIndex(inn); shell.setIndex(out); add(body, shell, paint); add(body, inside, M.liner);
  const glass = add(body, sheet(top, t0, t1, 0, PI, 34, 30), GLASS); glass.castShadow = false; glass.renderOrder = 2;
  add(body, sheet(skin, D.roof[0], D.roof[1], PI * .2, PI * .8, 16, 14), paint); add(body, sheet(top, D.roof[0], D.roof[1], PI * .2, PI * .8, 8, 8, { flip: true }), M.liner);
  const frame = D.taxi ? M.chrome : M.trim;
  for (const [a, s] of [[PI * .2, 1], [PI * .8, -1]]) {
    add(body, tube(run(skin, D.roof[1] - .02, t1, a), .034), paint); add(body, tube(run(skin, t0, D.roof[0] + .02, a), .04), paint);
    add(body, sheet(skin, D.quarter[0], D.quarter[1], s > 0 ? 0 : PI * .8, s > 0 ? PI * .2 : PI, 6, 6), paint);
    for (const z of D.post) add(body, tube(Array.from({ length: 7 }, (_, i) => skin(z, s > 0 ? a * i / 6 : PI - (PI - a) * i / 6)), .033), M.trim);
  }
  for (const a of [.015, PI - .015]) add(body, tube(run(skin, t0, t1, a, 20), .017, 40), frame);
  add(body, tube(Array.from({ length: 13 }, (_, i) => skin(t1 - .015, PI * i / 12)), .014, 24), frame); add(body, tube(Array.from({ length: 13 }, (_, i) => skin(t0 + .015, PI * i / 12)), .014, 24), frame);
  // bumpers, grille, mirrors, handles, waist line, wipers
  const bw = D.hw + .03, bumper = D.taxi ? M.chrome : M.trim;
  for (const [z, s] of [[z1 - .07, 1], [z0 + .07, -1]]) add(body, tube([[-bw, .4, z - s * .16], [-bw * .8, .4, z + s * .03], [0, .4, z + s * .09], [bw * .8, .4, z + s * .03], [bw, .4, z - s * .16]], D.taxi ? .06 : .085, 24), bumper);
  if (D.taxi) { add(body, sheet((z, a) => [.3 * pw(Math.cos(a), 3), .68 + .14 * pw(Math.sin(a), 3), z], z1 - .1, z1 + .01, 0, PI * 2, 2, 28, { ends: true }), M.chrome); for (let i = -3; i <= 3; i++) add(body, box(.02, .22, .02), M.trim, i * .072, .68, z1 + .012); }
  else { add(body, box(.62, .13, .05), M.trim, 0, .6, z1 - .02); add(body, box(.5, .018, .05), M.chrome, 0, .61, z1); }
  for (const s of [-1, 1]) {
    const mz = t1 - .12; add(body, tube([[s * .72, .96, mz], [s * .86, 1.02, mz - .02]], .018, 4), M.trim); add(body, ball(.085), paint, s * .89, 1.04, mz - .02).scale.set(.8, .75, .55);
    add(body, box(.014, .09, .11), M.chrome, s * .895, 1.04, mz - .07).visible = true;
    for (const z of D.taxi ? [-.12, -.95] : [-.18]) add(body, box(.035, .03, .15), M.chrome, s * (spline(D.low, z)[1] - .004), .78, z);
    add(body, tube(run(low, D.axle[1] + D.arch, D.axle[0] - D.arch, s > 0 ? -.05 : PI + .05, 12).map(p => [p[0] * 1.004, p[1], p[2]]), D.taxi ? .014 : .028, 20), D.taxi ? M.chrome : M.trim);
    for (const z of [.32, -.5]) add(body, box(.006, .5, .008), M.trim, s * (spline(D.low, z)[1] - .001), .64, z);
    add(body, tube([[s * .1, .93, t1 - .02], [s * .42, 1.02, t1 - .13]], .008, 2), M.trim);
    for (const za of D.axle) if (D.taxi) add(body, new THREE.TorusGeometry(D.arch + .01, .05, 8, 24, PI), paint, s * (D.hw + .02), D.r + .02, za, 0, PI / 2);
  }
  // interior: seats and a rear bench
  for (const x of [-.34, .34]) { add(body, box(.44, .12, .46), M.seat, x, .72, -.32); add(body, box(.4, .5, .1), M.seat, x, .98, -.58, -.16); add(body, box(.2, .14, .08), M.seat, x, 1.3, -.64, -.1); }
  add(body, box(1.2, .46, .12), M.seat, 0, .92, D.taxi ? -1.12 : -1.22, -.2);
  if (D.taxi) { add(body, box(.46, .14, .2), std('#f4f0df', .5), 0, 1.75, -.2); add(body, box(.36, .08, .21), M.trim, 0, 1.75, -.2); }
  const lz = D.taxi ? z1 - .14 : z1 - .09, lx = D.taxi ? .5 : .48, ly = D.taxi ? .76 : .67, bz = D.taxi ? z0 + .08 : z0 + .03, parts = [];
  for (const s of [-1, 1]) {
    add(body, new THREE.TorusGeometry(D.taxi ? .115 : .1, .018, 8, 22), M.chrome, s * lx, ly, lz + .035).scale.y = D.taxi ? 1 : .7;
    parts.push([ball(D.taxi ? .105 : .095), s * lx, ly * 1, lz + .02, 'H', .55], [box(.09, D.taxi ? .2 : .26, .07), s * (D.taxi ? .5 : .57), D.taxi ? .72 : .86, bz, 'R', 1], [box(.09, .05, .05), s * (lx + .1), ly - .13, lz, 'A', 1]);
  }
  const lamps = lampMesh(parts);
  const c = canvas(256, 64, x => { x.fillStyle = D.taxi ? '#f2c12e' : '#f3f1e6'; x.fillRect(0, 0, 256, 64); x.strokeStyle = '#111'; x.lineWidth = 4; x.strokeRect(3, 3, 250, 58); x.fillStyle = '#111'; x.font = '700 32px Arial'; x.textAlign = 'center'; x.fillText(D.plate, 128, 44); });
  const plates = mergeGeometries([new THREE.PlaneGeometry(.46, .115).translate(0, .42, z1 + (D.taxi ? .085 : .1)), new THREE.PlaneGeometry(.46, .115).rotateY(PI).translate(0, .42, z0 - (D.taxi ? .05 : .08))]);
  body.add(new THREE.Mesh(plates, new THREE.MeshStandardMaterial({ map: tex(c, { repeat: false }), roughness: .5 })));
  fuse([body]); body.add(lamps); // the lamp colours must survive fusing

  // four wheels drawn together; the plain objects are turned by animateVehicle and copied across in sync()
  const hubs = [], spins = [], w = wheelGeo(D.r), im = new THREE.InstancedMesh(w.geometry, w.material, 4); im.castShadow = im.receiveShadow = true; near.add(im);
  for (const [x, z] of [[D.hw, D.axle[0]], [-D.hw, D.axle[0]], [D.hw, D.axle[1]], [-D.hw, D.axle[1]]]) { const h = new THREE.Object3D(); h.position.set(x, D.r, z); hubs.push(h); spins.push([new THREE.Object3D(), D.r]); }
  const dm = new THREE.Object3D(); dm.rotation.order = 'YXZ';
  const sync = () => { for (let i = 0; i < 4; i++) { dm.position.copy(hubs[i].position); dm.rotation.set(spins[i][0].rotation.x, hubs[i].rotation.y, 0); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); } im.instanceMatrix.needsUpdate = true; };
  sync(); im.computeBoundingSphere();

  const far = new THREE.Group(), fp = std(color || D.paint, .35, .3);
  add(far, sheet(low, z0, z1, -PI / 2, PI * 1.5, 16, 12, { ends: true }), fp); add(far, sheet(top, t0, t1, 0, PI, 8, 8), std('#2c3d47', .15, .5)); add(far, sheet(skin, D.roof[0], D.roof[1], PI * .2, PI * .8, 3, 4), fp);
  for (const h of hubs) add(far, new THREE.CylinderGeometry(D.r, D.r, .17, 10), M.tyre, h.position.x, D.r, h.position.z, 0, 0, PI / 2);
  fuse([far]);
  const lod = new THREE.LOD(); lod.addLevel(near, 0); lod.addLevel(far, q === 'low' ? 28 : 42); g.add(lod);
  g.userData = { kind, wheels: spins, steer: hubs.slice(0, 2), hubs, body, sync, lamps: lamps.userData.set, car: true };
  return g;
}
