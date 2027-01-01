// Faculty Fight Night: a boxing ring by the Indoor Stadium, a ladder of invented professors to fight, and bouts to watch and bet on.
import * as THREE from 'three';
import { createActor, castActor } from './actors.js';
import { fuse } from './lean.js';
import { deck, caption } from './lines.js';
import { canvas, tex, polyDist } from './tex.js';

// Spoof characters only: absurd academic first names with very common surnames. Change names here.
const NAMES = ['Prof. Epsilon Nair', 'Dr. Integral Das', 'Dr. Lemma Singh', 'Prof. Entropy Ghosh', 'Dr. Titration Roy', 'Prof. Backlog Thomas', 'Dr. Photosynthesis Chatterjee', 'Prof. Relative Grading'];
const DISCLAIMER = 'Spoof characters. Any likeness is a rounding error.';
const H = (say, rom, en) => ({ say, rom, en, lang: 'hi-IN' });
const PROFS = [
  { nick: 'The Vanishing Margin', rec: '0 wins, 14 pending corrections', tip: 'Steps back less every time. Keep chasing.', win: 'He is now arbitrarily small. Any epsilon will do.', strength: 3,
    look: ['Business_Male_07', 'f_epsilon', 'stroll', 1, '#a9c8f0', 1], s: { brk: 4, grit: 0.6, hp: 60, block: .2, wait: 1.3, dmg: .85, combo: 2 }, lines: [
    H('एप्सिलॉन से भी छोटा पंच!', 'Epsilon se bhi chhota punch!', 'A punch smaller than epsilon!'), H('मैं पीछे नहीं हट रहा, कन्वर्ज कर रहा हूँ।', 'Main peeche nahi hat raha, converge kar raha hoon.', 'I am not retreating, I am converging.'), H('डेल्टा लाओ, फिर बात करो।', 'Delta lao, phir baat karo.', 'Bring me a delta, then we talk.'), H('हर कदम पिछले से आधा।', 'Har kadam pichhle se aadha.', 'Every step half the last one.'), H('सीमा तक पहुँच के दिखाओ।', 'Seema tak pahunch ke dikhao.', 'Try reaching the limit.'), H('बाकी प्रूफ होमवर्क है।', 'Baaki proof homework hai.', 'The rest of the proof is homework.')] },
  { nick: 'The Long Sweep', rec: '3 wins, 1 unsolved constant', tip: 'Very long punches. Get in close.', win: 'Integrated, evaluated and left without the + C.', strength: 4,
    look: ['Female_Adult_05', '', 'strollf', 2, '#9fd8c4', 1.03], s: { brk: 3, grit: 0.5, hp: 70, block: .25, wait: 1.1, dmg: 1, combo: 1, kinds: ['hook'], reach: 2.1, near: 1.85, gap: 2.4 }, lines: [
    H('ज़ीरो से इनफिनिटी तक मारूँगी!', 'Zero se infinity tak maarungi!', 'I will hit from zero to infinity!'), H('मेरे हाथ की लिमिट मत पूछो।', 'Mere haath ki limit mat poochho.', 'Do not ask the limits of my arm.'), H('प्लस सी भूलना मत!', 'Plus C bhoolna mat!', 'Do not forget the plus C!'), H('पूरा एरिया मेरा है।', 'Poora area mera hai.', 'The whole area under this curve is mine.'), H('बाय पार्ट्स तोड़ूँगी।', 'By parts todungi.', 'I will take you apart, by parts.'), H('दूर खड़े हो? कोई बात नहीं।', 'Door khade ho? Koi baat nahi.', 'Standing far away? No problem.')] },
  { nick: 'The Counterexample', rec: '7 wins, all by contradiction', tip: 'Blocks, then hits back. Land the 4th punch, the uppercut.', win: 'Lemma disproved. The theorem is feeling nervous.', strength: 5,
    look: ['Business_Male_07', 'f_lemma', 'brisk', 2, '#b7e0b4', 1], s: { brk: 3, grit: 0.45, hp: 75, block: .7, wait: 1.1, dmg: 1, combo: 2, counter: 1 }, lines: [
    H('पहले सिद्ध करो कि तुमने मारा।', 'Pehle siddh karo ki tumne maara.', 'First prove that you hit me.'), H('ये तो ट्रिविअल ब्लॉक था।', 'Ye toh trivial block tha.', 'That block was trivial.'), H('काउंटर एग्ज़ाम्पल आ रहा है!', 'Counter example aa raha hai!', 'Here comes the counterexample!'), H('तुम्हारा तर्क ढीला है।', 'Tumhara tark dheela hai.', 'Your argument is loose.'), H('क्यू ई डी बोलने की जल्दी मत करो।', 'QED bolne ki jaldi mat karo.', 'Do not rush to say QED.'), H('रेफरी नंबर दो मैं ही हूँ।', 'Referee number do main hi hoon.', 'I am Reviewer 2.')] },
  { nick: 'Disorder Incarnate', rec: '5 wins, 0 tidy desks', tip: 'Gets wilder every second. Finish early.', win: 'Order restored. The universe objects.', strength: 6,
    look: ['Male_Adult_14', 'f_deadline', 'cool', 2, '#f0b090', 1], s: { brk: 3, grit: 0.4, hp: 85, block: .25, wait: 1.1, dmg: .9, combo: 4 }, lines: [
    H('अव्यवस्था बढ़ रही है!', 'Avyavastha badh rahi hai!', 'Disorder is increasing!'), H('मेरी टेबल देखी है? वही हाल करूँगा।', 'Meri table dekhi hai? Wahi haal karunga.', 'Seen my desk? That is your future.'), H('अब रुकना नामुमकिन है!', 'Ab rukna namumkin hai!', 'This process is irreversible!'), H('जितनी देर, उतना पागलपन।', 'Jitni der, utna pagalpan.', 'The longer it takes, the wilder I get.'), H('शांति? वो क्या होती है?', 'Shaanti? Wo kya hoti hai?', 'Equilibrium? Never heard of her.'), H('सब कुछ बिखरेगा!', 'Sab kuch bikhrega!', 'Everything shall scatter!')] },
  { nick: 'One Drop At A Time', rec: '2 wins, 90 broken burettes', tip: 'Counts drops, then one HUGE hit. Block, dodge or step away.', win: 'End point reached. He turned a lovely pink.', strength: 7,
    look: ['Male_Adult_14', 'f_infinity', 'slow', 1, '#e8a8d8', 1.04], s: { brk: 3, grit: 0.45, hp: 95, block: .15, wait: 2, dmg: 1, combo: 1, drip: 1 }, lines: [
    H('एक बूँद... और एक बूँद...', 'Ek boond... aur ek boond...', 'One drop... and one more drop...'), H('सब्र का फल गुलाबी होता है।', 'Sabr ka phal gulaabi hota hai.', 'Patience turns pink.'), H('एंड पॉइंट आने वाला है।', 'End point aane wala hai.', 'The end point is near.'), H('जल्दी मत करो, रीडिंग बिगड़ेगी।', 'Jaldi mat karo, reading bigdegi.', 'No hurry, you will spoil the reading.'), H('तीन कॉन्कॉर्डेंट थप्पड़ चाहिए।', 'Teen concordant thappad chahiye.', 'I need three concordant slaps.'), H('धीरे धीरे, फिर अचानक!', 'Dheere dheere, phir achanak!', 'Slowly, slowly, then all at once!')] },
  { nick: 'Cleared Next Semester', rec: '11 wins, 6 carried forward', tip: 'Blinks sideways. Wait, then punch.', win: 'Backlog cleared. First time in recorded history.', strength: 8,
    look: ['Female_Adult_08', '', 'walkf', 1, '#c8b0ff', 1.02], s: { brk: 2, grit: 0.35, hp: 90, block: .3, wait: .8, dmg: 1.1, combo: 3, blink: 1 }, lines: [
    H('अभी यहाँ थी, अब वहाँ!', 'Abhi yahan thi, ab wahan!', 'I was here, now I am there!'), H('अगले सेमेस्टर में पकड़ना।', 'Agle semester mein pakadna.', 'Catch me next semester.'), H('बैकलॉग की तरह वापस आऊँगी।', 'Backlog ki tarah wapas aaungi.', 'I return like a backlog.'), H('हवा में पंच मार रहे हो!', 'Hawa mein punch maar rahe ho!', 'You are boxing the air!'), H('मुझे टालना आता है।', 'Mujhe taalna aata hai.', 'I am an expert in postponing.'), H('सप्लीमेंट्री में मिलते हैं।', 'Supplementary mein milte hain.', 'See you in the supplementary.')] },
  { nick: 'Solar Powered', rec: '9 wins, 1 very long afternoon', tip: 'Heals in daylight. Keep hitting. Weaker at night.', win: 'Lights out. Please water the professor.', strength: 9,
    look: ['Female_Adult_05', '', 'strollf', 0, '#a8e890', .99], s: { brk: 2, grit: 0.3, hp: 90, block: .3, wait: .75, dmg: 1.15, combo: 3, sun: 1 }, lines: [
    H('धूप मेरा नाश्ता है।', 'Dhoop mera naashta hai.', 'Sunlight is my breakfast.'), H('क्लोरोफिल पावर!', 'Chlorophyll power!', 'Chlorophyll power!'), H('जितना मारो, उतना उगूँगी।', 'Jitna maaro, utna ugungi.', 'The more you hit, the more I grow.'), H('तुम्हें पानी की ज़रूरत है।', 'Tumhe paani ki zaroorat hai.', 'You look like you need watering.'), H('खिड़की खोलो, ताकत आने दो।', 'Khidki kholo, taakat aane do.', 'Open the window, let the power in.'), H('पत्ता भी नहीं हिला।', 'Patta bhi nahi hila.', 'Not even a leaf moved.')] },
  { nick: 'The Final Curve', rec: 'Has never lost above the mean', tip: 'As strong as you. Copies your last punch.', win: 'You beat the curve. Grade: still B minus.', strength: 12,
    look: ['Business_Male_07', 'f_curve', 'slow', 1, '#d8c060', 1.08], s: { brk: 2, grit: 0.22, hp: 100, block: .42, wait: .55, dmg: 1.2, combo: 3, copy: 1 }, lines: [
    H('तुम्हारा पंच, मेरा पंच।', 'Tumhara punch, mera punch.', 'Your punch is my punch.'), H('क्लास एवरेज ज़्यादा है, ठीक करता हूँ।', 'Class average zyada hai, theek karta hoon.', 'The class average is high. Correcting it.'), H('सब कुछ रिलेटिव है।', 'Sab kuch relative hai.', 'Everything is relative.'), H('तुम अच्छे हो, इसलिए मैं भी।', 'Tum achhe ho, isliye main bhi.', 'You are good, so I am too.'), H('कर्व के नीचे आओ।', 'Curve ke neeche aao.', 'Come under the curve.'), H('री-इवैल्यूएशन बंद है।', 'Re-evaluation band hai.', 'Re-evaluation is closed.')] },
];
const LOSE = ['You lost. It will not affect your CGPA. Probably.', 'Defeated. The professor calls this "good participation".', 'Down you went. Extra class at 6 PM.', 'You lost to someone who still uses a flip phone.', 'Result: see me after class.'];
const HALF = 3.2, DECK = .55, LIMIT = 50, BETS = [20, 50, 100], KEY = 'mm-ring';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function createRing(G) {
  const P = G.player, T = G.terrain;

  /* ---------- a flat free patch beside the Indoor Stadium ---------- */
  const okAt = (x, z) => T.inArea(x, z, 8) && !G.physics.blocked(x, z, .9) && T.surface(x, z) !== 'road' && !T.lines.some(l => polyDist(l.P, x, z) < 3);
  function spot() {
    const p = G.places.stadium; let best = null, bd = 1e9;
    for (let r = 9; r <= 80 && !best; r += 3) for (let a = 0; a < 6.28; a += 5 / r) {
      const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; let ok = true, lo = 1e9, hi = -1e9;
      for (let i = -5; ok && i <= 5; i += 2.5) for (let j = -5; j <= 9; j += 2.8) { if (!okAt(x + i, z + j)) { ok = false; break; } if (j < 6) { const h = T.heightAt(x + i, z + j); lo = Math.min(lo, h); hi = Math.max(hi, h); } }
      if (ok && hi - lo < bd) { bd = hi - lo; best = { x, z }; }
      if (best && bd < .5) break;
    }
    return best || { x: p.x + 14, z: p.z };
  }
  const C = spot(), cx = C.x, cz = C.z; let base = -1e9;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) base = Math.max(base, T.heightAt(cx + i * HALF, cz + j * HALF));
  const top = base + DECK, floor = (x, z) => Math.abs(x - cx) < HALF && Math.abs(z - cz) < HALF ? top : null;

  /* ---------- the ring, stands and banner: two or three draws ---------- */
  const art = tex(canvas(1024, 1024, g => {
    g.fillStyle = '#d8d2c2'; g.fillRect(0, 0, 1024, 768); g.strokeStyle = '#8a2f3d'; g.lineWidth = 18; g.strokeRect(40, 40, 944, 688); g.beginPath(); g.arc(512, 384, 170, 0, 7); g.stroke(); g.fillStyle = '#8a2f3d'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 76px sans-serif'; g.fillText('PEER REVIEW', 512, 350); g.font = 'bold 44px sans-serif'; g.fillText('BY FIST', 512, 430);
    g.fillStyle = '#1c2340'; g.fillRect(0, 768, 1024, 256); g.strokeStyle = '#f2a93b'; g.lineWidth = 12; g.strokeRect(14, 782, 996, 228); g.fillStyle = '#f2a93b'; g.font = 'bold 94px sans-serif'; g.fillText('FACULTY FIGHT NIGHT', 512, 872, 940); g.fillStyle = '#fff'; g.font = '46px sans-serif'; g.fillText('No attendance. Full participation.', 512, 960);
  }), { repeat: false });
  const printed = new THREE.MeshStandardMaterial({ map: art, roughness: .9 });
  const ring = new THREE.Group(); ring.position.set(cx, base, cz);
  const mat = (color, e = 0) => new THREE.MeshStandardMaterial({ color, roughness: .7, emissive: e ? color : '#000', emissiveIntensity: e || 1 });
  const add = (geo, m, x, y, z, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(0, ry, rz); o.castShadow = y > .7; o.receiveShadow = true; ring.add(o); return o; };
  const uv = (geo, v0, v1) => { const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, v0 + u.getY(i) * (v1 - v0)); return geo; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), wood = mat('#3a2e2a'), skirt = mat('#7a1f2e'), steel = mat('#555c66'), lamp = mat('#fff1c8', 1.6);
  add(box(HALF * 2 + .5, 1.6, HALF * 2 + .5), skirt, 0, DECK - .82, 0);
  add(uv(new THREE.PlaneGeometry(HALF * 2 + .4, HALF * 2 + .4).rotateX(-Math.PI / 2), .25, 1), printed, 0, DECK, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(.09, .09, 1.45, 8), sx * sz > 0 ? mat('#c8352b') : mat('#2f5fa0'), sx * HALF, DECK + .72, sz * HALF);
  ['#c8352b', '#eee6d6', '#2f5fa0'].forEach((c, i) => { const m = mat(c), y = DECK + .5 + i * .4; for (const s of [-1, 1]) { add(box(HALF * 2, .05, .05), m, 0, y, s * HALF); add(box(.05, .05, HALF * 2), m, s * HALF, y, 0); } });
  add(box(.5, .3, .9), wood, HALF + .5, .15, 1.2); add(box(.5, .15, .9), wood, HALF + .85, .08, 1.2);
  for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(.06, .1, 4.6, 6), steel, s * (HALF + 1.2), 2.3, -HALF - .9); add(box(.9, .45, .25), steel, s * (HALF + 1.2), 4.7, -HALF - .9); add(box(.76, .32, .06), lamp, s * (HALF + 1.2), 4.7, -HALF - .75); add(box(.1, 3.6, .1), steel, s * 2.75, 1.8, -HALF - .8); }
  add(uv(new THREE.PlaneGeometry(5.4, 1.35), 0, .25), printed, 0, 3.05, -HALF - .73);
  fuse([ring]); G.scene.add(ring);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) G.physics.circle(cx + sx * HALF, cz + sz * HALF, .16);

  // the ropes hold only during a bout, for walking, blows and falling bodies alike
  let live = null;
  const resolve0 = G.physics.resolve;
  G.physics.resolve = (x, z, r) => { const q = resolve0(x, z, r); if (live?.mode === 'fight' || live?.mode === 'watch') { const lx = q.x - cx, lz = q.z - cz, m = HALF - Math.min(r, .35) - .05; if (Math.abs(lx) < HALF + .5 && Math.abs(lz) < HALF + .5 && (Math.abs(lx) > m || Math.abs(lz) > m)) { q.x = cx + clamp(lx, -m, m); q.z = cz + clamp(lz, -m, m); q.hit = true; } } return q; };

  /* ---------- fighters and crowd ---------- */
  const actors = [];
  const fighter = i => actors[i] ||= (l => createActor({ model: l[0], face: l[1], gait: l[2], glasses: l[3], tint: l[4], tone: '#ffffff', scale: .95 * l[5] }))(PROFS[i].look);
  const place = (h, x, z, face) => { h.reset(); h.group.position.set(x, floor(x, z) ?? G.heightAt(x, z), z); h.group.rotation.set(0, face, 0); h.group.userData.near = true; G.scene.add(h.group); h.setPose('idle', 0, .016); };
  const drop = h => { h.reset(); h.foe = null; G.scene.remove(h.group); };
  let fans = null, cheerT = 0;
  function makeFans() {
    const n = G.lite ? 8 : 11; fans = [];
    for (let i = 0; i < n; i++) {
      const side = i % 3, k = (i / 3 | 0) - 1.4, d = HALF + 1.5 + (i % 2) * .5, x = cx + (side === 0 ? k * 1.7 + .4 : side === 1 ? -d : d), z = cz + (side === 0 ? -d - .4 : k * 1.6);
      const h = castActor(i % 2 ? 'student_f' : 'student_m', 300 + i), y = G.heightAt(x, z); h.group.position.set(x, y, z); h.group.rotation.y = Math.atan2(cx - x, cz - z); h.group.traverse(o => { if (o.isSkinnedMesh) o.castShadow = false; }); G.scene.add(h.group); h.setPose('idle', 0, .016); fans.push({ h, y, ph: i * 1.7 });
    }
  }
  const cheer = (s = 1.1) => { cheerT = Math.max(cheerT, s); };
  let fanT = 0, fanN = 0;
  function crowd(dt) {
    const d = Math.hypot(P.pos.x - cx, P.pos.z - cz), see = !P.inside && d < 60;
    if (see && !fans) makeFans(); if (!fans) return;
    if (fans[0].h.group.visible !== see) for (const f of fans) f.h.group.visible = see;
    if (!see) return; fanT += dt; fanN++; cheerT -= dt;
    fans.forEach((f, i) => { if (cheerT <= 0 && ((i + fanN) % 4 || d > 30)) return; const jump = cheerT > 0 ? Math.abs(Math.sin(fanT * 9 + f.ph)) * .16 : 0; f.h.group.position.y = f.y + jump; f.h.setPose(cheerT > 0 && i % 2 ? 'talk' : 'idle', 0, cheerT > 0 ? dt : dt * 4); });
  }

  /* ---------- screen ---------- */
  const el = (tag, cls, parent, text) => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; parent?.appendChild(n); return n; };
  const hud = el('div', 'ringhud', document.querySelector('.hud'));
  const bar = el('div', 'rg-top off', hud), info = el('b', '', bar), bars = el('div', 'rg-bars', bar);
  const side = () => { const d = el('div', 'rg-side', bars), n = el('span', '', d), f = el('i', '', el('div', 'track', d)); return { n, f }; }, sides = [side(), side()];
  const acts = el('div', 'rg-acts off', hud), tipEl = el('em', '', bar);
  const btn = (p, text, fn, cls = '') => { const b = el('button', 'rg-btn ' + cls, p, text); b.type = 'button'; b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); G.audio.ui?.(); b.blur(); fn(); }); return b; };
  const dodgeBtn = btn(acts, G.isTouch ? 'Dodge' : 'Dodge (Z)', () => dodge()), quitBtn = btn(acts, G.isTouch ? 'Quit' : 'Quit (Backspace)', () => quit());
  const big = el('div', 'rg-big off', hud), comboEl = el('div', 'rg-combo off', hud);
  const card = el('div', 'rg-card off', hud), show = (n, on) => n.classList.toggle('off', !on);
  let cardKeys = null;
  function panel(title, lines, buttons) {
    card.textContent = ''; el('h2', '', card, title); for (const [t, c] of lines) el('p', c || '', card, t); const row = el('div', 'rg-row', card); cardKeys = {};
    for (const [t, fn, key, cls] of buttons) { btn(row, t, fn, cls); if (key) cardKeys[key] = fn; }
    show(card, true); if (document.pointerLockElement) document.exitPointerLock();
  }
  const closeCard = () => { show(card, false); cardKeys = null; };
  const txt = (n, v) => { if (n._v !== v) { n._v = v; n.textContent = v; } };
  const flash = (t, s = .8) => { txt(big, t); show(big, true); bigT = s; };
  const lock = () => { if (!G.isTouch) G.renderer.domElement.requestPointerLock?.()?.catch?.(() => { }); };
  const say = (i, line) => { const L = line || deck('ring-' + i, PROFS[i].lines), t = caption(L); G.ui.subtitle(NAMES[i], t, 2.4 + t.length * .02); G.audio.say?.(['prof_epsilon', 'prof_integral', 'prof_lemma', 'prof_deadline', 'prof_infinity', 'prof_quiz', 'phd', 'prof_curve'][i], L); api.lastLine = t; };

  /* ---------- progress ---------- */
  let save = { beaten: 0 }; try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
  const nextUp = () => Math.min(save.beaten, PROFS.length - 1);

  /* ---------- menu ---------- */
  const near = () => Math.hypot(P.pos.x - cx, P.pos.z - cz), busyElse = () => G.missions.current ? 'Finish the mission first.' : G.trials.active ? 'Finish the time trial first.' : G.fun?.active || G.quick?.active ? 'One bad decision at a time.' : null;
  function menu() {
    const no = busyElse(); if (no) return G.ui.toast(no); if (live && live.mode !== 'over') return;
    end(); const i = nextUp(), p = PROFS[i];
    panel('FACULTY FIGHT NIGHT', [[`Next: ${NAMES[i]}, "${p.nick}" (${Math.min(save.beaten, 8)}/8 beaten)`], [DISCLAIMER, 'rg-small']],
      [['Fight', () => start(i), 'Enter', 'main'], ['Watch and bet', () => betMenu(), 'KeyB'], ...(save.beaten ? [['Choose professor', () => pickMenu()]] : []), ['Leave', closeCard, 'Backspace']]);
  }
  const pickMenu = () => panel('CHOOSE YOUR PROFESSOR', [], [...PROFS.slice(0, Math.min(save.beaten + 1, 8)).map((p, i) => [NAMES[i], () => start(i)]), ['Back', menu, 'Backspace']]);
  function goTo() {
    if (!G.ui.playing) return; const no = busyElse(); if (no) return G.ui.toast(no);
    if (live && live.mode !== 'over') return; G.leaveVehicle(); if (P.inside) G.enter(null); G.teleport(cx, cz + HALF + 1.6, Math.PI); G.debug.yaw = Math.PI; menu();
  }

  /* ---------- a fight ---------- */
  let bigT = 0, dodgeT = 0, dodgeWait = 0, slowUntil = 0, lastKind = 'jab', camPos = null;
  const look = new THREE.Vector3(), want = new THREE.Vector3(), aim = new THREE.Vector3();
  const body = document.body.classList;
  const human = P.human, punch0 = human.punch; human.punch = (k, at) => { const m = punch0.call(human, k, at); if (m) lastKind = k; return m; };
  function begin(o) { live = o; camPos = null; closeCard(); body.add('bout'); show(bar, true); show(acts, true); show(comboEl, false); G.fight.brawl.clear(); G.fight.brawl.hp = 100; P.human.reset(); G.leaveVehicle(); if (P.inside) G.enter(null); G.guide?.skip?.(); }
  function start(i) {
    const no = busyElse(); if (no || !G.ui.playing) return no && G.ui.toast(no), false; end();
    begin({ mode: 'fight', i, t: 0, count: 1.8, combo: 0, comboT: 0, hp: 100, state: 'intro' });
    const p = PROFS[i], h = fighter(i); G.teleport(cx - .8, cz, Math.PI / 2); G.debug.yaw = Math.PI; place(h, cx + .8, cz, -Math.PI / 2);
    live.h = h; live.foeAt = { x: cx + .8, z: cz };
    bars.classList.add('off'); show(dodgeBtn, true); txt(info, `${NAMES[i]} · "${p.nick}"`); txt(tipEl, p.tip);
    panel(NAMES[i], [[`"${p.nick}"  vs  You`, 'rg-vs'], [`Record: ${p.rec}`], [p.tip, 'rg-tip'], [DISCLAIMER, 'rg-small']], []); card.classList.add('intro'); lock(); say(i);
    return true;
  }
  function fightGo() {
    const L = live, p = PROFS[L.i]; card.classList.remove('intro'); closeCard(); L.state = 'on'; flash('FIGHT!', .7); G.audio.bell?.(1); cheer();
    const t = { h: L.h, bout: { name: NAMES[L.i], s: { ...p.s, downs: 99 } } }; L.f = G.fight.brawl.start(t, true); L.hp = L.f.hp; L.f.tm = .9; L.back = 1.4; L.next = 6; L.drip = 3; L.blink = 2; L.seenPunch = false;
  }
  function win() { const L = live; G.audio.meme?.('hero', { every: 20 }); L.state = 'ko'; L.won = true; L.f.hp = 0; const h = L.h; if (!h.down) { const dx = h.group.position.x - P.pos.x, dz = h.group.position.z - P.pos.z, d = Math.hypot(dx, dz) || 1; h.knock(dx / d * 2.4, 2.4, dz / d * 2.4, undefined, 3); } finish(); }
  function lose() { const L = live; if (!L || L.mode !== 'fight' || L.state !== 'on') return; L.state = 'ko'; L.won = false; if (!P.human.down) { const q = L.h.group.position, dx = P.pos.x - q.x, dz = P.pos.z - q.z, d = Math.hypot(dx, dz) || 1; G.fight.brawl.hp = 0; P.human.knock(dx / d * 2.4, 2.4, dz / d * 2.4, undefined, 3); } finish(); }
  function finish() {
    const L = live; L.after = 1.5; show(comboEl, false); cheer(3); G.audio.bell?.(3);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { G.slow = .35; slowUntil = performance.now() + 800; }
    flash('K.O.!', 1.2);
    if (L.won && L.i === save.beaten) { save.beaten++; store(); L.prize = 20 + L.i * 10; G.state.money += L.prize; }
  }
  function result() {
    const L = live, i = L.i, p = PROFS[i], n = i + 1; L.state = 'card'; L.mode = 'over'; G.ui.fight?.(100, null); G.fight.brawl.clear(); body.remove('bout'); body.add('boutover'); show(bar, false); show(acts, false);
    panel(L.won ? 'YOU WIN' : 'YOU LOSE', [[L.won ? p.win : deck('ring-lose', LOSE)], ...(L.prize ? [[`Prize money: ₹${L.prize}`, 'rg-tip']] : []), ...(L.won && n === PROFS.length ? [['Ladder complete. You are now on the committee.', 'rg-tip']] : [])], [
      ['Rematch' + (G.isTouch ? '' : ' (1)'), () => start(i), 'Digit1', L.won ? '' : 'main'],
      ...(n < PROFS.length && save.beaten >= n ? [['Next professor', () => start(n), 'Enter', 'main']] : []),
      ['Leave', quit, 'Backspace']]);
    if (!L.won) cardKeys.Enter = () => start(i);
  }
  function dodge() {
    if (live?.mode !== 'fight' || live.state !== 'on' || dodgeWait > 0 || P.human.down) return; const q = live.h.group.position, dx = P.pos.x - q.x, dz = P.pos.z - q.z, d = Math.hypot(dx, dz) || 1, s = Math.random() < .5 ? .7 : -.7; dodgeT = .42; dodgeWait = .9; live.hop = [dx / d - dz / d * s, dz / d + dx / d * s]; P.human.squat?.(2);
  }
  function fight(dt) {
    const L = live, h = L.h, p = PROFS[L.i], s = L.f?.s, br = G.fight.brawl;
    if (L.state === 'intro') {
      const n = Math.ceil(L.count / .6); L.count -= dt; h.setPose('idle', 0, dt); h.onGuard(.5); P.heading = Math.PI / 2; P.pos.x = cx - .8; P.pos.z = cz;
      if (L.count <= 0) fightGo(); else if (L.shown !== n) { L.shown = n; flash(String(n), .7); G.audio.ui?.(); }
      return;
    }
    const q = h.group.position, dx = P.pos.x - q.x, dz = P.pos.z - q.z, d = Math.hypot(dx, dz) || .01, f = L.f;
    if (h.down || h.stunned || L.state !== 'on' || !br.foes.includes(f)) h.setPose('idle', 0, dt);
    if (L.state === 'ko') { if ((L.after -= dt) <= 0) result(); return; }
    if (L.state !== 'on') return;
    L.t += dt; dodgeWait -= dt;
    if (dodgeT > 0) { dodgeT -= dt; if (dodgeT > .24) { const r = G.physics.resolve(P.pos.x + L.hop[0] * 5 * dt, P.pos.z + L.hop[1] * 5 * dt, .3); P.pos.x = r.x; P.pos.z = r.z; } }
    if (!P.human.down && P.speed < .6 && !h.down) P.heading += wrap(Math.atan2(-dx, -dz) - P.heading) * Math.min(1, dt * 7);
    // hits, combo and the gimmicks
    const lost = L.hp - f.hp, clean = lost >= 4;
    if (clean) { L.combo++; L.comboT = 2.2; cheer(); L.hurtAt = L.t; if (L.combo > 1) { txt(comboEl, L.combo + ' HIT COMBO'); show(comboEl, true); comboEl.classList.remove('bump'); void comboEl.offsetWidth; comboEl.classList.add('bump'); } }
    if ((L.comboT -= dt) <= 0 || br.hp < L.mine - 5) { L.combo = 0; show(comboEl, false); }
    if (br.hp < (L.mine ?? 100) - 5) cheer(.7); L.mine = br.hp;
    if (f.hp <= 0) return win();
    const up = !h.down && !h.stunned, free = up && !P.human.down, away = (vx, vz, k) => { const r = G.physics.resolve(q.x + vx * k, q.z + vz * k, .3); q.x = r.x; q.z = r.z; };
    if (L.i === 0) { if (clean) { L.slide = L.back; L.back *= .6; if (L.back < .12) L.back = 1.4; G.ui.pop('ε = ' + L.slide.toFixed(2), aim.copy(q).setY(q.y + 2)); } if (L.slide > 0 && !h.down) { const k = Math.min(L.slide, dt * 6); L.slide -= k; away(-dx / d, -dz / d, k); } }
    if (s.drip) { f.tm = 9; f.st = 'circle'; if (!h.down && !P.human.down) { L.drip -= dt; if (L.drip > 0 && L.drip < 2.4) { h.cover?.(.2); if (Math.ceil(L.drip / .6) !== L.dn) { L.dn = Math.ceil(L.drip / .6); G.ui.pop('DRIP ' + (5 - L.dn), aim.copy(q).setY(q.y + 2.1), L.dn < 2); G.audio.ui?.(); } } if (L.drip <= 0 && d > 1.35 && L.drip > -.9) away(dx / d, dz / d, Math.min(d - 1.2, dt * 5)); else if (L.drip <= 0) { h.punch('uppercut', P.human.head.getWorldPosition(new THREE.Vector3())); L.land = .32; L.drip = 4; } } else L.drip = Math.max(L.drip, 2.2);
      if (L.land > 0 && (L.land -= dt) <= 0 && up && d < 1.7) { br.hurt('uppercut', dx / d, dz / d, 50); G.ui.pop('END POINT!', aim.copy(q).setY(q.y + 2.1), true); } }
    if (s.blink && free) { L.blink -= dt; const punching = P.human.punching; if (L.blink <= 0 || (punching && !L.seenPunch && d < 1.7 && Math.random() < .3 && L.blink < 1.4)) { L.blink = 2.4; const k = Math.random() < .5 ? 1 : -1; G.fx?.puff(q.x, q.y + 1, q.z, 7, .7); away(-dz / d * k, dx / d * k, 1.25); G.fx?.puff(q.x, q.y + 1, q.z, 5, .5); G.ui.pop('BLINK!', aim.copy(q).setY(q.y + 2)); G.audio.swing?.(); } L.seenPunch = punching; }
    if (L.i === 3) { s.wait = Math.max(.2, 1.1 - L.t * .04); s.dmg = .9 + L.t * .02; h.group.rotation.z = Math.sin(L.t * (6 + L.t * .2)) * Math.min(.13, L.t * .004); }
    if (s.sun && !h.down && L.t - (L.hurtAt || 0) > 1.3 && f.hp < s.hp) { const k = G.state.night ? .8 : 3.5; f.hp = Math.min(s.hp, f.hp + k * dt); if ((L.sun = (L.sun || 0) - dt) < 0) { L.sun = 1.2; G.ui.pop(G.state.night ? '+ moonlight' : '+ SUNLIGHT', aim.copy(q).setY(q.y + 2)); } }
    if (s.copy) s.kinds = [lastKind];
    L.hp = f.hp;
    if ((L.next -= dt) <= 0 || (h.down && !L.wasDown && L.next < 4)) { L.next = 6 + Math.random() * 3; say(L.i); } L.wasDown = h.down;
    txt(info, `${NAMES[L.i]} · 0:${String(Math.max(0, Math.ceil(LIMIT - L.t))).padStart(2, '0')}`);
    if (L.t >= LIMIT) { flash('TIME!'); br.hp / 100 >= f.hp / s.hp ? win() : lose(); }
  }

  /* ---------- watch and bet ---------- */
  const chance = (a, b) => { const x = PROFS[a].strength ** 2, y = PROFS[b].strength ** 2; return x / (x + y); }, odds = p => Math.max(1.1, Math.round(95 / p) / 100);
  let pair = null;
  function pickPair() { const a = Math.random() * 8 | 0; let b = Math.random() * 7 | 0; if (b >= a) b++; return pair = [a, b]; }
  function betMenu(amount = 20, fresh = true) {
    if (fresh || !pair) pickPair(); const [a, b] = pair, p = chance(a, b);
    panel('PLACE YOUR BET', [[`${NAMES[a]} pays x${odds(p).toFixed(2)}`, 'rg-vs'], [`${NAMES[b]} pays x${odds(1 - p).toFixed(2)}`, 'rg-vs'], [`You have ₹${Math.round(G.state.money)}. Game money only. Walking out forfeits the bet.`, 'rg-small'], [DISCLAIMER, 'rg-small']], [
      ...BETS.map(v => ['₹' + v, () => betMenu(v, false), null, v === amount ? 'main' : 'pick']),
      [`Bet ₹${amount} on ${NAMES[a].split(' ').slice(1).join(' ')}`, () => watch(0, amount), 'Digit1'], [`Bet ₹${amount} on ${NAMES[b].split(' ').slice(1).join(' ')}`, () => watch(1, amount), 'Digit2'], ['Back', menu, 'Backspace']]);
  }
  function watch(on, amount) {
    const no = busyElse(); if (no) return G.ui.toast(no), false; if (!BETS.includes(amount) || !pair) return false; if (G.state.money < amount) return G.audio.meme?.('bruh', { every: 20 }), G.ui.toast('Not enough money. The fellowship is "processing".', 'bad'), false;
    const [a, b] = pair, p = chance(a, b), winner = Math.random() < p ? 0 : 1; end(); G.state.money -= amount;
    begin({ mode: 'watch', t: 0, state: 'on', on, amount, pays: odds(on ? 1 - p : p), winner, turn: 0, n: 0, next: 1.4, hp: [100, 100], ids: [a, b] });
    G.teleport(cx, cz + HALF + 1.6, Math.PI); G.debug.yaw = Math.PI; live.f = [fighter(a), fighter(b)]; place(live.f[0], cx - 1.2, cz, Math.PI / 2); place(live.f[1], cx + 1.2, cz, -Math.PI / 2);
    bars.classList.remove('off'); show(dodgeBtn, false); sides.forEach((s, k) => { txt(s.n, (k === on ? 'YOURS: ' : '') + NAMES[live.ids[k]]); s.f.style.width = '100%'; }); txt(tipEl, `₹${amount} at x${live.pays.toFixed(2)}`); flash('FIGHT!', .8); G.audio.bell?.(1); say(a); cheer(); return true;
  }
  const WIN_N = 9; // the winner lands this many blows; the loser fewer
  function watching(dt) {
    const L = live, A = L.f;
    A.forEach((h, k) => {
      const o = A[1 - k], q = h.group.position, r = o.group.position, dx = r.x - q.x, dz = r.z - q.z, d = Math.hypot(dx, dz) || .01; if (h.down) return h.setPose('idle', 0, dt);
      const goal = L.turn === k && L.state === 'on' && L.next < .7 ? 1.05 : 1.75, v = clamp((d - goal) * 3, -1.4, 1.8), sway = Math.sin(L.t * 1.3 + k * 3) * .5, to = G.physics.resolve(q.x + (dx / d * v + dz / d * sway) * dt, q.z + (dz / d * v - dx / d * sway) * dt, .3); q.x = to.x; q.z = to.z;
      h.group.rotation.y += wrap(Math.atan2(dx, dz) - h.group.rotation.y) * Math.min(1, dt * 8); h.onGuard(.5); h.setPose(Math.abs(v) > .3 ? 'walk' : 'idle', v, dt);
    });
    if (L.state === 'ko') { if ((L.after -= dt) <= 0) paid(); return; }
    L.t += dt; L.next -= dt; txt(info, `Bout on · 0:${String(Math.max(0, Math.ceil(30 - L.t))).padStart(2, '0')}`);
    if (L.hit > 0 && (L.hit -= dt) <= 0) {
      const k = L.by, a = A[k], o = A[1 - k], dx = o.group.position.x - a.group.position.x, dz = o.group.position.z - a.group.position.z, d = Math.hypot(dx, dz) || 1, at = o.head.getWorldPosition(aim);
      if (!L.clean) { o.cover?.(.4); G.audio.knock?.(.6); G.ui.pop('BLOCK', at); }
      else {
        L.hp[1 - k] = Math.max(0, L.hp[1 - k] - L.dmg); o.flinch(dx / d, dz / d, .8, k ? .5 : -.5); G.audio.smack?.(.7); cheer(.8); sides[1 - k].f.style.width = L.hp[1 - k] + '%'; G.ui.pop(deck('ring-pop', ['DHISHOOM!', 'QED!', 'CITED!', 'REJECTED!', 'PATAAK!', 'REVISE!']), at);
        if (L.hp[1 - k] <= 0) { o.knock(dx / d * 2.6, 2.6, dz / d * 2.6, undefined, 4); L.state = 'ko'; L.after = 1.8; G.audio.bell?.(3); cheer(3); flash('K.O.!', 1.2); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { G.slow = .35; slowUntil = performance.now() + 800; } }
      }
    }
    if (L.state === 'on' && L.next <= 0) {
      const a = A[L.turn], o = A[1 - L.turn]; if (Math.hypot(a.group.position.x - o.group.position.x, a.group.position.z - o.group.position.z) > 1.4 && L.next > -.6) return;
      // turns alternate, so the winner gets blow WIN_N at about 28 s; only the winner can finish
      const mine = L.turn === L.winner; L.n += mine; L.by = L.turn; L.clean = mine || Math.random() < .75; L.dmg = mine ? (L.n >= WIN_N ? 100 : 80 / (WIN_N - 1)) : 9 + Math.random() * 3;
      a.punch(mine && L.n >= WIN_N ? 'uppercut' : deck('ring-punch', ['jab', 'cross', 'hook', 'jab', 'cross']), o.head.getWorldPosition(new THREE.Vector3())); L.hit = .3; L.turn = 1 - L.turn; L.next = 1.2 + Math.random() * .25;
      if (++L.talk % 4 === 0 || !L.talk) say(L.ids[L.by]);
    }
  }
  function paid() {
    const L = live, won = L.on === L.winner, pay = won ? Math.round(L.amount * L.pays) : 0; G.state.money += pay; L.mode = 'over'; L.paid = pay; body.remove('bout'); body.add('boutover'); show(bar, false); show(acts, false);
    panel(won ? 'YOU WIN THE BET' : 'BET LOST', [[`${NAMES[L.ids[L.winner]]} wins.`, 'rg-vs'], [won ? `₹${pay} back on your ₹${L.amount}. Spend it on chai, responsibly.` : deck('ring-bet', [`₹${L.amount} gone. Like your weekend plans.`, `₹${L.amount} donated to research.`, 'Statistics warned you. You did not attend.'])]], [['Bet again', () => betMenu(L.amount), 'Enter', 'main'], ['Fight yourself', () => start(nextUp()), 'KeyB'], ['Leave', quit, 'Backspace']]);
  }

  /* ---------- ending, camera, frame ---------- */
  function end() {
    if (!live) return closeCard(); const L = live; live = null; G.slow = 1; dodgeT = 0; body.remove('bout', 'boutover'); closeCard(); card.classList.remove('intro'); show(bar, false); show(acts, false); show(big, false); show(comboEl, false);
    G.fight.brawl.clear(); if (L.mode !== 'watch') { G.fight.brawl.hp = 100; P.human.reset(); } for (const a of actors) if (a) { a.group.rotation.z = 0; drop(a); } G.ui.fight?.(G.fight.brawl.hp, null);
  }
  function quit() { const L = live; end(); if (L && L.mode !== 'over') G.ui.toast(L.mode === 'watch' ? `You left. The bookie keeps your ₹${L.amount}.` : 'Bout abandoned. The professor marks it as a proxy.'); }
  function camera(dt) {
    const L = live, a = L.mode === 'watch' || (L.mode === 'over' && L.ids) ? L.f[0].group.position : P.pos, b = (L.ids ? L.f[1] : L.h).group.position;
    const cam = G.camera, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, sep = Math.hypot(a.x - b.x, a.z - b.z), half = Math.tan(cam.fov * Math.PI / 360) * cam.aspect, dist = clamp((sep / 2 + 1) / half, 4.6, 11);
    want.set(cx + (mx - cx) * .8, top + 1.15 + dist * .26, mz + dist); if (!camPos) { camPos = want.clone(); look.set(mx, top + 1.05, mz); }
    camPos.lerp(want, 1 - Math.exp(-5 * dt)); look.lerp(aim.set(mx, top + 1.05, mz), 1 - Math.exp(-6 * dt)); cam.position.copy(camPos); cam.lookAt(look);
  }
  addEventListener('keydown', e => {
    if (e.repeat || !G.ui.playing || G.state.paused || /INPUT/.test(e.target.tagName)) return;
    if (cardKeys?.[e.code]) { e.preventDefault(); lock(); return cardKeys[e.code](); }
    if (e.code === 'Backspace' && live) quit(); if (e.code === 'KeyZ') dodge();
  });
  G.on('restartMission', () => end());

  function update(dt) {
    if (!G.ui.playing) return;
    if (slowUntil && performance.now() > slowUntil) { slowUntil = 0; G.slow = 1; }
    if (!G.state.paused) { crowd(dt); if (bigT > 0 && (bigT -= dt) <= 0) show(big, false); }
    if (!live) { if (cardKeys && near() > 12) closeCard(); return; }
    if (G.missions.current || G.trials.active || P.inside || P.vehicle || near() > 11) return end();
    if (!G.state.paused) { if (live.mode === 'fight') fight(dt); else if (live.mode === 'watch') watching(dt); else { const hs = live.ids ? live.f : [live.h]; for (const h of hs) h.setPose('idle', 0, dt); } }
    if (live) { G.debug.yaw = Math.PI; camera(dt); }
  }

  const api = {
    update, floor, open: goTo, menu, start, quit, betMenu, watch, dodge, lost: lose, NAMES, x: cx, z: cz, top,
    targets: () => live?.mode === 'fight' && live.state === 'on' ? [{ h: live.h, bout: live.f?.t.bout }] : [],
    get live() { return !!live && live.mode !== 'over'; }, get active() { return !!live && live.mode !== 'over'; },
    get dodging() { return dodgeT > 0; },
    get state() { return live; }, get beaten() { return save.beaten; }, set beaten(v) { save.beaten = v; store(); }, get pair() { return pair; },
    get offer() { return !live && !P.inside && !P.vehicle && !cardKeys && Math.abs(P.pos.x - cx) < HALF + 2.5 && Math.abs(P.pos.z - cz) < HALF + 3 && !G.missions.current && !G.trials.active ? { text: 'Fight Night: fight or bet', fn: () => { menu(); } } : null; },
  };
  return api;
}
