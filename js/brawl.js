// People who fight back: they guard, circle, step in, throw combinations, dodge, call friends, tire and give up. Also the player's health and block.
import { deck } from './lines.js';
const SK = { guard: { hp: 130, block: .5, wait: .8, dmg: 1.2, downs: 3, combo: 3 }, prof: { hp: 75, block: .34, wait: 1.35, dmg: .8, downs: 1, combo: 2 }, student: { hp: 90, block: .32, wait: 1.05, dmg: 1, downs: 2, combo: 3 }, soft: { hp: 60, block: .25, wait: 1.5, dmg: .75, downs: 1, combo: 2 } };
const DMG = { jab: 6, cross: 10, hook: 12, uppercut: 18 }, HURT = { jab: 8, cross: 13, hook: 15, uppercut: 23 };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export function createBrawl(G, K) { // K: helpers shared with combat.js
  const { player } = G, foes = [], later = [], nature = new WeakMap(); let time = 0, held = false, since = -9, wear = 0, calm = 9, ko = false, shown = '';
  const api = { hp: 100, foes, get blocking() { return held && !player.vehicle && !player.human.down; } };
  const idOf = t => t.npc?.id || t.room?.cast || '', find = h => foes.find(f => f.t.h === h), posOf = f => f.t.h.group.position;
  const kind = id => /^(guard|warden)$/.test(id) ? 'guard' : /^prof_/.test(id) ? 'prof' : /^(chechi|phd|topper|auto)$/.test(id) ? 'soft' : 'student';
  // most people stand their ground; the rest run
  const brave = t => { let b = nature.get(t.h); if (b === undefined) { const k = kind(idOf(t)); nature.set(t.h, b = k === 'guard' || Math.random() < (k === 'student' ? .82 : k === 'prof' ? .7 : .6)); } return b; };
  function start(t, force) {
    if (!t.h.punch || !t.h.actor || t.peer || find(t.h)) return find(t.h); if (t.npc?.behaviour === 'chase' || foes.length >= 3 || (!force && !brave(t))) return null; if (force) nature.set(t.h, true);
    const s = t.bout?.s || SK[kind(idOf(t))], f = { t, s, hp: s.hp, downs: 0, st: 'circle', tm: .25 + Math.random() * .4, side: Math.random() < .5 ? -1 : 1, left: 0, cover: 0, dodge: 0, lost: 0, vx: 0, vz: 0 }; foes.push(f);
    t.h.foe = f; if (t.npc) { t.npc.foe = f; t.npc.fleeT = t.npc.reactT = t.npc.talkT = 0; if (t.npc.behaviour === 'sit') t.npc.setBehaviour('idle'); } if (t.room) t.room.sit = false; if (foes.length === 1) friends(t); return f;
  }
  function stop(f, how) {
    const i = foes.indexOf(f); if (i >= 0) foes.splice(i, 1); const { h, npc } = f.t; h.foe = null; if (!npc) return; npc.foe = null; npc.heading = h.group.rotation.y;
    if (how === 'flee') npc.fleeT = 3.6; else if (how === 'laugh') { npc.reactT = 3.5; npc.reactMode = 'laugh'; npc.reactAt = player.human; }
  }
  // a friend or a guard close by may join in
  function friends(t) {
    if (!t.npc) return; let n = 0; for (const o of G.people.list) { if (n || o === t.npc || o.foe || !o.human.punch || o.human.down || o.fleeT > 0 || o.behaviour === 'chase') continue; const d = Math.hypot(o.pos.x - t.npc.pos.x, o.pos.z - t.npc.pos.z), g = kind(o.id); if (d > (g === 'guard' ? 13 : 6.5) || g === 'prof' || Math.random() > (g === 'guard' ? .85 : .4)) continue; n++;
      later.push([time + 1.3 + Math.random(), () => { if (foes.length && !o.human.down && start({ h: o.human, npc: o }, true)) K.speak({ h: o.human, npc: o }, 'join', .2); }]); }
  }
  // the player starts a punch: foes read it and cover up or step away
  api.read = t => { const f = t && find(t.h); if (!f || f.t.h.punching || f.st === 'swing') return; const p = f.s.block * (f.hp < f.s.hp * .3 ? .6 : 1), r = Math.random(); if (f.s.drip && r < p + .13) { if (r < p) f.cover = .55; } else if (r < p) { f.cover = .55 + Math.random() * .4; } else if (r < p + .13) { f.dodge = .24; f.side = Math.random() < .5 ? -1 : 1; } };
  api.guards = (t, k) => { const f = find(t.h); if (!f || f.cover <= 0) return null; if (k === 'uppercut') { f.cover = 0; return 'break'; } f.hp -= DMG[k] * .15; f.cover = Math.max(f.cover, .3); f.st = 'circle'; f.tm = Math.min(f.tm, .18 + Math.random() * .25); if (f.s.counter) { f.st = 'close'; f.tm = 1; f.left = 2; f.cover = 0; } if (Math.random() < .3) K.speak(t, 'block', 3); return 'block'; };
  api.hit = (t, k) => { const f = find(t.h) || start(t); if (!f) return null; f.hp -= DMG[k]; f.cover = 0; let armor = t.bout && f.st === 'swing' && Math.random() > f.s.grit * .5; if (t.bout && !armor && !f.s.drip && (f.taken = (f.taken || 0) + 1) >= f.s.brk) { f.taken = 0; armor = true; f.st = 'swing'; f.tm = 0; f.left = 1 + (Math.random() * f.s.combo | 0); G.ui.pop('ENOUGH!', player.human.head.getWorldPosition(K.v)); } if (t.bout) t.bout.armor = armor; if (!armor) { f.st = 'circle'; f.tm = (.3 + Math.random() * .5) * (f.s.grit ?? 1); } if (f.hp <= 0 && !f.t.h.down) return 'out'; return f; };
  api.down = t => { const f = find(t.h); if (f) { f.downs++; f.st = 'circle'; } };
  // back on their feet: carry on or give up
  api.up = t => { const f = find(t.h); if (!f) return false; if (f.hp <= 0 || f.downs >= f.s.downs) { K.speak(t, 'giveup', .3); stop(f, 'flee'); return true; } f.hp = Math.max(f.hp, f.s.hp * .4); f.tm = .5; K.speak(t, 'revenge', .8); return true; };
  // a blow lands on the player. Returns 'parry', 'block' or 'hit'
  api.hurt = (k, dx, dz, dmg = HURT[k] || 9) => {
    const me = player.human; if (me.down || player.vehicle) return null; if (G.ring?.dodging) { G.ui.pop('DODGED!', me.head.getWorldPosition(K.v)); return 'miss'; } calm = 0; const front = Math.abs(wrap(Math.atan2(-dx, -dz) - player.heading)) < 1.5; me.head.getWorldPosition(K.v);
    if (api.blocking && front) {
      if (time - since < .28) { K.pop('parry', K.v, true); G.audio.meme?.('bas', { chance: .5, every: 25 }); K.fx.stars(me, .5); G.audio.knock?.(1); K.api.stop = .07; return 'parry'; }
      wear += dmg; if (wear < 62) { api.hp -= dmg * .1; me.flinch(dx, dz, .22); K.api.back = [dx * 1.5, dz * 1.5]; K.pop('block', K.v); G.audio.knock?.(.7); K.api.shake = Math.max(K.api.shake, .25); K.buzz(12); return 'block'; }
      wear = 0; held = false; K.pop('broken', K.v, true);
    }
    api.hp -= dmg; G.audio.smack?.(.8); K.api.stop = .05; K.api.shake = .9; K.buzz(45); if (api.hp <= 0) { api.hp = 0; ko = !G.ring?.live; K.fall(dx, dz, true); G.ring?.lost(); return 'hit'; }
    if (k === 'uppercut' && api.hp < 45) { K.fall(dx, dz); return 'hit'; } K.pop('me', K.v); me.flinch(dx, dz, k === 'jab' ? .5 : .9, k === 'hook' ? -.8 : .3); K.api.back = [dx * 2.2, dz * 2.2]; return 'hit';
  };
  function swing(f) {
    const { h, npc } = f.t, last = f.left <= 1, k = f.s.kinds ? f.s.kinds[0] : last && Math.random() < .35 ? 'uppercut' : deck('foe-punch', ['jab', 'jab', 'cross', 'hook', 'cross']), at = player.human.head.getWorldPosition(K.v.clone()), m = h.punch(k, at); if (!m) return; f.left--; f.tm = m.d * .72; G.audio.swing?.();
    later.push([time + m.c, () => {
      const q = posOf(f), dx = player.pos.x - q.x, dz = player.pos.z - q.z, d = Math.hypot(dx, dz) || 1; if (h.down || !h.foe || player.human.down || d > (f.s.reach || 1.38) || Math.abs(wrap(Math.atan2(dx, dz) - h.group.rotation.y)) > .9) return;
      const r = api.hurt(k, dx / d, dz / d, HURT[k] * f.s.dmg); if (r === 'parry') { K.stagger(f.t, -dx / d, -dz / d); f.left = 0; f.tm = .5; f.st = 'circle'; } else if (r === 'hit' && ko) { K.speak(f.t, 'win', .1); }
    }]);
  }
  api.block = on => { if (on && !held) since = time; held = on; };
  function move(f, fwd, side, dt) { // steps relative to where the foe faces, never through walls, the player or each other
    const { h, npc, room } = f.t, q = posOf(f), a = h.group.rotation.y, e = Math.min(1, dt * 9); f.vx += (Math.sin(a) * fwd + Math.cos(a) * side - f.vx) * e; f.vz += (Math.cos(a) * fwd - Math.sin(a) * side - f.vz) * e; let x = q.x + f.vx * dt, z = q.z + f.vz * dt;
    for (const [ox, oz] of [[player.pos.x, player.pos.z], ...foes.filter(o => o !== f).map(o => [posOf(o).x, posOf(o).z])]) { const ex = x - ox, ez = z - oz, l = Math.hypot(ex, ez) || .01, m = .74; if (l < m) { x = ox + ex / l * m; z = oz + ez / l * m; } }
    const r = G.physics.resolve(x, z, .3); q.x = r.x; q.z = r.z; if (npc || f.t.bout) q.y = G.heightAt(q.x, q.z); if (room) { room.x = q.x; room.z = q.z; } const v = Math.hypot(f.vx, f.vz); h.group.userData.near = true; h.look(0); h.setPose(v > 3.4 ? 'run' : v > .15 ? 'walk' : 'idle', fwd < -.2 ? -v : v, dt);
  }
  api.update = dt => {
    time += dt; calm += dt; wear = Math.max(0, wear - dt * 14); const me = player.human; if (api.blocking) { me.cover?.(.2); if (Math.abs(player.speed) < .6) { let b = null, bd = 3.2; for (const o of [...foes.map(posOf), ...(G.net?.targets() || []).map(t => t.h.group.position)]) { const d = Math.hypot(o.x - player.pos.x, o.z - player.pos.z); if (d < bd) { bd = d; b = o; } } if (b) player.heading += wrap(Math.atan2(b.x - player.pos.x, b.z - player.pos.z) - player.heading) * Math.min(1, dt * 10); } } if (calm > 4 && !me.down && !G.ring?.live) api.hp = Math.min(100, api.hp + dt * 10);
    for (let i = later.length - 1; i >= 0; i--) if (time >= later[i][0]) later.splice(i, 1)[0][1]();
    if (ko && !me.down) { ko = false; api.hp = 55; calm = 0; for (const f of [...foes]) stop(f, 'laugh'); G.ui.toast(deck('ko', ['You lost. The health centre gave you one paracetamol.', 'Knocked out. Attendance for this fight: marked.', 'Defeated. Your batch group already has the video.', 'You lost on points, and on your face.']), 'bad'); }
    let busy = foes.filter(f => f.st === 'close' || f.st === 'swing').length;
    for (const f of [...foes]) {
      const { h, npc, room } = f.t, q = posOf(f); if (f.t.bout ? player.inside : npc ? player.inside || !G.people.list.includes(npc) : !player.inside || !h.group.visible) { stop(f); continue; } if (h.down && Math.hypot(player.pos.x - q.x, player.pos.z - q.z) > 18) { stop(f); continue; } if (h.down || h.stunned || npc?.stunT > 0) { f.vx = f.vz = 0; if (f.st !== 'circle') f.st = 'circle'; continue; }
      const dx = player.pos.x - q.x, dz = player.pos.z - q.z, d = Math.hypot(dx, dz) || .01; f.lost = player.vehicle || d > 15 ? f.lost + dt : 0; if (f.lost > 2.5) { K.speak(f.t, 'laugh', 1); stop(f, 'laugh'); continue; }
      h.group.rotation.y += wrap(Math.atan2(dx, dz) - h.group.rotation.y) * Math.min(1, dt * 8); f.tm -= dt; f.cover -= dt;
      if (me.down) { if (f.st !== 'wait') { f.st = 'wait'; f.tm = 1; if (!ko) K.speak(f.t, 'taunt', 2); } move(f, d < 1.6 ? -1 : 0, 0, dt); continue; } if (f.st === 'wait') { f.st = 'circle'; f.tm = 1; }
      h.onGuard(.5); if (f.cover > 0) h.cover?.(.15); if (f.dodge > 0) { f.dodge -= dt; move(f, -3.4, f.side * 2.4, dt); continue; } const tired = f.hp < f.s.hp * .35 ? .75 : 1;
      if (d > 3.1 && f.st !== 'swing') { move(f, 4.4, 0, dt); f.st = 'circle'; f.tm = Math.min(f.tm, .4); continue; }
      if (f.st === 'circle') { if (Math.random() < dt * .5) f.side *= -1; if (f.tm <= 0 && f.cover <= 0 && busy < (foes.length > 2 ? 2 : 1)) { f.st = 'close'; f.tm = 1.3; f.left = 1 + (Math.random() * f.s.combo | 0); busy++; } else if (Math.random() < dt * .06) K.speak(f.t, 'taunt', 5); move(f, clamp((d - (f.s.gap || 1.65)) * 2.2, -1.2, 1.4) * tired, f.side * .7 * tired, dt); }
      else if (f.st === 'close') { if (d < (f.s.near || 1.06)) { f.st = 'swing'; f.tm = 0; } else if (f.tm <= 0) { f.st = 'circle'; f.tm = .6; } move(f, d < 1 ? 0 : 2.7 * tired, 0, dt); }
      else if (f.st === 'swing') { if (f.tm <= 0) { if (f.left > 0 && d < (f.s.near || 1.06) + .39) swing(f); else { f.st = 'back'; f.tm = .4; } } move(f, d > (f.s.near || 1.06) - .08 ? 1.5 : 0, 0, dt); }
      else { if (f.tm <= 0) { f.st = 'circle'; f.tm = f.s.wait * (.55 + Math.random() * 1.1) / tired; } move(f, -1.5, f.side * .5, dt); }
    }
    const f = foes.length ? foes.reduce((a, b) => Math.hypot(posOf(a).x - player.pos.x, posOf(a).z - player.pos.z) < Math.hypot(posOf(b).x - player.pos.x, posOf(b).z - player.pos.z) ? a : b) : null, key = `${Math.ceil(api.hp)}|${f ? Math.ceil(f.hp) + K.name(f.t) + foes.length : ''}`; if (key !== shown) { shown = key; G.ui.fight?.(api.hp, f && { name: K.name(f.t), hp: Math.max(0, f.hp / f.s.hp * 100), more: foes.length - 1 }); }
  };
  api.start = start; api.clear = () => { for (const f of [...foes]) stop(f); }; G.on('enter', api.clear); G.on('exit', api.clear);
  return api;
}
