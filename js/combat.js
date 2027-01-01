// Punch combos, who gets hit, how they react, crowds, payback, bumping into people and being run over.
import * as THREE from 'three';
import { REACT, deck, caption } from './lines.js';
import { createBrawl } from './brawl.js';
import { prefs } from './feel.js';
const COMBO = ['jab', 'cross', 'hook', 'uppercut'];
const POP = { jab: ['TAK!', 'THAP!', 'PHAT!', 'TIK!', 'POK!', 'CHAT!'], cross: ['PADAK!', 'THUD!', 'BHADAAK!', 'GHOOM!', 'DHAPP!', 'KHATAAK!'], hook: ['PATAAK!', 'CHATAAK!', 'SAMBAR SLAP!', 'TAMACHA!', 'JHAPAAK!'], down: ['DHISHOOM!', 'DHOBI PACHHAD!', '-2 CGPA!', 'BACK PAPER!', 'SURPRISE QUIZ!', 'PEER REVIEWED!', 'MAJOR REVISIONS!', 'DEADLINE!', 'KNOCKOUT 306!', 'QED!', 'BIJLI GIRI!', 'ATTENDANCE: ABSENT!', 'SEM BREAK!'], ride: ['ROAD ROLLER!', 'NO BRAKES!', 'ARE BAAP RE!', 'BOWLED!', 'STRIKE!', 'EXPRESS DELIVERY!'], bump: ['OOF!', 'BOING!', 'EXCUSE ME!', 'DHAKKA!', 'BUMP!'], me: ['OUCH!', 'KARMA!', 'RETURN GIFT!', 'REVISED!', 'JAWAAB MILA!'], block: ['BLOCKED!', 'ROK LIYA!', 'NOPE!', 'ACCESS DENIED!'], parry: ['PERFECT BLOCK!', 'COUNTER!', 'WAAH!'], broken: ['GUARD BROKEN!', 'DEFENCE FAILED!'] };
// ways to go down: speed kept, lift, spin and how long the body stays stiff
const FALL = [{ n: 'classic', f: 1, up: 1 }, { n: 'plank', f: .62, up: .5, stiff: 1.1, tip: 1.6 }, { n: 'backflip', f: .75, up: 3.6, tip: 6.5 }, { n: 'corkscrew', f: .95, up: 2.3, turn: 9 }, { n: 'faint', f: .16, up: 0 }, { n: 'rocket', f: .5, up: 5.2, tip: 1.5 }, { n: 'cartwheel', f: .7, up: 2.4, roll: 6.5 }, { n: 'faceplant', f: -.55, up: .4, tip: -2.6, stiff: .5 }];
const REEL = ['reel', 'twirl', 'fold', 'dizzy', 'skid', 'reel']; // while still standing
const MOOD = ['flee', 'film', 'revenge', 'laugh', 'flee', 'revenge']; // once back up
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), prof = id => /^prof_/.test(id || '');
export function createCombat(G, { room, onDown, fx, props }) {
  const { player } = G, seen = new WeakMap(), v = new THREE.Vector3(), active = new Set(), later = [];
  let time = 0, step = 0, last = -9, contact = 0, move = null, queued = false, face = null, spoke = -9; const api = { stop: 0, shake: 0, lunge: 0, last: {} };
  const st = h => { let s = seen.get(h); if (!s) seen.set(h, s = { hits: 0, at: -9, kx: 0, kz: 0, stun: 0, bump: -9 }); return s; }, pop = (k, at, big) => G.ui.pop(deck('pop-' + k, POP[k]), at, big), buzz = n => { if (G.isTouch && prefs.buzz) try { navigator.vibrate?.(n); } catch { } };
  const crowd = () => { const L = locals().concat(G.ring?.targets() || []); return G.net ? L.concat(G.net.targets()) : L; }, locals = () => player.inside ? (room()?.humans || []).filter(h => h.group.visible && h.knock).map(h => ({ h, room: h })) : G.people.list.filter(n => n.human.group.visible).map(n => ({ h: n.human, npc: n }));
  function speak(t, key, gap = 1.6) {
    if (t.bout || time - spoke < gap) return; spoke = time; const id = t.npc?.id || t.room?.cast; let k = key; if (key === 'down' || key === 'hit') { if (prof(id) && Math.random() < .7) k = 'prof'; else if (id === 'guard' && Math.random() < .7) k = 'guard'; }
    const raw = deck(k, REACT[k]), text = caption(raw); G.audio.say?.(id || 'student_m', raw); G.ui.subtitle(t.npc?.name || G.nameOf?.(id) || 'Student', text, 2.6 + text.length * .02); api.last.line = text;
  }
  function target(reach, cone) { let best = null, bd = 9; for (const t of crowd()) { if (t.h.down) continue; const q = t.h.group.position, dx = q.x - player.pos.x, dz = q.z - player.pos.z, d = Math.hypot(dx, dz), a = Math.abs(wrap(Math.atan2(dx, dz) - player.heading)); if (d > reach || a > cone || Math.abs(q.y - player.pos.y) > 1.2) continue; const score = d + a * .5; if (score < bd) { bd = score; best = t; best.d = d; best.a = Math.atan2(dx, dz); } } return best; }
  const free = t => { if (t.npc) { t.npc.setBehaviour(t.npc.behaviour === 'sit' ? 'idle' : t.npc.behaviour); t.npc.talkT = t.npc.jumpT = t.npc.reactT = 0; } if (t.room) t.room.sit = false; };
  const K = { v: new THREE.Vector3(), api, fx, pop, buzz, speak, name: t => t.bout?.name || t.npc?.name || G.nameOf?.(t.room?.cast) || 'Student',
    fall(dx, dz, big) { const w = deck('fall-me', [FALL[0], FALL[3], FALL[2]]), tip = w.tip || 0; pop('me', K.v, true); player.human.knock(dx * 2.6 * w.f, 1 + w.up, dz * 2.6 * w.f, undefined, big ? 2.6 : 1.1, { spin: [dz * tip, w.turn || 0, -dx * tip] }); },
    stagger(t, dx, dz) { const s = st(t.h); t.h.flinch(dx, dz, .9, .6); s.spin = 0; s.sway = 1; s.kx = dx * 1.6; s.kz = dz * 1.6; s.stun = 1.25; s.at = time; if (t.npc) t.npc.stunT = s.stun; fx.stars(t.h, 1.4); join(t); } };
  const brawl = api.brawl = createBrawl(G, K);
  function punch() {
    const me = player.human; if (me.down || brawl.blocking) return; if (me.punching) { queued = true; return; } queued = false;
    if (time - last > 1.15) step = 0; const t = target(brawl.foes.length ? 2.4 : 2.1, brawl.foes.length ? 1.9 : 1.25), rush = player.speed > 3.6, kind = rush ? 'cross' : COMBO[step];
    let at = null; if (t) { face = t.a; if (t.h.head) { at = t.h.head.getWorldPosition(new THREE.Vector3()); at.y += .05; } }
    move = me.punch(kind, at); if (!move) return; brawl.read(t); G.net?.send('p', kind); move = { ...move, rush }; step = rush ? 0 : (step + 1) % 4; last = time; contact = time + move.c; api.lunge = t ? Math.min(5, Math.max(0, t.d - .74) / .13) : 1.3; G.audio.swing?.();
  }
  function land() {
    contact = 0; G.emit('swing'); if (!player.inside && props?.strike(player.pos.x, player.pos.z, player.heading)) { api.shake = Math.max(api.shake, .4); buzz(15); }
    const t = target(1.35, 1.2); if (!t) return; const { h, npc } = t, s = st(h), q = h.group.position, dx = Math.sin(t.a), dz = Math.cos(t.a); if (time - s.at > 3.5) s.hits = 0;
    if (h.head && !t.peer) { const g = brawl.guards(t, move.rush ? 'uppercut' : move.kind); if (g === 'block') { h.head.getWorldPosition(v); h.flinch(dx, dz, .2); s.kx = dx * .9; s.kz = dz * .9; s.at = time; G.audio.knock?.(.7); pop('block', v); api.shake = .2; buzz(10); return; } if (g) { h.head.getWorldPosition(v); pop('broken', v); } }
    s.hits++; s.at = time; let hard = move.kind === 'uppercut' || move.rush || s.hits >= 4; if (t.peer) { if (hard) s.hits = 0; h.head.getWorldPosition(v); pop(move.kind === 'uppercut' ? 'hook' : move.kind, v); G.audio.smack?.(.7); api.stop = .05; api.shake = .5; buzz(20); G.net.hit(t.peer, hard ? 'uppercut' : move.kind, dx, dz); return; }
    if (t.bout && h.foe && h.foe.hp > h.foe.s.hp * .3) hard = false; free(t); const foe = h.punch ? brawl.hit(t, move.rush ? 'uppercut' : move.kind) : null, down = foe === 'out' || hard; h.head ? h.head.getWorldPosition(v) : v.set(q.x, q.y + 1, q.z);
    if (!h.knock) { npc.fleeT = 3.5; G.audio.thump?.(); pop('jab', v); return; } // monkeys just run
    if (down) {
      const w = deck('fall', FALL), f = move.rush ? 2.8 + player.speed * .45 : 2.8; api.last.fall = w.n; s.hits = 0; brawl.down(t); fell(t, dx, dz, f, w, move.kind === 'uppercut' ? 1.2 : .3);
      pop('down', v, true); G.audio.smack?.(1); api.stop = .11; api.shake = 1; buzz([35, 30, 60]); speak(t, 'down', .3); cheer(t); onDown(t);
    } else {
      const p = move.kind === 'jab' ? .55 : move.kind === 'cross' ? .95 : .8, r = deck('reel', REEL); api.last.reel = r; s.spin = s.sway = 0; let push = 1 + p;
      if (r === 'fold') h.flinch(-dx, -dz, p * 1.5); else h.flinch(dx, dz, p, move.kind === 'hook' ? -.9 : move.kind === 'cross' ? .35 : 0);
      if (r === 'twirl') { s.spin = (move.kind === 'cross' ? 1 : -1) * 13; push *= .7; } if (r === 'skid') push *= 1.7; if (r === 'dizzy') { fx.stars(h, 1.8); s.sway = 1.2; }
      h.onGuard?.(1.3); s.kx = dx * push; s.kz = dz * push; s.stun = t.bout?.armor ? 0 : (r === 'dizzy' ? 1.3 : .95) * (t.bout?.s.grit ?? 1); if (npc) npc.stunT = s.stun; join(t);
      pop(move.kind === 'uppercut' ? 'hook' : move.kind, v); G.audio.smack?.(.45 + p * .3); api.stop = .05; api.shake = .3 + p * .3; buzz(20); speak(t, 'hit', 2.4);
    }
  }
  const join = t => { for (const o of active) if (o.h === t.h) active.delete(o); active.add(t); };
  // dx, dz: way the blow travels, f: its speed, w: style of fall
  function fell(t, dx, dz, f, w = FALL[0], lift = 0) {
    const s = st(t.h); s.stun = 0; s.kx = s.kz = s.spin = s.sway = 0; s.hot = Math.abs(w.f) > .3; s.t0 = undefined; s.dust = true; if (t.npc) t.npc.stunT = 0;
    const k = f * w.f, tip = w.tip || 0, roll = w.roll || 0; t.h.knock(dx * k, .5 + w.up + lift, dz * k, undefined, 1.4 + Math.random() * .9, { spin: [dz * tip + dx * roll, w.turn || 0, -dx * tip + dz * roll], stiff: w.stiff || 0 }); join(t);
  }
  // people nearby stop to watch, film or laugh
  function cheer(t) {
    if (player.inside) { for (const h of room()?.humans || []) if (h !== t.h && !h.down) h.talking = Math.max(h.talking || 0, 2.5); return; }
    const q = t.h.group.position; let said = false, yay = false;
    for (const n of G.people.list) {
      if (n === t.npc || !n.human.knock || n.human.down || n.behaviour === 'sit' || n.behaviour === 'chase' || n.stunT > 0 || n.fleeT > 0 || n.foe || Math.hypot(n.pos.x - q.x, n.pos.z - q.z) > 11) continue;
      n.reactT = 3.5 + Math.random() * 2; n.reactMode = deck('watch', ['phone', 'cheer', 'laugh', 'talk', 'cheer', 'phone', 'laugh']); n.reactAt = t.h;
      if (n.reactMode === 'cheer') { n.human.emote?.('surprise', 1); if (!yay) { yay = true; G.audio.crowd?.(n.pos); } }
      if (!said) { said = true; later.push([time + 2.1 + Math.random(), () => { if (!n.human.down) speak({ npc: n, h: n.human }, 'crowd', .9); }]); }
    }
  }
  function runOver(npc, vx, vz) {
    if (!npc.human.knock || npc.human.down) return false; const t = { h: npc.human, npc }, s = Math.hypot(vx, vz), w = deck('fall-ride', [FALL[0], FALL[3], FALL[2], FALL[6]]); free(t); npc.human.head.getWorldPosition(v);
    fell(t, vx / s, vz / s, s * .85, w, s * .16); pop('ride', v, true); G.audio.smack?.(1); api.shake = 1; buzz([40, 30, 60]); speak(t, 'ride', .3); cheer(t); return true;
  }
  function throwPlayer(vx, vy, vz) { contact = 0; queued = false; const s = Math.hypot(vx, vz) || 1; player.human.knock(vx, vy, vz, undefined, 1.3, { spin: [vz / s * 4, 0, -vx / s * 4] }); api.shake = 1.4; buzz([60, 40, 90]); G.ui.pop(deck('crash', ['CRASH LANDING!', 'CYCLE 1 - YOU 0!', 'NEWTON WINS!', 'BRAKE FAIL!', 'FLYING LESSON!']), v.copy(player.pos).setY(player.pos.y + 1.6), true); }
  // walking or running into someone
  function bump(n, vx, vz) {
    const s = st(n.human), sp = Math.hypot(vx, vz); if (time - s.bump < 1.1 || n.human.down || !n.human.knock) return; s.bump = time; const t = { h: n.human, npc: n }, dx = vx / (sp || 1), dz = vz / (sp || 1);
    if (sp < 3.4) { if (n.behaviour !== 'sit' && n.behaviour !== 'chase') { s.kx = dx * 1.1; s.kz = dz * 1.1; s.stun = n.stunT = .45; s.sway = s.spin = 0; n.human.flinch(dx, dz, .25); join(t); } return; }
    free(t); n.human.head.getWorldPosition(v); pop('bump', v); G.audio.thump?.(); G.audio.meme?.('arre', { chance: .5, every: 20 }); buzz(25); player.speed *= .35; player.human.flinch(-dx, -dz, .7);
    if (deck('bumpfall', [0, 1, 0, 0, 1])) { fell(t, dx, dz, 2.6, deck('fall', FALL)); cheer(t); } else { s.kx = dx * 2.6; s.kz = dz * 2.6; s.stun = n.stunT = .8; s.spin = deck('bumpspin', [0, 11, -11]); s.sway = 0; n.human.flinch(dx, dz, .8); join(t); } speak(t, 'bump', 1.2);
  }
  function mood(n) {
    if (n.behaviour === 'chase') return; const m = prof(n.id) ? deck('mood-prof', ['revenge', 'laugh', 'flee', 'talk']) : deck('mood', MOOD); api.last.mood = m; const t = { h: n.human, npc: n };
    if (m === 'flee') n.fleeT = 3.5; else if (m === 'revenge') { if (brawl.start(t, true)) speak(t, 'revenge', 1); } else { n.reactT = 4; n.reactAt = player.human; n.reactMode = m === 'film' ? 'phone' : m; speak(t, m === 'talk' ? 'prof' : m, 1); }
  }
  function falling(t, s) {
    const { h } = t, R = h.rag, q = h.group.position; s.was = true; h.shove(player.pos.x, player.pos.y, player.pos.z, .26); if (R.state !== 1) return; if (!player.inside) props?.sweep(R.mid.x, R.mid.z, .3, 0, 0, 1, R.mid.y - .4);
    if (s.dust && R.mid.y - (player.inside ? q.y : G.heightAt(R.mid.x, R.mid.z)) < .3) { s.dust = false; fx.puff(R.mid.x, R.mid.y - .15, R.mid.z, 9); fx.stars(h, 2.2); G.audio.knock?.(.9); }
    if (!s.hot) return; if (R.speed < 1.6) { s.t0 ??= time; if (time - s.t0 > .3) s.hot = false; return; }
    for (const o of crowd()) { if (o.h === h || o.h.down || !o.h.knock) continue; const g = o.h.group.position, dx = g.x - R.mid.x, dz = g.z - R.mid.z, d = Math.hypot(dx, dz); if (d < .55 && d > .01) { s.hot = false; free(o); fell(o, dx / d, dz / d, Math.min(3, R.speed * .8)); break; } }
  }
  function update(dt) {
    time += dt; brawl.update(dt); if (contact && time >= contact) land(); if (queued && !player.human.punching) punch(); if (player.human.down) contact = 0; for (let i = later.length - 1; i >= 0; i--) if (time >= later[i][0]) later.splice(i, 1)[0][1]();
    if (face !== null) { const e = wrap(face - player.heading); player.heading += e * Math.min(1, dt * 18); if (Math.abs(e) < .03 || time - last > .3) face = null; } api.lunge *= Math.exp(-dt * (time - last > .16 ? 27 : 7));
    if (api.back) { const k = Math.exp(-5 * dt); api.back[0] *= k; api.back[1] *= k; if (Math.hypot(...api.back) < .1) api.back = null; }
    for (const t of [...active]) {
      const { h, npc } = t, s = st(h), q = h.group.position; if (h.down) { h.stunned = false; falling(t, s); continue; } h.stunned = s.stun > dt;
      if (s.was) { s.was = false; active.delete(t); if (t.room) { h.x = q.x; h.z = q.z; } if (npc) { npc.heading = h.group.rotation.y; } if (!brawl.up(t) && npc) mood(npc); continue; }
      s.stun -= dt; const k = Math.exp(-dt * 4.2); s.kx *= k; s.kz *= k; const r = G.physics.resolve(q.x + s.kx * dt, q.z + s.kz * dt, .3); q.x = r.x; q.z = r.z; if (!player.inside) q.y = G.heightAt(q.x, q.z);
      if (s.spin) { h.group.rotation.y += s.spin * dt; s.spin *= Math.exp(-2.2 * dt); if (s.stun < .3) s.spin = 0; } else h.group.rotation.y += wrap(Math.atan2(player.pos.x - q.x, player.pos.z - q.z) - h.group.rotation.y) * Math.min(1, dt * 7);
      if (s.sway > 0) { s.sway -= dt; h.flinch(Math.cos(time * 7) * dt * 7, Math.sin(time * 7) * dt * 7, .55); } if (t.room) { h.x = q.x; h.z = q.z; } if (npc) npc.back = Math.hypot(s.kx, s.kz);
      if (s.stun <= 0) { active.delete(t); if (npc) { npc.back = 0; if (npc.behaviour !== 'chase' && !npc.foe && time - s.at < 2) npc.fleeT = 2.2; } }
    }
  }
  return Object.assign(api, { punch, update, runOver, throwPlayer, bump, FALL });
}
