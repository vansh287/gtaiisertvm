// Quick Fun: five 20-45 second games with one shared frame, Q markers, and short street moments in free roam.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createMonkey } from './people.js';
import { deck } from './lines.js';

// every invented professor's name lives here: 0 watches in Proxy Dash, 1 asks for doubts, 2 announces quizzes
const PROFS = ['Dr. Backlog Thomas', 'Prof. Deadline Ghosh', 'Prof. Viva Nair'];

const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const GAMES = [
  { id: 'proxy', name: 'Proxy Dash', how: 'Run to gold seats. Freeze when watched.', secs: 35, at: 'lhc', unit: 'proxies',
    jokes: ['Zero proxies. Even your friends are marked absent.', 'A few friends saved. The rest send regards.', 'The attendance register now believes in ghosts.'], tiers: [1, 8] },
  { id: 'parotta', name: 'Parotta Toss', how: 'Hold, then release to throw parottas.', secs: 35, at: 'cdh1', unit: 'points',
    jokes: ['The crows thank you for the parottas.', 'Decent. The mess would like you to stop.', 'Canteen Didi has offered you a job.'], tiers: [1, 12] },
  { id: 'bowling', name: 'Cycle Bowling', how: 'Steer your cycle into the cones.', secs: 20, at: 'library', unit: 'cones',
    jokes: ['The cones feel completely safe around you.', 'Some cones will need counselling.', 'STRIKE. Estate office is drafting an email.'], tiers: [1, 10] },
  { id: 'monkey', name: 'Monkey Snatch', how: 'Catch monkeys. Get your 5 pages back.', secs: 30, at: 'anamudi', unit: 'pages',
    jokes: ['The monkey will be submitting your report.', 'Half a report is called a "preliminary result".', 'All pages back, only slightly chewed.'], tiers: [1, 5] },
  { id: 'dodge', name: 'Assignment Dodge', how: 'Dodge falling assignments. Stay inside.', secs: 30, at: 'football', unit: 'seconds',
    jokes: ['Buried. Extension request rejected.', 'You dodged most of the semester.', 'Not one deadline touched you. Suspicious.'], tiers: [12, 30] },
];

const H = (say, rom, en) => ({ say, rom, en, lang: 'hi-IN' });
// [speaker, voice, line, question, [choice, reply, effects], [choice, reply, effects]]
const MOMENTS = [
  ['Eighth-Year Bhaiya', 'senior', H('नोट्स दे दे यार।', 'Notes de de yaar.', 'Give me your notes, yaar.'), 'A senior wants your notes.', ['Give them', 'He pays you in chai.', { caffeine: 15, cgpa: -.02 }], ['"What notes?"', 'He respects the honesty.', { cgpa: .02 }]],
  ['Warden Ji', 'warden', H('मैगी किसने बनाई?', 'Maggi kisne banayi?', 'Who cooked Maggi?'), 'The warden sniffs the air.', ['Confess', 'Fined. But your soul is clean.', { money: -30, cgpa: .03 }], ['Blame roommate', 'It works. Appu is crying.', { caffeine: 10, attendance: -1 }]],
  ['Security Bhaiya', 'guard', H('ये आईडी कार्ड किसका है?', 'Ye ID card kiska hai?', 'Whose ID card is this?'), 'A dog is carrying your ID card.', ['Trade a biscuit', 'The dog accepts. Card recovered.', { money: -10, attendance: 2 }], ['Chase the dog', 'You lose. Good cardio.', { caffeine: -10 }]],
  [PROFS[1], 'prof_curve', H('कोई डाउट?', 'Koi doubt?', 'Any doubts?'), 'An entire silent class looks at you.', ['Ask one', 'The answer takes 40 minutes.', { cgpa: .04, caffeine: -12 }], ['Stare at floor', 'Perfect camouflage.', { caffeine: 5 }]],
  ['Canteen Didi', 'chechi', H('छुट्टे पैसे नहीं हैं।', 'Chhutte paise nahi hain.', 'I have no change.'), 'Didi offers toffee instead of change.', ['Take toffee', 'Sugar rush unlocked.', { money: -5, caffeine: 8 }], ['Insist', 'She finds coins. And judges you.', { money: 5 }]],
  ['Roommate Appu', 'roomie', H('सौ रुपये उधार दे।', 'Sau rupaye udhaar de.', 'Lend me 100 rupees.'), 'Appu has puppy eyes.', ['Lend it', 'He returns it... as half a samosa.', { money: -100, caffeine: 12 }], ['Show empty wallet', 'He lends YOU ten.', { money: 10 }]],
  ['Topper Ji', 'topper', H('मेरा तो कुछ नहीं हुआ।', 'Mera toh kuch nahi hua.', "I haven't studied anything."), 'The topper says this again.', ['Believe it', 'A costly mistake.', { cgpa: -.03, caffeine: 8 }], ['Study anyway', 'Wise. Painful.', { cgpa: .03, caffeine: -8 }]],
  ['PhD Didi', 'phd', H('मेरी थीसिस कब खत्म होगी?', 'Meri thesis kab khatam hogi?', 'When will my thesis end?'), 'PhD Didi needs support.', ['"Soon!"', 'She cries happy tears and buys chai.', { caffeine: 14 }], ['Ask the topic', 'You lose half an hour.', { attendance: -2, cgpa: .03 }]],
  ['Auto Bhaiya', 'auto', H('मीटर खराब है।', 'Meter kharaab hai.', 'The meter is broken.'), 'He wants 80 rupees to the gate.', ['Pay', 'You arrive early. Marked present.', { money: -80, attendance: 2 }], ['Walk', 'Free, healthy, late.', { caffeine: -6 }]],
  ['Student', 'student_f', H('प्रॉक्सी लगा दोगे?', 'Proxy laga doge?', 'Will you mark my proxy?'), 'Attendance is being called.', ['Do two voices', 'Flawless. She pays in cash.', { money: 40, attendance: -1 }], ['Refuse', 'Integrity. Your own is marked.', { attendance: 1 }]],
  ['Student', 'student_m', H('ग्रुप प्रोजेक्ट में तू है ना?', 'Group project mein tu hai na?', "You're in our group, right?"), 'You have never seen him.', ['"Obviously"', 'Free marks. Free work too.', { cgpa: .03, caffeine: -10 }], ['Run', 'He now marks you as ghost.', { cgpa: -.01 }]],
  ['Security Bhaiya', 'guard', H('बंदर आपका समोसा ले गया।', 'Bandar aapka samosa le gaya.', 'A monkey took your samosa.'), 'The monkey looks you in the eye.', ['Negotiate', 'It returns the paper plate.', { caffeine: -4, cgpa: .01 }], ['Buy another', 'The monkey watches this one too.', { money: -20, caffeine: 8 }]],
  ['Warden Ji', 'warden', H('रात को कहाँ थे?', 'Raat ko kahan the?', 'Where were you last night?'), 'The night register has spoken.', ['"Library"', 'He laughs. He lets it go.', { caffeine: 4 }], ['"Thattukada"', 'Honesty. He asks you to bring one.', { money: -40, attendance: 2 }]],
  [PROFS[2], 'prof_curve', H('कल सरप्राइज़ क्विज़ है।', 'Kal surprise quiz hai.', 'Surprise quiz tomorrow.'), 'The surprise has been announced.', ['Study', 'No quiz happens. Knowledge stays.', { cgpa: .04, caffeine: -15 }], ['Sleep', 'No quiz happens. You win.', { caffeine: 20 }]],
  ['Eighth-Year Bhaiya', 'senior', H('केक खाओगे? बर्थडे है।', 'Cake khaoge? Birthday hai.', "Cake? It's a birthday."), 'Nobody knows whose birthday.', ['Eat', 'Delicious mystery.', { caffeine: 16 }], ['Ask whose', 'Now you pay for the cake.', { money: -60 }]],
  ['Canteen Didi', 'chechi', H('पचासवाँ पराठा मुफ़्त!', 'Pachaasvaan paratha muft!', 'The fiftieth parotta is free!'), 'You are at parotta number fifty.', ['Claim it', 'Heavy. Very heavy.', { caffeine: 10, attendance: -1 }], ['Gift it', 'Good karma credits your wallet.', { money: 25 }]],
];
const EFFECT = { money: ['₹', 0, 99999], cgpa: ['CGPA', 0, 10], attendance: ['attendance', 0, 100], caffeine: ['caffeine', 0, 100] };

export function createQuick(G) {
  const P = G.player, T = G.terrain;
  const best = id => { try { return +localStorage.getItem('mm-quick-' + id) || 0; } catch { return 0; } };

  /* ---------- places to play ---------- */
  // rooms have no walls inside, so footprints are checked too
  const roofs = [...(G.data.buildings || []), ...(G.data.pitches || []).filter(p => /Indoor/.test(p.n || ''))];
  const indoors = (x, z) => roofs.some(b => { let c = false; for (let i = 0, j = b.p.length - 1; i < b.p.length; j = i++) { const [ax, az] = b.p[i], [bx, bz] = b.p[j]; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; });
  const open = (x, z, r, flat = 1.5) => { const h = G.heightAt(x, z); if (T.inArea && !T.inArea(x, z, 30)) return false; for (let dx = -r; dx <= r; dx += 1.8) for (let dz = -r; dz <= r; dz += 1.8) { if (dx * dx + dz * dz > r * r) continue; const px = x + dx, pz = z + dz; if (G.physics.blocked(px, pz, 1.1) || indoors(px, pz) || Math.abs(G.heightAt(px, pz) - h) > flat) return false; } return true; };
  const around = (id, test) => { const p = G.places[id] || G.places.lhc; for (let r = 6; r < 110; r += 4) for (let a = 0; a < TAU; a += 4 / r) { const x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, v = test(x, z); if (v) return v; } return null; };
  // a gentle downhill with room on both sides
  const slope = (x, z) => { for (let h = 0; h < TAU; h += TAU / 12) { const sx = Math.sin(h), sz = Math.cos(h), drop = G.heightAt(x, z) - G.heightAt(x + sx * 24, z + sz * 24); if (drop < .7 || drop > 4) continue; let ok = true; for (let s = -2; s < 32 && ok; s += 1.5) for (const w of [-3, 0, 3]) { const px = x + sx * s + sz * w, pz = z + sz * s - sx * w; if (G.physics.blocked(px, pz, .5) || indoors(px, pz)) { ok = false; break; } } if (ok) return { x, z, h }; } return null; };
  const flatSpot = r => (x, z) => open(x, z, r) ? { x, z, h: 0 } : null;
  for (const g of GAMES) g.spot = (g.id === 'bowling' && (around('library', slope) || around('anamudi', slope) || around('football', slope))) || around(g.at, flatSpot(g.id === 'dodge' ? 7 : g.id === 'proxy' ? 12 : 9)) || around('football', flatSpot(6)) || { x: G.places.lhc.x, z: G.places.lhc.z, h: 0 };

  /* ---------- meshes (hidden until needed) ---------- */
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
  const put = (m, i, x, y, z, rx = 0, ry = 0, rz = 0, k = 1) => m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.setScalar(k)));
  const inst = (geo, color, n, basic = true) => { const m = new THREE.InstancedMesh(geo, basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color }), n); m.frustumCulled = false; m.visible = false; G.scene.add(m); return m; };
  const seats = inst(new THREE.TorusGeometry(.75, .1, 6, 24).rotateX(Math.PI / 2), 0xffffff, 8);
  const plates = inst(new THREE.CylinderGeometry(.62, .45, .12, 16), 0xf4f4ee, 3, false);
  const parottas = inst(mergeGeometries([new THREE.CylinderGeometry(.27, .27, .07, 14), new THREE.TorusGeometry(.14, .025, 5, 14).rotateX(Math.PI / 2).translate(0, .04, 0)]), 0xe3b464, 14, false);
  const cones = inst(mergeGeometries([new THREE.ConeGeometry(.22, .7, 10).translate(0, .38, 0), new THREE.BoxGeometry(.46, .06, .46).translate(0, .03, 0)]), 0xff7a1f, 10, false);
  const pages = inst(new THREE.BoxGeometry(.3, .4, .02), 0xffffff, 3);
  const stacks = inst(new THREE.BoxGeometry(.6, .22, .8), 0xf6f1de, 24, false);
  const shade = inst(new THREE.CircleGeometry(.62, 14).rotateX(-Math.PI / 2), 0xd8362a, 24);
  const fence = inst(new THREE.BoxGeometry(9.4, .08, .18), 0xffd23f, 4);
  const POOL = [seats, plates, parottas, cones, pages, stacks, shade, fence];
  const flush = m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
  // the Q markers
  const qGeo = mergeGeometries([new THREE.TorusGeometry(.42, .11, 6, 22), new THREE.BoxGeometry(.16, .46, .16).rotateZ(.7).translate(.33, -.33, 0)]);
  const marks = inst(qGeo, 0x49e0c8, GAMES.length);

  /* ---------- HUD ---------- */
  const el = (tag, cls, parent, text) => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; parent?.appendChild(n); return n; };
  const ui = document.getElementById('ui') || document.body, hudRoot = document.querySelector('.hud');
  const hud = el('div', 'qk', hudRoot);
  const btn = (p, text, fn, cls = 'tr-btn') => { const b = el('button', cls, p, text); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); G.audio?.ui(); b.blur(); fn(); }); return b; };
  const show = (n, on) => n.classList.toggle('off', !on), txt = (n, v) => { if (n._v !== v) { n._v = v; n.textContent = v; } };
  const pad = el('div', 'qk-pad off', hud), power = el('i', '', el('div', 'qk-power', pad));
  const top = el('div', 'qk-top off', hud), timeEl = el('b', '', top), scoreEl = el('span', '', top), note = el('em', '', top);
  btn(top, 'Quit', () => quit());
  const card = el('div', 'qk-card off', hud), cardTitle = el('h2', '', card), cardBig = el('p', 'qk-big', card), cardText = el('p', '', card), row = el('div', 'tr-row', card);
  btn(row, 'Again', () => start(cur.id)); btn(row, 'Next', () => start(GAMES[(GAMES.indexOf(cur) + 1) % GAMES.length].id)); btn(row, 'Quit', () => quit());
  const offer = el('div', 'qk-offer off', hud), offerBtn = btn(offer, '', () => near && start(near.id));
  const mom = el('div', 'qk-mom off', hud), momQ = el('b', '', mom), momRow = el('div', 'tr-row', mom), momBar = el('i', '', el('div', 'qk-bar', mom));
  const momBtns = [0, 1].map(k => btn(momRow, '', () => answer(k)));
  const menuEl = el('div', 'screen modal qk-menu off', ui), box = el('div', 'card', menuEl);
  el('h2', '', box, 'QUICK FUN'); el('p', '', box, 'Under a minute each. No paperwork.');
  btn(box, 'Surprise me', () => surprise(), 'btn big');
  const rows = GAMES.map(g => btn(box, g.name, () => start(g.id), 'btn'));
  btn(box, 'Close', () => closeMenu(), 'btn');
  const unlock = () => { if (document.pointerLockElement) document.exitPointerLock(); };
  function menu() {
    if (!G.ui.playing) return;
    GAMES.forEach((g, i) => rows[i].textContent = best(g.id) ? `${g.name} · best ${best(g.id)}` : g.name);
    moment = null; momT = 0; show(mom, false); show(menuEl, true); G.freeze(true); unlock();
  }
  const menuOpen = () => !menuEl.classList.contains('off');
  function closeMenu() { if (!menuOpen()) return; show(menuEl, false); G.freeze(false); }
  const surprise = () => start(deck('quick-surprise', GAMES).id);

  /* ---------- the shared frame ---------- */
  let cur = null, phase = '', t = 0, score = 0, home = null, s = null, near = null, tt = 0;
  function clean() {
    for (const m of POOL) m.visible = false;
    if (s?.npc) G.people.remove(s.npc);
    for (const m of s?.monkeys || []) { G.scene.remove(m.h.group); m.h.group.traverse(o => o.isMesh && o.geometry.dispose()); }
    if (s?.bike) { if (P.vehicle) G.leaveVehicle(); const a = G.debug.vehicles, i = a.indexOf(s.bike); if (i >= 0) a.splice(i, 1); G.scene.remove(s.bike.m); }
    if (s?.eye) G.debug.eye = null;
    s = null; show(pad, false); txt(note, ''); note.className = '';
  }
  function quit(back = true) {
    if (!cur) return;
    clean(); cur = null; phase = ''; show(top, false); show(card, false);
    if (back && home) { G.teleport(home.x, home.z, home.h); G.debug.yaw = home.h; }
    home = null;
  }
  function start(id) {
    const g = GAMES.find(q => q.id === id);
    if (!g || !G.ui.playing) return false;
    closeMenu();
    if (G.missions.current) { G.ui.toast('Finish the mission first.'); return false; }
    if (G.fun?.active || G.ring?.active) { G.ui.toast('One bad decision at a time.'); return false; }
    if (G.guide?.active) G.guide.end();
    if (G.trials?.active) G.trials.cancel();
    clean(); show(card, false); moment = null; momT = 0; show(mom, false);
    if (P.vehicle) G.leaveVehicle(); if (P.inside) G.enter(null); P.human.reset();
    home ||= { x: P.pos.x, z: P.pos.z, h: P.heading };
    cur = g; phase = 'title'; t = 1; score = 0;
    const o = g.spot; G.teleport(o.x, o.z, o.h); G.debug.yaw = o.h; s = { x: o.x, z: o.z, h: o.h, y: G.heightAt(o.x, o.z) };
    SETUP[id](s);
    cardTitle.textContent = g.name; cardBig.textContent = g.how; cardText.textContent = best(id) ? `Best ${best(id)} ${g.unit}` : 'No best yet.';
    show(row, false); show(card, true); show(top, false);
    return true;
  }
  function finish() {
    if (phase !== 'play') return;
    const g = cur, old = best(g.id); if (score > old) try { localStorage.setItem('mm-quick-' + g.id, score); } catch { }
    clean(); phase = 'end'; show(top, false);
    cardTitle.textContent = score > old && old ? 'NEW BEST!' : g.name; cardBig.textContent = `${score} ${score === 1 ? g.unit.replace(/ies$/, 'y').replace(/s$/, '') : g.unit}`;
    cardText.textContent = `Best ${Math.max(score, old)}. ${g.jokes[score < g.tiers[0] ? 0 : score < g.tiers[1] ? 1 : 2]}`;
    show(row, true); show(card, true); unlock(); G.audio?.missionPass();
    G.emit('quick-finish', { id: g.id, score });
  }
  const say = (cast, line, name) => { G.ui.subtitle(name, `${line.rom} — ${line.en}`, 3); G.audio.say(cast, line); };
  const hop = (n = 1) => { score += n; G.audio?.chime?.(Math.min(6, score)); };

  /* ---------- the five games ---------- */
  const SETUP = {
    proxy(s) {
      s.seats = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = i % 2 ? 4.2 : 7; s.seats.push([s.x + Math.sin(a) * r, s.z + Math.cos(a) * r]); }
      s.npc = G.people.spawn('prof_curve', s.x, s.z + 11, { heading: 0, behaviour: 'idle' }); s.npc.name = PROFS[0];
      s.goal = 0; s.watch = 0; s.wt = 2.5; s.px = s.x; s.pz = s.z; s.seen = 0; seats.visible = true; proxySeats(s);
    },
    parotta(s) {
      s.power = 0; s.hold = false; s.fly = []; s.eye = true; show(pad, true);
      s.pl = [[4.5, 1, 0], [6.8, 1.35, 2], [9.2, 1.7, 4]].map(([d, sp, ph]) => ({ d, sp, ph, x: s.x, flash: 0 }));
      G.debug.eye = c => { c.position.set(s.x, s.y + 3.2, s.z - 3.6); c.lookAt(s.x, s.y + .7, s.z + 5); };
      plates.visible = parottas.visible = true;
    },
    bowling(s) {
      const sx = Math.sin(s.h), sz = Math.cos(s.h);
      G.spawnVehicle('cycle', s.x, s.z, s.h, undefined, false); s.bike = G.debug.vehicles[G.debug.vehicles.length - 1]; G.mount();
      const side = Math.random() < .5 ? -1.8 : 1.8; s.side = side; s.cones = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) { const d = 17 + r * .8, w = (i - r / 2) * .85 + side; s.cones.push({ x: s.x + sx * d + sz * w, z: s.z + sz * d - sx * w, vx: 0, vz: 0, tip: 0, a: 0, down: false }); }
      s.after = 0; cones.visible = true; drawCones(s);
    },
    monkey(s) {
      s.monkeys = [0, 1, 2].map(i => { const h = createMonkey(THREE), a = i * 2.1; h.group.scale.setScalar(1.35); const m = { h, x: s.x + Math.sin(a) * 6, z: s.z + Math.cos(a) * 6, a, wait: 0 }; h.group.position.set(m.x, G.heightAt(m.x, m.z), m.z); G.scene.add(h.group); return m; });
      for (let i = 0; i < 3; i++) put(pages, i, 0, -99, 0); flush(pages); pages.visible = true;
    },
    dodge(s) {
      s.lives = 3; s.drop = .8; s.items = []; s.alive = 0; s.hurt = 0;
      [[0, -4.6, 0], [0, 4.6, 0], [-4.6, 0, 1], [4.6, 0, 1]].forEach(([x, z, r], i) => put(fence, i, s.x + x, G.heightAt(s.x + x, s.z + z) + .12, s.z + z, 0, r * Math.PI / 2, 0));
      for (let i = 0; i < 24; i++) { put(stacks, i, 0, -99, 0, 0, 0, 0, 0); put(shade, i, 0, -99, 0, 0, 0, 0, 0); }
      for (const m of [fence, stacks, shade]) { m.visible = true; flush(m); }
    },
  };
  const C = new THREE.Color();
  function proxySeats(s) {
    s.seats.forEach(([x, z], i) => { const on = i === s.goal; put(seats, i, x, G.heightAt(x, z) + .12, z, 0, 0, 0, on ? 1.35 : .7); seats.setColorAt(i, C.set(on ? 0xffd23f : 0x3b6f7a)); });
    flush(seats);
  }
  function drawCones(s) { s.cones.forEach((c, i) => put(cones, i, c.x, G.heightAt(c.x, c.z) + Math.sin(c.tip) * .2, c.z, Math.cos(c.a) * c.tip, 0, -Math.sin(c.a) * c.tip)); flush(cones); }
  const RUN = {
    proxy(s, dt) {
      const moved = Math.hypot(P.pos.x - s.px, P.pos.z - s.pz) / dt; s.px = P.pos.x; s.pz = P.pos.z;
      s.wt -= dt;
      if (s.wt <= 0) {
        s.watch = (s.watch + 1) % 3; s.wt = s.watch === 0 ? rnd(1.6, 3.6) : s.watch === 1 ? .7 : rnd(1.2, 2.2); s.seen = 0;
        if (s.watch === 2) say('prof_curve', H('कौन भाग रहा है?', 'Kaun bhaag raha hai?', 'Who is running?'), PROFS[0]);
      }
      // back turned while writing, facing the seats while looking
      const h = s.npc.human.group, face = s.watch === 2 ? Math.PI : s.watch ? Math.PI / 2 : 0;
      h.rotation.y += Math.atan2(Math.sin(face - h.rotation.y), Math.cos(face - h.rotation.y)) * Math.min(1, dt * 12); s.npc.heading = h.rotation.y;
      txt(note, ['Writing... RUN!', 'Turning...', 'LOOKING! FREEZE!'][s.watch]); note.className = 'w' + s.watch;
      if (s.watch === 2 && moved > .5 && (s.seen += dt) > .3) {
        s.watch = 0; s.wt = 2.2; s.seen = 0; score = Math.max(0, score - 1); G.audio?.smack?.(.6); G.ui.toast('Caught. One proxy cancelled.', 'bad'); G.teleport(s.x, s.z, 0); s.px = s.x; s.pz = s.z;
      }
      const [x, z] = s.seats[s.goal];
      if (s.watch !== 2 && Math.hypot(P.pos.x - x, P.pos.z - z) < 1.2) { hop(); let n; do n = Math.random() * 8 | 0; while (n === s.goal); s.goal = n; proxySeats(s); }
    },
    parotta(s, dt) {
      P.pos.x = s.x; P.pos.z = s.z; P.heading = 0; P.speed = 0;
      if (s.hold || G.debug.keys.has('Space')) { s.was = true; s.power = Math.min(1, s.power + dt / .9); }
      else if (s.was) { s.was = false; if (s.fly.length < 13) { s.fly.push({ x: s.x, y: s.y + 1.3, z: s.z + .5, vz: 4.4 + s.power * 5.2, vy: 4, t: 0 }); G.audio?.swing(); } s.power = 0; }
      power.style.width = s.power * 100 + '%';
      s.pl.forEach((p, i) => { p.x = s.x + Math.sin(tt * p.sp + p.ph) * 2.6; p.flash = Math.max(0, p.flash - dt); put(plates, i, p.x, s.y + .7, s.z + p.d, 0, 0, 0, 1 + p.flash); });
      for (let i = s.fly.length - 1; i >= 0; i--) {
        const f = s.fly[i], was = f.y; f.vy -= 11 * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.t += dt;
        if (was >= s.y + .75 && f.y < s.y + .75) for (let k = 0; k < 3; k++) { const p = s.pl[k]; if (Math.hypot(f.x - p.x, f.z - s.z - p.d) < .85) { p.flash = .35; hop(k + 1); txt(note, `+${k + 1}`); G.audio?.knock?.(1); f.hit = true; break; } }
        if (f.y < s.y || f.hit) s.fly.splice(i, 1);
      }
      for (let i = 0; i < 14; i++) { const f = s.fly[i]; if (f) put(parottas, i, f.x, f.y, f.z, f.t * 7, 0, 0); else if (i === 13) put(parottas, i, s.x, s.y + 1.25, s.z + .5); else put(parottas, i, 0, -99, 0, 0, 0, 0, 0); }
      flush(plates); flush(parottas);
    },
    bowling(s, dt) {
      const v = G.debug.ride, sx = Math.sin(s.h), sz = Math.cos(s.h);
      const along = (P.pos.x - s.x) * sx + (P.pos.z - s.z) * sz;
      if (v && along < 22 && v.speed < 7) v.speed = Math.min(7, v.speed + 9 * dt);
      const hit = (c, x, z, ux, uz, r) => { if (c.down || Math.hypot(c.x - x, c.z - z) > r) return; c.down = true; c.vx = ux; c.vz = uz; c.a = Math.atan2(ux, uz); hop(); G.audio?.knock?.(.8); };
      for (const c of s.cones) {
        if (v && Math.abs(v.speed) > 1) hit(c, v.x + Math.sin(v.h) * .5, v.z + Math.cos(v.h) * .5, Math.sin(v.h) * v.speed * .8 + rnd(-2, 2), Math.cos(v.h) * v.speed * .8 + rnd(-2, 2), .75);
        for (const o of s.cones) if (o !== c && o.down && Math.hypot(o.vx, o.vz) > 1) hit(c, o.x, o.z, o.vx * .7 + (c.x - o.x) * 3, o.vz * .7 + (c.z - o.z) * 3, .7);
        if (c.down) { c.x += c.vx * dt; c.z += c.vz * dt; const k = Math.exp(-3 * dt); c.vx *= k; c.vz *= k; c.tip = Math.min(1.5, c.tip + dt * 7); }
      }
      drawCones(s); txt(note, score === 10 ? 'STRIKE!' : '');
      if (score === 10 || along > 23 || !v || s.after > 0) if ((s.after += dt) > 1.6) finish();
    },
    monkey(s, dt) {
      s.monkeys.forEach((m, i) => {
        const dx = m.x - P.pos.x, dz = m.z - P.pos.z, d = Math.hypot(dx, dz);
        let want = d < 6 ? Math.atan2(dx, dz) + Math.sin(tt * 3 + i * 2) * .7 : m.a + Math.sin(tt + i) * dt;
        if (Math.hypot(m.x - s.x, m.z - s.z) > 8) want = Math.atan2(s.x - m.x, s.z - m.z) + (i - 1) * .5;
        m.a = want; const v = d < 6 ? 3.7 : 1.6, nx = m.x + Math.sin(m.a) * v * dt, nz = m.z + Math.cos(m.a) * v * dt;
        if (G.physics.blocked(nx, nz, .3)) m.a += 2; else { m.x = nx; m.z = nz; }
        const y = G.heightAt(m.x, m.z); m.h.group.position.set(m.x, y + (v > 2 ? Math.abs(Math.sin(tt * 11 + i)) * .18 : 0), m.z); m.h.group.rotation.y = m.a; m.h.setPose(v > 2 ? 'run' : 'walk', v, dt);
        if (m.wait > 0) m.wait -= dt;
        else if (d < 1.15) { hop(); m.wait = 2.5; const a = Math.random() * TAU; m.x = s.x + Math.sin(a) * 7; m.z = s.z + Math.cos(a) * 7; G.ui.toast(`Page ${score} recovered.`, 'good'); }
        put(pages, i, m.x, y + 1.25 + Math.sin(tt * 4 + i) * .08, m.z, 0, tt * 3 + i, .15, m.wait > 0 ? 0 : 1);
      });
      flush(pages); if (score >= 5) finish();
    },
    dodge(s, dt) {
      P.pos.x = s.x + clamp(P.pos.x - s.x, -4.4, 4.4); P.pos.z = s.z + clamp(P.pos.z - s.z, -4.4, 4.4);
      s.alive += dt; score = Math.min(cur.secs, Math.round(s.alive)); s.drop -= dt; s.hurt -= dt;
      if (s.drop <= 0 && s.items.length < 24) {
        s.drop = Math.max(.16, .55 - s.alive * .015); const aim = Math.random() < .35;
        s.items.push({ x: aim ? P.pos.x : s.x + rnd(-4.2, 4.2), z: aim ? P.pos.z : s.z + rnd(-4.2, 4.2), y: 9, v: 3.5 + s.alive * .08, r: rnd(0, TAU) });
      }
      for (let i = s.items.length - 1; i >= 0; i--) {
        const o = s.items[i]; o.v += 2 * dt; o.y -= o.v * dt;
        if (o.y < 1.8 && s.hurt <= 0 && Math.hypot(o.x - P.pos.x, o.z - P.pos.z) < .65) { s.lives--; s.hurt = 1; G.audio?.smack?.(1); G.ui.toast(deck('quick-hit', ['Lab record to the head.', 'Due yesterday. Ouch.', 'Group project landed. Only on you.']), 'bad'); o.y = -1; }
        if (o.y <= 0) s.items.splice(i, 1);
      }
      for (let i = 0; i < 24; i++) { const o = s.items[i], y = o ? G.heightAt(o.x, o.z) : 0; put(stacks, i, o?.x || 0, o ? y + o.y : -99, o?.z || 0, 0, o?.r || 0, 0, o ? 1 : 0); put(shade, i, o?.x || 0, o ? y + .06 : -99, o?.z || 0, 0, 0, 0, o ? 1 - o.y / 14 : 0); }
      flush(stacks); flush(shade); txt(note, 'Lives ' + '♥'.repeat(Math.max(0, s.lives)));
      if (s.lives <= 0) finish();
    },
  };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (s) s.hold = true; });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (s) s.hold = false; });

  /* ---------- street moments ---------- */
  let moment = null, wait = rnd(60, 90), momT = 0;
  const free = () => !cur && !menuOpen() && !G.missions.current && !(G.trials?.active || G.fun?.active || G.ring?.active) && !G.guide?.active && !G.fight.brawl.foes.length && !P.inside && !P.human.down && !G.net?.peers.size && !G.ui.busy;
  function ask(m) {
    m ||= deck('street', MOMENTS); const [name, cast, line, q, a, b] = m;
    moment = m; momT = 10; txt(momQ, q); [a, b].forEach((c, k) => momBtns[k].textContent = (G.isTouch ? '' : k + 1 + '. ') + c[0]);
    show(momRow, true); show(mom, true); say(cast, line, name); unlock();
  }
  function answer(k) {
    if (!moment) return;
    const [, , , , a, b] = moment, [, reply, fx] = k ? b : a, done = [];
    for (const key in fx) {
      const [label, lo, hi] = EFFECT[key], was = G.state[key]; G.state[key] = clamp(was + fx[key], lo, hi);
      const d = +(G.state[key] - was).toFixed(2); if (d) done.push(key === 'money' ? `${d > 0 ? '+' : '-'}₹${Math.abs(d)}` : `${d > 0 ? '+' : ''}${d} ${label}`);
    }
    G.audio.meme?.(fx.cgpa < 0 || fx.attendance < 0 || fx.money < 0 ? 'bruh' : Math.random() < .5 ? 'accha' : 'tabla', { chance: .7, every: 20 });
    moment = null; momT = 3; txt(momQ, reply + (done.length ? ` (${done.join(', ')})` : '')); show(momRow, false); G.audio?.ui();
  }

  addEventListener('keydown', e => {
    if (e.repeat || !G.ui.playing || /INPUT/.test(e.target.tagName)) return;
    const eat = () => { e.stopImmediatePropagation(); e.preventDefault(); };
    if (menuOpen()) { if (e.code === 'Escape') closeMenu(); return eat(); }
    if (G.state.paused || G.ui.busy) return;
    if (moment && (e.code === 'Digit1' || e.code === 'Digit2')) { eat(); answer(e.code === 'Digit2' ? 1 : 0); }
    else if (cur && e.code === 'Backspace') quit();
    else if (phase === 'end' && (e.code === 'KeyR' || e.code === 'Enter')) { eat(); start(cur.id); }
    else if (near && !cur && e.code === 'KeyE') { eat(); start(near.id); }
  }, true);
  G.on('restartMission', () => quit(false));

  function update(dt) {
    if (!G.ui.playing) return;
    near = null;
    marks.visible = !P.inside && !cur && !(G.trials?.active || G.fun?.active || G.ring?.active);
    if (marks.visible) {
      GAMES.forEach((g, i) => {
        const o = g.spot, d = Math.hypot(o.x - P.pos.x, o.z - P.pos.z);
        if (d < 2.5 && !P.vehicle && !G.missions.current && !G.guide?.active) near = g;
        put(marks, i, o.x, G.heightAt(o.x, o.z) + 2.3 + Math.sin(tt * 2 + i) * .12, o.z, 0, tt * 1.5, 0, d < 200 ? 1 : 0);
      });
      flush(marks);
    }
    show(offer, !!near && !G.state.paused); if (near) txt(offerBtn, (G.isTouch ? 'Play ' : 'E  Play ') + near.name);
    if (G.state.paused) return;
    tt += dt;
    if (moment || momT > 0) {
      momT -= dt; momBar.style.width = moment ? Math.max(0, momT * 10) + '%' : '0';
      if (moment && momT <= 0) { moment = null; G.ui.toast('They got bored and left.'); G.audio.meme?.('crickets', { every: 20 }); }
      if (cur || G.missions.current || (G.trials?.active || G.fun?.active || G.ring?.active)) { moment = null; momT = 0; }
      if (!moment && momT <= 0) show(mom, false);
    } else if (free() && (wait -= dt) <= 0) { wait = rnd(60, 90); ask(); }
    if (!cur) return;
    if (G.missions.current || (G.trials?.active || G.fun?.active || G.ring?.active)) return quit(false);
    if (P.inside || Math.hypot(P.pos.x - cur.spot.x, P.pos.z - cur.spot.z) > 60) return quit(false);
    if (phase === 'title') {
      P.speed = 0; P.pos.x = s.x; P.pos.z = s.z; if (G.debug.ride) G.debug.ride.speed = 0;
      if ((t -= dt) <= 0) { phase = 'play'; t = cur.secs; show(card, false); show(top, true); }
      return;
    }
    if (phase !== 'play') return;
    t -= dt; RUN[cur.id](s, Math.max(dt, .004));
    if (phase !== 'play') return;
    txt(timeEl, String(Math.max(0, Math.ceil(t)))); txt(scoreEl, cur.id === 'dodge' ? '' : `${score} ${cur.unit}`);
    if (t <= 0) finish();
  }

  return {
    update, menu, start, surprise, quit, ask: i => ask(i == null ? null : MOMENTS[i]), answer, moments: MOMENTS,
    games: GAMES.map(g => ({ id: g.id, name: g.name, spot: g.spot })),
    get active() { return !!cur; }, get phase() { return phase; }, get score() { return score; }, get time() { return t; }, get state() { return s; }, get moment() { return moment?.[3] || null; }
  };
}
