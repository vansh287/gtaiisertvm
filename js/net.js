// Play with friends. Browsers connect straight to each other (WebRTC); free public relays are used to find each other, and where a network forbids a direct
// link the messages go sealed through a free public message server instead (js/relay.js). Matches are run by js/duel.js. Nothing is stored.
import * as THREE from 'three';
import { castActor } from './actors.js';
import { vehicleModel, animateVehicle, SPEC } from './vehicles.js';
import { createRelay } from './relay.js';
import { createDuel, PROTO } from './duel.js';
const APP = 'maruthamala-campus-v1', CDN = 'https://cdn.jsdelivr.net/npm/trystero@0.21.6', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', MAX = 8, KIND = ['', 'cycle', 'auto', 'jeep', 'bike', 'hatch', 'saloon'], ROOMS = ['', 'hostel', 'lhc', 'maths', 'class', 'class2', 'class3'], PUNCH = ['jab', 'cross', 'hook', 'uppercut'];
export const LOOKS = [['student_m', 11, 'Boy 1'], ['student_m', 23, 'Boy 2'], ['student_m', 34, 'Boy 3'], ['student_f', 12, 'Girl 1'], ['student_f', 27, 'Girl 2'], ['student_f', 41, 'Girl 3']];
export const SAY = [['नमस्ते भाई लोग!', 'Namaste bhai log!', 'Hello, everyone!'], ['आजा, लड़ाई कर!', 'Aaja, ladai kar!', 'Come on, fight me!'], ['भाग! भाग! भाग!', 'Bhaag! Bhaag! Bhaag!', 'Run! Run! Run!'], ['चाय पीने चलें?', 'Chai peene chalein?', 'Shall we go for tea?'], ['रेस लगाते हैं!', 'Race lagaate hain!', 'Let us race!'], ['सॉरी, हाथ फिसल गया!', 'Sorry, haath phisal gaya!', 'Sorry, my hand slipped!']];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), num = (v, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : null;
export const cleanName = s => String(s ?? '').replace(/[^\p{L}\p{M}\p{N} ._-]/gu, '').trim().slice(0, 14) || 'Student';
export const cleanCode = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
// the same tab keeps its identity through a reload, so a match can be picked up again
function identity() {
  const fresh = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join(''), k = 'mm-id' + window.name; let v = null;
  try { if (/reload|back_forward/.test(performance.getEntriesByType('navigation')[0]?.type)) v = sessionStorage.getItem(k); if (!/^[0-9a-f]{16}$/.test(v)) v = fresh(); sessionStorage.setItem(k, v); } catch { v ||= fresh(); }
  return v;
}
export function createNet(G) {
  const { player, state } = G, me = identity(), peers = new Map(), links = []; let code = '', name = 'Student', look = 0, tick = 0, slowTick = 0, clockT = 0, status = 'off', quiet = false, relay = null, gen = 0, born = 0, reason = '', beats = 0;
  const api = { id: me, get code() { return code; }, get status() { return status; }, get reason() { return reason; }, get online() { return !!code; }, get name() { return name; }, get look() { return look; }, get relay() { return relay; }, peers, LOOKS, SAY }, tell = () => G.emit('net', api);
  const newCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map(b => ABC[b % ABC.length]).join('');
  const direct = p => !!p.d && performance.now() - p.dseen < 5000;
  api.via = p => direct(p) ? 'direct' : relay?.open && performance.now() - p.rseen < 12000 ? 'relay' : 'none';
  function tag(text) { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.font = '700 50px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = Math.min(500, g.measureText(text).width + 44); g.fillStyle = 'rgba(14,27,34,.85)'; g.beginPath(); g.roundRect(256 - w / 2, 10, w, 76, 20); g.fill(); g.fillStyle = '#ffd27a'; g.fillText(text, 256, 51, 460); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.renderOrder = 6; s.scale.set(1.5, .28, 1); return s; }
  function dress(p) { const L = LOOKS[p.look] || LOOKS[0], h = castActor(L[0], L[1]); undress(p); p.h = h; h.group.userData.peer = p; h.group.visible = false; p.tag = tag(p.name); G.scene.add(h.group, p.tag); }
  function undress(p) { unride(p); if (p.h) { G.scene.remove(p.h.group); p.h.dispose?.(); p.h = null; } if (p.tag) { G.scene.remove(p.tag); p.tag.material.map.dispose(); p.tag.material.dispose(); p.tag = null; } }
  function unride(p) { if (!p.car) return; G.scene.add(p.h.group); p.h.group.rotation.set(0, 0, 0); G.scene.remove(p.car); p.car = null; p.kind = 0; }
  function gone(p, why) { if (peers.get(p.id) !== p) return; undress(p); peers.delete(p.id); G.ui.toast(p.name + ' left the campus.'); api.duel.lost(p, why); tell(); }
  const helloData = () => ({ u: me, n: name, l: look, v: G.debug.proto || PROTO });
  // somebody says hello, directly or through the message server
  function welcome(d) {
    if (!d || typeof d.u !== 'string' || !/^[0-9a-f]{16}$/.test(d.u) || d.u === me) return null; const n = cleanName(d.n), l = num(d.l, 0, LOOKS.length - 1) | 0; let p = peers.get(d.u); if (!p && peers.size >= MAX - 1) return null;
    if (!p) { peers.set(d.u, p = { id: d.u, d: null, dseen: -1e9, rseen: -1e9, rtt: 0, name: n, look: l, q: [], at: 0, hits: 0, hitT: 0, said: 0, x: 0, y: 0, z: 0, r: 0, v: 0, ver: 0, way: '', fresh: true }); dress(p); G.ui.toast(n + ' joined the campus!', 'good'); clockT = 0; }
    else if (p.name !== n || p.look !== l) { p.name = n; p.look = l; dress(p); p.fresh = true; }
    p.ver = num(d.v, 0, 999) | 0; status = 'on'; reason = ''; return p;
  }
  const arrived = p => { if (!p.fresh) return; p.fresh = false; p.way = api.via(p); tell(); api.duel.seen(p); };
  function gotPos(p, d) {
    if (!Array.isArray(d)) return; const x = num(d[0], -2000, 2000), y = num(d[1], -600, 2000), z = num(d[2], -2000, 2000), r = num(d[3], -10, 10), v = num(d[4], -40, 40); if ([x, y, z, r, v].includes(null)) return; p.q.push({ t: performance.now(), x, y, z, r, v, k: num(d[5], 0, KIND.length - 1) | 0, room: ROOMS[num(d[6], 0, ROOMS.length - 1) | 0], f: num(d[7], 0, 15) | 0 }); if (p.q.length > 12) p.q.shift();
  }
  // one meeting point. A second kind is tried if nobody turns up through the first
  async function meet(file) {
    const g = gen, at = code, m = await import(`${CDN}${file}/+esm`); if (g !== gen) return; const room = m.joinRoom({ appId: APP, password: at }, at), link = { room, ids: new Map() }; links.push(link); const act = n => room.makeAction(n);
    const [sHi, gHi] = act('hi'), [sPos, gPos] = act('pos'), [sEv, gEv] = act('ev'); link.pos = d => { const to = [...link.ids].filter(([, u]) => peers.get(u)?.d === link).map(([i]) => i); if (to.length) sPos(d, to); }; link.ev = (d, uid) => { const to = [...link.ids].filter(([, u]) => peers.get(u)?.d === link && (!uid || u === uid)).map(([i]) => i); if (to.length) sEv(d, to); };
    link.hi = id => sHi(helloData(), id);
    const from = id => { const p = g === gen && peers.get(link.ids.get(id)); if (!p || p.d !== link) return null; p.dseen = performance.now(); return p; };
    room.onPeerJoin(id => link.hi(id)); room.onPeerLeave(id => { const p = peers.get(link.ids.get(id)); link.ids.delete(id); if (p && p.d === link) { p.d = null; if (api.via(p) === 'none') setTimeout(() => { if (g === gen && api.via(p) === 'none') gone(p, 'drop'); }, 6000); } });
    gHi((d, id) => { if (g !== gen) return; const p = welcome(d); if (!p) return; const known = p.d === link && link.ids.get(id) === p.id; link.ids.set(id, p.id); p.d = link; p.dseen = performance.now(); if (!known) { link.hi(id); p.fresh = true; } arrived(p); });
    gPos((d, id) => { const p = from(id); if (p) gotPos(p, d); });
    gEv((d, id) => { const p = from(id); if (p && Array.isArray(d)) event(p, d); });
  }
  function fromRelay(u, k, d) {
    let p = peers.get(u); if (k === 'h') { if (!d || d.u !== u) return; const known = !!p; p = welcome(d); if (!p) return; p.rseen = performance.now(); if (!known) relay?.send('h', helloData(), [u]); return arrived(p); }
    if (!p) return; p.rseen = performance.now(); if (k === 'p') gotPos(p, d); else if (k === 'e' && Array.isArray(d)) event(p, d); else if (k === 'b') gone(p, d ? 'drop' : 'quit');
  }
  // directly when that is open, otherwise through the message server
  function route(p, arr) { if (direct(p)) return p.d.ev(arr, p.id); const sent = relay?.send('e', arr, [p.id]); if (!sent && p.d) p.d.ev(arr, p.id); }
  api.sendTo = (id, arr) => { const p = peers.get(id); if (p) route(p, arr); return !!p; };
  const near = (p, r) => p.h?.group.visible && Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < r;
  function event(p, [k, a, b, c]) {
    const now = performance.now(); if (k === 'd') api.duel.recv(p, a);
    else if (k === 'pg') { if (Number.isFinite(a)) route(p, ['po', a]); }
    else if (k === 'po') { const t = now - a; if (t >= 0 && t < 10000) p.rtt = p.rtt ? p.rtt * .7 + t * .3 : t; }
    else if (k === 'by') gone(p, a ? 'drop' : 'quit');
    else if (k === 'p') { if (PUNCH.includes(a) && !p.car && !p.h.down) p.h.punch(a, near(p, 2.5) ? player.human.head.getWorldPosition(new THREE.Vector3()) : null); }
    else if (k === 'fall') { const x = num(a, -14, 14), y = num(b, -2, 14), z = num(c, -14, 14); if (x !== null && y !== null && z !== null && p.h.group.visible && !p.h.down) { unride(p); p.h.knock(x, y, z, undefined, 1.2); } }
    else if (k === 'hit') { // a friend's punch counts only from close by, and not faster than a person can punch
      if (now - p.hitT > 1000) { p.hitT = now; p.hits = 0; } if (++p.hits > 6 || !PUNCH.includes(a) || !near(p, 3.2) || !G.ui.playing || state.paused) return; const dx = player.pos.x - p.x, dz = player.pos.z - p.z, l = Math.hypot(dx, dz) || 1, r = G.fight.brawl.hurt(a, dx / l, dz / l); if (r === 'parry') api.send('par', 0, 0, 0, p.id); }
    else if (k === 'par') { if (near(p, 3.5)) { player.human.flinch(Math.sin(player.heading + Math.PI), Math.cos(player.heading + Math.PI), .9, .6); G.ui.toast(p.name + ' blocked you perfectly.'); } }
    else if (k === 'say') { const s = SAY[num(a, 0, SAY.length - 1) | 0]; if (!s || now - p.said < 1500) return; p.said = now; if (p.h) p.h.talking = 2.5; G.ui.subtitle(p.name, `${s[1]} — ${s[2]}`, 3.5); G.audio.say(LOOKS[p.look][0], { say: s[0], rom: s[1], en: s[2], lang: 'hi-IN' }); }
    else if (k === 'sky') { const n = num(a, 0, 3), m = num(b, 0, 1440); if (n === null || m === null) return; quiet = true; if (Math.abs(state.clock - m) > 12) state.clock = m; if (!!(n & 1) !== state.night) G.setNight(!!(n & 1), true); if (!!(n & 2) !== state.rain) G.setRain(!!(n & 2)); quiet = false; }
  }
  api.send = (k, a, b, c, to) => { for (const p of peers.values()) if (!to || p.id === to) route(p, [k, a, b, c]); };
  api.hit = (p, kind, dx, dz) => { p.h.flinch(dx, dz, .7); api.send('hit', kind, 0, 0, p.id); };
  api.say = i => { if (!SAY[i] || !peers.size) return; const s = SAY[i]; api.send('say', i); G.ui.subtitle(name, `${s[1]} — ${s[2]}`, 3); };
  api.sky = () => { if (code && !quiet) api.send('sky', (state.night ? 1 : 0) | (state.rain ? 2 : 0), Math.round(state.clock)); };
  api.targets = () => { const o = []; for (const p of peers.values()) if (p.h?.group.visible && !p.car) o.push({ h: p.h, peer: p }); return o; };
  const why = () => !navigator.onLine ? 'This device is offline. Switch on mobile data or Wi-Fi and try again.' : 'Could not reach the meeting servers. This network may be blocking them: try mobile data instead of college Wi-Fi.';
  api.start = async (want, who, face) => {
    api.stop(true); const g = ++gen; code = cleanCode(want) || newCode(); name = cleanName(who); look = face | 0; status = 'wait'; reason = ''; born = performance.now(); tell(); try { sessionStorage.setItem('mm-room', code); } catch { }
    if (!G.debug.noRelay) createRelay(code, { app: APP, id: me, WS: G.debug.ws || WebSocket, onMsg: (u, k, d) => { if (g === gen) fromRelay(u, k, d); }, onState: () => { if (g !== gen) return; if (relay?.open) { relay.send('h', helloData()); if (status === 'fail') { status = 'wait'; reason = ''; } } tell(); } }).then(r => { if (g !== gen) return r.close(); relay = r; if (r.open) r.send('h', helloData()); }).catch(e => console.warn('relay', e));
    if (!G.debug.noDirect) { meet('').catch(e => console.warn('net', e)); setTimeout(() => { if (g === gen && ![...peers.values()].some(direct)) meet('/mqtt').catch(e => console.warn('net', e)); }, 9000); }
    await new Promise(done => { const t = setInterval(() => { if (g !== gen || relay?.open || links.length || performance.now() - born > 7000) { clearInterval(t); done(); } }, 150); });
    if (g === gen && !links.length && !relay?.open) { status = 'fail'; reason = why(); tell(); }
    return code;
  };
  api.retry = () => api.start(code, name, look);
  // away: the page is closing or reloading, which is a dropped line to the friend, not a goodbye
  api.stop = (silent, away) => {
    const old = links.splice(0), r = relay; if (code) { for (const p of peers.values()) if (p.d) p.d.ev(['by', away ? 1 : 0], p.id); r?.send('b', away ? 1 : 0); }
    gen++; relay = null; if (!away) api.duel?.closed(); for (const p of peers.values()) undress(p); peers.clear(); r?.close(); if (old.length) setTimeout(() => { for (const l of old) try { l.room.leave(); } catch { } }, 120); code = ''; status = 'off'; if (!silent) tell();
  };
  addEventListener('pagehide', e => { if (code && !e.persisted) api.stop(true, true); });
  // back from another app: sockets that slept are woken, and nobody is written off for the time we were away
  const woke = () => { if (document.hidden || !code) return; relay?.check(); const now = performance.now(); for (const p of peers.values()) { p.rseen = Math.max(p.rseen, now - 8000); } relay?.send('h', helloData()); api.send('pg', now); api.duel.woke(); };
  document.addEventListener('visibilitychange', woke); addEventListener('online', woke); // back from another app, or the phone changed networks
  setInterval(() => {
    if (!code) return; beats++; const now = performance.now(); let changed = false;
    if (beats % 3 === 0) relay?.send('h', helloData());
    for (const p of peers.values()) {
      if (beats % 2 === 0) route(p, ['pg', now]); const v = api.via(p); if (v !== p.way) { p.way = v; changed = true; }
      if (!document.hidden && now - Math.max(p.dseen, p.rseen) > 25000) gone(p, 'drop');
    }
    if (status !== 'off' && !peers.size && now - born > 12000 && !relay?.open && !links.length && status !== 'fail') { status = 'fail'; reason = why(); changed = true; }
    if (status === 'on' && !peers.size) { status = 'wait'; changed = true; }
    if (changed) tell();
  }, 1000);
  let wasDown = false;
  api.update = dt => {
    if (!code) return; const down = player.human.down, rag = player.human.rag; if (down && !wasDown) { const u = player.human.lastKnock || [0, 1, 0]; api.send('fall', ...u.map(x => +x.toFixed(2))); } wasDown = down;
    const quick = (tick -= dt) < 0, slow = (slowTick -= dt) < 0; if (quick) tick = .08; if (slow) slowTick = .21;
    if ((quick || slow) && peers.size && !api.duel.active) {
      const p = player.pos, d = [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +wrap(player.heading).toFixed(2), +(player.speed || 0).toFixed(1), Math.max(0, KIND.indexOf(player.vehicle?.kind || '')), Math.max(0, ROOMS.indexOf(player.inside || '')), (G.fight.brawl.blocking ? 1 : 0) | (down ? 2 : 0)];
      if (quick) for (const l of links) l.pos?.(d);
      if (slow) { const to = [...peers.values()].filter(q => !direct(q)).map(q => q.id); if (to.length) relay?.send('p', d, to); }
    }
    if ((clockT -= dt) < 0) { clockT = 6; if (peers.size && !api.duel.active && [...peers.keys()].every(u => me < u)) api.sky(); }
    const clock = performance.now(); for (const p of peers.values()) {
      const q = p.q, now = clock - (p.way === 'relay' ? 330 : 130); if (api.duel.hides(p)) { if (p.h) p.h.group.visible = false; if (p.car) p.car.visible = false; if (p.tag) p.tag.visible = false; continue; } if (!q.length) continue; while (q.length > 2 && q[1].t <= now) q.shift(); const a = q[0], b = q[1] || a, k = b === a ? 0 : Math.min(1.3, Math.max(0, (now - a.t) / Math.max(1, b.t - a.t))), jump = Math.hypot(b.x - a.x, b.z - a.z) > 9; p.x = jump ? b.x : a.x + (b.x - a.x) * k; p.y = jump ? b.y : a.y + (b.y - a.y) * k; p.z = jump ? b.z : a.z + (b.z - a.z) * k; p.r = a.r + wrap(b.r - a.r) * Math.min(1, k); const v = b.v, h = p.h, show = b.room === (player.inside || '');
      if ((p.kind || 0) !== b.k) { unride(p); if (b.k) { p.kind = b.k; p.car = vehicleModel(KIND[b.k], '#c8432b'); G.scene.add(p.car); const s = SPEC[KIND[b.k]].seat; p.car.userData.body.add(h.group); h.group.position.set(...s); h.group.rotation.set(0, 0, 0); } }
      const far = Math.hypot(p.x - player.pos.x, p.z - player.pos.z); if (p.car) p.car.visible = show; h.group.visible = show; p.tag.visible = show && far < 90; const y = p.y; const sc = Math.max(1.35, far * .16); p.tag.position.set(p.x, y + (p.car ? 2.2 : 1.95) + sc * .14, p.z); p.tag.scale.set(1.5 * sc, .28 * sc, 1); if (!show) continue;
      if (p.car) { p.car.position.set(p.x, y, p.z); p.car.rotation.set(0, p.r, 0); animateVehicle(p.car, v * dt, 0, 0); h.setPose(KIND[p.kind] === 'cycle' ? 'cycle' : 'ride', v, dt); }
      else if (h.down) { h.setPose('idle', 0, dt); if (!h.down) h.group.position.set(p.x, y, p.z); }
      else { h.group.position.set(p.x, y, p.z); h.group.rotation.set(0, p.r, 0); h.group.userData.near = far < 16; if (b.f & 1) h.cover?.(.2); h.setPose(Math.abs(v) > 4 ? 'run' : Math.abs(v) > .25 ? 'walk' : h.talking > 0 ? 'talk' : 'idle', v, dt); h.talking = Math.max(0, (h.talking || 0) - dt); }
    }
  };
  api.markers = () => [...peers.values()].filter(p => p.q.length).map(p => ({ x: p.x, z: p.z, color: '#6fd0ff', letter: p.name[0]?.toUpperCase() || '?' }));
  api.link = () => location.href.split('#')[0] + '#room=' + code; api.duel = createDuel(G, api); return api;
}
