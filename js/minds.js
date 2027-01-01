// What goes on inside people: a name and a nature, a small day by the campus clock, a memory of what you did to them,
// and what each sort does when trouble starts. people.js moves everyone; this decides for those with something on their mind.
import { TRAIT, SIT, MEME, ANNAN, NAMES, LINES, deck, caption } from './lines.js';

const TRAITS = ['coward', 'hero', 'filmer', 'snitch', 'chill', 'joker', 'strict'], calm = ['chill', 'hero', 'strict'];
const NATURE = { guard: ['hero'], warden: ['strict'], prof: ['strict', 'chill', 'strict'], cook: ['strict'], uncle: ['chill'], clerk: ['snitch'], banker: ['snitch'], cleaner: ['chill'], shopkeeper: ['joker'], annan: ['hero'], topper: ['snitch'], senior: ['chill'], roomie: ['joker'], auto: ['joker'], chechi: ['hero'], phd: ['filmer'] };
const NM = 'Arjun Nikhil Rahul Akshay Sreejith Kiran Rohan Ananthu Vivek Farhan Jithin Aditya Kabir Manav Harsh Ishaan Pranav Tejas Naveen Sahil Aniket Dev Varun Yash Rithik Gokul Adil Joel Neeraj Siddharth Aman Deepak Hari Imran Kartik Mihir Nakul Omkar Parth Rishi'.split(' ');
const NF = 'Meera Anjana Sneha Fathima Divya Riya Gouri Nandana Ishita Lakshmi Aparna Tara Kavya Pooja Neha Aisha Swathi Devika Ritika Shreya Anu Bhavna Charu Diya Esha Hema Isha Janaki Keerthi Lavanya Malavika Nisha Oviya Pallavi Roshni Sanya'.split(' ');
const DETAIL = ['4th attempt at Quantum', '74.9 percent attendance', 'owns one clean shirt', 'Maggi sommelier', 'allergic to 8:30 classes', 'president of the nap club', 'has a spreadsheet for laundry', 'lost three umbrellas this week', 'mails profs at 2 a.m.', 'CGPA: do not ask', 'leech survivor', 'never returns chargers', 'thinks MATLAB is a personality', 'still writing Lab 2', 'brings own pickle to the mess', 'asks doubts at 4:59', 'plans Ponmudi, never goes', 'mess committee rebel', 'knows every WiFi corner', 'cites Wikipedia boldly', 'has 40 tabs of one paper', 'borrowed your bucket', 'debugged nine hours: one typo', 'wears slippers to vivas', 'treasurer of nothing', 'knows one song on guitar', 'studies only in panic', 'hoards mess tokens', 'walks fast, arrives late', 'gym status: registered', 'reads the syllabus for fun', 'keeps a monkey diary', 'retired proxy artist', 'photocopy shop VIP', 'has never seen sunrise', 'naming a lab mouse', 'sleeps with shoes ready', 'speaks fluent LaTeX', 'lost a fight with a printer', 'saving up for a second bucket', 'owes the canteen 40 rupees', 'quotes the rulebook', 'hiding from the lab partner', 'drank six chais today', 'believes in grace marks', 'one slide from graduating', 'collects unread textbooks', 'won a quiz in 2023, mentions it', 'charges phone in the library', 'calls every bird a drongo', 'fears group projects', 'sings in the corridor', 'has a lucky pen', 'attends talks for the snacks', 'writes poetry about sambar', 'top score in Minesweeper', 'lives on bread and hope', 'alarm set in five languages', 'borrows notes, loses notes', 'types with two fingers'];
const STAFF = { cook: ['Mess cook', 'remembers who wasted rice'], cleaner: ['Campus cleaner', 'has seen everything'], shopkeeper: ['Shopkeeper', 'never has change'], clerk: ['Office clerk', 'on lunch since morning'], banker: ['Bank manager', 'server is down'], uncle: ['Tea stall', 'runs on credit and gossip'], annan: ['Full time hero', 'enters in slow motion'], guard: ['Security', 'knows your in-time'], warden: ['Warden', 'hears kettles through walls'], chechi: ['Canteen', 'extra chutney if polite'], phd: ['PhD, year 6', 'thesis due since forever'], topper: ['Topper', 'asks for extra homework'], senior: ['8th year', 'older than the buildings'], roomie: ['Your roommate', 'wearing your shirt'], auto: ['Auto driver', 'meter is decorative'], prof: ['Professor', 'grades in red'] };
const YEAR = ['BS-MS year 1', 'BS-MS year 2', 'BS-MS year 3', 'BS-MS year 4', 'BS-MS year 5', 'Int. PhD year 2', 'PhD year 3', 'PhD year 5'], MOOD = ['cheerful', 'sleepy', 'stressed', 'hungry', 'bored', 'smug', 'nervous', 'zen', 'grumpy'];
const FOOD = ['cdh1', 'cdh2', 'icafe', 'jcafe', 'thattukada'], GROUNDS = ['stadium', 'football', 'basketball', 'tennis', 'futsal'];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + Math.random() * (b - a);

export function createMinds(G, K) {
  const { list, moveTo, height, blocked } = K, counts = { m: 0, f: 0, any: 0, detail: 0 }, queues = {}, gangs = [];
  let said = 0, asideAt = 0, hooked = false, wasRain = false;
  const kindOf = id => /^prof_/.test(id) ? 'prof' : id;
  const slot = () => { const m = ((G.state.clock % 1440) + 1440) % 1440; return m < 330 || m >= 1290 ? 'night' : m < 450 ? 'dawn' : m < 750 ? 'class' : m < 840 || (m >= 1140 && m < 1290) ? 'meal' : m < 990 ? 'class' : m < 1050 ? 'tea' : 'evening'; };

  // ---- who they are
  function born(n, seed) {
    if (n.id === 'monkey') { n.name = 'Macaque'; return; }
    const k = kindOf(n.id), student = /^student/.test(n.id), h = n.human;
    const pool = NATURE[k] || (h.model === 'Female_Adult_06' ? calm : null);
    n.trait = pool ? pool[seed % pool.length] : TRAITS[(counts.any++ * 3) % TRAITS.length];
    if (student) { n.name = h.fem ? NF[counts.f++ % NF.length] : NM[counts.m++ % NM.length]; n.job = YEAR[(seed * 5) % YEAR.length]; n.detail = DETAIL[(counts.detail++ * 7) % DETAIL.length]; }
    else { n.name = NAMES[n.id] || n.id; const s = STAFF[k]; n.job = s?.[0] || ''; n.detail = s?.[1] || ''; }
    n.seed = seed; n.mood = MOOD[(seed * 7) % MOOD.length]; n.mem = { helped: 0, punched: 0, robbed: 0, last: null };
    n.brolly = seed % 3 === 0; n.jogger = seed % 4 === 1; n.sleeper = seed % 4 === 2; n.scroller = seed % 5 === 3;
    n.home = { x: n.pos.x, z: n.pos.z, h: n.heading };
  }
  const gang = members => { if (members.length > 1) gangs.push({ m: members, i: 0, t: rnd(1, 4), laugh: false }); for (const n of members) n.gang = gangs[gangs.length - 1]; };
  function forget(n) { for (const q of Object.values(queues)) { const i = q.indexOf(n); if (i >= 0) q.splice(i, 1); } if (n.gang) { const i = n.gang.m.indexOf(n); if (i >= 0) n.gang.m.splice(i, 1); } }
  function remember(n, what) { if (!n?.mem || !(what in n.mem)) return; n.mem[what]++; n.mem.last = what; if (n.human.asleep) wake(n); }

  // ---- talking
  function lineFor(n) {
    const pick = (key, pool) => deck('m-' + key, pool), r = Math.random(), T = TRAIT[n.trait], s = slot();
    if (n.human.asleep) return pick('sleep', SIT.sleep);
    if (n.id === 'annan') return G.state.rain && r < .5 ? pick('an-rain', ANNAN.rain) : pick('annan', ANNAN.talk);
    const was = n.mem.last;
    if (was) return was !== 'helped' && r < .4 ? pick('me-' + (was === 'robbed' ? 'robbery' : 'punched'), MEME[was === 'robbed' ? 'robbery' : 'punched']) : pick(was, SIT[was]);
    if (G.state.rain && r < .6) return r < .3 ? pick('me-rain', MEME.rain) : pick('rain', SIT.rain);
    if (n.queued) return r < .65 ? pick('queue', SIT.queue) : pick('me-mess', MEME.mess);
    if (n.id === 'cook') return r < .75 ? pick('cook', SIT.cook) : pick('me-mess', MEME.mess);
    if (n.id === 'cleaner') return pick('sweep', SIT.sweep);
    if (/^(clerk|banker|shopkeeper)$/.test(n.id)) return r < .7 ? pick('staff', SIT.staff) : pick('hi-' + n.trait, T.hi);
    if (n.jog) return pick('jog', SIT.jog);
    const named = !/^student|^uncle/.test(n.id) && LINES[n.id];
    if (named) return r < .65 ? pick('id-' + n.id, named) : pick('hi-' + n.trait, T.hi);
    const held = n.human.carrying;
    if ((held === 'cup' || held === 'sip') && r < .5) return pick('tea', SIT.tea);
    if (held === 'phone' && r < .5) return pick('phone', SIT.phone);
    if (r < .18 && (G.fun?.active || GROUNDS.some(id => { const p = G.places[id]; return p && Math.hypot(p.x - n.pos.x, p.z - n.pos.z) < 60; }))) return pick('me-sports', MEME.sports);
    if (r < .26 && (s === 'class' || n.mood === 'stressed')) return pick('me-exam', MEME.exam);
    if (r < .34 && (s === 'meal' || n.mood === 'hungry')) return pick('me-mess', MEME.mess);
    return r < .7 ? pick('hi-' + n.trait, T.hi) : pick('talk-' + n.id, LINES[n.id] || LINES.student_m);
  }
  function greet(n) {
    if (n.id === 'monkey') return deck('talk-monkey', LINES.monkey);
    if (n.human.down) { remember(n, 'helped'); return deck('m-helpUp', SIT.helpUp); }
    return lineFor(n);
  }
  // a short cry or remark nobody asked for
  function speak(n, raw, force) {
    const now = performance.now(); if (!force && now - said < 2600) return false; said = now; const text = caption(raw);
    n.human.spoke = now; n.talkT = Math.max(n.talkT, 2.2); G.audio?.say?.(n.id, raw); G.ui?.subtitle?.(n.name, text, 2.6 + text.length * .025); return true;
  }
  const prompt = n => n.human.down ? 'Help up ' + n.name : 'Talk to ' + n.name + (n.detail ? ', ' + n.detail : '');

  // ---- getting about
  const out = { mode: 'idle', speed: 0, face: null, moved: false, tempo: 1 };
  const say = (mode, face = null, speed = 0, moved = false, tempo = 1) => { out.mode = mode; out.face = face; out.speed = speed; out.moved = moved; out.tempo = tempo; return out; };
  const toward = (n, x, z) => Math.atan2(x - n.pos.x, z - n.pos.z);
  // walk or run to a spot; true once there (or when the way is shut for a while)
  function go(n, x, z, speed, dt, tempo = 1, near = .3) {
    const dx = x - n.pos.x, dz = z - n.pos.z, d = Math.hypot(dx, dz); if (d < near) { n.stuck = 0; return true; }
    const step = Math.min(d, speed * tempo * dt), px = n.pos.x, pz = n.pos.z; moveTo(n, px + dx / d * step, pz + dz / d * step);
    n.stuck = Math.hypot(n.pos.x - px, n.pos.z - pz) < step * .3 ? (n.stuck || 0) + dt : 0; if (n.stuck > 1.5) { n.stuck = 0; return true; }
    say(speed > 2.4 ? 'run' : 'walk', Math.atan2(dx, dz), speed, true, tempo); return false;
  }
  const hold = (n, what) => n.human.carry?.(n.behaviour === 'sit' ? null : what);
  const doze = n => { if (n.behaviour !== 'sit') { n.setBehaviour('sit'); n.dozed = true; } n.human.asleep = true; n.human.carry?.(null); };
  const wake = n => { n.human.asleep = false; if (n.dozed) { n.dozed = false; n.setBehaviour('idle'); } n.human.wake?.(); };
  // nobody walks about with a bench through their legs: get up first, and sit down again once back
  const stand = n => { if (n.behaviour !== 'sit') return; n.home = { x: n.pos.x, z: n.pos.z, h: n.heading }; n.sat = { bench: !!n.bench?.visible }; n.setBehaviour('idle'); };
  const sitBack = n => { if (!n.sat) return; n.setBehaviour('sit'); if (!n.sat.bench && n.bench) n.bench.visible = false; n.sat = null; };
  // under the porch of the nearest building
  function cover(n) {
    let best = null, bd = 45; for (const p of Object.values(G.places)) { const D = p.door; if (!D) continue; const s = (n.seed % 7 - 3) * .55, x = D.x + D.nx * 1.5 + D.dx * s, z = D.z + D.nz * 1.5 + D.dz * s, d = Math.hypot(x - n.pos.x, z - n.pos.z); if (d < bd && !blocked(x, z, .3)) { bd = d; best = { x, z, h: Math.atan2(D.nx, D.nz) }; } }
    return best;
  }
  function leaveQueue(n) { const q = queues[n.place]; if (q) { const i = q.indexOf(n); if (i >= 0) q.splice(i, 1); } n.queued = false; n.goHome = true; }

  // ---- trouble
  const byPos = a => a.by?.pos || a.by?.group?.position || G.player.pos, isPlayer = a => !a.by || a.by === 'player' || a.by === G.player || a.by === G.player.human;
  function shove(n, a) {
    const q = byPos(a), dx = q.x - n.pos.x, dz = q.z - n.pos.z, d = Math.hypot(dx, dz) || 1, P = G.player, me = P.human;
    n.human.reach?.({ x: q.x - dx / d * .25, y: q.y + 1.35, z: q.z - dz / d * .25 }, .6);
    if (!isPlayer(a) || P.vehicle || P.inside || me.down) return;
    const x = P.pos.x + dx / d * .7, z = P.pos.z + dz / d * .7; if (!blocked(x, z, .3)) { P.pos.x = x; P.pos.z = z; me.group.position.x = x; me.group.position.z = z; } me.flinch?.(dx / d, dz / d, .7);
  }
  const report = n => G.emit('reported', { npc: n, kind: n.alarm.kind });
  function finish(n) { n.alarm = null; hold(n, null); if (n.behaviour !== 'wander') n.goHome = true; }
  function react(n, dt, d) {
    const a = n.alarm, q = byPos(a), at = a.seen ? toward(n, q.x, q.z) : toward(n, a.x, a.z); a.t += dt;
    if (a.t < a.delay) return say('idle', at);
    const t = a.t - a.delay, first = !a.stage; if (first) { a.stage = 1; if (a.voice) speak(n, n.id === 'annan' ? deck('an-join', ANNAN.join) : Math.random() < .55 ? deck('me-' + a.kind, MEME[a.kind] || MEME.fight) : deck('see-' + n.trait, TRAIT[n.trait].see), true); }
    const dist = Math.hypot(q.x - n.pos.x, q.z - n.pos.z);
    if (n.id === 'annan') {   // swaggers in, shoves, leaves without a backward look
      if (a.stage === 1) { if (first) G.audio?.meme?.('hero', { at: { x: n.pos.x, z: n.pos.z } }); if (dist < 1.5) { shove(n, a); a.stage = 2; a.mark = t; } else if (t > 5) a.stage = 2, a.mark = t; else if (!go(n, q.x, q.z, 2.1, dt, .8, 1.4)) return out; return say('idle', at); }
      if (a.stage === 2) { if (t - a.mark > 1.2) { a.stage = 3; a.mark = t; speak(n, deck('an-leave', ANNAN.leave), true); } return say('idle', at); }
      const ax = n.pos.x - q.x, az = n.pos.z - q.z, l = Math.hypot(ax, az) || 1; if (t - a.mark > 4.5) finish(n); else if (!go(n, n.pos.x + ax / l * 3, n.pos.z + az / l * 3, 1.1, dt, .6)) return out; return say('idle');
    }
    const trait = a.scared ? 'coward' : n.trait;
    if (trait === 'coward') {
      if (t > 5.5) { finish(n); return say('idle', at); }
      const ax = n.pos.x - a.x, az = n.pos.z - a.z, l = Math.hypot(ax, az) || 1; if (first) n.human.emote('surprise', 3);
      if (!go(n, n.pos.x + ax / l * 4 + az / l * (n.seed % 3 - 1), n.pos.z + az / l * 4 - ax / l * (n.seed % 3 - 1), 4.4, dt)) return out; return say('idle', at);
    }
    if (trait === 'hero') {
      if (first) n.human.emote('angry', 6);
      if (t > 6.5 || a.shoves >= 2) { finish(n); return say('idle', at); }
      if (dist > 1.2) { if (go(n, q.x, q.z, 4.6, dt, 1, 1.15)) return say('idle', at); return out; }
      if ((a.next || 0) <= t) { shove(n, a); a.shoves = (a.shoves || 0) + 1; a.next = t + 1.3; }
      return say('talk', at);
    }
    if (trait === 'filmer') {
      if (t > 10) { finish(n); return say('idle', at); }
      hold(n, 'film');
      if (dist > 6.5) { if (!go(n, q.x, q.z, dist > 12 ? 3 : 1.4, dt, 1, 5.5)) return out; } else if (dist < 3) { const ax = n.pos.x - q.x, az = n.pos.z - q.z; if (!go(n, n.pos.x + ax, n.pos.z + az, 1.1, dt)) { out.face = at; out.speed = -1.1; return out; } }
      return say('idle', toward(n, q.x, q.z));
    }
    if (trait === 'snitch') {
      if (dist < 1.7 && isPlayer(a) && t > .8) { speak(n, deck('see-coward', TRAIT.coward.see), true); n.human.emote('surprise', 1); a.scared = true; a.t = a.delay; a.stage = 0; a.voice = false; hold(n, null); return say('idle', at); }
      hold(n, 'call'); if (a.stage === 1 && t > 1.4) { a.stage = 2; speak(n, deck('call', SIT.call), true); }
      if (t > 4.2) { report(n); finish(n); }
      return say('talk', at);
    }
    if (trait === 'strict') {
      if (a.stage === 1) { if (dist > 2.6 && t < 2.5) { if (!go(n, q.x, q.z, 2.2, dt, 1, 2.4)) return out; } a.stage = 2; a.mark = t; if (dist < 7) speak(n, deck('see-strict', TRAIT.strict.see), true); }
      if (a.stage === 2) { if (t - a.mark < 2) return say('talk', at); a.stage = 3; a.mark = t; speak(n, deck('call', SIT.call)); }
      hold(n, 'call'); if (t - a.mark > 3.5) { report(n); finish(n); } return say('talk', at);
    }
    if (trait === 'joker') {
      if (t > 7) { finish(n); return say('idle', at); }
      if (a.stage === 1 && t > 3 && a.voice) { a.stage = 2; speak(n, deck('see-joker', TRAIT.joker.see)); }
      return say('laugh', at);
    }
    if (t > 9) { finish(n); return say('idle', at); }   // chill: tea and a good view
    hold(n, t % 3.4 > 2.2 ? 'sip' : 'cup'); return say('idle', at);
  }
  // everyone who sees it. `only` limits it to some natures. Returns how many took notice.
  function alarm(x, z, radius = 14, kind = 'fight', by, only) {
    const W = [];
    for (const n of list) {
      if (!n.trait || n.human.down || n.stunT > 0 || n.foe || !n.human.group.visible) continue;
      const d = Math.hypot(n.pos.x - x, n.pos.z - z), hero = n.id === 'annan'; if (d > (hero ? radius * 1.5 : radius) || (only && !hero && !only.includes(n.trait))) continue;
      if ((kind === 'robbery' || kind === 'carjack') && d < 2.4) remember(n, 'robbed');
      if (n.alarm) { n.alarm.x = x; n.alarm.z = z; continue; }
      if (n.human.asleep) wake(n); if (n.queued) leaveQueue(n); n.reactT = n.fleeT = 0;
      if (!n.auto && !n.goHome && n.behaviour !== 'wander') n.home = { x: n.pos.x, z: n.pos.z, h: n.heading };   // seats moved after they were spawned
      stand(n);
      n.alarm = { x, z, kind, by, seen: kind !== 'crash', t: 0, stage: 0, delay: rnd(.35, 1.1), voice: false }; n.human.emote?.('surprise', 1.2); n.human.wake?.(); W.push([hero ? -1 : d, n]);
    }
    if (!W.length) return 0;
    W.sort((p, q) => p[0] - q[0]); W.slice(0, 2).forEach(([, n], i) => { n.alarm.voice = true; n.alarm.delay += i * 2.4; });
    G.audio?.meme?.('gasp', { at: { x, z }, chance: .6 });
    return W.length;
  }

  // ---- Annan's day: tea, a slow stroll, and an entrance whenever you turn up
  function annan(n, dt, d, dx, dz) {
    const A = n.an ||= { t: 3, side: 1, cool: 0, entry: 0, sip: 0 }; A.cool -= dt; A.t -= dt;
    if (d < 13 && d > 2 && A.cool <= 0 && !G.player.inside) { A.cool = 75; A.entry = 4; G.audio?.meme?.('hero', { at: { x: n.pos.x, z: n.pos.z } }); speak(n, deck('an-enter', ANNAN.enter), true); }
    const face = Math.atan2(dx, dz);
    if (A.entry > 0) {
      A.entry -= dt; hold(n, G.state.rain ? 'umbrella' : null);
      if (A.entry < 2.2 && A.entry + dt >= 2.2) { const a = n.human.group.rotation.y; n.human.reach?.({ x: n.pos.x + Math.sin(a) * .2, y: n.pos.y + 1.68, z: n.pos.z + Math.cos(a) * .2 }, 1.5); }   // a hand to the shades
      if (A.entry > 2.2 && d > 3.5 && !go(n, n.pos.x + dx, n.pos.z + dz, 1.1, dt, .55)) return out; return say('idle', face, 0, false, .55);
    }
    if (G.state.rain) { hold(n, 'umbrella'); return say('idle', d < 6 ? face : n.home.h, 0, false, .6); }
    if (d < 3.5) { hold(n, 'cup'); return say(n.talkT > 0 ? 'talk' : 'idle', face, 0, false, .7); }
    if (A.t <= 0) { const x = n.home.x + Math.cos(n.home.h) * 2.4 * A.side, z = n.home.z - Math.sin(n.home.h) * 2.4 * A.side; hold(n, 'cup'); if (!blocked(x, z, .3) && !go(n, x, z, .95, dt, .65)) return out; A.side = -A.side; A.t = rnd(5, 9); }
    A.sip += dt; hold(n, A.sip % 6 > 4 ? 'sip' : 'cup'); return say('idle', n.home.h, 0, false, .65);
  }

  // called for everyone not busy fleeing, fighting or stunned. Returns what to do, or null to carry on as usual.
  function drive(n, dt, d, dx, dz, inVehicle) {
    if (!n.trait) return null;
    if (n.alarm) return react(n, dt, d);
    if (n.behaviour === 'chase') { hold(n, null); return null; }
    if (n.aside) { n.aside.t -= dt; const ok = n.aside.t > 0; if (ok) { moveTo(n, n.pos.x + n.aside.x * 1.7 * dt, n.pos.z + n.aside.z * 1.7 * dt); return say('walk', Math.atan2(dx, dz), 1.4, true); } n.aside = null; }
    // step out of your way
    const P = G.player;
    if (d < 1.15 && !inVehicle && n.behaviour !== 'sit' && P.speed > .8 && Math.cos(Math.atan2(-dx, -dz) - P.heading) > .6) {
      const sx = Math.cos(P.heading), sz = -Math.sin(P.heading), s = (n.pos.x - P.pos.x) * sx + (n.pos.z - P.pos.z) * sz > 0 ? 1 : -1; n.aside = { t: .45, x: sx * s, z: sz * s };
      if (performance.now() - asideAt > 14000 && Math.random() < .5 && speak(n, deck('m-aside', SIT.aside))) asideAt = performance.now();
    }
    if (n.turn > 0) { n.turn -= dt; if (n.behaviour !== 'sit') return say('idle', Math.atan2(dx, dz)); }
    if (n.goHome && n.behaviour !== 'sit' && n.cover === undefined) { if (!go(n, n.home.x, n.home.z, 1.4, dt, 1, .4)) return out; n.goHome = false; n.heading = n.home.h; sitBack(n); }
    if (!n.auto) return null;
    if (n.id === 'annan') return annan(n, dt, d, dx, dz);
    const s = slot(), rain = G.state.rain; n.jog = false;
    if (rain) {
      if (n.human.asleep || n.dozed) wake(n);
      if (n.brolly) hold(n, 'umbrella');
      else {
        hold(n, null); if (n.cover === undefined) { n.cover = cover(n); if (n.queued) leaveQueue(n); if (n.cover) stand(n); if (n.cover && n.behaviour === 'wander') { n.wasWalking = true; n.setBehaviour('idle'); } }
        if (n.cover) { if (!go(n, n.cover.x, n.cover.z, 3.6, dt)) return out; return say(n.talkT > 0 ? 'talk' : 'idle', d < 2.5 ? Math.atan2(dx, dz) : n.cover.h); }
        n.jog = n.behaviour === 'wander';
      }
    } else if (n.cover !== undefined) { n.cover = undefined; if (n.wasWalking) { n.wasWalking = false; n.setBehaviour('wander'); } else n.goHome = true; }
    if (n.behaviour === 'wander') {
      const jog = (s === 'dawn' && n.jogger) || (rain && !n.brolly); n.jog = jog; const tr = n.track;
      if (tr && n.human.pace) tr.speed = jog ? 2.8 : n.human.pace * (.9 + (n.seed % 5) * .05) * (s === 'class' ? 1.08 : 1);
      if (!rain) hold(n, jog ? null : n.scroller ? 'phone' : s === 'tea' && n.seed % 3 === 0 ? 'cup' : null);
      return null;
    }
    const face = d < 3 ? Math.atan2(dx, dz) : null;
    // asleep on the spot at night
    if (s === 'night' && n.sleeper && !rain && n.job && !/^(guard|cook|uncle|warden)$/.test(n.id) && !/^prof_/.test(n.id)) { if (!n.human.asleep) doze(n); return say('sit'); }
    if (n.human.asleep) wake(n);
    if (n.behaviour === 'sit') return null;
    // the queue at meal times
    if (s === 'meal' && n.place && FOOD.includes(n.place) && /^student/.test(n.id) && !rain) {
      const p = G.places[n.place], q = queues[n.place] ||= []; if (!n.queued) { n.queued = true; q.push(n); hold(n, null); }
      const i = q.indexOf(n), a = p.heading || 0, x = p.x + Math.sin(a) * (1.2 + i * .85), z = p.z + Math.cos(a) * (1.2 + i * .85);
      if (!blocked(x, z, .25)) { if (!go(n, x, z, 1.1, dt, 1, .15)) return out; return say(n.talkT > 0 ? 'talk' : 'idle', face ?? a + Math.PI); }
    } else if (n.queued) leaveQueue(n);
    if (n.id === 'cleaner' && !rain && (s === 'class' || s === 'dawn' || s === 'tea')) {
      hold(n, 'broom'); if (d < 2.2 || n.talkT > 0) return say(n.talkT > 0 ? 'talk' : 'idle', Math.atan2(dx, dz));
      n.sweepT = (n.sweepT || 0) + dt; const side = Math.sin(n.sweepT * .22) * 2.2, x = n.home.x + Math.cos(n.home.h) * side, z = n.home.z - Math.sin(n.home.h) * side;
      if (!blocked(x, z, .25) && Math.hypot(x - n.pos.x, z - n.pos.z) > .04) { const f = toward(n, x, z); go(n, x, z, .35, dt, 1, .03); return say('walk', f, .35, true); }
      return say('idle', n.home.h);
    }
    const tea = (s === 'tea' && n.seed % 2 === 0) || n.id === 'uncle';
    if (!rain) { n.sipT = (n.sipT || rnd(0, 7)) + dt; hold(n, tea ? n.sipT % 7 > 5.4 ? 'sip' : 'cup' : n.scroller || (n.seed % 7 === 0 && s === 'evening') ? 'phone' : n.id === 'cleaner' ? null : null); }
    // gossip: face one another and take turns
    const g = n.gang;
    if (g && g.m.length > 1 && !n.human.carrying && n.talkT <= 0) {
      let cx = 0, cz = 0; for (const o of g.m) { cx += o.pos.x; cz += o.pos.z; } cx /= g.m.length; cz /= g.m.length;
      return say(g.m[g.i % g.m.length] === n ? 'talk' : g.laugh ? 'laugh' : 'idle', face ?? toward(n, cx, cz));
    }
    return null;
  }

  function honk() {
    const P = G.player; let line = false;
    for (const n of list) {
      if (!n.trait || n.human.down || n.alarm || n.foe || !n.human.group.visible) continue; const dx = n.pos.x - P.pos.x, dz = n.pos.z - P.pos.z, d = Math.hypot(dx, dz); if (d > 12) continue;
      if (n.human.asleep) wake(n); n.turn = 1.4; n.human.emote?.('surprise', .8);
      if (d < 5 && n.behaviour !== 'sit' && Math.sin(P.heading) * dx + Math.cos(P.heading) * dz > 0) { const s = Math.cos(P.heading) * dx - Math.sin(P.heading) * dz > 0 ? 1 : -1; n.jx = Math.cos(P.heading) * s; n.jz = -Math.sin(P.heading) * s; n.jumpT = .5; }
      if (!line) line = speak(n, deck('m-horn', SIT.horn));
    }
  }
  function update(dt) {
    if (!hooked && G.audio?.horn) { hooked = true; const h = G.audio.horn; G.audio.horn = function (k, vol, at) { h.apply(this, arguments); if (!at && !G.player.inside) honk(); }; }
    for (const g of gangs) if ((g.t -= dt) <= 0) { g.t = rnd(2.6, 6); g.i++; g.laugh = Math.random() < .18; }
    for (const n of list) {
      if (n.foe && !n.inFight) { n.inFight = true; remember(n, 'punched'); } else if (!n.foe) n.inFight = false;
      if (n.foe || n.human.down || n.stunT > 0) { if (n.alarm) { n.alarm = null; n.goHome = n.behaviour !== 'wander'; } if (n.human.carrying) n.human.carry(null); if (n.human.asleep) wake(n); }
    }
    if (G.state.rain && !wasRain) { const P = G.player.pos; const n = list.find(q => q.trait && q.human.group.visible && Math.hypot(q.pos.x - P.x, q.pos.z - P.z) < 14); if (n) speak(n, n.id === 'annan' ? deck('an-rain', ANNAN.rain) : deck('me-rain', MEME.rain), true); }
    wasRain = G.state.rain;
  }

  G.on('punch', ({ npc }) => { if (!npc) return; remember(npc, 'punched'); alarm(npc.pos.x, npc.pos.z, 10, 'fight', undefined, ['coward', 'snitch', 'strict', 'hero']); });
  G.on('hitnpc', ({ npc }) => { if (!npc) return; remember(npc, 'punched'); alarm(npc.pos.x, npc.pos.z, 12, 'crash'); });
  G.on('crash', () => alarm(G.player.pos.x, G.player.pos.z, 12, 'crash'));
  G.on('robbed', e => remember(e?.npc, 'robbed'));
  G.on('helped', e => remember(e?.npc || list.find(n => n.human === e?.human), 'helped'));

  return { born, gang, forget, remember, greet, prompt, alarm, drive, update };
}
