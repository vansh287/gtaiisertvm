// Cricket on the football ground: bat, bowl or play two overs a side. Ball flight, fielders, catches and run outs are worked out from real positions, not dice.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit, clamp, lerp, rnd, pick, ease } from './sportkit.js';
import { num, int } from './duel.js';
import { LOOKS } from './net.js';

const GR = 9.81, BR = .075, R = 41, CREASE = 8.84, STUMP = 10.06, RUN = 2.4, LEAD = .12; // ball a little larger than life so that it can be seen; pitch in metres
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// opposition bowlers: pace m/s, movement in the air and off the pitch
const BOWLERS = [{ k: 1, name: 'Dr. Lemma Singh', role: 'prof_lemma', kind: 'fast', v: 21.5, sw: .8, sp: 0, tag: 'Fast. Proves it in one line.' }, { k: 2, name: 'Prof. Entropy Ghosh', role: 'prof_infinity', kind: 'swing', v: 19, sw: 2.7, sp: 0, tag: 'Swing. Disorder always increases.' }, { k: 3, name: 'Dr. Integral Das', role: 'prof_integral', kind: 'spin', v: 14.6, sw: 0, sp: 1.9, tag: 'Spin. Integrates by parts, slowly.' }];
const BALLS = [{ id: 'fast', name: 'Fast', v: 27, sw: .6, sp: 0 }, { id: 'swing', name: 'Swing', v: 24.5, sw: -4.4, sp: 0 }, { id: 'off', name: 'Off spin', v: 18.5, sw: 0, sp: -2.3 }, { id: 'slow', name: 'Slower one', v: 17, sw: .3, sp: 0 }];
const FIELD = [['cover', 58, 27], ['mid-off', 15, 31], ['midwicket', -58, 28], ['long-on', -24, 37], ['point', 98, 26], ['square leg', -104, 32], ['fine leg', -150, 34], ['third man', 148, 35], ['long-off', 36, 38]]; // angle from straight (off side positive), metres
const L = {
  four: [{ say: 'चौका! बॉल घास काटते हुए निकल गई।', rom: 'Chauka! Ball ghaas kaat-te hue nikal gayi.', en: 'Four! It mowed the lawn on the way.' }, { say: 'चार रन! फ़ील्डर अभी भी असाइनमेंट सोच रहा है।', rom: 'Chaar run! Fielder abhi bhi assignment soch raha hai.', en: 'Four runs! The fielder is still thinking about his assignment.' }, { say: 'क्या टाइमिंग है! काश सुबह की क्लास में भी होती।', rom: 'Kya timing hai! Kaash subah ki class mein bhi hoti.', en: 'What timing! If only it worked for morning class.' }],
  six: [{ say: 'छक्का! बॉल सीधे पोनमुडी!', rom: 'Chhakka! Ball seedhe Ponmudi!', en: 'Six! Straight to Ponmudi!' }, { say: 'छह रन! बॉल का भी बैकलॉग लग गया।', rom: 'Chhah run! Ball ka bhi backlog lag gaya.', en: 'Six runs! Even the ball has a backlog now.' }, { say: 'गई! अब एस्टेट ऑफ़िस में फ़ॉर्म भरो बॉल के लिए।', rom: 'Gayi! Ab estate office mein form bharo ball ke liye.', en: 'Gone! Now fill a form at the estate office to get the ball.' }],
  out: [{ say: 'आउट! सीजीपीए की तरह गिर गया विकेट।', rom: 'Out! CGPA ki tarah gir gaya wicket.', en: 'Out! The wicket fell like a CGPA.' }, { say: 'आउट! चलो, लाइब्रेरी खुली है।', rom: 'Out! Chalo, library khuli hai.', en: 'Out! Never mind, the library is open.' }, { say: 'गया! वापस मेस की लाइन में।', rom: 'Gaya! Wapas mess ki line mein.', en: 'Gone! Back to the mess queue.' }],
  drop: [{ say: 'छोड़ दिया! हाथ में मेस का घी था।', rom: 'Chhod diya! Haath mein mess ka ghee tha.', en: 'Dropped! He had mess ghee on his hands.' }, { say: 'कैच छूटा! जैसे कैंपस प्लेसमेंट।', rom: 'Catch chhoota! Jaise campus placement.', en: 'Catch dropped! Like a campus placement.' }],
  dot: [{ say: 'खाली गई। बिल्कुल आठ बजे वाली क्लास जैसी।', rom: 'Khaali gayi. Bilkul aath baje wali class jaisi.', en: 'A dot ball. Empty like the 8 am class.' }, { say: 'इज़्ज़त से छोड़ दी।', rom: 'Izzat se chhod di.', en: 'Left alone, with great respect.' }],
  wide: [{ say: 'वाइड! अंपायर ने बाहें फैला दीं, प्यार से।', rom: 'Wide! Umpire ne baahein phaila di, pyaar se.', en: 'Wide! The umpire opens his arms, with love.' }], noball: [{ say: 'नो बॉल! लाइन पार, जैसे हॉस्टल कर्फ़्यू।', rom: 'No ball! Line paar, jaise hostel curfew.', en: 'No ball! Over the line, like hostel curfew.' }],
};
// hands and blade through a stroke, in the batter's own space: x towards the bowler, y up, z to the off side, then blade direction and roll
const STANCE = [.0, .84, .36, -.18, -1, .12, 0], LIFT = [-.24, 1.08, .3, -.72, .66, .1, .2];
const STROKES = { drive: [[.2, .92, .5, .1, -1, .12, 0], [.34, 1.36, .22, .3, .9, -.45, .4]], loft: [[.26, .98, .5, .42, -1, .1, 0], [.12, 1.55, .1, -.55, .75, -.5, .5]], pull: [[.26, 1.14, .52, .55, -.22, .82, .5], [.02, 1.4, .18, -.6, .45, -.72, .7]], cut: [[.02, 1.05, .52, .1, -.25, 1, -.4], [.2, 1.16, .5, .85, .1, .62, -.3]], block: [[.22, .8, .46, -.06, -1, .06, 0], [.22, .8, .46, -.06, -1, .06, 0]] };
const FIELDS = [['balanced', 1], ['close', .64], ['deep', 1.17]]; // what a friend bowling may set
const mixA = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

export const createCricket = F => {
  const { G } = F; let K = null, W = null, S = null, cx = -617, cz = -632, gy = 0;
  const slab = (x, z) => 1 - clamp(Math.max(Math.abs(x) / 1.0 - 1.75, Math.abs(z) / 1.0 - 11.4) / 2.6, 0, 1), H = (x, z) => { const g = G.heightAt(cx + x, cz + z), k = slab(x, z); return k ? lerp(g + .05, gy, k) : g + .05; }, at = (h, x, z, face) => { h.group.position.set(cx + x, H(x, z), cz + z); if (face !== undefined) h.group.rotation.set(0, face, 0); }, lx = h => h.group.position.x - cx, lz = h => h.group.position.z - cz;

  /* ---------- the ground, built the first time ---------- */
  function build() {
    K = createKit(F, 'cricket'); gy = -1e9; for (let x = -4; x <= 4; x++) for (let z = -14; z <= 14; z++) gy = Math.max(gy, G.heightAt(cx + x, cz + z) + .07); const add = (geo, m, x = 0, y = 0, z = 0) => { const o = K.add(new THREE.Mesh(geo, m)); o.position.set(cx + x, gy + y, cz + z); o.receiveShadow = true; return o; };
    W = {};
    // pitch with worn ends, and the white creases
    { const g = new THREE.PlaneGeometry(9.2, 29, 16, 40).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, H(x, z) - gy - (slab(x, z) > .02 ? .012 : .13)); } g.computeVertexNormals(); W.turf = add(g, K.sign(9.2, 29, (q, w, h) => { q.fillStyle = '#6e8d38'; q.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { q.fillStyle = `rgba(${pick(['52,82,24', '112,140,58', '84,114,40'])},${rnd(.08, .3)})`; q.fillRect(rnd(0, w), rnd(0, h), rnd(1, 2), rnd(2, 8)); } }, 256)); }
    W.pitch = add(new THREE.PlaneGeometry(3.3, 22.6).rotateX(-Math.PI / 2), K.sign(3.3, 22.6, (g, w, h) => { g.fillStyle = '#c9b184'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${pick(['120,92,56', '226,208,166', '150,140,84'])},${rnd(.05, .22)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 7), rnd(2, 26)); } for (const e of [.13, .87]) { const q = g.createRadialGradient(w / 2, h * e, 4, w / 2, h * e, w * .5); q.addColorStop(0, 'rgba(120,88,50,.55)'); q.addColorStop(1, 'rgba(120,88,50,0)'); g.fillStyle = q; g.fillRect(0, h * e - w, w, w * 2); }
      const m = h / 22.6; g.fillStyle = '#fbf9f0'; for (const s of [-1, 1]) { const Y = z => h / 2 + s * z * m; g.fillRect(0, Y(CREASE) - 3, w, 6); g.fillRect(w / 2 - 1.32 * m, Y(STUMP) - 3, 2.64 * m, 6); for (const e of [-1.32, 1.32]) g.fillRect(w / 2 + e * m - 3, Math.min(Y(CREASE - .1), Y(STUMP + 1)), 6, 2.3 * m); } }, 384), 0, .004);
    for (const [m, k] of [[W.turf, 3], [W.pitch, 7]]) Object.assign(m.material, { polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 6 });
    // stumps
    const stick = new THREE.CylinderGeometry(.022, .022, .72, 10).translate(0, .36, 0), wood = K.mat('#e9c983', .5), bail = new THREE.CylinderGeometry(.013, .013, .115, 6).rotateZ(Math.PI / 2);
    W.st = [1, -1].map(s => ({ s, t: 0, parts: [-1, 0, 1].map(i => add(stick, wood, i * .11, 0, s * STUMP)).concat([-1, 1].map(i => add(bail, wood, i * .056, .735, s * STUMP))) }));
    // rope with cushions, adverts and a scoreboard
    const N = 96, pt = i => { const a = i / N * Math.PI * 2; return V3(Math.sin(a) * R, H(Math.sin(a) * R, Math.cos(a) * R) - gy + .06, Math.cos(a) * R); };
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: N }, (_, i) => pt(i)), true), 192, .075, 6, true), K.mat('#f7f4ea', .8));
    const ads = ['SAMBAR CEMENT · holds for 4 days', 'PROXY LIFE INSURANCE', 'CHAI++ · now with chai', 'DEADLINE EXTENSIONS PVT LTD', 'JUGAAD ELECTRICALS', 'BACKLOG BROS · clearing since 2008', 'HOSTEL WI-FI · connecting...', 'NO ATTENDANCE CARGO MOVERS'], cols = ['#b8322a', '#1f4f8f', '#e0a62c', '#1f6f4c', '#4a2f7a', '#d2601d'];
    const adT = K.sign(8, 8, (g, w, h) => ads.forEach((t, i) => { g.fillStyle = cols[i % cols.length]; g.fillRect(0, i * h / 8, w, h / 8); g.fillStyle = i % 6 === 2 ? '#1b1b1b' : '#fff'; g.font = `900 ${h / 8 * .42}px Arial`; g.textAlign = 'center'; g.fillText(t, w / 2, (i + .66) * h / 8, w * .94); }), 1024), bg = [];
    for (let i = 0; i < 26; i++) { const a = (i + .5) / 26 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .3) continue; const q = new THREE.BoxGeometry(7.4, .92, .1), u = q.attributes.uv, k = i % 8; for (let j = 0; j < u.count; j++) u.setY(j, 1 - (k + 1 - u.getY(j)) / 8); const x = Math.sin(a) * (R + 2.4), z = Math.cos(a) * (R + 2.4); bg.push(q.rotateY(a + Math.PI).translate(x, H(x, z) - gy + .5, z)); }
    W.ads = add(mergeGeometries(bg), adT);
    for (const e of [-1, 1]) add(new THREE.BoxGeometry(9, 4.4, .15), K.mat('#f3f3ee', .9), 0, 2.2, e * (R + 5)); // the white sight screen behind the bowler's arm
    const seats = [], WINGS = [.42, .62, .82, -.42, -.62, -.82].flatMap(a => [Math.PI + a * 1.05, a * 1.05]); for (const a of WINGS) for (let r = 0; r < (G.lite ? 2 : 3); r++) for (let i = -4; i <= 4; i++) { const d = R + 5 + r * 1.1, t = a + i * .021, x = Math.sin(t) * d, z = Math.cos(t) * d; seats.push([cx + x, H(x, z) + .1 + r * .42, cz + z, t + Math.PI]); }
    W.crowd = K.crowd(seats);
    const steps = []; for (const t of WINGS) for (let r = 0; r < (G.lite ? 2 : 3); r++) { const d = R + 5 + r * 1.1, x = Math.sin(t) * d, z = Math.cos(t) * d; steps.push(new THREE.BoxGeometry(9.6, .5 + r * .42, 1.1).rotateY(t).translate(x, H(x, z) - gy + (r * .42 - .3) / 2, z)); } W.steps = add(mergeGeometries(steps), K.mat('#9a968c', .95));
    // tools: bat (English-willow shape), ball, landing ring, aim arrow
    const batG = [[new THREE.BoxGeometry(.108, .5, .03).translate(0, -.42, 0), '#e2bf86'], [new THREE.BoxGeometry(.06, .4, .022).translate(0, -.45, -.022), '#d3ac6e'], [new THREE.CylinderGeometry(.018, .02, .32, 10).translate(0, -.04, 0), '#8c1f1f'], [new THREE.BoxGeometry(.1, .1, .004).translate(0, -.27, .018), '#1f4f8f']].map(([g, c]) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), q = new THREE.Color(c); for (let i = 0; i < n; i++) q.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; });
    W.bat = new THREE.Mesh(mergeGeometries(batG), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 })); W.bat.castShadow = true; W.bat2 = W.bat.clone();
    W.cue = K.cue(.2);
    W.ball = K.ball(BR, new THREE.MeshStandardMaterial({ color: '#b3141b', roughness: .35, emissive: '#5a0508', emissiveIntensity: .5 }));
    W.ring = add(mergeGeometries([new THREE.RingGeometry(.3, .44, 34).rotateX(-Math.PI / 2), new THREE.CircleGeometry(.13, 20).rotateX(-Math.PI / 2), new THREE.ConeGeometry(.13, .34, 14).rotateX(Math.PI).translate(0, .62, 0)]), new THREE.MeshBasicMaterial({ color: '#ff2348', transparent: true, opacity: .95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -90 }));
    const ar = new THREE.Shape(); ar.moveTo(-.12, 0); ar.lineTo(-.12, 1.7); ar.lineTo(-.34, 1.7); ar.lineTo(0, 2.4); ar.lineTo(.34, 1.7); ar.lineTo(.12, 1.7); ar.lineTo(.12, 0); W.arrow = add(new THREE.ShapeGeometry(ar).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: .7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -90 }));
    // buttons
    W.b = { loft: K.button('Loft: off', () => loft(), ''), hit: K.button(G.isTouch ? 'HIT' : 'HIT (Space)', () => main(), 'main'), run: K.button(G.isTouch ? 'RUN' : 'RUN (Space)', () => main(), 'main'), kinds: BALLS.map((b, i) => K.button(b.name, () => { S.kind = i; paint(); })), bowl: K.button(G.isTouch ? 'BOWL' : 'BOWL (Space)', () => main(), 'main'), field: K.button('Field: balanced', () => field()), dive: K.button(G.isTouch ? 'DIVE!' : 'DIVE (Space)', () => tap(), 'main') };
    if (G.isTouch) { W.b.loft.classList.add('sk-l'); }
  }
  // the groundsman: no grass on the pitch, short grass around it
  const mown = (x, z) => Math.abs(x - cx) < 1.9 && Math.abs(z - cz) < 11.8 ? 0 : Math.hypot(x - cx, z - cz) < R ? .3 : 1;
  const loft = () => { S.loft = !S.loft; F.txt(W.b.loft, 'Loft: ' + (S.loft ? 'ON' : 'off')); W.b.loft.classList.toggle('on', S.loft); };
  function paint() { const b = W.b, p = S?.phase, me = S?.me, ship = p === 'ready' || p === 'run-up' || p === 'fly'; F.show(b.loft, me === 'bat' && (ship || p === 'field')); F.show(b.hit, me === 'bat' && ship); F.show(b.run, me === 'bat' && p === 'field'); F.show(b.bowl, me === 'bowl' && (p === 'aim' || p === 'run-up')); b.kinds.forEach((k, i) => { F.show(k, me === 'bowl' && p === 'aim'); k.classList.toggle('on', S?.kind === i); }); F.show(b.field, !!S?.duel && me === 'bowl' && p === 'aim'); F.show(b.dive, watching() && p === 'field' && !!S.get && !S.tapped); }

  /* ---------- a match ---------- */
  const MODES = { over: ['bat', 6, 2], bowl: ['bowl', 6, 2], match: ['bat', 12, 3] };
  function start(mode = 'over', duel, resume) {
    if (!K) build(); K.open(); G.mown = mown; G.over = (x, z) => H(x - cx, z - cz); if (G.fieldLines) G.fieldLines.value = 0; const [first, balls, wk] = MODES[mode] || MODES.over; S = { mode, n: 0, balls, wk, inn: 1, t: 0, ball: 0, inbox: {} };
    S.ump = K.man('guard', 5); at(S.ump, .6, -STUMP - 2.6, 0); S.fld = []; for (const o of W.st) fix(o);
    K.on.down = () => { if (S.me === 'bat' && S.phase === 'field') { S.ranBy = true; main(); } else { S.ranBy = false; if (watching() && S.phase === 'field') tap(); } };
    K.on.swipe = d => { if (S.me !== 'bat' || S.ranBy) return; S.aim = Math.atan2(d.dx, -d.dy); hit(); };
    K.on.up = d => { if (S.me === 'bat') { if (!d.swiped && !S.ranBy) { S.aim = 0; hit(); } } else if (S.me === 'bowl' && (S.phase === 'run-up' || d.len < .04)) main(); };
    K.on.move = d => { if (S.me === 'bat' && d.swiped && d.len > .27 && S.sw && !S.sw.air && S.phase === 'fly' && S.bt < S.ta) return lift(); if (S.me === 'bowl' && S.phase === 'aim' && d.len > .02) { S.mx = clamp((d.x - .5) * 3.4, -1.3, 1.3); S.mz = clamp(lerp(2.2, 8.6, 1 - clamp((d.y - .3) / .45, 0, 1)), 2.2, 8.9); } };
    if (duel) return versus(duel, mode, resume);
    innings(first, first === 'bowl' ? Math.round(rnd(9, 13)) : mode === 'over' ? Math.round(rnd(8, 13)) : 0);
  }
  // me: am I batting or bowling; target 0 means set a total
  function innings(me, target) {
    Object.assign(S, { me, target: me === 'bat' && target ? target : 0, defend: me === 'bowl' ? target : 0, runs: 0, out: 0, n: 0, log: [], kind: 0, loft: false, freeHit: false, mem: [], hot: 0, help: 0 });
    for (const h of S.fld) h.h.group.visible = false; S.bowler && (S.bowler.group.visible = false); S.bat2 && (S.bat2.group.visible = false); S.keep && (S.keep.group.visible = false); S.opp && (S.opp.group.visible = false);
    const mine = me === 'bat', team = i => mine ? [['prof_epsilon', 1], ['prof_curve', 2], ['prof_trivial', 3], ['prof_quiz', 4], ['prof_deadline', 5], ['prof_attendance', 6], ['prof_infinity', 7], ['phd', 8], ['prof_lemma', 9]][i] : [i % 3 === 2 ? 'student_f' : 'student_m', 40 + i];
    S.fld = FIELD.slice(0, S.duel || G.lite ? 7 : 9).map(([name, a, d], i) => { const h = K.man(...team(i)), t = a * Math.PI / 180, x = Math.sin(t) * d, z = -Math.cos(t) * d + 4; return { h, name, x, z, x0: x, z0: z }; });
    S.keep = K.man(mine ? 'warden' : 'roomie', 11); S.keeper = { h: S.keep, name: 'the keeper', x: .1, z: 0, keep: true };
    S.bat2 = K.man(mine ? 'student_m' : 'prof_curve', 21); // the batter at the other end
    const pal = S.duel && friend(); if (mine) { S.striker = K.me; S.told = 0; if (pal) S.bowler = pal; } else { S.bowler = K.me; S.opp = pal || K.man(pick(['prof_epsilon', 'prof_trivial', 'prof_deadline']), 31); S.striker = S.opp; }
    K.untag(); if (pal) K.tag(pal, S.duel.foe.name);
    K.me.group.visible = true; F.txt(W.b.loft, 'Loft: off'); W.b.loft.classList.remove('on');
    K.big(mine ? 'YOU BAT' : 'YOU BOWL', false, 1.5); G.audio.whistle?.(1); next(true);
  }
  const need = () => S.target ? S.target - S.runs : S.defend ? S.defend - S.runs : 0, left = () => S.balls - S.n, over = () => S.out >= S.wk || left() <= 0 || (S.target && S.runs >= S.target) || (S.defend && S.runs >= S.defend);
  function board() { const who = S.duel ? (S.me === 'bat' ? 'You' : S.duel.foe.name) + ': ' : ''; K.score(`${S.runs}/${S.out}`, who + (S.target ? `Need ${Math.max(0, need())} from ${left()}` : S.defend && !S.duel ? `${left()} balls left, stop ${S.defend}` : S.defend ? `needs ${Math.max(0, need())} from ${left()}` : `${left()} balls left`)); K.balls(S.log.slice(-6)); }
  function fix(o) { o.t = 0; o.parts.forEach((p, i) => { p.position.set(cx + (i < 3 ? (i - 1) * .11 : (i === 3 ? -.056 : .056)), gy + (i < 3 ? 0 : .735), cz + o.s * STUMP); p.rotation.set(0, 0, 0); p.v = null; }); }
  function shatter(o, vx, vz) { o.t = 2.5; K.sound.stumps(); o.parts.forEach((p, i) => { p.v = [vx * .16 + rnd(-1.2, 1.2), i < 3 ? rnd(.6, 2) : rnd(2.4, 4), vz * .14 + rnd(-.4, .9) * Math.sign(vz || 1), rnd(-6, 6), rnd(-5, 5)]; }); }

  /* ---------- one ball ---------- */
  function next(first) {
    if (!first && over()) return done();
    S.phase = S.me === 'bat' ? 'ready' : 'aim'; S.t = 0; S.ball++; S.sent = null; S.tapped = S.due = S.held = S.running = false; S.past = false; S.nb = false; S.hitAt = null; S.res = null; S.big = false; S.path = null; S.runT = 0; S.taken = 0; S.want = 0; S.sw = null; S.step = 0; S.ballDead = false; S.edge = false; S.press = false; S.mt = Math.random() * 3;
    for (const o of W.st) fix(o); W.ball.on(false); W.ring.visible = W.arrow.visible = false; W.cue.off(); K.meter(null);
    if (S.duel) { S.bw = null; S.mx ??= .15; S.mz ??= 5.6; spread(); const n = S.duel.foe.name; K.tip(S.me === 'bat' ? `${n} is getting ready to bowl. ${G.isTouch ? 'Swipe as the two rings meet.' : 'Space as the two rings meet.'}` : G.isTouch ? 'Drag to place the ball. Pick a ball and a field. BOWL, then again in the green.' : 'A D W S: where it lands. 1-4: ball, F: field. Space, then Space in the green.'); }
    else if (S.me === 'bat') { const b = BOWLERS[S.mode === 'match' ? (S.n / 4 | 0) % 3 : S.seed ??= Math.random() * 3 | 0]; if (S.bw !== b) { S.bw = b; if (S.bowler && S.bowler !== K.me) S.bowler.group.visible = false; S.bowler = K.man(b.role, 60 + b.k); S.say = 2; G.ui.toast(`Bowling: ${b.name}. ${b.tag}`); } K.tip(G.isTouch ? 'Swipe where you want to hit as the two rings meet. Keep swiping: in the air.' : 'Hold A / D / S to aim, press Space as the two rings meet. L: loft.'); }
    else { S.mx ??= .15; S.mz ??= 5.6; S.bw = null; K.tip(G.isTouch ? 'Drag to place the ball. Pick a ball. Press BOWL, then again in the green.' : 'A D W S: where it lands. 1-4: which ball. Space to run in, Space again in the green.'); }
    for (const f of [...S.fld, S.keeper]) { if (f.keep) f.z = CREASE + (slow() ? 3.2 : 9.5); f.home = true; if (first) at(f.h, f.x, f.z, Math.atan2(-f.x, -f.z)); f.busy = null; }
    at(S.striker, -.42, CREASE + .1, Math.PI / 2); at(S.bat2, -1.7, -CREASE + .2, 0); at(S.bowler, .75, -STUMP - (slow() ? 5 : 9.5), 0); for (const h of [S.striker, S.bat2]) h.reset(); S.striker.look?.(1.05);
    if (S.n > 1) K.tip('');
    paint(); at(S.ump, S.me === 'bat' ? .6 : -2.1, -STUMP - 2.2, 0); S.end2 = 0; board(); view(true);
  }
  const slow = () => S.me === 'bat' && !S.duel ? S.bw?.kind === 'spin' : BALLS[S.kind].v < 20;
  // where the ball goes from hand to bat: land (bx, bz) at time tb, then to the batter's crease
  function deliver(q, bx, bz) {
    const x0 = .42, y0 = 2.12, z0 = -CREASE - .1, v = q.v, tb = (bz - z0) / v, vx = (bx - x0) / tb - q.sw * tb / 2, vy = (BR - y0 + GR / 2 * tb * tb) / tb, vyb = vy - GR * tb, up = Math.min(5.4, -vyb * (q.sp ? .62 : .56)), vz2 = v * (q.sp ? .8 : .86), vx2 = (vx + q.sw * tb) * .8 + q.sp;
    S.d = { q, x0, y0, z0, vx, vy, tb, bx, bz, up, vz2, vx2, v }; S.ta = tb + (CREASE - .05 - bz) / vz2; const p = V3(), a = ballAt(S.ta, p); S.ax = a.x; S.ay = a.y; S.bt = 0; S.phase = 'fly'; W.ball.on(true); W.ball.spin = 30; W.ring.position.set(cx + bx, gy + .03, cz + bz); W.ring.visible = S.me === 'bat'; G.audio.swing?.(); paint();
  }
  function ballAt(t, out) { const d = S.d; if (t <= d.tb) return out.set(d.x0 + d.vx * t + d.q.sw * t * t / 2, d.y0 + d.vy * t - GR / 2 * t * t, d.z0 + d.v * t); const u = t - d.tb; let y = BR + d.up * u - GR / 2 * u * u; if (y < BR) { const u2 = u - 2 * d.up / GR; y = BR + Math.abs(d.up * .4 * u2 - GR / 2 * u2 * u2) * (u2 > 0 && u2 < .8 * d.up / GR ? 1 : 0); } return out.set(d.bx + d.vx2 * u, y, d.bz + d.vz2 * u); }
  // one press of the big button
  function main() {
    if (!S) return; if (S.me === 'bat') { if (S.phase === 'field') { if (!S.ballDead && S.want < 4) { S.want++; K.sound.good(0); } } else hit(); return; }
    if (S.phase === 'field') return tap(); if (S.phase === 'aim') { S.phase = 'run-up'; S.t = 0; S.mt = 0; S.duel?.send('up', { b: S.ball, k: S.kind, f: S.field }); K.tip('Now press again in the green'); paint(); } else if (S.phase === 'run-up' && !S.press && S.t > .35) { S.press = true; S.acc = meterAt(S.mt) - .72; if (S.acc > .2) S.nb = true; G.audio.ui?.(); }
  }
  const meterAt = t => { const u = t * .62 % 2; return u < 1 ? u : 2 - u; };
  function hit() { if (S.me !== 'bat' || S.phase !== 'fly' || S.sw) return; const m = K.move(); let aim = S.aim; if (aim === undefined || aim === null) aim = Math.atan2(m.x, m.y); swing(S.bt + LEAD - S.ta, aim, S.loft || K.held('ShiftLeft')); tell(); }
  // the swipe went on: turn the stroke into a lofted one before the ball arrives
  function lift() { const w = S.sw; w.air = true; if (w.k === 'drive') w.k = 'loft'; if (!w.miss) w.shot = stroke(w.err, w.aim, true); tell(); }
  const tell = () => { const w = S.sw; w && S.duel?.send('swing', { b: S.ball, k: w.k, a: +(w.aim || 0).toFixed(2), e: +w.err.toFixed(3), u: !!w.air, m: !!w.miss }); };
  // err: seconds late (+) or early (-); aim: 0 straight, + off side, up to +-PI behind
  const width = () => S.me === 'bat' ? 1.35 + S.help : 1;
  function swing(err, aim, air) {
    let k = 'drive'; if (air) k = 'loft'; if (aim < -.9 || (S.ay > 1.05 && aim < .4)) k = 'pull'; else if (aim > 1) k = 'cut'; S.sw = { t: 0, k, dur: LEAD, err, aim, air }; S.striker.squat?.(1.1); G.audio.swing?.(); W.cue.off();
    const mine = S.me === 'bat', reach = Math.abs(S.ax - .1) < (mine ? .95 : .78) && S.ay < 1.85; S.aim = null; if (mine) K.timing(err, .045, .22);
    if (!reach || Math.abs(err) > .165 * width()) { S.sw.miss = true; S.late = err; return; }
    S.sw.dur = clamp(S.ta - S.bt, .05, .34); S.sw.shot = stroke(err, aim, air); // the bat comes down so that it is there when the ball is
  }
  function stroke(err, aim, air) {
    // does the stroke suit the ball?
    const x = S.ax, y = S.ay, tq = Math.abs(err), w = width(), k = S.sw.k, mine = S.me === 'bat', bad = mine ? .6 : 1; let fit = 1; if (k === 'drive' && y > 1.05) fit -= .3 * bad; if (k === 'pull' && (x > .35 || y < .45)) fit -= .35 * bad; if (k === 'cut' && (x < .05 || y < .3)) fit -= .35 * bad; if (k === 'loft' && y < .22) fit -= .3 * bad;
    let q = clamp(1.12 - tq / (.15 * w), 0, 1) * fit; const edge = tq > .125 * w || q < .12;
    let th = aim - clamp(-err, -.2, .2) * (mine ? 2.4 : 4.4), el, v; if (edge) { th = (err > 0 ? 1 : -1) * rnd(2.3, 2.95); el = rnd(-.02, .42); v = rnd(10, 17); q = 0; } else if (air) { el = lerp(.98, .62, q) + rnd(-.03, .05); v = lerp(12, 27.5, q); } else { el = lerp(.3, .05, q) * rnd(.4, 1); v = lerp(12, 33, Math.pow(q, 1.1)); }
    if (!edge && Math.abs(aim) > 2.2) v = Math.min(v, 17); S.edge = edge; return { th: th + rnd(-.05, .05), el, v, q, edge };
  }
  /* contact: fly the whole ball now, so every fielder knows where to run */
  function contact(o, theirs) {
    const p = ballAt(S.ta, V3()); K.sound.bat(o.edge ? .4 : .5 + o.q * .8); K.hit(o.edge ? .2 : .25 + o.q * .85, W.ball.p); W.ball.hot = o.q > .85 ? 1.6 : 0; if (S.me === 'bat') S.help = Math.max(0, S.help - .1); S.path = []; const v = V3(Math.sin(o.th) * Math.cos(o.el) * o.v, Math.sin(o.el) * o.v, -Math.cos(o.th) * Math.cos(o.el) * o.v), dt = 1 / 60; let b = 0, bound = null; p.y = Math.max(p.y, .3);
    for (let i = 0; i < 60 * 9; i++) {
      const s = v.length(); v.multiplyScalar(1 - .0075 * s * dt); v.y -= GR * dt; p.addScaledVector(v, dt); const g = H(p.x, p.z) - gy + BR; if (p.y < g) { p.y = g; if (v.y < -.9) { v.y *= -.46; v.x *= .78; v.z *= .78; } else { v.y = 0; const k = Math.max(0, 1 - (1.5 / Math.max(.4, Math.hypot(v.x, v.z)) + .1) * dt); v.x *= k; v.z *= k; } b ||= i + 1; }
      S.path.push([p.x, p.y, p.z, b ? 1 : 0]); if (!bound && Math.hypot(p.x, p.z) > R) { bound = { i, six: !b || S.path.length - b < 2 }; if (i > 20) break; } if (Math.hypot(v.x, v.z) < .15 && b) break;
    }
    // who gets there first?
    let best = null; const men = [...S.fld, S.keeper, { h: S.bowler, name: 'the bowler', bowler: true }];
    if (theirs) { const x = int(theirs.x, 0, men.length - 1); if (x !== null) best = { i: int(theirs.i, 0, S.path.length - 1, 0), f: men[x], fly: !!theirs.fly, drop: false }; }
    else for (const f of men) { const fx = lx(f.h), fz = lz(f.h), sp = f.bowler ? 3.6 : 5.3, lag = f.keep ? .12 : f.bowler ? .5 : .42; for (let i = 6; i < S.path.length; i += 2) { const q = S.path[i], t = i / 60; if (bound && i >= bound.i) break; if (q[1] > 2.35) continue; const d = Math.hypot(q[0] - fx, q[2] - fz); if (d - (q[1] > .5 ? .7 : .45) <= Math.max(0, t - lag) * sp) { if (!best || i < best.i) best = { i, f, fly: !q[3], stretch: d / Math.max(.3, t * sp) }; break; } } }
    if (best) { best.f.busy = 'ball'; S.get = best; if (best.fly && !theirs) { best.p = (best.stretch > .8 ? .32 : .1) + (o.edge ? .12 : 0) + (S.path[best.i][1] < .4 ? .15 : 0); best.drop = Math.random() < best.p; } } else S.get = null;
    if (S.duel && !theirs) S.duel.send('hit', { b: S.ball, th: o.th, el: o.el, v: o.v, q: o.q, g: !!o.edge, x: best ? men.findIndex(m => m.h === best.f.h) : -1, i: best ? best.i : 0, fly: !!best?.fly });
    // the next two nearest move as well: one backs up, one covers the stumps
    S.bound = bound && (!best || best.i >= bound.i) ? bound : null; S.phase = 'field'; S.ft = 0; S.shot = o; W.ring.visible = false; S.throwAt = null; if (o.q > .8) W.crowd.cheer(1); paint(); if (S.me === 'bat' && !S.bound) K.tip(G.isTouch ? 'Safe runs are taken for you. Tap to risk one more.' : 'Safe runs are taken for you. Space to risk one more.'); else K.tip('');
    if (S.duel) { S.want = 0; if (watching() && S.get) K.tip(G.isTouch ? 'Tap as the rings meet: dive, and throw harder.' : 'Space as the rings meet: dive, and throw harder.'); paint(); }
    else if (S.me === 'bowl') S.want = S.bound ? 0 : Math.max(0, Math.min(3, Math.floor((back() - .25) / RUN + (Math.random() < .12 ? 1 : 0))));
  }
  // seconds until the ball could be back at the stumps
  const back = () => { const g = S.get; if (!g) return S.path.length / 60 + 2; const q = S.path[Math.min(g.i, S.path.length - 1)]; return g.i / 60 + (g.fly && !g.drop ? 0 : .75) + Math.min(Math.hypot(q[0], q[2] - STUMP), Math.hypot(q[0], q[2] + STUMP)) / 20; };
  function result(kind, runs, text) { // kind: runs, four, six, out, wide, noball
    if (S.phase === 'over') return; const nb0 = !!S.nb; score_(kind, runs, text); if (S.duel && S.me === 'bat') S.duel.send('res', { b: S.ball, k: kind, r: runs || 0, t: text || '', nb: nb0, runs: S.runs, out: S.out, n: S.n }); }
  function score_(kind, runs, text) { S.phase = 'over'; S.t = 0; S.ballDead = true; paint(); K.tip(''); const mine = S.me === 'bat', nb = S.nb; S.nb = false; let extra = 0;
    if (kind === 'wide') { S.runs++; S.log.push('Wd'); K.big('WIDE', mine ? false : true); K.voice('senior', 'Commentator', 'wide', L.wide); board(); return; }
    if (nb && kind === 'out' && text !== 'RUN OUT') { kind = 'runs'; runs = 0; text = 'NO BALL!'; } if (nb) { extra = 1; K.voice('senior', 'Commentator', 'noball', L.noball); } else S.n++;
    S.runs += runs + extra; S.last = { kind, runs };
    if (kind === 'out') { S.out++; S.log.push('W'); K.big(text, mine); if (!S.runs) G.audio.meme?.(mine ? 'sad' : 'laugh', { chance: .8, every: 20 }); K.voice('senior', 'Commentator', 'out', L.out); K.sound.whistle(1); W.crowd.cheer(2.2); K.sound.cheer(); S.ump.reach?.(V3(-.1, 2.3, .25), 1.6); }
    else { S.log.push((nb ? 'N' : '') + (runs || (nb ? '' : '·'))); if (kind === 'six' || kind === 'four') { K.big(kind === 'six' ? 'SIX!' : 'FOUR!', !mine, 1.7); if (kind === 'six') K.slow(.45, 700), G.audio.meme?.(mine ? 'airhorn' : 'gasp'); K.hit(.5); K.voice('senior', 'Commentator', kind, L[kind]); W.crowd.cheer(kind === 'six' ? 3 : 2); K.sound.cheer(); if (mine) G.fx?.puff(cx, gy + .3, cz + CREASE, 4, .4); } else { K.big(text || (runs ? runs + (runs > 1 ? ' RUNS' : ' RUN') : S.sw?.miss || !S.shot ? 'BEATEN' : 'DOT BALL'), mine ? !runs : !!runs, 1); if (!runs && Math.random() < .5 && !nb) K.voice('senior', 'Commentator', 'dot', L.dot); } }
    board();
  }
  function done() {
    const mine = S.me === 'bat'; if ((S.mode === 'match' || S.mode === 'duel') && S.inn === 1) { S.inn = 2; K.balls([]); return innings(mine ? 'bowl' : 'bat', S.runs + 1); }
    if (S.mode === 'duel') return ended();
    S.phase = 'end'; paint(); let won, title, text; const r = S.runs;
    if (mine) { won = S.target ? r >= S.target : true; const b = K.best.set(r, S.mode); text = won ? `Chased ${S.target} with ${left()} balls to spare.` : S.out >= S.wk ? `All out for ${r}. Needed ${S.target}.` : `${r}/${S.out}. ${S.target - r} short.`; if (b) text += '\nYour best score so far.'; }
    else { const mark = S.defend, tie = r === mark - 1; won = r < mark - 1; if (tie && S.mode === 'bowl') won = true; text = S.mode !== 'bowl' ? (tie ? `Both sides made ${r}. Match tied, trophy cut in half.` : won ? `They needed ${mark} and made ${r}/${S.out}.` : `They got there: ${r}/${S.out}.`) : won ? `Defended it. They made ${r}/${S.out} chasing ${mark}.` : `They chased ${mark} with ${left()} balls left.`; }
    const j = won ? K.line('w', ['The Faculty XI demands a re-evaluation.', 'Man of the Match prize: one steel tiffin, slightly used.', 'The mess has named a dosa after you. It is late too.']) : K.line('l', ['The pitch report was plagiarised, says your captain.', 'You blame the sun, the bat and the syllabus.', 'Net practice is at 6 am. So nobody will come.']);
    (won ? G.audio.missionPass : G.audio.missionFail)?.(); if (won) W.crowd.cheer(5); S.won = won; K.finish(won ? 'YOU WIN' : 'YOU LOSE', text + '\n' + j, won ? (S.mode !== 'over' && S.mode !== 'bowl' ? 150 : 80) : 10);
  }

  /* ---------- every frame ---------- */
  const tmp = V3(), g1 = V3(), d1 = V3();
  function bat(h, tool, a) { K.grip(h, tool, g1.set(a[0], a[1], a[2]), d1.set(a[3], a[4], a[5]), a[6] + Math.PI / 2); }
  function posesBatter(dt) { // stance, lift as the ball comes, stroke, follow through
    const h = S.striker, s = S.sw; if (S.phase === 'field' && S.runT > 0 || S.running) return; let a = STANCE;
    if (s) { s.t += dt; const [c, e] = STROKES[s.k], u = s.t / s.dur; a = u < 1 ? mixA(LIFT, c, ease(clamp(u, 0, 1))) : mixA(c, e, ease(clamp((u - 1) / 1.5, 0, 1))); const turn = clamp((u - .6) / 1.8, 0, 1); h.group.rotation.y = Math.PI / 2 + (s.k === 'cut' ? -.35 : s.k === 'pull' ? 1.0 : .55) * ease(turn); S.step = Math.min(1, S.step + dt * 7); h.look?.(1.05 - turn * .5); }
    else { const k = S.phase === 'fly' ? clamp(S.bt / .32, 0, 1) : 0, tapp = S.phase === 'ready' ? Math.max(0, Math.sin(S.t * 5)) * .05 : 0; a = mixA(STANCE, LIFT, ease(k)); a[1] += tapp; h.group.rotation.y = Math.PI / 2; }
    h.setPose('idle', 0, dt); const fwd = s && s.k !== 'pull' && s.k !== 'cut' ? S.step * .45 : 0; at(h, -.42 + clamp((S.ax ?? 0) * .35, -.2, .3) * S.step, CREASE + .1 - fwd); h.stoop?.(...(s ? s.k === 'pull' ? [.08, .12, .1] : s.k === 'cut' ? [.1, .22, .16] : [lerp(.1, .16, S.step), .3, lerp(.12, .34, S.step)] : [.09, .3, .13])); if (s?.shot) { const u = s.t / s.dur, w = u < 1 ? ease(clamp(u * 1.3 - .3, 0, 1)) : ease(clamp(1 - (u - 1) * s.dur / .09, 0, 1)); if (w > 0) { h.group.updateMatrixWorld(true); const b = h.group.worldToLocal(V3(cx + S.ax, gy + S.ay, cz + CREASE - .05)), g = V3(...STROKES[s.k][0]), d = b.clone().sub(g).normalize(); g.copy(b).addScaledVector(d, -.6); a = a.map((v, i) => i < 3 ? lerp(v, g.getComponent(i), w) : i < 6 ? lerp(v, d.getComponent(i - 3), w) : v); } } bat(h, W.bat, a);
  }
  // the bowling arm: a full circle over the shoulder, ball leaves at the top
  function arm(h, k) { const a = lerp(2.6, -3.0, k), A = V3(-.2 - .06 * Math.sin(k * 3), 1.42 + Math.cos(a) * .62, Math.sin(-a) * .62 + .05), B = V3(.25, 1.42 + Math.cos(a + 2.4) * .5, .28 + Math.sin(-a - 2.4) * .3); h.hands(B, A); }
  const runTime = () => slow() ? (STUMP + 5 - CREASE - .35) / 3.6 : (STUMP + 9.5 - CREASE - .35) / 6.4;
  function runUp(dt, t = S.t) {
    const h = S.bowler, sl = slow(), sp = sl ? 3.6 : 6.4, z0 = -STUMP - (sl ? 5 : 9.5), z1 = -CREASE - .35, T = (z1 - z0) / sp, z = Math.min(z1 + .5, z0 + sp * t); at(h, .75, z, 0); h.setPose(sl ? 'walk' : 'run', sp * (t > T ? .4 : 1), dt); const k = clamp((t - T + .3) / .36, 0, 1); if (k > 0) arm(h, k * .62);
    return k >= 1 || t > T + .05;
  }
  // the delivery the bowler's two presses made
  function release() {
    const b = BALLS[S.kind], a = S.press ? S.acc : .3 * pick([-1, 1]), e = Math.abs(a); S.good = clamp(1.2 - e / .2, 0, 1); K.big(!S.press ? '' : S.good > .95 ? 'PERFECT' : S.good > .5 ? 'Good release' : a < 0 ? 'Too soon' : 'Too late', S.good < .5, .6); if (!S.press) S.nb = Math.random() < .3; K.meter(null);
    return { q: { v: b.v * (1 - Math.min(.12, e * .4)), sw: b.sw * (.4 + .6 * S.good), sp: b.sp * (.4 + .6 * S.good) }, bx: S.mx + a * rnd(.6, 2.2), bz: clamp(S.mz - a * 6, 1, 9.4) };
  }
  function update(dt) {
    if (!S || S.phase === 'end') { if (S) idle(dt); K.syncMe(); W.crowd.update(dt); K.tick(dt); return; }
    S.t += dt; K.tick(dt); W.crowd.update(dt); const mine = S.me === 'bat'; S.ump.setPose('idle', 0, dt); if (S.phase !== 'field') S.running = false;
    for (const o of W.st) if (o.t > 0) { o.t -= dt; for (const p of o.parts) if (p.v) { p.v[1] -= GR * dt; p.position.x += p.v[0] * dt; p.position.y += p.v[1] * dt; p.position.z += p.v[2] * dt; p.rotation.x += p.v[3] * dt; p.rotation.z += p.v[4] * dt; if (p.position.y < gy + .04) { p.position.y = gy + .04; p.v = null; p.rotation.set(Math.PI / 2, p.rotation.y, rnd(0, 6)); } } }
    // the arrow shows where you are aiming
    if (mine && (S.phase === 'ready' || S.phase === 'run-up' || S.phase === 'fly') && !S.sw) { const m = K.move(), a = Math.atan2(m.x, m.y); if (!G.isTouch) { W.arrow.visible = true; W.arrow.position.set(cx + .1, gy + .03, cz + CREASE - 1.1); W.arrow.rotation.y = -a; W.arrow.material.color.set(S.loft || K.held('ShiftLeft') ? '#ff8b3a' : '#ffe14a'); } } else W.arrow.visible = false;
    if (S.phase === 'ready') { S.bowler.setPose('idle', 0, dt); S.striker.look?.(1.05); if (S.duel) { const u = got('up'); if (u) { S.kind = int(u.k, 0, 3, 0); S.field = int(u.f, 0, 2, 0); spread(); S.phase = 'run-up'; S.t = 0; at(S.bowler, .75, -STUMP - (slow() ? 5 : 9.5), 0); paint(); } } else if (S.t > (S.n ? .7 : 1.5)) { S.phase = 'run-up'; S.t = 0; } }
    else if (S.phase === 'aim') { const m = K.move(); S.mx = clamp(S.mx + m.x * dt * 1.3, -1.3, 1.3); S.mz = clamp(S.mz - m.y * dt * -4.2, 2.2, 8.9); S.bowler.setPose('idle', 0, dt); W.ring.visible = true; W.ring.position.set(cx + S.mx, gy + .03, cz + S.mz); }
    else if (S.phase === 'run-up') {
      const T = runTime(), d = S.duel, slowDown = d && !mine ? T / (T + d.rtt()) : 1;
      if (!mine && !S.sent) { if (!S.press) S.mt += dt; K.meter(meterAt(S.mt), .72, .075); }
      const there = runUp(dt, S.t * slowDown);
      if (d && mine) { const m = there && got('ball'); if (m) { S.nb = !!m.nb; deliver({ v: num(m.v, 10, 35, 20), sw: num(m.sw, -6, 6, 0), sp: num(m.sp, -4, 4, 0) }, num(m.x, -3, 3, 0), num(m.z, 1, 9.4, 5)); } }
      else if (d) { // the numbers go as soon as they are decided; the ball leaves this hand one round trip later
        if (!S.sent && (S.press || S.t >= T)) { const r = release(); S.sent = { ...r, at: Math.max(T, S.t) + d.rtt() }; d.send('ball', { b: S.ball, v: r.q.v, sw: r.q.sw, sp: r.q.sp, x: r.bx, z: r.bz, nb: !!S.nb }); }
        if (S.sent && S.t >= S.sent.at) { deliver(S.sent.q, S.sent.bx, S.sent.bz); W.ring.visible = false; K.tip(''); }
      } else if (there) {
        if (mine) { const b = S.bw, wild = 1 + S.n * .02, len = pick(['good', 'good', 'full', 'full', 'short', 'yorker']), bz = { good: rnd(4.2, 5.6), full: rnd(6, 7.2), short: rnd(1.2, 3), yorker: rnd(8, 8.6) }[len], side = b.sw ? pick([-1, 1]) : 1, q = { v: b.v * rnd(.95, 1.04) * (.86 + Math.min(.14, S.n * .035) - S.help * .25), sw: b.sw * side, sp: b.sp * pick([-1, 1, 1]) }; const T = (CREASE - bz) / (q.v * .84), want = clamp(rnd(-.22, .48) * wild, -.4, .7); deliver(q, want - (q.sp || 0) * T * .8 - (q.sw ? q.sw * .12 : 0), bz); }
        else { const r = release(); deliver(r.q, r.bx, r.bz); W.ring.visible = false; K.tip(''); plan(); }
      }
    } else if (S.phase === 'fly') {
      S.bt += dt; if (watching()) S.bt = Math.min(S.bt, holdAt()); ballAt(S.bt, tmp); W.ball.p.set(cx + tmp.x, gy + tmp.y, cz + tmp.z); W.ball.draw(gy, dt); S.bowler.setPose('walk', 1.4, dt); arm(S.bowler, .62 + clamp(S.bt / .3, 0, 1) * .38); at(S.bowler, .75 + S.bt * .4, -CREASE + .15 + S.bt * 1.6, 0);
      if (W.ring.visible) W.ring.scale.setScalar(.75); if (S.bt > S.d.tb && !S.pit) { S.pit = true; K.sound.knock(.35); G.fx?.puff(cx + S.d.bx, gy + .05, cz + S.d.bz, 3, .35); W.ring.visible = false; } if (S.bt < S.d.tb) S.pit = false;
      if (mine && !S.sw) W.cue.at(cx + S.ax, gy + Math.max(.2, S.ay), cz + CREASE - .3, S.ta - LEAD - S.bt, .06 * width());
      if (!mine && S.ai && S.bt >= S.ai.at && !S.sw) swing(S.ai.at + LEAD - S.ta, S.ai.aim, S.ai.air);
      if (watching()) theirBall();
      else if (S.bt >= S.ta && S.sw?.shot) { W.cue.off(); contact(S.sw.shot); }
      else if (S.bt >= S.ta + (STUMP - CREASE) / S.d.vz2 && !S.past) { S.past = true; ballAt(S.bt, tmp); if (Math.abs(tmp.x) < .13 + BR && tmp.y < .74 + BR) { S.past = false; shatter(W.st[0], S.d.vx2, S.d.vz2); S.bowled = .55; if (mine) S.help = Math.min(.45, S.help + .15); K.hit(.9); result('out', 0, 'BOWLED!'); S.striker.emote?.('surprise', 2); } }
      else if (S.past && tmp.z > lz(S.keep) - .5) { S.past = false; W.ball.on(false); K.sound.clap(); if (Math.abs(S.ax) > .98 && !S.sw) result('wide'); else { const late = S.sw?.miss && S.late; if (mine) S.help = Math.min(.45, S.help + .15); result('runs', 0, S.sw?.miss ? (late > 0 ? 'TOO LATE' : late < 0 ? 'TOO EARLY' : 'MISSED') : 'LEFT ALONE'); } }
    } else if (S.phase === 'field') fielding(dt);
    else if (S.phase === 'over') { if (S.bowled > 0) { S.bowled -= dt; } S.bowler.setPose(S.last?.kind === 'out' && S.me === 'bowl' ? 'cheer' : 'idle', 0, dt); if (W.ball.mesh.visible) rest(dt); if (S.t > (S.last?.kind === 'runs' ? 1 : 2.1)) next(); }
    // everybody else
    if (S.phase !== 'field') for (const f of [...S.fld, S.keeper]) { const d = Math.hypot(f.x - lx(f.h), f.z - lz(f.h)); if (S.phase === 'over' && S.last?.kind === 'out' && S.me === 'bowl') f.h.setPose('cheer', 0, dt); else if (d > .3) move(f.h, f.x, f.z, 4.2, dt); else { K.face(f.h, cx, cz + CREASE, dt, 6); f.h.setPose('idle', 0, dt); if (S.phase === 'fly' && f.keep) f.h.squat?.(.5); } }
    if (S.phase !== 'field') { S.bat2.setPose('idle', 0, dt); bat(S.bat2, W.bat2, [.1, .9, .25, .25, -1, .15, 0]); }
    posesBatter(dt); K.syncMe(); S.keep.group.visible = !(mine && slow() && (S.phase === 'ready' || S.phase === 'run-up' || S.phase === 'fly')); view();
  }
  const move = (h, x, z, sp, dt, a, b) => { const d = K.go(h, cx + x, cz + z, sp, dt, a, b); h.group.position.y = H(lx(h), lz(h)); return d; };
  function rest(dt) { S.ft += dt; const q = S.path?.[Math.min(S.path.length - 1, S.ft * 60 | 0)]; if (q && !S.held) { W.ball.p.set(cx + q[0], gy + q[1], cz + q[2]); W.ball.draw(H(q[0], q[2]), dt); } }
  function idle(dt) { for (const h of [S.striker, S.bowler, S.bat2, S.keep, S.ump, ...S.fld.map(f => f.h)]) h.setPose(S.won === (S.me === 'bat') ? (h === S.striker || h === S.bat2 ? 'cheer' : 'idle') : 'idle', 0, dt); }
  // an AI batter reads the ball: harder lengths and changes of pace make the timing worse
  function plan() {
    const b = BALLS[S.kind], same = S.mem.filter(k => k === S.kind).length; S.mem.push(S.kind); if (S.mem.length > 3) S.mem.shift(); const x = S.ax, y = S.ay, bz = S.d.bz, yorker = bz > 7.7 && bz < 8.9, good = bz > 4 && bz < 6, chan = x > .02 && x < .42;
    let err = .05 + (yorker ? .055 : good ? .035 : 0) + (chan ? .025 : 0) + Math.min(.035, Math.abs(S.d.vx2 - S.d.vx) * .008) + (S.mem.length > 1 && S.mem.at(-2) !== S.kind ? .02 : 0) - same * .016 + S.good * .03; if (bz < 2 || (bz > 6 && bz < 7.6)) err *= .7; const rate = need() / Math.max(1, left()), gauss = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5 * 1.7;
    const leave = Math.abs(x) > .75 || (x > .55 && Math.random() < .5); S.ai = leave ? null : { at: S.ta - LEAD + gauss * err, aim: x < -.02 ? rnd(-1.5, -.4) : x > .4 ? rnd(.6, 1.7) : rnd(-.9, .9), air: Math.random() < clamp(.05 + rate * .11, .06, .45) && !yorker };
  }
  function fielding(dt) {
    S.ft += dt; const i = Math.min(S.path.length - 1, S.ft * 60 | 0), q = S.path[i], g = S.get, me = S.me === 'bat';
    if (!S.held) { W.ball.p.set(cx + q[0], gy + q[1], cz + q[2]); W.ball.draw(H(q[0], q[2]), dt); }
    const see = watching(); if (see) { const m = got('run'); if (m) S.want = int(m.w, 0, 4, S.want); const r = got('res'); if (r && (S.due || S.ft > 11)) return applyRes(r); if (S.get && !S.tapped && S.ft < S.get.i / 60 + .15) { const p = S.path[Math.min(S.get.i, S.path.length - 1)]; W.cue.at(cx + p[0], gy + clamp(p[1], .35, 2), cz + p[2], S.get.i / 60 - S.ft, .14); } else W.cue.off(); }
    else if (S.duel && S.want !== S.said) { S.said = S.want; S.duel.send('run', { b: S.ball, w: S.want }); }
    // runners
    if (S.want > S.taken && !S.running && !S.ballDead) { S.running = true; S.runT = 0; if (S.taken === 0) S.up = 1; }
    if (S.running) {
      S.runT += dt; const k = clamp(S.runT / RUN, 0, 1), dir = S.taken % 2 ? -1 : 1, za = lerp(CREASE, -CREASE, k) * dir, A = S.striker, B = S.bat2; at(A, -.95, za, dir > 0 ? Math.PI : 0); at(B, -1.75, -za, dir > 0 ? 0 : Math.PI); for (const [h, b] of [[A, W.bat], [B, W.bat2]]) { h.look?.(0); h.setPose('run', 2 * CREASE / RUN, dt); bat(h, b, [-.12, 1.02, .34, .1, -.35, 1, 0]); }
      if (k >= 1) { S.running = false; S.taken++; S.runT = 0; }
    } else if (S.taken || S.want) { S.striker.setPose('idle', 0, dt); S.bat2.setPose('idle', 0, dt); bat(S.striker, W.bat, STANCE); }
    if (S.me === 'bat' && !S.bound) W.b.run.classList.toggle('go', !S.running && !S.ballDead && back() - S.ft > RUN + .35 && S.want === S.taken);
    if (me && !see && !S.bound && !S.running && !S.ballDead && S.want === S.taken && S.taken < 3 && !(g?.fly && !g.drop && S.taken) && back() - S.ft > RUN + (S.taken ? .8 : .55)) S.want++;
    // the fielders
    const goal = g ? S.path[Math.min(g.i, S.path.length - 1)] : S.path[S.path.length - 1];
    for (const f of [...S.fld, S.keeper, { h: S.bowler, bowler: true }]) {
      if (f.h === g?.f.h) { if (S.throwAt == null && !S.held) { const d = move(f.h, goal[0], goal[2], 5.6, dt); if (d < 1.4 && g.i / 60 - S.ft < .35) { f.h.reach?.(tmp.set(0, clamp(goal[1], .25, 2.2), .45), .5); if (goal[1] < .6) f.h.squat?.(2); } } else { K.face(f.h, cx + S.end[0], cz + S.end[1], dt); f.h.setPose('idle', 0, dt); } }
      else if (f.bowler) { move(f.h, 1.1, -STUMP - .6, 3.4, dt, W.ball.p.x, W.ball.p.z); } else if (f.keep) move(f.h, .5, STUMP + .7, 4.6, dt, W.ball.p.x, W.ball.p.z);
      else { const near = Math.hypot(goal[0] - f.x, goal[2] - f.z) < 17; near ? move(f.h, lerp(f.x, goal[0], .45), lerp(f.z, goal[2], .45), 5, dt) : (K.face(f.h, W.ball.p.x, W.ball.p.z, dt), f.h.setPose('idle', 0, dt)); }
    }
    if (S.bound && S.ft >= S.bound.i / 60) { S.bound.six ? over_('six', 6) : over_('four', 4); return; }
    if (g && !S.held && S.ft >= g.i / 60 && S.throwAt == null) {
      // against a friend a catch waits a moment for the dive: the batter's phone then decides it
      if (g.fly && S.duel && !g.decided) { if (see) { const m = got('field'); if (!m) { const r = got('res'), q = S.path[Math.min(g.i, S.path.length - 1)]; W.ball.p.set(cx + q[0], gy + q[1], cz + q[2]); if (r) applyRes(r); return; } g.drop = !!m.drop; } else { const m = got('tap'), q = S.path[Math.min(g.i, S.path.length - 1)]; if (!m && S.ft < g.i / 60 + clamp(S.duel.rtt() + .3, .3, .8)) { W.ball.p.set(cx + q[0], gy + q[1], cz + q[2]); return; } g.drop = Math.random() < (g.p || .1) * (1.7 - num(m?.q, 0, 1, .35) * 1.4); S.duel.send('field', { b: S.ball, drop: g.drop }); } g.decided = true; }
      if (g.fly && !g.drop) { S.held = true; W.ball.on(false); K.sound.clap(); K.hit(.4); g.f.h.emote?.('happy', 2); if (see) { S.due = true; return; } if (S.shot.edge && g.f.keep) return void (S.held = false, result('out', 0, 'CAUGHT BEHIND!')); S.held = false; return result('out', 0, 'CAUGHT!'); }
      if (g.fly) { K.voice('senior', 'Commentator', 'drop', L.drop); K.big('DROPPED!', S.me === 'bowl', .8); g.fly = false; }
      const p = goal, e = Math.hypot(p[0], p[2] - STUMP) < Math.hypot(p[0], p[2] + STUMP) ? 1 : -1; S.held = true; S.end = [0, e * STUMP]; S.from = [p[0], p[2]]; S.pick = S.ft + (g.drop ? 1.1 : .75); S.throwAt = S.pick + Math.hypot(p[0], p[2] - e * STUMP) / 20; S.threw = false; W.ball.on(false);
    }
    if (S.throwAt != null) {
      if (S.ft >= S.pick) { if (!S.threw) { const d = Math.hypot(S.from[0], S.from[1] - S.end[1]); if (see) { const m = got('throw'); if (m) S.throwAt = S.pick + d / num(m.s, 14, 30, 20); } else if (S.duel) { const sp = 16 + num(got('tap')?.q, 0, 1, .35) * 10; S.throwAt = S.pick + d / sp; S.duel.send('throw', { b: S.ball, s: sp }); } S.threw = true; g.f.h.reach?.(tmp.set(-.2, 2, .5), .5); W.ball.on(true); G.audio.swing?.(); } const k = clamp((S.ft - S.pick) / Math.max(.05, S.throwAt - S.pick), 0, 1), d = Math.hypot(S.from[0], S.from[1] - S.end[1]); W.ball.p.set(cx + lerp(S.from[0], 0, k), gy + lerp(1.7, .55, k) + Math.sin(k * Math.PI) * d * .07, cz + lerp(S.from[1], S.end[1], k)); W.ball.draw(gy, dt); }
      if (S.ft >= S.throwAt && !S.due) { if (see) { S.due = true; return; } S.held = false; S.path = [[0, .3, S.end[1], 1]]; const o = W.st[S.end[1] > 0 ? 0 : 1], k = S.runT / RUN; if (S.running && k < .95) { shatter(o, -S.from[0] * .3, S.end[1] > 0 ? 4 : -4); result('out', S.taken, 'RUN OUT'); } else { K.sound.clap(); result('runs', S.taken + (S.running ? 1 : 0)); } }
    } else if (!g && !S.bound && S.ft > S.path.length / 60 + 2) over_('runs', S.taken);
  }
  /* ---------- against a friend ---------- */
  const watching = () => !!S?.duel && S.me === 'bowl', got = t => S.inbox[t]?.b === S.ball ? S.inbox[t] : null;
  const friend = () => { const L = LOOKS[S.duel.foe.look] || LOOKS[0]; return K.man(L[0], L[1]); };
  const over_ = (k, r, t) => { if (watching()) S.due = true; else result(k, r, t); };
  function spread() { const k = FIELDS[S.field][1]; for (const f of S.fld) { let x = f.x0 * k, z = (f.z0 - 4) * k + 4; const l = Math.hypot(x, z); if (l > R - 3) { x *= (R - 3) / l; z *= (R - 3) / l; } f.x = x; f.z = z; } S.keeper.z = CREASE + (slow() ? 3.2 : 9.5); F.txt(W.b.field, 'Field: ' + FIELDS[S.field][0]); }
  function field() { if (!S?.duel || S.me !== 'bowl' || S.phase !== 'aim') return; S.field = (S.field + 1) % 3; spread(); G.audio.ui?.(); }
  // the bowling side's one thing to do while the ball is in play
  function tap() { if (!watching() || S.phase !== 'field' || S.tapped || !S.get) return; const q = clamp(1.15 - Math.abs(S.get.i / 60 - S.ft) / .45, 0, 1); S.tapped = true; W.cue.off(); K.big(q > .8 ? 'GREAT DIVE!' : q > .4 ? 'Good hands' : 'Slow', q <= .4, .7); S.duel.send('tap', { b: S.ball, q }); paint(); }
  // never run ahead of what is known: wait at the bat for a stroke, or in the gloves for the umpire
  const keeperAt = () => S.ta + (lz(S.keep) - .5 - CREASE) / S.d.vz2, holdAt = () => (S.sw && !S.sw.miss) || got('hit') ? S.ta : keeperAt();
  function theirBall() {
    const w = got('swing'); if (w && !S.sw) { const k = STROKES[w.k] ? w.k : 'drive'; S.sw = { t: 0, k, dur: clamp(S.ta - S.bt, .05, .34), err: num(w.e, -1, 1, 0), aim: num(w.a, -3.2, 3.2, 0), air: !!w.u, miss: !!w.m }; S.striker.squat?.(1.1); G.audio.swing?.(); }
    const h = got('hit'); if (h && S.bt >= S.ta) { W.cue.off(); S.sw ||= { t: 0, k: 'drive', dur: .1, err: 0, aim: 0 }; S.sw.shot = { th: num(h.th, -7, 7, 0), el: num(h.el, -.5, 1.4, .2), v: num(h.v, 0, 36, 15), q: num(h.q, 0, 1, .5), edge: !!h.g }; return contact(S.sw.shot, h); }
    const r = got('res'), past = S.ta + (STUMP - CREASE) / S.d.vz2;
    if (r && S.bt >= Math.min(holdAt(), r.t === 'BOWLED!' ? past : past + .3) - .001) return applyRes(r);
  }
  function applyRes(r) {
    const k = ['runs', 'four', 'six', 'out', 'wide', 'noball'].includes(r.k) ? r.k : 'runs', t = typeof r.t === 'string' ? r.t.slice(0, 20) : ''; W.cue.off(); S.nb = !!r.nb;
    if (t === 'BOWLED!') { shatter(W.st[0], S.d.vx2, S.d.vz2); S.bowled = .55; } else if (t === 'RUN OUT') shatter(W.st[(S.end?.[1] ?? 1) > 0 ? 0 : 1], 0, (S.end?.[1] ?? 1) > 0 ? 4 : -4);
    if (k === 'wide') W.ball.on(false); result(k, int(r.r, 0, 7, 0), t || undefined); S.runs = int(r.runs, 0, 300, S.runs); S.out = int(r.out, 0, S.wk, S.out); S.n = int(r.n, 0, S.balls, S.n); board();
  }
  function versus(duel, mode, resume) {
    const overs = mode === '2' ? 2 : 1; Object.assign(S, { duel, mode: 'duel', balls: overs * 6, wk: overs + 1, field: 0 }); K.duel(duel);
    for (const t of ['up', 'ball', 'swing', 'hit', 'run', 'field', 'throw', 'res', 'tap']) duel.on(t, d => { if (S?.duel === duel && int(d.b, 1, 9999) !== null) S.inbox[t] = d; });
    let bat = duel.first === duel.me, target = 0; const o = resume?.snap;
    if (o) { bat = duel.was(o.bat); S.inn = int(o.inn, 1, 2, 1); target = S.inn === 2 ? int(o.target, 1, 300, 1) : 0; }
    innings(bat ? 'bat' : 'bowl', target);
    if (o) { S.runs = int(o.runs, 0, 300, 0); S.out = int(o.out, 0, S.wk, 0); S.n = int(o.n, 0, S.balls, 0); S.log = Array.isArray(o.log) ? o.log.slice(-6).map(x => String(x).slice(0, 3)) : []; board(); if (over()) done(); }
  }
  function snapshot() { if (!S?.duel || S.phase === 'end') return null; return { bat: S.me === 'bat' ? S.duel.me : S.duel.me === 'a' ? 'b' : 'a', inn: S.inn, target: S.target || S.defend, runs: S.runs, out: S.out, n: S.n, log: S.log.slice(-6) }; }
  function toComputer() { if (!S?.duel) return; S.duel = null; S.mode = 'match'; K.duel(null); K.untag(); S.bw = null; if (S.me === 'bat') S.bowler.group.visible = false, S.bowler = null; if (S.phase !== 'end') { if (over()) done(); else next(true); } }
  function ended() {
    S.phase = 'end'; paint(); const mine = S.me === 'bat', mark = mine ? S.target : S.defend, made = S.runs, tie = made === mark - 1, chased = made >= mark, won = !tie && (mine ? chased : !chased), n = S.duel.foe.name, d = S.duel;
    const text = tie ? `Both made ${made}. A tie: the friendship survives.` : mine ? (won ? `You chased ${mark} with ${left()} balls to spare.` : `You made ${made}/${S.out}, chasing ${mark}.`) : (won ? `${n} made ${made}/${S.out}, chasing ${mark}.` : `${n} chased ${mark} with ${left()} balls left.`);
    (won || tie ? G.audio.missionPass : G.audio.missionFail)?.(); G.audio.meme?.(won ? 'victory' : tie ? 'crickets' : 'sad'); W.crowd.cheer(5); S.won = won; K.finish(tie ? 'MATCH TIED' : won ? 'YOU WIN' : 'YOU LOSE', text, won ? 100 : 20, d.buttons());
  }
  function view(cut) {
    if (cut) K.cut(); const p = W.ball.p, wide = G.camera.aspect > 1;
    if (S.phase === 'field' || (S.phase === 'over' && S.path && S.ft > .2)) { // television: from whichever end is further from the ball, zoomed so the fielder fills the picture
      const g = S.path[Math.min(S.path.length - 1, S.get ? S.get.i : S.bound ? S.bound.i : 1e9)], e = S.end2 ||= g[2] > 2 ? -1 : 1, x = p.x - cx, z = p.z - cz; if (S.end3 !== S.shot) { S.end3 = S.shot; K.cut(); }
      const X = x * .3 + e * 1.5, Z = e * 21, Y = 6.5 + Math.max(0, p.y - gy) * .25, d = Math.hypot(X - x, Z - z, Y); K.cam(cx + X, gy + Y, cz + Z, p.x, lerp(gy + .9, p.y, .7), p.z, 5, clamp(Math.atan(6.4 / d) * 114.6, 22, wide ? 50 : 40)); }
    else if (S.me === 'bat') K.cam(cx + .8, gy + 2.25, cz + CREASE + (wide ? 5.6 : 6), cx + .2, gy + .55, cz - 2, 6, wide ? 44 : 42);
    else K.cam(cx + .15, gy + 2.5, cz - STUMP - 5.4 + (S.phase === 'fly' ? 1.6 : 0), cx + .1, gy + .62, cz + CREASE, 5, wide ? 19 : 24);
  }
  function key(c) { if (c === 'Space' || c === 'Enter') main(); else if (c === 'KeyL') loft(); else if (c === 'KeyF') field(); else if (/^Digit[1-4]$/.test(c) && S?.phase === 'aim') { S.kind = +c[5] - 1; paint(); } }
  return { id: 'cricket', name: 'Cricket', sport: true, color: 0xc8432b, room: null, seated: true, how: 'Hostel XI against Faculty XI. Bat, bowl, or play two overs a side.', modes: [['over', 'Bat: chase in one over'], ['bowl', 'Bowl: defend in one over'], ['match', 'Match: two overs a side']],
    online: [['1', '1 over each', 'One bats while the other bowls, then you swap and chase.'], ['2', '2 overs each']], snapshot, toComputer,
    at: () => ({ x: G.places.football.x + 30, z: G.places.football.z + 32 }), icon: () => [[new THREE.BoxGeometry(.26, .95, .08).translate(0, 2.2, 0), '#e2bf86'], [new THREE.CylinderGeometry(.05, .05, .42, 8).translate(0, 2.88, 0), '#8c1f1f'], [new THREE.SphereGeometry(.15, 12, 9).translate(.42, 1.95, 0), '#c21f26']],
    start, stop() { for (const b of [W?.bat, W?.bat2]) b?.removeFromParent(); G.mown = G.over = null; if (G.fieldLines) G.fieldLines.value = 1; K.close(); S = null; }, update, key, eye: c => K.eye(c), get state() { return S; }, main, hit, tap, field, get kit() { return K; } };
};
