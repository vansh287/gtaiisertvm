// Kabaddi on the Kabaddi Court: four raids each. You raid (touch and get home on one breath), then you defend the corner.
// Court space: a across (screen right), d along; the mid line is d = 0, your half is d < 0.
import * as THREE from 'three';
import { createKit, clamp, lerp, rnd, pick, ease } from './sportkit.js';
import { num, int } from './duel.js';
import { LOOKS } from './net.js';

const HW = 5, PW = 4, HL = 6.5, BAULK = 3.75, BONUS = 4.75, SQUAD = 5, RAIDS = 4, BREATH = 20, THEIR_BREATH = 16;
const line = (say, rom, en) => ({ say, rom, en, lang: 'hi-IN' });
const CHANT = line('कबड्डी कबड्डी कबड्डी कबड्डी', 'Kabaddi kabaddi kabaddi', 'keep breathing out, do not stop');
const REF = {
  start: [line('चार चार रेड। कपड़े फटें तो अपनी ज़िम्मेदारी।', 'Chaar chaar raid. Kapde phatein toh apni zimmedari.', 'Four raids each. Torn clothes are your own problem.'), line('पैर पकड़ना allowed है, बाल नहीं।', 'Pair pakadna allowed hai, baal nahi.', 'Ankles are allowed. Hair is not.')],
  points: [line('पॉइंट! घर वापसी मुबारक।', 'Point! Ghar wapsi mubarak.', 'Point! Welcome home.'), line('छू के भाग गया, एकदम उधार वाले दोस्त जैसा।', 'Chhoo ke bhaag gaya, udhaar wale dost jaisa.', 'Touched and ran, like a friend who borrowed money.'), line('वाह! इतनी तेज़ तो mess की लाइन में भी नहीं दौड़ते।', 'Wah! Itna tez toh mess ki line mein bhi nahi daudte.', 'Wow! Faster than the sprint to the mess queue.')],
  caught: [line('पकड़ा गया! सांस भी गई, इज़्ज़त भी।', 'Pakda gaya! Saans bhi gayi, izzat bhi.', 'Caught! Lost the breath and the dignity.'), line('अब लेटे रहो, आराम भी ज़रूरी है।', 'Ab lete raho, aaram bhi zaroori hai.', 'Stay lying down. Rest is important.')],
  breath: [line('सांस खत्म! फेफड़े ने इस्तीफ़ा दे दिया।', 'Saans khatam! Phephde ne isteefa de diya.', 'Out of breath! Your lungs have resigned.')],
  empty: [line('खाली रेड। घूमने गए थे क्या?', 'Khaali raid. Ghoomne gaye the kya?', 'Empty raid. Were you sightseeing?')],
  nobaulk: [line('बॉल्क लाइन भी पार नहीं? आउट!', 'Baulk line bhi paar nahi? Out!', 'Did not even cross the baulk line? Out!')],
  tackle: [line('सुपर पकड़! छोड़ना मत कभी।', 'Super pakad! Chhodna mat kabhi.', 'What a grip! Never let go.'), line('धर लिया! जैसे प्रॉक्सी पकड़ी जाती है।', 'Dhar liya! Jaise proxy pakdi jaati hai.', 'Got him, like a caught proxy attendance.')],
  escaped: [line('निकल गया! साबुन लगा के आया था।', 'Nikal gaya! Sabun laga ke aaya tha.', 'Slipped away! He came covered in soap.')],
  allout: [line('ऑल आउट! पूरी टीम बाहर, जैसे बंक के बाद क्लास।', 'All out! Poori team bahar, jaise bunk ke baad class.', 'All out! The whole team gone, like a class after a bunk.')],
};
const TEAMS = {
  hostel: { name: 'Hostel juniors', roles: [['student_m', 41], ['student_m', 42], ['student_m', 43], ['student_m', 44], ['student_m', 45], ['student_m', 46]], run: 3.1, dash: 4.6, keep: 2.1, attack: .35, tele: .48, back: .62, pounce: .25, grip: .1, hold: .25, home: .8, lead: .05, dodge: 1.0, feint: .25, pay: 60 },
  alumni: { name: 'Alumni XI', roles: [['senior', 2], ['roomie', 3], ['student_m', 51], ['auto', 1], ['student_m', 52], ['roomie', 6]], run: 3.45, dash: 5.3, keep: 2.0, attack: .8, tele: .33, back: .46, pounce: .75, grip: .15, hold: .39, home: .98, lead: .28, dodge: 1.25, feint: .5, pay: 120 },
  faculty: { name: 'Faculty XI', roles: [['prof_lemma', 1], ['prof_epsilon', 1], ['prof_trivial', 1], ['prof_infinity', 1], ['prof_curve', 1], ['prof_deadline', 1]], run: 3.7, dash: 5.8, keep: 1.9, attack: 1.15, tele: .25, back: .32, pounce: 1, grip: .2, hold: .42, home: 1.15, lead: .42, dodge: 1.45, feint: .7, pay: 200 },
};
const MODES_ON = ['free', 'tele', 'dive', 'down', 'hold', 'touch', 'held', 'dodge']; // what travels between two phones
const SLOT = [[-3.3, 3.5], [-1.9, 4.6], [0, 5.2], [1.9, 4.6], [3.3, 3.5]]; // the chain, corners forward (their half; mirrored for yours)

export const createKabaddi = F => {
  const { G, el } = F;
  let K = null, built = false, mats, rings, marker, crowd, S = null, C, fwd, right, btnA, btnB, btnC, breathBar, breathFill;
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RIGHT = new THREE.Vector3(1, 0, 0);
  const court = () => G.data.pitches.find(p => p.n === 'Kabaddi Court');
  function frame() {
    if (C) return; const P = court().p; let L = 0, x = 0, z = 1; P.forEach((a, i) => { const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > L) { L = l; x = (b[0] - a[0]) / l; z = (b[1] - a[1]) / l; } });
    C = { x: P.reduce((s, q) => s + q[0], 0) / P.length, z: P.reduce((s, q) => s + q[1], 0) / P.length }; fwd = { x, z }; right = { x: -z, z: x };
  }
  const wx = (a, d) => C.x + right.x * a + fwd.x * d, wz = (a, d) => C.z + right.z * a + fwd.z * d, floor = (a, d) => G.heightAt(wx(a, d), wz(a, d)) + .08;
  const W = (a, y, d, to = new THREE.Vector3()) => to.set(wx(a, d), floor(a, d) + y, wz(a, d));
  const toCourt = p => { const x = p.x - C.x, z = p.z - C.z; return [x * right.x + z * right.z, x * fwd.x + z * fwd.z]; };
  // heading (world yaw) for a direction given in court space
  const yawOf = (da, dd) => Math.atan2(right.x * da + fwd.x * dd, right.z * da + fwd.z * dd);

  function build() {
    frame(); mats = K.add(new THREE.Group());
    const tex = K.sign(10, 13, (g, w, h) => {
      const px = a => (a + HW) / (2 * HW) * w, py = d => (HL - d) / (2 * HL) * h;
      g.fillStyle = '#1f5f8b'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9622f'; g.fillRect(px(-PW), 0, px(PW) - px(-PW), h);
      for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,235,200'},${Math.random() * .08})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 8, 2 + Math.random() * 5); }
      g.strokeStyle = '#f7f1df'; g.lineWidth = w * .009; g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
      const L = (a0, d0, a1, d1) => { g.beginPath(); g.moveTo(px(a0), py(d0)); g.lineTo(px(a1), py(d1)); g.stroke(); };
      for (const a of [-PW, PW]) L(a, -HL, a, HL); g.lineWidth = w * .016; L(-HW, 0, HW, 0); g.lineWidth = w * .009;
      for (const s of [-1, 1]) { L(-PW, s * BAULK, PW, s * BAULK); g.setLineDash([w * .02, w * .015]); L(-PW, s * BONUS, PW, s * BONUS); g.setLineDash([]); }
      g.fillStyle = '#f7f1df'; g.font = `700 ${w * .032}px sans-serif`; g.textAlign = 'left'; for (const s of [-1, 1]) { g.fillText('BAULK', px(-PW) + 8, py(s * BAULK) - 6); g.fillText('BONUS', px(-PW) + 8, py(s * BONUS) - 6); }
    }, 640);
    tex.side = THREE.FrontSide; tex.polygonOffset = true; tex.polygonOffsetFactor = -6; tex.polygonOffsetUnits = -6; tex.roughness = .92;
    const n = 24, m = 30, P = [], U = [], I = [];
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / m, a = lerp(-HW, HW, u), d = lerp(HL, -HL, v); P.push(wx(a, d), floor(a, d) - .012, wz(a, d)); U.push(u, 1 - v); if (i < n && j < m) { const k = j * (n + 1) + i; I.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals();
    if (geo.attributes.normal.getY(0) < 0) { geo.setIndex(I.map((x, i) => I[i - i % 3 + [0, 2, 1][i % 3]])); geo.computeVertexNormals(); }
    const mat = new THREE.Mesh(geo, tex); mat.receiveShadow = true; mats.add(mat);
    // a ring under every player tells the teams apart
    const rg = new THREE.RingGeometry(.34, .46, 24).rotateX(-Math.PI / 2);
    rings = Array.from({ length: 2 * SQUAD + 2 }, () => { const r = K.add(new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10 }))); return r; });
    marker = K.add(new THREE.Mesh(new THREE.ConeGeometry(.14, .28, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffffff' })));
    const places = []; for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let d = -5; d <= 7; d += .8) { if (Math.random() < .3) continue; const a = s * (8.3 + r * .9), p = W(a, -.06, d + rnd(-.15, .15)); places.push([p.x, p.y, p.z, yawOf(-s, 0)]); }
    crowd = K.crowd(places);
    btnA = K.button('TOUCH', () => { }, 'main'); btnB = K.button('TOE', () => { }); btnC = K.button('DASH', () => { });
    for (const [b, n] of [[btnA, 0], [btnB, 1], [btnC, 2]]) { b.style.touchAction = 'none'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); n === 2 ? dash() : act(n); }); }
    breathBar = el('div', 'kb-breath', K.root); el('span', '', breathBar, 'BREATH'); breathFill = el('b', '', el('i', '', breathBar));
    document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '.kb-breath{position:absolute;left:50%;bottom:calc(84px + var(--sab));transform:translateX(-50%);width:min(300px,42vw);display:flex;gap:7px;align-items:center;font-size:11px;font-weight:800;text-shadow:0 1px 3px #000}.kb-breath i{flex:1;height:14px;border-radius:7px;background:#0b1216d8;border:2px solid #f6e7c8;overflow:hidden}.kb-breath b{display:block;height:100%;background:#5fd0e0}@media (orientation:portrait){.kb-breath{bottom:calc(226px + var(--sab));width:74vw}}' }));
  }
  const showBtns = (a, b) => { btnA.style.display = a ? '' : 'none'; btnB.style.display = btnC.style.display = b ? '' : 'none'; if (a) btnA.textContent = a; if (b) btnB.textContent = b; };

  /* ---------- players ---------- */
  const mk = (h, team) => ({ h, team, a: 0, d: 0, va: 0, vd: 0, face: team ? Math.PI : 0, mode: 'free', t: 0, tagged: false, out: false, to: null, cool: 0 });
  // face is kept in court space (0 looks towards their end) so the maths stays simple
  const faceTo = (p, da, dd, dt, rate = 11) => { if (Math.abs(da) + Math.abs(dd) < 1e-4) return; const want = Math.atan2(da, dd); p.face += Math.atan2(Math.sin(want - p.face), Math.cos(want - p.face)) * Math.min(1, dt * rate); };
  function place(p) { const g = p.h.group; g.position.set(wx(p.a, p.d), floor(p.a, p.d), wz(p.a, p.d)); g.rotation.set(0, yawOf(Math.sin(p.face), Math.cos(p.face)), 0); g.userData.near = true; }
  // steer by velocity and pick the gait that matches it, so feet never slide
  function drive(p, va, vd, dt, look) {
    const k = Math.min(1, dt * 9); p.va += (va - p.va) * k; p.vd += (vd - p.vd) * k; p.a = clamp(p.a + p.va * dt, -7, 7); p.d = clamp(p.d + p.vd * dt, -8, 8);
    const sp = Math.hypot(p.va, p.vd);
    if (look && sp < 2.4) faceTo(p, look.a - p.a, look.d - p.d, dt); else if (sp > .25) faceTo(p, p.va, p.vd, dt); else if (look) faceTo(p, look.a - p.a, look.d - p.d, dt);
    const back = p.va * Math.sin(p.face) + p.vd * Math.cos(p.face) < -.2; place(p);
    p.h.setPose(sp > 3.1 && !back ? 'run' : sp > .2 ? 'walk' : 'idle', back ? -sp : sp, dt);
  }
  const goto = (p, a, d, speed, dt, look) => { const da = a - p.a, dd = d - p.d, l = Math.hypot(da, dd), s = l < .08 ? 0 : Math.min(speed, l * 4); drive(p, da / (l || 1) * s, dd / (l || 1) * s, dt, look); };
  // the whole body tipped over about the hips: dives, ankle holds and being dragged
  function lay(p, hipY, pitch, roll = 0) {
    const g = p.h.group; g.userData.near = false; g.rotation.set(0, yawOf(Math.sin(p.face), Math.cos(p.face)), 0); p.h.setPose('idle', 0, .016);
    q1.setFromAxisAngle(UP, g.rotation.y).multiply(q2.setFromAxisAngle(RIGHT, pitch)); if (roll) q1.multiply(q2.setFromAxisAngle(v3.set(0, 0, 1), roll)); g.quaternion.copy(q1);
    W(p.a, hipY, p.d, v1); g.position.copy(v1).sub(v2.set(0, .9, 0).applyQuaternion(q1)); p.h.shade.visible = false;
  }
  const boneAt = (p, name, to = new THREE.Vector3()) => p.h.bone(name).getWorldPosition(to);
  // both hands onto something (a world point)
  function clutch(p, at, spread = .14) { const g = p.h.group; g.updateMatrixWorld(true); const l = g.worldToLocal(at.clone()), r = l.clone(); l.x += spread; r.x -= spread; p.h.hands(l, r); }
  const down = (p, va, vd, secs = .5, up = 1) => { if (p.h.down) return; p.mode = 'down'; p.t = 0; place(p); p.h.group.updateMatrixWorld(true); const x = right.x * va + fwd.x * vd, z = right.z * va + fwd.z * vd; p.h.knock(x, up, z, [0, 0, 0], secs); K.sound.knock(1.3); };
  // returns true while the player is on the floor
  function fallen(p, dt) { if (p.mode !== 'down') return false; p.h.setPose('idle', 0, dt); if (!p.h.down) { [p.a, p.d] = toCourt(p.h.group.position); const y = p.h.group.rotation.y; p.face = Math.atan2(Math.sin(y) * right.x + Math.cos(y) * right.z, Math.sin(y) * fwd.x + Math.cos(y) * fwd.z); p.va = p.vd = 0; p.mode = 'free'; p.cool = .7; } return true; }

  /* ---------- raids ---------- */
  const yours = () => (S.raid % 2 === 0) === S.first;
  function hud() {
    K.score(`${S.score[0]} \u2013 ${S.score[1]}`, `Raid ${Math.floor(S.raid / 2) + 1} of ${RAIDS} \u00b7 on court: you ${S.alive[0]}, ${S.team.name} ${S.alive[1]}`);
    const list = S.log.slice(); while (list.length < RAIDS) list.push('\u00b7'); K.balls(list);
  }
  function begin() {
    const you = yours(), side = you ? 1 : -1; S.phase = 'intro'; S.inbox = {}; S.told = S.taps = 0; S.hist = []; if (S.duel) { S.foes[0] = you ? S.spare : S.pal; S.foes[1] = you ? S.pal : S.spare; } S.t = 0; S.holders = []; S.tags = []; S.bonus = S.baulk = S.started = false; S.breath = you ? BREATH : THEIR_BREATH; S.chant = 0; S.grip = .5; S.type = null; S.taps = 0; S.dashCool = 0; S.dodged = false; S.me.dash = 0; S.ai = { t: 0, mode: 'probe', target: null, cool: 1.2, lunge: null, touched: 0, dir: 1 };
    const me = S.me, their = S.foes[0];
    for (const p of [...S.mates, ...S.foes, me]) { p.h.reset(); p.mode = 'free'; p.t = 0; p.tagged = false; p.cool = 0; p.va = p.vd = 0; p.lunge = null; }
    const defs = you ? S.foes.slice(1) : [me, ...S.mates], n = S.alive[you ? 1 : 0];
    // the corner you hold is the first slot; players who are out wait by the side
    defs.forEach((p, i) => { p.out = i >= n; p.slot = SLOT[[0, 4, 1, 3, 2][i]]; if (p.out) { p.a = (you ? 1 : -1) * 6.2; p.d = side * (1.2 + i * .9); p.face = you ? -Math.PI / 2 : Math.PI / 2; } else { p.a = p.slot[0]; p.d = side * p.slot[1]; p.face = you ? Math.PI : 0; } place(p); });
    // the other team waits at the side
    const waiting = you ? S.mates : S.foes.slice(1), here = you ? S.alive[0] - 1 : S.alive[1]; waiting.forEach((p, i) => { p.out = i >= here; p.a = (you ? -1 : 1) * 6.2; p.d = -side * (1.2 + i * .9); p.face = you ? Math.PI / 2 : -Math.PI / 2; place(p); });
    if (you) { their.out = true; their.a = 6.2; their.d = 6; their.face = -Math.PI / 2; place(their); } // their raider rests by the side line
    S.raider = you ? me : their; const r = S.raider; r.out = false; r.a = 0; r.d = you ? -1.2 : 1.2; r.face = you ? 0 : Math.PI; place(r);
    S.defs = defs.filter(p => !p.out);
    hud(); K.meter(null); showBtns(null, null); breathBar.style.display = 'none'; K.stick(true); if (S.duel) for (const p of [S.foes[0], S.foes[1]]) p.h.group.visible = true;
    K.big(you ? 'YOUR RAID' : 'DEFEND!', false, 1.4);
    K.tip(you ? (G.isTouch ? 'Cross the line, TOUCH or TOE a defender, run home before your breath ends. Swipe: dash.' : 'WASD move \u00b7 Shift dash \u00b7 Space hand touch \u00b7 E toe touch \u00b7 get home before your breath ends') : (G.isTouch ? 'You are the corner. When his ring turns GREEN: GRAB, or ANKLE from further out.' : 'WASD move \u00b7 when his ring turns GREEN: Space grab, E ankle hold (longer reach)'));
    camera(true);
  }
  function end(kind, big, bad) {
    if (S.phase === 'end') return; if (S.duel && yours()) S.duel.send('end', { r: S.raid, k: kind, tg: S.tags.map(p => S.defs.indexOf(p)), bo: !!S.bonus }); S.phase = 'end'; S.t = 0; S.kind = kind; const you = yours(), att = you ? 0 : 1, def = 1 - att; let pts = 0; if (kind === 'caught' || (kind === 'points' && you)) K.slow(.5, 550);
    if (kind === 'points' || kind === 'empty') {
      const out = S.tags.length; pts = out + (S.bonus ? 1 : 0); S.score[att] += pts; S.alive[def] = Math.max(0, S.alive[def] - out); S.alive[att] = Math.min(SQUAD, S.alive[att] + out);
      if (you) S.log.push(String(pts));
    } else { // the raider is caught, out of breath or never reached the baulk line
      pts = kind === 'caught' && S.alive[def] <= 3 ? 2 : 1; S.score[def] += pts; S.alive[att] = Math.max(0, S.alive[att] - 1); S.alive[def] = Math.min(SQUAD, S.alive[def] + 1);
      if (you) S.log.push('\u2717'); if (pts === 2) big = 'SUPER TACKLE! +2';
    }
    K.big(big, bad, 1.8); K.tip(''); K.meter(null); showBtns(null, null); breathBar.style.display = 'none'; K.stick(false);
    const all = [0, 1].find(t => S.alive[t] <= 0);
    if (all !== undefined) { S.score[1 - all] += 2; S.alive[all] = SQUAD; K.voice('warden', 'Referee', 'allout', REF.allout); G.ui.toast(`All out! +2 to ${all ? 'you' : S.team.name}`); }
    else { const key = kind === 'caught' ? (you ? 'caught' : 'tackle') : kind === 'points' && !you ? 'escaped' : kind; if (kind === 'caught') G.audio.meme?.(you ? 'boing' : 'boom', { chance: .7, every: 20 }); K.voice('warden', 'Referee', key, REF[key] || REF.points); }
    K.sound.whistle(1); if ((kind === 'points' && you) || (kind !== 'points' && !you && kind !== 'empty')) { crowd.cheer(2.4); K.sound.cheer(); } else { crowd.cheer(.8); K.sound.clap(); }
    hud();
  }
  function finish() {
    S.phase = 'done'; const [a, b] = S.score, won = a > b, T = S.team; if (won && !S.duel) K.best.set(K.best.get(S.mode) + 1, S.mode);
    const wins = S.duel ? 0 : K.best.get(S.mode);
    K.finish(won ? 'Your team wins' : a === b ? 'A draw' : `${T.name} win`, `${a} \u2013 ${b}\n` + (won ? pick(['The mess will serve you an extra spoon of payasam. Possibly.', 'Your knees will send the invoice tomorrow.', 'You are now legally a "sports person" for your resume.']) : a === b ? 'Both teams will claim victory in the hostel group.' : pick(['Good news: the mat was soft. Bad news: not that soft.', 'They held your ankle and also your self esteem.', 'Breathing is free. You still ran out.'])) + (wins ? `\nMatches won here: ${wins}` : ''), won ? T.pay : a === b ? 30 : 0, S.duel?.buttons());
  }

  /* ---------- your moves ---------- */
  function dash(da, dd) {
    if (!S || S.phase !== 'raid') return; const me = S.me; if (me.mode !== 'free' || S.dashCool > 0) return; if (da === undefined) { const m = K.move(); da = m.x; dd = m.y; } const l = Math.hypot(da, dd); if (l < .2) { da = 0; dd = yours() ? -1 : 1; } else { da /= l; dd /= l; }
    me.dash = .26; me.dda = da; me.ddd = dd; S.dashCool = 1.7; K.sound.boot(.35); K.hit(.1); if (!yours()) return;
    // a defender who has already left the floor misses you
    for (const p of S.defs) if (p.mode === 'dive' && !p.beaten && Math.hypot(p.a - me.a, p.d - me.d) < 2.6) { p.beaten = true; if (!S.dodged) { S.dodged = true; K.big('DODGED!', false, .6); crowd.cheer(.6); } }
  }
  // your own running: quick off the mark, with the dash on top
  function run(me, mv, sp, dt, look) { S.dashCool -= dt; if (me.dash > 0) { me.dash -= dt; me.va = me.dda * 7.4; me.vd = me.ddd * 7.4; drive(me, me.va, me.vd, dt, null); return; } const l = Math.max(1, Math.hypot(mv.x, mv.y)); drive(me, mv.x / l * sp, mv.y / l * sp, dt, look); }
  function act(n) {
    if (!S) return;
    if (S.phase === 'hold') { S.taps++; const you = yours(); if (S.duel && !you) { S.duel.fast('tap', { r: S.raid, c: S.taps }); K.sound.pock(.25); K.hit(.12); return; } S.grip = clamp(S.grip + (you ? .075 : .06), 0, 1); K.sound.pock(.25); K.hit(.12); return; }
    if (S.phase !== 'raid') return; const me = S.me; if (me.mode !== 'free') return;
    if (yours()) { // hand touch or toe touch at whoever is nearest in front
      const reach = n ? 2.15 : 1.75; let best = null, bd = 1e9; for (const p of S.defs) { if (p.mode === 'down') continue; const l = Math.hypot(p.a - me.a, p.d - me.d), ang = Math.abs(Math.atan2(Math.sin(Math.atan2(p.a - me.a, p.d - me.d) - me.face), Math.cos(Math.atan2(p.a - me.a, p.d - me.d) - me.face))), k = l + ang * .5; if (k < bd) { bd = k; best = p; } }
      const l = best ? Math.hypot(best.a - me.a, best.d - me.d) : 9, da = best && l < 3.2 ? (best.a - me.a) / l : Math.sin(me.face), dd = best && l < 3.2 ? (best.d - me.d) / l : Math.cos(me.face);
      me.mode = 'touch'; me.t = 0; me.lunge = { kind: n ? 'toe' : 'hand', target: l < 3.2 ? best : null, da, dd, step: clamp(l - (n ? 1.1 : .95), 0, reach - (n ? 1.1 : .95)), done: false, dur: n ? .72 : .52, hit: n ? .3 : .22 }; me.face = Math.atan2(da, dd); K.sound.boot(.25); S.duel?.send('touch', { r: S.raid, k: n, i: S.defs.indexOf(me.lunge.target), da, dd, st: me.lunge.step });
    } else { // tackle: dive for the ankle or grab him round the waist
      const r = S.raider, l = Math.hypot(r.a - me.a, r.d - me.d) || 1; me.mode = 'dive'; me.t = 0; me.lunge = { kind: n ? 'ankle' : 'waist', da: (r.a - me.a) / l, dd: (r.d - me.d) / l, from: l, dur: n ? .42 : .34, speed: clamp(l / (n ? .42 : .34), 2.5, n ? 5.6 : 4.6), done: false }; me.face = Math.atan2(me.lunge.da, me.lunge.dd); K.sound.boot(.4); S.duel?.send('tackle', { r: S.raid, k: n, da: me.lunge.da, dd: me.lunge.dd, v: me.lunge.speed });
    }
  }
  const touching = (limbAt, p) => { p.h.group.updateMatrixWorld(true); let best = 1e9; for (const n of ['Bip01_Spine1', 'Bip01_Pelvis', 'Bip01_Head', 'Bip01_L_Calf', 'Bip01_R_Calf', 'Bip01_L_Hand', 'Bip01_R_Hand', 'Bip01_L_Foot', 'Bip01_R_Foot', 'Bip01_L_Forearm', 'Bip01_R_Forearm']) best = Math.min(best, boneAt(p, n, v3).distanceTo(limbAt)); return best; };
  // a hand or toe touch in progress, for either raider
  function touchPose(p, dt) {
    const L = p.lunge, T = L.target; p.t += dt; const u = p.t < L.hit ? ease(p.t / L.hit) : 1 - ease(clamp((p.t - L.hit) / (L.dur - L.hit), 0, 1));
    const stepK = p.t < L.hit ? dt / L.hit : 0; p.a += L.da * L.step * stepK; p.d += L.dd * L.step * stepK; p.va = p.vd = 0; place(p); p.h.setPose('idle', 0, dt);
    let aim = null; if (T) { T.h.group.updateMatrixWorld(true); aim = boneAt(T, L.kind === 'toe' ? (L.da * Math.sin(T.face) + L.dd * Math.cos(T.face) < 0 ? 'Bip01_L_Calf' : 'Bip01_R_Calf') : 'Bip01_Spine1'); }
    aim ??= W(p.a + L.da * 1.2, L.kind === 'toe' ? .2 : 1, p.d + L.dd * 1.2, new THREE.Vector3());
    const g = p.h.group;
    if (L.kind === 'hand') { p.h.stance(.2 * u, .55 * u, .34 * u); g.updateMatrixWorld(true); const l = g.worldToLocal(aim.clone()); p.h.hands(v1.set(.42, .95 + .15 * u, -.15 * u), v2.set(-.22, .9, .2).lerp(l, u)); }
    else { p.h.stance(.16 * u, -.3 * u, -.1 * u); boneAt(p, 'Bip01_R_Foot', v1); p.h.leg(-1, v2.copy(v1).lerp(aim, u), 1); p.h.hands(v1.set(.55, 1.15, .1), v2.set(-.55, 1.1, -.1)); }
    if (!L.done && p.t >= L.hit) {
      L.done = true; if (T && T.mode !== 'down') { g.updateMatrixWorld(true); const limb = boneAt(p, L.kind === 'toe' ? 'Bip01_R_Foot' : 'Bip01_R_Hand'); L.gap = touching(limb, T); if (L.gap < .42) return T; }
    }
    if (p.t >= L.dur) { p.mode = 'free'; p.cool = L.kind === 'toe' ? .65 : .4; } // getting your weight back takes a moment
    return null;
  }

  /* ---------- the defenders when you raid ---------- */
  function chain(p, i, dt) {
    const T = S.team, r = S.me; if (p.mode === 'down') return void fallen(p, dt); if (p.mode === 'hold') return;
    if (S.duel && p === S.pal && p.mode !== 'dive') return proxy(p, dt);
    p.cool -= dt;
    if (p.mode === 'tele') { // the crouch you can read before he goes for you
      p.t += dt; faceTo(p, r.a - p.a, r.d - p.d, dt, 9); p.va = p.vd = 0; place(p); p.h.setPose('idle', 0, dt); const k = Math.min(1, p.t / T.tele); p.h.stance((p.type === 'ankle' ? .34 : .18) * k, (p.type === 'ankle' ? .8 : .4) * k, .2 * k); p.h.hands(v1.set(.35, .8, .45), v2.set(-.35, .8, .45));
      if (p.t >= T.tele) { p.mode = 'dive'; p.t = 0; // good defenders dive at where he is going, not where he was
        const ga = r.a + r.va * T.lead - p.a, gd = r.d + r.vd * T.lead - p.d, l = Math.hypot(ga, gd) || 1; p.lunge = { da: ga / l, dd: gd / l, dur: .42, speed: T.dash }; }
      return;
    }
    if (p.mode === 'dive') { dive(p, p.type, dt); let l = Math.hypot(r.a - p.a, r.d - p.d); if (S.duel && p === S.pal) { const old = S.hist.find(h => h[0] > S.clock - S.duel.rtt()); if (old) l = Math.min(l, Math.hypot(old[1] - p.a, old[2] - p.d)); } if (S.phase === 'raid' && !p.beaten && l < (p.type === 'ankle' ? 1.12 : .85) && r.d > .15) return catchRaider(p); if (p.t >= p.lunge.dur) down(p, p.lunge.da * 2.2, p.lunge.dd * 2.2, p.type === 'ankle' ? .7 : .4, .5); return; }
    // hold the chain: shift with the raider, keep just out of reach, circle
    const side = Math.sign(p.slot[0]) || 0; let ta = lerp(p.slot[0], r.a, .22) + Math.sin(S.clock * .9 + i * 2) * .3, td = p.slot[1] + Math.cos(S.clock * .7 + i) * .25 + clamp((r.d - 2.5) * .12, -.2, .4);
    if (p.tagged) { ta = lerp(ta, r.a, .4); td = lerp(td, r.d + .5, .3); }
    const la = ta - r.a, ld = td - r.d, l = Math.hypot(la, ld) || 1; if (l < T.keep) { ta = r.a + la / l * T.keep; td = r.d + ld / l * T.keep; }
    // corners slip round behind a raider who has gone deep
    if (side && r.d > 2.4 && Math.abs(r.a - p.slot[0]) > 2) { ta = lerp(p.slot[0], r.a, .4 + T.lead); td = Math.max(.9, r.d - 1.7); }
    goto(p, clamp(ta, -PW + .3, PW - .3), clamp(td, .5, HL - .3), T.run, dt, r);
    const dist = Math.hypot(r.a - p.a, r.d - p.d), busy = S.defs.filter(q => q.mode === 'tele' || q.mode === 'dive').length;
    if (S.phase !== 'raid' || busy || p.cool > 0 || r.d < .5 || dist > 2.5) return;
    const open = r.mode === 'touch' && r.t > r.lunge.hit, leaving = r.vd < -1 && p.d < r.d + .3;
    const rate = T.attack * (open ? 3.2 : 1) * (leaving ? 2.6 : 1) * (dist < 1.6 ? 2.4 : .5) * (p.tagged ? 1.4 : 1) * (S.time < 3 ? .25 : 1) * (r.d > 3.4 ? 1.5 : 1);
    if (Math.random() < rate * dt) { p.mode = 'tele'; p.t = 0; p.type = p.d < r.d - .2 ? 'block' : Math.random() < .55 ? 'ankle' : 'waist'; p.beaten = false; }
  }
  // a touch wakes the chain up: whoever is near and between you and home goes for you
  function pounce() { const r = S.me; for (const p of S.defs) if (p.mode === 'free' && !(S.duel && p === S.pal) && Math.hypot(p.a - r.a, p.d - r.d) < 3 && Math.random() < S.team.pounce * (p.d < r.d ? 1 : .6)) { p.mode = 'tele'; p.t = S.team.tele * .25; p.type = p.d < r.d - .2 ? 'block' : Math.random() < .5 ? 'ankle' : 'waist'; } }
  function dive(p, type, dt) {
    const L = p.lunge; p.t += dt; const u = clamp(p.t / L.dur, 0, 1); p.a += L.da * L.speed * dt; p.d += L.dd * L.speed * dt; p.face = Math.atan2(L.da, L.dd);
    if (type === 'ankle') { lay(p, lerp(.72, .3, ease(u)), lerp(.5, 1.45, ease(u))); clutch(p, W(p.a + L.da * 1.05, .12, p.d + L.dd * 1.05, v1.clone())); }
    else { place(p); p.h.setPose('run', 4.2, dt); p.h.stance(.2 * u, .55 * u, .1); clutch(p, W(p.a + L.da * .75, .95, p.d + L.dd * .75, new THREE.Vector3()), .2); }
  }
  function catchRaider(p) {
    const r = S.me; S.phase = 'hold'; S.type = p.type; S.grip = .42; S.t = 0; S.holders = [p]; p.mode = 'hold'; r.mode = 'held'; r.va = r.vd = 0; r.face = Math.PI + clamp(r.a * .03, -.2, .2);
    K.hit(.9); K.big(p.type === 'ankle' ? 'ANKLE HOLD!' : p.type === 'waist' ? 'WAIST HOLD!' : 'BLOCKED!', true, .9); K.tip(G.isTouch ? 'TAP FAST! Drag them to the mid line!' : 'Mash SPACE! Drag them to the mid line!'); showBtns('PULL!', null); K.sound.knock(1.6); crowd.cheer(1);
  }
  function struggle(dt) {
    const you = yours(), T = S.team, r = S.raider, n = S.holders.length, ankle = S.type === 'ankle';
    if (you) { // your pull against their grip
      S.grip = clamp(S.grip - (T.hold * .9 - .1 + .09 * n) * dt, 0, 1); S.breath -= dt; if (S.duel) { const m = S.inbox.tap; if (m && m.r === S.raid && S.holders.includes(S.pal)) { const c = int(m.c, 0, 999, 0); S.grip = clamp(S.grip - .05 * Math.max(0, Math.min(4, c - S.told)), 0, 1); S.told = c; } if (S.t > 7 && S.grip < .4) S.grip = 0; }
      const pull = (S.grip - .34) * 2.6; r.d += clamp(-pull, -1.4, .25) * dt; r.a += K.move().x * .5 * dt;
      K.meter(S.grip, .72, .14);
      if (r.d <= .55) { S.tags = [...new Set([...S.tags, ...S.holders])]; for (const h of S.holders) down(h, 0, 1.2, .8, .4); r.mode = 'free'; r.d = -.3; return end('points', `ESCAPED! +${S.tags.length + (S.bonus ? 1 : 0)}`, false); }
      if (S.grip <= 0 || S.breath <= 0) { r.mode = 'down'; down(r, 0, 2.2, 1.6, .2); r.mode = 'down'; return end('caught', 'CAUGHT!', true); }
    } else { // your grip against his pull
      S.grip = clamp(S.grip - (T.hold - .065 * (n - 1)) * dt, 0, 1); S.breath -= dt;
      r.d += clamp((.68 - S.grip) * 3, 0, 1.3) * dt;
      K.meter(S.grip, .82, .14);
      if (r.d >= -.45) { S.tags = [...new Set([...S.tags, ...S.holders])]; for (const h of S.holders) down(h, 0, -1.2, .8, .4); r.mode = 'free'; r.d = .3; return end('points', `HE ESCAPED! +${S.tags.length + (S.bonus ? 1 : 0)}`, true); }
      if ((S.grip >= .995 && S.t > 1.6) || (S.t > 3.2 && S.grip > .62) || S.breath <= 0) { r.mode = 'down'; down(r, 0, -1.8, 1.6, .2); r.mode = 'down'; return end('caught', 'TACKLED!', false); }
    }
    // friends pile in
    const extra = S.defs.filter(p => !S.holders.includes(p) && p.mode === 'free' && p !== S.me && !(S.duel && p === S.pal));
    extra.forEach(p => { const l = Math.hypot(p.a - r.a, p.d - r.d); if (S.t > .45 && l < 3.2 && S.holders.length < 3) { if (l < .95) { p.mode = 'hold'; S.holders.push(p); K.sound.knock(1); } else goto(p, r.a, r.d, T.run + .4, dt, r); } else goto(p, p.a, p.d, 0, dt, r); });
    holdPose(dt);
  }
  // raider straining for the line, holders hanging on behind
  function holdPose(dt) {
    const r = S.raider, you = yours(), home = you ? -1 : 1, ankle = S.type === 'ankle', heave = Math.sin(S.clock * 14) * .04;
    r.face = you ? Math.PI : 0;
    if (ankle) { lay(r, .28 + Math.abs(heave) * .6, 1.42, heave * 2); clutch(r, W(r.a, .12, r.d + home * 1.5, v1.clone()), .2); }
    else { place(r); const sp = Math.abs(S.grip - .34) * 1.6 + .3; r.h.setPose('walk', sp, dt); r.h.stance(.17, .55 + heave, .1); clutch(r, W(r.a, 1.05 + heave * 2, r.d + home * .75, v1.clone()), .24); }
    r.h.group.updateMatrixWorld(true);
    S.holders.forEach((p, i) => {
      if (p.mode !== 'hold') return; const sa = i === 0 ? 0 : i === 1 ? .55 : -.55, sd = i === 0 ? -home * (ankle ? 1.55 : .62) : -home * (ankle ? .25 : .1);
      const k = Math.min(1, dt * 12); p.a += (r.a + sa - p.a) * k; p.d += (r.d + sd - p.d) * k; p.face = Math.atan2(r.a - p.a, (r.d + (i === 0 ? home * (ankle ? -.2 : .3) : 0)) - p.d);
      if (i === 0 && ankle) { lay(p, .26, 1.4); clutch(p, boneAt(r, 'Bip01_R_Foot'), .09); }
      else { place(p); p.h.setPose('walk', -.5, dt); p.h.stance(.3, .6, .18); clutch(p, boneAt(r, i === 0 ? 'Bip01_Pelvis' : 'Bip01_Spine1'), .2); }
    });
  }

  /* ---------- their raider, when you defend ---------- */
  function theirRaider(dt) {
    const T = S.team, r = S.raider, A = S.ai, me = S.me; if (r.mode === 'down') return void fallen(r, dt); r.cool -= dt; A.t += dt; A.cool -= dt;
    if (r.mode === 'touch') { const hit = touchPose(r, dt); if (hit && !S.tags.includes(hit)) { S.tags.push(hit); hit.tagged = true; A.touched++; K.big(hit === me ? 'YOU\u2019RE TOUCHED!' : 'TOUCH!', true, .9); K.sound.clap(); if (hit === me) K.tip('Tackle him before he gets home and the touch does not count.'); } return; }
    if (r.mode === 'dodge') { r.t += dt; const L = r.lunge; r.a = clamp(r.a + L.da * 3.6 * dt, -PW, PW); r.d = clamp(r.d + L.dd * 3.6 * dt, -HL + .2, .4); place(r); r.h.setPose('run', 3.6, dt); r.h.stance(.1, .25, 0); if (r.t > .34) r.mode = 'free'; return; }
    const live = S.defs.filter(p => p.mode !== 'down'), low = S.breath < 5 || A.touched >= 2 || (A.touched && S.breath < 10);
    if (low) A.mode = 'home';
    if (A.mode === 'home') { // heading back, his back half turned: the best time to hold him
      goto(r, r.a * .7, 1.2, T.run * (S.breath < 3 ? T.home + .2 : T.home), dt, null);
      if (r.d >= .1) return end(S.tags.length || S.bonus ? 'points' : 'empty', S.tags.length || S.bonus ? `HE\u2019S HOME. +${S.tags.length + (S.bonus ? 1 : 0)}` : 'EMPTY RAID', S.tags.length > 0);
      return;
    }
    if (!A.target || A.target.mode === 'down' || A.t > 3.5) { A.target = live.length ? (Math.random() < .5 && me.mode !== 'down' ? me : pick(live)) : null; A.t = 0; A.dir = Math.random() < .5 ? -1 : 1; }
    const t = A.target; if (!t) { A.mode = 'home'; return; }
    // dance just outside the reach of the man he fancies, then strike
    const la = r.a - t.a, ld = r.d - t.d, l = Math.hypot(la, ld) || 1, want = A.cool > .35 ? 2.35 : 1.45;
    goto(r, clamp(t.a + la / l * want + Math.sin(S.clock * 2.3) * .7, -PW + .2, PW - .2), clamp(t.d + ld / l * want + Math.cos(S.clock * 3.1) * .3, -HL + .3, -.3), T.run * (S.d0 ? .9 : 1), dt, t);
    if (r.d < -BAULK) S.baulk = true; if (r.d < -BONUS && !S.bonus && S.alive[0] >= 4) { S.bonus = true; K.big('BONUS LINE', true, .8); }
    if (A.cool <= 0 && l < 1.95) { const toe = l > 1.45 || Math.random() < .35, da = -la / l, dd = -ld / l; r.mode = 'touch'; r.t = 0; r.lunge = { kind: toe ? 'toe' : 'hand', target: t, da, dd, step: clamp(l - (toe ? 1.1 : .95), 0, 1), done: false, dur: (toe ? .42 : .36) + T.back, hit: toe ? .42 : .36 }; r.face = Math.atan2(da, dd); A.cool = rnd(2, 3.4) - T.feint; }
    else if (A.cool <= 0) A.cool = .3;
  }
  // is there an opening for a tackle right now?
  function open() {
    const r = S.raider, me = S.me, A = S.ai; if (r.mode === 'down' || r.d > -.2) return false;
    if (r.mode === 'touch') return r.t > r.lunge.hit + .04; // after he has reached out, while he pulls back
    const to = Math.atan2(me.a - r.a, me.d - r.d), off = Math.abs(Math.atan2(Math.sin(to - r.face), Math.cos(to - r.face)));
    return off > (A.mode === 'home' ? 2.1 : 1.6); // only when you are well behind him
  }
  function myTackle(dt) {
    const me = S.me, r = S.raider, L = me.lunge; dive(me, L.kind, dt);
    const l = Math.hypot(r.a - me.a, r.d - me.d);
    if (!L.done && r.mode !== 'down') {
      // a ready raider who sees you coming hops away
      if (!open() && r.mode === 'free' && l < S.team.dodge) { L.done = true; L.dodged = true; const s = Math.random() < .5 ? -1 : 1; r.mode = 'dodge'; r.t = 0; r.lunge = { da: L.dd * s, dd: -L.da * s * .4 + .55 }; K.big('HE HOPPED OVER', true, .8); }
      else if (l < (L.kind === 'ankle' ? 1.05 : .8) && r.d < -.1) {
        L.done = true; S.phase = 'hold'; S.type = L.kind; S.holders = [me]; me.mode = 'hold'; r.mode = 'held'; r.va = r.vd = 0; S.grip = L.kind === 'waist' ? .55 : .47; if (r.d < -3) S.grip += .12; S.t = 0;
        K.hit(1); K.big(L.kind === 'ankle' ? 'ANKLE HOLD!' : 'GOT HIM!', false, .9); K.tip(G.isTouch ? 'TAP FAST! Hold him back from the line!' : 'Mash SPACE! Hold him back from the line!'); showBtns('HOLD!', null); K.sound.knock(1.6); crowd.cheer(1.4); return;
      }
    }
    if (me.t >= L.dur) { down(me, L.da * 2, L.dd * 2, L.kind === 'ankle' ? .6 : .3, .5); }
  }

  /* ---------- against a friend ----------
     The raider's phone is the referee: it runs the chain, decides every touch and catch and sends the court about a dozen times a second.
     The defender moves their own player with no waiting and sends the dives and the taps. Their court is the same one seen from the other end. */
  const angle = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
  function proxy(p, dt) {
    const m = S.inbox.me; p.mode = 'free'; if (m && m.r === S.raid) { const k = Math.min(1, dt * 14); p.a += (clamp(-num(m.a, -7, 7, 0), -PW, PW) - p.a) * k; p.d += (clamp(-num(m.d, -8, 8, -3), .3, HL) - p.d) * k; p.va = -num(m.va, -9, 9, 0); p.vd = -num(m.vd, -9, 9, 0); p.face = angle(p.face, num(m.f, -10, 10, 0) + Math.PI, k); }
    const sp = Math.hypot(p.va, p.vd); place(p); p.h.setPose(sp > 3.1 ? 'run' : sp > .2 ? 'walk' : 'idle', sp, dt);
  }
  function tackled(m) {
    const p = S.pal, r = S.me; if (!S.duel || !yours() || m.r !== S.raid || S.phase !== 'raid' || !S.defs.includes(p) || p.mode === 'down' || p.mode === 'hold') return;
    const ankle = m.k === 1, da = -num(m.da, -1, 1, 0), dd = -num(m.dd, -1, 1, -1), l = Math.hypot(da, dd) || 1; p.mode = 'dive'; p.t = 0; p.beaten = false; p.type = ankle ? 'ankle' : p.d < r.d - .2 ? 'block' : 'waist'; p.lunge = { da: da / l, dd: dd / l, dur: ankle ? .42 : .34, speed: num(m.v, 2, 6, 4) }; K.sound.boot(.4);
  }
  function court_(dt) { // what the referee sends
    if ((S.sentAt = (S.sentAt || 0) - dt) > 0) return; S.sentAt = .072; const pack = p => [+p.a.toFixed(2), +p.d.toFixed(2), +p.face.toFixed(2), Math.max(0, MODES_ON.indexOf(p.mode)), +p.va.toFixed(1), +p.vd.toFixed(1)];
    S.duel.fast('st', { r: S.raid, h: S.phase === 'hold' ? S.holders.map(p => S.defs.indexOf(p)) : null, ty: S.type, b: +S.breath.toFixed(1), g: +S.grip.toFixed(2), bo: !!S.bonus, tg: S.tags.map(p => S.defs.indexOf(p)), e: pack(S.raider), d: S.defs.map(pack) });
  }
  // move a figure that the other phone is driving
  function shadow(p, t, dt) {
    if (!Array.isArray(t)) return void idleAt(p, dt); const mode = MODES_ON[int(t[3], 0, 7, 0)], va = -num(t[4], -9, 9, 0), vd = -num(t[5], -9, 9, 0);
    if (mode === 'down') { if (p.mode !== 'down' && !p.h.down && !p.fell) { p.fell = true; down(p, va, vd, .6, .6); } if (p.mode === 'down') return void fallen(p, dt); } else p.fell = false;
    if (p.mode === 'down') return void fallen(p, dt);
    const k = Math.min(1, dt * 11); p.a += (-num(t[0], -7, 7, 0) - p.a) * k; p.d += (-num(t[1], -8, 8, 0) - p.d) * k; p.face = angle(p.face, num(t[2], -10, 10, 0) + Math.PI, k); p.va = va; p.vd = vd;
    if (mode === 'hold' || mode === 'held') { p.mode = mode; return; }
    if (mode === 'touch' && p.mode === 'touch' && p.lunge) return void touchPose(p, dt);
    if (mode === 'dive') { if (p.mode !== 'dive') { p.mode = 'dive'; p.t = 0; } p.t += dt; const u = clamp(p.t / .38, 0, 1), fa = Math.sin(p.face), fd = Math.cos(p.face); if (S.type === 'ankle' || p !== S.raider) { lay(p, lerp(.72, .3, ease(u)), lerp(.5, 1.45, ease(u))); clutch(p, W(p.a + fa * 1.05, .12, p.d + fd * 1.05, v1.clone())); } return; }
    p.mode = p.mode === 'touch' && p.t < (p.lunge?.dur || 0) ? 'touch' : mode === 'tele' ? 'tele' : 'free'; if (p.mode === 'touch') return void touchPose(p, dt);
    place(p); const sp = Math.hypot(va, vd); p.h.setPose(sp > 3.1 ? 'run' : sp > .2 ? 'walk' : 'idle', sp, dt); if (mode === 'tele') { p.h.stance(.26, .6, .2); p.h.hands(v1.set(.35, .8, .45), v2.set(-.35, .8, .45)); }
  }
  const idleAt = (p, dt) => { place(p); p.h.setPose('idle', 0, dt); };
  function mirror(dt) {
    const me = S.me, r = S.raider, m = S.inbox.st && S.inbox.st.r === S.raid ? S.inbox.st : null, mv = K.move();
    if (S.phase === 'intro') { for (const p of [r, ...S.defs]) idleAt(p, dt); if (m) { S.phase = 'raid'; S.t = 0; showBtns('GRAB', 'ANKLE'); K.tip(''); K.sound.whistle(1); } return; }
    if (m) {
      S.breath = num(m.b, -1, 30, S.breath); S.bonus = !!m.bo; const tags = (Array.isArray(m.tg) ? m.tg : []).map(i => S.defs[i]).filter(Boolean);
      for (const p of tags) if (!S.tags.includes(p)) { p.tagged = true; K.big(p === me ? 'YOU\u2019RE TOUCHED!' : 'TOUCH!', true, .9); K.sound.clap(); if (p === me) K.tip('Tackle them before they get home and the touch does not count.'); } S.tags = tags;
      if (Array.isArray(m.h)) {
        const hold = m.h.map(i => S.defs[i]).filter(Boolean); S.grip = 1 - num(m.g, 0, 1, .5); S.type = ['ankle', 'waist', 'block'].includes(m.ty) ? m.ty : 'waist';
        if (S.phase !== 'hold') { S.phase = 'hold'; S.t = 0; r.mode = 'held'; r.va = r.vd = 0; K.hit(.9); K.big(S.type === 'ankle' ? 'ANKLE HOLD!' : 'GOT THEM!', false, .9); K.sound.knock(1.6); crowd.cheer(1.2); if (hold.includes(me)) { showBtns('HOLD!', null); K.tip(G.isTouch ? 'TAP FAST! Hold them back from the line!' : 'Mash SPACE! Hold them back from the line!'); } else { showBtns(null, null); K.tip('Your team has them!'); } }
        for (const p of hold) p.mode = 'hold'; S.holders = hold; K.meter(S.grip, .82, .14);
      }
    }
    shadow(r, m?.e, dt); S.defs.forEach((p, i) => { if (p !== me && !(S.phase === 'hold' && S.holders.includes(p))) shadow(p, m?.d?.[i], dt); });
    if (me.mode === 'dive') { dive(me, me.lunge.kind, dt); if (me.t >= me.lunge.dur + S.duel.rtt() * .5) down(me, me.lunge.da * 2, me.lunge.dd * 2, .45, .5); }
    else if (me.mode === 'down') fallen(me, dt); else if (me.mode !== 'hold' && S.defs.includes(me)) { me.cool -= dt; run(me, mv, 3.7, dt, r); me.a = clamp(me.a, -PW, PW); me.d = clamp(me.d, -HL + .1, -.3); } else if (me.mode !== 'hold') idleAt(me, dt);
    if (S.phase === 'hold') holdPose(dt);
    if ((S.sentAt = (S.sentAt || 0) - dt) <= 0) { S.sentAt = .072; S.duel.fast('me', { r: S.raid, a: +me.a.toFixed(2), d: +me.d.toFixed(2), f: +me.face.toFixed(2), va: +me.va.toFixed(1), vd: +me.vd.toFixed(1) }); }
    const o = S.inbox.end; if (o && o.r === S.raid) verdict(o);
  }
  function verdict(o) {
    S.tags = (Array.isArray(o.tg) ? o.tg : []).map(i => S.defs[i]).filter(Boolean); S.bonus = !!o.bo; const n = S.tags.length + (S.bonus ? 1 : 0), who = S.team.name.toUpperCase(), r = S.raider;
    const t = { points: [`${who} GOT HOME +${n}`, true], empty: ['EMPTY RAID', false], nobaulk: ['NO BAULK LINE: THEY ARE OUT', false], caught: ['TACKLED!', false], breath: ['THEY RAN OUT OF BREATH', false] }[o.k] || ['RAID OVER', false], kind = ['points', 'empty', 'nobaulk', 'caught', 'breath'].includes(o.k) ? o.k : 'empty';
    if (kind === 'caught' || kind === 'breath') down(r, 0, -1.4, 1.4, .2); else { for (const p of S.holders) if (p !== S.me) down(p, 0, -1.2, .8, .4); r.mode = 'free'; r.d = .3; } if (S.me.mode === 'hold' || S.me.mode === 'dive') S.me.mode = 'free'; end(kind, t[0], t[1]);
  }
  function versus(duel, resume) {
    const L0 = LOOKS[duel.foe.look] || LOOKS[0]; S.duel = duel; S.first = duel.first === duel.me; S.team = { ...TEAMS.alumni, name: duel.foe.name, pay: 100 };
    S.pal = mk(K.man(L0[0], L0[1]), 1); S.spare = S.foes[0]; S.foes[1].h.group.visible = false; S.foes[1] = S.pal; K.duel(duel); K.tag(S.pal.h, duel.foe.name);
    for (const t of ['st', 'me', 'tap', 'end']) duel.on(t, d => { if (S?.duel === duel) S.inbox[t] = d; }); duel.on('tackle', d => { if (S?.duel === duel) tackled(d); });
    duel.on('touch', d => { if (S?.duel !== duel || d.r !== S.raid || yours()) return; const p = S.raider, toe = d.k === 1; p.mode = 'touch'; p.t = 0; p.lunge = { kind: toe ? 'toe' : 'hand', target: S.defs[int(d.i, 0, 5, -1)] || null, da: -num(d.da, -1, 1, 0), dd: -num(d.dd, -1, 1, 1), step: num(d.st, 0, 2, 0), done: true, dur: toe ? .72 : .52, hit: toe ? .3 : .22 }; K.sound.boot(.25); });
    const o = resume?.snap; if (!o) return; const two = (v, hi, d) => [int(v?.[duel.was('a') ? 0 : 1], 0, hi, d), int(v?.[duel.was('a') ? 1 : 0], 0, hi, d)]; S.score = two(o.score, 200, 0); S.alive = two(o.alive, SQUAD, SQUAD); S.raid = int(o.raid, 0, RAIDS * 2 - 1, 0); S.first = duel.was(o.first);
  }
  function snapshot() { if (!S?.duel || S.phase === 'done') return null; const a = S.duel.me === 'a', ab = v => a ? [...v] : [v[1], v[0]]; return { score: ab(S.score), alive: ab(S.alive), raid: Math.min(RAIDS * 2 - 1, S.raid + (S.phase === 'end' ? 1 : 0)), first: S.first ? S.duel.me : a ? 'b' : 'a' }; }
  function toComputer() {
    if (!S?.duel) return; const raiding = yours(); S.duel = null; K.duel(null); K.untag(); S.team = { ...TEAMS.alumni, name: 'the computer' };
    if (S.phase !== 'end' && S.phase !== 'done' && !raiding) begin(); else hud();
  }

  /* ---------- camera and rings ---------- */
  function camera(cut) {
    if (!S) return; const tall = innerHeight > innerWidth, me = S.me, you = yours();
    const fa = me.a, fd = you ? clamp(me.d, -1.5, 5) : clamp(me.d, -5, -1);
    let back = tall ? 6.6 : 5.6, h = tall ? 6.2 : 4.2, look = 2;
    if (!you) { const r = S.raider; back = tall ? 6.8 : 5.4; h = tall ? 6.6 : 4.3; const md = Math.min(fd, r.d - 1); const c = W((fa + r.a) * .3, h, md - back + 1, v1), t = W((fa + r.a) * .4, .5, md + 2.4, v2); K.cam(c.x, c.y, c.z, t.x, t.y, t.z, 4, tall ? 52 : 50); }
    else { const c = W(fa * .55, h, fd - back, v1), t = W(fa * .75, .5, fd + look, v2); K.cam(c.x, c.y, c.z, t.x, t.y, t.z, 4.5, tall ? 52 : 50); }
    if (cut) K.cut();
  }
  function marks() {
    const all = [S.me, ...S.mates, ...S.foes]; const r = S.raider, you = yours(), go = !you && S.phase === 'raid' && open();
    rings.forEach((ring, i) => {
      const p = all[i]; ring.visible = !!p; if (!p) return; const g = p.h.group.position; let a = p.a, d = p.d; if (p.h.down) [a, d] = toCourt(p.h.rag.mid);
      ring.position.set(wx(a, d), floor(a, d) + .015, wz(a, d)); const tagged = S.tags.includes(p);
      ring.material.color.set(tagged ? '#ffffff' : p === r && go ? '#3dff6a' : p.team ? '#e2362c' : '#ffd23f'); ring.material.opacity = p.out ? .3 : .9;
      ring.scale.setScalar(tagged ? 1.15 + Math.sin(S.clock * 10) * .15 : p === r && go ? 1.45 : p === r ? 1.25 : 1);
    });
    const me = S.me; marker.visible = S.phase !== 'end' && S.phase !== 'done'; if (me.h.down) marker.visible = false; else { boneAt(me, 'Bip01_Head', v1); marker.position.set(v1.x, v1.y + .52 + Math.sin(S.clock * 5) * .05, v1.z); marker.rotation.y = S.clock * 2; }
  }

  return {
    id: 'kabaddi', name: 'Kabaddi', sport: true, how: 'Four raids each. Touch, get home on one breath, then tackle their raider.', color: 0xe0762c, room: null, seated: true,
    at: () => { const P = court().p; return { x: P[0][0] + 1.5, z: P[0][1] - 3 }; },
    icon: () => [[new THREE.SphereGeometry(.18, 10, 8).translate(0, 2.25, 0), 0xc98a5e], [new THREE.BoxGeometry(.36, .55, .22).translate(0, 1.75, 0), 0xe0762c], [new THREE.BoxGeometry(.9, .1, .1).rotateZ(.35).translate(0, 1.85, 0), 0xc98a5e], [new THREE.BoxGeometry(.12, .7, .12).rotateZ(.4).translate(-.25, 1.2, 0), 0x203040], [new THREE.BoxGeometry(.12, .7, .12).rotateZ(-.4).translate(.25, 1.2, 0), 0x203040]],
    modes: [['hostel', 'Hostel juniors (easy)'], ['alumni', 'Alumni XI (medium)'], ['faculty', 'Faculty XI (hard)']],
    online: [['raid', 'Four raids each', 'One raids while the other holds the corner with the computer\u2019s players. Swap after every raid.']], snapshot, toComputer, act,
    start(mode = 'hostel', duel, resume) {
      K ??= createKit(F, 'kabaddi'); frame(); K.open(); if (!built) { build(); built = true; } crowd.show(true);
      const team = TEAMS[mode] || TEAMS.hostel;
      S = { mode: TEAMS[mode] ? mode : 'hostel', team, raid: 0, score: [0, 0], alive: [SQUAD, SQUAD], log: [], clock: 0, me: mk(K.me, 0), mates: [['student_m', 31], ['student_m', 32], ['student_f', 33], ['student_m', 34], ['student_f', 35]].map(([r, n]) => mk(K.man(r, n), 0)), foes: team.roles.map(([r, n]) => mk(K.man(r, n), 1)), tags: [], defs: [], holders: [], time: 0 };
      // you hold the corner; only four team mates defend with you
      S.mates = S.mates.slice(0, SQUAD - 1); S.first = true; S.inbox = {}; if (duel) versus(duel, resume);
      K.on = { down: () => { if (S?.phase === 'hold') act(0); }, swipe: d => dash(d.dx, -d.dy), up: d => { if (!d.swiped && S?.phase !== 'hold') act(0); } };
      begin(); K.voice('warden', 'Referee', 'start', REF.start);
    },
    stop() {
      if (!K) return; const g = K.me.group; if (S) for (const p of [S.me, ...S.mates, ...S.foes]) { p.h.group.rotation.set(0, 0, 0); p.h.group.userData.near = true; }
      if (S?.pal) for (const h of [S.pal.h, S.spare.h]) { h.group.rotation.set(0, 0, 0); h.group.userData.near = true; } S = null; K.close(); g.rotation.set(0, G.player.heading, 0); g.userData.near = true;
    },
    key(code) { if (code === 'Space') act(0); else if (code === 'KeyE' || code === 'KeyF') act(1); else if (code === 'ShiftLeft' || code === 'KeyQ') dash(); },
    keyup() { },
    update(dt) {
      if (!S) return; dt = Math.min(dt, .05); K.tick(dt); crowd.update(dt); S.clock += dt; S.t += dt;
      const me = S.me, r = S.raider, you = yours(), mv = K.move(), T = S.team;
      const idle = p => { if (p.mode === 'down') return fallen(p, dt); p.va = p.vd = 0; place(p); p.h.setPose(S.phase === 'end' && !p.out && ((p.team === 0) === ((S.kind === 'points') === you)) ? 'cheer' : 'idle', 0, dt); };
      for (const p of [me, ...S.mates, ...S.foes]) if (p !== r && !S.defs.includes(p)) idle(p);
      if (S.duel && !you && S.phase !== 'end') mirror(dt);
      else if (S.phase === 'intro') {
        for (const p of [r, ...S.defs]) idle(p);
        if (S.t > 1.5) { S.phase = 'raid'; S.t = 0; S.time = 0; showBtns(you ? 'TOUCH' : 'GRAB', you ? 'TOE' : 'ANKLE'); K.tip(''); if (!you) K.sound.whistle(1); }
      } else if (S.phase === 'raid') {
        S.time += dt;
        if (you) {
          if (S.started) S.breath -= dt;
          if (me.mode === 'touch') { const hit = touchPose(me, dt); if (hit && !S.tags.includes(hit)) { S.tags.push(hit); hit.tagged = true; K.hit(.6); K.big('TOUCH!', false, .9); K.tip(G.isTouch ? 'Now run home! Swipe to dash past them.' : 'Now run home! Shift to dash past them.'); pounce(); K.sound.clap(); K.sound.good(S.tags.length); crowd.cheer(.8); } }
          else { const sp = me.cool > 0 ? 2.8 : 4.1; me.cool -= dt; run(me, mv, sp, dt, null); }
          me.a = clamp(me.a, -PW - .5, PW + .5); me.d = clamp(me.d, -2.5, HL - .1);
          if (!S.started && me.d > 0) { S.started = true; S.chant = 0; }
          if (S.started) {
            if (me.d > BAULK) S.baulk = true;
            if (me.d > BONUS && !S.bonus && S.defs.length >= 4) { S.bonus = true; K.big('BONUS! +1 if you get home', false, 1); K.sound.good(3); }
            if ((S.chant -= dt) <= 0) { S.chant = 3.4; G.audio.say('senior', CHANT); G.ui.subtitle('You', `${CHANT.rom}\u2026`, 3.3); }
          }
          S.defs.forEach((p, i) => chain(p, i, dt));
          if (S.phase === 'raid') {
            if (S.started && me.d < -.05 && me.mode === 'free') { const n = S.tags.length + (S.bonus ? 1 : 0); if (n) end('points', `SAFE! +${n}`, false); else if (S.baulk) end('empty', 'SAFE. NO POINTS', true); else end('nobaulk', 'NO BAULK: OUT', true); G.ui.subtitle('', ''); }
            else if (S.breath <= 0) { me.mode = 'down'; down(me, 0, .8, 1.2, .2); me.mode = 'down'; end('breath', 'OUT OF BREATH', true); }
          }
        } else {
          S.breath -= dt;
          theirRaider(dt);
          if (S.phase === 'raid') {
            if (me.mode === 'dive') myTackle(dt);
            else if (me.mode === 'down') fallen(me, dt);
            else if (me.mode === 'touch') touchPose(me, dt);
            else { me.cool -= dt; run(me, mv, 3.7, dt, S.raider); me.a = clamp(me.a, -PW, PW); me.d = clamp(me.d, -HL + .1, -.3); }
            S.defs.forEach((p, i) => { if (p === me) return; if (fallen(p, dt)) return; const rr = S.raider; let ta = lerp(p.slot[0], rr.a, .2) + Math.sin(S.clock + i * 2) * .25, td = -p.slot[1]; const la = ta - rr.a, ld = td - rr.d, l = Math.hypot(la, ld) || 1; if (l < 2.2) { ta = rr.a + la / l * 2.2; td = rr.d + ld / l * 2.2; } goto(p, clamp(ta, -PW + .3, PW - .3), clamp(td, -HL + .3, -.5), 2.6, dt, rr); });
            if (S.phase === 'raid' && S.breath <= 0 && S.raider.d < 0) { down(S.raider, 0, -.6, 1.2, .2); end('breath', 'HE RAN OUT OF BREATH', false); }
          }
        }
      } else if (S.phase === 'hold') {
        struggle(dt);
        if (S.phase === 'hold') for (const p of S.defs) if (!S.holders.includes(p) && p.mode === 'down') fallen(p, dt);
      } else if (S.phase === 'end') {
        for (const p of [r, ...S.defs]) {
          if (p.mode === 'down') fallen(p, dt);
          else if (p === r && S.kind === 'points') { goto(p, p.a, you ? -1.6 : 1.6, 2.6, dt, null); }
          else if (p.mode === 'hold') { p.va = p.vd = 0; place(p); p.h.setPose('idle', 0, dt); if (S.t < .9) p.h.stance(.3, .5, .1); }
          else idle(p);
        }
        if (S.t > 3.3) { S.raid++; if (S.raid >= RAIDS * 2) return finish(); begin(); return; }
      }
      if (S.duel && you && (S.phase === 'raid' || S.phase === 'hold')) { S.hist.push([S.clock, me.a, me.d]); if (S.hist.length > 60) S.hist.shift(); court_(dt); }
      // keep bodies from walking through each other
      const up = [me, ...S.defs, r].filter((p, i, A) => A.indexOf(p) === i && p.mode === 'free');
      for (let i = 0; i < up.length; i++) for (let j = i + 1; j < up.length; j++) { const p = up[i], q = up[j], da = q.a - p.a, dd = q.d - p.d, l = Math.hypot(da, dd); if (l < .55 && l > .01) { const e = (.55 - l) / l * .5; p.a -= da * e; p.d -= dd * e; q.a += da * e; q.d += dd * e; } }
      // breath bar
      const live = (S.phase === 'raid' || S.phase === 'hold') && (!you || S.started); breathBar.style.display = live ? '' : 'none'; if (live) { const k = clamp(S.breath / (you ? BREATH : THEIR_BREATH), 0, 1); breathFill.style.width = k * 100 + '%'; breathFill.style.background = k < .25 ? '#ff5b3a' : '#5fd0e0'; breathBar.firstChild.textContent = you ? 'BREATH' : 'HIS BREATH'; }
      marks();
      camera(false);
      K.syncMe();
    },
    eye(cam) { K?.eye(cam); },
    // for tests
    get state() { return S && { yours: yours(), tagged: S.tags.map(p => S.defs.indexOf(p)), holders: S.holders.map(p => S.defs.indexOf(p)), type: S.type, phase: S.phase, raid: S.raid, score: S.score, alive: S.alive, me: [S.me.a, S.me.d, S.me.mode], raider: [S.raider.a, S.raider.d, S.raider.mode, S.raider.t, S.raider.face], defs: S.defs.map(p => [p.a, p.d, p.mode, S.tags.includes(p)]), breath: S.breath, grip: S.grip, tags: S.tags.length, open: S.phase === 'raid' && S.raid % 2 === 1 && open(), kind: S.kind, gap: S.raider.lunge?.gap ?? S.me.lunge?.gap, t: S.t, started: S.started, baulk: S.baulk }; },
  };
};
