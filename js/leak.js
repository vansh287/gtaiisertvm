// "The Paper Leak": sneak past two guards to an envelope that is never what the rumour says. A made-up corridor and printer room under the map.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const Y = -400, OX = 2400, TIME = 75, RANGE = 4.6, HALF = .56, RAYS = 14;
export const ENDINGS = [
  ['IT IS LAST YEAR\'S PAPER', 'Every question, every typo. Someone has already solved it, wrongly, in blue ink.'],
  ['THE MESS MENU', 'Top secret: Thursday is sambar. You risked everything for information you already had.'],
  ['A BLANK SHEET', 'Front and back. Either the exam is very hard, or very, very easy.'],
  ['PEOPLE WHO TRIED TO STEAL THE PAPER', 'Your name is on top, underlined, with today\'s date already filled in.'],
  ['A WEDDING INVITATION', 'The printer room guard is getting married. You are now expected to bring a gift.'],
  ['THE ANSWER KEY', 'Only the key. No questions. Answer 1 is "B". B to what? Nobody will ever know.'],
  ['A PHOTOCOPY OF A HAND', 'Someone sat on the photocopier before you. This is, thankfully, only the hand.'],
  ['SYLLABUS: UPDATED', '"Everything taught, everything not taught, and Chapter 14 which does not exist."'],
  ['AN ELECTRICITY BILL', 'Amount due: 8,450 rupees. The envelope says PAY URGENTLY. It was never a paper.'],
  ['A LOVE LETTER TO THE PRINTER', '"You never jam when I am around." You put it back. Some things are private.'],
  ['A SMALLER ENVELOPE', 'Inside it, a smaller one. Inside that, a note: "Padhai kar lo." (Just study.)'],
];
const CAUGHT = ['You said you were looking for the washroom. From inside a cupboard.', 'He made you read the notice board aloud, all of it, including 2019.', 'Your punishment: guard the printer room till morning. You now catch others.', 'You claimed to be the paper. He filed you in the cupboard under P.'];
const LATE = ['Time up. The guard\'s shift ended, he locked the door, and you are now part of the stationery.', 'Too slow. The paper has been printed, set, written and evaluated while you were hiding.', 'Time up. Your stomach growled "exam" and the whole corridor woke up.'];
const NAMES = ['Guard Timepass Thampi', 'Guard Jugaad Kumar'];
const LINES = {
  seen: [{ rom: 'Oye! Printer ke paas kya kar rahe ho?', en: 'Hey! What are you doing near the printer?' }, { rom: 'Ruko! Lifafa neeche rakho!', en: 'Stop! Put the envelope down!' }, { rom: 'Itni raat ko padhai? Jhooth!', en: 'Studying this late? Liar!' }],
  idle: [{ rom: 'Chai thandi ho gayi, duty nahi khatam.', en: 'The tea is cold, the duty is not over.' }, { rom: 'Koi hai? Nahi? Accha hai.', en: 'Anyone there? No? Good.' }, { rom: 'Printer ko bhi neend aati hai.', en: 'Even the printer gets sleepy.' }, { rom: 'Aaj paper, kal result, parson chhutti.', en: 'Paper today, result tomorrow, holiday after.' }],
  grab: [{ rom: 'Lifafa mil gaya! Ab chupchaap bhaago.', en: 'Got the envelope! Now slip out quietly.' }, { rom: 'Haath mein hai. Wapas darwaze tak!', en: 'It is in your hand. Back to the door!' }],
};
// furniture to hide behind: x, z, width, depth, height, colour
const BLOCKS = [[-4.2, 5.2, 2.6, .9, 1.7, '#6b4a33'], [2.6, 5.6, 1, 2.2, 1.7, '#8c8f90'], [-.8, 3.1, 2.4, .7, 1.7, '#4b5d6b'], [5.9, 1.9, 1.8, .8, 1.3, '#6b4a33'], [-5.6, 1, .9, 2.4, 1.7, '#8c8f90'], [-2.6, -1.4, 1.1, 1.1, 1.8, '#d8d4c8'], [2.1, -1.7, 2.8, .8, 1.7, '#4b5d6b'], [-5, -4.6, 2, .8, 1.3, '#6b4a33'], [5.2, -4.4, 1, 2, 1.7, '#8c8f90'], [0, -5.2, 2, .6, 1.5, '#7a2f2a']];
const WALLS = [[0, -10.1, 14.4, .2], [0, 10.1, 14.4, .2], [-7.1, 0, .2, 20], [7.1, 0, .2, 20], [-4.6, -6.6, 5, .25], [4.6, -6.6, 5, .25]];
const PATHS = [[[-5.6, 3.9], [4.6, 3.6], [4.2, .4], [-3.8, .6]], [[4.2, -3.2], [-1.4, -3.4], [-1.4, -8], [1.6, -8], [1.6, -3.4]]];

export function createLeak(F) {
  const { G, I, el, btn, show, txt } = F, P = G.player;
  const root = el('div', 'off', F.hud), top = el('div', 'fun-top', root), info = el('b', '', top), alertM = F.meter(top, 'Spotted', '#e2483a');
  btn(top, G.isTouch ? 'Quit' : 'Quit (Backspace)', () => G.fun.quit()).style.marginTop = '5px';
  const solid = [...WALLS, ...BLOCKS];
  let room = null, guards = null, env = null, S = null;

  // the whole set is one painted mesh
  function build() {
    const parts = [], col = new THREE.Color();
    const box = (w, h, d, x, y, z, c) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed(), n = g.attributes.position.count, a = new Float32Array(n * 3), N = g.attributes.normal; col.set(c); for (let i = 0; i < n; i++) { const k = N.getY(i) > .5 ? 1.12 : Math.abs(N.getX(i)) > .5 ? .72 : .9; a[i * 3] = col.r * k; a[i * 3 + 1] = col.g * k; a[i * 3 + 2] = col.b * k; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); parts.push(g); };
    box(90, .1, 90, 0, -.14, 0, '#1b2430');
    for (let x = 0; x < 7; x++) for (let z = 0; z < 10; z++) box(2, .1, 2, -6 + x * 2, -.05, -9 + z * 2, z < 2 ? '#6c5a78' : (x + z) % 2 ? '#8d8676' : '#7d776a');
    for (const [x, z, w, d] of WALLS) box(w, z > 9 || z === -6.6 ? 1.1 : 2.4, d, x, z > 9 || z === -6.6 ? .55 : 1.2, z, '#d9c49a');
    for (const [x, z, w, d, h, c] of BLOCKS) { box(w, h, d, x, h / 2, z, c); box(w + .08, .08, d + .08, x, h, z, '#e9dfc4'); for (let i = 0; i < 3; i++) box(w * .24, .14, d * .5, x - w * .3 + i * w * .3, h + .1, z, ['#c84a3a', '#3a6ea8', '#f2c12e'][i]); }
    box(1.6, .8, .9, 0, .4, -8.9, '#5b4334'); box(.9, .45, .6, -2.4, 1.02, -9.3, '#e8e4da'); box(1.2, .8, .9, -2.4, .4, -9.3, '#4b5d6b'); box(.5, .06, .3, -2.4, 1.28, -9.1, '#f6f4ee');
    box(1.8, .04, 1, 0, .03, 8.8, '#2b9455'); box(1.6, 2.2, .1, 0, 1.1, 10, '#7d5230');
    const g = new THREE.Group(); g.position.set(OX, Y, 0); g.visible = false; G.scene.add(g);
    g.add(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ vertexColors: true })));
    env = new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(.6, .06, .4), new THREE.BoxGeometry(.1, .07, .1)]), new THREE.MeshBasicMaterial({ color: '#f2c12e' })); g.add(env);
    room = I.rooms.leak = { id: 'leak', g, ox: OX, oz: 0, y: Y, lights: [[OX - 3, Y + 3.5, 4, 14, 16], [OX + 3, Y + 3.5, -2, 14, 16], [OX, Y + 3.5, -8, 12, 12]], spots: {}, use: [], people: [], humans: [], spawn: [0, 8.6, Math.PI], exit: [0, 9.6, .8] };
    G.physics.layer(1);
    for (const [x, z, w, d] of solid) { const c = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]]; for (let i = 0; i < 4; i++) G.physics.wall(OX + c[i][0], c[i][1], OX + c[(i + 1) % 4][0], c[(i + 1) % 4][1]); }
    G.physics.layer(0);
    guards = PATHS.map(() => {
      const man = G.makeCast('guard'), cone = new THREE.BufferGeometry(), pos = new Float32Array((RAYS + 2) * 3), idx = [];
      for (let i = 1; i <= RAYS; i++) idx.push(0, i, i + 1); cone.setAttribute('position', new THREE.BufferAttribute(pos, 3)); cone.setIndex(idx);
      const m = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; g.add(m); G.scene.add(man.group);
      return { man, m, pos };
    });
  }
  // how far a look from (x, z) along (dx, dz) gets before furniture or a wall stops it
  function reach(x, z, dx, dz, max) {
    let best = max;
    for (const [bx, bz, w, d] of solid) {
      let a = 0, b = best;
      if (Math.abs(dx) < 1e-6) { if (Math.abs(x - bx) > w / 2) continue; } else { const p = (bx - w / 2 - x) / dx, q = (bx + w / 2 - x) / dx; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); }
      if (Math.abs(dz) < 1e-6) { if (Math.abs(z - bz) > d / 2) continue; } else { const p = (bz - d / 2 - z) / dz, q = (bz + d / 2 - z) / dz; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); }
      if (a <= b && a < best) best = a;
    }
    return best;
  }
  function sees(q) {
    const px = P.pos.x - OX, pz = P.pos.z, dx = px - q.x, dz = pz - q.z, d = Math.hypot(dx, dz);
    if (d < .75) return true; if (d > RANGE) return false;
    const off = Math.atan2(dx, dz) - q.a; return Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < HALF && reach(q.x, q.z, dx / d, dz / d, d) >= d - .05;
  }
  function ending() {
    let seen = []; try { seen = JSON.parse(localStorage.getItem('mm-leak') || '[]'); } catch { }
    if (seen.length >= ENDINGS.length) seen = seen.slice(-1);
    const left = ENDINGS.map((_, i) => i).filter(i => !seen.includes(i)), i = left[Math.random() * left.length | 0];
    try { localStorage.setItem('mm-leak', JSON.stringify([...seen, i])); } catch { }
    return i;
  }
  function start() {
    if (!room) build();
    G.enter('leak', 'lhc'); P.pos.set(OX, Y, 8.6); P.heading = Math.PI; G.state.caffeine = Math.max(G.state.caffeine, 40);
    S = { t: TIME, alert: 0, got: false, phase: 'play', chat: 5, fresh: true, ending: null };
    guards.forEach((q, i) => { q.man.reset(); q.man.group.visible = true; const p = PATHS[i][0]; Object.assign(q, { x: p[0], z: p[1], wp: 1, a: i ? -1.57 : 1.57, wait: 0, path: PATHS[i] }); });
    env.position.set(0, .86, -8.9); env.visible = true; show(root, true);
    G.ui.toast('Rumour: tomorrow\'s paper is in the printer room. Stay out of the yellow light. Grab it, get back to the door.');
  }
  function stop() { show(root, false); for (const q of guards || []) q.man.group.visible = false; G.audio.stopSay(); S = null; }
  function close(kind, title, text, money, cgpa) {
    S.phase = 'done'; S.out = kind; G.state.money += money; G.state.cgpa = Math.max(0, Math.min(10, G.state.cgpa + cgpa)); G.debug.keys.clear();
    F.showCard(title, text, [['Try again', F.again], ['Walk away', F.end]]);
  }
  function update(dt) {
    if (!S) return;
    G.debug.yaw = Math.PI;
    const t = performance.now() / 1000;
    let seen = false;
    for (let i = 0; i < guards.length; i++) {
      const q = guards[i]; let pose = 'idle', sp = 0;
      if (S.phase === 'play') {
        const w = q.path[q.wp], dx = w[0] - q.x, dz = w[1] - q.z, d = Math.hypot(dx, dz);
        let want = q.a;
        if (q.wait > 0) { q.wait -= dt; want = q.base + Math.sin((1.6 - q.wait) * 3) * .8; }
        else if (d < .12) { q.wp = (q.wp + 1) % q.path.length; q.wait = 1.6; q.base = q.a; }
        else { sp = S.got ? 1.45 : 1.15; const k = Math.min(d, sp * dt) / d; q.x += dx * k; q.z += dz * k; want = Math.atan2(dx, dz); pose = 'walk'; }
        const o = want - q.a; q.a += Math.atan2(Math.sin(o), Math.cos(o)) * Math.min(1, dt * 5);
      } else if (S.phase === 'seen' && q === S.who) { const dx = P.pos.x - OX - q.x, dz = P.pos.z - q.z, d = Math.hypot(dx, dz); q.a = Math.atan2(dx, dz); if (d > .9) { q.x += dx / d * 3 * dt; q.z += dz / d * 3 * dt; pose = 'run'; sp = 3; } else pose = 'talk'; }
      const s = S.phase === 'play' && sees(q); if (s) { seen = true; S.who = q; }
      q.man.group.position.set(OX + q.x, Y, q.z); q.man.group.rotation.y = q.a; q.man.setPose(pose, sp, dt);
      const p = q.pos; p[0] = q.x; p[1] = .05 + i * .004; p[2] = q.z;
      for (let k = 0; k <= RAYS; k++) { const a = q.a - HALF + k / RAYS * HALF * 2, sx = Math.sin(a), cz = Math.cos(a), r = reach(q.x, q.z, sx, cz, RANGE), j = (k + 1) * 3; p[j] = q.x + sx * r; p[j + 1] = p[1]; p[j + 2] = q.z + cz * r; }
      q.m.geometry.attributes.position.needsUpdate = true; q.m.material.color.setHex(s || (S.phase === 'seen' && q === S.who) ? 0xff3b2a : 0xffd84a);
    }
    if (S.phase === 'seen') { if ((S.gap -= dt) <= 0) close('caught', 'CAUGHT!', `${CAUGHT[Math.random() * CAUGHT.length | 0]}\n\nCGPA -0.05`, 0, -.05); return; }
    if (S.phase !== 'play') return;
    S.t -= dt; if (S.t < 10 && S.t + dt >= 10) G.audio.meme?.('cooker', { vol: .7 }); S.alert = seen ? S.alert + dt / .55 : Math.max(0, S.alert - dt * 1.2);
    if ((S.chat -= dt) <= 0) { S.chat = 9; F.say('guard2', NAMES[Math.random() * 2 | 0], 'idle', LINES.idle); }
    if (!S.got && Math.hypot(P.pos.x - OX, P.pos.z + 8.9) < 1.35) { S.got = true; G.audio.pickup(); F.say('friend', 'You', 'grab', LINES.grab); }
    if (S.got) env.position.set(P.pos.x - OX, 2.15 + Math.sin(t * 5) * .08, P.pos.z); else env.position.y = 1 + Math.sin(t * 3) * .1;
    env.rotation.y = t * 2;
    if (S.alert >= 1) { S.alert = 1; S.phase = 'seen'; S.gap = 2.2; G.audio.missionFail(); F.say('guard', NAMES[guards.indexOf(S.who)], 'seen', LINES.seen); G.debug.keys.clear(); }
    else if (S.got && Math.hypot(P.pos.x - OX, P.pos.z - 9) < 1.2) {
      const i = S.ending = S.forced ?? ending(), [title, text] = ENDINGS[i]; G.audio.missionPass();
      close('won', title, `You made it out with the envelope. You open it under a streetlight.\n\n${text}\n\n+\u20b9100 (the envelope had a tea coupon)`, 100, 0);
    } else if (S.t <= 0) { S.t = 0; G.audio.missionFail(); close('late', 'TIME UP', LATE[Math.random() * LATE.length | 0], 0, 0); }
    txt(info, `${S.got ? 'Get back to the green mat' : 'Find the envelope'}  \u00b7  ${Math.ceil(S.t)} s`); alertM(S.alert * 100);
  }
  function eye(cam) {
    if (!S) return;
    const tall = cam.aspect < 1, x = OX + (P.pos.x - OX) * .5;
    cam.position.set(x, Y + (tall ? 13 : 9.5), P.pos.z + (tall ? 6.5 : 4.6)); cam.lookAt(x, Y, P.pos.z - (tall ? 1.6 : 1)); P.human.group.visible = true;
  }
  return {
    id: 'leak', name: 'The Paper Leak', room: 'leak', place: 'math', off: [-8, 7], color: '#f2c12e',
    icon: () => [[new THREE.BoxGeometry(1, .68, .1).translate(0, 1.55, 0), '#f2c12e'], [new THREE.CircleGeometry(.14, 12).translate(0, 1.55, .06), '#b0261d'], [new THREE.CylinderGeometry(.05, .05, 1.2, 8).translate(0, .65, 0), '#6b4a33']],
    start, stop, update, eye,
    get state() { return S; }, get guards() { return guards; },
  };
}
