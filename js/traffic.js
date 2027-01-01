import * as THREE from 'three';
import { vehicleModel, animateVehicle } from './vehicles.js';
import { fuse } from './lean.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, rng } from './tex.js';

// campus traffic: keeps left on the road centre lines, brakes, honks, goes round, never overlaps
const ROADS = ['service', 'unclassified', 'residential', 'tertiary'];
const DIM = { hatch: { L: 3.5, W: 1.7, v: 9, seat: [-.34, .6, -.28], lamp: [[.48, .67, 1.78], [.57, .86, -1.82]] }, auto: { L: 2.4, W: 1.3, v: 7, seat: [0, .62, .3], lamp: [[.3, .66, 1.17], [.52, .75, -1.33]] }, jeep: { L: 3.9, W: 1.8, v: 8.5, seat: [-.36, .84, -.14], lamp: [[.48, .83, 1.8], [.6, .86, -1.83]] }, bus: { L: 9.4, W: 2.4, v: 6, seat: [-.66, 1.3, 3.5], lamp: [[.85, .95, 4.76], [.9, 1, -4.75]] } };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), STEP = 1.5, N = 24;

// the far-away driver: a few plain shapes, origin at the seat
export function dummyDriver(shirtColor = '#b9a57a') {
  const g = new THREE.Group(), mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: .85 }), shirt = mat(shirtColor), skin = mat('#8a5a3c'), dark = mat('#23252c');
  const add = (geo, m, a, b, c, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(a, b, c); o.rotation.x = rx; g.add(o); };
  add(new THREE.CapsuleGeometry(.15, .26, 3, 8), shirt, 0, .3, -.02, .08); add(new THREE.SphereGeometry(.115, 10, 8), skin, 0, .7, .02); add(new THREE.SphereGeometry(.12, 10, 5, 0, 6.3, 0, 1.3), dark, 0, .72, .01, -.25);
  for (const s of [-1, 1]) { add(new THREE.CapsuleGeometry(.045, .36, 2, 6), shirt, s * .17, .33, .17, -1.1); add(new THREE.CapsuleGeometry(.065, .28, 2, 6), dark, s * .09, .05, .18, Math.PI / 2); }
  return g;
}
// all traffic drivers in one draw
function driverGeometry() {
  const d = dummyDriver(), parts = d.children.map(o => { o.updateMatrix(); const g = o.geometry.clone().applyMatrix4(o.matrix).toNonIndexed(), n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) o.material.color.toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g; });
  return mergeGeometries(parts);
}
const SHOUT = ['Andha hai kya? (Are you blind?)', 'Mera paint! (My paint!)', 'Licence kisne diya? (Who gave you a licence?)', 'Brake naam ki cheez hoti hai! (There is a thing called a brake!)', 'Yeh gaadi EMI pe hai! (This vehicle is on EMI!)'];
const MOODS = ['coward', 'hero', 'strict', 'chill', 'filmer', 'snitch', 'joker'];

export function createTraffic(G) {
  const T = G.terrain, R = rng(7707), group = new THREE.Group(); G.scene.add(group);
  const lines = T.lines.filter(l => ROADS.includes(l.r.k) && l.P.length > 1).map(l => { const c = [0]; for (let i = 1; i < l.P.length; i++) c.push(c[i - 1] + Math.hypot(l.P[i][0] - l.P[i - 1][0], l.P[i][1] - l.P[i - 1][1])); return { P: l.P, c, len: c[c.length - 1], hw: l.hw, next: [[], []] }; });
  const A = { x: 0, z: 0 }, B = { x: 0, z: 0 }, C = { x: 0, z: 0 };
  function sample(l, s, out) { // beyond the ends the last segment is carried straight on
    const c = l.c; let lo = 0, hi = c.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (c[m] <= s) lo = m; else hi = m - 1; }
    const a = l.P[lo], b = l.P[lo + 1], k = (s - c[lo]) / (c[lo + 1] - c[lo] || 1); out.x = a[0] + (b[0] - a[0]) * k; out.z = a[1] + (b[1] - a[1]) * k; return out;
  }
  const headAt = (l, s, dir, d) => { sample(l, s - d * dir, A); sample(l, s + d * dir, B); return Math.atan2(B.x - A.x, B.z - A.z); };
  for (const l of lines) for (const end of [0, 1]) { // what each road end joins on to
    const e = l.P[end ? l.P.length - 1 : 0], h = headAt(l, end ? l.len - 2 : 2, end ? 1 : -1, 2);
    for (const m of lines) { if (m === l) continue; let k = -1, d = 2.5; m.P.forEach((q, i) => { const x = Math.hypot(q[0] - e[0], q[1] - e[1]); if (x < d) { d = x; k = i; } }); if (k < 0) continue; for (const dir of [1, -1]) if ((dir > 0 ? m.len - m.c[k] : m.c[k]) > 12 && Math.abs(wrap(headAt(m, m.c[k] + 3 * dir, dir, 2) - h)) < 2) l.next[end].push({ l: m, s: m.c[k], dir }); }
  }

  // the bus stays off roads where something crowds its lane
  for (const l of lines) { l.tight = false; const off = clamp(Math.min(l.hw * .5, l.hw - 1.35), 0, 1.6); for (let s = 0; s < l.len && !l.tight; s += 2) { const h = headAt(l, s, 1, 4); sample(l, s, C); for (const o of [off, -off]) if (G.physics.blocked(C.x + Math.cos(h) * o, C.z - Math.sin(h) * o, 1.3)) l.tight = true; } }

  const kinds = G.lite ? ['auto', 'jeep', 'bus', 'hatch'] : ['auto', 'bus', 'jeep', 'auto', 'jeep', 'hatch', 'hatch'];
  const list = kinds.map((kind, i) => {
    const D = DIM[kind], m = vehicleModel(kind, kind === 'jeep' ? (i > 2 ? '#3a5578' : '#8a6a2a') : undefined), body = m.userData.body;
    if (kind === 'hatch' || m.userData.sync) { /* light already, and its wheels must stay */ } else if (G.lite || kind === 'bus') { fuse([m]); m.userData.wheels.length = m.userData.steer.length = 0; } else fuse([body]);
    group.add(m);
    const r = D.W / 2, n = Math.max(2, Math.ceil((D.L - D.W) / (r * 1.4)) + 1), at = Array.from({ length: n }, (_, j) => -(D.L / 2 - r) + (D.L - D.W) * j / (n - 1));
    return { kind, m, D, r, at, color: kind === 'jeep' ? (i > 2 ? '#3a5578' : '#8a6a2a') : undefined, trait: MOODS[(i * 3 + 1) % MOODS.length], noDriver: false, real: false, held: false, stun: 0, honkT: 0, x: 0, z: 0, y: 0, h: 0, ex: 0, ez: 0, eh: 0, pitch: 0, roll: 0, l: lines[0], s: 0, dir: 1, o: 0, to: 0, hold: 0, speed: 0, wait: 0, honked: false, turn: null, bumpT: 0, seen: 0, off: true, path: new Float32Array(N * 2) };
  });

  const drivers = new THREE.InstancedMesh(driverGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), list.length), M4 = new THREE.Matrix4(), S4 = new THREE.Matrix4(); drivers.frustumCulled = false; group.add(drivers);
  const race = () => G.trials?.active || G.fun?.active; // races and the bus game: traffic makes way instead of stopping for an argument
  function seatDriver(a, i) {
    if (a.off || a.noDriver || a.real || !a.m.visible) M4.makeScale(0, 0, 0); else { a.m.updateMatrix(); M4.multiplyMatrices(a.m.matrix, S4.makeTranslation(a.D.seat[0], a.D.seat[1], a.D.seat[2])); }
    drivers.setMatrixAt(i, M4);
  }

  // lamps: one additive draw for all of them, only after dark
  const lamps = (() => {
    const n = list.length * 4, pos = new Float32Array(n * 3), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set(i % 4 < 2 ? [1, .86, .55] : [1, .12, .08], i * 3);
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, '#ffffffaa'); gr.addColorStop(1, '#ffffff00'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size: .9, map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); p.frustumCulled = false; group.add(p); return p;
  })();

  const frustum = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere(new THREE.Vector3(), 6), v3 = new THREE.Vector3(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
  const visible = (x, z) => { sph.center.set(x, G.heightAt(x, z) + 1.5, z); return frustum.intersectsSphere(sph) && Math.hypot(x - G.camera.position.x, z - G.camera.position.z) < 260; };
  const half = a => a.D.W / 2, limit = a => Math.max(0, a.l.hw + .9 - half(a)), lane = a => clamp(Math.min(a.l.hw * .5, a.l.hw - half(a) - .15), 0, 1.6);

  // everything in the way, rebuilt each frame into a reused pool
  const pool = []; let nb = 0;
  const blob = (x, z, r, type, v) => { const b = pool[nb] || (pool[nb] = {}); nb++; b.x = x; b.z = z; b.r = r; b.type = type; b.v = v; };
  function gather() {
    nb = 0; const p = G.player, ride = G.debug?.ride;
    for (const a of list) if (!a.off) for (const k of a.at) blob(a.x + Math.sin(a.h) * k, a.z + Math.cos(a.h) * k, a.r, 'car', a);
    for (const v of G.debug?.vehicles || []) { const d = DIM[v.kind], L = d ? d.L : 1.4, r = d ? d.W / 2 : .35, type = v === ride ? 'player' : 'still'; for (let k = -1; k < 2; k += v.kind === 'bus' ? .5 : 2) blob(v.x + Math.sin(v.h) * k * (L / 2 - r), v.z + Math.cos(v.h) * k * (L / 2 - r), r, type); }
    if (!ride && !p.inside) blob(p.pos.x, p.pos.z, p.human?.down ? .9 : .4, 'player');
    for (const n of G.people?.list || []) if (n.human.group.visible || n.human.down) blob(n.pos.x, n.pos.z, .4, 'person');
    for (const q of G.missions?.scene || []) blob(q.x, q.z, 12, 'mission');
    for (const u of G.heist?.heat.pursuit || []) blob(u.x, u.z, u.r, 'still');
  }

  // lay the path ahead at side offset `to` and report the first thing on it
  const hit = { d: 0, b: null, wall: false };
  function scan(a, to, look) {
    const n = Math.min(N, Math.ceil(look / STEP) + 1), P = a.path, fx = Math.sin(a.h), fz = Math.cos(a.h); hit.d = 1e9; hit.b = null; hit.wall = false;
    for (let k = 0; k < n; k++) {
      const s = a.s + k * STEP * a.dir, o = a.o + (to - a.o) * Math.min(1, k / 5); sample(a.l, s - 2 * a.dir, A); sample(a.l, s + 2 * a.dir, B); sample(a.l, s, C); const h = Math.atan2(B.x - A.x, B.z - A.z); P[k * 2] = C.x + Math.cos(h) * o; P[k * 2 + 1] = C.z - Math.sin(h) * o;
      if (k && !hit.wall && k * STEP < hit.d && G.physics.blocked(P[k * 2], P[k * 2 + 1], a.r * .8)) { hit.d = k * STEP; hit.wall = true; }
    }
    for (let i = 0; i < nb; i++) {
      const b = pool[i]; if (b.v === a) continue; const dx = b.x - a.x, dz = b.z - a.z, reach = n * STEP + b.r + 4; if (dx > reach || dx < -reach || dz > reach || dz < -reach || dx * fx + dz * fz <= .3) continue;
      if (b.type === 'mission' && dx * dx + dz * dz < (b.r + a.r) ** 2) continue;
      const rr = (b.r + a.r + (b.type === 'car' || b.type === 'still' ? .05 : .35)) ** 2;
      for (let k = 0; k < n && k * STEP < hit.d; k++) { const x = P[k * 2] - b.x, z = P[k * 2 + 1] - b.z; if (x * x + z * z < rr) { hit.d = k * STEP; hit.b = b; hit.wall = false; break; } }
    }
    return hit;
  }

  function around(a, look) { // the offset nearest our lane with a clear run
    const max = limit(a), home = lane(a);
    for (let k = 0; k < 24; k++) { const to = home + (k & 1 ? -1 : 1) * ((k + 1) >> 1) * .4; if (Math.abs(to) > max) continue; const h = scan(a, to, look); if (!h.b && !h.wall) return to; }
    return null;
  }

  // how deep a pose sinks into other vehicles: a move is only allowed if this does not grow
  function overlap(a, x, z, h) {
    let worst = 0; const sx = Math.sin(h), cz = Math.cos(h);
    for (let i = 0; i < nb; i++) { const b = pool[i]; if (b.v === a || (b.type !== 'car' && b.type !== 'still') || Math.abs(b.x - x) > 9 || Math.abs(b.z - z) > 9) continue; for (const k of a.at) worst = Math.max(worst, a.r + b.r - Math.hypot(x + sx * k - b.x, z + cz * k - b.z)); }
    return worst;
  }

  function place(a, l, s, dir, o) { const h = headAt(l, s, dir, Math.max(2, a.D.L * .4)); sample(l, s, C); a.h = h; a.x = C.x + Math.cos(h) * o; a.z = C.z - Math.sin(h) * o; }

  function relocate(a, first) {
    const p = G.player.pos;
    for (let tries = 0; tries < 80; tries++) {
      const l = lines[R() * lines.length | 0]; if (l.len < a.D.L + 25 || (a.kind === 'bus' && l.tight)) continue;
      const s = a.D.L / 2 + 2 + R() * (l.len - a.D.L - 4), dir = R() < .5 ? 1 : -1; sample(l, s, C); const d = Math.hypot(C.x - p.x, C.z - p.z);
      if (first ? d < 25 || d > (tries < 60 ? 160 : 400) : d < 90 || d > (tries < 60 ? 220 : 500) || visible(C.x, C.z)) continue;
      a.l = l; a.s = s; a.dir = dir; a.o = a.to = lane(a); a.off = false; place(a, l, s, dir, a.o);
      if (overlap(a, a.x, a.z, a.h) > 0 || G.physics.blocked(a.x, a.z, a.r) || list.some(b => b !== a && !b.off && Math.hypot(a.x - b.x, a.z - b.z) < 14) || (G.missions?.scene || []).some(q => Math.hypot(a.x - q.x, a.z - q.z) < 25)) { a.off = true; continue; }
      a.speed = a.D.v * .6; a.wait = a.hold = a.ex = a.ez = a.eh = a.stun = 0; a.turn = null; a.honked = a.noDriver = a.held = false; a.pitch = a.roll = 0; a.trait = MOODS[R() * MOODS.length | 0]; settle(a, 1); return true;
    }
    a.off = true; return false;
  }

  function uturn(a) { sample(a.l, a.s, C); a.turn = { t: 0, x: C.x, z: C.z, h: headAt(a.l, a.s, a.dir, Math.max(2, a.D.L * .4)), o: a.o }; a.wait = 0; }

  function honk(a) {
    const p = G.player.pos, d = Math.hypot(a.x - p.x, a.z - p.z); a.honked = true;
    if (d < 60) G.audio.horn(a.kind === 'bus' ? 'jeep' : a.kind, clamp(1 - d / 60), a);
  }

  function drive(a, dt) {
    const L = a.D.L, px = a.x, pz = a.z;
    // stopped by the player, by a crash, or with nobody at the wheel
    if (a.held || a.noDriver || a.stun > 0) { a.stun -= dt; a.speed = 0; if (a.stun > 0 && (a.honkT -= dt) < 0 && !a.held && !a.noDriver) { a.honkT = 2.4; honk(a); } return 0; }
    if (a.turn) {
      const u = a.turn, r = Math.max(1.2, Math.abs(u.o)), t = Math.min(Math.PI, u.t + dt * 2 / r), fx = Math.sin(u.h), fz = Math.cos(u.h), side = u.o * Math.cos(t), fwd = r * Math.sin(t) * .8;
      const x = u.x + fz * side + fx * fwd, z = u.z - fx * side + fz * fwd, h = u.h - t, was = overlap(a, a.x, a.z, a.h);
      if (overlap(a, x, z, h) <= Math.max(0, was)) { u.t = t; a.x = x; a.z = z; a.h = h; a.speed = 2; a.wait = 0; } else { a.speed = 0; if ((a.wait += dt) > 6) relocate(a); }
      if (a.turn === u && u.t >= Math.PI) { a.turn = null; a.dir = -a.dir; a.o = u.o; a.to = lane(a); place(a, a.l, a.s, a.dir, a.o); a.ex += x - a.x; a.ez += z - a.z; a.eh = wrap(a.eh + h - a.h); }
      return Math.hypot(a.x - px, a.z - pz);
    }
    const look = Math.min(N * STEP - STEP, L / 2 + 5 + a.speed * a.speed / 5);
    const h = scan(a, a.to, look), b = h.b, wall = h.wall, d = h.d;
    // bends and downhill
    const bend = Math.abs(wrap(headAt(a.l, a.s + (6 + a.speed) * a.dir, a.dir, 2) - headAt(a.l, a.s, a.dir, 2)));
    sample(a.l, a.s, A); sample(a.l, a.s + 6 * a.dir, B); const slope = (G.heightAt(B.x, B.z) - G.heightAt(A.x, A.z)) / 6;
    let want = a.D.v / (1 + bend * 1.6) * clamp(1 + slope * 2.5, .55, 1);
    if (b || wall) want = Math.min(want, Math.sqrt(2 * 3 * Math.max(0, d - L / 2 - (b?.type === 'mission' ? 0 : 1.1))));
    a.speed = want > a.speed ? Math.min(want, a.speed + 2.2 * dt) : Math.max(want, a.speed - 8 * dt);
    if (a.speed < .4) {
      if (want < .4) a.speed = 0; a.wait += dt;
      const living = b && (b.type === 'player' || b.type === 'person'), still = wall || b?.type === 'still';
      if (living && a.wait > 1.5 && (!a.honked || (a.honkT -= dt) < 0)) { honk(a); a.honkT = 2.6; }
      if ((still && a.wait > .3) || (living && a.wait > (race() ? 3 : 8))) { const to = around(a, look + 6); if (to !== null) { a.to = to; a.hold = 2; } else if (a.wait > 4) uturn(a); }
      if (a.wait > (living && !race() ? 11 : 7) && !a.turn) { if (!visible(a.x, a.z) && relocate(a)) return 0; if (a.wait > 9.5) relocate(a); else if (b?.type === 'car' && a.wait > 8) uturn(a); }
    } else { a.wait = Math.max(0, a.wait - dt * 2); if (a.speed > 2) a.honked = false; }
    if ((a.hold -= dt) < 0 && a.to !== lane(a)) { const c = scan(a, lane(a), look); if (!c.b && !c.wall) a.to = lane(a); else a.hold = .6; }
    if (a.turn || a.off) return 0;
    const ds = a.speed * dt; if (ds <= 0) return 0;
    const os = a.s, oo = a.o, oh = a.h, was = overlap(a, a.x, a.z, a.h);
    a.s += ds * a.dir; a.o += clamp(a.to - a.o, -ds * .45, ds * .45); a.o = clamp(a.o, -limit(a), limit(a)); place(a, a.l, a.s, a.dir, a.o);
    if (overlap(a, a.x, a.z, a.h) > Math.max(0, was)) { a.s = os; a.o = oo; a.h = oh; a.x = px; a.z = pz; a.speed = 0; return 0; }
    const end = a.dir > 0 ? 1 : 0, left = a.dir > 0 ? a.l.len - a.s : a.s, all = a.l.next[end], next = a.kind === 'bus' ? all.filter(q => !q.l.tight) : all;
    if (next.length ? left < 1 : left < L / 2 + 1) {
      if (next.length) { const q = next[R() * next.length | 0], x = a.x, z = a.z, was2 = a.h; a.l = q.l; a.s = q.s; a.dir = q.dir; a.o = a.to = clamp(a.o, -limit(a), limit(a)); place(a, a.l, a.s, a.dir, a.o); a.ex += x - a.x; a.ez += z - a.z; a.eh = wrap(a.eh + was2 - a.h); }
      else { const p = G.player.pos; if (!(Math.hypot(a.x - p.x, a.z - p.z) > 140 && !visible(a.x, a.z) && relocate(a))) uturn(a); }
    }
    return ds;
  }

  // ground following, the same way as the player's vehicles; e* smooths the joins between roads
  function settle(a, k) {
    const x = a.x + a.ex, z = a.z + a.ez, h = a.h + a.eh, sx = Math.sin(h), cz = Math.cos(h), l = a.D.L * .4, w = a.r * .8, H = G.heightAt;
    const f = H(x + sx * l, z + cz * l), b = H(x - sx * l, z - cz * l), L = H(x + cz * w, z - sx * w), Rr = H(x - cz * w, z + sx * w);
    a.pitch += (Math.atan2(b - f, l * 2) - a.pitch) * k; a.roll += (Math.atan2(L - Rr, w * 2) - a.roll) * k; a.y = Math.max((f + b) / 2, H(x, z)); eu.set(a.pitch, h, a.roll); a.m.position.set(x, a.y, z); a.m.quaternion.setFromEuler(eu);
  }

  // the player: shoved aside, thrown if it was fast; their own vehicle loses speed
  function touch(a, dt) {
    const p = G.player, ride = G.debug?.ride, fx = Math.sin(a.h), fz = Math.cos(a.h); a.bumpT -= dt;
    if (ride) {
      for (const j of ride.kind === 'bus' ? [-3.5, -1.75, 0, 1.75, 3.5] : [0]) for (const k of a.at) { const dx = ride.x + Math.sin(ride.h) * j - a.x - fx * k, dz = ride.z + Math.cos(ride.h) * j - a.z - fz * k, d = Math.hypot(dx, dz), min = a.r + (DIM[ride.kind] ? DIM[ride.kind].W / 2 : .45); if (d >= min || d < .01) continue; // a car that runs into the standing or slower bus backs off by itself: only the bus driving into it counts as a crash
        if (ride.kind === 'bus' && !(((a.x + fx * k - ride.x) * Math.sin(ride.h) + (a.z + fz * k - ride.z) * Math.cos(ride.h)) * ride.speed > 0 && Math.abs(ride.speed) > 1)) { a.speed = 0; a.s -= a.dir * Math.min(.5, min - d + .05); place(a, a.l, a.s, a.dir, a.o); return; }
        const wx = ride.x, wz = ride.z; ride.x += dx / d * (min - d); ride.z += dz / d * (min - d); if (ride.kind === 'bus' && G.physics.blocked(ride.x, ride.z, 1.2)) { ride.x = wx; ride.z = wz; }
        if (a.bumpT < 0) { a.bumpT = .8; const s = Math.abs(ride.speed) + a.speed; if (!race()) { const k = Math.min(1.1, s * .07) * (ride.kind === 'cycle' ? .3 : ride.kind === 'bus' ? 2 : 1); a.ex -= dx / d * k; a.ez -= dz / d * k; a.eh += (dx * fz - dz * fx > 0 ? -1 : 1) * Math.min(.5, s * .03) * (k > .5 ? 1 : .4); } ride.speed *= .4; a.speed *= .3; if (s > 3) { G.audio.crash(); if (G.fight) G.fight.shake = Math.max(G.fight.shake, .6); G.emit('crash', { speed: s }); if (!a.noDriver && !race()) { a.stun = 3.5; a.honkT = .5; G.audio.meme?.('bruh'); G.ui.subtitle('Driver', SHOUT[R() * SHOUT.length | 0], 3.2); G.heist?.bumped(a, s); } } } else if (Math.abs(ride.speed) > 3) ride.speed *= .9; return; }
      return;
    }
    if (p.human.down) return; const dx = p.pos.x - a.x, dz = p.pos.z - a.z, al = dx * fx + dz * fz, side = dx * fz - dz * fx, hl = a.D.L / 2 + .3, hw = a.r + .3;
    if (Math.abs(al) > hl || Math.abs(side) > hw || Math.abs(p.pos.y - a.y) > 2) return;
    const sg = side < 0 ? -1 : 1; if (hl - Math.abs(al) < hw - Math.abs(side) && al > 0) { p.pos.x += fx * (hl - al); p.pos.z += fz * (hl - al); } else { p.pos.x += fz * sg * (hw - Math.abs(side)); p.pos.z -= fx * sg * (hw - Math.abs(side)); }
    if (a.speed > 4 && al > 0) {
      const s = a.speed; p.human.knock(fx * s * .8 + fz * sg * 2, 1.2 + s * .2, fz * s * .8 - fx * sg * 2, undefined, 1.5, { spin: [fz * 3, 0, -fx * 3] }); if (G.fight) G.fight.shake = 1.2; G.audio.smack?.(1); G.audio.thump?.(); G.audio.meme?.('arre', { every: 20 }); G.ui.toast('"Dekh ke chalo!" (Watch where you walk.)', 'bad'); a.speed *= .25; a.honked = false;
    }
  }

  let first = true;
  function update(dt) {
    const inside = !!G.player.inside; group.visible = !inside; if (inside || dt <= 0) return;
    const cam = G.camera; cam.updateMatrixWorld(); frustum.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const p = G.player.pos, far = G.lite ? 150 : 230, night = G.state.night, lp = lamps.geometry.attributes.position;
    gather();
    if (first) { first = false; for (const a of list) { relocate(a, true); gather(); } }
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.off) { if ((a.seen -= dt) < 0) { a.seen = 1; relocate(a); gather(); } if (a.off) seatDriver(a, i); }
      else {
        const d = drive(a, dt); touch(a, dt);
        const k = Math.exp(-3 * dt); a.ex *= k; a.ez *= k; a.eh *= k;
        const cd = Math.hypot(a.x - cam.position.x, a.z - cam.position.z); a.m.visible = cd < far;
        if (a.m.visible) { settle(a, 1 - Math.exp(-10 * dt)); animateVehicle(a.m, d, clamp((a.to - a.o) * .5, -1, 1)); }
        seatDriver(a, i);
        if ((a.seen -= dt) < 0) { a.seen = 2; if (!a.held && Math.hypot(a.x - p.x, a.z - p.z) > 280 && !visible(a.x, a.z)) relocate(a); }
      }
      if (night) for (let j = 0; j < 4; j++) { const q = a.D.lamp[j >> 1]; if (a.off || !a.m.visible) v3.set(0, -999, 0); else v3.set(j & 1 ? -q[0] : q[0], q[1], q[2]).applyQuaternion(a.m.quaternion).add(a.m.position); lp.setXYZ(i * 4 + j, v3.x, v3.y, v3.z); }
    }
    drivers.instanceMatrix.needsUpdate = true;
    lamps.visible = night; if (night) lp.needsUpdate = true;
  }
  // the player has taken this one: it comes back somewhere else later
  const take = a => { a.off = true; a.m.visible = false; a.held = false; a.seen = 12; };
  return { update, list, lines, group, take, place(a) { place(a, a.l, a.s, a.dir, a.o); a.ex = a.ez = a.eh = 0; settle(a, 1); } };
}
