// Trouble: a crime only counts when somebody sees it. Show-cause notices 1..5 bring guards on foot, a cycle guard,
// a security jeep and at last the Director's car. They search where they last saw you, and hiding cools it down.
import * as THREE from 'three';
import { vehicleModel, animateVehicle, SPEC } from './vehicles.js';
import { castActor } from './actors.js';
import { fuse } from './lean.js';
import { dummyDriver } from './traffic.js';
import { clamp, canvas, tex } from './tex.js';

export const STAGES = ['', 'Verbal Warning', 'Show-cause Notice', 'Committee Summons', 'Disciplinary Hearing', "Director's Personal Interest"];
const ROADS = ['service', 'unclassified', 'residential', 'tertiary'];
const ESSAYS = ['"Why an ATM is not a piggy bank" (500 words)', '"The cake belonged to somebody" (300 words, no icing on it)', '"I will not borrow vehicles with people in them" (100 times, by hand)', '"Security Bhaiya also has knees" (a reflection)', '"My relationship with the 75% rule and the law" (2 pages)', '"Banana is not a weapon, but my behaviour was" (viva on Monday)'];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// the road centre lines as one graph, for anyone chasing by road
function roadGraph(T) {
  const N = [], cells = new Map(), key = (i, j) => (i + 512) * 2048 + j + 512;
  const link = (a, b) => { if (a !== b && !N[a].e.includes(b)) { N[a].e.push(b); N[b].e.push(a); } };
  const around = (x, z, r, f) => { for (let i = Math.floor((x - r) / 8); i <= Math.floor((x + r) / 8); i++) for (let j = Math.floor((z - r) / 8); j <= Math.floor((z + r) / 8); j++) for (const k of cells.get(key(i, j)) || []) f(k); };
  for (const l of T.lines) { if (!ROADS.includes(l.r.k)) continue; let prev = -1;
    for (let i = 1; i < l.P.length; i++) { const a = l.P[i - 1], b = l.P[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
      for (let k = i > 1 ? 1 : 0; k <= n; k++) { const id = N.length, x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; N.push({ x, z, e: [] }); if (prev >= 0) link(prev, id); prev = id; } } }
  N.forEach((p, i) => { const c = key(Math.floor(p.x / 8), Math.floor(p.z / 8)); (cells.get(c) || cells.set(c, []).get(c)).push(i); });
  N.forEach((p, i) => around(p.x, p.z, 4.5, k => { if (Math.hypot(N[k].x - p.x, N[k].z - p.z) < 4.5) link(i, k); }));
  function nearest(x, z) { let best = -1, d = 1e9; for (let r = 8; r <= 64 && best < 0; r *= 2) around(x, z, r, k => { const e = (N[k].x - x) ** 2 + (N[k].z - z) ** 2; if (e < d) { d = e; best = k; } }); if (best < 0) N.forEach((p, k) => { const e = (p.x - x) ** 2 + (p.z - z) ** 2; if (e < d) { d = e; best = k; } }); return best; }
  function path(ax, az, bx, bz) { // A*; if the ends are not joined, the way to the closest point reached
    const s = nearest(ax, az), t = nearest(bx, bz); if (s < 0 || t < 0) return [];
    const g = new Map([[s, 0]]), from = new Map(), heap = [[0, s]], h = k => Math.hypot(N[k].x - N[t].x, N[k].z - N[t].z); let close = s, cd = h(s), n = 0;
    const push = q => { let i = heap.push(q) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= q[0]) break; heap[i] = heap[p]; i = p; } heap[i] = q; };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[i] = heap[c]; i = c; } heap[i] = last; } return top; };
    while (heap.length && n++ < 2500) { const [, k] = pop(); if (k === t) { close = t; break; } const d = h(k); if (d < cd) { cd = d; close = k; } for (const j of N[k].e) { const c = g.get(k) + Math.hypot(N[j].x - N[k].x, N[j].z - N[k].z); if (c < (g.get(j) ?? 1e9)) { g.set(j, c); from.set(j, k); push([c + h(j), j]); } } }
    const out = []; for (let k = close; k !== undefined; k = from.get(k)) out.push(N[k]); return out.reverse();
  }
  return { N, nearest, path };
}

export function createHeat(G, kit) {
  const S = G.state, P = G.player, group = new THREE.Group(); G.scene.add(group);
  let graph = null; const roads = () => graph ||= roadGraph(G.terrain);
  const units = [], pend = [], last = { x: 0, z: 0 };
  let hot = false, unseen = 0, seenNow = false, cool = 0, paper = 0, look = 0, grab = 0, blind = 0, ride0 = null, doorCamp = false, lastLevel = 0, t = 0, spawnT = 0, reportAt = -99, caughtOpen = false;
  const level = () => Math.round(S.warnings || 0);

  const pill = kit.el('div', 'hx-heat'); pill.hidden = true; let pillText = '';
  const setPill = (s, cls) => { if (s === pillText) return; pillText = s; pill.hidden = !s; pill.textContent = s; pill.className = 'hx-heat ' + (cls || ''); };

  // ---------- units
  const tag = (text, bg) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .26), new THREE.MeshBasicMaterial({ map: tex(canvas(256, 64, g => { g.fillStyle = bg; g.fillRect(0, 0, 256, 64); g.fillStyle = '#fff'; g.font = '900 38px Arial'; g.textAlign = 'center'; g.fillText(text, 128, 46); }), { repeat: false }), side: THREE.DoubleSide })); return m; };
  function make(kind, i) {
    const u = { kind, i, x: 0, z: 0, h: 0, speed: 0, path: null, pi: 0, rt: 0, on: false, sees: false, st: 0, tx: 0, tz: 0, block: 0, r: kind === 'foot' ? .4 : kind === 'cycle' ? .6 : 1.25, reach: { foot: 30, cycle: 34, jeep: 46, amb: 52 }[kind], max: { foot: 4.1, cycle: 5.8, jeep: 13.5, amb: 15.5 }[kind] };
    if (kind === 'foot') { u.actor = castActor('guard', 311 + i * 17); u.root = u.actor.group; }
    else {
      const m = vehicleModel(kind === 'cycle' ? 'cycle' : kind === 'jeep' ? 'jeep' : 'saloon', kind === 'cycle' ? '#27304a' : kind === 'jeep' ? '#1f3a5f' : '#f2f0e8'), body = m.userData.body; u.m = m; u.root = m;
      if (kind === 'cycle') { u.actor = castActor('guard', 463); body.add(u.actor.group); u.actor.group.position.set(...SPEC.cycle.seat); }
      else {
        if (kind === 'jeep') { const d = dummyDriver('#b9a57a'); d.position.set(-.36, .84, -.14); body.add(d); const s = tag('SECURITY', '#8c2a1e'); s.position.set(0, 2.06, -.1); body.add(s); }
        else { const s = tag('DIRECTOR', '#16382c'); s.position.set(0, .8, -2.36); s.rotation.y = Math.PI; body.add(s); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .5, 6), new THREE.MeshStandardMaterial({ color: '#c9ccd0' })); pole.position.set(.6, 1.15, 1.7); body.add(pole); const flag = new THREE.Mesh(new THREE.PlaneGeometry(.34, .22), new THREE.MeshStandardMaterial({ color: '#b3202a', side: THREE.DoubleSide })); flag.position.set(.6, 1.3, 1.52); flag.rotation.y = Math.PI / 2; body.add(flag); }
        u.beacon = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff3a24' })); u.beacon.position.set(0, kind === 'jeep' ? 2.28 : 1.62, -.2); body.add(u.beacon); fuse([m, u.beacon]);
      }
    }
    u.root.visible = false; group.add(u.root); units.push(u); return u;
  }
  const WANT = [[], ['foot'], ['foot', 'foot'], ['foot', 'foot', 'cycle'], ['foot', 'foot', 'cycle', 'jeep'], ['foot', 'foot', 'cycle', 'jeep', 'amb']];
  const hide = u => { u.on = false; u.sees = false; u.root.visible = false; };
  function place(u) { // on a road some way off, and not where you are looking
    const p = P.pos, N = roads().N, lo = u.kind === 'foot' ? 22 : 45, hi = u.kind === 'foot' ? 48 : 95;
    for (let k = 0; k < 400; k++) { const q = N[Math.random() * N.length | 0], d = Math.hypot(q.x - p.x, q.z - p.z); if (d < lo || d > (k < 300 ? hi : hi * 2) || (k < 200 && kit.visible(q.x, q.z)) || units.some(o => o.on && Math.hypot(o.x - q.x, o.z - q.z) < 6)) continue;
      u.x = q.x; u.z = q.z; u.h = Math.atan2(p.x - q.x, p.z - q.z); u.speed = 0; u.path = null; u.rt = 0; u.block = 0; u.on = true; u.tx = last.x; u.tz = last.z; u.root.visible = true; settle(u); return; }
  }
  function muster() {
    const want = WANT[level()] || [], have = {};
    for (const kind of want) { const n = have[kind] = (have[kind] || 0) + 1; const mine = units.filter(u => u.kind === kind); while (mine.length < n) mine.push(make(kind, mine.length)); const u = mine[n - 1]; if (!u.on) { place(u); if (u.on) { if (kind === 'jeep') kit.meme('siren', { at: u }); if (kind === 'amb') { kit.meme('dun'); G.ui.toast("The Director's Ambassador has left the garage. Nobody has ever seen this happen.", 'bad'); } return; } } }
    for (const u of units) if (u.on && (have[u.kind] || 0) <= units.filter(o => o.kind === u.kind).indexOf(u) && !kit.visible(u.x, u.z)) hide(u);
  }
  function settle(u) {
    const y = G.heightAt(u.x, u.z); u.y = y;
    if (u.kind === 'foot') { u.root.position.set(u.x, y, u.z); u.root.rotation.y = u.h; return; }
    const sx = Math.sin(u.h), cz = Math.cos(u.h), l = u.kind === 'cycle' ? .6 : 1.4, f = G.heightAt(u.x + sx * l, u.z + cz * l), b = G.heightAt(u.x - sx * l, u.z - cz * l);
    u.root.position.set(u.x, Math.max((f + b) / 2, y), u.z); u.root.rotation.set(Math.atan2(b - f, l * 2), u.h, 0, 'YXZ');
  }
  function move(u, tx, tz, sp, stop, dt) {
    const road = u.kind !== 'foot'; let gx = tx, gz = tz; const far = Math.hypot(tx - u.x, tz - u.z);
    if (road ? far > 14 || G.physics.ray(u.x, u.z, tx, tz) < 1 : G.physics.ray(u.x, u.z, tx, tz) < 1) {
      if ((u.rt -= dt) < 0 || !u.path) { u.rt = 1.3 + Math.random() * .6; u.path = roads().path(u.x, u.z, tx, tz); u.pi = 0; }
      const p = u.path; while (u.pi < p.length && Math.hypot(p[u.pi].x - u.x, p[u.pi].z - u.z) < (road ? 3.4 : 1.6)) u.pi++;
      if (u.pi < p.length) { gx = p[u.pi].x; gz = p[u.pi].z; } else if (road && p.length) { gx = p[p.length - 1].x; gz = p[p.length - 1].z; }
    }
    const d = Math.hypot(gx - u.x, gz - u.z), want = far < stop || d < .7 ? 0 : sp;
    u.speed += clamp(want - u.speed, -14 * dt, (road ? 5 : 9) * dt);
    if (d > .2) { const a = Math.atan2(gx - u.x, gz - u.z), e = wrap(a - u.h); u.h += e * (1 - Math.exp(-(road ? 5 : 8) * dt)); if (road && Math.abs(e) > 1) u.speed *= Math.exp(-2.5 * dt); }
    const ds = Math.min(u.speed * dt, d), x = u.x + Math.sin(u.h) * ds, z = u.z + Math.cos(u.h) * ds, q = G.physics.resolve(x, z, Math.min(u.r, .9)); u.x = q.x; u.z = q.z;
    if (q.hit && (u.st += dt) > 1.2) { u.st = 0; u.path = null; u.rt = 0; u.x += Math.cos(u.h) * (Math.random() < .5 ? -1 : 1) * .5; }
    return ds;
  }
  function sees(u) {
    if (P.inside) return false; const p = P.pos, dx = p.x - u.x, dz = p.z - u.z, d = Math.hypot(dx, dz), reach = u.reach * (S.night ? .65 : 1) * (S.rain ? .8 : 1) * (blind > 0 ? .35 : 1);
    if (d > reach || (d > 9 && (dx * Math.sin(u.h) + dz * Math.cos(u.h)) / d < -.35)) return false; return G.physics.ray(u.x, u.z, p.x, p.z) >= 1;
  }

  // ---------- crimes
  function apply(n, why) {
    const w = Math.min(5, level() + n); S.warnings = w; lastLevel = w; hot = true; unseen = 0; cool = 0; paper = 0; last.x = P.pos.x; last.z = P.pos.z; spawnT = Math.min(spawnT, 1.2);
    G.ui.toast(`Notice ${w}/5: ${STAGES[w]}. ${why || ''}`, 'bad'); kit.meme('dun'); G.emit('heat', { level: w });
  }
  // o: x, z, radius, cctv, alarm, why, indoor witnesses are handled by the room itself
  function crime(kind, n = 1, o = {}) {
    const x = o.x ?? P.pos.x, z = o.z ?? P.pos.z, q = { kind, n, t: 0, why: o.why, report: false };
    if ((o.alarm || o.cctv) && !P.inside) G.people?.alarm?.(x, z, o.radius || 22, kind === 'assault' ? 'fight' : kind, 'player'); // bystanders react even when the camera or the siren reports it
    if (o.alarm) return apply(n, o.why || 'The alarm is ringing.');
    if (!P.inside && units.some(u => u.on && sees(u))) return apply(n, o.why || 'A guard saw that.');
    if (o.cctv) { pend.push({ ...q, t: 2, why: 'It is on CCTV.' }); return; }
    if (P.inside) return;
    const npc = o.by || G.people?.list.find(m => m.human.group.visible && !m.human.down && m.behaviour !== 'chase' && Math.hypot(m.pos.x - x, m.pos.z - z) < (o.radius || 20) && G.physics.ray(m.pos.x, m.pos.z, x, z) >= 1);
    if (G.people?.alarm) { G.people.alarm(x, z, o.radius || 22, kind === 'assault' ? 'fight' : kind, 'player'); pend.push({ ...q, t: 12, report: true }); }
    else if (npc) { pend.push({ ...q, t: 4.2, npc, why: 'A witness phoned security.' }); G.ui.toast('Somebody is taking out a phone...'); }
  }
  G.on('reported', () => { if (t - reportAt < 6) return; const i = pend.findIndex(c => c.report); if (i < 0) return; reportAt = t; const c = pend.splice(i, 1)[0]; apply(c.n, c.why || 'Somebody phoned security.'); });

  function clear(why) {
    hot = false; pend.length = 0; S.warnings = 0; lastLevel = 0; unseen = 0; grab = 0; blind = 0; doorCamp = false; for (const u of units) hide(u); setPill('');
    if (why) { G.ui.toast(why, 'good'); kit.meme('tata'); }
  }
  function caught(why) {
    if (caughtOpen) return; caughtOpen = true;
    const lv = Math.max(1, level()), fine = Math.min(Math.round(S.money), 20 + lv * 30), lost = kit.lose(), car = G.debug?.ride;
    if (car) G.leaveVehicle(); S.money -= fine; S.cgpa = Math.max(0, S.cgpa - .04 * lv);
    G.missions?.caught?.(); clear(); kit.meme('shehnai'); G.audio.missionFail?.();
    kit.card('CAUGHT. Disciplinary hearing.', ['"Lag gaye." (You are done for.) ' + why, `Fine: ₹${fine}.` + (lost ? ` Loot returned: ₹${lost}.` : ''), 'Punishment: write ' + ESSAYS[Math.random() * ESSAYS.length | 0] + '.'], ['Sign it (sorry, sir)']).then(() => {
      caughtOpen = false; if (P.inside) G.enter(null); const h = G.places.anamudi; G.teleport(h.x, h.z, h.heading); G.emit('caught', { fine, lost });
    });
  }

  // ---------- frame
  G.on('enter', () => { if (!hot) return; doorCamp = units.some(u => u.on && u.sees); if (doorCamp) G.ui.toast('They saw you go in. They are waiting at the door.', 'bad'); else G.ui.toast('Nobody saw you come in. Sit tight and they will give up.', 'good'); });
  G.on('exit', () => { if (!hot) return; for (const u of units) if (u.on) { u.path = null; u.rt = 0; if (!doorCamp) { u.tx = last.x; u.tz = last.z; } } doorCamp = false; });

  function update(dt) {
    t += dt; let lv = level();
    if (lv !== lastLevel) { if (lv >= 5 && lastLevel < 5) { hot = true; unseen = 0; last.x = P.pos.x; last.z = P.pos.z; kit.meme('dun'); } lastLevel = lv; }
    for (let i = pend.length - 1; i >= 0; i--) { const c = pend[i]; if ((c.t -= dt) > 0) continue; pend.splice(i, 1); if (c.report) continue; if (c.npc && (c.npc.human.down || c.npc.stunT > 0)) { G.ui.toast('The witness dropped the phone. Lucky.', 'good'); continue; } apply(c.n, c.why); lv = level(); }
    if (hot && lv <= 0) clear();
    if (!hot) { setPill(''); group.visible = false; if (lv > 0 && lv < 5 && (paper += dt) > 90) { paper = 0; S.warnings = lv - 1; lastLevel = lv - 1; G.ui.toast('One show-cause notice got lost in the office. Lucky.', 'good'); } if (kit.bag > 0 && !pend.length && !kit.busy && !P.inside) kit.secure('Nobody is after you.'); return; }
    const off = G.fun?.active || G.ring?.live || G.trials?.active || caughtOpen;
    group.visible = !P.inside && !off; if (off) { setPill(''); return; }
    const ride = G.debug?.ride || null;
    if (ride !== ride0) { if (ride && !seenNow && unseen > 1.5 && blind <= 0) { blind = 14; G.ui.toast('New wheels. They are still looking for the old you.', 'good'); cool += 5; } ride0 = ride; }
    blind -= dt;
    if ((spawnT -= dt) < 0) { spawnT = level() >= 4 ? 1.2 : 2.5; if (!P.inside) muster(); }
    const was = seenNow; if ((look -= dt) < 0) { look = .2; seenNow = false; for (const u of units) { u.sees = u.on && sees(u); seenNow ||= u.sees; } }
    if (seenNow) { unseen = 0; cool = 0; last.x = P.pos.x; last.z = P.pos.z; if (!was && blind > 0) blind = 0; } else unseen += dt;
    if (unseen > 5 && !kit.crimeScene()) { cool += dt * (P.inside ? doorCamp ? .6 : 1.8 : 1); if (cool > 8) { cool = 0; const w = level() - 1; S.warnings = w; lastLevel = w; if (w <= 0) { const had = kit.bag; clear(had ? '' : 'Khatam, tata, bye bye. They gave up and went for chai.'); if (had) kit.secure('They gave up.'); return; } G.ui.toast(`They are losing interest. Notice ${w}/5.`, 'good'); } }
    setPill(`NOTICE ${level()}/5 · ` + (seenNow ? 'THEY SEE YOU' : unseen < 5 ? 'LOSING SIGHT' : kit.crimeScene() ? 'ALARM, GET OUT' : P.inside ? 'HIDING' : 'SEARCHING'), seenNow ? 'seen' : 'hidden2');
    let near = null;
    for (const u of units) {
      if (!u.on) continue; const p = P.pos, pd = P.inside ? 999 : Math.hypot(p.x - u.x, p.z - u.z); let tx, tz, sp = u.max, stop = u.kind === 'foot' ? .9 : u.kind === 'cycle' ? 2 : 3.4;
      if (u.sees || (unseen < 2.5 && !P.inside)) { tx = p.x; tz = p.z; u.tx = p.x; u.tz = p.z;
        // the jeep and the ambassador try to get in front of a moving ride and park across the road
        if (ride && (u.kind === 'jeep' || u.kind === 'amb') && Math.abs(ride.speed) > 5) { const ax = p.x + Math.sin(ride.h) * 28, az = p.z + Math.cos(ride.h) * 28; if (Math.hypot(ax - u.x, az - u.z) < pd - 4) { tx = ax; tz = az; stop = 3; if (Math.hypot(ax - u.x, az - u.z) < 5) u.block = 3; } }
      } else { if (P.inside && doorCamp) { const d = kit.door(); u.tx = d.x; u.tz = d.z; stop = u.r + 2.5; } else if (Math.hypot(u.tx - u.x, u.tz - u.z) < 4 || u.speed < .2 && (u.wait = (u.wait || 0) + dt) > 2.5) { u.wait = 0; const R = 6 + Math.min(40, unseen * 1.6), a = Math.random() * 6.28; u.tx = last.x + Math.cos(a) * R; u.tz = last.z + Math.sin(a) * R; u.path = null; } tx = u.tx; tz = u.tz; sp = u.max * .55; }
      let ds = 0; if (u.block > 0) { u.block -= dt; u.speed = 0; u.h += wrap((ride ? ride.h + Math.PI / 2 : u.h) - u.h) * (1 - Math.exp(-6 * dt)); } else ds = move(u, tx, tz, sp, stop, dt);
      settle(u);
      if (u.kind === 'foot') u.actor.setPose(u.speed > 2.6 ? 'run' : u.speed > .2 ? 'walk' : 'idle', u.speed, dt);
      else { animateVehicle(u.m, ds, 0); if (u.actor) u.actor.setPose('cycle', u.speed, dt); if (u.beacon) u.beacon.visible = (t * 4 % 1) < .6; }
      if (u.kind !== 'foot' && !P.inside) { // a vehicle is solid to the player
        const o = ride || null, px = o ? o.x : p.x, pz = o ? o.z : p.z, min = u.r + (o ? (SPEC[o.kind]?.r || .6) * .8 : .35), d = Math.hypot(px - u.x, pz - u.z);
        if (d < min && d > .01) { const nx = (px - u.x) / d, nz = (pz - u.z) / d; if (o) { o.x += nx * (min - d); o.z += nz * (min - d); if (Math.abs(o.speed) > 4) { G.audio.crash(); o.speed *= -.25; if (G.fight) G.fight.shake = .8; G.emit('crash', { speed: 6 }); } } else { p.x += nx * (min - d); p.z += nz * (min - d); } u.speed = 0; } }
      if (u.sees && t - (u.spoke || 0) > 9 && pd < 20) { u.spoke = t; kit.say('guard', u.kind === 'amb' ? "Director's PA" : 'Security Bhaiya', ['Jaldi wahan se hato! (Move from there, quick!)', 'Oye! Ruko! (Stop!)', 'Bahut tez ho rahe ho! (Getting too clever!)', 'ID card dikhao! (Show your ID!)', 'Main daud nahi sakta, tum ruk jao. (I cannot run, you stop.)', 'Form bharna padega! (You will have to fill a form!)'][Math.random() * 6 | 0]); }
      if (pd < (ride ? u.r + 2.6 : u.kind === 'foot' ? 1.25 : u.r + .9) && u.sees) near = u;
    }
    // caught: a hand on your collar on foot, or boxed in and stopped
    if (near && (!ride || Math.abs(ride.speed) < 1.5) && !kit.busy) { grab += dt; if (grab > (ride ? 1.6 : .45)) { grab = 0; caught(near.kind === 'foot' ? 'Security Bhaiya has you by the collar.' : near.kind === 'amb' ? 'The Director lowered the window. That is the whole arrest.' : 'Boxed in. There is nowhere to go.'); } } else grab = Math.max(0, grab - dt * 2);
  }

  return {
    update, crime, clear, caught, units,
    add(n, why) { apply(n, why); },
    // a change of clothes: they no longer know you
    disguise() { const w = Math.max(0, level() - 2); blind = 25; unseen = Math.max(unseen, 5); S.warnings = w; lastLevel = w; if (!w) clear(); },
    get level() { return level(); }, get hot() { return hot; }, get seen() { return seenNow; }, get unseen() { return unseen; }, last,
    get pursuit() { return hot ? units.filter(u => u.on) : []; },
    targets() { return hot ? units.filter(u => u.on).map(u => ({ x: u.x, z: u.z, color: '#ff4a3a', letter: '!' })) : []; }
  };
}
