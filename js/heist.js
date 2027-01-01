// Crime (fictional): the two ATMs, the State Bank of Chai job, Cake World and joyrides. Slapstick only: bananas, water pistols, cake.
import * as THREE from 'three';
import { castActor, pic, ACTORS } from './actors.js';
import { createHeat } from './heat.js';
import { createCarjack } from './carjack.js';
import { createShops, giantCake, FLAVOUR_NAMES } from './shops.js';
import { clamp, canvas, tex } from './tex.js';

const KEY = 'mm-heist', wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + Math.random() * (b - a), one = a => a[Math.random() * a.length | 0];
const JOBS = [
  ['atm', 'ATM Cracker', 'Stop three tumblers while the guard naps, grab the notes, disappear.', '₹'],
  ['bank', 'Chai Bank Job', 'State Bank of Chai: banana up, fill the bag, open the vault, get away.', '₹'],
  ['cake', 'Cake Run', 'Take the display cake to your hostel. Turn gently.', 'slices'],
  ['joy', 'Joyride', 'Pull a driver out, then lose the notices.', 's']
];
const CSS = `.hx-heat{position:fixed;left:50%;transform:translateX(-50%);top:calc(44px + env(safe-area-inset-top));z-index:6;font:800 13px/1 system-ui,sans-serif;letter-spacing:.06em;padding:7px 12px;border-radius:99px;background:#0E1B22dd;color:#f6e7c8;border:2px solid #f2a93b;white-space:nowrap;pointer-events:none}
.hx-heat.seen{background:#8c1f16ee;border-color:#ff8a6a}.hx-heat.hidden2{border-color:#7fd0ff}
.hx-panel{position:fixed;left:50%;bottom:calc(12px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:30;width:min(430px,94vw);box-sizing:border-box;background:#0E1B22f0;border:2px solid #f6e7c8;border-radius:10px;padding:10px 12px;color:#f6e7c8;font:600 14px/1.35 system-ui,sans-serif;text-align:center;touch-action:none;user-select:none;-webkit-user-select:none}
.hx-panel b{display:block;color:#f2a93b;font-size:15px;text-transform:uppercase;letter-spacing:.04em}
@media (orientation:portrait){.hx-heat{top:calc(218px + env(safe-area-inset-top));font-size:12px}}
.hx-bar{height:10px;background:#000a;border-radius:6px;overflow:hidden;margin:6px 0;position:relative}.hx-bar i{position:absolute;left:0;top:0;bottom:0;width:50%;background:#f2a93b}
.hx-row{display:flex;gap:8px;justify-content:center;align-items:stretch;margin-top:6px}
.hx-btn{flex:1;min-height:46px;border-radius:8px;border:2px solid #f6e7c8;background:#b9573f;color:#fff;font:900 16px system-ui,sans-serif;text-transform:uppercase;touch-action:none;cursor:pointer}
.hx-btn.alt{background:#1f4f6b}.hx-btn.on{background:#2f7d4a}
.hx-reel{width:64px;height:84px;overflow:hidden;border:3px solid #aeb4b8;border-radius:8px;background:#f4f0e2;color:#17181a;position:relative;font:900 34px/28px monospace}
.hx-reel div{position:absolute;left:0;right:0;top:0;white-space:pre-line}.hx-reel:after{content:'';position:absolute;left:0;right:0;top:27px;height:28px;border-block:3px solid #c0392b;background:#f2a93b33}
.hx-reel.cur{border-color:#f2a93b;box-shadow:0 0 10px #f2a93b}.hx-reel.got{background:#bfe8c4}
.hx-want{font:900 16px monospace;color:#9fe8ff}
.hx-panel.hx-cake{pointer-events:none;width:min(260px,60vw);top:18%;bottom:auto}
@media (max-height:480px){.hx-panel.hx-cake{top:auto;bottom:6px;width:230px}body:has(.hx-cake:not([hidden])) .subtitle{bottom:74px!important}}@media (orientation:portrait){.hx-panel.hx-cake{top:218px;left:8px;transform:none;width:172px;font-size:12px}}
.hx-dial{font:900 40px monospace;background:#000;border-radius:10px;padding:2px 18px;display:inline-block;margin:4px}.hx-dial.hit{color:#6dffa0;box-shadow:0 0 12px #6dffa0}
.hx-bag{position:fixed;right:calc(10px + env(safe-area-inset-right));top:46%;z-index:5;font:900 15px system-ui,sans-serif;color:#fff;background:#2f5c40ee;border:2px solid #f6e7c8;border-radius:8px;padding:5px 10px;pointer-events:none;text-align:right}
.hx-screen{position:fixed;inset:0;z-index:36;background:#0E1B22cc;display:flex;align-items:center;justify-content:center;font:600 14px/1.4 system-ui,sans-serif;color:#f6e7c8;touch-action:pan-y}
.hx-card{width:min(520px,94vw);max-height:92vh;overflow:auto;box-sizing:border-box;background:#14252e;border:2px solid #f2a93b;border-radius:12px;padding:14px}
.hx-card h2{margin:0 0 8px;font:900 20px system-ui,sans-serif;color:#f2a93b;text-transform:uppercase}.hx-card p{margin:6px 0}
.hx-job{display:flex;gap:8px;align-items:center;border-top:1px solid #f6e7c833;padding:7px 0}.hx-job span{flex:1}.hx-job small{display:block;opacity:.75}.hx-job .hx-btn{flex:0 0 auto;min-height:38px;font-size:13px;padding:0 10px}
@media (max-height:480px){.hx-panel{bottom:4px;padding:6px 10px;font-size:12px;width:min(400px,60vw)}.hx-btn{min-height:38px;font-size:14px}.hx-reel{height:84px}.hx-heat{top:calc(40px + env(safe-area-inset-top));font-size:11px}.hx-dial{font-size:28px}}`;

export function createHeist(G, { ROOM }) {
  const P = G.player, S = G.state, st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const el = (tag, cls, parent = document.body, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; parent.append(e); return e; };
  const press = (parent, label, fn, cls = 'hx-btn') => { const b = el('button', cls, parent, label); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(e); }); return b; };
  let best = {}; try { best = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { }
  let bag = 0, bagJob = null, modalN = 0, run = null, t = 0;

  // ---------- shared bits the other crime modules use
  const meme = (name, o) => { if (G.audio.meme) return G.audio.meme(name, o); const f = { kaching: 'pickup', ding: 'pickup', alarm: 'horn', siren: 'horn', fail: 'missionFail', victory: 'missionPass', dhol: 'missionPass', tata: 'missionPass', shehnai: 'missionFail' }[name]; if (f) G.audio[f]?.(); };
  const say = (id, name, text, secs = 3) => { G.ui.subtitle(name, text, secs); G.audio.say?.(id, text); };
  const proj = new THREE.Vector3();
  const visible = (x, z) => { proj.set(x, G.heightAt(x, z) + 1, z); if (proj.distanceTo(G.camera.position) > 130) return false; proj.project(G.camera); return proj.z < 1 && Math.abs(proj.x) < 1.1 && Math.abs(proj.y) < 1.2; };
  const lastOut = new THREE.Vector3();
  function stat(id, v, low) { if (!v) return false; const better = best[id] == null || (low ? v < best[id] : v > best[id]); if (better) { best[id] = v; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch { } } return better; }
  function card(title, rows, buttons) {
    document.exitPointerLock?.(); const scr = el('div', 'hx-screen'), c = el('div', 'hx-card', scr); el('h2', '', c, title); for (const r of rows) el('p', '', c, r); const row = el('div', 'hx-row', c); modal(true);
    return new Promise(res => { const done = i => { removeEventListener('keydown', key); scr.remove(); modal(false); res(i); }, key = e => { const i = e.code === 'Enter' ? 0 : '1234'.indexOf(e.key); if (i >= 0 && i < buttons.length) done(i); }; buttons.forEach((b, i) => press(row, b, () => done(i))); addEventListener('keydown', key); });
  }
  const modal = on => { modalN = Math.max(0, modalN + (on ? 1 : -1)); };
  // nobody who gets dragged, held up or splattered wears religious dress: recast if the body that came up covers the head
  const covered = a => { let c = false; a.group.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) c ||= !!m.map && m.map.image === pic('Female_Adult_06_body'); }); return c; };
  const cast = (id, seed) => { for (let k = 0; ; k++) { const a = castActor(id, seed + k * 101); if (k > 7 || !covered(a)) return a; ACTORS.delete(a); } };
  const kit = { cast, el, meme, say, visible, card, stat, modal, get bag() { return bag; }, get busy() { return modalN > 0 || !!jack?.busy; }, door: () => lastOut,
    lose() { const n = bag; bag = 0; bagJob = null; if (cakeOn) dropCake(); run = null; G.ui.mission(null); return n; },
    secure(why) {
      if (bag <= 0) return; const n = bag, job = bagJob; bag = 0; bagJob = null; S.money += n; meme('tata'); G.audio.missionPass?.();
      const rec = job && stat(job, n); G.ui.banner('pass', 'LOOT SECURED', `+₹${n}. Khatam, tata, bye bye! ${why}${rec ? ' New best!' : ''}`); if (run?.id === job) endRun();
    } };
  // still standing where you did it: no hiding yet
  kit.crimeScene = () => (P.inside === 'bank' && job.phase !== 'idle') || (P.inside === 'cake' && !!cakeOn);
  const heat = kit.heat = createHeat(G, kit);
  const I = G.interiors, shops = createShops(G, I), bank = shops.bank, shop = shops.shop;
  const jack = createCarjack(G, kit);
  ROOM.cakeworld = 'cake'; if (shops.front) ROOM.bank = 'bank';

  // ---------- flying notes, indoors and out
  const NOTES = 60, noteM = new THREE.InstancedMesh(new THREE.PlaneGeometry(.3, .15), new THREE.MeshBasicMaterial({ map: tex(canvas(64, 32, g => { g.fillStyle = '#8fc79a'; g.fillRect(0, 0, 64, 32); g.strokeStyle = '#2f6b45'; g.lineWidth = 3; g.strokeRect(3, 3, 58, 26); g.fillStyle = '#1f4d33'; g.font = '900 18px Arial'; g.textAlign = 'center'; g.fillText('₹', 32, 22); }), { repeat: false }), side: THREE.DoubleSide }), NOTES);
  noteM.frustumCulled = false; noteM.visible = false; G.scene.add(noteM); const notes = Array.from({ length: NOTES }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, v: 0, age: 0, job: null })), dum = new THREE.Object3D(); let noteI = 0;
  const floorAt = (x, z) => P.inside ? I.floor(x, z) : G.heightAt(x, z);
  function spray(x, y, z, total, count, dx, dz, job) {
    for (let k = 0; k < count; k++) { const n = notes[noteI++ % NOTES]; Object.assign(n, { on: true, x, y, z, vx: dx * rnd(.5, 2.6) + rnd(-1.4, 1.4), vy: rnd(1.5, 4), vz: dz * rnd(.5, 2.6) + rnd(-1.4, 1.4), a: rnd(0, 6), v: Math.round(total / count), age: 0, job }); }
  }
  function flutter(dt) {
    let any = false;
    for (let i = 0; i < NOTES; i++) {
      const n = notes[i];
      if (n.on) { n.age += dt; const f = floorAt(n.x, n.z) + .03; if (n.y > f) { n.vy -= 7 * dt; n.vy *= Math.exp(-1.6 * dt); n.vx *= Math.exp(-1.2 * dt); n.vz *= Math.exp(-1.2 * dt); const q = G.physics.resolve(n.x + n.vx * dt, n.z + n.vz * dt, .1); n.x = q.x; n.z = q.z; n.y += n.vy * dt; n.a += dt * 5; } else n.y = f;
        if (n.age > .5 && !P.human.down && Math.hypot(n.x - P.pos.x, n.z - P.pos.z) < (P.vehicle ? 1.8 : 1.05) && Math.abs(n.y - P.pos.y) < 1.6) { n.on = false; bag += n.v; bagJob = n.job; meme('pop', { vol: .5 }); } else if (n.age > 25) n.on = false; }
      if (n.on) { any = true; const air = n.y > floorAt(n.x, n.z) + .06; dum.position.set(n.x, n.y, n.z); dum.rotation.set(air ? n.a : -Math.PI / 2, air ? n.a * .6 : 0, air ? 0 : n.a); dum.scale.setScalar(1); } else dum.scale.setScalar(0);
      dum.updateMatrix(); noteM.setMatrixAt(i, dum.matrix);
    }
    noteM.visible = any; if (any) noteM.instanceMatrix.needsUpdate = true;
  }

  // ---------- the loot sack on your back
  const sack = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: '#c9b183', roughness: .95 }), a = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 10), m), b = new THREE.Mesh(new THREE.CylinderGeometry(.06, .11, .14, 8), m), c = new THREE.Mesh(new THREE.PlaneGeometry(.2, .2), new THREE.MeshBasicMaterial({ map: tex(canvas(64, 64, g => { g.fillStyle = '#c9b183'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#2f5c40'; g.font = '900 52px Arial'; g.textAlign = 'center'; g.fillText('₹', 32, 51); }), { repeat: false }) })); b.position.y = .23; c.position.z = -.205; c.rotation.y = Math.PI; a.scale.set(1, 1.15, .95); sack.add(a, b, c); }
  sack.position.set(0, 1.08, -.25); sack.visible = false; P.human.group.add(sack);
  const bagHud = el('div', 'hx-bag'); bagHud.hidden = true; let bagText = '', wasDown = false;

  // ---------- people who belong to the rooms
  const crowds = { bank: [], cake: [] }; let staffed = {};
  const person = (room, id, seed, x, z, h, pose, role, name) => { const r = I.rooms[room], actor = cast(id, seed); actor.group.traverse(o => { o.castShadow = false; }); actor.group.position.set(r.ox + x, r.y, r.oz + z); actor.group.rotation.y = h; actor.group.visible = false; G.scene.add(actor.group); const q = { actor, id, x: r.ox + x, z: r.oz + z, y: r.y, h, base: h, pose, role, name, scared: 0, lean: 0, up: 0, splat: null, think: rnd(2, 9) }; crowds[room].push(q); return q; };
  function staff(room) {
    if (staffed[room]) return; staffed[room] = true;
    if (room === 'bank') {
      person('bank', 'student_f', 1201, -5.8, -2.75, 0, 'idle', 'teller', 'Teller Madam'); person('bank', 'student_m', 1342, -2.6, -2.75, 0, 'talk', 'teller', 'Teller Sir'); person('bank', 'prof_curve', 1403, -6.4, -5.55, 0, 'sit', 'manager', 'Branch Manager'); person('bank', 'guard', 1511, 1.9, 5.4, -2.6, 'idle', 'guard', 'Guard Uncle');
      person('bank', 'student_m', 1622, -2.4, .35, Math.PI, 'idle', 'customer', 'Customer'); person('bank', 'student_f', 1733, -2.4, 1.6, Math.PI, 'phone', 'customer', 'Customer'); person('bank', 'auto', 1844, -2.4, 2.85, Math.PI, 'idle', 'hero', 'Auto Bhaiya'); person('bank', 'student_f', 1955, 7.35, 1.6, -Math.PI / 2, 'sit', 'customer', 'Token 487');
    } else {
      person('cake', 'student_m', 2101, 3.0, -3.1, 0, 'idle', 'cashier', 'Cashier Bhaiya'); person('cake', 'student_f', 2212, -1.4, -3.15, 0, 'talk', 'server', 'Counter Didi');
      person('cake', 'student_m', 2323, -4.62, .4, Math.PI / 2, 'sit', 'customer', 'Customer'); person('cake', 'student_f', 2434, 3.82, 1.2, -Math.PI / 2, 'sit', 'customer', 'Customer'); person('cake', 'student_m', 2545, .4, -1.15, Math.PI, 'talk', 'customer', 'Customer');
    }
  }
  // arms straight up, whatever the pose underneath
  const bones = new WeakMap(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
  function aim(bone, child, x, y, z, root) { bone.getWorldPosition(a); child.getWorldPosition(b); b.sub(a).normalize(); d.set(x, y, z).normalize().applyQuaternion(root.quaternion); q1.setFromUnitVectors(b, d); bone.getWorldQuaternion(q2); q1.multiply(q2); bone.parent.getWorldQuaternion(q3).invert(); bone.quaternion.copy(q3.multiply(q1)); bone.updateMatrixWorld(true); }
  function handsUp(actor, wob) {
    let B = bones.get(actor); if (!B) { const f = n => actor.group.getObjectByName(n) || actor.group.getObjectByName(n.replace(/ /g, '_')); B = ['L', 'R'].map(s => [f(`Bip01_${s}_UpperArm`), f(`Bip01_${s}_Forearm`), f(`Bip01_${s}_Hand`)]); bones.set(actor, B); }
    // women keep their elbows down: high arms tear at the scarf mesh
    actor.group.updateMatrixWorld(true); B.forEach(([u, l, h], i) => { if (!u || !l || !h) return; const s = i ? -1 : 1; if (actor.fem) { aim(u, l, s * .45, -.75, .45, actor.group); aim(l, h, s * .15 + wob, .95, .2, actor.group); } else { aim(u, l, s * .8, .45, .1, actor.group); aim(l, h, s * .08 + wob, 1, .1, actor.group); } });
  }
  function crowd(room, dt) {
    for (const q of crowds[room]) {
      const A = q.actor, g = A.group; g.visible = true; q.scared = Math.max(0, q.scared - dt);
      if (A.down) { A.setPose('idle', 0, dt); continue; }
      const pd = Math.hypot(P.pos.x - q.x, P.pos.z - q.z); let mode = q.pose, turn = q.base, walking = 0;
      if (q.role === 'hero') { q.hx ??= q.x; q.hz ??= q.z; const brave = room === 'bank' && job.loud && job.fear < .3 && q.scared <= 0 && !game && !P.human.down && (job.phase === 'hold' || job.phase === 'vault'), tx = brave ? P.pos.x : q.hx, tz = brave ? P.pos.z : q.hz, dd = Math.hypot(tx - q.x, tz - q.z);
        if (brave && dd < .95) { P.human.knock((P.pos.x - q.x) * 2, 1.6, (P.pos.z - q.z) * 2, undefined, 1); meme('boom', { vol: .6 }); meme('hero'); say('auto', 'Auto Bhaiya', 'Bahut tez ho rahe ho! (Too clever, are you?) Kele se darta nahi main. (Bananas do not scare me.)', 3.5); job.fear = .45; q.scared = 2; }
        else if (dd > .15 && q.scared <= 0) { walking = 1.25; const s = Math.min(dd, walking * dt), w = G.physics.resolve(q.x + (tx - q.x) / dd * s, q.z + (tz - q.z) / dd * s, .3); q.x = w.x; q.z = w.z; turn = Math.atan2(tx - q.x, tz - q.z); } }
      if (q.scared > 0) { mode = 'idle'; if (q.pose !== 'sit') turn = Math.atan2(P.pos.x - q.x, P.pos.z - q.z); } else if (q.eat) mode = 'sit';
      else if (!walking && q.pose !== 'sit' && pd < 2.4) turn = Math.atan2(P.pos.x - q.x, P.pos.z - q.z);
      q.h += wrap(turn - q.h) * (1 - Math.exp(-6 * dt)); g.rotation.y = q.h; g.position.set(q.x, q.y, q.z); A.setPose(walking ? 'walk' : mode, walking, dt);
      if (q.scared > 0) handsUp(A, Math.sin(t * 14 + q.x) * .12);
      if (q.splat && (q.splat.t -= dt) < 0) { q.splat.m.removeFromParent(); q.splat = null; }
    }
  }
  const leaveRoom = room => { for (const q of crowds[room]) { q.actor.group.visible = false; q.scared = 0; if (q.hx != null) { q.x = q.hx; q.z = q.hz; } if (q.actor.down) q.actor.reset(); } };
  G.on('swing', () => { if (!P.inside || !crowds[P.inside]) return; for (const q of crowds[P.inside]) { const dx = q.x - P.pos.x, dz = q.z - P.pos.z, dd = Math.hypot(dx, dz); if (!q.actor.down && dd < 1.7 && dx * Math.sin(P.heading) + dz * Math.cos(P.heading) > 0) { q.actor.knock(dx / dd * 2.4, 2, dz / dd * 2.4, undefined, 2.4); meme('boom', { vol: .6 }); G.ui.pop('DHISHOOM!', g0.set(q.x, q.y + 1.6, q.z), true); if (job.phase === 'idle') job.angry = true; heat.add(1, 'Punching inside a shop. Really?'); break; } } });
  const g0 = new THREE.Vector3();

  // ---------- panels: one skill game or hold at a time
  let game = null;
  function openGame(title, kind) {
    closeGame(); document.exitPointerLock?.(); const root = el('div', 'hx-panel'); el('b', '', root, title); const info = el('div', '', root); modal(true); G.debug.keys.clear();
    game = { kind, root, info, t: 0, held: false, key: null, tick: null, off: null };
    return game;
  }
  function closeGame() { if (!game) return; const g = game; game = null; g.off?.(); g.root.remove(); modal(false); }
  addEventListener('keydown', e => { if (!game || e.repeat) return; if (e.code === 'Escape') return closeGame(); if (['Space', 'KeyE', 'Enter', 'KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'].includes(e.code)) { e.preventDefault(); if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') game.held = true; game.key?.(e.code); } });
  addEventListener('keyup', e => { if (game && (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter')) game.held = false; });
  addEventListener('pointerup', () => { if (game) { game.held = false; game.turn = 0; } }); addEventListener('pointercancel', () => { if (game) { game.held = false; game.turn = 0; } });
  const meter = (parent, color) => { const m = el('div', 'hx-bar', parent), i = el('i', '', m); i.style.background = color; return v => i.style.width = clamp(v, 0, 1) * 100 + '%'; };

  // ---------- ATMs
  const atmState = new Map(); let withdrawn = 0;
  for (const m of shops.atms) {
    const actor = castActor('guard', 3000 + atmState.size * 97); actor.group.position.set(m.guard.x, m.y, m.guard.z); actor.group.rotation.y = m.guard.h; G.scene.add(actor.group);
    atmState.set(m, { actor, cool: 0, mood: 'sleep', mt: 2, z: 0, nod: 0 });
  }
  // the guard sleeps, stirs (a warning), opens his eyes, and drops off again
  function doze(m, dt, loud) {
    const s = atmState.get(m); s.mt -= dt;
    if (s.mt <= 0) { s.mood = s.mood === 'sleep' ? 'stir' : s.mood === 'stir' ? 'awake' : 'sleep'; s.mt = s.mood === 'sleep' ? rnd(1.8, 3.4) : s.mood === 'stir' ? .9 : rnd(.8, 1.3); if (loud && s.mood === 'stir') meme('suspense', { vol: .4 }); }
    const A = s.actor; if (A.down) { s.mood = 'sleep'; A.setPose('idle', 0, dt); return s; }
    const up = s.cool > 168; A.setPose(up ? 'talk' : 'sit', 0, dt); A.group.position.set(m.guard.x, m.y, m.guard.z); A.group.rotation.y = m.guard.h + (s.mood === 'awake' ? Math.sin(t * 5) * .25 : 0); return s;
  }
  function atmMenu(m) {
    const s = atmState.get(m);
    G.ui.choice('ATM · State Bank of Chai (fictional)', ['Withdraw ₹100 pocket money', 'Check balance', 'Crack it open', 'Walk away']).then(i => {
      if (i === 0) { if (withdrawn >= 3) { meme('wrong'); G.ui.toast('"Daily limit over." The screen suggests a part-time job.', 'bad'); } else { withdrawn++; S.money += 100; meme('kaching'); G.ui.toast(['₹100. Mummy has been notified. Mummy is calling.', '₹100. The machine sighed before giving it.', '₹100, all in one note nobody has change for.'][withdrawn - 1], 'good'); } }
      else if (i === 1) { meme('sad'); G.ui.toast(`Balance: ₹${Math.round(S.money)}. Fellowship: "processing" since ${one(['August', 'the Mesozoic', 'your first year'])}.`); }
      else if (i === 2) { if (s.cool > 0) { meme('wrong'); G.ui.toast('Out of cash. Even the machine is broke.', 'bad'); } else crack(m); }
    });
  }
  function crack(m) {
    const s = atmState.get(m), g = openGame('Crack the ATM', 'crack'), want = [0, 1, 2].map(() => Math.random() * 10 | 0), pos = [Math.random() * 10, Math.random() * 10, Math.random() * 10], got = [false, false, false]; let k = 0, noise = 0, left = 15;
    s.mood = 'sleep'; s.mt = 1.6; P.heading = m.h + Math.PI;
    const look = el('div', '', g.root), noiseBar = meter(g.root, '#e0523a'), timeBar = meter(g.root, '#7fd0ff'), row = el('div', 'hx-row', g.root), reels = [], strips = [];
    for (let i = 0; i < 3; i++) { const col = el('div', '', row); el('div', 'hx-want', col, '▼ ' + want[i]); const r = el('div', 'hx-reel', col), strip = el('div', '', r, Array.from({ length: 13 }, (_, n) => (n + 9) % 10).join('\n')); reels.push(r); strips.push(strip); }
    g.info.textContent = 'Stop each tumbler on its number. Never while the guard is looking.';
    const stop = () => {
      if (game !== g || k > 2) return;
      if (s.mood === 'awake') { noise += .55; meme('gasp'); } else if (s.mood === 'stir') noise += .15;
      const off = Math.abs(((pos[k] - want[k] + 5) % 10 + 10) % 10 - 5);
      if (off < .66) { got[k] = true; pos[k] = want[k]; reels[k].classList.add('got'); meme('ding'); k++; } else { noise += .26; meme('wrong'); }
    };
    const btns = el('div', 'hx-row', g.root); press(btns, 'Stop (Space)', stop); press(btns, 'Give up', closeGame, 'hx-btn alt'); g.key = c => { if (c === 'Space' || c === 'KeyE' || c === 'Enter') stop(); };
    const woke = why => { closeGame(); s.actor.emote?.('surprise', 2); say('guard', 'Guard Uncle', 'Jaldi wahan se hato! Chor! (Get away from there! Thief!)', 3); meme('arre'); meme('alarm'); s.cool = 60; heat.crime('robbery', 2, { alarm: true, why }); };
    g.tick = dt => {
      left -= dt; noise = Math.max(0, noise - dt * .02);
      for (let i = 0; i < 3; i++) { if (!got[i] && i >= k) pos[i] = (pos[i] + dt * (3 + i * .55) * (i === k ? 1 : .5)) % 10; strips[i].style.top = (28 - (pos[i] + 1) * 28) + 'px'; reels[i].classList.toggle('cur', i === k); }
      look.textContent = s.mood === 'sleep' ? '😴 Guard: Zzz...' : s.mood === 'stir' ? '😑 Guard: hmm...?' : '👀 GUARD IS LOOKING. Wait!'; noiseBar(noise); timeBar(left / 15);
      if (noise >= 1) return woke('The guard woke up.');
      if (left <= 0) return woke('Too slow. The machine beeped for help.');
      if (k > 2) { closeGame(); burst(m); }
    };
  }
  function burst(m) {
    const s = atmState.get(m), total = Math.round(rnd(1500, 2600) / 10) * 10, dx = Math.sin(m.h), dz = Math.cos(m.h), c = Math.cos(m.h), sn = Math.sin(m.h);
    spray(m.g.position.x - sn * .35, m.y + 1.1, m.g.position.z - c * .35, total, 30, dx, dz, 'atm'); s.cool = 180; meme('kaching'); meme('alarm'); meme('wah', { chance: .7 }); G.ui.toast('Paisa hi paisa hoga! (Money everywhere!) Grab it off the ground.', 'good'); heat.crime('robbery', 2, { alarm: true, why: 'ATM alarm and a camera with your face on it.' }); G.emit('robbery', { kind: 'atm' });
  }

  // ---------- the bank
  const job = { phase: 'idle', fear: 0, t: 0, lunchT: 40, lunch: false, angry: false, loud: false, alarmed: false, cool: 0, open: 0, took: 0, seenCam: false, since: 0 };
  function resetBank() { Object.assign(job, { phase: 'idle', fear: 0, t: 0, angry: false, loud: false, alarmed: false, open: 0, took: 0, seenCam: false, since: 0 }); bank.vault.rotation.y = 0; leaveRoom('bank'); closeGame(); }
  function alarm(why) { if (job.alarmed) return; job.alarmed = job.loud = true; meme('alarm'); meme('cooker'); say('prof_curve', 'Branch Manager', 'Lag gaye! System hang! (We are done for!)', 3); heat.crime('robbery', 3, { alarm: true, why }); }
  function holdUp() {
    G.ui.choice('How do you wish to rob this bank?', ['A banana, held very seriously', 'A water pistol (full)', 'An umbrella in a cloth bag', 'Actually, I need a passbook']).then(i => {
      if (i === 3) return say('student_m', 'Teller Sir', 'Passbook printer kharab hai. Kal aana. (Printer is broken. Come tomorrow.)', 4);
      if (i < 0 || P.inside !== 'bank') return;
      job.phase = 'hold'; job.fear = .65; job.t = 0; job.loud = true; bagJob = 'bank'; meme('dun'); P.human.punch?.('jab');
      say('vansh', 'You', [' Sab haath upar! Yeh kela loaded hai! (Hands up! This banana is loaded!)', 'Haath upar! Pistol mein paani poora bhara hai! (Hands up! This pistol is completely full!)', 'Koi nahi hilega! Chhata khul jaayega! (Nobody move! The umbrella might open!)'][i].trim(), 3.5);
      for (const q of crowds.bank) q.scared = 5; meme('scream', { chance: .8 });
      setTimeout(() => { if (P.inside === 'bank' && job.phase === 'hold') say('student_m', 'Teller Sir', one(['Kehna kya chahte ho? (What are you trying to say?)', 'Matlab kuch bhi! (Just anything goes!)', 'Sir, token number lijiye pehle. (Take a token first.)']), 3.5); }, 3600);
      G.ui.toast('Face people to keep them scared. Then go to the counter and fill the bag.');
    });
  }
  function fillBag() {
    const g = openGame('Fill the bag', 'fill'); let risk = 0, got = 0, held = false; const riskBar = meter(g.root, '#e0523a'), row = el('div', 'hx-row', g.root);
    const grab = press(row, 'Hold to fill (Space)', () => g.held = true); press(row, 'Enough', () => done(), 'hx-btn alt'); g.key = c => { if (c === 'KeyA' || c === 'KeyD') done(); };
    const done = () => { if (game !== g) return; closeGame(); if (got <= 0) return; bag += got; bagJob = 'bank'; job.phase = 'vault'; job.took = got; meme('kaching'); G.ui.toast(`₹${got} in the bag. The vault is at the back right.`, 'good'); };
    g.tick = dt => {
      if (g.held) { got = Math.min(6000, Math.round(got + dt * (700 + got * .22))); risk += dt * (.14 + got / 30000); if (!held) meme('pop', { vol: .4 }); } else risk = Math.max(0, risk - dt * .05); held = g.held; grab.classList.toggle('on', held);
      g.info.textContent = `₹${got} · the longer you take, the braver they get`; riskBar(risk);
      if (risk >= 1) { got = Math.round(got * .8); alarm('A teller reached the button while you were counting.'); done(); } else if (got >= 6000) done();
    };
  }
  function vaultGame() {
    const g = openGame('The vault', 'vault'), code = [0, 1, 2].map(() => 3 + (Math.random() * 34 | 0)); let k = 0, val = 0, left = 25, turnAcc = 0;
    g.info.textContent = `Sticky note on the manager's desk: ${code.join(' · ')}`;
    const dial = el('div', 'hx-dial', g.root, '00'), step = el('div', '', g.root), timeBar = meter(g.root, '#7fd0ff'), row = el('div', 'hx-row', g.root);
    const nudge = d => { val = (val + d + 40) % 40; bank.wheel.rotation.z -= d * .16; meme('pop', { vol: .25 }); };
    press(row, '◀ (A)', () => { g.turn = -1; turnAcc = .22; nudge(-1); }, 'hx-btn alt');
    const click = () => { if (game !== g) return; if (val === code[k]) { k++; meme('ding'); if (k > 2) { closeGame(); openVault(); } } else { meme('wrong'); left -= 2; } };
    press(row, 'Click (Space)', click); press(row, '▶ (D)', () => { g.turn = 1; turnAcc = .22; nudge(1); }, 'hx-btn alt');
    g.key = c => { if (c === 'KeyA' || c === 'ArrowLeft') { g.turn = -1; turnAcc = .22; nudge(-1); } else if (c === 'KeyD' || c === 'ArrowRight') { g.turn = 1; turnAcc = .22; nudge(1); } else click(); };
    const up = e => { if (['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'].includes(e.code)) g.turn = 0; }; addEventListener('keyup', up); g.off = () => removeEventListener('keyup', up);
    g.tick = dt => {
      left -= dt; if (g.turn && (turnAcc -= dt) <= 0) { turnAcc = .075; nudge(g.turn); }
      dial.textContent = String(val).padStart(2, '0'); dial.classList.toggle('hit', val === code[k]); step.textContent = `Number ${k + 1} of 3: dial ${code[k]}, then Click` + (job.loud ? '' : camSees() ? ' · CAMERA ON YOU' : ' · camera looking away'); timeBar(left / 25);
      if (left <= 0) { closeGame(); alarm('The vault has a timer. It told everyone.'); }
    };
  }
  // the quiet way: the door must swing while the sweeping cameras look elsewhere
  const camSees = () => bank.cams.some(c => { const dx = P.pos.x - bank.room.ox - c.position.x, dz = P.pos.z - bank.room.oz - c.position.z; return (dx * Math.sin(c.rotation.y) + dz * Math.cos(c.rotation.y)) / (Math.hypot(dx, dz) || 1) > .9; });
  function openVault() { if (!job.loud && camSees()) { job.seenCam = true; meme('dun'); G.ui.toast('A camera saw the door open. It will be watched later.', 'bad'); } job.phase = 'open'; job.t = 0; meme('dhol'); G.audio.missionPass?.(); say('vansh', 'You', 'Paisa hi paisa hoga! (Money, money everywhere!)', 3.5); G.ui.toast('The vault swings open. Nobody has seen inside since 2019.', 'good'); }
  function bankTick(dt) {
    job.t += dt; job.lunchT -= dt;
    if (job.lunchT < 0) { job.lunch = !job.lunch; job.lunchT = job.lunch ? 30 : 45; if (job.lunch && job.phase === 'idle') { meme('ding'); G.ui.toast('LUNCH BREAK board is up. The staff are looking only at their tiffin.'); } }
    const lunch = job.lunch && !job.loud; bank.lunch.visible = lunch;
    for (const q of crowds.bank) if (q.role === 'teller' || q.role === 'manager') q.eat = lunch;
    for (const c of bank.cams) c.rotation.y = c.userData.a + Math.sin(t * .6 + c.position.x) * .6;
    bank.wheel.rotation.z += job.phase === 'open' && job.t < 1 ? dt * 7 : 0;
    // after the bell there is not much time
    if (job.alarmed && (job.since += dt) > 45) { closeGame(); return heat.caught('Security walked in while you were still counting.'); }
    const want = job.phase === 'open' || job.phase === 'escape' ? -1.9 : 0; bank.vault.rotation.y += (want - bank.vault.rotation.y) * (1 - Math.exp(-(job.t > 1 ? 2.5 : 0) * dt));
    if (job.phase === 'open' && job.t > 2.2) { job.phase = 'escape'; const v = bank.vaultAt, r = bank.room, total = Math.round(rnd(9000, 13000) / 100) * 100; bag += Math.round(total * .75); bagJob = 'bank'; spray(r.ox + v[0], r.y + 1.4, r.oz - 5.9, Math.round(total * .25), 16, 0, 1, 'bank'); meme('kaching'); G.ui.toast('Bag is heavy. Get out! Drop it at your hostel, or shake them off.', 'good'); G.emit('robbery', { kind: 'bank' }); }
    // a sneak during lunch: hurry past the staff and they look up
    if (lunch && job.phase !== 'idle' && P.speed > 3 && !job.alarmed && crowds.bank.some(q => (q.role === 'teller' || q.role === 'guard') && Math.hypot(q.x - P.pos.x, q.z - P.pos.z) < 5)) { job.lunch = false; job.lunchT = 45; alarm('You ran. With a bag. During lunch.'); }
    if (job.loud && (job.phase === 'hold' || job.phase === 'vault')) {
      let faced = false;
      for (const q of crowds.bank) { if (q.actor.down) continue; const dx = q.x - P.pos.x, dz = q.z - P.pos.z, dd = Math.hypot(dx, dz); if (dd < 8.5 && (dx * Math.sin(P.heading) + dz * Math.cos(P.heading)) / (dd || 1) > .82) { if (q.scared < .3) meme('gasp', { chance: .25 }); q.scared = 3.2; faced = true; } }
      job.fear = clamp(job.fear + (faced ? .22 : -.075) * dt * (game ? .35 : 1), 0, 1);
      if (job.fear < .22 && !job.warned) { job.warned = true; say('auto', 'Auto Bhaiya', 'Yeh toh kela hai! (That is just a banana!)', 3); }
      if (job.fear > .4) job.warned = false;
      if (job.fear <= 0 && !job.alarmed) { for (const q of crowds.bank) q.scared = 0; alarm('They stopped being scared and rang the bell.'); }
    }
    if (job.alarmed && t % 2.5 < dt) meme('alarm', { vol: .35 });
    crowd('bank', dt);
  }

  // ---------- Cake World
  let pie = null, shot = null, cakeOn = null, tillDone = 0, phoning = false;
  const pieMesh = () => { const g = new THREE.Group(), c = new THREE.MeshStandardMaterial({ color: '#fff3e4', roughness: .6 }), r = new THREE.MeshStandardMaterial({ color: '#c8283a' }), b1 = new THREE.Mesh(new THREE.CylinderGeometry(.16, .14, .09, 16), new THREE.MeshStandardMaterial({ color: '#c8862c' })), b2 = new THREE.Mesh(new THREE.SphereGeometry(.15, 12, 8, 0, 6.3, 0, 1.57), c), b3 = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), r); b2.position.y = .04; b2.scale.y = .6; b3.position.y = .14; g.add(b1, b2, b3); return g; };
  function buy() {
    G.ui.choice('Counter Didi: "Kya chahiye?" (What will you have?)', ['Black Forest slice (₹60)', 'Egg puff and chai (₹30)', 'A cream cake to throw (₹80)', 'Just looking']).then(i => {
      const price = [60, 30, 80][i]; if (price == null) return; if (S.money < price) { meme('sad'); return G.ui.toast('No money. The cake looks at you with pity.', 'bad'); }
      S.money -= price; meme('kaching');
      if (i === 2) { if (!pie) { pie = pieMesh(); pie.position.set(.22, 1.12, .34); P.human.group.add(pie); } G.ui.toast(`You are holding a cream cake. Face somebody and throw it.`, 'good'); }
      else { S.caffeine = clamp(S.caffeine + (i ? 30 : 22), 0, 100); meme('chew'); G.ui.toast(i ? 'Puff was hot inside, cold outside, perfect. Caffeine up.' : `${FLAVOUR_NAMES[0]}. One bite and the mid-sem is forgiven. Mood up.`, 'good'); }
    });
  }
  function aimAt() { // whoever is most in front of you, within throwing reach
    const list = P.inside ? crowds[P.inside] || [] : G.people.list.filter(n => n.human.group.visible).map(n => ({ actor: n.human, x: n.pos.x, z: n.pos.z, npc: n }));
    let best2 = null, bs = .8; for (const q of list) { const dx = q.x - P.pos.x, dz = q.z - P.pos.z, dd = Math.hypot(dx, dz); if (dd > 7 || dd < .4 || q.actor.down) continue; const s = (dx * Math.sin(P.heading) + dz * Math.cos(P.heading)) / dd - dd * .01; if (s > bs) { bs = s; best2 = q; } } return best2;
  }
  function throwPie() {
    if (!pie || shot) return; const q = aimAt(), m = pie; pie = null; G.scene.attach(m); P.human.punch?.('cross'); meme('whoosh');
    const to = q ? new THREE.Vector3(q.x, q.actor.group.position.y + (q.pose === 'sit' ? 1.15 : 1.55), q.z) : new THREE.Vector3(P.pos.x + Math.sin(P.heading) * 6, P.pos.y + .1, P.pos.z + Math.cos(P.heading) * 6);
    shot = { m, q, from: m.position.clone(), to, t: 0 };
  }
  const cream = new THREE.MeshStandardMaterial({ color: '#fff3e4', roughness: .5 }), blob = new THREE.SphereGeometry(.05, 8, 6);
  function splat(q) {
    const A = q.actor, g = new THREE.Group(), sit = q.pose === 'sit'; for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(blob, cream); o.position.set(rnd(-.09, .09), rnd(-.09, .1), rnd(0, .04)); o.scale.set(rnd(.8, 1.7), rnd(.7, 1.5), .6); g.add(o); }
    g.position.set(0, sit ? 1.14 : 1.56, .12); A.group.add(g); q.splat?.m.removeFromParent(); q.splat = { m: g, t: 14 }; if (q.npc) setTimeout(() => g.removeFromParent(), 14000);
    A.emote?.('surprise', 2); meme('slip'); meme('laugh', { vol: .6 }); G.ui.pop('SPLAT!', g0.set(q.x, A.group.position.y + 1.8, q.z), true);
    say('student_m', q.name || q.npc?.name || 'Victim', one(['Mera face! Naya facewash tha! (My face! I had new facewash!)', 'Hmm... butterscotch. (Still angry.)', 'Yeh birthday nahi hai mera! (It is not my birthday!)']), 3.2);
    if (!P.inside) heat.crime('assault', 1, { why: 'Assault with a dessert.' }); else for (const o of crowds[P.inside] || []) if (o !== q) o.actor.emote?.('surprise', 1.5);
    if (q.npc) q.actor.flinch?.(Math.sin(P.heading), Math.cos(P.heading), .8);
  }
  function robTill() {
    const c = crowds.cake[0]; tillDone = 120; c.scared = 4; meme('dun'); say('vansh', 'You', 'Galla khaali karo! Kela dekh rahe ho? (Empty the till! See this banana?)', 3.2); meme('arre');
    setTimeout(() => { if (P.inside !== 'cake') return; const n = Math.round(rnd(500, 900) / 10) * 10; bag += n; bagJob = 'till'; meme('kaching'); say('student_m', 'Cashier Bhaiya', 'Matlab kuch bhi! Le lo, chillar bhi le jao. (Unbelievable. Take the coins also.)', 3.8); heat.crime('robbery', 1, { cctv: true }); }, 1400);
  }
  function grabCake() {
    if (cakeOn) return; shop.big.visible = false; const m = giantCake(); m.position.set(0, .86, .62); P.human.group.add(m);
    cakeOn = { m, slices: 12, tilt: 0, vel: 0, h: P.heading, bits: [] }; meme('dun'); meme('suspense'); say('student_f', 'Counter Didi', 'Arre nahi! Display cake! (Oh no! The display cake!)', 3); meme('ayyo'); for (const q of crowds.cake) q.scared = 2.5;
    G.ui.toast('Walk it to your hostel. Sharp turns and running throw slices off.'); phoning = true; G.emit('robbery', { kind: 'cake' });
  }
  function dropCake() { if (!cakeOn) return; cakeOn.m.removeFromParent(); cakeOn = null; cakeUi.hidden = true; shop.big.visible = true; }
  const cakeUi = el('div', 'hx-panel hx-cake'); cakeUi.hidden = true;
  const cakeLabel = el('b', '', cakeUi), tiltBar = el('div', 'hx-bar', cakeUi), tiltDot = el('i', '', tiltBar); tiltDot.style.width = '8%';
  const slice = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .16, 8, 1, false, 0, .8), new THREE.MeshStandardMaterial({ color: '#f28fb0', roughness: .6 }));
  const fallen = [];
  function lose(n, dir) {
    const c = cakeOn; for (let i = 0; i < n && c.slices > 0; i++) { c.slices--; const m = slice.clone(); c.m.getWorldPosition(m.position); m.position.y += .45; G.scene.add(m); fallen.push({ m, vx: Math.cos(P.heading) * dir * rnd(1, 2) + rnd(-.4, .4), vy: rnd(.5, 1.5), vz: -Math.sin(P.heading) * dir * rnd(1, 2) + rnd(-.4, .4), t: 7 }); }
    meme(c.slices ? 'slip' : 'shehnai'); if (c.slices === 8 || c.slices === 4) meme('ayyo'); if (!c.slices) say('vansh', 'You', 'Khatam, tata, bye bye. (All gone.)', 3);
  }
  function cakeTick(dt) {
    const c = cakeOn, v = G.debug.ride, h = v ? v.h : P.heading, spd = Math.abs(v ? v.speed : P.speed), turn = wrap(h - c.h) / Math.max(dt, .004); c.h = h;
    const push = -clamp(turn, -5, 5) * Math.min(spd, 9) * .65 + Math.sin(t * 7.3) * spd * .16 + Math.sin(t * 2.1) * .25 * Math.min(1, spd);
    c.vel += (push - c.tilt * 5 - c.vel * 2.6) * dt; c.tilt += c.vel * dt;
    if (Math.abs(c.tilt) > .7 && t - (c.said || -9) > 7) { c.said = t; say('vansh', 'You', 'Control, bhai, control! (Steady now!)', 2.4); }
    if (Math.abs(c.tilt) > 1) { lose(1, Math.sign(c.tilt)); c.tilt *= .45; c.vel *= .2; }
    if (P.human.down && !c.down) lose(4, 1); c.down = P.human.down;
    const host = v ? v.m.userData.body : P.human.group; if (c.m.parent !== host) host.add(c.m);
    if (v) c.m.position.set(0, v.kind === 'jeep' ? 1.35 : 1.0, v.kind === 'jeep' ? -.9 : -.55); else c.m.position.set(0, .86, .62);
    c.m.rotation.z = -c.tilt * .35; c.m.scale.setScalar(.62); c.m.visible = !P.human.down; c.m.children.forEach(() => { });
    const tiers = c.m.children.filter(o => o.type === 'Group'); tiers.forEach((o, i) => o.visible = c.slices > [0, 4, 8][i]);
    cakeUi.hidden = !!game; cakeLabel.textContent = `Cake: ${c.slices}/12 slices`; tiltDot.style.left = (46 + clamp(c.tilt, -1, 1) * 46) + '%'; tiltDot.style.background = Math.abs(c.tilt) > .65 ? '#ff5a3c' : '#6dffa0';
  }
  function feast() {
    const n = cakeOn.slices; dropCake(); if (!n) return G.ui.toast('You carried an empty plate all the way home.', 'bad');
    S.caffeine = clamp(S.caffeine + n * 5, 0, 100); meme('victory'); const rec = stat('cake', n); G.ui.banner('pass', 'CAKE DELIVERED', `${n}/12 slices. The whole wing has found you.${rec ? ' New best!' : ''}`); if (run?.id === 'cake') endRun();
    if (heat.hot && heat.unseen > 3) heat.clear('The evidence has been eaten.');
  }
  function cakeShopTick(dt) {
    shop.fan.rotation.y += dt * 8; tillDone -= dt; crowd('cake', dt);
    if (!cakeOn) shop.big.rotation.y += dt * .25;
  }

  // ---------- short jobs with a best score
  function endRun() { run = null; G.ui.mission(null); G.ui.timer(null); }
  function play(id) {
    if (heat.hot) return G.ui.toast('Shake off the notices first.', 'bad');
    closeGame(); if (P.inside) G.enter(null); if (G.debug.ride) G.leaveVehicle(); dropCake(); bag = 0; bagJob = null;
    run = { id, t: 0 }; const J = JOBS.find(j => j[0] === id);
    if (id === 'atm') { const m = shops.atms[0], s = atmState.get(m); s.cool = 0; const o = m.out; G.teleport(o[0], o[1], m.h + Math.PI); }
    else if (id === 'bank') { job.cool = 0; const p = G.places.bank; G.teleport(p.x, p.z, p.heading + Math.PI); G.enter('bank', 'bank'); }
    else if (id === 'cake') { const p = G.places.cakeworld; G.teleport(p.x, p.z, p.heading + Math.PI); G.enter('cake', 'cakeworld'); }
    else { const a0 = G.traffic.list.find(a => a.kind !== 'bus'); const s = G.places.shopping, l = G.traffic.lines.reduce((bst, l) => { const p = l.P[l.P.length >> 1], d = Math.hypot(p[0] - s.x, p[1] - s.z); return l.len > 30 && d < bst.d ? { l, d } : bst; }, { d: 1e9 }).l;
      Object.assign(a0, { l, s: l.len / 2, dir: 1, o: Math.min(l.hw * .5, 1.5), off: false, noDriver: false, held: false, turn: null, speed: 0, stun: 14, honkT: 9 }); a0.to = a0.o; G.traffic.place(a0); a0.m.visible = true; const h = a0.h; G.teleport(a0.x - Math.cos(h) * 2, a0.z + Math.sin(h) * 2, h + Math.PI / 2); }
    G.ui.mission(J[1], J[2]);
  }
  function runTick(dt) {
    run.t += dt; if (run.id !== 'joy') return;
    if (!run.got && G.debug.ride?.stolen) { run.got = run.t; G.ui.mission('Joyride', heat.hot ? 'Now lose the notices. Stay out of sight.' : 'Drive off. Nobody must follow.'); }
    if (run.got && !heat.hot && run.t - run.got > 8 && !jack.out.some(e => /chase|hang|yank|call/.test(e.state))) { const v = Math.round(run.t), rec = stat('joy', v, true); meme('victory'); G.ui.banner('pass', 'CLEAN GETAWAY', `Khatam, tata, bye bye! ${v} seconds.${rec ? ' New best!' : ''}`); S.money += 200; endRun(); }
  }
  function menu() {
    document.exitPointerLock?.(); const scr = el('div', 'hx-screen'), c = el('div', 'hx-card', scr); el('h2', '', c, 'Crime (fictional)'); modal(true);
    const shut = () => { scr.remove(); modal(false); removeEventListener('keydown', key); }, key = e => { if (e.code === 'Escape' || e.code === 'KeyP') shut(); }; addEventListener('keydown', key);
    for (const [id, name, how, unit] of JOBS) { const row = el('div', 'hx-job', c), sp = el('span', '', row, name); el('small', '', sp, how + (best[id] != null ? ` Best: ${unit === '₹' ? '₹' + best[id] : best[id] + ' ' + unit}` : '')); press(row, 'Play', () => { shut(); play(id); }); const p = spot(id); if (p) press(row, 'Go there', () => { shut(); G.ui.setWaypoint(p.x, p.z, name); }, 'hx-btn alt'); }
    press(c, 'Close', shut, 'hx-btn alt');
  }
  const spot = id => id === 'atm' ? shops.atms[0] : id === 'bank' ? G.places.bank : id === 'cake' ? G.places.cakeworld : null;
  const pins = () => [...shops.atms.map(m => ({ id: 'h:' + m.id, kind: 'crime', icon: '💳', name: m.name, x: m.x, z: m.z, play: () => { play('atm'); } })), ...(G.places.bank ? [{ id: 'h:bank', kind: 'crime', icon: '🏦', name: 'State Bank of Chai', x: G.places.bank.x, z: G.places.bank.z, play: () => play('bank') }] : []), ...(G.places.cakeworld ? [{ id: 'h:cake', kind: 'crime', icon: '🎂', name: 'Cake World', x: G.places.cakeworld.x, z: G.places.cakeworld.z, play: () => play('cake') }] : [])];

  // ---------- what is on offer right now
  const near = (x, z, r) => Math.hypot(P.pos.x - x, P.pos.z - z) < r;
  function offer() {
    if (kit.busy || P.human.down || G.fun.active || G.ring?.live) return null;
    const r = P.inside;
    if (r === 'hostel') { const rm = I.rooms.hostel; return near(rm.ox - 4.2, rm.oz + 2.5, 1) ? { text: 'Change clothes', fn: changeClothes } : null; } // the cupboard in D-306
    if (r === 'bank') {
      const rm = bank.room, x = P.pos.x - rm.ox, z = P.pos.z - rm.oz; if (Math.hypot(x - rm.exit[0], z - rm.exit[1]) < rm.exit[2]) return null;
      const atVault = Math.hypot(x - bank.vaultAt[0], z - bank.vaultAt[1]) < 1.7, atCounter = z > -1.7 && z < -.2 && x < 2.4 && x > -7.5;
      if (job.phase === 'vault' && atVault) return { text: 'Crack the vault', fn: vaultGame };
      if (job.phase === 'hold' && atCounter) return { text: 'Fill the bag', fn: fillBag };
      if (job.phase === 'idle' && job.lunch && atVault && job.cool <= 0) return { text: 'Sneak into the strong room', fn: () => { job.phase = 'vault'; bagJob = 'bank'; vaultGame(); } };
      if (job.phase === 'idle' && atCounter) return job.cool > 0 ? { text: 'Ask for cash', fn: () => say('student_f', 'Teller Madam', 'Cash van nahi aaya. (The cash van has not come.)', 3) } : { text: 'Rob the counter', fn: holdUp };
      return null;
    }
    if (r === 'cake') {
      const rm = shop.room, x = P.pos.x - rm.ox, z = P.pos.z - rm.oz; if (Math.hypot(x - rm.exit[0], z - rm.exit[1]) < rm.exit[2]) return null;
      if (pie && aimAt()) return { text: 'Throw the cake', fn: throwPie };
      if (!cakeOn && Math.hypot(x - shop.stand[0], z - shop.stand[1]) < 1.7) return { text: 'Grab the display cake', fn: grabCake };
      if (Math.hypot(x - shop.tillAt[0], z - shop.tillAt[1]) < 1.15) return tillDone > 0 ? { text: 'Buy something', fn: buy } : { text: 'Rob the till', fn: robTill };
      if (z < -.3 && z > -1.7 && x < 2.2 && x > -4.5) return { text: 'Buy something', fn: buy };
      return null;
    }
    if (r) return null;
    if (pie) return { text: 'Throw the cake', fn: throwPie };
    if (!G.debug.ride) { for (const m of shops.atms) if (near(m.x, m.z, 1.7)) return { text: 'Use the ATM', fn: () => atmMenu(m) }; if (jack.offer) return jack.offer; }
    return null;
  }
  const SHIRTS = ['#c0392b', '#2e86c1', '#1e8449', '#7d3c98', '#d68910', '#283747']; let shirt = 0;
  function changeClothes() {
    const col = new THREE.Color(SHIRTS[shirt++ % SHIRTS.length]); P.human.group.traverse(o => { if (!o.isSkinnedMesh) return; o.material = o.material.map(m => { if (!/^cloth/.test(m.customProgramCacheKey?.() || '')) return m; const n = m.clone(), base = m.userData.base || m; n.userData = { base }; n.onBeforeCompile = (s, r) => { base.onBeforeCompile(s, r); s.uniforms.uT = { value: s.uniforms.uT.value.isVector4 ? new THREE.Vector4(col.r, col.g, col.b, 1) : col }; }; n.customProgramCacheKey = base.customProgramCacheKey; return n; }); });
    const was = heat.hot; heat.disguise(); meme('whoosh'); G.ui.toast(was ? 'New shirt. "Who? Never seen that one."' : 'New shirt. Same backlog.', 'good');
  }

  // ---------- events
  G.on('enter', ({ id }) => {
    if (id === 'hostel') { if (cakeOn) feast(); if (bag > 0) { kit.secure('Hidden under the roommate\'s mattress.'); } }
    if (id === 'bank' || id === 'cake') { staff(id); if (cakeOn && id === 'cake') dropCake(); }
  });
  G.on('exit', () => {
    closeGame();
    if (job.phase !== 'idle' || job.alarmed) { const did = job.took || job.phase === 'escape' || job.loud; if (did) { job.cool = 120; if (job.loud && heat.level < 3) heat.add(3 - heat.level, 'Staff phoned the moment you left.'); else if (job.seenCam && !job.loud) heat.crime('robbery', 2, { cctv: true }); } resetBank(); }
    leaveRoom('bank'); leaveRoom('cake'); if (phoning && cakeOn) heat.crime('robbery', 2, { alarm: true, why: 'Cake World has phoned everyone it knows.' }); phoning = false;
  });
  G.on('caught', () => { endRun(); dropCake(); for (const n of notes) n.on = false; });

  function update(dt) {
    t += dt; if (!P.inside) lastOut.copy(P.pos);
    if (G.state.paused) return;
    jack.update(dt); heat.update(dt);
    job.cool -= dt;
    for (const m of shops.atms) { const s = atmState.get(m), far = P.inside || Math.hypot(P.pos.x - m.x, P.pos.z - m.z) > 90; m.g.visible = !P.inside && Math.hypot(P.pos.x - m.x, P.pos.z - m.z) < 150; s.actor.group.visible = !far; s.cool -= dt; if (!far) doze(m, dt, game?.kind === 'crack'); }
    if (shops.front) { const p = G.places.bank; shops.front.g.visible = !P.inside && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 200; }
    if (P.inside === 'bank') bankTick(dt); else if (P.inside === 'cake') cakeShopTick(dt);
    if (game) { if (P.human.down) closeGame(); else game.tick?.(dt); }
    if (cakeOn) cakeTick(dt); else cakeUi.hidden = true;
    for (let i = fallen.length - 1; i >= 0; i--) { const f = fallen[i], m = f.m, fl = floorAt(m.position.x, m.position.z) + .08; f.t -= dt; if (m.position.y > fl) { f.vy -= 9 * dt; m.position.x += f.vx * dt; m.position.z += f.vz * dt; m.position.y += f.vy * dt; m.rotation.x += dt * 6; } else { m.position.y = fl; m.scale.y = .45; } if (f.t < 0) { G.scene.remove(m); fallen.splice(i, 1); } }
    if (shot) { shot.t += dt / .42; const k = Math.min(1, shot.t); shot.m.position.lerpVectors(shot.from, shot.to, k); shot.m.position.y += Math.sin(k * Math.PI) * .5; shot.m.rotation.x += dt * 9; if (k >= 1) { G.scene.remove(shot.m); if (shot.q) splat(shot.q); else meme('fart', { vol: .5 }); shot = null; } }
    flutter(dt);
    // a hit or a fall shakes notes out of the sack
    const down = !!P.human.down; if (down && !wasDown && bag > 100) { const n = Math.round(bag * .2); bag -= n; spray(P.pos.x, P.pos.y + 1.1, P.pos.z, n, 10, Math.sin(P.heading), Math.cos(P.heading), bagJob); meme('aww'); G.ui.toast(`₹${n} flew out of the bag!`, 'bad'); } wasDown = down;
    // a heavy bag slows you down
    if (bag > 3000 && !P.vehicle) P.speed = Math.min(P.speed, 3.7);
    sack.visible = bag > 0; if (bag > 0) sack.scale.setScalar(clamp(.75 + bag / 16000, .75, 1.45));
    const bt = bag > 0 ? `BAG ₹${bag}${bagJob === 'bank' || heat.hot ? ' · hide it at the hostel' : ''}` : ''; if (bt !== bagText) { bagText = bt; bagHud.textContent = bt; bagHud.hidden = !bt; }
    if (job.phase !== 'idle' && P.inside === 'bank') G.ui.mission('Chai Bank Job', job.phase === 'hold' ? `Fear ${Math.round(job.fear * 100)}%: face people. Then fill the bag at the counter.` : job.phase === 'vault' ? (job.loud ? `Vault, back right. Fear ${Math.round(job.fear * 100)}%.` : 'Vault, back right. Walk, do not run.') : job.phase === 'escape' ? 'Get out with the bag!' : 'The door is opening...'), G.ui.timer(job.alarmed ? 45 - job.since : null);
    if (run) runTick(dt);
  }

  return {
    update, menu, play, heat, jack, shops, job,
    get offer() { return offer(); }, get pins() { return pins(); }, get modal() { return modalN > 0; }, get bag() { return bag; }, set bag(v) { bag = v; }, get best() { return best; }, get game() { return game; }, get cake() { return cakeOn; }, crowds,
    bumped: (a, s) => jack.bumped(a, s),
    // the F key and the RIDE button
    mount() { if (kit.busy) return true; if (pie && !G.debug.ride) { throwPie(); return true; } if (P.inside) return false; if (jack.take()) return true; return G.debug.vehicles.some(v => Math.hypot(v.x - P.pos.x, v.z - P.pos.z) - (v.own ? 1.5 : 0) < 3.2) ? false : jack.steal(); },
    steal() { if (!kit.busy) jack.steal(); }
  };
}
