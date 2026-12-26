// Realistic people: Microsoft Rocketbox models (MIT) with motion-captured walk, run, idle and talk, plus limb solving for cycling, sitting and punching.
import * as THREE from 'three';
import { createRagdoll } from './ragdoll.js';
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), V = () => new THREE.Vector3(), Qn = () => new THREE.Quaternion();
const MODEL = {}, CLIP = {}, IMG = {}; let BN = [], phased = false, ground = null;
export const setGround = f => { ground = f; };
export const pic = n => IMG[n];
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
  g.setAttribute('position', new THREE.BufferAttribute(f(m.p, Float32Array), 3)); g.setAttribute('normal', new THREE.BufferAttribute(f(m.nn, Int8Array), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(f(m.u, Float32Array), 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(f(m.si, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(f(m.sw, Uint8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(f(m.i, m.wide ? Uint32Array : Uint16Array), 1)); m.groups.forEach(q => g.addGroup(...q));
  const T = { body: texOf(name + '_body'), mask: IMG[name + '_mask'] && texOf(name + '_mask', false), opacity: IMG[name + '_opacity'] && texOf(name + '_opacity') };
  return built[name] = { m, g, T };
}
const matCache = {};
const heads = {}; const headOf = n => heads[n] ||= texOf(n + '_head');
function mats(name, tint, tone, face) { // clothes take a tint, skin takes a tone
  const key = name + tint + tone + (face || ''); if (matCache[key]) return matCache[key]; const { m, T } = prepare(name);
  return matCache[key] = m.mats.map(n => { const k = /opacity/.test(n) ? 'opacity' : /body/.test(n) ? 'body' : 'head'; if (k === 'opacity') { const h = new THREE.MeshStandardMaterial({ map: T.opacity, alphaTest: .3, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .5 }); h.color.setScalar(1.35); h.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(normalize(vNormal)*.6+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*.7); vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular*=.1; reflectedLight.indirectSpecular*=.2;'); }; h.customProgramCacheKey = () => 'hair'; return h; } const a = new THREE.MeshStandardMaterial({ map: k === 'head' ? headOf(face || name) : T.body, roughness: k === 'head' ? .78 : .88, envMapIntensity: .7 }); const cT = new THREE.Color(tint), cS = new THREE.Color(tone); if (k === 'head') a.color.copy(cS); else if (T.mask) { a.onBeforeCompile = s => { s.uniforms.uM = { value: T.mask }; s.uniforms.uT = { value: cT }; s.uniforms.uS = { value: cS }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uM; uniform vec3 uT,uS;').replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb*=mix(uT,uS,texture2D(uM,vMapUv).r);'); }; a.customProgramCacheKey = () => 'cloth'; } return a; });
}
let blobM; const blobG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); const blob = () => { if (!blobM) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(.45, 'rgba(0,0,0,.34)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); blobM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }); } const b = new THREE.Mesh(blobG, blobM); b.position.y = .03; b.scale.set(.85, 1, .7); return b; };
let glassM; const GLASS = () => glassM ||= [new THREE.MeshStandardMaterial({ color: '#15120f', roughness: .35, metalness: .3 }), new THREE.MeshStandardMaterial({ color: '#cfe0e8', transparent: true, opacity: .07, roughness: .05, depthWrite: false })];
const smooth = t => t * t * (3 - 2 * t), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), a6 = V(), q1 = Qn(), q2 = Qn(), q3 = Qn();
// c: seconds to contact, d: whole move, s: hand (1 left, -1 right), w: wind-up spot, to: where it lands with nobody there
const CURL = 1, MOVES = {
  jab: { kind: 'jab', d: .34, c: .13, s: 1, tw: .35, lean: .08, dip: 0, gap: .1, w: [.17, 1.40, .24], to: [.02, 1.48, .74], pole: [.8, -.7, 0] },
  cross: { kind: 'cross', d: .44, c: .18, s: -1, tw: .8, lean: .16, dip: .03, gap: .1, w: [.22, 1.36, .08], to: [.02, 1.46, .78], pole: [.9, -.5, -.1] },
  hook: { kind: 'hook', d: .48, c: .21, s: 1, tw: .85, lean: .06, dip: .05, gap: .06, arc: 1, w: [.46, 1.34, .16], to: [-.08, 1.47, .5], pole: [1, .35, -.3] },
  uppercut: { kind: 'uppercut', d: .62, c: .27, s: -1, tw: .7, lean: -.04, dip: .17, gap: .05, w: [.2, .92, .16], to: [.0, 1.62, .46], pole: [.5, -1, -.3] } };
export function createActor(o = {}) {
  const name = o.model || 'Male_Adult_09', { m, g } = prepare(name), fem = /^Female/.test(name), group = new THREE.Group(), rig = new THREE.Group(); group.add(rig);
  const nodes = m.bones.map(b => { const n = new THREE.Bone(); n.name = b.n; n.position.fromArray(b.t); n.quaternion.fromArray(b.q); n.scale.fromArray(b.s); return n; }); m.bones.forEach((b, i) => (b.p < 0 ? rig : nodes[b.p]).add(nodes[i]));
  const by = n => nodes.find(b => b.name === n || b.name === n.replace(/ /g, '_')), mesh = new THREE.SkinnedMesh(g, mats(name, o.tint || '#ffffff', o.tone || '#ffffff', o.face)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; rig.add(mesh); const shade = blob(); group.add(shade);
  const inv = m.inv.map(e => new THREE.Matrix4().fromArray(e)); mesh.bind(new THREE.Skeleton(m.use.map(i => nodes[i]), inv), new THREE.Matrix4().fromArray(m.bind));
  const S = .01 * (o.scale || 1); rig.scale.setScalar(S);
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
  const HS = o.scale || 1, hand = { 1: p(.2, 1, .1), '-1': p(-.2, 1, .1) }, from = p(0, 0, 0), wind = p(0, 0, 0), aimAt = p(0, 0, 0), tmpH = p(0, 0, 0); let pm = null, pt = 0, guard = 0, guardT = 0, curl = -1, bob = 0, tgt = null;
  const FING = nodes.filter(n => /_[LR]_Finger[0-4]/.test(n.name)).map(n => [n, n.quaternion.clone(), /Finger0/.test(n.name) ? .35 : 1.25]);
  function fists(k) { if (Math.abs(k - curl) < .02) return; curl = k; for (const [n, q, a] of FING) n.quaternion.copy(q).multiply(q1.setFromAxisAngle(a1.set(0, 0, 1), a * k * CURL)); }
  const turn = (b, axis, ang) => { b.getWorldQuaternion(q2); q1.setFromAxisAngle(a1.copy(axis).transformDirection(group.matrixWorld), ang); setWorldQ(b, q1.clone().multiply(q2)); };
  // lower the hips while the feet stay where they are; `split` puts the left foot forward
  function crouch(drop, lean = 0, split = 0) { group.updateMatrixWorld(true); const F = [[L.hipL, L.knL, L.anL, 1], [L.hipR, L.knR, L.anR, -1]].map(([h, k, a, s]) => { const to = group.worldToLocal(a.getWorldPosition(new THREE.Vector3())); to.z += s * split; to.x += s * split * .25; return [h, k, a, s, to, a.getWorldQuaternion(new THREE.Quaternion())]; }); rig.position.y -= drop; rig.position.z -= drop * .18; group.updateMatrixWorld(true); if (lean) turn(L.sp, p(1, 0, 0), lean); for (const [h, k, a, s, to, fq] of F) { limb(h, k, a, to, p(s * .18, .1, 1)); setWorldQ(a, fq); } }
  function fight(dt) {
    guardT -= dt; const want = pm || guardT > 0 ? 1 : 0; guard += (want - guard) * Math.min(1, dt * (pm ? 24 : want ? 12 : 6)); if (guard < .015 && !pm) { fists(0); return; } fists(guard); bob += dt * 6.5;
    let yaw = .28, lean = .1, dip = .05 + Math.sin(bob) * .008, side = 0, k = 0; const rest1 = tmpH;
    if (pm) { pt += dt; const w = pm.c * .5; side = pm.s; let tw; if (pt < w) { k = smooth(pt / w); tw = -.45 * k; dip += pm.dip * k; } else if (pt < pm.c) { const q = (pt - w) / (pm.c - w); k = q * q; tw = -.45 + 1.45 * k; dip += pm.dip * (1 - k); } else { k = smooth(clamp((pt - pm.c - .05) / (pm.d - pm.c - .05), 0, 1)); tw = 1 - k; } yaw = .28 + side * tw * pm.tw; lean += Math.max(0, tw) * pm.lean; }
    crouch(dip * guard, 0, .15 * guard * (1 - mv)); turn(L.sp, up, (.28 * mv - yaw) * guard); turn(L.sp, p(1, 0, 0), lean * guard); if (neck) turn(neck, up, yaw * .8 * guard);
    for (const s of [1, -1]) { rest1.set(s > 0 ? .15 : -.13, (s > 0 ? 1.43 : 1.40) * HS + Math.sin(bob + s) * .008 - dip, s > 0 ? .37 : .27); const H = hand[s];
      if (side === s) { const w = pm.c * .5; wind.set(s * pm.w[0], pm.w[1] * HS, pm.w[2]); if (tgt) { group.worldToLocal(aimAt.copy(tgt)); aimAt.z = Math.max(.3, aimAt.z - pm.gap); } else aimAt.set(pm.to[0] * s, pm.to[1] * HS, pm.to[2]); if (pt < w) H.lerpVectors(from, wind, k); else if (pt < pm.c) { H.lerpVectors(wind, aimAt, k); if (pm.arc) { H.z += Math.sin(k * Math.PI) * .16; H.x += s * Math.sin(k * Math.PI) * .1; } } else H.lerpVectors(aimAt, rest1, k); }
      else H.lerp(rest1, Math.min(1, dt * 16));
      limb(...(s > 0 ? [L.shL, L.elL, L.haL] : [L.shR, L.elR, L.haR]), H, side === s ? p(s * pm.pole[0], pm.pole[1], pm.pole[2]) : p(s * .7, -.9, -.1), guard); }
    if (pm && pt >= pm.d) pm = null;
  }
  let sq = 0, sqV = 0; // knees give after a landing
  function absorb(dt) { if (sq < .002 && sqV <= 0) { sq = 0; return; } sqV += (-160 * sq - 17 * sqV) * dt; sq = clamp(sq + sqV * dt, 0, .3); if (sq > .004) crouch(sq, sq * 1.1); }
  const rv = p(0, 0, 0), rw = p(0, 0, 0), axis = p(0, 0, 0); // sprung torso and head
  function flinch(dt) { if (rv.lengthSq() + rw.lengthSq() < 1e-5) return; for (let i = 0; i < 2; i++) { const h = dt / 2; rw.addScaledVector(rv, -130 * h).multiplyScalar(Math.exp(-13 * h)); rv.addScaledVector(rw, h); } const l = Math.min(1.1, rv.length()); if (l < .004) return; group.updateMatrixWorld(true); axis.copy(rv).normalize(); turn(L.sp, axis, l * .75); if (neck) turn(neck, axis, l * .6); }
  const rag = createRagdoll({ group, rig, root, neck, head, bones: B, aim, setWorldQ, crouch, limb, L });
  function setPose(mode, speed = 0, dt = .016) {
    dt = Math.min(dt, .12); if (rag.state === 1) { rag.fall(dt); shade.visible = true; shade.position.copy(group.worldToLocal(a1.copy(rag.mid))).y = .03; if (rag.state === 1) return; mode = 'idle'; } if (rag.state === 2) mode = 'idle'; const seated = mode === 'sit' || mode === 'ride' || mode === 'cycle', moving = mode === 'walk' || mode === 'run' || mode === 'chase', acting = mode === 'talk' || mode === 'laugh' || mode === 'phone'; shade.position.set(0, .03, 0); locomote(moving ? Math.abs(speed) || 1.2 : 0, dt, seated, moving && speed < 0 ? -1 : 1); if (acting && CLIP[mode]) actC = CLIP[mode]; act += ((acting && vs < .3 ? 1 : 0) - act) * Math.min(1, dt * 5); if (act > .01) { const x = out.x, y = out.y, q = sample(actC, t * actC.fps, PC); mixP(PA, PC, act); out.x = x + (q.x - x) * act; out.y = y + (q.y - y) * act; } apply();
    shade.visible = !/sit|ride|cycle/.test(mode); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); lookC += (lookY - lookC) * Math.min(1, dt * 6);
    if (!seated) { rig.rotation.z = -clamp(om * vs * .022, -.17, .17); rig.rotation.x = clamp(acc * .018, -.09, .12); if (ground && (o.near || group.userData.near) && !rag.state) plant(dt); }
    if (seated) { const cy = mode === 'cycle'; rig.position.y = cy ? .06 : mode === 'ride' ? -.36 : -.44; group.updateMatrixWorld(true); if (cy) pedal += speed * dt / .34 * .42;
      if (cy) { L.sp.getWorldQuaternion(q2); q1.setFromAxisAngle(a1.set(1, 0, 0).transformDirection(group.matrixWorld), .42); setWorldQ(L.sp, q1.clone().multiply(q2)); }
      for (const [s, h, k, a] of [[1, L.hipL, L.knL, L.anL], [-1, L.hipR, L.knR, L.anR]]) { const ph = pedal + (s > 0 ? 0 : Math.PI); limb(h, k, a, cy ? p(s * .11, .40 + Math.cos(ph) * .17, .30 + Math.sin(ph) * .17) : mode === 'ride' ? p(s * .17, .16, .44) : p(s * .13, .09, .46), p(s * .12, .5, 1)); }
      if (mode !== 'sit') for (const [s, u, l, h] of [[1, L.shL, L.elL, L.haL], [-1, L.shR, L.elR, L.haR]]) limb(u, l, h, cy ? p(s * .25, 1.06, .74) : p(s * .24, .93, .56), p(s * .8, -.8, -.2)); }
    if (rag.state === 2) { rag.rise(dt); return; } if (!seated) { absorb(dt); fight(dt); } flinch(dt);
    if (Math.abs(lookC) > .02 && neck) { group.updateMatrixWorld(true); q1.setFromAxisAngle(up, lookC * .75); neck.getWorldQuaternion(q2); setWorldQ(neck, q1.clone().multiply(q2)); }
  }
  setPose('idle', 0, .016);
  if (o.glasses) { group.updateMatrixWorld(true); const eye = nodes.filter(n => /L_?Eye$|LEye$|R_?Eye$|REye$/i.test(n.name)).map(n => n.getWorldPosition(new THREE.Vector3())); if (eye.length > 1) { const m0 = eye[0].clone().add(eye[1]).multiplyScalar(.5), hw = Math.abs(eye[0].x - eye[1].x) / 2, gg = new THREE.Group(), fm = GLASS(), sq = o.glasses === 2; for (const s of [-1, 1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(.0225, .0013, 6, sq ? 4 : 22), fm[0]); if (sq) { ring.rotation.z = Math.PI / 4; ring.scale.set(1.1, 1.1, 1); } ring.position.x = s * hw; gg.add(ring); const len = new THREE.Mesh(new THREE.CircleGeometry(.022, 18), fm[1]); len.position.x = s * hw; gg.add(len); const arm = new THREE.Mesh(new THREE.BoxGeometry(.003, .003, .1), fm[0]); arm.position.set(s * (hw + .029), .004, -.052); arm.rotation.y = s * .1; gg.add(arm); } const br = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 - .044, .003, .003), fm[0]); br.position.y = .005; gg.add(br); gg.position.copy(m0).add(new THREE.Vector3(0, -.002, .021)); group.add(gg); group.updateMatrixWorld(true); head.attach(gg); } }
  return { group, setPose, head, actor: true, look(y) { lookY = y; }, punch(kind = 'jab', at = null) { if (rag.state || (pm && pt < pm.d * .62)) return null; pm = MOVES[kind]; pt = 0; tgt = at; from.copy(hand[pm.s]); guardT = 1.5; return pm; }, squat(k) { sqV = Math.min(3.2, k); }, get punching() { return !!pm && pt < pm.d * .62; }, onGuard(s = 1) { guardT = Math.max(guardT, s); },
    // (dx, dz) is the way the blow travels, `spin` twists the head sideways
    flinch(dx, dz, power = 1, spin = 0) { const r = group.rotation.y, x = dx * Math.cos(r) - dz * Math.sin(r), z = dx * Math.sin(r) + dz * Math.cos(r); rw.x += z * power * 11; rw.z -= x * power * 11; rw.y += spin * 11; },
    knock(vx, vy, vz, carry, secs, more) { pm = null; guard = guardT = 0; fists(0); rv.set(0, 0, 0); rw.set(0, 0, 0); rag.start(vx, vy, vz, carry, secs, more); }, fall() { const r = group.rotation.y; rag.start(-Math.sin(r) * 2.6, 1, -Math.cos(r) * 2.6); }, reset() { rag.reset(); shade.position.set(0, .03, 0); }, shove: rag.shove, rag, get down() { return rag.state > 0; }, pace: G0.speed * S, dispose() { mesh.skeleton.dispose(); } };
}
// which model plays which part (all fictional characters)
const STU_M = ['Male_Adult_01', 'Male_Adult_09', 'Male_Adult_16'], STU_F = ['Female_Adult_05', 'Female_Adult_06', 'Female_Adult_08'], TINT = ['#ffffff', '#ffd9c8', '#c8dcff', '#d6f0cf', '#ffe9ad', '#e3cdf5', '#b9c4d0', '#f4b8a8'], TONE = ['#ffffff', '#e6d9cf', '#cdb9ab', '#b9a294', '#f2e6dc'];
const ROLE = { guard: ['Security_Male_01', 0, 'walk'], warden: ['Male_Adult_14', 'f_warden', 'slow'], chechi: ['Female_Adult_06', 0, 'walkf'], auto: ['Male_Adult_16', 'f_auto', 'cool', 0, '#e8d6a8'], roomie: ['Male_Adult_09', 'f_stu3', 'cool'], senior: ['Male_Adult_01', 'f_stu2', 'slow'], topper: ['Female_Adult_08', 0, 'walkf', 1], phd: ['Female_Adult_08', 0, 'strollf', 2], vansh: ['Male_Adult_16', 0, 'cool'], player: ['Male_Adult_01', 0, 'brisk'],
  prof_epsilon: ['Business_Male_07', 'f_epsilon', 'stroll', 1, '#a9c8f0'], prof_integral: ['Female_Adult_05', 0, 'strollf', 2, '#9fd8c4'], prof_trivial: ['Male_Adult_14', 'f_trivial', 'cool', 0, '#f0d28a'], prof_lemma: ['Business_Male_07', 'f_lemma', 'brisk', 2, '#b7e0b4'], prof_infinity: ['Male_Adult_14', 'f_infinity', 'slow', 1, '#dccdf0'],
  prof_deadline: ['Male_Adult_14', 'f_deadline', 'stroll', 2, '#dfe8f5'], prof_quiz: ['Female_Adult_05', 0, 'walkf', 1, '#d9a8c4'], prof_attendance: ['Business_Male_07', 'f_attend', 'brisk', 2], prof_curve: ['Business_Male_07', 'f_curve', 'slow', 1, '#d8c9a4'] };
const FACE = { Male_Adult_16: ['', 'f_stu1', 'f_auto'], Male_Adult_01: ['', 'f_stu2'], Male_Adult_09: ['', 'f_stu3'] };
export function castActor(id, seed = 1) { let s = seed * 9301 + 49297; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280, pick = a => a[r() * a.length | 0]; r(); r();
  const R = ROLE[id], model = R ? R[0] : id === 'student_f' ? pick(STU_F) : id === 'student_m' ? pick(STU_M) : pick([...STU_M, ...STU_F]), fem = /^Female/.test(model);
  return createActor({ model, face: R ? R[1] : pick(FACE[model] || ['']), gait: R ? R[2] : pick(fem ? ['walkf', 'walkf', 'strollf'] : ['walk', 'walk', 'cool', 'stroll', 'brisk']), glasses: R ? R[3] : r() < .22 ? 1 + (r() * 2 | 0) : 0, tint: R ? R[4] || '#ffffff' : pick(TINT), tone: R ? '#ffffff' : pick(TONE), near: id === 'player', scale: (fem ? .93 : .95) * (R ? 1 : .96 + r() * .08) }); }
