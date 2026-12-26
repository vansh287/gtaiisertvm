// Falling bodies: 13 linked points with gravity, ground, walls and friction drive the skeleton, then the person gets up again.
import * as THREE from 'three';
const W = { floor: () => 0, resolve: null };
export const setWorld = o => Object.assign(W, o);
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t));
// points: hips, shoulders, head, elbows, hands, knees, feet (left first)
const HL = 0, HR = 1, SL = 2, SR = 3, HD = 4, EL = 5, AL = 6, ER = 7, AR = 8, KL = 9, FL = 10, KR = 11, FR = 12, N = 13;
const RAD = [.115, .115, .105, .105, .12, .05, .05, .05, .05, .065, .075, .065, .075], INV = [.45, .45, .5, .5, .8, 1.3, 1.7, 1.3, 1.7, 1, 1.3, 1, 1.3];
// how much of a blow each point takes: most at the head and chest, little at the feet, so bodies tip over
const TAKE = [.62, .62, 1, 1, 1.25, .95, .9, .95, .9, .34, .1, .34, .1];
const STICK = [[HL, HR], [SL, SR], [HL, SL], [HR, SR], [HL, SR], [HR, SL], [SL, HD], [SR, HD], [SL, EL], [EL, AL], [SR, ER], [ER, AR], [HL, KL], [KL, FL], [HR, KR], [KR, FR]];
const H = 1 / 90, G = 9.81 * H * H;
export function createRagdoll({ group, rig, root, neck, head, bones, aim, setWorldQ, crouch, limb, L }) {
  const p = [], o = [], len = [], a = V(), b = V(), c = V(), left = V(), up = V(), fwd = V(), m4 = new THREE.Matrix4(), fq = Q(), q = Q(), rel = Q(), off = V(), mid = V(), rp = V(), rq = Q(), g0 = Q();
  for (let i = 0; i < N; i++) { p.push(V()); o.push(V()); }
  const snap = bones.map(Q), all = bones.map((x, i) => [x, snap[i]]).filter(x => x[0]);
  let state = 0, t = 0, acc = 0, hold = 2, hard = 0, legs = 1, armL = 1, still = 0, speed = 0, D = {}; const dist = (i, j) => p[i].distanceTo(p[j]);
  function frame() { mid.copy(p[HL]).add(p[HR]).multiplyScalar(.5); up.copy(p[SL]).add(p[SR]).multiplyScalar(.5).sub(mid).normalize(); left.copy(p[HL]).sub(p[HR]).add(p[SL]).sub(p[SR]); left.addScaledVector(up, -left.dot(up)).normalize(); fwd.crossVectors(left, up); fq.setFromRotationMatrix(m4.makeBasis(left, up, fwd)); }
  function read() { group.updateMatrixWorld(true); [L.hipL, L.hipR, L.shL, L.shR, head, L.elL, L.haL, L.elR, L.haR, L.knL, L.anL, L.knR, L.anR].forEach((x, i) => x.getWorldPosition(p[i])); neck.getWorldPosition(a); p[HD].add(b.copy(p[HD]).sub(a).multiplyScalar(1.1)); }
  // vx, vy, vz: speed the blow gives; carry: speed the person already had
  function start(vx, vy, vz, carry = [0, 0, 0], secs = 2, { spin = null, stiff = 0 } = {}) {
    if (state === 1) return kick(vx, vy, vz); read(); for (const [x, s] of all) s.copy(x.quaternion); frame(); rel.copy(fq).invert().multiply(root.getWorldQuaternion(q)); root.getWorldPosition(off).sub(mid).applyQuaternion(g0.copy(fq).invert());
    hard = stiff; STICK.forEach(([i, j], k) => len[k] = dist(i, j)); c.copy(p[HL]).add(p[HR]).add(p[SL]).add(p[SR]).multiplyScalar(.25); legs = len[12] + len[13]; armL = len[8] + len[9]; D = { head: dist(HD, HL), sh: len[2] };
    for (let i = 0; i < N; i++) { const k = TAKE[i]; o[i].copy(p[i]); o[i].x -= (vx * k + carry[0]) * H; o[i].y -= (vy * (.55 + k * .45) + carry[1]) * H; o[i].z -= (vz * k + carry[2]) * H; if (spin) { a.set(...spin).cross(b.copy(p[i]).sub(c)); o[i].addScaledVector(a, -H); } }
    state = 1; t = acc = still = 0; hold = secs;
  }
  function kick(vx, vy, vz) { for (let i = 0; i < N; i++) { const k = TAKE[i]; o[i].x -= vx * k * H; o[i].y -= vy * k * H; o[i].z -= vz * k * H; } t = Math.min(t, .3); still = 0; }
  const pull = (i, j, d, k = 1) => { a.copy(p[j]).sub(p[i]); const l = a.length() || 1e-5, w = INV[i] + INV[j], e = (l - d) / l / w * k; p[i].addScaledVector(a, e * INV[i]); p[j].addScaledVector(a, -e * INV[j]); };
  const atLeast = (i, j, d, k = .6) => { if (dist(i, j) < d) pull(i, j, d, k); };
  function sub() {
    for (let i = 0; i < N; i++) { a.copy(p[i]).sub(o[i]).multiplyScalar(.997); const l = a.length(); if (l > .16) a.multiplyScalar(.16 / l); o[i].copy(p[i]); p[i].add(a); p[i].y -= G; }
    const loose = smooth((t - hard) / .45), lm = legs * (.95 - .5 * loose);
    for (let n = 0; n < 7; n++) {
      for (let k = 0; k < STICK.length; k++) pull(STICK[k][0], STICK[k][1], len[k]);
      atLeast(HD, HL, D.head * .93); atLeast(HD, HR, D.head * .93); atLeast(HL, FL, lm); atLeast(HR, FR, lm); atLeast(SL, AL, armL * .5); atLeast(SR, AR, armL * .5);
      atLeast(KL, KR, .15); atLeast(FL, FR, .16); atLeast(KL, SL, D.sh * (1.45 - .6 * loose)); atLeast(KR, SR, D.sh * (1.45 - .6 * loose)); atLeast(EL, HL, .16); atLeast(ER, HR, .16); atLeast(AL, HR, .2); atLeast(AR, HL, .2);
    }
    // knees only bend one way
    frame(); for (const [h, k, f] of [[HL, KL, FL], [HR, KR, FR]]) { a.copy(p[h]).add(p[f]).multiplyScalar(.5); const d = b.copy(p[k]).sub(a).dot(fwd); if (d < .02) { p[k].addScaledVector(fwd, (.02 - d) * .5); p[h].addScaledVector(fwd, (d - .02) * .15); p[f].addScaledVector(fwd, (d - .02) * .25); } }
    let v = 0;
    for (let i = 0; i < N; i++) { const P = p[i], O = o[i]; if (W.resolve) { const r = W.resolve(P.x, P.z, RAD[i]); if (r.hit) { const x = P.x, z = P.z; P.x = r.x; P.z = r.z; O.x = P.x - (x - O.x) * .1; O.z = P.z - (z - O.z) * .1; } }
      const y = W.floor(P.x, P.z) + RAD[i]; if (P.y < y) { const vy = P.y - O.y; P.y = y; O.y = vy < -.022 ? y + vy * .22 : y; O.x += (P.x - O.x) * .16; O.z += (P.z - O.z) * .16; } v += P.distanceToSquared(O); }
    speed = Math.sqrt(v / N) / H;
  }
  function pose() {
    frame(); for (const [x, s] of all) x.quaternion.copy(s); group.updateMatrixWorld(true); setWorldQ(root, q.copy(fq).multiply(rel)); root.position.copy(root.parent.worldToLocal(a.copy(off).applyQuaternion(fq).add(mid))); root.updateMatrixWorld(true);
    neck.getWorldPosition(c); aim(neck, head, b.copy(p[HD]).sub(c).normalize().clone(), .8);
    for (const [u, l, e, i, j] of [[L.shL, L.elL, L.haL, EL, AL], [L.shR, L.elR, L.haR, ER, AR], [L.hipL, L.knL, L.anL, KL, FL], [L.hipR, L.knR, L.anR, KR, FR]]) { u.getWorldPosition(c); aim(u, l, b.copy(p[i]).sub(c).normalize().clone()); l.getWorldPosition(c); aim(l, e, b.copy(p[j]).sub(c).normalize().clone()); }
  }
  // stand where the body came to rest, facing the way it can sit up
  function getUp() {
    frame(); root.getWorldPosition(rp); root.getWorldQuaternion(rq); for (const [x, s] of all) s.copy(x.quaternion);
    let dx = up.x, dz = up.z; if (fwd.y > 0) { dx = -dx; dz = -dz; } const r = W.resolve ? W.resolve(mid.x, mid.z, .34) : mid; group.position.set(r.x, 0, r.z); group.position.y = W.floor(group.position.x, group.position.z); group.rotation.set(0, Math.atan2(dx, dz), 0); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); group.updateMatrixWorld(true);
    root.parent.worldToLocal(rp); rq.premultiply(root.parent.getWorldQuaternion(q).invert()); all.find(x => x[0] === root)?.[1].copy(rq); state = 2; t = 0;
  }
  const api = {
    start, get state() { return state; }, get speed() { return state === 1 ? speed : 0; }, mid,
    fall(dt) { t += dt; acc += Math.min(dt, .06); while (acc >= H) { acc -= H; sub(); } pose(); still = speed < .35 ? still + dt : 0; if ((t > hold && still > .25) || t > hold + 2.5) getUp(); },
    // runs after the idle pose is in place: lying -> crouch with a hand down -> standing
    rise(dt) { t += dt; const k = t / 1.35, low = 1 - smooth((k - .42) / .58), w = smooth(k / .55); if (k >= 1) { state = 0; return; } crouch(.52 * low, .85 * low); if (low > .05) limb(L.shR, L.elR, L.haR, new THREE.Vector3(-.3, .1, .42), new THREE.Vector3(-1, .1, -.6), smooth(low * 1.6 - .5)); if (w >= 1) return; for (const [x, s] of all) { q.copy(x.quaternion); x.quaternion.copy(s).slerp(q, w); } root.position.lerpVectors(rp, b.copy(root.position), w); group.updateMatrixWorld(true); },
    // someone walks into a lying body
    shove(x, y, z, r) { if (state !== 1) return; for (let i = 0; i < N; i++) { const dx = p[i].x - x, dz = p[i].z - z, d = Math.hypot(dx, dz), R = r + RAD[i]; if (d < R && d > 1e-4 && p[i].y < y + 1.6) { const e = (R - d) * .35; p[i].x += dx / d * e; p[i].z += dz / d * e; still = 0; } } },
    reset() { state = 0; t = 0; }
  };
  return api;
}
