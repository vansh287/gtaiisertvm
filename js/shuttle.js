// "Campus Shuttle": drive the campus bus, pick students up at the roadside stops and drop them where they are going.
// The stops, their painted bays and three speed breakers stay in the world; the bus and its riders exist only during a shift.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit, clamp, pick, rnd } from './sportkit.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), dist = (a, x, z) => Math.hypot(a.x - x, a.z - z);
const HARD = /^(service|unclassified|residential|tertiary)$/;
// id, short name on the bubbles, name on the board, where to look if not the place's door, the way the bus usually passes
const WANT = [['anamudi', 'Anamudi', 'ANAMUDI HOSTEL'], ['sispara', 'Sispara', 'SISPARA HOSTEL', null, 1.9], ['ponmudi', 'Ponmudi', 'PONMUDI HOSTEL'], ['agasthya', 'Agasthya', 'AGASTHYA HOSTEL'], ['lhc', 'LHC', 'LECTURE HALL COMPLEX', { x: -150, z: -266 }, -2.36], ['physics', 'Physics', 'SCHOOL OF PHYSICS', null, 1.5], ['chemistry', 'Chemistry', 'SCHOOL OF CHEMISTRY', { x: -22, z: -130 }], ['biology', 'Biology', 'SCHOOL OF BIOLOGY'], ['admin', 'Admin', 'ADMINISTRATIVE COMPLEX', { x: -197, z: -205 }], ['library', 'Library', 'CENTRAL LIBRARY'], ['cdh1', 'CDH', 'CENTRAL DINING HALL', null, -2.6], ['math', 'Maths', 'SCHOOL OF MATHEMATICS', null, -2.2], ['gate', 'Main Gate', 'MAIN GATE'], ['ankita', 'Ankita', 'ANKITA']];

const SAY = {
  board: [{ rom: 'Bhaiya jaldi, attendance ka sawaal hai!', en: 'Hurry, bhaiya, it is a question of attendance!' }, { rom: 'Window seat meri. Pehle bol diya.', en: 'Window seat is mine. I called it first.' }, { rom: 'Aaj bus time pe? Koi exam hai kya?', en: 'The bus is on time today? Is there an exam?' }, { rom: 'Seat mil gayi. Din ban gaya.', en: 'I got a seat. My day is made.' }],
  brake: [{ rom: 'Bhaiya brake hai, trampoline nahi!', en: 'Bhaiya, it is a brake, not a trampoline!' }, { rom: 'Mera sir aage wali seat se mil gaya.', en: 'My head just met the seat in front.' }, { rom: 'Itna brake? Saamne HOD tha kya?', en: 'Braking that hard? Was it the HOD?' }],
  turn: [{ rom: 'Bus hai bhaiya, giant wheel nahi!', en: 'It is a bus, bhaiya, not a giant wheel!' }, { rom: 'Aap left mude, mera nashta bhi.', en: 'You turned left, and so did my breakfast.' }, { rom: 'Physics lab yahin ho gaya. Centrifugal!', en: 'That was my physics lab. Centrifugal!' }],
  bump: [{ rom: 'Breaker dikha nahi, ya humse nafrat hai?', en: 'Did you miss the breaker, or do you just hate us?' }, { rom: 'Reedh ki haddi ne resignation de diya.', en: 'My spine has handed in its resignation.' }, { rom: 'Chai gayi. Poori chai gayi.', en: 'There goes the tea. All of the tea.' }],
  crash: [{ rom: 'Arre! Deewar ko bhi lift chahiye thi kya?', en: 'Hey! Did the wall want a lift as well?' }, { rom: 'Insurance hai na? Bolo hai!', en: 'You do have insurance, right? Say yes!' }, { rom: 'Bhaiya licence Vithura se liya kya?', en: 'Bhaiya, where exactly did you get that licence?' }],
  missed: [{ rom: 'Arre roko! Mera stop peeche reh gaya!', en: 'Stop! My stop just went past!' }, { rom: 'Bhaiya! Utarna hai, PhD nahi karni idhar!', en: 'Bhaiya! I want to get off, not do a PhD in here!' }, { rom: 'Roko roko roko! Gaadi ghumao!', en: 'Stop stop stop! Turn it round!' }],
  smooth: [{ rom: 'Wah! Chai bhi nahi giri.', en: 'Wow, not one drop of tea spilled.' }, { rom: 'Itna smooth? Aap asli driver ho?', en: 'This smooth? Are you a real driver?' }, { rom: 'Neend aa gayi thi, shukriya.', en: 'I actually fell asleep. Thank you.' }],
  late: [{ rom: 'Attendance gayi. Om shanti.', en: 'My attendance is gone. Rest in peace.' }, { rom: 'Sir bolenge "bus late thi? Naya bahana lao."', en: 'Sir will say: "Late bus? Find a new excuse."' }, { rom: 'Lunch ho gaya. Ab teen baje aana.', en: 'They have gone to lunch. Come back at three.' }],
  thanks: [{ rom: 'Thank you bhaiya!', en: 'Thank you, bhaiya!' }, { rom: 'Chalo, aaj zinda pahunch gaye.', en: 'Well, we arrived alive today.' }, { rom: 'Bhaiya, kal bhi aap hi aana.', en: 'Bhaiya, you drive tomorrow too.' }],
  wrong: [{ rom: 'Ulti side se? Ghoom ke aana padega.', en: 'From the wrong side? Now we have to walk round.' }],
  upi: [{ rom: 'Bhaiya, UPI server down hai. Kal pakka dunga.', en: 'The UPI server is down. I will definitely pay tomorrow.' }],
  prof: [{ rom: 'Chaliye. Aur koi mujhse marks ki baat nahi karega.', en: 'Drive on. And nobody talks to me about marks.' }],
};
const JOKES = [['The students have started a petition. To walk.', 'A goat on the road drives better. It also stops at stops.'], ['Nobody was lost. Some were only shaken and stirred.', 'Half the bus is now religious.'], ['A solid shuttle day: late, loud and alive.', 'Average, like the mess sambar, and just as reliable.'], ['Students said "thank you" without being asked. Suspicious.', 'The Transport Committee may form a committee to praise you.'], ['Smoother than a professor dodging a re-evaluation request.', 'The first campus bus in history that nobody complained about.']];
const MODES = { morning: { title: 'Morning rush', unit: '8:30 class', from: 8 * 60 + 12, due: 8 * 60 + 30 }, office: { title: 'Office run', unit: 'lunch', from: 11 * 60 + 36, due: 12 * 60 }, free: { title: 'Free shift', unit: '' } };

export function createShuttle(F) {
  const { G, el, show, txt } = F, P = G.player;
  const T = () => G.debug.T;
  let K = null, stops = [], byId = {}, breakers = [], bumps = null;

  /* ---------------- the stops, built once, after the rest of the world ---------------- */
  function sample(l, s) { const c = l.c; let i = 0; while (i < c.length - 2 && c[i + 1] < s) i++; const a = l.P[i], b = l.P[i + 1], k = (s - c[i]) / (c[i + 1] - c[i] || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
  const headAt = (l, s, d = 6) => { const a = sample(l, Math.max(0, s - d)), b = sample(l, Math.min(l.len, s + d)); return Math.atan2(b[0] - a[0], b[1] - a[1]); };
  function segDist(l, x, z) { let d = 1e9; for (let i = 1; i < l.P.length; i++) { const a = l.P[i - 1], b = l.P[i], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); d = Math.min(d, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return d; }
  // a place on a road: s metres along line l, travelling `dir`; u runs forward, v outwards to the left
  function frame(l, s, dir) { const [x, z] = sample(l, s), h = wrap(headAt(l, s) + (dir > 0 ? 0 : Math.PI)), f = [Math.sin(h), Math.cos(h)], o = [Math.cos(h), -Math.sin(h)]; return { x, z, h, f, o, hw: l.hw, l, s, dir, at: (u, v) => [x + f[0] * u + o[0] * v, z + f[1] * u + o[1] * v] }; }

  function findStops() {
    const Ph = G.physics, H = G.heightAt;
    const lines = T().lines.filter(l => l.P.length > 1).map(l => { const c = [0]; for (let i = 1; i < l.P.length; i++) c.push(c[i - 1] + Math.hypot(l.P[i][0] - l.P[i - 1][0], l.P[i][1] - l.P[i - 1][1])); return { P: l.P, c, len: c[c.length - 1], hw: l.hw, hard: HARD.test(l.r.k), k: l.r.k }; });
    const hard = lines.filter(l => l.hard), parked = G.debug.vehicles;
    const offRoad = (x, z, m) => lines.every(l => segDist(l, x, z) > (l.hard ? l.hw + m : .6));
    for (const [id, short, board, spot, pass] of WANT) {
      const place = spot || G.places[id]; if (!place) continue;
      let best = null, score = 1e9;
      for (const l of hard) for (let s = 8; s < l.len - 8; s += 2.5) {
        const [cx, cz] = sample(l, s), far = dist(place, cx, cz); if (far > 85 || far >= score) continue;
        for (const dir of [1, -1]) {
          const q = frame(l, s, dir); if (pass !== undefined && Math.cos(q.h - pass) < 0) continue; const bend = Math.abs(wrap(headAt(l, s + 7, 2) - headAt(l, s - 7, 2))); if (bend > .2) continue;
          const [sx, sz] = q.at(0, q.hw + 1.9), side = dist(place, sx, sz), cost = side + bend * 40 + Math.abs(H(sx, sz) - H(cx, cz)) * 12; if (cost >= score) continue;
          if (stops.some(o => dist(o, cx, cz) < 30)) continue;
          if (hard.some(o => o !== l && segDist(o, ...q.at(0, q.hw - 1.35)) < o.hw + 2.5)) continue; // not on a junction
          let ok = true;
          for (let u = -10; u <= 17.5 && ok; u += 1.25) if (Ph.blocked(...q.at(u, q.hw - 1.35), u > -6 && u < 6 ? 1.45 : 1.3)) ok = false;
          for (let u = -2.4; u <= 2.4 && ok; u += 1.2) for (const v of [q.hw + .9, q.hw + 2.2]) if (Ph.blocked(...q.at(u, v), .55) || !offRoad(...q.at(u, v), .5)) ok = false;
          for (const u of [3.8, -3.8]) if (ok && Ph.blocked(...q.at(u, q.hw + .7), .4)) ok = false;
          if (ok && parked.some(v => v !== bus && dist(v, ...q.at(0, q.hw)) < 8)) ok = false;
          if (ok) { best = q; score = cost; }
        }
      }
      if (!best) continue;
      const q = best, [bx, bz] = q.at(0, q.hw - 1.35);
      const st = Object.assign(q, { id, short, board, rx: q.x, rz: q.z, x: bx, z: bz }); st.stand = (u, v = q.hw + .8) => { const [x, z] = [st.rx + st.f[0] * u + st.o[0] * v, st.rz + st.f[1] * u + st.o[1] * v]; return [x, z]; };
      stops.push(st); byId[id] = st;
    }
    for (const id of G.street?.bumps ? [] : ['anamudi', 'lhc', 'chemistry']) { // the streets file has its own breakers when it is there // a breaker a little before these stops
      const st = byId[id]; if (!st) continue; const s = st.s - st.dir * 30; if (s < 6 || s > st.l.len - 6) continue;
      const q = frame(st.l, s, st.dir); if (stops.some(o => dist(o, q.x, q.z) < 14)) continue; breakers.push(q);
    }
  }

  function build() {
    if (stops.length) return; findStops();
    const Ph = G.physics, H = G.heightAt, parts = [], boards = [], paintOn = [];
    const colour = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const RH = 128, rows = stops.length + 1, cv = document.createElement('canvas'); cv.width = 1024; cv.height = RH * rows; const c = cv.getContext('2d'); c.textAlign = 'center'; c.textBaseline = 'middle';
    stops.forEach((st, i) => { const y = i * RH; c.fillStyle = '#16382c'; c.fillRect(0, y, 1024, RH); c.strokeStyle = '#f2a93b'; c.lineWidth = 7; c.strokeRect(7, y + 7, 1010, RH - 14); c.fillStyle = '#f8efd8'; c.font = '700 62px "Trebuchet MS",Arial'; c.fillText(st.board, 512, y + 50, 960); c.fillStyle = '#ffd25a'; c.font = '700 34px Arial'; c.fillText('CAMPUS SHUTTLE STOP  \u00b7  \u092c\u0938 \u0938\u094d\u091f\u0949\u092a', 512, y + 100, 960); });
    { const y = stops.length * RH; c.fillStyle = '#1b54a8'; c.fillRect(0, y, 1024, RH); c.fillStyle = '#fff'; c.font = '900 92px Arial'; c.fillText('\ud83d\ude8c  BUS STOP', 512, y + 68); }
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    stops.forEach((st, i) => {
      const { f, o, hw, h } = st, y = H(...st.stand(0, hw + 1.9));
      const at = (u, v) => [st.rx + f[0] * u + o[0] * v, st.rz + f[1] * u + o[1] * v];
      const box = (u, v, ly, du, dv, dy, col, tilt = 0) => { const [x, z] = at(u, v), g = new THREE.BoxGeometry(dv, dy, du); if (tilt) g.rotateZ(tilt); g.rotateY(h); g.translate(x, y + ly, z); parts.push(colour(g, col)); };
      box(0, hw + 1.9, -.34, 5, 1.9, .8, '#b7ab93'); // slab
      for (const u of [-2.05, 2.05]) { box(u, hw + 2.55, 1.3, .12, .12, 2.6, '#31444c'); Ph.circle(...at(u, hw + 2.55), .12); }
      box(0, hw + 2.58, 1.15, 4.1, .06, 1.25, '#2f7a58'); box(0, hw + 2.55, 1.84, 4.1, .1, .1, '#f0dfae'); Ph.wall(...at(-2.1, hw + 2.58), ...at(2.1, hw + 2.58));
      box(0, hw + 1.95, 2.66, 4.7, 1.75, .1, '#a9432f', .09); box(0, hw + 1.95, 2.6, 4.5, 1.55, .05, '#efe6c8', .09);
      box(0, hw + 2.3, .5, 3.4, .42, .08, '#8a5a32'); for (const u of [-1.5, 1.5]) box(u, hw + 2.32, .26, .08, .34, .42, '#31444c');
      // the post on the kerb that an approaching driver reads
      box(4.3, hw + .55, 1.3, .09, .09, 2.6, '#c9ccd0'); box(4.3, hw + .55, 2.62, .08, 1.5, .5, '#31444c');
      const board = (u, v, ly, w, ht, ry, row) => { const [x, z] = at(u, v), g = new THREE.PlaneGeometry(w, ht), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setY(k, 1 - (row + 1 - uv.getY(k)) / rows); g.rotateY(ry); g.translate(x, y + ly, z); boards.push(g); };
      const road = Math.atan2(-o[0], -o[1]), back = wrap(h + Math.PI);
      board(0, hw + 1.06, 2.34, 3.7, .463, road, i);
      board(4.3 - .05, hw + .55, 2.62, 1.44, .4, back, stops.length); board(4.3 + .05, hw + .55, 2.62, 1.44, .4, h, stops.length);
      board(0, hw + 2.54, 1.3, 3, .375, road, i);
      // the painted bay
      const line = (u0, v0, u1, v1, w, col) => paintOn.push([at(u0, v0), at(u1, v1), w, col]);
      for (const v of [hw - 2.75, hw - .12]) line(-5.4, v, 5.4, v, .13, '#e8b62c'); for (const u of [-5.4, 5.4]) line(u, hw - 2.8, u, hw - .06, .16, '#e8b62c');
      for (let u = -4.4; u < 4.5; u += 2.2) line(u, hw - .55, u + 1.1, hw - .55, .1, '#d9d5c5');
    });
    for (const b of breakers) for (let k = 0, v = -b.hw; v < b.hw - .05; k++, v += .55) { const [x, z] = b.at(0, v + .27), g = new THREE.CylinderGeometry(.34, .34, Math.min(.55, b.hw - v), 10, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); g.scale(1, .3, 1); g.rotateY(b.h); g.translate(x, H(x, z) + .005, z); parts.push(colour(g, k % 2 ? '#e8b62c' : '#1c1d1f')); }
    // road paint follows the ground, in short pieces
    const V = [], C = [], col = new THREE.Color();
    for (const [a, b, w, k] of paintOn) { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), n = Math.ceil(L / .9), nx = -dz / L * w / 2, nz = dx / L * w / 2; col.set(k);
      for (let i = 0; i < n; i++) { const p = [], q = []; for (const t of [i / n, (i + 1) / n]) { const x = a[0] + dx * t, z = a[1] + dz * t; p.push([x + nx, H(x + nx, z + nz) + .045, z + nz]); q.push([x - nx, H(x - nx, z - nz) + .045, z - nz]); } for (const v of [p[0], p[1], q[0], q[0], p[1], q[1]]) { V.push(...v); C.push(col.r, col.g, col.b); } } }
    const paintG = new THREE.BufferGeometry(); paintG.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); paintG.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); paintG.computeVertexNormals();
    const paintM = new THREE.Mesh(paintG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
    // one group per stop would cost a draw each: all the shelters are one mesh, all the boards another
    const solid = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 })); solid.castShadow = solid.receiveShadow = true;
    const signs = new THREE.Mesh(mergeGeometries(boards), new THREE.MeshStandardMaterial({ map, roughness: .6, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .18 }));
    paintM.receiveShadow = true; const group = new THREE.Group(); group.add(solid, signs, paintM); G.scene.add(group); api.group = group;
  }
  queueMicrotask(() => { build(); });
  G.on('enter', () => { if (api.group) api.group.visible = false; }); G.on('exit', () => { if (api.group) api.group.visible = true; });

  /* ---------------- screen ---------------- */
  const CSS = `body.fun-bus.fun-on .minimap{display:block!important}body.fun-bus .touch{display:block!important}body.fun-bus .sk-pad,body.fun-bus .cb-off,body.fun-bus .sk-dots{display:none!important}
body.fun-bus .sk-top{left:50%;transform:translateX(-50%);top:calc(8px + var(--sat))}
.bus-comfort{position:absolute;left:50%;top:calc(52px + var(--sat));transform:translateX(-50%);width:190px;height:9px;border-radius:5px;background:#0b1216d0;border:1px solid #f6e7c877;overflow:hidden}.bus-comfort i{display:block;height:100%;width:100%}
body.fun-bus .sk-btns{bottom:calc(110px + var(--sab));max-width:200px}body.fun-bus .sk-tip{top:calc(66px + var(--sat));bottom:auto;max-width:min(560px,70vw);white-space:normal;width:max-content}
body.fun-bus .subtitle{top:calc(104px + var(--sat));bottom:auto}body.fun-bus .toasts{top:calc(150px + var(--sat))}body.fun-bus .prompt{display:none!important}
@media (pointer:coarse) and (orientation:landscape){body.fun-bus .sk-btns{right:calc(178px + var(--sar));bottom:calc(14px + var(--sab))}body.fun-bus .sk-tip{max-width:46vw;font-size:12px}body.fun-bus .subtitle{top:calc(108px + var(--sat));max-width:46vw;font-size:13px}}
@media (orientation:portrait){body.fun-bus .sk-top{max-width:96vw;top:calc(56px + var(--sat))}.bus-comfort{top:calc(101px + var(--sat))}body.fun-bus.fun-on .minimap{top:calc(118px + var(--sat));bottom:auto}body.fun-bus .sk-tip{top:calc(120px + var(--sat));left:auto;right:8px;transform:none;max-width:calc(100vw - 150px);font-size:12px}body.fun-bus .sk-btns{bottom:calc(206px + var(--sab));right:calc(14px + var(--sar))}body.fun-bus .subtitle{top:calc(262px + var(--sat));max-width:88vw;font-size:13px}body.fun-bus .toasts{top:calc(330px + var(--sat))}}`;
  let comfortEl, comfortBar, doorBtn, endBtn, turnBtn;
  function ui() {
    if (K) return; K = createKit(F, 'bus'); document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));
    comfortEl = el('div', 'bus-comfort', K.root); comfortBar = el('i', '', comfortEl);
    doorBtn = K.button('Doors', () => toggleDoors(), 'main'); turnBtn = K.button('Turn round', () => turnRound(), ''); endBtn = K.button('End shift', () => finish(), '');
  }

  /* ---------------- a shift ---------------- */
  let S = null, bus = null, moved = [];
  const SEAT_Y = .72, bubbles = {};
  function bubble(st) {
    const m = bubbles[st.id] ||= (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 112; const c = cv.getContext('2d'); c.fillStyle = '#fff8e6'; c.strokeStyle = '#16382c'; c.lineWidth = 6; c.beginPath(); c.roundRect(4, 4, 248, 80, 18); c.fill(); c.stroke(); c.beginPath(); c.moveTo(110, 84); c.lineTo(128, 108); c.lineTo(146, 84); c.fill(); c.fillStyle = '#16382c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 44px Arial'; c.fillText('\u2192 ' + st.short, 128, 46, 232); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: t, depthWrite: false }); })();
    const s = new THREE.Sprite(m); s.scale.set(1.25, .55, 1); return s;
  }
  // the same two dozen faces are reused from shift to shift
  function addPax(from, to, role) {
    let seed = 40; while (S.pax.some(p => p.seed === seed)) seed++;
    const h = K.man(role || (seed % 2 ? 'student_f' : 'student_m'), seed);
    const used = S.pax.filter(p => p.from === from && p.state === 'wait').length, u = [1.6, .5, -.6, -1.7, 2.6, -2.7][used % 6], v = from.hw + .8 + (used > 3 ? .5 : 0), [x, z] = from.stand(u, v);
    K.put(h, x, G.heightAt(x, z), z, Math.atan2(-from.o[0], -from.o[1]) + rnd(-.3, .3)); h.setPose('idle', 0, .1); h.group.userData.near = false;
    const tag = bubble(to); tag.position.set(0, 2.15 + (used % 2) * .34, 0); h.group.add(tag);
    const p = { h, seed, from, to, role, prof: /prof/.test(role || ''), state: 'wait', tag, comfort: 100, wave: rnd(0, 6), u, v }; S.pax.push(p); return p;
  }
  const PLAN = { morning: { pick: [['ponmudi', 4], ['cdh1', 3]], drop: ['math', 'lhc'], split: [3, 4] }, office: { pick: [['ponmudi', 3], ['cdh1', 3]], drop: ['admin'], split: [6] } };

  // where the bus begins: a clear bit of the left lane a little before the first stop
  function depot(st) {
    for (let back = 42; back > 8; back -= 4) { const s = st.s - st.dir * back; if (s < 6 || s > st.l.len - 6) continue; const q = frame(st.l, s, st.dir); let ok = true; for (let u = -5; u <= Math.min(back - 4, 30); u += 1.25) if (G.physics.blocked(...q.at(u, q.hw - 1.4), 1.3)) ok = false; if (ok) { const [x, z] = q.at(0, q.hw - 1.4); return { x, z, h: q.h }; } }
    return { x: st.x, z: st.z, h: st.h };
  }

  function start(mode = 'morning') {
    ui(); build(); if (P.inside) G.enter(null);
    K.open(); mode = MODES[mode] ? mode : 'morning';
    S = { mode, M: MODES[mode], pax: [], t: 0, money: 0, comfort: 100, door: 0, open: false, holdAt: null, sp: 0, h: 0, acc: 0, cool: 0, latT: 0, silent: 0, quiet: 0, done: false, events: { brake: 0, turn: 0, bump: 0, crash: 0, missed: 0 }, delivered: 0, late: 0, upi: null, smoothT: 0, idleT: 0, gap: 0, near: null, deadline: 0, way: null, wayT: 0 };
    const has = id => byId[id], plan = PLAN[mode];
    if (plan) {
      const drops = plan.drop.filter(has); let n = 0; const dests = [];
      plan.split.forEach((k, i) => { for (let j = 0; j < k; j++) dests.push(byId[drops[i % drops.length]]); });
      for (const [id, k] of plan.pick) { const st = byId[id] || stops[0]; for (let j = 0; j < k; j++) { let to = dests[(n * 3) % dests.length]; if (to === st) to = byId[drops.find(d => byId[d] !== st)] || stops.find(o => o !== st); addPax(st, to, mode === 'morning' && n === 5 ? 'prof_lemma' : undefined); n++; } }
      S.upi = pick(S.pax.filter(p => !p.prof));
    }
    // the plan's own length sets the clock: a clean run has about a third to spare
    const first = byId[plan ? plan.pick[0][0] : 'ponmudi'] || stops[0], d0 = depot(first);
    if (plan) { let at = d0, len = 0; const todo = [...new Set([...plan.pick.map(p => byId[p[0]]), ...plan.drop.map(has)].filter(Boolean))]; for (const st of todo) { len += dist(at, st.x, st.z); at = st; } S.deadline = len * 1.5 / 5 + todo.length * 12 + 40; }
    // the bus
    if (!bus) bus = G.spawnVehicle('bus', d0.x, d0.z, d0.h, undefined, false); else { Object.assign(bus, { x: d0.x, z: d0.z, h: d0.h, speed: 0, steer: 0, lat: 0, w: 0, gear: 0, _sp: undefined, pitch: 0, roll: 0, sy: 0, sq: 0, dive: 0, go: undefined, oy: undefined, ps: undefined, air: false, climb: 0 }); G.scene.add(bus.m); G.debug.vehicles.push(bus); }
    bus.y = G.heightAt(bus.x, bus.z); bus.m.position.set(bus.x, bus.y, bus.z); bus.m.rotation.set(0, bus.h, 0); bus.m.visible = true; setDoors(0);
    P.pos.set(bus.x, bus.y, bus.z); P.heading = bus.h; G.mount(); G.debug.dist = 12.5; G.debug.pitch = .3; G.debug.yaw = bus.h; G.camera.userData.snap = true;
    S.h = bus.h;
    // parked vehicles standing in the road are wheeled away for the shift
    moved = []; for (const v of G.debug.vehicles) if (v !== bus && !v.own && T().lines.some(l => HARD.test(l.r.k) && segDist(l, v.x, v.z) < l.hw)) { moved.push([v, v.x, v.z]); v.x += 5000; v.m.position.x += 5000; }
    if (!plan) for (let i = 0; i < 3; i++) spawnFree(true);
    show(endBtn, mode === 'free');
    K.tip('');
    G.ui.toast(mode === 'morning' ? 'Class is at 8:30. Seven people are counting on you. Unfortunately.' : mode === 'office' ? 'Signatures needed before lunch. Lunch starts at 12 and ends at 3.' : 'Free shift. No clock, no pension.');
    K.voice('student_m', 'Student', 'start', [{ rom: 'Bhaiya, bus chalao. Dua hum kar lenge.', en: 'Bhaiya, you drive the bus. We will do the praying.' }]);
  }
  function spawnFree(first) {
    const from = pick(stops.filter(s => dist(s, bus.x, bus.z) > (first ? 25 : 70) && S.pax.filter(p => p.from === s && p.state === 'wait').length < 2)); if (!from) return;
    const to = pick(stops.filter(s => s !== from && dist(s, from.x, from.z) > 80)); if (!to) return; const p = addPax(from, to); if (!S.upi && Math.random() < .12) S.upi = p;
  }

  function cleanPax(p) { p.tag.removeFromParent(); p.h.group.removeFromParent(); p.h.group.visible = false; p.h.reset(); }
  function stop() {
    if (!S) return;
    for (const p of S.pax) cleanPax(p);
    if (P.vehicle?.kind === 'bus') G.leaveVehicle();
    if (bus) { G.scene.remove(bus.m); const i = G.debug.vehicles.indexOf(bus); if (i >= 0) G.debug.vehicles.splice(i, 1); bus.speed = 0; }
    for (const [v, x, z] of moved) { v.m.position.x += x - v.x; v.x = x; v.z = z; } moved = [];
    G.ui.clearWaypoint(); G.debug.dist = 4.2; G.debug.pitch = .16; G.audio.engine(null, 0, 0);
    document.getElementById('veil').style.opacity = 0; S = null; K.close();
  }

  /* ---------------- doors ---------------- */
  const setDoors = k => { if (!bus) return; const [a, b] = bus.m.userData.doors; a.rotation.y = -k * 1.5; b.rotation.y = k * 1.5; };
  const walking = () => S.pax.some(p => p.state === 'board' || p.state === 'alight');
  // is the bus in the yellow box of this stop?
  function inBay(st) { const dx = bus.x - st.x, dz = bus.z - st.z, along = dx * st.f[0] + dz * st.f[1], lat = dx * st.o[0] + dz * st.o[1]; return Math.abs(along) < 5.2 && lat > -2.6 && lat < 1.7 && Math.abs(Math.sin(bus.h - st.h)) < .5; }
  // rolling slowly up to a stop, the conductor's hand on the wheel eases the bus in line with the kerb
  function dock(dt) {
    const sp = bus.speed; if (sp < .6 || sp > 6.5) return; const st = nextStop(); if (!st) return; const dx = bus.x - st.x, dz = bus.z - st.z, along = dx * st.f[0] + dz * st.f[1], lat = dx * st.o[0] + dz * st.o[1], turn = wrap(st.h - bus.h);
    if (along < -13 || along > 4 || Math.abs(lat + .3) > 4 || Math.abs(turn) > .8) return; const k = Math.min(1, sp / 3) * dt; bus.h += turn * k * 1.1; const m = clamp(-.3 - lat, -1, 1) * k * .8; if (G.physics.blocked(bus.x + st.o[0] * m * 8, bus.z + st.o[1] * m * 8, 1.4)) return; bus.x += st.o[0] * m; bus.z += st.o[1] * m;
  }
  const bayNow = () => stops.find(inBay) || null;
  function toggleDoors() {
    if (!S || S.done) return;
    if (S.open) { if (walking()) return void G.ui.toast('Ruko! Someone is still on the step.'); S.open = false; G.audio.knock(.5); return; }
    if (Math.abs(bus.speed) * 3.6 > 1.5) return void G.ui.toast('Doors open only when the bus is stopped. Safety, apparently.');
    S.open = true; S.idleT = 0; G.audio.knock(.7);
    const st = bayNow();
    if (!st) G.ui.toast('Nobody can board here. Stop inside a yellow bus bay.');
    else if (Math.cos(bus.h - st.h) < 0 && S.pax.some(p => p.state === 'wait' && p.from === st)) K.voice('student_m', 'Student', 'wrong', SAY.wrong);
  }

  /* ---------------- people on and off ---------------- */
  const v3 = new THREE.Vector3();
  const local = (x, z) => { bus.m.userData.body.updateWorldMatrix(true, false); bus.m.userData.body.worldToLocal(v3.set(x, G.heightAt(x, z), z)); return [v3.x, v3.y, v3.z]; };
  const world = ([x, , z]) => { bus.m.userData.body.localToWorld(v3.set(x, 0, z)); return [v3.x, v3.z]; };
  const groundLocal = (x, z) => { const [wx, wz] = world([x, 0, z]); return [x, G.heightAt(wx, wz) - bus.y, z]; };
  // does this stop lie on the bus's right? then people walk round the front to the door
  const roundFront = st => { const [x, z] = st.stand(0); return local(x, z)[0] < -.5; };
  function board(p) {
    const body = bus.m.userData.body, [lx, ly, lz] = local(p.h.group.position.x, p.h.group.position.z), taken = S.pax.map(q => q.seat).filter(q => q !== undefined);
    p.seat = bus.m.userData.seats.findIndex((_, i) => !taken.includes(i)); const [sx, , sz] = bus.m.userData.seats[p.seat];
    body.add(p.h.group); p.h.group.position.set(lx, ly, lz); p.h.group.rotation.set(0, p.h.group.rotation.y - bus.h, 0); p.tag.visible = false; p.state = 'board'; p.i = 0;
    p.path = [...(roundFront(p.from) ? [groundLocal(-2, 5.9), groundLocal(2.1, 5.9)] : []), groundLocal(2.05, 3.78), [1.0, .44, 3.78], [.4, .72, 3.78], [0, .72, 3], [0, .72, sz], [sx, SEAT_Y, sz]];
  }
  function alight(p) {
    const [sx, , sz] = bus.m.userData.seats[p.seat];
    p.state = 'alight'; p.i = 0; p.h.group.position.set(sx * .5, .72, sz);
    p.path = [[0, .72, sz], [0, .72, 3], [.4, .72, 3.78], [1.0, .44, 3.78], groundLocal(2.05, 3.78), ...(roundFront(p.to) ? [groundLocal(2.1, 5.9), groundLocal(-2.2, 5.9)] : [])];
  }
  function walk(p, dt, speed = 1.9) {
    const g = p.h.group.position, t = p.path[p.i], dx = t[0] - g.x, dz = t[2] - g.z, d = Math.hypot(dx, dz), s = speed * dt;
    if (d <= s || d < .03) { g.set(t[0], t[1], t[2]); return ++p.i >= p.path.length; }
    g.x += dx / d * s; g.z += dz / d * s; g.y += (t[1] - g.y) * Math.min(1, s / d);
    const r = p.h.group.rotation; r.y += wrap(Math.atan2(dx, dz) - r.y) * Math.min(1, dt * 12); p.h.setPose('walk', speed * .75, dt); return false;
  }
  function seated(p) {
    const [sx, , sz] = bus.m.userData.seats[p.seat]; p.state = 'sit'; p.h.group.position.set(sx, SEAT_Y, sz - .08); p.h.group.rotation.set(0, 0, 0); p.h.setPose('sit', 0, .1); p.comfort = 100;
    if (p === S.upi) { S.upi.unpaid = true; K.voice('student_m', 'Student', 'upi', SAY.upi); }
    else if (p.prof) { S.silent = 22; K.voice(p.role, 'Professor', 'prof', SAY.prof); G.ui.toast('A professor has boarded. Everybody goes silent.'); }
    else if (S.silent <= 0 && S.quiet <= 0 && Math.random() < .6) { S.quiet = 5; K.voice(p.h.cast, 'Student', 'board', SAY.board); }
  }
  function arrive(p) {
    const clock = now(), late = S.M.due && clock > S.M.due, smooth = p.comfort >= 82;
    const fare = p.unpaid ? 0 : 10, bonus = S.M.due && !late ? 8 : 0, tip = !p.unpaid && smooth ? 10 : p.comfort >= 60 && !p.unpaid ? 4 : 0, got = fare + bonus + tip;
    S.money += got; S.delivered++; if (late) S.late++;
    G.audio.chime(Math.min(8, S.delivered));
    G.ui.toast(p.unpaid ? `UPI still down. ${bonus ? '\u20b9' + bonus + ' on-time bonus only' : 'No fare'}.` : `+\u20b9${got}  (fare ${fare}${bonus ? ', on time ' + bonus : ''}${tip ? ', tip ' + tip : ''})`, got ? 'good' : 'bad');
    if (S.silent <= 0 && S.quiet <= 0) { S.quiet = 5; const k = late ? 'late' : smooth && Math.random() < .5 ? 'smooth' : 'thanks'; K.voice(p.h.cast, p.prof ? 'Professor' : 'Student', k, SAY[k]); }
    // off the bus and away along the pavement
    const g = p.h.group; bus.m.userData.body.updateWorldMatrix(true, false); bus.m.userData.body.localToWorld(v3.copy(g.position)); const yaw = g.rotation.y + bus.h;
    G.scene.add(g); g.position.set(v3.x, G.heightAt(v3.x, v3.z), v3.z); g.rotation.set(0, yaw, 0); p.state = 'away'; p.seat = undefined; p.away = 0;
    const st = p.to, way = Math.random() < .5 ? 1 : -1, pts = [st.stand(rnd(-1, 1), st.hw + .8), st.stand(way * 6, st.hw + .8), st.stand(way * 14, st.hw + 1)];
    p.path = []; for (const [x, z] of pts) { if (G.physics.blocked(x, z, .3)) break; p.path.push([x, G.heightAt(x, z), z]); } p.i = 0;
  }

  /* ---------------- driving: comfort, breakers, the clock ---------------- */
  const now = () => S.M.due ? S.M.from + (S.M.due - S.M.from) * S.t / S.deadline : 0;
  const clockText = m => `${(Math.floor(m / 60) + 11) % 12 + 1}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
  function jolt(kind, amount) {
    const aboard = S.pax.filter(p => p.state === 'sit'); S.events[kind]++; S.smoothT = 0;
    S.comfort = Math.max(0, S.comfort - (aboard.length ? amount : amount * .4)); for (const p of aboard) p.comfort = Math.max(0, p.comfort - amount * 2.4);
    if (aboard.length && S.silent <= 0 && S.quiet <= 0) { S.quiet = 4.5; const p = pick(aboard); K.voice(p.h.cast, p.prof ? 'Professor' : 'Student', kind, SAY[kind]); }
  }
  G.on('crash', () => { if (S && !S.done && S.cool <= 0) { S.cool = 4; jolt('crash', 12); } });
  let frontSide = [];
  function motion(dt) {
    const sp = bus.speed, step = Math.max(dt, .004), a = (sp - S.sp) / step, yaw = wrap(bus.h - S.h) / step; S.sp = sp; S.h = bus.h;
    S.acc += (a - S.acc) * Math.min(1, dt * 7); S.cool -= dt; S.quiet -= dt; S.silent -= dt;
    if (S.cool <= 0 && Math.abs(sp) > 1 && -S.acc * Math.sign(sp) > 6.2) { S.cool = 2.2; jolt('brake', 6); }
    S.latT = Math.abs(sp * yaw) > 4.4 ? S.latT + dt : Math.max(0, S.latT - dt);
    if (S.latT > .45 && S.cool <= 0) { S.latT = 0; S.cool = 2.4; jolt('turn', 5); }
    bumps ||= breakers.concat((G.street?.bumps || []).map(q => ({ x: q.x, z: q.z, hw: q.w, f: [Math.sin(q.h), Math.cos(q.h)], o: [Math.cos(q.h), -Math.sin(q.h)] })));
    bumps.forEach((b, i) => { const x = bus.x + Math.sin(bus.h) * 2.5 - b.x, z = bus.z + Math.cos(bus.h) * 2.5 - b.z, along = x * b.f[0] + z * b.f[1], side = x * b.o[0] + z * b.o[1], was = frontSide[i]; frontSide[i] = along > 0;
      if (was === undefined || was === along > 0 || Math.abs(side) > b.hw + 1 || Math.abs(along) > 2) return;
      bus.sq = -Math.min(2.2, Math.abs(sp) * .28); G.audio.thump?.();
      if (Math.abs(sp) > 5) { jolt('bump', clamp((Math.abs(sp) - 4) * 1.6, 3, 11)); if (G.fight) G.fight.shake = Math.max(G.fight.shake, .5); } });
    // a long smooth stretch earns some of it back
    if (Math.abs(sp) > 3) { S.smoothT += dt; if (S.smoothT > 9) { S.smoothT = 0; S.comfort = Math.min(100, S.comfort + 3); } }
  }

  /* ---------------- where next ---------------- */
  function nextStop() {
    const aboard = S.pax.filter(p => p.state === 'sit' || p.state === 'board'), waiting = S.pax.filter(p => p.state === 'wait'), seats = bus.m.userData.seats.length - aboard.length;
    let list = seats > 0 ? waiting.map(p => p.from) : [];
    if (S.mode === 'free' || !list.length) list = list.concat(aboard.map(p => p.to));
    const plan = PLAN[S.mode];
    if (plan) { const order = seats > 0 && waiting.length ? plan.pick.map(p => byId[p[0]]) : plan.drop.map(d => byId[d]); const next = order.find(st => list.includes(st)); if (next) return next; }
    let best = null, bd = 1e9; for (const st of list) { const d = dist(st, bus.x, bus.z); if (d < bd) { bd = d; best = st; } } return best;
  }
  function guide(dt) {
    const st = nextStop(), here = bayNow(), kmh = Math.abs(bus.speed) * 3.6;
    const off = here ? S.pax.filter(p => p.state === 'sit' && p.to === here).length : 0, on = here ? S.pax.filter(p => p.state === 'wait' && p.from === here).length : 0;
    let tip = '';
    if (walking()) tip = 'Hold on, people are on the step...';
    else if (here && (off || on)) tip = S.open ? (off ? `${off} getting down...` : `${on} getting in...`) : kmh > 1.5 ? 'Stop here!' : G.isTouch ? 'Tap DOORS' : 'Press E to open the doors';
    else if (st && behind() && kmh < 5) tip = G.isTouch ? 'The way is behind you: tap TURN ROUND' : 'The way is behind you: press T to turn round';
    else if (st) {
      const d = Math.round(dist(st, bus.x, bus.z) / 5) * 5, drop = S.pax.filter(p => p.state === 'sit' && p.to === st).length, up = S.pax.filter(p => p.state === 'wait' && p.from === st).length;
      tip = d < 16 ? 'Stop inside the yellow box, stop on your left' : `Next: ${up ? 'pick up ' + up : 'drop ' + drop} at ${st.short}  \u00b7  ${d} m`;
    }
    if (S.open && !walking() && !(off || on)) tip = G.isTouch ? 'Tap DOORS to close, then drive' : 'E closes the doors. Then drive';
    K.tip(tip);
    if ((S.wayT -= dt) <= 0) {
      S.wayT = .4; const w = st && !here && dist(st, bus.x, bus.z) > 15 ? st : null;
      if (w) { if (S.way !== w || !G.ui.waypoint) { G.ui.setWaypoint(w.x, w.z, w.board); G.ui.waypoint.drive = true; } } else if (G.ui.waypoint) G.ui.clearWaypoint();
      S.way = w;
    }
    // sailed past somebody's stop
    for (const o of stops) { const d = dist(o, bus.x, bus.z), wants = S.pax.some(p => p.state === 'sit' && p.to === o); if (!wants) continue; if (d < 9) o.seen = true; else if (o.seen && d > 22) { o.seen = false; S.events.missed++; S.comfort = Math.max(0, S.comfort - 3); S.quiet = 4; const p = S.pax.find(q => q.state === 'sit' && q.to === o); K.voice(p.h.cast, 'Student', 'missed', SAY.missed); G.ui.toast(`You missed the ${o.short} stop!`, 'bad'); } }
    show(turnBtn, !here && behind());
    const txtDoor = S.open ? 'Close doors' : G.isTouch ? 'DOORS' : 'Doors (E)'; txt(doorBtn, txtDoor); doorBtn.classList.toggle('go', !S.open && kmh < 1.5 && !!(off || on));
  }

  // a nine metre bus on a five metre road: when the way lies behind, the conductor blows his whistle and it is turned round
  function behind() {
    const R = G.route; if (!G.ui.waypoint || R.count < 3) return false; const P2 = R.path; let i = Math.min(R.from + 1, R.count - 1);
    while (i < R.count - 1 && Math.hypot(P2[i * 2] - bus.x, P2[i * 2 + 1] - bus.z) < 9) i++;
    return (P2[i * 2] - bus.x) * Math.sin(bus.h) + (P2[i * 2 + 1] - bus.z) * Math.cos(bus.h) < -5;
  }
  function turnRound() {
    if (!S || S.done || S.turning > 0) return;
    if (S.open || walking() || Math.abs(bus.speed) > 1.2) return void G.ui.toast('Stop and shut the doors before turning round.');
    let best = null, bd = 14;
    for (const l of T().lines) { if (!HARD.test(l.r.k)) continue; for (let i = 1; i < l.P.length; i++) { const a = l.P[i - 1], b = l.P[i], dx = b[0] - a[0], dz = b[1] - a[1], k = clamp(((bus.x - a[0]) * dx + (bus.z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), x = a[0] + dx * k, z = a[1] + dz * k, d = Math.hypot(x - bus.x, z - bus.z); if (d < bd) { bd = d; best = { x, z, h: Math.atan2(dx, dz), hw: l.hw }; } } }
    if (!best) return;
    const h = Math.cos(best.h - bus.h) > 0 ? wrap(best.h + Math.PI) : best.h;
    for (const u of [0, 3, -3, 6, -6, 9, -9]) {
      const x = best.x + Math.sin(h) * u + Math.cos(h) * (best.hw - 1.4), z = best.z + Math.cos(h) * u - Math.sin(h) * (best.hw - 1.4);
      let ok = true; for (let k = -3.5; k <= 3.5; k += 1.75) if (G.physics.blocked(x + Math.sin(h) * k, z + Math.cos(h) * k, 1.25)) ok = false; if (!ok) continue;
      S.turning = 1; S.to = { x, z, h }; G.audio.whistle?.(2); G.ui.toast('Whistle! "Aane do... aane do... BAS!" Turned round.');
      const veil = document.getElementById('veil'); veil.style.transition = 'opacity .3s'; veil.style.opacity = 1; return;
    }
    G.ui.toast('No room to turn here. Drive on a little.');
  }
  function turning(dt) {
    const veil = document.getElementById('veil'), was = S.turning; S.turning -= dt * 1.6;
    if (was > .5 && S.turning <= .5) { const q = S.to; Object.assign(bus, { x: q.x, z: q.z, h: q.h, speed: 0, steer: 0, lat: 0, w: 0, gear: 0, _sp: undefined, oy: undefined, ps: undefined, go: undefined }); bus.y = G.heightAt(q.x, q.z); bus.m.position.set(q.x, bus.y, q.z); bus.m.rotation.set(0, q.h, 0); P.pos.set(q.x, bus.y, q.z); P.heading = q.h; G.debug.yaw = q.h; G.camera.userData.snap = true; S.sp = S.acc = 0; S.h = q.h; frontSide = []; G.route.solve(); veil.style.opacity = 0; }
    else { bus.speed = 0; }
  }

  function finish() {
    if (!S || S.done) return; S.done = true; S.open = false; bus.speed = 0; G.ui.clearWaypoint();
    const n = S.delivered, free = S.mode === 'free';
    const score = S.comfort - S.late * 9 - S.events.missed * 6 - S.events.crash * 6, stars = !n ? 1 : clamp(Math.round(score / 20), 1, 5), money = Math.min(200, S.money);
    const E = S.events, best = K.best.set(money, S.mode);
    const text = `${'\u2605'.repeat(stars)}${'\u2606'.repeat(5 - stars)}\n${n} delivered  \u00b7  ${free ? 'no clock' : S.late ? S.late + ' late for ' + S.M.unit : 'everyone before ' + S.M.unit}\nFares, bonuses and tips \u20b9${money}${S.upi?.unpaid ? ' (one "UPI server down")' : ''}\nComfort ${Math.round(S.comfort)}%  \u00b7  hard brakes ${E.brake}, wild turns ${E.turn}, breakers ${E.bump}, crashes ${E.crash}, missed stops ${E.missed}\nTime ${Math.floor(S.t / 60)}:${String(Math.floor(S.t % 60)).padStart(2, '0')}${best ? '  \u00b7  New best!' : ''}\n\n${pick(JOKES[stars - 1])}`;
    S.result = { delivered: n, late: S.late, money, comfort: Math.round(S.comfort), time: +S.t.toFixed(1), stars, events: E };
    api.last = S.result; G.audio.missionPass();
    K.finish(free ? 'SHIFT OVER' : stars >= 4 ? 'SMOOTH OPERATOR' : stars >= 2 ? 'ROUTE COMPLETE' : 'ROUGH RIDE', text, money);
  }

  function update(dt) {
    if (!S) return; K.tick(dt);
    if (S.turning > 0) turning(dt);
    if (P.vehicle?.kind !== 'bus') { if (!S.done) G.fun.quit(); return; }
    // doors
    const want = S.open ? 1 : 0; if (S.door !== want) { S.door = clamp(S.door + (want ? 1 : -1) * dt * 2.2, 0, 1); setDoors(S.door); }
    if (S.open || S.door > .05 || walking() || S.done) {
      // held while the doors are open; the accelerator closes them again if nobody is moving
      if (S.open && !S.done && !walking() && (G.debug.keys.has('KeyW') || G.debug.keys.has('ArrowUp') || G.drive.pedal.gas)) S.open = false;
      const h = S.holdAt ||= { x: bus.x, z: bus.z, h: bus.h }; bus.x = h.x; bus.z = h.z; bus.h = h.h; bus.speed = bus.lat = bus.w = 0; bus.m.position.x = h.x; bus.m.position.z = h.z; P.pos.x = h.x; P.pos.z = h.z; S.sp = S.acc = 0;
    } else S.holdAt = null;
    if (!S.done) { S.t += dt; dock(dt); motion(dt); }
    // one at a time: off first, then on
    const here = S.open && S.door > .9 && !S.done ? bayNow() : null;
    S.gap -= dt;
    if (here && S.gap <= 0) {
      const busyStep = S.pax.some(p => (p.state === 'board' && p.i < p.path.length - 4) || (p.state === 'alight' && p.i < 4));
      if (!busyStep) { const off = S.pax.find(p => p.state === 'sit' && p.to === here), on = !off && S.pax.find(p => p.state === 'wait' && p.from === here); if (off) { alight(off); S.gap = .45; here.seen = false; } else if (on && S.pax.filter(p => p.seat !== undefined).length < bus.m.userData.seats.length) { board(on); S.gap = .45; } }
    }
    // everyone done: the doors close by themselves
    if (S.open && here && !walking() && !S.pax.some(p => (p.state === 'sit' && p.to === here) || (p.state === 'wait' && p.from === here))) { if ((S.idleT += dt) > .9 && S.served === here) { S.open = false; G.audio.knock(.5); } } else S.idleT = 0;
    if (!S.open) S.served = null; else if (walking()) S.served = here;
    const t = performance.now() / 1000;
    for (let i = S.pax.length - 1; i >= 0; i--) {
      const p = S.pax[i], g = p.h.group;
      if (p.state === 'wait') {
        const d = dist(bus, g.position.x, g.position.z); g.visible = d < 170; if (!g.visible) continue;
        if (d < 34 && Math.abs(bus.speed) > .5 && !S.open) { // wave the bus down
          p.h.setPose('idle', 0, dt); const w = Math.sin(t * 9 + p.wave); p.h.hands(v3.set(.25, .95, .08), new THREE.Vector3(-.42 + w * .17, 1.85, .14)); K.face(p.h, bus.x, bus.z, dt, 4);
        } else if (d < 60) p.h.setPose('idle', 0, dt);
      } else if (p.state === 'board') { if (walk(p, dt)) seated(p); }
      else if (p.state === 'alight') { if (walk(p, dt)) arrive(p); }
      else if (p.state === 'away') {
        p.away += dt;
        if (p.i < p.path.length) { if (walk(p, dt, 1.4)) p.h.setPose('idle', 0, .1); } else p.h.setPose('idle', 0, dt);
        const d = dist(bus, g.position.x, g.position.z); if (d > 45 || (p.away > 14 && d > 22)) { cleanPax(p); S.pax.splice(i, 1); }
      }
    }
    if (S.done) return;
    guide(dt);
    const c = Math.round(S.comfort), aboard = S.pax.filter(p => p.seat !== undefined).length, left = S.pax.filter(p => p.state !== 'away').length;
    K.score(`\u20b9${Math.min(200, S.money)}`, S.M.due ? `${clockText(now())}${now() > S.M.due ? ' LATE' : ' \u2192 ' + clockText(S.M.due)}  \u00b7  ${aboard} aboard  \u00b7  ${left} left` : `${aboard} aboard  \u00b7  ${S.delivered} dropped`);
    comfortBar.style.width = c + '%'; comfortBar.style.background = c > 70 ? '#4fc474' : c > 40 ? '#e8b62c' : '#e2483a';
    if (S.mode === 'free') { if ((S.spawnT = (S.spawnT || 6) - dt) <= 0) { S.spawnT = 9; if (S.pax.filter(p => p.state === 'wait').length < 4) spawnFree(); } }
    else if (!S.pax.some(p => p.state === 'wait' || p.state === 'sit' || p.state === 'board' || p.state === 'alight')) { if ((S.endT = (S.endT ?? 2.2) - dt) <= 0) finish(); }
    else if (S.t > S.deadline * 3.5) finish();
  }

  const api = {
    id: 'bus', name: 'Campus Shuttle', sport: true, how: 'Drive the campus bus: pick students up at the stops, drop them where they are going. Gently.', color: '#e8b62c', room: null, seated: false,
    at: () => { const p = G.places.anamudi; return { x: p.x - 8, z: p.z - 3 }; },
    icon: () => [[new THREE.BoxGeometry(1.5, .72, .6).translate(0, 1.6, 0), '#a8261f'], [new THREE.BoxGeometry(1.3, .28, .63).translate(0, 1.72, 0), '#cfe6ee'], [new THREE.CylinderGeometry(.16, .16, .66, 10).rotateX(Math.PI / 2).translate(-.45, 1.22, 0), '#17181a'], [new THREE.CylinderGeometry(.16, .16, .66, 10).rotateX(Math.PI / 2).translate(.45, 1.22, 0), '#17181a'], [new THREE.CylinderGeometry(.05, .05, 1, 8).translate(0, .6, 0), '#e8b62c']],
    modes: [['morning', 'Morning rush: 8:30 class'], ['office', 'Office run: signatures before lunch'], ['free', 'Free shift: no clock']],
    start, stop, update, eye: () => { },
    key: c => { if (!S) return; if (c === 'KeyE') toggleDoors(); else if (c === 'KeyT') turnRound(); else if (c === 'KeyH') G.audio.horn('bus'); else if (c === 'KeyC') G.debug.dist = G.drive.cycle(); else if (c === 'KeyL') G.drive.lights(); },
    get state() { return S; }, get stops() { return stops; }, next: () => S && !S.done ? nextStop() : null, inBay, behind, turnRound, get bus() { return bus; }, get breakers() { return breakers; }, toggleDoors, finish, group: null, last: null,
  };
  return api;
}
