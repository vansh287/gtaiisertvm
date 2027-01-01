// Realistic people: Microsoft Rocketbox models (MIT) with motion-captured walk, run, idle and talk, plus limb solving for cycling, sitting and punching.
import * as THREE from 'three';
import { META, makeLook, signature, shapeBones, shapeMesh, headMat, clothMat, hairMat, dress, prop, ACC_MAT } from './looks.js';
import { createRagdoll } from './ragdoll.js';
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), V = () => new THREE.Vector3(), Qn = () => new THREE.Quaternion();
const MODEL = {}, CLIP = {}, IMG = {}; let posing = false, BN = [], phased = false, ground = null;
export const setGround = f => { ground = f; };
export const pic = n => IMG[n];
export const ACTORS = new Set(); // everyone alive, for faces and voices (face.js)
export async function loadPack(onStep) {
  const P = window.MM_PACK; if (!P) throw new Error('assets/pack.js is missing. Keep the assets folder next to index.html');
  const names = Object.keys(P.img); let k = 0;
  await Promise.all(names.map(async n => { const i = new Image(); i.src = P.img[n]; await i.decode(); IMG[n] = i; onStep?.(++k / names.length); }));
  for (const c of P.clips) CLIP[c.name] = { ...c, q: new Int16Array(bytes(c.q).buffer) };
  BN = CLIP.walk.bones; for (const c of Object.values(CLIP)) { c.map = BN.map(b => c.bones.indexOf(b)); const base = CLIP[/f$/.test(c.name) ? 'idlef' : 'idle'].root[0][1], mx = c.root.reduce((a, q) => a + q[0], 0) / c.len; c.ry = c.root.map(q => q[1] - base); c.rx = c.root.map(q => (q[0] - mx) * .9); c.dur = c.len / c.fps; c.off = 0; }
  for (const m of P.models) MODEL[m.name] = m; P.models = P.clips = null;
}
const texOf = (n, srgb = true) => { const t = new THREE.Texture(IMG[n]); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; };
const built = {};
function prepare(name) {
  if (built[name]) return built[name]; const m = MODEL[name], g = new THREE.BufferGeometry(), f = (s, T) => new T(bytes(s).buffer);
  const wide = (s, k) => { const q = f(s, Int16Array), o = new Float32Array(q.length); for (let i = 0; i < q.length; i++) o[i] = q[i] * k; return o; }; g.setAttribute('position', new THREE.BufferAttribute(wide(m.p, m.ps), 3)); g.setAttribute('normal', new THREE.BufferAttribute(f(m.nn, Int8Array), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(wide(m.u, 1 / 30000), 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(f(m.si, Uint8Array), 4)); const sw = f(m.sw, Uint8Array); for (let i = 0; i < sw.length; i += 4) { let top = i; for (let j = i + 1; j < i + 4; j++) if (sw[j] > sw[top]) top = j; sw[top] += 255 - sw[i] - sw[i + 1] - sw[i + 2] - sw[i + 3]; } // weights that do not add to one pull a point towards the floor: zigzag lips
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(new THREE.BufferAttribute(f(m.i, m.wide ? Uint32Array : Uint16Array), 1)); m.groups.forEach(q => g.addGroup(...q));
  const T = { body: texOf(name + '_body'), mask: IMG[name + '_mask'] && texOf(name + '_mask', false), opacity: IMG[name + '_opacity'] && texOf(name + '_opacity') };
  return built[name] = { m, g, T };
}
const heads = {}; const headOf = n => heads[n] ||= texOf(n + '_head');
const shapes = {}; // one mesh per model and build, shared by everyone of that shape
function mats(name, look, face) { const { m, T } = prepare(name), bip = m.bones[1].t[1];
  return m.mats.map(n => /opacity/.test(n) ? hairMat(T.opacity, look) : /body/.test(n) ? clothMat(T, name, bip, look) : headMat(headOf(face || name), name, look)); }
let blobM; const blobG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); const blob = () => { if (!blobM) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(.45, 'rgba(0,0,0,.34)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); blobM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }); } const b = new THREE.Mesh(blobG, blobM); b.position.y = .03; b.scale.set(.85, 1, .7); return b; };
const smooth = t => t * t * (3 - 2 * t), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), a6 = V(), q1 = Qn(), q2 = Qn(), q3 = Qn();
// c: seconds to contact, d: whole move, s: hand (1 left, -1 right), w: wind-up spot, to: where it lands with nobody there
const CURL = 1, MOVES = {
  jab: { kind: 'jab', d: .34, c: .13, s: 1, tw: .35, lean: .08, dip: 0, gap: .1, w: [.17, 1.40, .24], to: [.02, 1.48, .74], pole: [.8, -.7, 0] },
  cross: { kind: 'cross', d: .44, c: .18, s: -1, tw: .8, lean: .16, dip: .03, gap: .1, w: [.22, 1.36, .08], to: [.02, 1.46, .78], pole: [.9, -.5, -.1] },
  hook: { kind: 'hook', d: .48, c: .21, s: 1, tw: .85, lean: .06, dip: .05, gap: .06, arc: 1, w: [.46, 1.34, .16], to: [-.08, 1.47, .5], pole: [1, .35, -.3] },
  uppercut: { kind: 'uppercut', d: .62, c: .27, s: -1, tw: .7, lean: -.04, dip: .17, gap: .05, w: [.2, .92, .16], to: [.0, 1.62, .46], pole: [.5, -1, -.3] } };
export function createActor(o = {}) {
  const name = o.model || 'Male_Adult_09', { m, g: g0 } = prepare(name), fem = /Female/.test(name), look = o.look || { tint: o.tint || '#ffffff', tone: o.tone || '#ffffff', pc: '#ffffff', fh: [0, 0, 0, 0], acc: o.glasses ? { glasses: o.glasses, gc: '#15120f' } : {} }, g = shapes[name + (look.build || 0)] ||= shapeMesh(g0, m, look.build || 0), group = new THREE.Group(), rig = new THREE.Group(); group.add(rig);
  const nodes = m.bones.map(b => { const n = new THREE.Bone(); n.name = b.n; n.position.fromArray(b.t); n.quaternion.fromArray(b.q); n.scale.fromArray(b.s); return n; }); m.bones.forEach((b, i) => (b.p < 0 ? rig : nodes[b.p]).add(nodes[i]));
  const by = n => nodes.find(b => b.name === n || b.name === n.replace(/ /g, '_')), shaped = shapeBones(by, look), mesh = new THREE.SkinnedMesh(g, mats(name, look, o.face)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 420); rig.add(mesh); const shade = blob(); group.add(shade);
  const inv = m.inv.map(e => new THREE.Matrix4().fromArray(e)); mesh.bind(new THREE.Skeleton(m.use.map(i => nodes[i]), inv), new THREE.Matrix4().fromArray(m.bind));
  const extra = dress(name, g, m, look); let kit = null; if (extra) { kit = new THREE.SkinnedMesh(extra, ACC_MAT()); kit.boundingSphere = mesh.boundingSphere; kit.bind(mesh.skeleton, mesh.bindMatrix); rig.add(kit); }
  const S = .01 * (o.scale || 1); rig.scale.setScalar(S); shade.scale.x *= 1 + .14 * (look.build || 0);
  const root = by('Bip01'), rootRest = root.position.clone(), rootQ = root.quaternion.clone(), head = by('Bip01_Head'), neck = by('Bip01_Neck');
  const B = BN.map(by), rest = B.map(b => b ? b.quaternion.clone() : new THREE.Quaternion());
  const L = { hipL: by('Bip01_L_Thigh'), knL: by('Bip01_L_Calf'), anL: by('Bip01_L_Foot'), hipR: by('Bip01_R_Thigh'), knR: by('Bip01_R_Calf'), anR: by('Bip01_R_Foot'), shL: by('Bip01_L_UpperArm'), elL: by('Bip01_L_Forearm'), haL: by('Bip01_L_Hand'), shR: by('Bip01_R_UpperArm'), elR: by('Bip01_R_Forearm'), haR: by('Bip01_R_Hand'), sp: by('Bip01_Spine1') || by('Bip01_Spine') };
  let t = Math.random() * 5, lookY = 0, lookC = 0, pedal = 0;
  // ---- movement: gait clips share one stride phase, so walk, jog and sprint blend in step
  const G0 = CLIP[o.gait] || CLIP[fem ? 'walkf' : 'walk'], GR = CLIP[fem ? 'runf' : 'run'], GS = CLIP.sprint, IDLE = CLIP[fem ? 'idlef' : 'idle'];
  const pool = () => BN.map(() => new THREE.Quaternion()), PA = pool(), PB = pool(), PC = pool(), out = { x: 0, y: 0 };
  function sample(c, u, P) { const n = c.len, f = ((u % n) + n) % n, i = Math.floor(f), j = (i + 1) % n, k = f - i, w = c.bones.length, D = c.q; for (let b = 0; b < BN.length; b++) { const m = c.map[b]; if (m < 0) { P[b].copy(rest[b]); continue; } const p = (i * w + m) * 4, r = (j * w + m) * 4; P[b].set(D[p], D[p + 1], D[p + 2], D[p + 3]).normalize(); q2.set(D[r], D[r + 1], D[r + 2], D[r + 3]).normalize(); P[b].slerp(q2, k); } out.x = c.rx[i] + (c.rx[j] - c.rx[i]) * k; out.y = c.ry[i] + (c.ry[j] - c.ry[i]) * k; return out; }
  const mixP = (A, X, k) => { for (let b = 0; b < A.length; b++) A[b].slerp(X[b], k); };
  if (!phased) { phased = true; for (const c of Object.values(CLIP)) { if (!/walk|stroll|cool|slow|brisk|run|sprint/.test(c.name)) continue; let best = -1e9; for (let i = 0; i < c.len; i++) { sample(c, i, PA); PA.forEach((q, b) => B[b]?.quaternion.copy(q)); group.updateMatrixWorld(true); const d = L.anL.getWorldPosition(a1).z - L.anR.getWorldPosition(a2).z; if (d > best) { best = d; c.off = i / c.len; } } } }
  let phase = Math.random(), vs = 0, mv = 0, act = 0, actC = CLIP.talk, lastR = null, om = 0, acc = 0, sinkC = 0, dL = 0, dR = 0; const stepScale = .96 + Math.random() * .08;
  function locomote(v, dt, still, back = 1) {
    const r = group.rotation.y; let w = lastR === null ? 0 : Math.atan2(Math.sin(r - lastR), Math.cos(r - lastR)) / Math.max(dt, .004); lastR = r; if (Math.abs(w) > 12) w = 0; om += (w - om) * Math.min(1, dt * 7);
    if (still) { vs = mv = 0; } else { if (v < .1 && Math.abs(om) > .9) v = Math.min(.55, Math.abs(om) * .2); const pv = vs; vs += (v - vs) * Math.min(1, dt * 9); acc += ((vs - pv) / Math.max(dt, .004) - acc) * Math.min(1, dt * 6); }
    const v0 = G0.speed * S, v1 = GR.speed * S, v2 = GS.speed * S; let A = G0, X = GR, k = 0; if (vs > v1) { A = GR; X = GS; k = clamp((vs - v1) / (v2 - v1), 0, 1); } else k = smooth(clamp((vs - v0 * 1.12) / (v1 - v0 * 1.12), 0, 1));
    const La = A.speed * A.dur * S, Lb = X.speed * X.dur * S, stride = (La + (Lb - La) * k) * stepScale, low = vs < v0 ? Math.sqrt(Math.max(vs, .02) / v0) : 1; phase = (phase + back * vs / (stride * low) * dt + 1) % 1; const want = vs < .06 ? 0 : clamp(low * 1.02, .3, 1); mv += (want - mv) * Math.min(1, dt * 8);
    t += dt; let q = sample(IDLE, t * IDLE.fps, PA), x = q.x, y = q.y; if (mv > .01) { q = sample(A, (phase + A.off) * A.len, PB); let gx = q.x, gy = q.y; if (k > .01) { q = sample(X, (phase + X.off) * X.len, PC); mixP(PB, PC, k); gx += (q.x - gx) * k; gy += (q.y - gy) * k; } mixP(PA, PB, mv); x += (gx - x) * mv; y += (gy - y) * mv; }
    out.x = x; out.y = y;
  }
  function apply() { for (let b = 0; b < B.length; b++) if (B[b]) B[b].quaternion.copy(PA[b]); root.position.set(rootRest.x + out.x, rootRest.y + out.y, rootRest.z); }
  // feet follow slopes, kerbs and steps
  function plant(dt) { group.updateMatrixWorld(true); const gy = group.position.y, k = Math.min(1, dt * 14), one = an => { an.getWorldPosition(a1); const h = ground(a1.x, a1.z); return h == null || Math.abs(h - gy) > .45 ? 0 : h - gy; }; dL += (one(L.anL) - dL) * k; dR += (one(L.anR) - dR) * k; const s = Math.min(dL, dR, 0); sinkC += (s - sinkC) * k; if (Math.abs(dL) < .012 && Math.abs(dR) < .012) return; for (const [h, kn, an, d, sd] of [[L.hipL, L.knL, L.anL, dL, 1], [L.hipR, L.knR, L.anR, dR, -1]]) { const to = group.worldToLocal(an.getWorldPosition(new THREE.Vector3())), fq = an.getWorldQuaternion(new THREE.Quaternion()), kp = group.worldToLocal(kn.getWorldPosition(new THREE.Vector3())), hp = group.worldToLocal(h.getWorldPosition(new THREE.Vector3())); const pole = kp.sub(hp.add(to).multiplyScalar(.5)); pole.z += .12; to.y += d; an.userData.go = [h, kn, an, to, pole, fq]; } rig.position.y += sinkC; group.updateMatrixWorld(true); for (const an of [L.anL, L.anR]) { const [h, kn, e, to, pole, fq] = an.userData.go; limb(h, kn, e, to, pole); setWorldQ(e, fq); } }
  const setWorldQ = (b, w) => { b.parent.getWorldQuaternion(q3).invert(); b.quaternion.copy(q3.multiply(w)); b.updateMatrixWorld(true); };
  const aim = (b, c, dir, w = 1) => { b.getWorldPosition(a1); c.getWorldPosition(a2); a2.sub(a1).normalize(); q1.setFromUnitVectors(a2, dir); b.getWorldQuaternion(q2); q1.multiply(q2); if (w < 1) q1.copy(q2.slerp(q1, w)); setWorldQ(b, q1.clone()); };
  // two-bone limb: put the end at `to` (group space), bend towards `pole`
  function limb(u, l, e, to, pole, w = 1) { u.getWorldPosition(a3); l.getWorldPosition(a4); e.getWorldPosition(a5); const A = a3.distanceTo(a4), B = a4.distanceTo(a5), T = group.localToWorld(a6.copy(to)).clone(), P = pole.clone().transformDirection(group.matrixWorld); const d = T.clone().sub(a3), D = clamp(d.length(), .02, (A + B) * .999); d.normalize(); const c = clamp((A * A + D * D - B * B) / (2 * A * D), -1, 1), s = Math.sqrt(1 - c * c); P.addScaledVector(d, -P.dot(d)).normalize(); const kd = d.clone().multiplyScalar(c).addScaledVector(P, s), knee = a3.clone().addScaledVector(kd, A); aim(u, l, kd, w); aim(l, e, T.sub(knee).normalize(), w); }
  const p = (x, y, z) => new THREE.Vector3(x, y, z), FWD = p(0, 0, 1), up = new THREE.Vector3(0, 1, 0);
  // ---- fighting: guard, four punches with wind-up, contact and recoil, and a sprung reaction to being hit
  const HS = o.scale || 1, hand = { 1: p(.2, 1, .1), '-1': p(-.2, 1, .1) }, from = p(0, 0, 0), wind = p(0, 0, 0), aimAt = p(0, 0, 0), tmpH = p(0, 0, 0); let nap = false, farAway = false, grip = 0, held_ = null, item = null, sway = 0, pm = null, pt = 0, guard = 0, guardT = 0, cov = 0, covT = 0, curl = -1, bob = 0, tgt = null;
  const FING = nodes.filter(n => /_[LR]_Finger[0-4]/.test(n.name)).map(n => [n, n.quaternion.clone(), /Finger0/.test(n.name) ? .35 : 1.25]);
  function fists(k) { if (Math.abs(k - curl) < .02) return; curl = k; for (const [n, q, a] of FING) { n.quaternion.copy(q).multiply(q1.setFromAxisAngle(a1.set(0, 0, 1), a * k * CURL)); n.updateMatrix(); } }
  { const live = new Set([...B, root, head, neck, ...Object.values(L)]); for (const n of nodes) if (!live.has(n)) { n.updateMatrix(); n.matrixAutoUpdate = false; if (live.has(n.parent)) { let any = false; n.traverse(c => any ||= live.has(c)); if (!any) n.updateMatrixWorld = function (f) { if (!posing) THREE.Object3D.prototype.updateMatrixWorld.call(this, f); }; } } } // face and finger bones only change with a fist
  const turn = (b, axis, ang) => { b.getWorldQuaternion(q2); q1.setFromAxisAngle(a1.copy(axis).transformDirection(group.matrixWorld), ang); setWorldQ(b, q1.clone().multiply(q2)); };
  // lower the hips while the feet stay where they are; `split` puts the left foot forward
  function crouch(drop, lean = 0, split = 0) { group.updateMatrixWorld(true); const F = [[L.hipL, L.knL, L.anL, 1], [L.hipR, L.knR, L.anR, -1]].map(([h, k, a, s]) => { const to = group.worldToLocal(a.getWorldPosition(new THREE.Vector3())); to.z += s * split; to.x += s * split * .25; return [h, k, a, s, to, a.getWorldQuaternion(new THREE.Quaternion())]; }); rig.position.y -= drop; rig.position.z -= drop * .18; group.updateMatrixWorld(true); if (lean) turn(L.sp, p(1, 0, 0), lean); for (const [h, k, a, s, to, fq] of F) { limb(h, k, a, to, p(s * .18, .1, 1)); setWorldQ(a, fq); } }
  function fight(dt) {
    guardT -= dt; covT -= dt; cov += ((covT > 0 && !pm ? 1 : 0) - cov) * Math.min(1, dt * 20); const want = pm || guardT > 0 ? 1 : 0; guard += (want - guard) * Math.min(1, dt * (pm ? 24 : want ? 12 : 6)); if (guard < .015 && !pm) { fists(grip); return; } fists(guard); bob += dt * 6.5;
    let yaw = .28 * (1 - cov * .8), lean = .1 + cov * .14, dip = .05 + Math.sin(bob) * .008 + cov * .06, side = 0, k = 0; const rest1 = tmpH;
    if (pm) { pt += dt; const w = pm.c * .5; side = pm.s; let tw; if (pt < w) { k = smooth(pt / w); tw = -.45 * k; dip += pm.dip * k; } else if (pt < pm.c) { const q = (pt - w) / (pm.c - w); k = q * q; tw = -.45 + 1.45 * k; dip += pm.dip * (1 - k); } else { k = smooth(clamp((pt - pm.c - .05) / (pm.d - pm.c - .05), 0, 1)); tw = 1 - k; } yaw = .28 + side * tw * pm.tw; lean += Math.max(0, tw) * pm.lean; }
    crouch(dip * guard, 0, .15 * guard * (1 - mv)); turn(L.sp, up, (.28 * mv - yaw) * guard); turn(L.sp, p(1, 0, 0), lean * guard); if (neck) turn(neck, up, yaw * .8 * guard);
    for (const s of [1, -1]) { rest1.set(s > 0 ? .15 : -.13, (s > 0 ? 1.43 : 1.40) * HS + Math.sin(bob + s) * .008 - dip, s > 0 ? .37 : .27); if (cov > .01) { rest1.x += (s * .078 - rest1.x) * cov; rest1.y += (1.54 * HS - dip - rest1.y) * cov; rest1.z += (.23 - rest1.z) * cov; } const H = hand[s];
      if (side === s) { const w = pm.c * .5; wind.set(s * pm.w[0], pm.w[1] * HS, pm.w[2]); if (tgt) { group.worldToLocal(aimAt.copy(tgt)); aimAt.z = Math.max(.3, aimAt.z - pm.gap); } else aimAt.set(pm.to[0] * s, pm.to[1] * HS, pm.to[2]); if (pt < w) H.lerpVectors(from, wind, k); else if (pt < pm.c) { H.lerpVectors(wind, aimAt, k); if (pm.arc) { H.z += Math.sin(k * Math.PI) * .16; H.x += s * Math.sin(k * Math.PI) * .1; } } else H.lerpVectors(aimAt, rest1, k); }
      else H.lerp(rest1, Math.min(1, dt * 16));
      limb(...(s > 0 ? [L.shL, L.elL, L.haL] : [L.shR, L.elR, L.haR]), H, side === s ? p(s * pm.pole[0], pm.pole[1], pm.pole[2]) : p(s * .7, -.9, -.1), guard); }
    if (pm && pt >= pm.d) pm = null;
  }
  const gs = { t: 0, d: 1, at: p(0, 0, 0) }, gp = p(0, 0, 0), gv = p(0, 0, 0); let cheer = Math.random() * 6;
  function gesture(dt) { gs.t -= dt; const u = 1 - Math.max(0, gs.t) / gs.d, w = smooth(clamp(Math.min(u, 1 - u) * 3.2, 0, 1)); if (w < .02) return; group.updateMatrixWorld(true); group.worldToLocal(gp.copy(gs.at)); gp.z -= Math.max(0, .5 - u) * .3; limb(L.shR, L.elR, L.haR, gp, gv.set(-1, -.6, -.2), w); }
  function cheering(dt) { cheer += dt * 9; group.updateMatrixWorld(true); for (const s of [1, -1]) { const b = Math.sin(cheer + (fem || s > 0 ? 0 : .5)); limb(...(s > 0 ? [L.shL, L.elL, L.haL] : [L.shR, L.elR, L.haR]), fem ? gp.set(s * (.07 + .07 * Math.abs(b)), 1.3 * HS, .3) : gp.set(s * (.28 + .03 * b), (1.75 + .12 * b) * HS, .12), gv.set(s, fem ? -1 : -.5, -.2)); } } // women clap: raised arms drag the scarf
  let sq = 0, sqV = 0; // knees give after a landing
  function absorb(dt) { if (sq < .002 && sqV <= 0) { sq = 0; return; } sqV += (-160 * sq - 17 * sqV) * dt; sq = clamp(sq + sqV * dt, 0, .3); if (sq > .004) crouch(sq, sq * 1.1); }
  const rv = p(0, 0, 0), rw = p(0, 0, 0), axis = p(0, 0, 0); // sprung torso and head
  // things in the hand: [right hand, left hand, where the thing sits] in the person's own space
  const CARRY = { cup: [[-.17, 1.08, .3], 0, [-.16, 1.1, .34]], sip: [[-.07, 1.44, .17], 0, [-.035, 1.5, .17]], phone: [[-.12, 1.4, .34], 0, [-.1, 1.47, .37]], film: [[-.13, 1.46, .36], [.13, 1.46, .36], [0, 1.52, .4]], call: [[-.15, 1.53, .07], 0, [-.115, 1.56, .04]], umbrella: [[-.15, 1.2, .24], 0, [-.13, 1.2, .25]], broom: [[-.08, 1.02, .24], [.08, 1.16, .2], [0, 1.1, .23]] }, hr = p(0, 0, 0), hl = p(0, 0, 0), SIDE = p(-.8, -.8, -.25), SIDE2 = p(.8, -.8, -.25);
  function holding(dt) { const C = CARRY[held_]; group.updateMatrixWorld(true); let sx = 0; if (held_ === 'broom') { sway += dt * 4.4; sx = Math.sin(sway); if (item) { item.position.set(C[2][0] * HS + sx * .16, C[2][1] * HS, C[2][2] + Math.cos(sway) * .04); item.rotation.set(-.42, 0, -sx * .22); } }
    hr.set(C[0][0] * HS + sx * .16, C[0][1] * HS, C[0][2]); limb(L.shR, L.elR, L.haR, hr, SIDE); if (C[1]) { hl.set(C[1][0] * HS + sx * .12, C[1][1] * HS, C[1][2]); limb(L.shL, L.elL, L.haL, hl, SIDE2); } }
  const KIND = { sip: 'cup', film: 'phone', call: 'phone' };
  // put something in their hand ('cup', 'sip', 'phone', 'film', 'call', 'umbrella', 'broom' or null)
  function carry(what) { if (what === held_) return; held_ = what; grip = what ? .62 : 0; curl = -1; fists(grip); const k = what && (KIND[what] || what);
    if (item && item.userData.kind !== k) { group.remove(item); item = null; }
    if (k && !item) { item = prop(k); item.userData.kind = k; item.castShadow = k === 'umbrella'; group.add(item); }
    if (item) { const C = CARRY[what]; item.position.set(C[2][0] * HS, C[2][1] * HS, C[2][2]); item.rotation.set(0, 0, k === 'umbrella' ? .08 : 0); } held = false; dirty = true; }
  function flinch(dt) { if (rv.lengthSq() + rw.lengthSq() < 1e-5) return; for (let i = 0; i < 2; i++) { const h = dt / 2; rw.addScaledVector(rv, -130 * h).multiplyScalar(Math.exp(-13 * h)); rv.addScaledVector(rw, h); } const l = Math.min(1.1, rv.length()); if (l < .004) return; group.updateMatrixWorld(true); axis.copy(rv).normalize(); turn(L.sp, axis, l * .75); if (neck) turn(neck, axis, l * .6); }
  const rag = createRagdoll({ group, rig, root, neck, head, bones: B, aim, setWorldQ, crouch, limb, L });
  // between two poses the body slides along as it is: bones, skin and their upload to the graphics chip are skipped
  let held = false, dirty = true; { const O3 = THREE.Object3D.prototype, SM = THREE.SkinnedMesh.prototype, SK = mesh.skeleton, up0 = SK.update; for (const c of rig.children) if (c.isBone) c.updateMatrixWorld = function (f) { if (!held || posing) O3.updateMatrixWorld.call(this, f); }; for (const k of [mesh, kit]) if (k) k.updateMatrixWorld = function (f) { (held && !posing ? O3 : SM).updateMatrixWorld.call(this, f); }; SK.update = function () { if (dirty) { dirty = false; up0.call(this); } }; group.updateMatrixWorld = function (f) { O3.updateMatrixWorld.call(this, f); if (!posing && (this.visible || f)) held = true; }; }
  function setPose(mode, speed, dt) { held = false; dirty = true; posing = true; try { pose(mode, speed, dt); } finally { posing = false; } }
  function pose(mode, speed = 0, dt = .016) {
    dt = Math.min(dt, .12); if (rag.state === 1) { rag.fall(dt); shade.visible = true; shade.position.copy(group.worldToLocal(a1.copy(rag.mid))).y = .03; if (rag.state === 1) return; mode = 'idle'; } if (rag.state === 2) mode = 'idle'; const seated = mode === 'sit' || mode === 'ride' || mode === 'cycle', moving = mode === 'walk' || mode === 'run' || mode === 'chase', acting = mode === 'talk' || mode === 'laugh' || mode === 'phone'; shade.position.set(0, .03, 0); locomote(moving ? Math.abs(speed) || 1.2 : 0, dt, seated, moving && speed < 0 ? -1 : 1); if (acting && CLIP[mode]) actC = CLIP[mode]; act += ((acting && vs < .3 ? 1 : 0) - act) * Math.min(1, dt * 5); if (act > .01) { const x = out.x, y = out.y, q = sample(actC, t * actC.fps, PC); mixP(PA, PC, act); out.x = x + (q.x - x) * act; out.y = y + (q.y - y) * act; } apply();
    shade.visible = !/sit|ride|cycle/.test(mode); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); lookC += (lookY - lookC) * Math.min(1, dt * 6);
    if (!seated) { rig.rotation.z = -clamp(om * vs * .022, -.17, .17); rig.rotation.x = clamp(acc * .018, -.09, .12); if (ground && (o.near || group.userData.near) && !rag.state) plant(dt); }
    if (seated) { const cy = mode === 'cycle'; rig.position.y = cy ? .06 : mode === 'ride' ? -.36 : -.44; group.updateMatrixWorld(true); if (cy) group.userData.pedal = pedal += speed * dt / .34 * .42;
      if (cy) { L.sp.getWorldQuaternion(q2); q1.setFromAxisAngle(a1.set(1, 0, 0).transformDirection(group.matrixWorld), .42); setWorldQ(L.sp, q1.clone().multiply(q2)); }
      for (const [s, h, k, a] of [[1, L.hipL, L.knL, L.anL], [-1, L.hipR, L.knR, L.anR]]) { const ph = pedal + (s > 0 ? 0 : Math.PI); limb(h, k, a, cy ? p(s * .11, .40 + Math.cos(ph) * .17, .30 + Math.sin(ph) * .17) : mode === 'ride' ? p(s * .17, .16, .44) : p(s * .13, .09, .46), p(s * .12, .5, 1)); }
      if (mode !== 'sit') for (const [s, u, l, h] of [[1, L.shL, L.elL, L.haL], [-1, L.shR, L.elR, L.haR]]) limb(u, l, h, cy ? p(s * .25, 1.06, .74) : p(s * .24, .93, .56), p(s * .8, -.8, -.2)); }
    if (nap && mode === 'sit') { group.updateMatrixWorld(true); turn(L.sp, p(1, 0, 0), .2); if (neck) turn(neck, p(1, 0, 0), .45); if (neck) turn(neck, p(0, 0, 1), .22); }
    if (rag.state === 2) { rag.rise(dt); return; } if (!seated) { absorb(dt); fight(dt); } if (mode === 'cheer') cheering(dt); else if (held_ && !seated && !pm && guard < .1) holding(dt); if (item) item.visible = !rag.state && !farAway; if (gs.t > 0) gesture(dt); flinch(dt);
    if (Math.abs(lookC) > .02 && neck) { group.updateMatrixWorld(true); q1.setFromAxisAngle(up, lookC * .75); neck.getWorldQuaternion(q2); setWorldQ(neck, q1.clone().multiply(q2)); }
  }
  setPose('idle', 0, .016);
  // face.js: expression (surprise, angry), a raised-hand gesture for high fives, cheering arms
  const feel = { mood: '', t: 0 }, emote = (m, secs) => { if (m === 'angry' || feel.t <= 0 || feel.mood !== 'angry') { feel.mood = m; feel.t = Math.max(secs, m === feel.mood ? feel.t : 0); } };
  // both hands to the two points (in this person's own space), used on a steering wheel
  function hands(a, b, grab) { held = false; dirty = true; posing = true; if (grab) fists(grab); group.updateMatrixWorld(true); limb(L.shL, L.elL, L.haL, a, p(.8, -.8, -.2)); limb(L.shR, L.elR, L.haR, b, p(-.8, -.8, -.2)); posing = false; }
  // sports: bend the knees, swing one leg (side 1 left, -1 right) until the ankle is at a world point, find a bone, and tip the whole body about its hips for dives and ground holds
  const legAt = new THREE.Vector3(), legPole = new THREE.Vector3(), own = f => { held = false; dirty = true; posing = true; group.updateMatrixWorld(true); f(); posing = false; };
  const stance = (drop, lean = 0, split = 0) => own(() => crouch(drop, lean, split)), leg = (side, to, w = 1) => own(() => limb(...(side > 0 ? [L.hipL, L.knL, L.anL] : [L.hipR, L.knR, L.anR]), group.worldToLocal(legAt.copy(to)), legPole.set(side * .1, .1, 1), w));
  const api = { stance, leg, shade, bone: by, nodes, feel, emote, wake() { held = false; dirty = true; }, reach(at, secs = 1) { gs.at.copy(at); gs.d = gs.t = secs; }, group, setPose, head, hands, actor: true, stoop(drop, lean = 0, split = 0) { held = false; dirty = true; posing = true; crouch(drop, lean, split); posing = false; }, far(b) { farAway = b; if (kit) kit.visible = !b; if (item) item.visible = !b && !rag.state; }, carry, get carrying() { return held_; }, get asleep() { return nap; }, set asleep(v) { nap = v; }, kit, look(y) { lookY = y; }, punch(kind = 'jab', at = null) { if (rag.state || (pm && pt < pm.d * .62)) return null; emote('angry', 2.5); pm = MOVES[kind]; pt = 0; tgt = at; from.copy(hand[pm.s]); guardT = 1.5; return pm; }, squat(k) { sqV = Math.min(3.2, k); }, get punching() { return !!pm && pt < pm.d * .62; }, onGuard(s = 1) { guardT = Math.max(guardT, s); }, cover(s = .3) { covT = Math.max(covT, s); guardT = Math.max(guardT, s + .15); },
    // (dx, dz) is the way the blow travels, `spin` twists the head sideways
    flinch(dx, dz, power = 1, spin = 0) { emote('surprise', .7); const r = group.rotation.y, x = dx * Math.cos(r) - dz * Math.sin(r), z = dx * Math.sin(r) + dz * Math.cos(r); rw.x += z * power * 11; rw.z -= x * power * 11; rw.y += spin * 11; },
    knock(vx, vy, vz, carry, secs, more) { emote('surprise', 1.2); this.lastKnock = [vx, vy, vz]; pm = null; guard = guardT = 0; fists(0); rv.set(0, 0, 0); rw.set(0, 0, 0); rag.start(vx, vy, vz, carry, secs, more); }, fall() { const r = group.rotation.y; rag.start(-Math.sin(r) * 2.6, 1, -Math.cos(r) * 2.6); }, reset() { rag.reset(); shade.position.set(0, .03, 0); }, shove: rag.shove, rag, get down() { return rag.state > 0; }, pace: G0.speed * S, dispose() { mesh.skeleton.dispose(); kit?.geometry.dispose(); ACTORS.delete(api); } };
  api.headQ0 = head.quaternion.clone(); for (let o = head.parent; o && o !== group; o = o.parent) api.headQ0.premultiply(o.quaternion); ACTORS.add(api); return api;
}
// which model plays which part (all fictional characters)
const STU_M = ['Male_Adult_01', 'Male_Adult_09', 'Male_Adult_16', 'Male_Adult_17', 'Male_Adult_04'], STU_F = ['Female_Adult_05', 'Female_Adult_06', 'Female_Adult_08', 'Female_Adult_03', 'Female_Adult_12'];
const ROLE = { annan: ['Male_Adult_16', 0, 'cool'], cook: ['Chef_Female_01', 0, 'walkf'], cleaner: ['Gardener_Male_01', 0, 'slow'], shopkeeper: ['Wood_Male_01', 0, 'stroll'], clerk: ['Male_Adult_13', 0, 'brisk'], banker: ['Business_Female_03', 0, 'walkf'], uncle: ['Male_Adult_05', 0, 'slow'], guard: ['Security_Male_01', 0, 'walk'], warden: ['Male_Adult_14', 'f_warden', 'slow'], chechi: ['Female_Adult_06', 0, 'walkf'], auto: ['Male_Adult_16', 'f_auto', 'cool', 0, '#e8d6a8'], roomie: ['Male_Adult_09', 'f_stu3', 'cool'], senior: ['Male_Adult_01', 'f_stu2', 'slow'], topper: ['Female_Adult_08', 0, 'walkf', 1], phd: ['Female_Adult_08', 0, 'strollf', 2], vansh: ['Male_Adult_16', 0, 'cool'], player: ['Male_Adult_01', 0, 'brisk'],
  prof_epsilon: ['Business_Male_07', 'f_epsilon', 'stroll', 1, '#a9c8f0'], prof_integral: ['Female_Adult_05', 0, 'strollf', 2, '#9fd8c4'], prof_trivial: ['Male_Adult_14', 'f_trivial', 'cool', 0, '#f0d28a'], prof_lemma: ['Business_Male_07', 'f_lemma', 'brisk', 2, '#b7e0b4'], prof_infinity: ['Male_Adult_14', 'f_infinity', 'slow', 1, '#dccdf0'],
  prof_deadline: ['Male_Adult_14', 'f_deadline', 'stroll', 2, '#dfe8f5'], prof_quiz: ['Female_Adult_05', 0, 'walkf', 1, '#d9a8c4'], prof_attendance: ['Business_Male_07', 'f_attend', 'brisk', 2], prof_curve: ['Business_Male_07', 'f_curve', 'slow', 1, '#d8c9a4'] };
const FACE = { Male_Adult_16: ['', 'f_stu1', 'f_auto'], Male_Adult_01: ['', 'f_stu2'], Male_Adult_09: ['', 'f_stu3'] };
// the same id and seed always give the same person (online friends and sports rely on it); `crowd` adds bags, caps and the like
export function castSpec(id, seed = 1, crowd = false) { let s = seed * 9301 + 49297; for (let i = 0; i < id.length; i++) s = (s * 31 + id.charCodeAt(i)) % 233280; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280, pick = a => a[r() * a.length | 0]; r(); // one warm-up: gives the six online friends (net.js LOOKS) six different bodies
 
  const R = ROLE[id], model = R ? R[0] : id === 'student_f' ? pick(STU_F) : id === 'student_m' ? pick(STU_M) : pick([...STU_M, ...STU_F]), fem = /Female/.test(model), face = R ? R[1] : pick(FACE[model] || ['']);
  const plain = id === 'player' || id === 'vansh', cast = R && !/^(annan|cook|cleaner|shopkeeper|clerk|banker|uncle)$/.test(id); // the named cast keep their own clothes and spectacles
  const look = plain ? null : makeLook(model, r, R ? id : fem ? 'student_f' : 'student_m', crowd, cast ? { tint: R[4] || '#ffffff', re: 0, bot: null, pat: 0, tone: '#ffffff', hair: null, fh: [0, 0, 0, 0], build: id === 'warden' ? 1 : 0, acc: { glasses: R[3] || undefined, gc: '#15120f' } } : {});
  if (look) { if (!look.acc.glasses) { delete look.acc.glasses; delete look.acc.gc; } if (face || META[model]?.beard) look.fh = [0, 0, 0, 0]; }
  return { model, face, fem, cast, look, gait: R ? R[2] : pick(fem ? ['walkf', 'walkf', 'strollf'] : ['walk', 'walk', 'cool', 'stroll', 'brisk']), mark: signature(model, face, look || { tint: '', fh: [], acc: {} }) }; }
export function castActor(id, seed = 1, { crowd = false } = {}) { const { model, face, fem, cast, look, gait, mark } = castSpec(id, seed, crowd);
  const a = createActor({ model, face, gait, look, near: id === 'player', scale: (fem ? .93 : .95) * (look && !cast ? 1 + look.tall * .065 : 1) }); a.cast = id; a.fem = fem; a.model = model; a.style = look; a.mark = mark; return a; }
