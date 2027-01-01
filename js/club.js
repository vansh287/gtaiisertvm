// DJ Night and Club Night in the Indoor Stadium: free dancing, Dance Battle and Be the DJ, all on the beat of a real song.
// Songs are sounds/club_*.mp3 (credits in sounds/CREDITS.txt and about.html). It runs as one of the fun games (js/fun.js)
// and puts the hall, the radio and the lights back exactly as they were when it ends.
import * as THREE from 'three';
import { createKit, clamp, rnd, pick } from './sportkit.js';
import { castSpec } from './actors.js';
import { LOOKS } from './net.js';
import { num } from './duel.js';
import { createSet, FLOOR } from './clubset.js';
import { dancer, dance, MOVES } from './clubmoves.js';

// bpm and first beat were measured from the files; every file starts on a bar. drop: the bars where the song lets go
export const SONGS = [
  { k: 'werq', t: 'Werq', by: 'Kevin MacLeod', lic: 'CC BY 4.0', bpm: 125, drop: [24] },
  { k: 'edm', t: 'EDM Detection Mode', by: 'Kevin MacLeod', lic: 'CC BY 4.0', bpm: 128, drop: [24] },
  { k: 'house', t: 'House Music Instrumental', by: 'Antti Luode', lic: 'CC BY 3.0', bpm: 130, drop: [20] },
  { k: 'trap', t: 'Dark Time', by: 'tenxsound', lic: 'CC0', bpm: 140, drop: [32] },
  { k: 'dhol', t: 'Dhol Bounce 3', by: 'Johnnydhol', lic: 'CC BY 3.0', bpm: 146, drop: [16, 32, 48] },
  { k: 'kuthu', t: 'Tamil Folk Drum Beats', by: 'Sudharsun Jayaraj', lic: 'CC BY-SA 3.0', bpm: 87.6, drop: [8, 16, 24] }
];
const song = k => SONGS.find(s => s.k === k), SETS = { dj: ['dhol', 'kuthu', 'werq', 'house', 'edm'], club: ['edm', 'house', 'trap', 'werq', 'kuthu'] };
const RIVALS = [
  { k: 'appu', n: 'Roommate Appu', how: 'easy', role: 'student_m', seed: 41, song: 'werq', from: 16, bars: 20, pay: 30, p: .45, g: .35 },
  { k: 'annan', n: 'Annan', how: 'medium', role: 'annan', seed: 1, song: 'edm', from: 12, bars: 24, pay: 60, p: .62, g: .28 },
  { k: 'banerjee', n: 'Dr Disco Banerjee', how: 'hard', role: 'prof_infinity', seed: 2, song: 'trap', from: 24, bars: 24, pay: 100, p: .8, g: .17 }
];
const L = (rom, en) => ({ rom, en, say: rom, lang: 'hi-IN' });
const BOUNCER = [L('ID card dikhao. Photo mein tum ho? Itne fresh?', 'Show your ID. Is that you in the photo? That fresh?'), L('CGPA nahi, sirf ID. Shukar karo.', 'No CGPA check, only ID. Be grateful.'), L('Chappal allowed hai. Lab coat nahi.', 'Slippers allowed. Lab coats are not.'), L('Proxy dance allowed nahi. Khud naacho.', 'No proxy dancing. Dance for yourself.'), L('Assignment submit kiya? Chalo jao, maine kuch nahi poocha.', 'Submitted the assignment? Go in, I asked nothing.')];
const DRINKS = [['Nimbu paani', 10, 4], ['Chai', 12, 20], ['Mess cold coffee', 30, 34]];
const LANE = [['two', '#ff4d6d', -Math.PI / 2], ['wiper', '#ffd60a', Math.PI], ['clap', '#2ee6a6', 0], ['bhangra', '#36c9ff', Math.PI / 2]]; // left, down, up, right
const KEYS = { ArrowLeft: 0, KeyA: 0, ArrowDown: 1, KeyS: 1, ArrowUp: 2, KeyW: 2, ArrowRight: 3, KeyD: 3 };
const CSS = `.cl-menu{position:absolute;right:calc(8px + var(--sar));top:calc(48px + var(--sat));display:grid;grid-template-columns:1fr 1fr;gap:5px;width:236px}.cl-menu .fun-btn{padding:4px 8px;font-size:12px;min-height:34px;background:#1c1533e0;border-color:#b08cff99}.cl-menu.off{display:none!important}body.fun-club .sk-btns{max-width:200px}body.fun-club .sk-btns .fun-btn{min-width:92px}
.cl-now{position:absolute;left:50%;bottom:calc(14px + var(--sab));transform:translateX(-50%);max-width:min(430px,46vw);background:#0b0816e6;border:1px solid #5ef2ff99;border-radius:10px;padding:6px 12px;text-align:center;font-size:12px;color:#d9fbff}.cl-now b{display:block;font-size:14px;color:#fff}
.cl-lane{position:absolute;pointer-events:auto;touch-action:none;border-radius:12px;background:#0b0816b8;border:1px solid #b08cff77;left:50%;transform:translateX(-50%);bottom:calc(8px + var(--sab));width:min(360px,94vw);height:min(330px,40vh)}
@media (orientation:landscape){.cl-lane{left:auto;transform:none;right:calc(10px + var(--sar));width:min(340px,34vw);height:min(420px,calc(100vh - 104px))}}
.cl-dj{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(8px + var(--sab));width:min(620px,96vw);display:grid;grid-template-columns:64px 1fr 64px;gap:8px;align-items:end;pointer-events:auto}
.cl-fader{position:relative;height:min(210px,46vh);border-radius:12px;background:#0b0816e0;border:1px solid #b08cff77;touch-action:none;cursor:ns-resize}.cl-fader i{position:absolute;left:8px;right:8px;height:22px;margin-bottom:-11px;border-radius:6px;background:#f6e7c8;box-shadow:0 2px 6px #000}.cl-fader u{position:absolute;left:2px;right:2px;height:4px;margin-bottom:-2px;background:#2ee6a6;border-radius:2px}.cl-fader span{position:absolute;left:0;right:0;top:4px;text-align:center;font:800 11px system-ui;color:#d9fbff;pointer-events:none}
.cl-mid{display:grid;grid-template-columns:1fr 1fr;gap:6px}.cl-mid .fun-btn{min-height:46px;touch-action:manipulation;background:#2b1d55}.cl-mid .fun-btn.main{background:#c2261d;border-color:#ffd27a;font-size:18px}
.cl-crowd{grid-column:1/-1;height:16px;border-radius:8px;background:#0b0816e0;border:2px solid #f6e7c8;overflow:hidden;position:relative}.cl-crowd b{display:block;height:100%;width:40%;background:linear-gradient(90deg,#ff4d6d,#ffd60a,#2ee6a6)}.cl-beats{grid-column:1/-1;display:flex;gap:4px}.cl-beats i{flex:1;height:7px;border-radius:4px;background:#ffffff33}.cl-beats i.on{background:#5ef2ff}.cl-beats i:last-child.on{background:#ff4d6d}
.cl-photo{display:block;max-width:100%;max-height:46vh;margin:8px auto;border:8px solid #fff;border-bottom-width:28px;box-shadow:0 4px 14px #0006;transform:rotate(-1.5deg)}
body.fun-club .topbtns .night{display:none}body.fun-club .toasts{top:calc(100px + var(--sat))}
@media (orientation:portrait){.cl-menu{top:calc(106px + var(--sat));grid-template-columns:1fr 1fr 1fr;width:min(96vw,374px)}.cl-now{bottom:auto;top:calc(184px + var(--sat));max-width:90vw;width:max-content}body.fun-club .toasts{top:calc(236px + var(--sat))}body.fun-club .subtitle{bottom:calc(190px + var(--sab));top:auto}}
@media (orientation:landscape) and (max-height:430px){.cl-now{bottom:calc(6px + var(--sab));max-width:34vw}.cl-fader{height:min(190px,48vh)}.cl-mid .fun-btn{min-height:40px}body.fun-club .subtitle{top:calc(92px + var(--sat));bottom:auto}}`;

export function createClub(F) {
  const { G, el, btn, show, txt } = F, P = G.player, K = createKit(F, 'club');
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));
  const menu = el('div', 'cl-menu', K.root), now = el('div', 'cl-now off', K.root), nowB = el('b', '', now), nowS = el('span', '', now);
  let calm = false; try { calm = (localStorage.getItem('mm-calm') ?? (matchMedia('(prefers-reduced-motion: reduce)').matches ? '1' : '0')) === '1'; } catch { }
  let S = null, set = null, crowd = null, stands = null;

  /* ---------- the song and its clock ---------- */
  let au = null, wet = null, cur = null, clock = 0, on = false, nowT = 0, radio = null;
  const vol = () => G.audio?.muted ? 0 : clamp((G.audio?.music?.vol ?? .5) * 1.5, 0, 1);
  function player() {
    if (au) return au; au = new Audio(); au.preload = 'auto';
    // on the web the song goes through two filters, so that the faders in Be the DJ can really muffle it
    const N = G.audio?.nodes; if (location.protocol !== 'file:' && N?.ctx) try { const c = N.ctx, src = c.createMediaElementSource(au), lp = c.createBiquadFilter(), ls = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; ls.type = 'lowshelf'; ls.frequency.value = 180; src.connect(lp); lp.connect(ls); ls.connect(c.destination); wet = { lp, ls, c }; } catch { wet = null; }
    return au;
  }
  const filter = (a, b) => { if (!wet) return; wet.lp.frequency.setTargetAtTime(a === null ? 20000 : 260 * Math.pow(2, a * 6.3), wet.c.currentTime, .05); wet.ls.gain.setTargetAtTime(b === null ? 0 : (b - .6) * 20, wet.c.currentTime, .05); };
  const play = () => { if (on && au.paused && !document.hidden) { wet?.c.resume?.(); au.play().catch(() => { }); } };
  const halt = () => { if (au && !au.paused) au.pause(); };
  function load(key, at = 0, announce = true) {
    player(); cur = song(key); on = true; clock = at; au.src = `sounds/club_${key}.mp3`; au.volume = vol(); au.muted = !!G.audio?.muted;
    if (at > 0) { const src = au.src; au.addEventListener('loadedmetadata', () => { if (au.src === src) au.currentTime = Math.max(0, clock); }, { once: true }); }
    play(); if (announce) { txt(nowB, '\u266A Now playing: ' + cur.t); txt(nowS, `${cur.by} \u00b7 ${cur.lic}`); show(now, true); nowT = 6; set?.say('NOW PLAYING', cur.t, 4); }
  }
  const seek = t => { clock = t; if (au && au.readyState > 0) au.currentTime = Math.max(0, t); };
  // the song's own time is what counts, even when frames are slow: the step comes from the wall clock, not from the game's
  let tickAt = 0;
  function tickClock() {
    const nowMs = performance.now(), dt = clamp((nowMs - tickAt) / 1000, 0, .25); tickAt = nowMs;
    au.muted = !!G.audio?.muted; const v = vol(); if (Math.abs(au.volume - v) > .02) au.volume = v;
    play();
    // still loading: a battle holds its count-in; otherwise, and when the browser will not play, the lights carry on
    if (au.seeking || au.readyState < 3) { if (S.mode !== 'battle' || S.duel || (S.stall += dt) > 5) clock += dt; return; }
    if (au.paused) { clock += dt; return; }
    const t = au.currentTime, e = t - (clock + dt); clock = Math.abs(e) > .09 ? t : clock + dt + e * .2;
  }
  const beat = () => cur ? clock * cur.bpm / 60 : 0;
  // how many beats to the next drop, and since the last one
  const drops = () => { const b = beat(); let to = 1e9, since = 1e9; for (const d of cur.drop) { const x = d * 4 - b; if (x >= 0) to = Math.min(to, x); else since = Math.min(since, -x); } return { to, since }; };
  const hush = () => { const M = G.audio?.music; if (M && !radio) { radio = { M, up: M.update }; M.update = () => M.hide(); M.hide(); } };
  const unhush = () => { if (radio) { radio.M.update = radio.up; radio = null; } };
  document.addEventListener('visibilitychange', () => { if (S && document.hidden) halt(); });

  /* ---------- the hall, before and after ---------- */
  function dress(style) {
    const r = S.room, hemi = G.scene.children.find(o => o.isHemisphereLight);
    if (!S.was) {
      S.was = { people: r.humans, lights: r.lights, hemi, i: hemi?.intensity, c: hemi?.color.clone(), gc: hemi?.groundColor.clone(), env: G.scene.environmentIntensity, fog: G.scene.fog?.density, fc: G.scene.fog?.color.clone(), lit: r.g.children.filter(o => o.isMesh && o.material.isMeshBasicMaterial).map(o => [o.material, o.material.color.clone()]) };
      for (const h of r.humans || []) h.group.visible = false; r.humans = [];
      S.lamps = [[r.ox, r.y + 5, r.oz - 9, 30, 16], [r.ox, r.y + 4.5, r.oz - 2, 22, 15]]; r.lights = S.lamps;
    }
    const club = style === 'club';
    if (hemi) { hemi.intensity = club ? .55 : .7; hemi.color.set(club ? '#6a5cff' : '#ffd9ae'); hemi.groundColor.set(club ? '#220a33' : '#4a2c20'); }
    G.scene.environmentIntensity = club ? .1 : .15; if (G.scene.fog) { G.scene.fog.density = club ? .017 : .007; G.scene.fog.color.set(club ? '#150a2e' : '#1d1018'); }
    for (const [mat, c] of S.was.lit) mat.color.copy(c).multiplyScalar(club ? .16 : .34);
    lamps(true);
  }
  function lamps(now_) {
    const pool = G.lampPool || [], p = set.pal(), bar = Math.floor(beat() / (calm ? 16 : 4)), f = beat() % 1;
    for (let i = 0; i < pool.length; i++) { const l = pool[i], s = S.lamps[i]; if (!s) { l.intensity = 0; continue; } l.position.set(s[0], s[1], s[2]); l.distance = s[4]; l.color.set(p[(bar + i * 3) % 6]); l.intensity = s[3] * (set.style === 'club' ? 1 : .8) * (calm ? .8 : .85 + .3 * Math.max(0, 1 - f * 2)); }
  }
  function undress() {
    const w = S.was, r = S.room; if (!w) return;
    r.humans = w.people; r.lights = w.lights; for (const h of r.humans || []) h.group.visible = h.cast !== 'vansh';
    if (w.hemi) { w.hemi.intensity = w.i; w.hemi.color.copy(w.c); w.hemi.groundColor.copy(w.gc); }
    G.scene.environmentIntensity = w.env; if (G.scene.fog) { G.scene.fog.density = w.fog; G.scene.fog.color.copy(w.fc); }
    for (const [mat, c] of w.lit) mat.color.copy(c);
    for (const l of G.lampPool || []) { l.intensity = 0; l.color.set('#fff0d8'); }
    S.was = null;
  }

  /* ---------- the people ---------- */
  const W = (x, z) => [S.room.ox + x, S.room.y, S.room.oz + z];
  function makePeople() {
    const n = G.quality === 'high' && !G.lite ? 26 : G.quality === 'med' && !G.lite ? 20 : 14, spots = [], marks = new Set(); let seed = 7, k = 0;
    let s = 99; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let tries = 0; tries < 900 && spots.length < n - 2; tries++) {
      const x = -6.4 + R() * 12.8, z = -8.4 + R() * 12, gap = n > 20 ? 1.05 : 1.35;
      if ((Math.abs(x) < 2.3 && z > -4.6) || (x > 5 && z > 2.5)) continue; if (spots.some(q => Math.hypot(q[0] - x, q[1] - z) < gap)) continue; spots.push([x, z]);
    }
    spots.push([-3.1, -3.2], [3.1, -3.4]);
    for (const [x, z] of spots) {
      let role; for (; ;) { role = ['student_m', 'student_f', 'student_m', 'student_f', 'senior'][k % 5]; const m = castSpec(role, ++seed, true).mark; if (!marks.has(m)) { marks.add(m); break; } }
      const face = R() < .68 ? Math.PI + (R() - .5) * .9 : Math.atan2(-x, -3 - z) + (R() - .5), shy = k % 7 === 3;
      S.jobs.push({ role, seed, crowd: true, done: h => { const d = dancer(h, ...W(x, z), face, (R() - .5) * .14, .75 + R() * .45); d.set = shy ? ['shy', 'shy', 'two'] : [0, 1, 2].map(() => MOVES[R() * MOVES.length | 0]); S.crowd.push(d); } }); k++;
    }
    const extra = (key, role, sd, x, z, y, face, move) => S.jobs.push({ role, seed: sd, done: h => { const d = dancer(h, S.room.ox + x, S.room.y + y, S.room.oz + z, face); d.move = move; d.key = key; S.extras.push(d); if (key === 'dj') { S.phones = headphones(h); } if (key.startsWith('dhol')) d.drum = drum(h); } });
    extra('dj', 'prof_lemma', 7, 0, -11.45, .93, 0, 'deck');
    extra('bouncer', 'guard', 3, 6.6, 4.4, 0, -1.9, 'cross');
    extra('bar', 'shopkeeper', 2, -8.7, 1.5, 0, Math.PI / 2, 'two');
    extra('dhol1', 'student_m', 88, -4.2, -8.2, 0, .35, 'sticks');
    extra('dhol2', 'student_m', 93, 4.2, -8.2, 0, -.35, 'sticks');
  }
  const stuff = [];
  function headphones(h) {
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#2b2b36' }), c = new THREE.MeshBasicMaterial({ color: '#ff2bd6' });
    g.add(new THREE.Mesh(new THREE.TorusGeometry(.12, .018, 6, 16, Math.PI), m)); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .05, 12).rotateZ(Math.PI / 2), c); e.position.set(s * .12, -.01, 0); g.add(e); }
    G.scene.add(g); stuff.push(g); return { g, h };
  }
  function drum(h) {
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .62, 14).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b0561f', roughness: .6 })));
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(.23, 14).rotateY(s * Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#efe3c4', side: THREE.DoubleSide })); e.position.x = s * .315; g.add(e); }
    g.position.set(0, .98, .33); h.group.add(g); stuff.push(g); return g;
  }
  // a few new faces each frame, so that going in never freezes the picture
  function work() { for (let i = 0; i < 2 && S.jobs.length; i++) { const j = S.jobs.shift(), h = K.man(j.role, j.seed); h.group.userData.near = false; h.group.traverse(o => { if (o.isMesh) o.castShadow = false; }); j.done(h); } }

  /* ---------- in and out ---------- */
  function start(mode, duel) {
    G.enter('stadium', 'stadium'); const room = G.interiors.current;
    S = { room, duel: duel || null, mode: 'pick', t: 0, jobs: [], crowd: [], extras: [], hype: 0, move: 'two', moveT: 0, x: 0, z: -1.2, face: Math.PI, slow: 0, intro: 3, joke: 6, dbeat: 0, frame: 0, style: mode === 'club' || duel ? 'club' : 'dj' };
    if (!set) { set = createSet(G, G.quality === 'low' || G.lite); } room.g.add(set.g); set.g.visible = true;
    K.open(); hush(); player(); set.setStyle(S.style, calm); dress(S.style); makePeople();
    const me = K.me; me.reset(); S.me = dancer(me, ...W(0, -1.2), Math.PI); me.group.visible = true;
    if (!stands) { const at = []; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) for (let z = -11; z <= 13; z += 1.5) if (Math.random() < (G.quality === 'low' ? .35 : .55)) at.push([...W(s * (9.2 + k * 1.15), z + rnd(-.2, .2)), -s * Math.PI / 2]); for (const p of at) p[1] += .45 * (1 + Math.round((Math.abs(p[0] - room.ox) - 9.2) / 1.15)); stands = K.crowd(at); S.stick = at; glow(at); }
    stands.show(true); glowM.visible = true;
    hud(); S.stall = 0;
    if (duel) { S.intro = 0; versus(duel); }
    else if (mode === 'dj' || mode === 'club') party(mode);
    else choose();
  }
  let glowM = null, glowAt = null;
  function glow(at) {
    glowAt = at; glowM = new THREE.InstancedMesh(new THREE.BoxGeometry(.035, .34, .035), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), at.length); glowM.frustumCulled = false;
    const c = new THREE.Color(); for (let i = 0; i < at.length; i++) glowM.setColorAt(i, c.set(['#39ff88', '#ff3df0', '#3dd9ff', '#ffe23d'][i % 4])); G.scene.add(glowM);
  }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), AX = new THREE.Vector3(0, 0, 1);
  function stop() {
    if (!S) return;
    on = false; halt(); filter(null, null); au?.removeAttribute('src'); au?.load(); unhush(); G.slow = 1;
    for (const o of stuff.splice(0)) { o.removeFromParent(); o.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); }
    undress(); set.g.visible = false; set.g.removeFromParent(); stands?.show(false); if (glowM) glowM.visible = false;
    clearUI(); show(now, false); K.close(); S = null;
  }
  const clearUI = () => { menu.textContent = ''; K.btns.textContent = ''; S?.lane?.remove(); S?.desk?.remove(); if (S) S.lane = S.desk = null; K.stick(false); K.on = {}; };
  function hud() { K.score(S.style === 'dj' ? 'DJ Night' : 'Club Night', 'Indoor Stadium'); }
  function choose() {
    F.showCard('Party tonight: Indoor Stadium', 'Free entry. Attendance will not be taken. Pick a night.', [['DJ Night (hostel fest, dhol)', () => party('dj')], ['Club Night (neon and lasers)', () => party('club')], ['Song credits', () => credits(choose)], ['Not tonight', () => F.end()]]);
  }
  function credits(back) { F.showCard('The songs, and who made them', SONGS.map(s => `\u266A ${s.t} \u2014 ${s.by} (${s.lic})`).join('\n') + '\n\nEach was cut to a loop and levelled. Full links are on the About page.', [['Back', back]]); }

  /* ---------- the party itself: just dance ---------- */
  function party(style) {
    const first = S.mode === 'pick'; S.mode = 'free'; S.duel = null; clearUI(); K.duel(null); K.untag(); if (S.rival) { S.rival.h.group.visible = false; S.rival = null; }
    if (style && style !== S.style) { S.style = style; set.setStyle(style, calm); dress(style); }
    hud(); K.balls([]); filter(null, null); place();
    if (first || !on) { S.set = 0; load(SETS[S.style][0]); }
    btn(menu, 'Dance Battle', battleCard); btn(menu, 'Be the DJ', deejay); btn(menu, 'Song request', request); btn(menu, 'Hero photo', hero);
    btn(menu, S.style === 'dj' ? 'Club Night' : 'DJ Night', () => { party(S.style === 'dj' ? 'club' : 'dj'); S.set = 0; load(SETS[S.style][0]); });
    S.calmB = btn(menu, '', () => { calm = !calm; try { localStorage.setItem('mm-calm', calm ? '1' : '0'); } catch { } set.setStyle(S.style, calm); calmLabel(); }); calmLabel();
    S.bar = DRINKS.map(([n, c, k]) => { const b = btn(menu, `${n} \u20b9${c}`, () => drink(n, c, k), 'off'); return b; });
    const mv = (t, m) => { const b = K.button(t, () => { S.move = m; S.moveT = 6; G.audio.meme?.('pop', { vol: .4 }); }); b.dataset.move = m; };
    mv('Bhangra', 'bhangra'); mv('Nagin', 'nagin'); mv('Floor wiper', 'wiper'); mv('Clap', 'clap');
    K.stick(true); K.tip(G.isTouch ? '' : 'WASD walk \u00b7 1 to 4 dance moves');
    S.tipT = 6;
  }
  // where you and DJ Lemma stand: on the floor, or both behind the desk
  function place(deck) {
    const r = S.room, dj = S.extras.find(d => d.key === 'dj'); if (dj) dj.x = r.ox + (deck ? 1.75 : 0);
    Object.assign(S.me, deck ? { x: r.ox, y: r.y + .93, z: r.oz - 11.45, face: 0 } : { y: r.y });
  }
  const calmLabel = () => { txt(S.calmB, calm ? 'Calm lights: on' : 'Calm lights: off'); S.calmB.setAttribute('aria-pressed', calm); };
  function drink(n, cost, caf) { if (G.state.money < cost) return G.ui.toast('Not enough money. The bar does not take CGPA.', 'bad'); G.state.money -= cost; G.state.caffeine = Math.min(100, G.state.caffeine + caf); G.audio.meme?.('aww', { vol: .5 }); G.ui.toast(n + ' in hand. Dance responsibly.', 'good'); S.move = 'two'; }
  function request() {
    F.showCard('Song request', 'DJ Lemma accepts requests. Sometimes.', [...SONGS.map(s => [`${s.t} \u2014 ${s.by}`, () => { load(s.k); S.set = Math.max(0, SETS[S.style].indexOf(s.k)); }]), ['Credits', () => credits(request)], ['Back', null]]);
  }
  function hero() { if (S.slow > 0) return; S.slow = 3.2; S.shot = false; S.move = 'freeze'; S.moveT = 3.2; menu.classList.add('off'); K.btns.classList.add('off'); G.audio.meme?.('wow'); }
  function snap() {
    S.shot = true; let url = ''; const hemi = S.was?.hemi, was = hemi?.intensity; if (hemi) { hemi.intensity = 2.1; hemi.color.set('#fff2e6'); } try { G.renderer.render(G.scene, G.camera); url = G.renderer.domElement.toDataURL('image/jpeg', .86); } catch { } if (hemi) { hemi.intensity = was; hemi.color.set(S.style === 'club' ? '#6a5cff' : '#ffd9ae'); }
    F.showCard('Hero pose', url ? 'For the family group. Or never.' : 'The camera was shy this time.', [['Back to the party', null]]);
    const c = F.hud.querySelector('.fun-card>div'); if (c && url) { const i = el('img', 'cl-photo'); i.src = url; i.alt = 'Your hero pose'; c.insertBefore(i, c.querySelector('button')); const a = el('a', 'fun-btn', null, 'Save photo'); a.href = url; a.download = 'hero-pose.jpg'; a.style.textDecoration = 'none'; c.appendChild(a); S.photo = url.length; }
  }

  /* ---------- Dance Battle ---------- */
  function battleCard() {
    const friends = [...(G.net?.peers.values() || [])].slice(0, 3);
    F.showCard('Dance Battle', 'Arrows fall to the line on the beat. Tap that column (or swipe that way, or use the arrow keys). Your body does the rest.', [...friends.map(p => ['Battle ' + p.name, () => G.net.duel.setup('club', p.id)]), ...RIVALS.map(r => [`${r.n} (${r.how})` + (K.best.get(r.k) ? ` \u00b7 best ${K.best.get(r.k)}` : ''), () => battle(r)]), ['Back', null]]);
  }
  function battle(r, opt = {}) {
    const duel = S.duel; S.mode = 'battle'; S.stall = 0; place(); clearUI(); show(now, false); K.tip(''); S.move = 'two';
    const s = song(r.song), per = 60 / s.bpm, b0 = r.from * 4, b1 = (r.from + r.bars) * 4, lv = RIVALS.indexOf(r);
    let seed = 1234 + lv * 77 + (Math.random() * 1e6 | 0); const R = duel ? duel.rng('chart') : () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const notes = []; let last = -1, run = 0;
    for (let b = b0; b < b1 - 2; b += lv === 0 && !duel ? 2 : 1) {
      const put = at => { let l = R() * 4 | 0; if (l === last && ++run > 1) l = (l + 1 + (R() * 3 | 0)) % 4; if (l !== last) run = 0; last = l; notes.push({ b: at, l, v: 0 }); };
      if ((lv === 1 || duel) && R() < .22 && b > b0) continue; put(b); if (lv === 2 && !duel && R() < .3) put(b + .5);
    }
    if (!duel) btn(menu, 'Back to the party', () => party());
    const B = S.B = { r, per, b0, b1, notes, i: 0, ri: 0, score: 0, combo: 0, best: 0, rs: 0, rc: 0, n: [0, 0, 0], say: '', sayT: 0, done: 0, rMove: 'two', rT: 0, mT: 0, sent: 0, end: null, theirs: null, from: r.from * 240 / s.bpm, at: opt.at ?? null };
    const look = duel ? LOOKS[duel.foe.look] || LOOKS[0] : [r.role, r.seed], h = K.man(look[0], look[1]); h.group.userData.near = false; h.group.traverse(o => { if (o.isMesh) o.castShadow = false; });
    S.rival = dancer(h, ...W(1.05, -3), 0); B.name = duel ? duel.foe.name : r.n; K.untag(); K.tag(h, B.name);
    Object.assign(S.me, { x: S.room.ox - 1.05, z: S.room.oz - 3, face: 0 });
    load(r.song, B.from - 4 * per, false); txt(nowB, '\u266A Now playing: ' + s.t); txt(nowS, `${s.by} \u00b7 ${s.lic}`); show(now, true); nowT = 4; set.say('DANCE BATTLE', 'vs ' + B.name, 3);
    const lane = S.lane = el('canvas', 'cl-lane', K.root); lane.setAttribute('aria-label', 'Dance arrows: tap a column on the beat');
    lane.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const q = lane.getBoundingClientRect(); press(clamp((e.clientX - q.left) / q.width * 4 | 0, 0, 3)); });
    K.on.swipe = d => press(Math.abs(d.dx) > Math.abs(d.dy) ? d.dx < 0 ? 0 : 3 : d.dy < 0 ? 2 : 1);
    G.audio.meme?.('drumroll', { vol: .6 });
  }
  function judge(q, note) { const B = S.B; note.v = q; B.n[q - 1]++; if (q === 3) { B.combo = 0; B.say = 'MISS'; S.move = 'stumble'; B.mT = .8; } else { B.combo++; B.best = Math.max(B.best, B.combo); B.score += Math.round((q === 1 ? 100 : 60) * (1 + Math.min(B.combo, 30) / 30)); B.say = q === 1 ? 'PERFECT' : 'GOOD'; S.move = LANE[note.l][0]; B.mT = 2 * B.per; if (B.combo % 10 === 0) { G.audio.meme?.('applause', { vol: .7 }); set.burst(.25); } } B.sayT = .6; }
  function press(l) {
    const B = S?.B; if (S?.mode !== 'battle' || B.done) return; const t = clock; B.tap = l; B.tapT = .14;
    let hit = null; for (let i = B.i; i < B.notes.length; i++) { const n = B.notes[i], e = t - n.b * B.per; if (e < -.18) break; if (!n.v && n.l === l && Math.abs(e) <= .18) { hit = n; break; } }
    if (!hit) { if (t > B.b0 * B.per - .2) { B.combo = 0; B.say = ''; } return; }
    const e = Math.abs(t - hit.b * B.per); hit.err = t - hit.b * B.per; judge(e <= .08 ? 1 : 2, hit);
  }
  function stepBattle(dt) {
    const B = S.B, D = S.duel, t = clock, bt = beat();
    // against a friend both phones follow the shared clock: `at` is when the first bar of the battle begins
    if (D) { if (B.at === null) return void (on && seek(B.from - 4 * B.per)); const want = B.from - (B.at - D.now()); if (Math.abs(want - t) > .09 && !document.hidden && want > 0) seek(want); }
    while (B.i < B.notes.length && (B.notes[B.i].v || t - B.notes[B.i].b * B.per > .18)) { const n = B.notes[B.i++]; if (!n.v) judge(3, n); }
    if (!D) while (B.ri < B.notes.length && t >= B.notes[B.ri].b * B.per) { const n = B.notes[B.ri++], x = Math.random(); if (x < B.r.p + B.r.g) { B.rc++; B.rs += Math.round((x < B.r.p ? 100 : 60) * (1 + Math.min(B.rc, 30) / 30)); S.rival.move = LANE[n.l][0]; } else { B.rc = 0; S.rival.move = 'stumble'; } }
    if ((B.mT -= dt) <= 0 && !B.done) S.move = 'two';
    B.sayT -= dt; B.tapT -= dt; S.hype = clamp(B.combo / 14, 0, 1);
    K.score(`You ${B.score}`, `${B.name} ${B.rs}` + (B.combo > 1 ? ` \u00b7 combo ${B.combo}` : ''));
    if (D && (B.sent -= dt) <= 0) { B.sent = 1; D.send('sc', { s: B.score, m: S.move }); }
    if (!B.done && bt >= B.b1) { B.done = .001; S.move = 'freeze'; S.rival.move = 'freeze'; S.lane?.remove(); S.lane = null; set.burst(1); G.audio.meme?.('airhorn'); G.audio.meme?.('applause'); set.say('FREEZE!', B.score + ' points', 4); D?.send('end', { s: B.score }); }
    if (B.done) { B.done += dt; if (B.done > 3.2 && (!D || B.theirs !== null || B.done > 9)) result(); }
    else drawLane(t, bt);
  }
  function result() {
    const B = S.B, D = S.duel; if (S.mode !== 'battle') return; S.mode = 'result';
    const them = D ? B.theirs ?? B.rs : B.rs, won = B.score > them, tie = B.score === them, up = !D && K.best.set(B.score, B.r.k), money = won && !D ? B.r.pay : 0;
    G.audio.meme?.(won ? 'victory' : 'sad');
    K.finish(tie ? 'A dead tie' : won ? 'You win the battle' : `${B.name} wins`, `${B.score} \u2013 ${them}\nPerfect ${B.n[0]} \u00b7 Good ${B.n[1]} \u00b7 Miss ${B.n[2]} \u00b7 longest combo ${B.best}` + (up ? '\nYour best so far.' : '') + (won ? '\nThe video is already in every hostel group.' : '\nSay you had new slippers on.'), money,
      D ? D.buttons() : [['Again', () => battle(B.r)], ['Back to the party', () => party()], ['Leave', () => F.end()]]);
  }
  function versus(D) {
    S.mode = 'wait'; set.setStyle('club', calm); dress('club'); K.duel(D); clearUI(); K.score('Dance Battle', 'vs ' + D.foe.name); K.tip('Waiting for ' + D.foe.name + '\u2026');
    player().src = 'sounds/club_edm.mp3'; au.muted = true; au.play().then(() => { if (S?.mode === 'wait') au.pause(); }, () => { });
    const go = at => { if (S?.duel !== D || S.mode !== 'wait') return; K.tip(''); battle(RIVALS[1], { at }); };
    D.on('sc', d => { const B = S?.B; if (!B) return; B.rs = num(d.s, 0, 1e6, B.rs); if (S.rival && !B.done) S.rival.move = /^(two|wiper|clap|bhangra|stumble)$/.test(d.m) ? d.m : 'two'; });
    D.on('end', d => { const B = S?.B; if (B) B.theirs = B.rs = num(d.s, 0, 1e6, B.rs); });
    if (D.me === 'a') setTimeout(() => { if (S?.duel !== D) return; const at = D.now() + 4.5; D.send('go', { at }); go(at); }, 900);
    else D.on('go', d => { const at = num(d.at, D.now() - 2, D.now() + 12, D.now() + 4); go(at); });
  }
  function toComputer() { if (!S) return; S.duel = null; K.duel(null); if (S.mode === 'wait') { K.tip(''); party(); } else if (S.B) S.B.ri = S.B.notes.findIndex(n => n.b * S.B.per > clock) >>> 0; }

  function drawLane(t, bt) {
    const B = S.B, c = S.lane; if (!c) return; const w = c.clientWidth, h = c.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const cw = w / 4, hit = h - 40, speed = (hit - 10) / 1.7, r = Math.min(24, cw * .34), f = bt - Math.floor(bt);
    const arrow = (x, y, s, rot) => { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.moveTo(0, -s); g.lineTo(s, 0); g.lineTo(s * .42, 0); g.lineTo(s * .42, s); g.lineTo(-s * .42, s); g.lineTo(-s * .42, 0); g.lineTo(-s, 0); g.closePath(); g.restore(); };
    for (let i = 0; i < 4; i++) { const x = cw * (i + .5); g.fillStyle = B.tap === i && B.tapT > 0 ? LANE[i][1] + '55' : i % 2 ? '#ffffff0a' : '#ffffff05'; g.fillRect(cw * i, 0, cw, h); arrow(x, hit, r * (1.04 + .1 * Math.max(0, 1 - f * 3)), LANE[i][2]); g.strokeStyle = LANE[i][1]; g.lineWidth = 3; g.stroke(); }
    g.fillStyle = '#ffffff30'; g.fillRect(0, hit, w, 1.5);
    for (let i = B.i; i < B.notes.length; i++) { const n = B.notes[i], y = hit - (n.b * B.per - t) * speed; if (y < -r) break; if (n.v && n.v < 3) continue; arrow(cw * (n.l + .5), y, r, LANE[n.l][2]); g.fillStyle = n.v === 3 ? '#666a' : LANE[n.l][1]; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (B.sayT > 0 && B.say) { g.font = '900 30px system-ui, sans-serif'; g.lineWidth = 5; g.strokeStyle = '#000c'; const y = h * .46; g.strokeText(B.say, w / 2, y); g.fillStyle = B.say === 'PERFECT' ? '#5dffb0' : B.say === 'GOOD' ? '#ffe27a' : '#ff6a6a'; g.fillText(B.say, w / 2, y); if (B.combo > 2) { g.font = '800 17px system-ui, sans-serif'; g.strokeText('x' + B.combo, w / 2, y + 28); g.fillStyle = '#fff'; g.fillText('x' + B.combo, w / 2, y + 28); } }
    const lead = B.b0 - bt; if (lead > 0) { g.font = '900 54px system-ui, sans-serif'; g.fillStyle = '#fff'; g.fillText(lead > 4 ? 'Ready' : String(Math.ceil(lead)), w / 2, h * .4); }
    g.fillStyle = '#5ef2ff'; g.fillRect(0, 0, w * clamp((bt - B.b0) / (B.b1 - B.b0), 0, 1), 4);
  }

  /* ---------- Be the DJ ---------- */
  function deejay() {
    F.showCard('Be the DJ', 'DJ Lemma needs a break. Push both faders up along with the green marks, roll the drums in the last bar, and hit DROP exactly on the first beat. Three drops.' + (K.best.get('dj') ? `\n\nBest crowd: ${K.best.get('dj')}` : ''), [['Take the deck', desk], ['Back', null]]);
  }
  function desk() {
    S.mode = 'dj'; clearUI(); show(now, false); K.tip(''); place(true); S.move = 'deck';
    const s = song('edm'), J = S.J = { a: .3, b: .3, ta: .3, meter: 45, n: 0, hits: 0, rolled: false, horn: false, scr: 0, lastPad: -9, drops: [96, 128, 160], fired: 0, done: 0, note: 0 };
    btn(menu, 'Back to the party', () => party()); load('edm', 64 * 60 / s.bpm, false); txt(nowB, '\u266A Now playing: ' + s.t); txt(nowS, `${s.by} \u00b7 ${s.lic}`); show(now, true); nowT = 3.5;
    const d = S.desk = el('div', 'cl-dj', K.root);
    const fader = (name, key) => { const f = el('div', 'cl-fader'), cap = el('span', '', f, name), mark = el('u', '', f), knob = el('i', '', f); let id = null; const at = e => { const q = f.getBoundingClientRect(); J[key] = clamp(1 - (e.clientY - q.top - 18) / (q.height - 30), 0, 1); };
      f.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); id = e.pointerId; try { f.setPointerCapture(id); } catch { } at(e); }); f.addEventListener('pointermove', e => { if (e.pointerId === id) at(e); }); for (const n of ['pointerup', 'pointercancel']) f.addEventListener(n, () => id = null); f.setAttribute('aria-label', name + ' fader'); J['k' + key] = knob; J['m' + key] = mark; return f; };
    d.appendChild(fader('FILTER', 'a'));
    const mid = el('div', 'cl-mid', d); J.beats = el('div', 'cl-beats', mid); for (let i = 0; i < 8; i++) el('i', '', J.beats);
    for (const [t, k, c] of [['Airhorn', 'horn', ''], ['Drum roll', 'roll', ''], ['Scratch', 'scratch', ''], ['DROP', 'drop', 'main']]) { const b = el('button', 'fun-btn ' + c, mid, t); b.type = 'button'; b.dataset.pad = k; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pad(k); }); }
    J.bar = el('b', '', el('div', 'cl-crowd', mid));
    d.appendChild(fader('BASS', 'b'));
    K.tip(G.isTouch ? '' : 'W/S filter \u00b7 I/K bass \u00b7 1 horn \u00b7 2 roll \u00b7 3 scratch \u00b7 Space drop'); set.say('GUEST DJ', 'you', 3);
  }
  const groan = (why, cost) => { S.J.meter -= cost; G.audio.meme?.(cost > 9 ? 'sad' : 'wrong', { vol: .8 }); K.big(why, true, 1.1); };
  function pad(k) {
    const J = S?.J; if (S?.mode !== 'dj' || J.done) return; const b = beat(), next = J.drops[J.fired], toDrop = next === undefined ? 1e9 : next - b, since = J.fired ? b - J.drops[J.fired - 1] : 1e9, quick = b - J.lastPad < 1.5; J.lastPad = b;
    if (k === 'drop') {
      const e = Math.abs(toDrop) * 60 / cur.bpm;
      if (e <= .3) { const perfect = e <= .14; J.meter += perfect ? 24 : 15; J.hits += perfect ? 2 : 1; fire(perfect ? 'PERFECT DROP!' : 'DROP!'); }
      else if (toDrop < 16) groan('TOO EARLY', 12); else groan('NOT NOW', 6);
      return;
    }
    G.audio.meme?.(k === 'horn' ? 'airhorn' : k === 'roll' ? 'drumroll' : 'scratch', { vol: .9 });
    if (k === 'horn') { if (quick) groan('Bhai, horn band karo', 8); else if (since < 8 && !J.horn) { J.horn = true; J.meter += 7; K.big('YEAH!', false, .7); } else J.meter -= 3; }
    else if (k === 'roll') { if (toDrop > 0 && toDrop <= 9 && !J.rolled) { J.rolled = true; J.meter += 9; set.say('HERE IT', 'COMES', 2); } else J.meter -= 5; }
    else { const f = b - Math.round(b); if (Math.abs(f) < .2 && J.scr < 4) { J.scr++; J.meter += 3; } else J.meter -= 2.5; }
  }
  function fire(text) { const J = S.J; J.fired++; J.rolled = J.horn = false; J.scr = 0; S.boom = 8; set.burst(1); set.say('DROP!', 'DJ ' + (G.net?.name || 'you'), 2.5); K.big(text, false, 1.2); G.audio.meme?.('boom'); G.audio.meme?.('applause', { vol: .7 }); K.hit(.8); }
  function stepDesk(dt) {
    const J = S.J, b = beat(), next = J.drops[J.fired], from = next === undefined ? 1e9 : next - 32;
    if (next !== undefined && (b - next) * 60 / cur.bpm > .32) { J.fired++; J.rolled = J.horn = false; J.scr = 0; groan('YOU MISSED THE DROP', 14); }
    J.ta = next === undefined ? .3 : .25 + .72 * clamp((b - from) / 30, 0, 1);
    if (G.debug.keys.has('KeyW')) J.a = Math.min(1, J.a + dt * .7); if (G.debug.keys.has('KeyS')) J.a = Math.max(0, J.a - dt * .7); if (G.debug.keys.has('KeyI')) J.b = Math.min(1, J.b + dt * .7); if (G.debug.keys.has('KeyK')) J.b = Math.max(0, J.b - dt * .7);
    const off = (Math.abs(J.a - J.ta) + Math.abs(J.b - J.ta)) / 2; if (!J.done) J.meter = clamp(J.meter + (off < .12 ? 2.4 : off < .25 ? .4 : -2.6) * dt, 0, 100);
    filter(J.a, J.b); S.hype = J.meter / 100;
    J.ka.style.bottom = J.a * 82 + 8 + '%'; J.kb.style.bottom = J.b * 82 + 8 + '%'; J.ma.style.bottom = J.mb.style.bottom = J.ta * 82 + 8 + '%'; J.bar.style.width = J.meter + '%';
    const lit = next === undefined ? 8 : clamp(Math.floor((b - from) / 4) + 1, 0, 8); if (J.lit !== lit) { J.lit = lit; [...J.beats.children].forEach((n, i) => n.classList.toggle('on', i < lit)); }
    K.score(`Crowd ${Math.round(J.meter)}%`, next === undefined ? 'Last one done' : `Drop ${J.fired + 1} of 3 in ${Math.max(0, Math.ceil((next - b) / 4))} bars`);
    if (!J.done && J.fired >= 3 && b > J.drops[2] + 8) {
      J.done = 1; const m = Math.round(J.meter), up = K.best.set(m, 'dj'), money = m >= 75 ? 80 : m >= 50 ? 40 : 0; G.audio.meme?.(m >= 50 ? 'victory' : 'crickets'); S.desk?.remove(); S.desk = null;
      S.mode = 'result'; K.finish(m >= 85 ? 'The crowd is yours' : m >= 60 ? 'A solid set' : m >= 35 ? 'Polite clapping' : 'DJ Lemma wants the deck back', `Crowd meter ${m}% \u00b7 drop points ${J.hits} of 6` + (up ? '\nYour best so far.' : ''), money, [['Again', desk], ['Back to the party', () => party()], ['Leave', () => F.end()]]);
    }
  }

  /* ---------- every frame ---------- */
  function update(dt) {
    if (!S) return; const S0 = S; S.t += dt; S.frame++;
    work();
    if (on) tickClock(); if (S !== S0) return;
    const b = beat(), d = cur ? drops() : { to: 1e9, since: 1e9 }; S.intro -= dt;
    if (nowT > 0 && (nowT -= dt) <= 0) show(now, false);
    if (S.mode === 'free') freeStep(dt, d);
    else if (S.mode === 'battle') stepBattle(dt);
    else if (S.mode === 'dj') stepDesk(dt);
    if (!S) return;
    if (S.boom > 0) S.boom -= dt * (cur?.bpm || 120) / 60;
    // a drop in the song: smoke, confetti, everyone in the air
    if (cur && (S.mode === 'free') && d.since < 1 && S.lastDrop !== cur.k + Math.round(b - d.since)) { S.lastDrop = cur.k + Math.round(b - d.since); S.boom = 16; set.burst(1); G.audio.meme?.('applause', { vol: .6 }); }
    const hype = S.mode === 'free' ? (S.boom > 0 ? 1 : .35) : S.hype;
    people(dt, b, hype);
    set.frame(b, dt, { hype, toDrop: S.mode === 'dj' ? (S.J.drops[S.J.fired] ?? 1e9) - b : d.to, cam: G.camera });
    lamps();
    S.drawn = b; S.heard = au && !au.paused && !au.seeking && au.readyState >= 3 ? au.currentTime : null;
    if (on && au.ended && S.mode !== 'battle') { S.set = ((S.set || 0) + 1) % SETS[S.style].length; if (S.mode === 'dj') seek(0), play(); else load(SETS[S.style][S.set]); }
    camera();
    K.tick(dt);
  }
  function freeStep(dt, d) {
    const mv = K.move(), len = Math.hypot(mv.x, mv.y), me = S.me;
    if (len > .2 && S.slow <= 0) { const sp = 2.6 * Math.min(1, len); S.x = clamp(S.x + mv.x / len * sp * dt, -FLOOR.x + .6, FLOOR.x - 1); S.z = clamp(S.z - mv.y / len * sp * dt, FLOOR.z0 + .2, FLOOR.z1 - 1.6); S.face = Math.atan2(mv.x, -mv.y); S.walk = sp; S.moveT = 0; } else { S.walk = 0; S.face += Math.atan2(Math.sin(Math.PI - S.face), Math.cos(Math.PI - S.face)) * Math.min(1, dt * 3); }
    me.x = S.room.ox + S.x; me.z = S.room.oz + S.z; me.face = S.face;
    if ((S.moveT -= dt) <= 0) S.move = S.boom > 0 ? 'jump' : 'two';
    if (S.tipT > 0 && (S.tipT -= dt) <= 0) K.tip('');
    const bar = Math.hypot(S.x + 8.1, S.z - 1.5) < 2.4; if (bar !== S.atBar) { S.atBar = bar; for (const q of S.bar) show(q, bar); }
    if ((S.joke -= dt) <= 0 && Math.hypot(S.x - 6.6, S.z - 4.4) < 2.6) { S.joke = 12; const l = pick(BOUNCER), s = `${l.rom} \u2014 ${l.en}`; G.ui.subtitle('Bouncer', s, 4 + s.length * .02); G.audio.say('guard', l); }
    if (S.slow > 0) { S.slow -= dt; if (!S.shot && S.slow < 1.4) snap(); if (S.slow <= 0) { menu.classList.remove('off'); K.btns.classList.remove('off'); S.moveT = 0; } }
    K.syncMe();
  }
  function people(dt, b, hype) {
    // slow motion for the hero pose: the crowd's beat crawls while the song plays on
    S.dbeat = S.slow > 0 ? S.dbeat + dt * (cur?.bpm || 120) / 60 * .16 : b; const db = S.dbeat, cam = G.camera.position, lite = G.lite || G.quality === 'low';
    let n = 0; const blobs = set.blobs;
    const shadow = d => { if (n < 34) blobs.setMatrixAt(n++, M4.makeTranslation(d.h.group.position.x - S.room.ox, d.y - S.room.y + .03, d.h.group.position.z - S.room.oz)); };
    const me = S.me;
    if (S.walk) { me.h.group.position.set(me.x, me.y, me.z); me.h.group.rotation.y = me.face; me.h.setPose('walk', S.walk, dt); me.shade.visible = false; }
    else dance(me, S.move, db, dt);
    shadow(me);
    if (S.rival) { if (S.mode === 'battle' || S.mode === 'result') { dance(S.rival, S.rival.move, db, dt); shadow(S.rival); } }
    for (let i = 0; i < S.crowd.length; i++) {
      const d = S.crowd[i]; shadow(d);
      // on a phone everyone takes turns, the far ones every third frame; anyone behind the camera waits
      let every = 1; if (lite) { every = Math.hypot(d.x - cam.x, d.z - cam.z) > 10 ? 3 : 2; if (d.z > cam.z + 1.5) continue; if ((i + S.frame) % every) continue; }
      const phrase = Math.floor((db + d.seed * 3) / 8);
      let mv = d.set[phrase % d.set.length];
      if (S.boom > 0 && d.seed % 3) mv = 'jump'; else if (hype > .8 && d.seed % 4 === 0) mv = 'bhangra'; else if (S.mode === 'dj' && hype < .2) mv = 'shy';
      if (S.mode === 'result') mv = d.seed % 2 ? 'clap' : 'jump';
      dance(d, mv, db, dt * every);
    }
    for (let i = 0; i < S.extras.length; i++) {
      const d = S.extras[i];
      const dh = d.key.startsWith('dhol'); if (dh) { d.h.group.visible = S.style === 'dj'; if (S.style !== 'dj') continue; }
      if (d.key !== 'dj' && d.key !== 'bar') shadow(d);
      if (lite && d.posed && (i + S.frame) % 2) continue; d.posed = true; dance(d, d.key === 'bouncer' && Math.floor(db / 16) % 4 === 3 ? 'two' : d.move, db, lite ? dt * 2 : dt);
    }
    if (S.phones) { const p = S.phones; p.h.head.getWorldPosition(p.g.position); p.g.position.y += .09; p.g.rotation.y = p.h.group.rotation.y; }
    blobs.count = n; blobs.instanceMatrix.needsUpdate = true;
    stands.update(dt); if (S.boom > 0 || hype > .7) stands.cheer(.4);
    for (let i = 0; i < glowAt.length; i++) { const p = glowAt[i], a = Math.sin((db + i * .13) * Math.PI) * .55; glowM.setMatrixAt(i, M4.compose(V.set(p[0] + (p[0] > S.room.ox ? -.24 : .24), p[1] + 1.02 + .08 * Math.abs(a), p[2] + a * .18), Q.setFromAxisAngle(AX.set(1, 0, 0), a), ONE)); }
    glowM.instanceMatrix.needsUpdate = true;
  }
  function camera() {
    const r = S.room, tall = innerHeight > innerWidth, at = (x, y, z, tx, ty, tz, rate, fov) => K.cam(r.ox + x, r.y + y, r.oz + z, r.ox + tx, r.y + ty, r.oz + tz, rate, fov);
    const sway = calm ? 0 : Math.sin(S.t * .21) * .5;
    if (S.mode === 'battle' || S.mode === 'result' && S.B) { const ph = S.B?.done ? Math.min(1, S.B.done / 2.5) : 0; if (tall) at(sway * .3, 2.15, 1.25 - ph * .6, 0, .5, -3.2, 4, 62); else at(1 + sway * .4 - ph, 1.9, 1.7 - ph * .5, .95 * (1 - ph), .85, -3.4, 4, 55); }
    else if (S.mode === 'dj') at(sway, 3.1, tall ? -5.2 : -6, 0, tall ? .7 : 1.05, -11.4, 3, tall ? 68 : 54);
    else if (S.slow > 0) { const a = (3.2 - S.slow) * .45 - .6; at(S.x + Math.sin(a) * 2.5, .75, S.z - Math.cos(a) * 2.5, S.x, 1.15, S.z, 6, tall ? 62 : 50); }
    else if (S.intro > 0) { const k = Math.max(0, S.intro) / 3; at(k * 6, 2.9 + k * 2.4, 4 + k * 3, 0, 1.3 + k, -8, 3, tall ? 72 : 60); }
    else if (tall) at(S.x * .85 + sway * .3, 3.3, S.z + 5, S.x * .85, .9, S.z - 2.6, 4, 66);
    else at(S.x * .7 + sway, 2.65, S.z + 4.1, S.x * .8, 1.2, S.z - 3.4, 4, 58);
  }
  function idle() { halt(); }
  function key(code) {
    if (!S) return;
    if (S.mode === 'battle' && code in KEYS) press(KEYS[code]);
    else if (S.mode === 'dj') { const k = { Digit1: 'horn', Digit2: 'roll', Digit3: 'scratch', Space: 'drop' }[code]; if (k) pad(k); }
    else if (S.mode === 'free') { const m = { Digit1: 'bhangra', Digit2: 'nagin', Digit3: 'wiper', Digit4: 'clap' }[code]; if (m) { S.move = m; S.moveT = 6; } }
  }

  /* ---------- the door of the stadium at night ---------- */
  let told = false;
  G.club = {
    get offer() {
      if (!G.state.night) { told = false; return null; }
      if (!told && G.ui.playing) { told = true; G.ui.toast('Tonight at the Indoor Stadium: DJ Night. Entry free, attendance not taken.'); }
      const d = G.details?.door; if (!d || P.inside || P.vehicle || G.missions?.current || G.trials?.active || Math.hypot(P.pos.x - d.x, P.pos.z - d.z) > 2.6) return null;
      return { text: 'DJ Night tonight: go in', fn: () => G.fun.start('club') };
    },
    open: m => G.fun.start('club', m),
    // for testing: where the song is and what was last drawn
    get debug() { return S && { mode: S.mode, style: S.style, song: cur?.k, bpm: cur?.bpm, drawn: S.drawn, heard: S.heard, clock, paused: au?.paused, vol: au?.volume, src: au?.src?.split('/').pop(), crowd: S.crowd.length, jobs: S.jobs.length, x: S.x, z: S.z, move: S.move, hype: S.hype, B: S.B, J: S.J, photo: S.photo, radio: !!radio }; },
    press, pad, seek: t => seek(t)
  };

  const icon = () => [[new THREE.BoxGeometry(.6, .95, .42).translate(0, .95, 0), '#1c1a24'], [new THREE.CircleGeometry(.2, 16).translate(0, .78, .215), '#d14bff'], [new THREE.CircleGeometry(.1, 14).translate(0, 1.17, .215), '#5ef2ff'], [new THREE.CircleGeometry(.2, 16).rotateY(Math.PI).translate(0, .78, -.215), '#d14bff'], [new THREE.CircleGeometry(.1, 14).rotateY(Math.PI).translate(0, 1.17, -.215), '#5ef2ff']];
  return { id: 'club', name: 'Party night: DJ Night and Club Night', how: 'Dance, battle and DJ in the Indoor Stadium.', color: 0xd14bff, room: 'stadium', seated: true, bye: 'Left the party. Attendance still not taken.',
    online: [['med', 'Dance Battle', 'Same song, same arrows. Scores travel every second.']], at: () => G.places.stadium, off: [0, 8], icon,
    start, stop, update, idle, key, toComputer, eye: cam => K.eye(cam) };
}
