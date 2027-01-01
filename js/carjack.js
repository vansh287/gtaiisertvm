// Pulling drivers out, slapstick version: walk to the door, drag, tumble, drive off. Every driver takes it differently.
import * as THREE from 'three';
import { SPEC } from './vehicles.js';
import { clamp, lerp } from './tex.js';

const SAY = {
  drag: ['Arre bhai bhai bhai! Meri gaadi! (My vehicle!)', 'Bhai kya kar raha hai tu! (What are you doing!)', 'Yeh kya tareeka hai! (What manners are these!)', 'Seatbelt toh kholne do! (Let me open the seatbelt!)'],
  coward: ['Lag gaye! Sab le lo! (I am done for! Take everything!)', 'Main toh kiraye pe hoon! (I am only renting!)'],
  hero: ['Ruk! Meri EMI abhi baaki hai! (Stop! My EMI is pending!)', 'Bahut tez ho rahe ho! (Getting too clever!)', 'Tu jaanta nahi mera mama kaun hai! (You do not know my uncle!)'],
  strict: ['Shanti se. Neeche utar. (Calmly. Get down.)', 'Maine 27 saal gaadi chalayi hai. Utro. (27 years I have driven. Out.)'],
  chill: ['Mauj karo bhai. (Enjoy yourself.) Petrol ke bees rupaye de dena. (Twenty for petrol.)', 'Le lo bhai, chaabi. Petrol ke liye bees rupaye de dena. (Take the keys. Twenty for petrol.)', 'Araam se chalana, clutch nazuk hai. (Drive gently, the clutch is delicate.)'],
  filmer: ['Ek number content! Reel viral hogi. (Top content! This will go viral.)', 'Bhai ek baar aur khincho, angle galat tha. (Pull me again, wrong angle.)'],
  snitch: ['Hello, security? Scam ho gaya! (I have been scammed!)'],
  joker: ['Wah! Full jugaad! Das mein se aath. (Eight out of ten.)', 'Le ja, brake vaise bhi nahi hai. (Take it, there are no brakes anyway.)']
};
const RIDERS = ['Bhaiya, meter se chaloge? (By the meter?)', 'Matlab kuch bhi! (Just anything goes!)', 'Yeh driver badal gaya kya? (Has the driver changed?)', 'Library pe rok dena. Kabhi bhi. (Drop me at the library. Whenever.)', 'AC nahi hai? Do star. (No AC? Two stars.)', 'Main kuch nahi dekha. Bas kiraya mat maangna. (I saw nothing. Just do not ask for fare.)', 'Thoda tez! Class 8:30 ki thi. (Faster! Class was at 8:30.)'];
const one = a => a[Math.random() * a.length | 0];

export function createCarjack(G, kit) {
  const P = G.player, drivers = new Map(), out = [], stolen = [];
  let far = null, dash = null, cand = null, job = null, seat = null, pax = null, paxT = 0, nearT = 0, petrol = false, bumpCool = 0;
  const doorM = new THREE.MeshStandardMaterial({ color: '#c9382e', roughness: .35 }), hinge = new THREE.Group(), door = new THREE.Mesh(new THREE.BoxGeometry(.06, .6, 1), doorM); door.position.z = -.5; hinge.add(door); hinge.visible = false; G.scene.add(hinge);

  // traffic cars keep an offset while they turn a corner; this is where one really is
  const pose = a => ({ x: a.x + a.ex, z: a.z + a.ez, h: a.h + a.eh });
  const at = (q, lx, lz) => ({ x: q.x + Math.cos(q.h) * lx + Math.sin(q.h) * lz, z: q.z - Math.sin(q.h) * lx + Math.cos(q.h) * lz });
  function gap(a) { const q = pose(a), dx = P.pos.x - q.x, dz = P.pos.z - q.z, f = dx * Math.sin(q.h) + dz * Math.cos(q.h), s = dx * Math.cos(q.h) - dz * Math.sin(q.h); return Math.hypot(Math.max(0, Math.abs(f) - a.D.L / 2), Math.max(0, Math.abs(s) - a.D.W / 2)); }

  function driverOf(a) { // a real person for this car, made when first needed
    let d = drivers.get(a); if (d && d.trait === a.trait && !d.gone) return d.actor;
    const id = a.kind === 'auto' ? 'auto' : Math.random() < .5 ? 'student_f' : 'student_m', actor = kit.cast(id, 700 + Math.random() * 9000 | 0);
    drivers.set(a, { actor, trait: a.trait }); return actor;
  }
  function unseat() { if (!seat) return; seat.a.real = false; seat.actor.group.removeFromParent(); seat = null; }
  function sitIn(a) {
    if (seat?.a === a) return; unseat(); const actor = driverOf(a), s = SPEC[a.kind].seat;
    a.m.userData.body.add(actor.group); actor.group.position.set(...s); actor.group.rotation.set(0, 0, 0); a.real = true; seat = { a, actor };
  }

  // ---------- the offer
  function find() {
    cand = null; if (job || P.inside || G.debug?.ride || P.human.down || kit.busy || !G.traffic) return;
    let best = 2.1; for (const a of G.traffic.list) { if (a.off || !a.m.visible || a.noDriver || a.speed > 3.5) continue; const d = gap(a); if (d < best) { best = d; cand = a; } }
    if (cand && G.debug.vehicles.some(v => Math.hypot(v.x - P.pos.x, v.z - P.pos.z) < 1.8)) cand = null;
  }
  // STEAL from a distance: the car brakes for you and you run to its door by yourself
  const REACH = 14, free = () => !(job || dash || P.inside || G.debug?.ride || P.human.down || kit.busy || !G.traffic || G.fun?.active || G.ring?.live);
  function spotFar() {
    far = null; if (cand) { far = cand.kind === 'bus' ? null : cand; return; } if (!free()) return;
    let best = REACH; for (const a of G.traffic.list) { if (a.off || !a.m.visible || a.noDriver || a.kind === 'bus') continue; const d = gap(a) + (Math.abs(Math.atan2(Math.sin(Math.atan2(a.x - P.pos.x, a.z - P.pos.z) - P.heading), Math.cos(Math.atan2(a.x - P.pos.x, a.z - P.pos.z) - P.heading))) > 1.9 ? 5 : 0); if (d < best && (d < 7 || G.physics.ray(P.pos.x, P.pos.z, a.x, a.z) >= .7)) { best = d; far = a; } }
  }
  function steal() {
    if (dash) { dash = null; return true; } if (cand) return take(); if (!far || !free()) return false;
    dash = { a: far, t: 0, x: P.pos.x, z: P.pos.z }; far.stun = Math.max(far.stun, 7); G.audio.horn(far.kind); G.ui.toast(one(['Ruk! Gaadi rok! (Stop the vehicle!)', 'Oye! Side mein laga! (Pull over!)', 'Bhaiya, ek minute! (One minute, brother!)'])); return true;
  }
  function sprint(dt) {
    const d = dash, a = d.a, m = G.ui.touch.move; d.t += dt;
    if (d.t > .4 && Math.hypot(m.x, m.y) > .6 || d.t > 5 || P.human.down || P.inside || G.debug.ride || a.off || a.noDriver) { dash = null; return; } // the stick takes over at any time
    a.stun = Math.max(a.stun, 2); if (gap(a) < 1.9) { dash = null; cand = a; take(); return; }
    const q = pose(a), s = Math.sign((d.x - q.x) * Math.cos(q.h) - (d.z - q.z) * Math.sin(q.h)) || 1, to = at(q, s * (a.D.W / 2 + .8), a.D.seat[2]), h = Math.atan2(to.x - d.x, to.z - d.z), r = G.physics.resolve(d.x + Math.sin(h) * 5.2 * dt, d.z + Math.cos(h) * 5.2 * dt, .35);
    d.x = r.x; d.z = r.z; P.heading = h; P.speed = 5.2; P.pos.set(d.x, G.heightAt(d.x, d.z), d.z); P.human.group.position.copy(P.pos); P.human.group.rotation.y = h;
  }
  const offer = () => !cand ? null : cand.kind === 'bus' ? { text: 'Ask for the bus', key: 'F', fn: take } : { text: 'Pull the driver out', key: 'F', fn: take };

  function take() {
    const a = cand; if (!a || job || a.off || !a.m.visible || gap(a) > 2.6) return false; cand = null;
    if (a.kind === 'bus') { a.stun = 2; kit.say('auto', 'Bus driver', 'Kehna kya chahte ho? (What are you saying?) Bus chahiye? Heavy licence, do saal ka experience, aur teen copy passport photo. Jao. (You want the bus? Licence, two years experience, three photos. Go.)', 6); kit.meme('arre'); G.audio.horn('jeep'); return true; }
    const s = SPEC[a.kind].seat, q = pose(a); a.held = true; sitIn(a);
    job = { a, t: 0, phase: 0, x0: P.pos.x, z0: P.pos.z, door: at(q, -(a.D.W / 2 + .5), a.D.seat[2]), seat: at(q, s[0], s[2]), q, actor: seat.actor, trait: a.trait };
    kit.modal(true); return true;
  }
  function cancel() {
    const j = job; job = null; hinge.visible = false; kit.modal(false); if (!j) return;
    if (j.phase < 2) { j.a.held = false; j.a.stun = 2; return; }
    eject(j, false); j.a.held = false; j.a.noDriver = true; j.back = true; // the driver picks himself up and takes the car back
  }
  function eject(j, tumble) {
    const a = j.a, actor = j.actor, o = at(j.q, -(a.D.W / 2 + .85), a.D.seat[2] - .1), side = at({ x: 0, z: 0, h: j.q.h }, -1, 0);
    if (seat?.a === a) seat = null; a.real = false; a.noDriver = true; G.scene.add(actor.group); actor.group.rotation.set(0, j.q.h - Math.PI / 2, 0); actor.group.position.set(o.x, G.heightAt(o.x, o.z), o.z); actor.setPose('idle', 0, .016); actor.group.updateMatrixWorld(true);
    if (tumble) { actor.knock(side.x * 3.4, 2.2, side.z * 3.4, undefined, 1.1, { spin: [side.z * 3, 1, -side.x * 3] }); kit.meme('boing'); }
    const e = { actor, trait: j.trait, a, state: 'up', t: 0, x: o.x, z: o.z, h: j.q.h - Math.PI / 2 }; out.push(e); drivers.delete(a); return e;
  }

  function finish(j) {
    const a = j.a, q = j.q, e = j.e; hinge.visible = false; kit.modal(false); job = null;
    const v = G.spawnVehicle(a.kind, q.x, q.z, q.h, a.color, false); v.stolen = v.checked = true; e.v = v; G.traffic.take(a); G.mount(v);
    stolen.push(v); while (stolen.length > 2) { const old = stolen.shift(); if (old !== G.debug.ride) remove(old); }
    if (a.kind === 'auto' || (a.kind === 'jeep' && Math.random() < .5)) { const actor = kit.cast(Math.random() < .5 ? 'student_f' : 'student_m', 900 + Math.random() * 9000 | 0); v.m.userData.body.add(actor.group); actor.group.position.set(...(a.kind === 'auto' ? [-.22, -.02, -.5] : [.36, .2, -.14])); actor.group.rotation.set(0, 0, 0); pax = { actor, v, trait: 'rider' }; paxT = 2.5; }
    G.emit('carjack', { kind: a.kind, v });
  }
  function remove(v) { const L = G.debug.vehicles, i = L.indexOf(v); if (i >= 0) L.splice(i, 1); G.scene.remove(v.m); if (pax?.v === v) pax = null; }

  function run(dt) {
    const j = job, a = j.a; j.t += dt;
    if (P.human.down || G.fight?.back || P.inside || G.debug.ride || a.off) { G.ui.toast('Interrupted! Rude.', 'bad'); return cancel(); }
    const side = j.q.h + Math.PI / 2, go = (x0, z0, x1, z1, k) => { P.pos.x = lerp(x0, x1, k); P.pos.z = lerp(z0, z1, k); P.pos.y = G.heightAt(P.pos.x, P.pos.z); P.human.group.position.copy(P.pos); P.human.group.rotation.y = P.heading; };
    P.heading = side;
    if (j.phase === 0) { P.speed = 1.8; go(j.x0, j.z0, j.door.x, j.door.z, Math.min(1, j.t / .4)); if (j.t >= .4) { j.phase = 1; if (a.kind !== 'auto') { doorM.color.set(a.color || '#c9382e'); hinge.visible = true; } kit.meme('whoosh'); } }
    else if (j.phase === 1) { P.speed = 0; go(j.door.x, j.door.z, j.door.x, j.door.z, 1); if (j.t >= .65) { j.phase = 2; P.human.punch?.('jab'); const chill = j.trait === 'chill'; if (!chill) { kit.say('auto', 'Driver', one(SAY.drag), 2.4); kit.meme(Math.random() < .5 ? 'arre' : 'scream'); } } }
    else if (j.phase === 2) { // out the driver comes
      const back = at(j.q, -(a.D.W / 2 + 1.25), a.D.seat[2] - .5); go(j.door.x, j.door.z, back.x, back.z, Math.min(1, (j.t - .65) / .2));
      if (j.t >= .9) { j.phase = 3; const chill = j.trait === 'chill'; j.e = eject(j, !chill); j.from = { x: P.pos.x, z: P.pos.z }; if (chill) kit.say('auto', 'Driver', one(SAY.chill), 4); else { kit.heat.crime('carjack', 1, { x: j.q.x, z: j.q.z, why: 'Carjacking, in broad daylight.' }); } } }
    else { P.speed = 1.6; go(j.from.x, j.from.z, j.seat.x, j.seat.z, clamp((j.t - 1.05) / .4, 0, 1)); if (j.t >= 1.5) finish(j); }
    if (hinge.visible) { const h = at(j.q, -(a.D.W / 2 + .02), a.D.seat[2] + .55); hinge.position.set(h.x, G.heightAt(j.q.x, j.q.z) + .85, h.z); hinge.rotation.y = j.q.h + 1.15 * clamp(Math.min((j.t - .4) / .2, (1.5 - j.t) / .2), 0, 1); }
  }

  // ---------- the people you left behind
  function walk(e, tx, tz, sp, dt) {
    const d = Math.hypot(tx - e.x, tz - e.z); if (d > .3) { e.h = Math.atan2(tx - e.x, tz - e.z); const q = G.physics.resolve(e.x + Math.sin(e.h) * sp * dt, e.z + Math.cos(e.h) * sp * dt, .35); e.x = q.x; e.z = q.z; } else sp = 0;
    e.actor.group.position.set(e.x, G.heightAt(e.x, e.z), e.z); e.actor.group.rotation.y = e.h; e.actor.setPose(sp > 2.4 ? 'run' : sp > .2 ? 'walk' : 'idle', sp, dt); return d;
  }
  function stand(e, mode, dt) { e.h = Math.atan2(P.pos.x - e.x, P.pos.z - e.z); e.actor.group.position.set(e.x, G.heightAt(e.x, e.z), e.z); e.actor.group.rotation.y = e.h; e.actor.setPose(mode, 0, dt); }
  const next = (e, s) => { e.state = s; e.t = 0; };
  function react(e) {
    const tr = e.trait, v = e.v;
    if (!v) { next(e, 'back'); return; } // you never got in: they want their car
    if (tr !== 'chill' && SAY[tr]) kit.say('auto', 'Driver', one(SAY[tr]), 3.4);
    if (tr === 'coward') { kit.meme('scream'); next(e, 'flee'); } else if (tr === 'hero') next(e, 'chase'); else if (tr === 'strict') next(e, 'yank'); else if (tr === 'filmer') { next(e, 'film'); kit.meme('laugh', { chance: .5 }); } else if (tr === 'snitch') next(e, 'call'); else if (tr === 'joker') { next(e, 'clap'); kit.meme('wah'); } else next(e, 'polite');
  }
  function think(e, dt) {
    e.t += dt; const A = e.actor, ride = G.debug.ride, v = e.v, pd = Math.hypot(P.pos.x - e.x, P.pos.z - e.z);
    if (A.down) { A.setPose('idle', 0, dt); const r = A.rag?.mid; if (r && A.rag.state === 1) { e.x = r.x; e.z = r.z; } else { e.x = A.group.position.x; e.z = A.group.position.z; } if (e.state === 'call') next(e, 'flee'); return true; }
    if (e.state === 'up') { stand(e, 'idle', dt); if (e.t > .3) react(e); return true; }
    if (e.state === 'flee' || e.state === 'leave') { const ux = (e.x - P.pos.x) / (pd || 1), uz = (e.z - P.pos.z) / (pd || 1); walk(e, e.x + ux * 5, e.z + uz * 5, e.state === 'flee' ? 3.8 : 1.4, dt); return e.t < 14 && (pd < 45 || kit.visible(e.x, e.z)); }
    if (e.state === 'film') { stand(e, 'phone', dt); if (e.t > 6) { G.ui.toast('Your carjacking has 12k views. The comments are about your haircut.'); next(e, 'leave'); } return true; }
    if (e.state === 'call') { stand(e, 'phone', dt); if (e.t > 4.5) { kit.heat.add(1, 'The driver phoned security.'); next(e, 'leave'); } return true; }
    if (e.state === 'clap') { stand(e, 'laugh', dt); if (e.t > 4) next(e, 'leave'); return true; }
    if (e.state === 'polite') { stand(e, 'talk', dt); if (e.t > 1.6 && !petrol && ride === v) { petrol = true; G.ui.choice('"Petrol ke liye bees rupaye?" (Twenty rupees for petrol?)', ['Give ₹20', '"Next week, pakka" (Next week, sure)']).then(i => { petrol = false; if (i === 0 && G.state.money >= 20) { G.state.money -= 20; G.ui.toast('He blesses your mileage. A robbery with a receipt.', 'good'); kit.meme('aww'); } else { G.ui.toast('He nods. He has heard "next week" from the fellowship office.'); kit.meme('sad'); } next(e, 'leave'); }); } return e.t < 20; }
    if (e.state === 'back') { const d = walk(e, e.a.x, e.a.z, 3.2, dt); if (d < 2.2 || e.t > 7) { e.a.noDriver = false; e.a.stun = 0; return false; } return true; }
    if (e.state === 'chase' || e.state === 'yank') {
      const d = v ? Math.hypot(v.x - e.x, v.z - e.z) : 99; if (ride !== v) { stand(e, 'talk', dt); if (e.t > 5) next(e, 'leave'); return true; }
      walk(e, v.x, v.z, 4.7, dt);
      if (e.state === 'chase' && d < 2.3 && Math.abs(v.speed) < 8) { next(e, 'hang'); kit.meme('gasp'); G.ui.toast('He is hanging on! Swerve, or go fast.', 'bad'); }
      else if (e.state === 'yank' && d < 2.2 && Math.abs(v.speed) < 3.5 && e.t > 1.4) { G.leaveVehicle(); const sx = -Math.cos(v.h), sz = Math.sin(v.h); G.fight.throwPlayer(sx * 3.6, 2.6, sz * 3.6); kit.meme('slip'); kit.say('auto', 'Driver', 'Meri seat, meri gaadi. (My seat, my vehicle.)', 3); next(e, 'driveoff'); A.group.visible = false; if (pax?.v === v) pax = null; }
      else if (e.t > 11 || d > 40) { kit.say('auto', 'Driver', 'Theek hai. Bus se jaunga. (Fine. I will take the bus.)', 3); next(e, 'leave'); }
      return true; }
    if (e.state === 'hang') {
      if (ride !== v) { next(e, 'chase'); return true; }
      const p = at({ x: v.x, z: v.z, h: v.h }, -(SPEC[v.kind].r + .25), -.2); e.x = p.x; e.z = p.z; e.h = v.h + Math.PI / 2; A.group.position.set(p.x, v.y + .18, p.z); A.group.rotation.y = e.h; A.setPose('run', 2.5, dt);
      v.speed = clamp(v.speed, -6, 9); e.sh = (e.sh || 0) + (Math.abs(v.steer) > .6 && Math.abs(v.speed) > 3 ? dt : 0) + (Math.abs(v.speed) > 7.5 ? dt * .6 : 0); if (e.t % 2.6 < dt) kit.say('auto', 'Driver', one(SAY.hero), 2.2);
      if (e.sh > .7 || e.t > 12) { A.knock(-Math.cos(v.h) * 3 + Math.sin(v.h) * v.speed * .4, 2, Math.sin(v.h) * 3 + Math.cos(v.h) * v.speed * .4, undefined, 1.6, { spin: [1, 3, 1] }); kit.meme('tata'); G.ui.toast('Tata, bye bye. He will remember your number plate.', 'good'); next(e, 'leave'); }
      return true; }
    if (e.state === 'driveoff') { v.x += Math.sin(v.h) * 7 * dt; v.z += Math.cos(v.h) * 7 * dt; v.m.position.set(v.x, G.heightAt(v.x, v.z), v.z); if (e.t > 3.5) { remove(v); return false; } return true; }
    return false;
  }

  // ---------- parked cars with alarms, crashes, passengers
  G.on('vehicle', ev => {
    const v = G.debug?.ride;
    if (!ev) { if (pax) { const p = pax, q = p.actor.group.getWorldPosition(new THREE.Vector3()); G.scene.add(p.actor.group); out.push({ actor: p.actor, trait: 'rider', state: 'leave', t: 8, x: q.x + 1, z: q.z, h: 0 }); kit.say('student_m', 'Passenger', 'Yahin utaar diya? Ek star. (Dropped me here? One star.)', 3); pax = null; } return; }
    if (v && v.own === false && !v.checked) { v.checked = true; if (SPEC[v.kind]?.car || v.kind === 'jeep' || v.kind === 'bike') { if (Math.random() < .4) { let n = 0; const beep = () => { if (n++ < 6) { G.audio.horn(v.kind); setTimeout(beep, 420); } }; beep(); kit.meme('alarm'); G.ui.toast('Car alarm! Somebody actually locked their vehicle.', 'bad'); kit.heat.crime('carjack', 1, { radius: 26, why: 'A parked vehicle complained.' }); } } }
  });
  G.on('swing', () => { for (const e of out) { if (e.actor.down || e.state === 'driveoff') continue; const dx = e.x - P.pos.x, dz = e.z - P.pos.z, d = Math.hypot(dx, dz); if (d < 1.7 && (dx * Math.sin(P.heading) + dz * Math.cos(P.heading)) > 0) { e.actor.knock(dx / d * 3, 2.4, dz / d * 3, undefined, 2); kit.meme('boom', { vol: .6 }); G.ui.pop('DHISHOOM!', e.actor.group.position.clone().setY(e.actor.group.position.y + 1.6), true); if (e.state !== 'hang') next(e, 'flee'); break; } } });

  function update(dt) {
    if (P.inside) { dash = far = null; G.ui.steal?.(''); unseat(); if (job) cancel(); return; }
    bumpCool -= dt; if (dash) sprint(dt); else find(); spotFar(); G.ui.steal?.(dash ? 'STOP' : far ? 'STEAL' : '');
    // a car the player is standing at stays put for a while and complains
    let sitter = null, sd = 10;
    if (!job && !G.debug.ride && G.traffic) for (const a of G.traffic.list) { if (a.off || !a.m.visible || a.noDriver || a.speed > 5) continue; const d = gap(a); if (d < 1.9 && nearT < 12 && !P.human.down) { a.stun = Math.max(a.stun, .25); nearT += dt; } if (d < sd && a.speed < 4 && a.kind !== 'bus') { sd = d; sitter = a; } }
    if (!sitter) nearT = Math.max(0, nearT - dt * 2);
    if (!job) { if (sitter) sitIn(sitter); else if (seat && (seat.a.off || gap(seat.a) > 14 || !seat.a.m.visible)) unseat(); }
    if (seat) seat.actor.setPose('ride', 0, dt);
    if (job) run(dt);
    for (let i = out.length - 1; i >= 0; i--) { const e = out[i]; if (!think(e, dt)) { e.actor.group.removeFromParent(); if (e.a?.noDriver && !e.a.off && !job) { e.a.noDriver = false; } out.splice(i, 1); } }
    if (pax) { pax.actor.setPose('sit', 0, dt); if (G.debug.ride === pax.v && (paxT -= dt) < 0) { paxT = 9 + Math.random() * 7; kit.say('student_f', 'Passenger', one(RIDERS), 3.6); } }
  }
  return {
    update, take, steal, get far() { return far; }, get offer() { return offer(); }, get busy() { return !!job; }, out, stolen,
    bumped(a, s) { if (s > 11 && bumpCool < 0) { bumpCool = 20; kit.heat.crime('crash', 1, { why: 'Dangerous driving.' }); } }
  };
}
