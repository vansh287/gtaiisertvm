// Football penalty shootout on the Futsal Court: five kicks each, then sudden death. You shoot, then you keep goal.
// All the game maths is in goal space: s across the goal (screen right for the kicker), h up, d out from the goal line.
import * as THREE from 'three';
import { createKit, clamp, lerp, rnd, pick, ease } from './sportkit.js';
import { num, int } from './duel.js';
import { LOOKS } from './net.js';

const GW = 5.4, GH = 2.15, SPOT = 8.6, BR = .11, PR = .065, G0 = 9.81, DRAG = .012, ND = 1.3;
const line = (say, rom, en) => ({ say, rom, en, lang: 'hi-IN' });
const REF = {
  start: [line('पाँच पाँच किक। रोना बाद में।', 'Paanch paanch kick. Rona baad mein.', 'Five kicks each. Cry later.'), line('गेंद गोल है, बहाने मत बनाना।', 'Gend gol hai, bahaane mat banana.', 'The ball is round. No excuses.')],
  goal: [line('गोल! नेट भी हैरान है।', 'Goal! Net bhi hairaan hai.', 'Goal! Even the net is surprised.'), line('अंदर! कीपर को चिट्ठी भेज दो।', 'Andar! Keeper ko chitthi bhej do.', 'In! Post the keeper a letter.'), line('गोल! इतना सही तो अटेंडेंस भी नहीं।', 'Goal! Itna sahi toh attendance bhi nahi.', 'Goal! More accurate than your attendance.')],
  save: [line('बचा लिया! हाथ में ग्लू है क्या?', 'Bacha liya! Haath mein glue hai kya?', 'Saved! Is that glue on those hands?'), line('कीपर ने होमवर्क किया था।', 'Keeper ne homework kiya tha.', 'The keeper did the homework.'), line('रोक दिया! दीवार बन गया।', 'Rok diya! Deewar ban gaya.', 'Stopped! A human wall.')],
  post: [line('पोल! पोल को एक पॉइंट दो।', 'Pole! Pole ko ek point do.', 'Post! Give the post a point.'), line('खंभे से दोस्ती महंगी पड़ी।', 'Khambe se dosti mehengi padi.', 'Friendship with the woodwork costs you.')],
  over: [line('ये रग्बी नहीं है, भाई।', 'Ye rugby nahi hai, bhai.', 'This is not rugby, friend.'), line('गेंद हॉस्टल पहुँच गई।', 'Gend hostel pahunch gayi.', 'The ball has reached the hostel.')],
  wide: [line('निशाना था या अंदाज़ा?', 'Nishaana tha ya andaaza?', 'Was that aim, or a guess?'), line('बाहर! कोने का झंडा खुश है।', 'Baahar! Kone ka jhanda khush hai.', 'Wide! The corner flag is delighted.')],
};
const TEAMS = {
  hostel: { name: 'Hostel juniors', roles: [['student_m', 4], ['student_m', 7], ['student_f', 5]], names: ['Freshie Pappu', 'Bunk Bed Bittu', 'Maggi Meera'], early: .6, side: .42, react: .3, err: .55, acc: .42, v: [12, 16], corner: .35, feint: 0, pay: 60 },
  alumni: { name: 'Alumni XI', roles: [['senior', 2], ['roomie', 3], ['phd', 4]], names: ['Alumnus LinkedIn Lal', 'Alumna Startup Sana', 'Alumnus Sixth-Year Sid'], early: .4, side: .5, react: .22, err: .32, acc: .26, v: [14, 18], corner: .6, feint: .12, pay: 110 },
  faculty: { name: 'Faculty XI', roles: [['prof_lemma', 1], ['prof_epsilon', 1], ['prof_quiz', 1]], names: null, early: .22, side: .58, react: .18, err: .24, acc: .16, v: [15.5, 19.5], corner: .8, feint: .28, pay: 180 },
};

export const createPenalty = F => {
  const { G } = F;
  // on a phone held sideways the score strip would sit under the pause and map buttons
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '@media (max-height:430px){body.fun-penalty .sk-top,body.fun-kabaddi .sk-top{left:auto;right:calc(8px + var(--sar));transform:none}}' }));
  let K = null, B = null, ball, net, netG, netBase, netDir, aimRing, pathRing, crowd, props, S = null, O, out, lat, floor = 0, goalYaw = 0, faceOut = 0;
  const v3 = new THREE.Vector3(), tmp = new THREE.Vector3(), proj = new THREE.Vector3();
  const court = () => G.data.pitches.find(p => p.n === 'Futsal Court');
  // the goal stands on one end of the court's long side
  function frame() {
    if (O) return; const P = court().p; let L = 0, dx = 1, dz = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > L) { L = l; dx = (b[0] - a[0]) / l; dz = (b[1] - a[1]) / l; } });
    const cx = P.reduce((s, q) => s + q[0], 0) / P.length, cz = P.reduce((s, q) => s + q[1], 0) / P.length;
    out = { x: dx, z: dz }; lat = { x: out.z, z: -out.x }; O = { x: cx - dx * 8.2, z: cz - dz * 8.2 };
    floor = G.heightAt(O.x + out.x * 4, O.z + out.z * 4) + .06; goalYaw = Math.atan2(-out.x, -out.z); faceOut = Math.atan2(out.x, out.z);
  }
  const W = (s, h, d, to = new THREE.Vector3()) => to.set(O.x + lat.x * s + out.x * d, floor + h, O.z + lat.z * s + out.z * d);
  const local = (p, to) => { const x = p.x - O.x, z = p.z - O.z; return to.set(x * lat.x + z * lat.z, p.y - floor, x * out.x + z * out.z); };
  const put = (h, s, d, face) => { W(s, 0, d, tmp); K.put(h, tmp.x, floor, tmp.z, face); };
  const go = (h, s, d, speed, dt) => { W(s, 0, d, tmp); const left = K.go(h, tmp.x, tmp.z, speed, dt); h.group.position.y = floor; return left; };

  /* ---------- the goal, the net, the lines and the stands ---------- */
  function build() {
    frame(); props = K.add(new THREE.Group()); const white = K.mat('#f2f2ee', .35), steel = K.mat('#8c959b', .5), line = new THREE.MeshBasicMaterial({ color: '#eeeade', transparent: true, opacity: .85, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });
    const rod = (a, b, r, m) => { const p = W(...a), q = W(...b), len = p.distanceTo(q), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), m); c.position.copy(p).add(q).multiplyScalar(.5); c.quaternion.setFromUnitVectors(v3.set(0, 1, 0), q.sub(p).normalize()); c.castShadow = true; props.add(c); return c; };
    const hw = GW / 2;
    for (const s of [-hw, hw]) { rod([s, 0, 0], [s, GH, 0], PR, white); rod([s, GH, 0], [s, GH, -ND * .7], .03, steel); rod([s, GH, -ND * .7], [s, 0, -ND], .03, steel); rod([s, .03, 0], [s, .03, -ND], .03, steel); }
    rod([-hw - PR, GH, 0], [hw + PR, GH, 0], PR, white); rod([-hw, .03, -ND], [hw, .03, -ND], .03, steel);
    const stripe = (s0, d0, s1, d1, w = .08) => { const a = W(s0, .012, d0), b = W(s1, .012, d1), len = a.distanceTo(b), m = new THREE.Mesh(new THREE.PlaneGeometry(w, len).rotateX(-Math.PI / 2), line); m.position.copy(a).add(b).multiplyScalar(.5); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); props.add(m); };
    stripe(-7, 0, 7, 0, .1); stripe(-4.6, 0, -4.6, 3.2); stripe(4.6, 0, 4.6, 3.2); stripe(-4.6, 3.2, 4.6, 3.2);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(.16, 20).rotateX(-Math.PI / 2), line); dot.position.copy(W(0, .014, SPOT)); props.add(dot);
    // net: a grid over the back, the roof and both sides, each knot free to be pushed
    const P = [], D = [], seg = (nu, nv, f, dir) => { for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = f(i / nu, j / nv); if (i < nu) { P.push(a, f((i + 1) / nu, j / nv)); D.push(dir, dir); } if (j < nv) { P.push(a, f(i / nu, (j + 1) / nv)); D.push(dir, dir); } } };
    const back = h => -lerp(ND, ND * .7, h / GH);
    seg(30, 12, (u, v) => [lerp(-hw, hw, u), v * GH, back(v * GH)], [0, 0, -1]); seg(30, 4, (u, v) => [lerp(-hw, hw, u), GH, -v * ND * .7], [0, 1, 0]);
    for (const s of [-1, 1]) seg(7, 12, (u, v) => [s * hw, v * GH, u * back(v * GH)], [s, 0, 0]);
    netBase = P; netDir = D; netG = new THREE.BufferGeometry(); netG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P.length * 3), 3));
    net = new THREE.LineSegments(netG, new THREE.LineBasicMaterial({ color: '#e4e8e4', transparent: true, opacity: .55 })); net.frustumCulled = false; props.add(net); drawNet([]);
    // stands behind the goal line, open in the middle so the goalkeeper's view is clear
    const step = K.mat('#8a7a68', .9), places = [];
    const stand = (s0, s1, d0, rows) => { for (let r = 0; r < rows; r++) { const d = d0 - r * .75, h = .18 + r * .3, box = new THREE.Mesh(new THREE.BoxGeometry(s1 - s0, h, .75), step); box.position.copy(W((s0 + s1) / 2, h / 2 - .02, d)); box.rotation.y = faceOut; box.receiveShadow = box.castShadow = true; props.add(box); for (let s = s0 + .35; s < s1 - .2; s += .62) { if (Math.random() < .16) continue; const p = W(s + rnd(-.08, .08), h - .08, d); places.push([p.x, p.y, p.z, faceOut]); } } };
    stand(-8.6, -3.5, -1.9, 3); stand(3.5, 8.6, -1.9, 3); stand(-4.5, 4.5, -9.5, 3);
    crowd = K.crowd(places);
    const ball0 = new THREE.IcosahedronGeometry(BR, 2), col = new Float32Array(ball0.attributes.position.count * 3), ico = new THREE.IcosahedronGeometry(1, 0).attributes.position, spots = [];
    for (let i = 0; i < ico.count; i++) spots.push(new THREE.Vector3().fromBufferAttribute(ico, i).normalize());
    const pos = ball0.attributes.position; for (let i = 0; i < pos.count; i++) { v3.fromBufferAttribute(pos, i).normalize(); const dark = spots.some(q => q.distanceTo(v3) < .3); col.set(dark ? [.04, .04, .05] : [.92, .92, .9], i * 3); }
    ball0.setAttribute('color', new THREE.BufferAttribute(col, 3));
    ball = K.ball(BR, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45 }), ball0);
    const ringM = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9, side: THREE.DoubleSide, depthTest: false });
    const mkRing = c => { const g = K.add(new THREE.Group()), a = new THREE.Mesh(new THREE.RingGeometry(.2, .27, 28), ringM(c)), b = new THREE.Mesh(new THREE.CircleGeometry(.05, 12), ringM(c)); a.renderOrder = b.renderOrder = 5; g.add(a, b); return g; };
    aimRing = mkRing('#ffd23f'); pathRing = mkRing('#ff5b3a');
  }
  function drawNet(hits) {
    const a = netG.attributes.position.array;
    for (let i = 0; i < netBase.length; i++) {
      const p = netBase[i]; let k = 0; const d = netDir[i];
      for (const q of hits) { const r2 = (p[0] - q.s) ** 2 + (p[1] - q.h) ** 2 + (p[2] - q.d) ** 2; if (r2 < 1.6) k += q.amp * Math.exp(-r2 / .22) * Math.min(1, q.t / .07) * Math.exp(-Math.max(0, q.t - .07) * 2.6) * Math.cos(Math.max(0, q.t - .07) * 13); }
      const w = W(p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k, v3); a[i * 3] = w.x; a[i * 3 + 1] = w.y; a[i * 3 + 2] = w.z;
    }
    netG.attributes.position.needsUpdate = true;
  }

  // the loose ball and cones that usually lie on this court would be mistaken for the match ball
  function declutter(back) { for (const b of [...(G.props?.balls || []), ...(G.props?.boxes || [])]) { const p = b.mesh.position; if (Math.hypot(p.x - O.x, p.z - O.z) < 26) b.mesh.layers[back ? 'enable' : 'disable'](0); } }

  /* ---------- ball flight ---------- */
  // one step of the ball: gravity, air drag, the sideways pull of its spin and the bounce
  function fly(p, v, curve, dt) {
    const sp = v.length(); v.x += (curve * sp / 18 - DRAG * sp * v.x) * dt; v.y += (-G0 - DRAG * sp * v.y) * dt; v.z += -DRAG * sp * v.z * dt; p.addScaledVector(v, dt);
    if (p.y < BR) { p.y = BR; if (v.y < -1) { v.y *= -.55; v.x *= .86; v.z *= .86; } else { v.y = 0; const f = Math.max(0, 1 - 1.1 * dt); v.x *= f; v.z *= f; } }
  }
  // the kick that reaches (s, h) on the goal line at this pace with this much bend
  function solve(s, h, speed, curve) {
    const v = new THREE.Vector3(s * speed / SPOT, (h - BR) * speed / SPOT + .5 * G0 * SPOT / speed, -speed), p = new THREE.Vector3(), w = new THREE.Vector3();
    for (let n = 0; n < 7; n++) { p.set(0, BR, SPOT); w.copy(v); let t = 0; while (p.z > 0 && t < 2.5) { fly(p, w, curve, 1 / 240); t += 1 / 240; } v.x += (s - p.x) / t; v.y += (h - Math.max(BR, p.y)) / t * (h < .2 && p.y <= h ? 0 : 1); }
    return v;
  }
  // where this ball will cross the goal line
  function crossing(to) { const p = v3.copy(S.p), w = tmp.copy(S.v); let t = 0; while (p.z > .1 && t < 2) { fly(p, w, S.curve, 1 / 120); t += 1 / 120; } return to.copy(p); }

  /* ---------- the keeper ---------- */
  // a dive: the hips travel so that the outstretched hands arrive at (s, h)
  function dive(t0, s, h, dur = .46) {
    s = clamp(s, -3, 3); h = clamp(h, .15, 2.4); const side = Math.abs(s) > .55;
    let hs = 0, hh = clamp(h - 1.05, .5, 1.25), roll = 0;
    if (side) { const ax = s, ay = Math.max(.12, h - .55), l = Math.hypot(ax, ay); roll = Math.atan2(ax / l, ay / l); hs = clamp(s - ax / l * 1.15, -1.85, 1.85); hh = clamp(h - ay / l * 1.15, .34, 1.3); }
    return { t0, s: hs, h: hh, roll, dur, ts: s, th: h, side };
  }
  const q0 = new THREE.Quaternion(), qr = new THREE.Quaternion(), qy = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0), hip = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  function poseKeeper(k, D, t, dt, sway) {
    const g = k.group; if (D && t < D.t0) D = null;
    const u = D ? clamp((t - D.t0) / D.dur, 0, 1) : 0, e = 1 - (1 - u) * (1 - u), after = D ? Math.max(0, t - D.t0 - D.dur) : 0;
    const roll = D ? D.roll * ease(Math.min(1, u * 1.25)) + (D.side ? (Math.sign(D.roll) * 1.5 - D.roll) * clamp(after * 3, 0, 1) : 0) : 0;
    let hs = D ? D.s * e : sway, hh = D ? lerp(.86, D.h, e) + (D.side ? Math.sin(u * Math.PI) * .12 : 0) : .86;
    if (after) hh = Math.max(D.side ? .24 : .86, hh - G0 * after * after * .6);
    if (D) hs += Math.sign(D.s) * Math.min(.35, after * .9);
    g.rotation.set(0, faceOut, 0); g.userData.near = !D; k.setPose('idle', 0, dt);
    if (!D) { g.position.copy(W(hs, 0, .2, a)); k.stance(.13, .3, .02); }
    else {
      qy.setFromAxisAngle(Y, faceOut); qr.setFromAxisAngle(Z, -roll); g.quaternion.copy(qy).multiply(qr);
      W(hs, hh, .2, hip); g.position.copy(hip).sub(a.set(0, .9, 0).applyQuaternion(g.quaternion)); k.shade.visible = false;
      if (!D.side && hh < .86) { g.position.y = floor; k.stance((.86 - hh) * u, (.86 - hh) * u, 0); }
      else if (D.side) { g.updateMatrixWorld(true); const lead = D.roll > 0 ? 1 : -1; k.leg(-lead, g.localToWorld(a.set(-lead * .24, .42, -.28)), e); }
    }
    // arms: ready by the knees, or both stretched along the body past the head
    const L = a.set(.46, 1.05, .34), R = b.set(-.46, 1.05, .34);
    if (D) { const w = ease(Math.min(1, u * 1.5)); if (D.side || D.th > 1.3) { L.lerp(hip.set(.17, 2.12, .2), w); R.lerp(hip.set(-.17, 2.12, .2), w); } else { const y = clamp(D.th, .35, 1.2); L.lerp(hip.set(.14, y, .5), w); R.lerp(hip.set(-.14, y, .5), w); } }
    k.hands(L, R);
  }
  const PARTS = [['Bip01_L_Hand', .2], ['Bip01_R_Hand', .2], ['Bip01_L_Forearm', .1], ['Bip01_R_Forearm', .1], ['Bip01_Head', .15], ['Bip01_Spine1', .24], ['Bip01_Pelvis', .2], ['Bip01_L_Calf', .12], ['Bip01_R_Calf', .12], ['Bip01_L_Foot', .13], ['Bip01_R_Foot', .13]];
  const part = new THREE.Vector3(), seg = new THREE.Vector3(), near = new THREE.Vector3(), fore = new THREE.Vector3();
  // does the ball, moving from `was` to where it is, meet the keeper's body?
  function block(k, was) {
    k.group.updateMatrixWorld(true);
    for (const [name, r] of PARTS) {
      const n = k.bone(name); if (!n) continue; local(n.getWorldPosition(part), part);
      if (/Hand/.test(name)) { const f = k.bone(name.replace('Hand', 'Forearm')); local(f.getWorldPosition(fore), fore); part.addScaledVector(fore.sub(part), -.3); } // the palm, past the wrist
      seg.copy(S.p).sub(was); const l2 = seg.lengthSq() || 1e-6, u = clamp(near.copy(part).sub(was).dot(seg) / l2, 0, 1); near.copy(was).addScaledVector(seg, u);
      if (near.distanceTo(part) < r + BR) return { at: near.clone(), part: part.clone(), name, gap: near.distanceTo(part) };
    }
    return null;
  }

  /* ---------- a kick from start to finish ---------- */
  const mine = () => S.turn === 0;
  function score() {
    const n = S.res[0], t = S.res[1], c = a => a.filter(x => x).length;
    K.score(`${c(n)} \u2013 ${c(t)}`, `You v ${S.team.name} \u00b7 them: ${t.map(x => x ? '\u2713' : '\u2717').join(' ') || 'yet to kick'}`);
    const list = n.map(x => x ? '\u2713' : '\u2717'); while (list.length < 5) list.push('\u00b7'); K.balls(list.slice(-7));
  }
  function winner() {
    const [p, q] = S.res, x = p.filter(Boolean).length, y = q.filter(Boolean).length, n = 5;
    if (p.length <= n && q.length <= n) { if (x > y + (n - q.length)) return 0; if (y > x + (n - p.length)) return 1; if (p.length === n && q.length === n && x !== y) return x > y ? 0 : 1; return null; }
    return p.length === q.length && x !== y ? (x > y ? 0 : 1) : null;
  }
  function next() {
    const T = S.team, i = S.res[S.turn].length % 3, me = K.me; S.k++;
    Object.assign(S, { phase: mine() ? 'aim' : 'ready', t: 0, clock: 0, D: null, hits: [], curve: 0, out: null, keys: null, power: 0, charging: false, drag: null, told: false, pick: null });
    S.kicker = mine() ? me : S.them[i]; S.keeper = mine() ? S.them[(i + 1) % 3] : me; S.who = mine() ? 'You' : (T.names ? T.names[i] : S.names[i]);
    for (const h of S.them) if (h !== S.kicker && h !== S.keeper) put(h, -6.2 - S.them.indexOf(h) * .7, SPOT + 1.5, goalYaw + .5);
    for (const [j, h] of S.pals.entries()) put(h, 6.2 + j * .75, SPOT + 1.2 + j * .3, goalYaw - .5);
    if (!mine()) put(me, 0, .2, faceOut);
    for (const h of [S.kicker, S.keeper]) { h.group.userData.near = true; h.group.rotation.set(0, h === S.kicker ? goalYaw : faceOut, 0); }
    S.p.set(0, BR, SPOT); S.v.set(0, 0, 0); ball.on(true); ball.trail = false;
    // where the run-up starts gives a first hint about the side
    if (S.duel) S.from = [-.9, SPOT + 2.1];
    else if (mine()) S.from = [innerHeight > innerWidth ? -.7 : -1.15, SPOT + 1.9];
    else { pickShot(); S.from = [clamp(-S.aim.s * .55, -1.6, 1.6) + rnd(-.3, .3), SPOT + 2.3]; }
    put(S.kicker, S.from[0], S.from[1], Math.atan2(-out.x, -out.z));
    K.stick(false); score();
    if (mine()) { S.kb = { s: 0, h: 1 }; K.tip(G.isTouch ? 'Swipe towards where you want it. Flick fast = hard. Curve your swipe = curve.' : 'Arrows/WASD aim \u00b7 hold Space for power, release \u00b7 Q/E curve \u00b7 or drag with the mouse'); K.big('YOUR KICK', false, 1); }
    else { K.tip(G.isTouch ? `${S.who} kicks. Swipe to dive when the ring shows. Swipe up to jump.` : `${S.who} kicks. Hold an arrow and press Space to dive when the ring shows.`); K.big('YOU KEEP', false, 1); }
    if (S.duel) { S.in = S.saved = S.held = S.post = S.side = false; }
    camera(true);
  }
  function pickShot() {
    const T = S.team, corner = Math.random() < T.corner, side = Math.random() < .5 ? -1 : 1, v = rnd(...T.v);
    const s = corner ? side * rnd(1.6, 2.45) : rnd(-1.3, 1.3), h = corner && Math.random() < .4 ? rnd(1.2, 1.85) : rnd(.15, .9);
    S.aim = { s: s + rnd(-1, 1) * T.acc, h: Math.max(.11, h + rnd(-1, 1) * T.acc), v };
    S.curveAim = Math.random() < .3 ? rnd(-4, 4) : 0;
  }
  function camera(cut) {
    const tall = innerHeight > innerWidth;
    if (!S) return;
    let c, t, f;
    if (mine()) {
      const after = S.phase === 'flight' || S.phase === 'after';
      c = tall ? W(.1, 2.1, SPOT + (after ? 5.4 : 6), a) : W(.45, 1.75, SPOT + (after ? 4.2 : 4.9), a); t = W(after ? S.p.x * .2 : 0, after ? .85 : .75, 0, b); f = tall ? 44 : 40;
    } else { c = W(0, tall ? 3.3 : 2.55, tall ? -6 : -3.6, a); t = W(0, .75, 4, b); f = tall ? 56 : 50; }
    K.cam(c.x, c.y, c.z, t.x, t.y, t.z, 5, f); if (cut) K.cut();
  }
  function shoot(s, h, speed, curve, power) {
    if (S.phase !== 'aim') return;
    // the harder you hit it the less it goes exactly where you meant, and it lifts
    const wild = .04 + power * power * .22; s += rnd(-wild, wild); h += rnd(-wild * .5, wild * .5) + (power > .86 ? (power - .86) * rnd(0, 6) : 0);
    S.shot = { s, h: Math.max(.11, h), speed, curve }; S.phase = 'run'; S.t = 0; K.tip(''); K.meter(null); if (S.duel) { S.lead = 1.35 + S.duel.rtt(); S.duel.send('kick', { k: S.k, s: S.shot.s, h: S.shot.h, v: speed, c: curve }); } else keeperThinks();
  }
  // contact happens RUN seconds after the run-up starts
  const RUN = () => S.duel ? (mine() ? S.lead || 1.5 : 1.35) : mine() ? .95 : 1.35, SWING = .24;
  function keeperThinks() {
    const T = S.team, s = S.shot.s, h = S.shot.h;
    if (Math.random() < T.early) { // goes before the ball is kicked, on a hunch
      const side = Math.random() < T.side ? Math.sign(s) || 1 : -(Math.sign(s) || 1), mid = Math.random() < .1;
      S.D = dive(rnd(-.14, .02), mid ? 0 : side * rnd(1.4, 2.4), rnd(.3, 1.4)); S.plan = null;
    } else S.plan = { at: T.react + rnd(-.03, .06), es: rnd(-T.err, T.err), eh: rnd(-T.err, T.err) * .6 };
  }
  function strike() {
    const c = S.shot; S.curve = c.curve; S.v.copy(solve(c.s, c.h, c.speed, c.curve)); S.phase = 'flight'; S.clock = 0; S.t = 0; S.out = null; ball.trail = true; ball.spin = -18;
    K.sound.boot(clamp(c.speed / 18, .6, 1.2)); K.hit(clamp((c.speed - 10) / 16, .2, .9), W(0, .1, SPOT, a)); ball.hot = c.speed > 22 ? 1 : 0; crowd.cheer(.35);
    if (!mine()) { S.full = 0; const p = new THREE.Vector3().copy(S.p), w = S.v.clone(); while (p.z > 0 && S.full < 2) { fly(p, w, S.curve, 1 / 120); S.full += 1 / 120; } crossing(S.mark = new THREE.Vector3()); }
  }
  function result(kind, text, told) {
    if (S.out || (watching() && !told)) return; if (S.duel && !mine()) S.duel.send('res', { k: S.k, r: kind, t: text }); S.out = kind; const goal = kind === 'goal'; S.res[S.turn].push(goal); if (!goal) G.audio.meme?.(mine() ? 'ayyo' : 'laugh', { vol: .8 }); else if (mine()) G.audio.meme?.('adipoli', { chance: .5, every: 20 }); if (goal === mine()) K.slow(.5, 650);
    K.big(text, mine() ? !goal : goal, 1.7); K.voice('warden', 'Referee', kind, REF[kind]); K.sound.whistle(goal ? 2 : 1); if (goal) { crowd.cheer(2.2); K.sound.cheer(); } else if (!mine()) { crowd.cheer(1.6); K.sound.clap(); }
    S.phase = 'after'; S.t = 0; score(); pathRing.visible = false;
  }
  function physics(dt) {
    const p = S.p, v = S.v, was = a.copy(p), wx = was.x, wy = was.y, wz = was.z, hw = GW / 2;
    fly(p, v, S.curve, dt);
    // posts and crossbar
    for (const [ps, ph] of [[-hw, null], [hw, null], [null, GH]]) {
      const n = ph === null ? b.set(p.x - ps, 0, p.z) : b.set(0, p.y - ph, p.z), d = n.length();
      if (d < BR + PR && (ph === null ? p.y < GH + PR : Math.abs(p.x) < hw)) { n.multiplyScalar(1 / (d || 1)); const vn = v.dot(n); if (vn < 0) { v.addScaledVector(n, -1.7 * vn).multiplyScalar(.82); p.addScaledVector(n, BR + PR - d); S.post = true; S.curve = 0; K.sound.knock(1.6); K.hit(.6); if (!S.out) K.big('POST!', false, .7); } }
    }
    if (!S.out || S.out === 'save') {
      const hit = S.saved || watching() ? null : block(S.keeper, b.set(wx, wy, wz));
      if (hit) {
        S.saved = hit; K.hit(.7); const n = b.copy(hit.at).sub(hit.part).normalize(), sp = v.length();
        if (sp < 12 && /Spine|Forearm|Hand/.test(hit.name) && hit.gap < .22 && p.y < 1.7) { S.held = true; v.set(0, 0, 0); }
        else { const vn = v.dot(n); if (vn < 0) v.addScaledVector(n, -1.6 * vn); v.multiplyScalar(.4); v.z = Math.abs(v.z) * (/Hand/.test(hit.name) && hit.gap > .2 ? -.35 : 1) + (/Hand/.test(hit.name) && hit.gap > .2 ? 0 : 2); v.y += 1.2; p.copy(hit.at); }
        S.curve = 0; K.sound.pock(.9); K.sound.knock(.8); S.duel?.send('blk', { k: S.k, p: [p.x, p.y, p.z], v: [v.x, v.y, v.z], h: !!S.held });
      }
    }
    const goingIn = wz > -BR && p.z <= -BR, inside = Math.abs(p.x) < hw - BR && p.y < GH - BR;
    if (goingIn && !S.in) { if (inside) { S.in = true; result('goal', 'GOAL!'); } else if (S.saved) result('save', 'TIPPED AWAY!'); else result(S.post ? 'post' : p.y > GH ? 'over' : 'wide', S.post ? 'OFF THE POST!' : p.y > GH ? 'OVER THE BAR!' : 'WIDE!'); }
    if (S.in) { // caught by the net
      const back = -lerp(ND, ND * .7, clamp(p.y / GH, 0, 1)) + BR;
      if (p.z < back) { S.hits.push({ s: p.x, h: p.y, d: back - BR, t: 0, amp: clamp(-v.z * .03, .08, .5) }); p.z = back; v.z = -v.z * .06; v.x *= .15; v.y *= .25; K.sound.clap(); }
      if (Math.abs(p.x) > hw - BR) { S.hits.push({ s: Math.sign(p.x) * hw, h: p.y, d: p.z, t: 0, amp: .18 }); p.x = Math.sign(p.x) * (hw - BR); v.x *= -.1; v.z *= .5; }
      if (p.y > GH - BR) { p.y = GH - BR; v.y = -Math.abs(v.y) * .2; }
    } else if (p.z < -BR && Math.abs(p.x) > hw - .05 && Math.abs(p.x) < hw + .3 && p.y < GH && p.z > -ND && !S.side) { S.side = true; S.hits.push({ s: Math.sign(p.x) * hw, h: p.y, d: p.z, t: 0, amp: -.12 }); }
    // far enough past the line to be gone
    if (p.z < -5.2 && !S.in) { v.multiplyScalar(.9); }
  }
  function judge() {
    if (S.out) return; const p = S.p, v = S.v;
    const dead = S.held || (S.saved && (v.z > .5 && p.z > 1.2 || v.length() < .8)) || S.clock > 2.6 || (S.post && v.z > 0 && p.z > 1.5) || (Math.abs(p.x) > 7 || p.z > SPOT + 2);
    if (dead) result(S.saved ? 'save' : S.post ? 'post' : 'wide', S.saved ? (S.held ? 'CAUGHT!' : 'SAVED!') : S.post ? 'OFF THE POST!' : 'WIDE!');
  }
  function finish(w) {
    S.phase = 'done'; const x = S.res[0].filter(Boolean).length, y = S.res[1].filter(Boolean).length, won = w === 0, T = S.team, sudden = S.res[0].length > 5;
    if (won) K.best.set(K.best.get(S.mode) + 1, S.mode);
    const money = won ? T.pay : 0, wins = S.duel ? 0 : K.best.get(S.mode);
    K.finish(won ? 'You win the shootout' : `${T.name} win`, `${x} \u2013 ${y}${sudden ? ' after sudden death' : ''}.\n` + (won ? pick(['The crowd will pretend they always believed in you.', 'Put it on your CV under "Extracurricular".', 'The goalkeeper has asked for a re-evaluation.']) : pick(['The net has filed no complaint against you. It never saw you.', 'Blame the ball. Everyone does.', 'Your teammates are suddenly very busy with assignments.'])) + (wins ? `\nShootouts won here: ${wins}` : ''), money, S.duel?.buttons());
  }

  /* ---------- against a friend: the shooter sends the kick, the keeper sends the dive, every touch and the verdict ---------- */
  const watching = () => !!S?.duel && mine(), got = t => S.inbox[t]?.k === S.k ? S.inbox[t] : null;
  function theirs() {
    if (S.phase === 'ready') { const m = got('kick'); if (m) { S.shot = { s: num(m.s, -6, 6, 0), h: num(m.h, .11, 5, 1), speed: num(m.v, 10, 28, 18), curve: num(m.c, -7, 7, 0) }; S.phase = 'run'; S.t = 0; K.sound.whistle(1); K.tip(''); } return; }
    if (!mine()) return; const d = got('dive'); if (d && !S.D) S.D = dive(num(d.t, -.9, 2, 0), num(d.s, -3, 3, 0), num(d.h, 0, 2.4, 1), .4);
    const h = got('blk'); if (h && h !== S.blk && Array.isArray(h.p) && Array.isArray(h.v) && S.phase !== 'run') { S.blk = h; S.saved = { name: 'friend' }; S.held = !!h.h; S.curve = 0; S.p.set(num(h.p[0], -20, 20, 0), num(h.p[1], 0, 8, 1), num(h.p[2], -8, 20, 1)); S.v.set(num(h.v[0], -40, 40, 0), num(h.v[1], -40, 40, 0), num(h.v[2], -40, 40, 0)); K.sound.pock(.9); K.sound.knock(.8); K.hit(.5); }
    const r = got('res'); if (r && REF[r.r] && S.phase !== 'after' && S.phase !== 'run') result(r.r, String(r.t).slice(0, 24), true);
  }
  const friend = () => { const L = LOOKS[S.duel.foe.look] || LOOKS[0]; return K.man(L[0], L[1]); };
  function versus(duel, resume) {
    const pal = (S.duel = duel, friend()); Object.assign(S, { mode: 'duel', team: { ...TEAMS.alumni, name: duel.foe.name, names: [duel.foe.name, duel.foe.name, duel.foe.name], pay: 100 }, them: [pal, pal, pal], turn: duel.first === duel.me ? 0 : 1 });
    K.duel(duel); K.tag(pal, duel.foe.name); for (const t of ['kick', 'dive', 'blk', 'res']) duel.on(t, d => { if (S?.duel === duel && int(d.k, 1, 999) !== null) S.inbox[t] = d; });
    const o = resume?.snap; if (!o) return; const list = v => Array.isArray(v) ? v.slice(0, 40).map(Boolean) : []; S.res = duel.was('a') ? [list(o.a), list(o.b)] : [list(o.b), list(o.a)]; S.turn = duel.was(o.next) ? 0 : 1;
  }
  function snapshot() { if (!S?.duel || S.phase === 'done') return null; const me = S.duel.me, other = me === 'a' ? 'b' : 'a', shooter = (S.phase === 'after') !== (S.turn === 0); return { a: S.res[me === 'a' ? 0 : 1], b: S.res[me === 'a' ? 1 : 0], next: shooter ? me : other }; }
  function toComputer() {
    if (!S?.duel) return; S.duel = null; K.duel(null); K.untag(); S.mode = 'alumni'; S.team = { ...TEAMS.alumni, name: 'the computer', names: null }; S.names = S.names.map(() => 'The computer');
    if (S.phase !== 'after' && S.phase !== 'done') { S.in = S.saved = S.held = S.post = S.side = false; next(); }
  }

  /* ---------- hands on ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  // the point of the goal mouth under a spot on the screen
  function onGoal(x, y) { ray.setFromCamera(ndc.set(x * 2 - 1, 1 - y * 2), G.camera); const o = local(ray.ray.origin, a), d0 = ray.ray.direction, dd = d0.x * out.x + d0.z * out.z; if (dd > -.05) return null; const t = -o.z / dd; return { s: o.x + (d0.x * lat.x + d0.z * lat.z) * t, h: o.y + d0.y * t }; }
  // the swipe is drawn from the ball, wherever the finger starts
  function aimFrom(d) { proj.copy(W(0, BR, SPOT, a)).project(G.camera); const unit = Math.min(innerWidth, innerHeight), gain = 1.25; const q = onGoal((proj.x + 1) / 2 + d.dx * unit * gain / innerWidth, (1 - proj.y) / 2 + d.dy * unit * gain / innerHeight); if (!q) return null;
    // a finger is not a foot: a little outside the frame still counts as the corner, a lot outside is a miss
    const inS = GW / 2 - .32, inH = GH - .3, soft = (v, m) => v <= m ? v : m + Math.max(0, v - m - 1.1) * .8; return { s: Math.sign(q.s) * soft(Math.min(4.8, Math.abs(q.s)), inS), h: clamp(soft(q.h, inH), .11, 3.2) }; }
  function handlers() {
    K.on = {
      down() { if (!S) return; S.path = [[0, 0]]; },
      move(d) {
        if (!S?.path) return; S.path.push([d.dx, d.dy]);
        if (S.phase === 'aim' && d.len > .05) { S.drag = aimFrom(d); }
      },
      swipe(d) { if (S && !mine()) { const k = Math.max(.09, d.len); save(clamp(-d.dx / k * 2.35, -2.6, 2.6), d.dy / k < -.3 ? clamp(.9 - d.dy / k * 1.15, .9, 2) : d.dy / k > .45 ? .25 : .75); } },
      up(d) {
        if (!S?.path) return; const path = S.path; S.path = null; S.drag = null;
        if (S.phase === 'aim') {
          if (d.len < .08 || d.dy > -.02) return; const q = aimFrom(d); if (!q) return;
          // how far the swipe bows out to one side bends the ball that way
          let bow = 0; const l = d.len; for (const [x, y] of path) { const k = (x * d.dy - y * d.dx) / l; if (Math.abs(k) > Math.abs(bow)) bow = k; }
          const pace = d.len / Math.max(.04, d.ms / 1000), power = clamp((pace - .5) / 3.6, 0, 1), curve = Math.abs(bow) < .025 ? 0 : clamp(-bow * 55, -7, 7);
          shoot(q.s, q.h, lerp(13, 25, power), curve, power);
        } else if (!mine() && !d.swiped) save(0, .9);
      },
    };
  }
  // you dive: s is in goal space. One dive per kick
  function save(s, h) {
    if (!S || mine() || S.D || !['run', 'flight'].includes(S.phase)) return;
    const t = S.phase === 'flight' ? S.clock : S.t - RUN();
    if (t < -.9) return;
    S.D = dive(t, s, h, .4); S.duel?.send('dive', { k: S.k, t, s, h });
    // good shooters change their mind if you leave early
    if (!S.duel && S.phase === 'run' && S.t < RUN() - SWING - .05 && Math.random() < S.team.feint * 2 && Math.abs(s) > .6) { S.shot.s = -Math.sign(s) * rnd(1.4, 2.3); K.big('TOO EARLY!', true, .8); }
  }
  // screen right is -s for the keeper
  const keyDir = () => { const m = K.move(); return { s: -m.x * 2.3, h: m.y > 0 ? 1.85 : m.y < 0 ? .25 : m.x ? .8 : .9 }; };

  return {
    id: 'penalty', name: 'Penalty Shootout', sport: true, how: 'Five kicks each on the Futsal Court. Shoot, then keep goal.', color: 0x3fae5a, room: null, seated: true,
    at: () => { const P = court().p; return { x: P[0][0] - 3, z: P[0][1] - 2 }; },
    icon: () => [[new THREE.SphereGeometry(.28, 12, 9).translate(0, 1.7, 0), 0xf4f4ee], [new THREE.BoxGeometry(1.1, .07, .07).translate(0, 2.25, 0), 0xffffff], [new THREE.BoxGeometry(.07, .9, .07).translate(-.55, 1.8, 0), 0xffffff], [new THREE.BoxGeometry(.07, .9, .07).translate(.55, 1.8, 0), 0xffffff]],
    modes: [['hostel', 'Hostel juniors (easy)'], ['alumni', 'Alumni XI (medium)'], ['faculty', 'Faculty XI (hard)']],
    online: [['5', 'Five kicks each', 'One shoots while the other keeps, then swap. Sudden death if level.']], snapshot, toComputer,
    start(mode = 'hostel', duel, resume) {
      K ??= createKit(F, 'penalty'); if (!B) { build(); B = true; } K.open(); declutter(false); crowd.show(true); props.visible = true;
      const team = TEAMS[mode] || TEAMS.hostel, names = G.ring?.NAMES || ['Prof. Epsilon', 'Dr. Lemma', 'Prof. Quiz'];
      S = { mode: TEAMS[mode] ? mode : 'hostel', team, names: [names[2], names[0], names[5] || names[1]], res: [[], []], turn: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), them: team.roles.map(([r, n]) => K.man(r, n)), pals: [K.man('student_m', 21), K.man('student_f', 22), K.man('student_m', 23)] };
      S.k = 0; S.inbox = {}; if (duel) versus(duel, resume); handlers(); next(); K.voice('warden', 'Referee', 'start', REF.start);
    },
    stop() {
      if (!K) return; const g = K.me.group; g.rotation.set(0, g.rotation.y, 0); g.quaternion.setFromEuler(g.rotation); g.userData.near = true;
      for (const h of [...(S?.them || []), ...(S?.pals || [])]) h.group.rotation.set(0, 0, 0);
      S = null; K.close(); declutter(true); g.rotation.set(0, G.player.heading, 0);
    },
    key(code) {
      if (!S) return;
      if (code === 'Space') { if (S.phase === 'aim') { S.charging = true; S.power = 0; S.pdir = 1; } else if (!mine()) { const d = keyDir(); save(d.s, d.h); } }
    },
    keyup(code) {
      if (!S || code !== 'Space' || !S.charging) return; S.charging = false;
      const curve = (K.held('KeyQ') ? -5.5 : 0) + (K.held('KeyE') ? 5.5 : 0), p = S.power;
      shoot(S.kb.s, S.kb.h, lerp(13, 25, p), curve, p);
    },
    update(dt) {
      if (!S) return; K.tick(dt); crowd.update(dt);
      if (S.duel) theirs();
      const slow = S.duel ? (S.phase === 'flight' ? .68 : 1) : !mine() && S.phase === 'flight' ? (S.mode === 'hostel' ? .46 : S.mode === 'alumni' ? .52 : .58) : 1, t0 = S.t; S.t += dt * slow;
      const k = S.kicker, keep = S.keeper;
      for (const h of [...S.them, ...S.pals]) if (h !== k && h !== keep) h.setPose(S.phase === 'after' && (S.out === 'goal') === (S.pals.includes(h) === (S.turn === 0)) ? 'cheer' : 'idle', 0, dt);
      // the kicker
      if (S.phase === 'aim' || S.phase === 'ready') {
        k.group.rotation.set(0, goalYaw, 0); k.setPose('idle', 0, dt);
        if (S.phase === 'ready' && !S.duel && S.t > 1.5) { S.shot = { s: S.aim.s, h: S.aim.h, speed: S.aim.v, curve: S.curveAim }; S.phase = 'run'; S.t = 0; K.sound.whistle(1); }
      }
      const plant = [-.3, SPOT + .16];
      if (S.phase === 'run' || S.phase === 'flight' || S.phase === 'after') {
        const tc = S.phase === 'run' ? S.t - RUN() : S.phase === 'flight' ? S.clock : S.clock + S.t; // seconds from contact
        if (tc < -SWING) { const left = Math.hypot(S.from[0] - plant[0], S.from[1] - plant[1]), need = Math.max(.5, -tc - SWING + .001); W(plant[0], 0, plant[1], tmp); const d = Math.hypot(k.group.position.x - tmp.x, k.group.position.z - tmp.z); go(k, plant[0], plant[1], Math.min(6, d / need * 1.02 || left), dt); }
        else {
          // the body opens towards the side he means to hit: the keeper's clue
          const lean = mine() ? 0 : clamp(S.shot.s / 2.4, -1, 1) * .42;
          put(k, plant[0], plant[1], goalYaw - lean * ease(clamp((tc + SWING) / SWING, 0, 1)));
          k.setPose('idle', 0, dt);
          const u = tc < 0 ? (tc + SWING) / SWING : 1, after = clamp(tc / .3, 0, 1), back = clamp((tc - .42) / .3, 0, 1);
          k.stance(.07 * (1 - back), tc < 0 ? .22 : .22 - after * .2, 0);
          // the right foot: up and back, down through the ball, then on after it
          const fs = tc < 0 ? lerp(-.1, -.02, ease(u)) : lerp(-.02, .12, ease(after));
          const fd = tc < 0 ? (u < .45 ? lerp(SPOT + .25, SPOT + .72, ease(u / .45)) : lerp(SPOT + .72, SPOT + .15, ((u - .45) / .55) ** 2)) : lerp(SPOT + .15, SPOT - .55, ease(after));
          const fh = tc < 0 ? (u < .45 ? lerp(.12, .52, ease(u / .45)) : lerp(.52, .13, (u - .45) / .55)) : lerp(.13, .6, ease(after));
          if (back < 1) k.leg(-1, W(fs, fh, fd, a), 1 - ease(back));
          const armW = 1 - back; if (armW > 0) k.hands(a.set(.5 * armW + .25 * back, 1.15 * armW + .85 * back, .28 * armW), b.set(-.55 * armW - .25 * back, 1 * armW + .85 * back, -.2 * armW));
        }
      }
      if (S.phase === 'run' && S.t >= RUN()) strike();
      if (S.phase === 'flight' || S.phase === 'after') {
        const n = 6, h = dt * slow / n; if (S.phase === 'flight') S.clock += dt * slow;
        for (let i = 0; i < n; i++) { if (!S.held) physics(h); }
        if (S.held) { const l = keep.bone('Bip01_L_Hand'), r = keep.bone('Bip01_R_Hand'); l.getWorldPosition(tmp); r.getWorldPosition(v3); local(tmp.add(v3).multiplyScalar(.5), S.p); S.p.y = Math.max(BR, S.p.y); }
        for (const q of S.hits) q.t += dt;
      }
      // the keeper: a clever one waits, then goes where the ball is heading
      if (mine() && S.plan && S.phase === 'flight' && !S.D && S.clock >= S.plan.at) { const c = crossing(new THREE.Vector3()); S.D = dive(S.clock, c.x + S.plan.es, c.y + S.plan.eh, .42); }
      const clock = S.phase === 'run' ? S.t - RUN() : S.phase === 'flight' ? S.clock : S.phase === 'after' ? S.clock + S.t : -9;
      poseKeeper(keep, S.D, clock, dt, S.D ? 0 : Math.sin(performance.now() / 420) * (S.phase === 'aim' ? .28 : .1));
      drawNet(S.hits);
      // aiming by keys
      if (S.phase === 'aim') {
        const m = K.move(); S.kb.s = clamp(S.kb.s + m.x * 3 * dt, -3.3, 3.3); S.kb.h = clamp(S.kb.h + m.y * 1.8 * dt, .11, 2.6);
        if (S.charging) { S.power = Math.min(1, S.power + dt * .85); K.meter(S.power, .6, .1); }
      }
      // the yellow ring is your aim, the red one is where their shot is going (it shows late)
      const aim = S.phase === 'aim' ? (S.drag || (!G.isTouch ? S.kb : null)) : null; aimRing.visible = !!aim; if (aim) { aimRing.position.copy(W(aim.s, aim.h, .02, a)); aimRing.rotation.y = faceOut; }
      const show = !mine() && S.phase === 'flight' && S.clock > S.full * .2; pathRing.visible = show;
      if (show) { pathRing.position.copy(W(S.mark.x, Math.max(.15, S.mark.y), .1, a)); pathRing.rotation.y = faceOut; pathRing.scale.setScalar(1 + Math.max(0, 1 - S.clock / S.full) * 1.6); if (!S.told) { S.told = true; K.sound.good(2); } }
      ball.p.copy(W(S.p.x, S.p.y, S.p.z, a)); ball.spin = S.v.lengthSq() > 1 ? -14 : 0; ball.draw(floor, dt * slow);
      if (S.phase === 'flight') judge();
      if (S.phase === 'after' && S.t > 2.2) { const w = winner(); if (w !== null) return finish(w); S.turn ^= 1; if (S.turn === 0 && S.res[0].length >= 5 && !S.sudden) { S.sudden = true; G.ui.toast('Sudden death. One miss can end it.'); } S.in = S.saved = S.held = S.post = S.side = false; next(); return; }
      camera(false);
      K.syncMe();
    },
    eye(cam) { K?.eye(cam); },
    // for tests
    shoot, save, get state() { return S && { k: S.k, phase: S.phase, t: S.t, turn: S.turn, res: S.res, out: S.out, clock: S.clock, mark: S.mark, D: S.D, p: S.p, saved: S.saved && S.saved.name, hits: S.hits.map(q => q.amp) }; },
  };
};
