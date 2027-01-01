// Living faces for whoever is close: blinks, small eye movements, a look your way, brows, and a jaw that moves while their line is spoken.
import * as THREE from 'three';
import { ACTORS } from './actors.js';
export function createFace(G) {
  const NEAR = 9, V = () => new THREE.Vector3(), Qn = () => new THREE.Quaternion();
  const a = V(), b = V(), d = V(), q = Qn(), q2 = Qn(), M = new THREE.Matrix4(), X = V().set(1, 0, 0), Y = V().set(0, 1, 0);
  const rnd = (lo, hi) => lo + Math.random() * (hi - lo), clamp = (v, l, h) => v < l ? l : v > h ? h : v, ease = (v, t, k, dt) => v + (t - v) * (1 - Math.exp(-k * dt));
  let talker = null, speaker = null;
  // bones are moved about axes of the upright head, so the model's own bone axes never matter
  function rig(h) {
    const by = n => h.nodes.find(o => o.name === 'Bip01_' + n), one = n => { const o = by(n); return o && { o, p: o.position.clone(), q: o.quaternion.clone() }; };
    const inv = h.headQ0.clone().invert(), ax = v => v.clone().applyQuaternion(inv);
    const R = { x: ax(X), y: ax(Y), eyes: [], lids: [], brows: [], jaw: one('MJaw'), blinkAt: rnd(.5, 4), blink: 9, sac: 0, sx: 0, sy: 0, ex: 0, ey: 0, jv: 0, jt: 0, jn: 0, lift: 0, frown: 0, on: false, sig: 0 };
    for (const s of ['L', 'R']) { const eye = one(s + 'Eye'); if (!eye) continue; R.eyes.push(eye);
      for (const [n, k] of [['BlinkTop', .62], ['BlinkBottom', -.16]]) { const l = one(s + 'Eye' + n); if (l) R.lids.push({ ...l, eye, k }); }
      for (const [n, inner] of [['InnerEyebrow', 1], ['OuterEyebrow', 0]]) { const l = one(s + n); if (l) R.brows.push({ ...l, inner }); } }
    const mid = one('MMiddleEyebrow'); if (mid) R.brows.push({ ...mid, inner: 1 });
    return R;
  }
  const set = (j, axis, ang) => { j.o.quaternion.setFromAxisAngle(axis, ang).multiply(j.q); j.o.updateMatrix(); };
  function apply(h, R, lid, jaw, lift, frown, ex, ey) {
    const sig = (lid * 50 | 0) + (jaw * 60 | 0) * 101 + (lift * 20 | 0) * 7919 + (frown * 20 | 0) * 104729 + (ex * 80 | 0) * 1299709 + (ey * 80 | 0) * 15485863; if (sig === R.sig) return; R.sig = sig;
    for (const e of R.eyes) { q.setFromAxisAngle(R.y, ex); q2.setFromAxisAngle(R.x, -ey); e.o.quaternion.copy(q.multiply(q2)).multiply(e.q); e.o.updateMatrix(); }
    for (const l of R.lids) { const t = l.k > 0 ? lid * l.k - lift * .09 : lid * l.k; q.setFromAxisAngle(R.x, t); l.o.position.copy(l.p).sub(l.eye.p).applyQuaternion(q).add(l.eye.p); set(l, R.x, t); }
    for (const w of R.brows) { const cm = lift * (w.inner ? .55 : .45) + frown * (w.inner ? -.62 : .1); w.o.position.copy(w.p).addScaledVector(R.y, cm); w.o.updateMatrix(); }
    if (R.jaw) set(R.jaw, R.x, jaw * .145);
    h.wake();
  }
  function find(id) {
    if (id === 'you' || id === 'player') return G.player.human;
    const p = G.player.pos, now = performance.now(); let best = null, bd = 1e9;
    for (const h of ACTORS) { if (h.cast !== id || !h.group.visible) continue; let s = h.group.position.distanceTo(p); if (s > 60) continue; if (now - h.spoke < 500 || h.talking > 0) s -= 100; if (s < bd) { bd = s; best = h; } }
    return best;
  }
  function update(dt) {
    const cam = G.camera.position, P = G.player.human, live = G.audio.talker;
    if (live !== talker) { talker = live; speaker = live ? find(live.id) : null; }
    b.copy(P.group.position).y += 1.6; // bones are only read, never updated: a resting body keeps half its skeleton frozen
    for (const h of ACTORS) {
      const g = h.group, gp = g.position, near = g.visible && g.parent && Math.abs(gp.x - cam.x) < NEAR && Math.abs(gp.z - cam.z) < NEAR && Math.abs(gp.y - cam.y) < 6; let R = h.faceRig;
      if (!near) { if (R?.on) { R.on = false; apply(h, R, 0, 0, 0, 0, 0, 0); } continue; }
      R ||= h.faceRig = rig(h); R.on = true;
      const F = G.face.force; if (F) { apply(h, R, F.lid || 0, F.jaw || 0, F.lift || 0, F.frown || 0, F.ex || 0, F.ey || 0); continue; }
      // blink: close fast, open a little slower
      R.blinkAt -= dt; if (R.blinkAt <= 0) { R.blink = 0; R.blinkAt = rnd(2, 6); } R.blink += dt;
      const down = h.rag?.state === 1, lid = down || h.asleep ? 1 : R.blink < .07 ? R.blink / .07 : R.blink < .19 ? 1 - (R.blink - .07) / .12 : 0;
      R.sac -= dt; if (R.sac <= 0) { R.sac = rnd(.5, 2.4); R.sx = rnd(-.08, .08); R.sy = rnd(-.035, .035); }
      let tx = R.sx, ty = R.sy;
      if (h !== P && !down && gp.distanceToSquared(P.group.position) < 36) {
        a.copy(gp).y += 1.6; q.setFromRotationMatrix(M.extractRotation(h.head.matrixWorld)).invert(); d.copy(b).sub(a).applyQuaternion(q).applyQuaternion(h.headQ0);
        const yaw = Math.atan2(d.x, d.z), up = Math.atan2(d.y, Math.hypot(d.x, d.z));
        if (Math.abs(yaw) < 1.2) { tx = clamp(yaw, -.28, .28) + R.sx * .4; ty = clamp(up, -.16, .16) + R.sy * .4; }
      }
      R.ex = ease(R.ex, tx, 28, dt); R.ey = ease(R.ey, ty, 28, dt);
      const f = h.feel; if (f.t > 0) f.t -= dt; const mood = f.t > 0 ? f.mood : '';
      R.lift = ease(R.lift, mood === 'surprise' ? 1 : 0, 14, dt); R.frown = ease(R.frown, mood === 'angry' ? 1 : 0, 12, dt);
      const talking = h === speaker && !down;
      if (talking && (R.jn -= dt) <= 0) { R.jn = rnd(.07, .17); R.jt = Math.random() < .14 ? .04 : R.jt > .5 ? rnd(.08, .5) : rnd(.45, 1); }
      R.jv = ease(R.jv, talking ? R.jt : 0, talking ? 24 : 45, dt); if (!talking && R.jv < .02) R.jv = 0;
      apply(h, R, lid, down ? .35 : mood === 'surprise' ? Math.max(R.jv, R.lift * .45) : R.jv, R.lift, R.frown, R.ex, R.ey);
    }
  }
  return G.face = { update, find, force: null };
}
