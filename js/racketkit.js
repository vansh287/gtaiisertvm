// Shared by badminton and table tennis: the Indoor Stadium, opponents, umpire and crowd, a camera that fits the court on any screen, and a one-handed racket arm.
import * as THREE from 'three';
import { clamp, lerp, ease, rnd } from './sportkit.js';
import { num, int } from './duel.js';
import { LOOKS } from './net.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const L = (rom, en, say) => ({ rom, en, say, lang: 'hi-IN' });

export const OPPS = {
  junior: { name: 'First-year Junior', role: 'student_m', seed: 7, money: 50, lines: {
    win: [L('Sir, maine toh bas aise hi maara tha.', 'Sir, I just hit it like that.', 'सर, मैंने तो बस ऐसे ही मारा था।'), L('Orientation mein yeh nahi sikhaya.', 'Orientation never covered this.', 'ओरिएंटेशन में यह नहीं सिखाया।'), L('Point! Ab attendance bhi de do.', 'A point! Now give me attendance too.', 'पॉइंट! अब अटेंडेंस भी दे दो।')],
    lose: [L('Arre, hawa thi!', 'It was the wind!', 'अरे, हवा थी!'), L('Indoor mein bhi hawa hoti hai.', 'Indoors has wind too.', 'इंडोर में भी हवा होती है।'), L('Senior ho isliye chhod diya.', 'I let it go because you are a senior.', 'सीनियर हो इसलिए छोड़ दिया।')] } },
  sec: { name: 'Sports Secretary', role: 'senior', seed: 3, money: 100, lines: {
    win: [L('Budget mein yeh point pehle se tha.', 'This point was already in the budget.', 'बजट में यह पॉइंट पहले से था।'), L('Court booking meri, point bhi mera.', 'My court booking, my point.', 'कोर्ट बुकिंग मेरी, पॉइंट भी मेरा।'), L('Form bharo, phir jeetna.', 'Fill the form first, then win.', 'फ़ॉर्म भरो, फिर जीतना।')],
    lose: [L('Yeh friendly match hai, haan?', 'This is a friendly match, right?', 'यह फ्रेंडली मैच है, हाँ?'), L('Maine abhi warm-up nahi kiya.', 'I have not warmed up yet.', 'मैंने अभी वार्म-अप नहीं किया।'), L('Is point ka minutes nahi banega.', 'That point will not be in the minutes.', 'इस पॉइंट का मिनट्स नहीं बनेगा।')] } },
  prof: { name: 'Prof. Relative Grading', role: 'prof_curve', seed: 1, money: 200, lines: {
    win: [L('Class average se neeche.', 'Below class average.', 'क्लास एवरेज से नीचे।'), L('Dheere khelta hoon, galti nahi karta.', 'I play slowly. I do not err.', 'धीरे खेलता हूँ, गलती नहीं करता।'), L('Yeh internal mein judega.', 'This counts in your internals.', 'यह इंटरनल में जुड़ेगा।')],
    lose: [L('Curve adjust kar doonga.', 'I shall adjust the curve.', 'कर्व एडजस्ट कर दूँगा।'), L('Hmm. Re-evaluation hogi.', 'Hmm. There will be a re-evaluation.', 'हम्म। री-इवैल्युएशन होगी।'), L('Door rakhoge toh main daudta nahi.', 'Place it far and I do not run.', 'दूर रखोगे तो मैं दौड़ता नहीं।')] } },
};
export const MODES = [['junior', 'First-year Junior (easy)'], ['sec', 'Sports Secretary (medium)'], ['prof', 'Prof. Relative Grading (never misses)']];
export const UMPIRE = {
  out: [L('Bahar! Line ke bahar, dil ke andar nahi.', 'Out!', 'बाहर! लाइन के बाहर।'), L('Out hai, ankhein meri theek hain.', 'It is out. My eyes are fine.', 'आउट है, आँखें मेरी ठीक हैं।')],
  net: [L('Net! Jaal mein phas gaye.', 'Net! Caught in the trap.', 'नेट! जाल में फँस गए।'), L('Net ne bola: nahi.', 'The net said no.', 'नेट ने बोला: नहीं।')],
  match: [L('Match khatam. Sab ghar jao.', 'Match over. Everyone go home.', 'मैच ख़त्म। सब घर जाओ।')],
};

// on a touch screen the score strip and the talk keep clear of the Pause / Phone / Map buttons, the stick and the shot buttons
let styled = false;
// into the hall; gives back the room (ox, oz, y)
export function enterHall(G) {
  if (!styled) { styled = true; document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '@media (pointer:coarse) and (orientation:landscape){body.fun-badminton .sk-top,body.fun-tt .sk-top{left:auto;right:calc(8px + var(--sar));transform:none}}' })); }
  G.enter('stadium', 'stadium'); return G.interiors.current; }

// a few spectators on the first three rows of both stands, built once per game and reused
export function standCrowd(K, room) {
  const places = [];
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) for (let z = -9; z <= 9; z += 1.3) if (Math.random() < .5) places.push([room.ox + s * (9.18 + k * 1.15), room.y + .45 * (k + 1) + .02, room.oz + z + rnd(-.15, .15), -s * Math.PI / 2]);
  return K.crowd(places);
}

// smallest camera (at a fixed tilt) that keeps all of pts on the part of the screen left free by the buttons; coordinates local to the hall
export function fitter() {
  let key = '', out = null; const cam = new THREE.PerspectiveCamera(), q = V();
  return (aspect, pts, pitch, xlim = .95) => {
    const k = aspect.toFixed(3); if (k === key) return out; key = k;
    const tall = aspect < 1, top = tall ? .66 : .72, bot = tall ? -.5 : -.86;
    for (let vf = tall ? 62 : 40; vf <= 90; vf += 4) {
      let best = null; cam.fov = vf; cam.aspect = aspect; cam.updateProjectionMatrix();
      for (let tz = -3; tz <= 4; tz += .2) for (let d = 2.4; d < (best?.d ?? 17); d += .1) {
        const pos = V(0, .5 + Math.sin(pitch) * d, tz + Math.cos(pitch) * d); if (pos.z > 13.4 || pos.y > 6.2) break;
        cam.position.copy(pos); cam.lookAt(0, .5, tz); cam.updateMatrixWorld(true);
        if (pts.every(p => { q.copy(p).project(cam); return Math.abs(q.x) < xlim && q.y < top && q.y > bot && q.z < 1; })) { best = { d, pos, target: V(0, .5, tz), vf }; break; }
      }
      if (best) return out = best;
    }
    return out = { pos: V(0, 5.6, 13), target: V(0, .5, 0), vf: 80 };
  };
}

/* ---------- one racket hand ---------- */
const PALM = V(8.6, 2.6, 0), AXIS = V(.5, 0, .866).normalize(), PY = V(0, 1, 0);
export function makeArm(h) {
  const by = re => h.nodes.find(n => re.test(n.name)), hand = by(/_R_Hand$/), spine = by(/_Spine1$/) || by(/_Spine$/), rig = h.group.children[0];
  const legs = ['L', 'R'].map(s => [by(new RegExp(`_${s}_Thigh$`)), by(new RegExp(`_${s}_Calf$`)), by(new RegExp(`_${s}_Foot$`))]);
  const fingers = h.nodes.filter(n => /_R_Finger/.test(n.name)).map(n => [n, n.quaternion.clone(), /Finger0/.test(n.name) ? .25 : 1.15]);
  const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), R = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), z = V(0, 0, 1);
  const d = V(), p = V(), w = V(), off = V(), wrist = V(), left = V(), a = V(), b = V(), c = V();
  const setWorld = (bone, world) => { bone.parent.getWorldQuaternion(q2).invert(); bone.quaternion.copy(q2.multiply(world)); bone.updateMatrixWorld(true); };
  const turn = (bone, axis, ang) => { if (Math.abs(ang) < .003) return; bone.getWorldQuaternion(R); q1.setFromAxisAngle(a.copy(axis).transformDirection(h.group.matrixWorld), ang); setWorld(bone, q1.multiply(R)); };
  const aim = (bone, child, dir) => { bone.getWorldPosition(a); child.getWorldPosition(b); b.sub(a).normalize(); q1.setFromUnitVectors(b, dir); bone.getWorldQuaternion(R); setWorld(bone, q1.multiply(R)); };
  // two-bone leg: ankle to `to` (world), knee towards the person's front
  function leg([u, l, e], to) {
    const fq = e.getWorldQuaternion(new THREE.Quaternion()), s = u.getWorldPosition(V()), k = l.getWorldPosition(V()), f = e.getWorldPosition(V()), A = s.distanceTo(k), B = k.distanceTo(f);
    const dv = to.clone().sub(s), D = clamp(dv.length(), .05, (A + B) * .998); dv.normalize(); const ca = clamp((A * A + D * D - B * B) / (2 * A * D), -1, 1), pole = V(0, 0, 1).transformDirection(h.group.matrixWorld); pole.addScaledVector(dv, -pole.dot(dv)).normalize();
    const kd = dv.clone().multiplyScalar(ca).addScaledVector(pole, Math.sqrt(1 - ca * ca)), knee = s.clone().addScaledVector(kd, A); aim(u, l, kd); aim(l, e, s.addScaledVector(dv, D).sub(knee).normalize()); setWorld(e, fq);
  }
  return {
    head: V(), // world position of the racket face after pose()
    // call after h.setPose(). twist: chest turn (+ to the person's left), bend: forward lean, dip: hips down, step: right foot forward
    body(twist = 0, bend = 0, dip = 0, step = 0) {
      const up = () => { h.wake(); h.group.updateMatrixWorld(true); }; up();
      if (dip > .01 || Math.abs(step) > .01) { const to = legs.map(([, , e], i) => { h.group.worldToLocal(e.getWorldPosition(c)); c.z += i ? step : -step * .25; return h.group.localToWorld(c.clone()); }); rig.position.y -= dip; up(); legs.forEach((l, i) => leg(l, to[i])); }
      turn(spine, PY, twist); turn(spine, V(1, 0, 0), bend);
    },
    // grip = centre of the fist, dir = where the racket points, palm = where the palm faces, other = left wrist; all in the person's own space
    hold(tool, reach, grip, dir, palm, other) {
      d.copy(dir).normalize(); p.copy(palm).addScaledVector(d, -palm.dot(d)); if (p.lengthSq() < 1e-4) p.set(1, 0, 0).addScaledVector(d, -d.x); p.normalize();
      m1.makeBasis(d, p, w.crossVectors(d, p)); m2.makeBasis(AXIS, PY, w.crossVectors(AXIS, PY)).transpose(); R.setFromRotationMatrix(m1.multiply(m2));
      off.copy(PALM).multiplyScalar(hand.getWorldScale(a).x).applyQuaternion(R); wrist.copy(grip).sub(off);
      h.hands(left.copy(other), wrist);
      h.group.getWorldQuaternion(q1); setWorld(hand, q1.multiply(R));
      for (const [n, q, k] of fingers) { n.quaternion.copy(q).multiply(q1.setFromAxisAngle(z, k)); n.updateMatrix(); }
      hand.updateMatrixWorld(true);
      if (tool.parent !== h.group) h.group.add(tool);
      h.group.worldToLocal(hand.localToWorld(tool.position.copy(PALM)));
      w.copy(d).negate(); // the racket's +y
      c.crossVectors(w, p); tool.quaternion.setFromRotationMatrix(m2.makeBasis(c, w, p));
      h.group.localToWorld(this.head.copy(tool.position).addScaledVector(d, reach));
    },
    release() { for (const [n, q] of fingers) { n.quaternion.copy(q); n.updateMatrix(); } },
  };
}

/* ---------- a stroke in four poses ---------- */
export const pose = (g, d, palm = [0, 0, 1], twist = 0, bend = 0) => ({ g: V(...g), d: V(...d).normalize(), p: V(...palm), twist, bend });
const mix = { g: V(), d: V(), p: V(), twist: 0, bend: 0 };
const blend = (A, B, k) => { mix.g.lerpVectors(A.g, B.g, k); mix.d.lerpVectors(A.d, B.d, k).normalize(); mix.p.lerpVectors(A.p, B.p, k); mix.twist = lerp(A.twist, B.twist, k); mix.bend = lerp(A.bend, B.bend, k); return mix; };
export const WIND = .24, AFTER = .5;
// t = seconds from contact (negative before)
export function stroke(ready, wind, hit, follow, t) {
  if (t < -WIND || t > AFTER) return blend(ready, ready, 0);
  if (t < -.1) return blend(ready, wind, ease((t + WIND) / (WIND - .1)));
  if (t < 0) { const k = (t + .1) / .1; return blend(wind, hit, k * k); }
  if (t < .16) { const k = t / .16; return blend(hit, follow, 1 - (1 - k) * (1 - k)); }
  return blend(follow, ready, ease((t - .16) / (AFTER - .16)));
}

/* ---------- a friend on the far side of the net (badminton and table tennis) ----------
   Each phone plays its own strokes. A stroke's start, speed and spin travel; the other phone flies the same ball from its own end
   (x and z turned half a circle) and is the umpire for it. The sender's ball is slowed a little so the answer is in time. */
export function createRally(K, D) {
  let S = null, q = [], target = null, wall = 0, t0 = 0, held = 0, posAt = 0; const friend = () => { const L = LOOKS[D.foe.look] || LOOKS[0]; return K.man(L[0], L[1]); };
  const total = () => S.score[0] + S.score[1], flip = v => [-v.x, v.y, -v.z].map(n => +n.toFixed(3)), clock = () => performance.now() / 1000;
  return {
    D, man: friend, opp: { name: D.foe.name, role: 'friend', money: 100, lines: { win: [], lose: [] } },
    open(state, resume) {
      S = state; K.duel(D); K.tag(S.pl[1].h, D.foe.name); S.server = D.first === D.me ? 0 : 1;
      const o = resume?.snap; if (o) { const a = int(o.a, 0, 30, 0), b = int(o.b, 0, 30, 0); S.score = D.was('a') ? [a, b] : [b, a]; S.server = D.was(o.server) ? 0 : 1; }
      for (const type of ['ball', 'point', 'let']) D.on(type, m => { if (int(m.P, 0, 99) !== null) q.push({ ...m, type }); });
      D.on('pos', d => target = d);
      D.on('swing', m => {
        if (m.P !== total()) return; const p = S.pl[1], lead = num(m.lead, 0, .6, .1), c = Array.isArray(m.c) ? new THREE.Vector3(-num(m.c[0], -5, 5, 0), num(m.c[1], 0, 3.2, 1), -num(m.c[2], -8, 8, -1)) : null;
        const kind = String(m.k); if (!/^(top|push|smash|back|over|side|under|serve)$/.test(kind) || (!c && !m.serve)) return; p.sw = { t: -lead, kind, c, serve: !!m.serve, hop: num(m.hop, 0, .6, 0) };
        const tc = num(m.tc, 0, 6, null); if (tc !== null && S.last === 0) p.meetAt = t0 + tc;
      });
    },
    swing(sw, tc) { D.send('swing', { P: total(), k: sw.kind, c: sw.c ? flip({ x: -sw.c.x, y: sw.c.y, z: -sw.c.z }) : null, lead: Math.max(0, -sw.t), serve: !!sw.serve, hop: sw.hop || 0, tc }); },
    stroke(ball, extra) { wall = clock(); t0 = S.now; held = 0; S.pl[1].meetAt = null; D.send('ball', { P: total(), h: S.hits + 1, p: [ball.p.x, ball.p.y, ball.p.z].map(n => +n.toFixed(3)), v: [ball.v.x, ball.v.y, ball.v.z].map(n => +n.toFixed(3)), ...extra }); },
    point(winner, call) { D.send('point', { P: total(), w: winner, call }); },
    let_() { D.send('let', { P: total() }); },
    // how fast my clock runs while my ball is on its way to them; `low`: it is about to land and nothing has been heard
    pace(dt, meetAt, low) {
      if (S.phase !== 'rally' || S.last !== 0) return dt;
      if (meetAt == null) { if (!low) return dt; held += dt; return held < 2.5 ? 0 : dt; }
      const left = meetAt - S.now; if (left <= .004) { held += dt; return held < 2.5 ? 0 : dt; }
      const real = wall + (meetAt - t0) + D.rtt() - clock(); return Math.min(left, dt * clamp(real > 0 ? left / real : 1, .3, 1));
    },
    take(on) {
      while (q.length) {
        const m = q[0], P = total(); if (m.P < P) { q.shift(); continue; } if (m.P > P || S.phase === 'pre' || S.phase === 'point' || S.phase === 'over') return;
        if (m.type === 'ball') { if (!((S.phase === 'rally' && S.last === 0) || (S.phase === 'serve' && S.server === 1))) return; q.shift(); held = 0; if (Array.isArray(m.p) && Array.isArray(m.v)) on.ball(m); }
        else { q.shift(); held = 0; if (m.type === 'let') on.let_(); else on.point(m.w === 0 ? 1 : 0, String(m.call).slice(0, 24)); }
      }
    },
    follow(p, dt) {
      if (!target) return; const k = Math.min(1, dt * 12), x = -num(target.x, -5, 5, 0), z = -num(target.z, -8, 8, 2), nx = p.x + (x - p.x) * k, nz = p.z + (z - p.z) * k;
      p.mx = (nx - p.x) / Math.max(dt, .001); p.mz = (nz - p.z) / Math.max(dt, .001); p.x = nx; p.z = nz; if (p.px !== undefined) p.px += (-num(target.p, -2, 2, 0) - p.px) * k;
    },
    pos(d) { const now = clock(); if (now - posAt > .09) { posAt = now; D.fast('pos', { x: +d.x.toFixed(2), z: +d.z.toFixed(2), p: +(d.p || 0).toFixed(2) }); } },
    scores(score, server) { const a = D.me === 'a'; return { a: score[a ? 0 : 1], b: score[a ? 1 : 0], server: server === 0 ? D.me : a ? 'b' : 'a' }; },
    close() { K.duel(null); K.untag(); q = []; },
  };
}
