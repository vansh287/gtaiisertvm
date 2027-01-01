// GTA IISER TVM UI: HUD, title, maps, phone, quiz/choice modals, pause, touch.
import { FACULTY, SCHOOL } from './faculty.js';
import { paintMap } from './mapart.js';
const PI = Math.PI;

import { createReward } from './reward.js';
import { prefRows } from './feel.js';
import { audioMenu } from './music.js';

export function createUI(G) {
  const root = document.getElementById('ui') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'ui' }));
  const el = (tag, cls, parent, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    (parent || root).appendChild(n);
    return n;
  };
  const btn = (parent, label, fn, cls = 'btn', aria) => {
    const b = el('button', cls, parent, label);
    b.type = 'button';
    b.setAttribute('aria-label', aria || label);
    b.addEventListener('click', e => { e.stopPropagation(); G.audio?.ui?.(); b.blur(); fn(e); });
    return b;
  };
  const show = (n, on) => n.classList.toggle('hidden', !on);
  const isOpen = n => !n.classList.contains('hidden');
  const cache = new Map();
  const setText = (n, v) => { if (cache.get(n) !== v) { cache.set(n, v); n.textContent = v; } };
  const unlockPointer = () => { if (document.pointerLockElement) document.exitPointerLock(); };

  let playing = false, waypoint = null, targets = [], modal = null, mapFrozen = false, mmClock = 0;

  /* ---------- loading ---------- */
  const loading = el('div', 'screen loading hidden');
  el('h1', 'logo', loading, 'GTA IISER TVM');
  const loadBar = el('i', '', el('div', 'bar', loading));
  const loadText = el('p', '', loading, 'Loading...'), joke = el('p', 'joke', loading);
  const JOKES = ['Attendance is 74.9%. Please adjust your expectations.', 'The monkey has already read your tiffin box.', 'Assignment due yesterday. Extension requested tomorrow.', 'Professor said "it is trivial". Three students vanished.', 'CDH sambar: today with possible vegetable.', 'Wi-Fi is fine. It is you who is not connected.', 'One chai equals two hours of fake productivity.', 'Lab starts at 2. Lab ends when the graph agrees.'];
  let jokeNo = Math.random() * JOKES.length | 0; const nextJoke = () => joke.textContent = JOKES[jokeNo++ % JOKES.length];

  /* ---------- HUD ---------- */
  const hud = el('div', 'hud hidden');
  const stats = el('div', 'stats', hud);
  const top = el('div', 'row', stats);
  const clockEl = el('span', 'clock', top);
  const moneyEl = el('span', 'money', top);
  const meter = (name, cls) => {
    const r = el('div', 'meter ' + cls, stats);
    el('label', '', r, name);
    const fill = el('i', '', el('div', 'track', r));
    const val = el('b', '', r);
    return { r, fill, val, last: null };
  };
  const mCgpa = meter('CGPA', 'cgpa'), mAtt = meter('ATT', 'att'), mCaf = meter('CAFFEINE', 'caf');
  const rewards = createReward(G, hud, moneyEl, mCgpa.val);
  const mHp = meter('HEALTH', 'hp'); show(mHp.r, false);
  const foeEl = el('div', 'foe hidden', hud), foeName = el('b', '', foeEl), foeBar = el('i', '', el('div', 'track', foeEl));
  function fightBars(hp, foe) { show(mHp.r, hp < 99.5 || !!foe); setMeter(mHp, hp, 100, String(Math.ceil(hp)), hp < 30); show(foeEl, !!foe); if (foe) { setText(foeName, foe.name + (foe.more > 0 ? '  +' + foe.more : '')); foeBar.style.width = foe.hp + '%'; } }
  const envRow = el('div', 'envelopes', stats);
  envRow.setAttribute('aria-label', 'Show-cause notices');
  const envs = [0, 1, 2, 3, 4].map(() => el('span', 'env', envRow));
  let lastWarn = -1;
  const setMeter = (m, v, max, text, low) => {
    const key = text + low;
    if (m.last === key) return;
    m.last = key;
    m.fill.style.width = Math.max(0, Math.min(100, v / max * 100)) + '%';
    m.val.textContent = text;
    m.r.classList.toggle('low', !!low);
  };

  const mmWrap = el('div', 'minimap', hud);
  const mm = el('canvas', '', mmWrap);
  mm.width = mm.height = 320;
  mm.setAttribute('aria-label', 'Minimap, press to open the campus map');
  mmWrap.addEventListener('click', () => bigMap(true));
  const mmx = mm.getContext('2d');

  const topBtns = el('div', 'topbtns', hud);
  btn(topBtns, 'II', () => pause(true), 'chip', 'Pause');
  btn(topBtns, 'PHONE', () => phone(), 'chip', 'Open phone');
  btn(topBtns, 'MAP', () => bigMap(true), 'chip', 'Open map');
  // one tap to night, the next tap back to day; a friend online gets the same sky
  function nightToggle() {
    const on = !G.state.night; G.state.clock = on ? 22 * 60 + 30 : 10 * 60; G.setNight?.(on, true); G.net?.sky(); nightShow();
    toast((on ? 'Night mode on.' : 'Day mode on.') + (G.player.inside ? ' You will see it outside.' : ''));
  }
  const ICON = p => `<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">${p}</svg>`;
  const SUN = ICON('<circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8"/>'), MOON = ICON('<path d="M20 14.6A8.4 8.4 0 0 1 9.4 4 8.4 8.4 0 1 0 20 14.6Z" fill="currentColor"/>');
  const nightBtn = btn(topBtns, '', nightToggle, 'chip night', 'Night mode'); let nightPause = null, nightWas;
  function nightShow() {
    const n = !!G.state?.night; if (n === nightWas) return; nightWas = n; nightBtn.innerHTML = n ? MOON : SUN; nightBtn.title = n ? 'Night. Tap for day' : 'Day. Tap for night';
    nightBtn.setAttribute('aria-label', 'Night mode ' + (n ? 'on, tap for day' : 'off, tap for night')); nightBtn.setAttribute('aria-pressed', n);
    if (nightPause) { nightPause.textContent = 'Night mode: ' + (n ? 'on' : 'off'); nightPause.setAttribute('aria-pressed', n); }
  }
  const D = document, fsOn = () => !!(D.fullscreenElement || D.webkitFullscreenElement), fsBtns = [];
  // must run straight from a tap, click or key press, or the browser refuses
  function fullscreen() {
    const r = D.documentElement, go = r.requestFullscreen || r.webkitRequestFullscreen;
    if (!go) return toast('This browser has no full screen button. On iPhone: Share, then Add to Home Screen, and open it from there.');
    try {
      const p = fsOn() ? (D.exitFullscreen || D.webkitExitFullscreen).call(D) : go.call(r, { navigationUI: 'hide' });
      p?.then?.(() => { if (fsOn() && G.isTouch) screen.orientation?.lock?.('landscape')?.catch?.(() => { }); }, () => toast('The browser blocked full screen. Try F11.', 'bad'));
    } catch { toast('The browser blocked full screen. Try F11.', 'bad'); }
  }
  const fsButton = (parent, cls) => { const b = btn(parent, 'FULL SCREEN', fullscreen, cls, 'Full screen on or off'); fsBtns.push([b, cls]); return b; };
  const fsLabel = () => fsBtns.forEach(([b, c]) => b.textContent = fsOn() ? (c === 'chip' ? 'EXIT FULL' : 'Exit full screen') : (c === 'chip' ? 'FULL SCREEN' : 'Full screen'));
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(e, () => { fsLabel(); dispatchEvent(new Event('resize')); });
  fsButton(topBtns, 'chip');

  const objective = el('div', 'objective hidden', hud);
  const objTitle = el('b', '', objective), objText = el('span', '', objective);
  const timerEl = el('div', 'timer hidden', hud);
  const promptEl = el('div', 'prompt hidden', hud);
  const sub = el('div', 'subtitle hidden', hud);
  const subName = el('b', '', sub), subText = el('span', '', sub);
  const hint = el('div', 'hint hidden', hud);
  const toasts = el('div', 'toasts');
  toasts.setAttribute('role', 'status');
  const bannerEl = el('div', 'banner hidden');
  const bannerTitle = el('h2', '', bannerEl), bannerSub = el('p', '', bannerEl);
  let subT, hintT, bannerT;

  /* ---------- touch ---------- */
  const touch = { move: { x: 0, y: 0 }, look: { dx: 0, dy: 0 }, held: new Set(), sprint: false };
  let stealBtn = null, stealT = '', useBtn = null, rideBtns = [], footBtns = [], lastRiding = null;
  if (G.isTouch) {
    const layer = el('div', 'touch', hud);
    const look = el('div', 'look', layer);
    let lid = null, lx = 0, ly = 0;
    look.addEventListener('pointerdown', e => { lid = e.pointerId; lx = e.clientX; ly = e.clientY; look.setPointerCapture(lid); });
    look.addEventListener('pointermove', e => {
      if (e.pointerId !== lid) return;
      touch.look.dx += e.clientX - lx; touch.look.dy += e.clientY - ly; lx = e.clientX; ly = e.clientY;
    });
    const lookEnd = e => { if (e.pointerId === lid) lid = null; };
    look.addEventListener('pointerup', lookEnd); look.addEventListener('pointercancel', lookEnd);

    const zone = el('div', 'zone', layer), stick = el('div', 'stick', layer), knob = el('i', '', stick); let ox = 0, oy = 0;
    let sid = null;
    const moveStick = e => {
      const R = 52; let x = (e.clientX - ox) / R, y = (e.clientY - oy) / R; const d = Math.hypot(x, y);
      if (d > 1) { x /= d; y /= d; if (d > 1.5) { ox = e.clientX - x * R * 1.5; oy = e.clientY - y * R * 1.5; stick.style.left = ox + 'px'; stick.style.top = oy + 'px'; } }
      const dead = Math.max(0, (Math.min(1, d) - .12) / .88) / (Math.min(1, d) || 1);
      touch.move.x = x * dead; touch.move.y = -y * dead; touch.sprint = d > 1.12; stick.classList.toggle('fast', touch.sprint);
      knob.style.transform = `translate(${x * R * .7}px,${y * R * .7}px)`;
    };
    zone.addEventListener('pointerdown', e => { if (sid !== null) return; sid = e.pointerId; zone.setPointerCapture(sid); ox = e.clientX; oy = e.clientY; stick.classList.add('live'); stick.style.left = ox + 'px'; stick.style.top = oy + 'px'; moveStick(e); });
    zone.addEventListener('pointermove', e => { if (e.pointerId === sid) moveStick(e); });
    const stickEnd = e => { if (e.pointerId !== sid) return; sid = null; touch.move.x = touch.move.y = 0; touch.sprint = false; stick.classList.remove('live', 'fast'); stick.style.left = stick.style.top = knob.style.transform = ''; };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(t, stickEnd);

    const pad = el('div', 'pad', layer);
    const key = (name, label, aria) => {
      const b = el('button', 'tb tb-' + name, pad, label);
      b.type = 'button'; b.setAttribute('aria-label', aria);
      const up = () => touch.held.delete(name);
      b.addEventListener('pointerdown', e => { e.preventDefault(); touch.held.add(name); G.emit?.('touch', { button: name }); });
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
      return b;
    };
    footBtns = [key('punch', 'PUNCH', 'Punch'), key('jump', 'JUMP', 'Jump'), key('block', 'BLOCK', 'Hold to block')];
    rideBtns = [key('brake', 'BRAKE', 'Brake'), key('horn', 'HORN', 'Horn'), key('ride', 'GET OFF', 'Get off the vehicle')];
    stealBtn = key('steal', 'STEAL', 'Stop the nearest car and take it'); show(stealBtn, false);
    useBtn = key('use', 'USE', 'Use, talk, enter or ride'); show(useBtn, false);
    layer.addEventListener('contextmenu', e => e.preventDefault());
    el('div', 'rotate', layer, 'Rotate your phone to landscape, bhai.');
  }

  /* ---------- map drawing ---------- */
  let base = null;
  const bounds = { x0: -600, z0: -600, x1: 600, z1: 600, s: 2 };
  function buildBase() {
    const d = G.data; if (!d) return;
    const pts = [...(d.campus || []), ...(d.buildings || []).flatMap(b => b.p || []), ...Object.values(G.places || {}).map(p => [p.x, p.z])];
    if (pts.length) {
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
      for (const [x, z] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      Object.assign(bounds, { x0: x0 - 80, z0: z0 - 80, x1: x1 + 80, z1: z1 + 80 });
    }
    bounds.s = Math.min(2.5, (G.lite ? 2048 : 3072) / Math.max(bounds.x1 - bounds.x0, bounds.z1 - bounds.z0));
    const t0 = performance.now(); base = paintMap(G, bounds); G.mapMs = Math.round(performance.now() - t0);
  }
  const icon = kind => ({ hostel: 'H', mess: 'M', food: 'F', cafe: 'F', study: 'A', academic: 'A', lab: 'S', sport: 'P', sports: 'P', health: '+', shop: '$', gate: 'G' })[kind] || '•';
  function dot(c, x, y, r, fill, label, ink = '#0E1B22') {
    c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fillStyle = fill; c.fill();
    c.lineWidth = 2; c.strokeStyle = '#0E1B22'; c.stroke();
    if (label) { c.fillStyle = ink; c.font = `bold ${Math.round(r * 1.4)}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x, y + 1); }
  }
  function arrow(c, x, y, ang, size) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.beginPath(); c.moveTo(0, -size); c.lineTo(size * .7, size * .8); c.lineTo(0, size * .4); c.lineTo(-size * .7, size * .8); c.closePath();
    c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#0E1B22'; c.stroke(); c.restore();
  }
  /* games, trials and bus stops on both maps */
  const PIN = { cricket: '\u{1F3CF}', bus: '\u{1F68C}', badminton: '\u{1F3F8}', penalty: '\u26BD', kabaddi: '\u{1F93C}', tt: '\u{1F3D3}', carrom: '\u{1F3AF}', exam: '\u{1F4F1}', leak: '\u{1F4C4}', proxy: '\u{1F64B}', parotta: '\u{1F37D}\uFE0F', bowling: '\u{1F6B2}', monkey: '\u{1F412}', dodge: '\u{1F4DA}' };
  const KIND = { sport: ['#2fbf71', 'Sports'], fun: ['#49e0c8', 'Short games'], fight: ['#ff6a4a', 'Fight Night'], trial: ['#f2a93b', 'Time trials'], stop: ['#4b8dff', 'Bus stops'], crime: ['#d98cff', 'Crime (fictional)'] };
  let pinList = null;
  function pins() {
    if (pinList || !G.fun?.list || !G.quick?.games || !G.ring || !G.trials?.list) return pinList || [];
    const add = (id, kind, icon, name, x, z, play) => ({ id, kind, icon, name, x, z, play });
    pinList = [
      ...G.fun.list.map(g => add('g:' + g.id, g.sport ? 'sport' : 'fun', PIN[g.id] || '\u2605', g.name, g.x, g.z, () => g.sport ? G.fun.play(g.id) : G.fun.start(g.id))),
      add('g:ring', 'fight', '\u{1F94A}', 'Faculty Fight Night', G.ring.x, G.ring.z + 6, () => G.ring.open()),
      ...G.quick.games.map(g => add('q:' + g.id, 'fun', PIN[g.id] || '?', g.name, g.spot.x, g.spot.z, () => G.quick.start(g.id))),
      ...(G.heist?.pins || []),
      ...G.trials.list.map(t => add('t:' + t.id, 'trial', '\u23F1\uFE0F', t.name, t.x, t.z)),
      ...(G.fun.game('bus')?.stops || []).map(s => add('b:' + s.id, 'stop', 'B', 'Bus stop: ' + (G.places[s.id]?.name || (s.id === 'admin' ? 'Administrative Complex' : s.id)), s.x, s.z))];
    return pinList;
  }
  function pinMark(c, x, y, p, r) {
    const stop = p.kind === 'stop'; if (stop) r *= .72;
    c.beginPath(); c.roundRect ? c.roundRect(x - r, y - r, r * 2, r * 2, r * .45) : c.rect(x - r, y - r, r * 2, r * 2);
    c.fillStyle = KIND[p.kind][0]; c.fill(); c.lineWidth = 2; c.strokeStyle = '#0E1B22'; c.stroke();
    c.fillStyle = stop ? '#fff' : '#0E1B22'; c.font = `${stop ? 'bold ' : ''}${Math.round(r * 1.35)}px system-ui,"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.icon, x, y + r * .1);
  }
  function drawMini() {
    if (!base) buildBase();
    const P = G.player?.pos; if (!base || !P) return;
    const W = mm.width, H = W / 2, ppm = G.player.vehicle ? 1.3 : 2, h = G.player.heading || 0, rot = h - PI;
    mmx.save();
    mmx.clearRect(0, 0, W, W);
    mmx.beginPath(); mmx.arc(H, H, H - 2, 0, PI * 2); mmx.clip();
    mmx.fillStyle = '#0E1B22'; mmx.fillRect(0, 0, W, W);
    mmx.translate(H, H); mmx.rotate(rot); mmx.scale(ppm / bounds.s, ppm / bounds.s);
    mmx.drawImage(base, -(P.x - bounds.x0) * bounds.s, -(P.z - bounds.z0) * bounds.s);
    mmx.restore();
    const cos = Math.cos(rot), sin = Math.sin(rot);
    const proj = (x, z, clamp) => {
      const dx = (x - P.x) * ppm, dz = (z - P.z) * ppm;
      let sx = dx * cos - dz * sin, sy = dx * sin + dz * cos;
      const d = Math.hypot(sx, sy), max = H - 16;
      if (d > max) { if (!clamp) return null; sx *= max / d; sy *= max / d; }
      return [H + sx, H + sy];
    };
    for (const p of Object.values(G.places || {})) { const q = proj(p.x, p.z); if (q) dot(mmx, q[0], q[1], 8, '#F6E7C8', icon(p.kind)); }
    for (const p of pins()) { const q = proj(p.x, p.z); if (q) pinMark(mmx, q[0], q[1], p, 13); }
    const R = !G.player.inside && G.route?.count > 1 ? G.route : null;
    if (R) { mmx.save(); mmx.translate(H, H); mmx.rotate(rot); mmx.scale(ppm, ppm); routeLine(mmx, R, P.x, P.z, 0, 0, 1, 10 / ppm, 6 / ppm); mmx.restore(); }
    if (waypoint) { const q = proj(waypoint.x, waypoint.z, true); dot(mmx, q[0], q[1], 9, '#d96bff'); }
    for (const t of targets.concat(G.net?.markers() || [])) { const q = proj(t.x, t.z, true); dot(mmx, q[0], q[1], 12, t.color || '#F2A93B', t.letter); }
    arrow(mmx, H, H, 0, 15);
    const n = proj(P.x, P.z - 1e5, true); dot(mmx, n[0], n[1], 11, '#0E1B22', 'N', '#F6E7C8');
    if (R) {
      const m = Math.round(R.left / 5) * 5, s = m < 1000 ? m + ' m' : (m / 1000).toFixed(1) + ' km';
      mmx.font = 'bold 28px system-ui,sans-serif'; const w = mmx.measureText(s).width + 28;
      mmx.fillStyle = 'rgba(14,27,34,.88)'; mmx.fillRect(H - w / 2, W - 58, w, 36); mmx.fillStyle = R.color; mmx.textAlign = 'center'; mmx.textBaseline = 'middle'; mmx.fillText(s, H, W - 39);
    }
  }
  // the route from where the player is now, drawn relative to (ox, oz)
  function routeLine(c, R, ox, oz, x0, y0, k, rim, width) {
    const Q = R.path, P = G.player.pos;
    c.beginPath(); c.moveTo(x0 + (P.x - ox) * k, y0 + (P.z - oz) * k);
    for (let i = R.from + 1; i < R.count; i++) c.lineTo(x0 + (Q[i * 2] - ox) * k, y0 + (Q[i * 2 + 1] - oz) * k);
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = 'rgba(14,27,34,.85)'; c.lineWidth = rim; c.stroke(); c.strokeStyle = R.color; c.lineWidth = width; c.stroke();
  }

  /* ---------- big map ---------- */
  const mapEl = el('div', 'screen mapscreen hidden');
  const bm = el('canvas', '', mapEl);
  bm.setAttribute('aria-label', 'Campus map. Drag to pan, scroll or pinch to zoom, tap to set a waypoint');
  const bmx = bm.getContext('2d');
  const bar = el('div', 'mapbar', mapEl);
  el('h2', '', bar, 'CAMPUS MAP');
  const sel = el('select', '', bar); sel.setAttribute('aria-label', 'Choose a place');
  const travel = btn(bar, 'Fast travel', () => {
    const p = chosen();
    if (!p) return;
    bigMap(false);
    if (G.player?.inside) G.enter?.(null);
    G.teleport?.(p.x, p.z, p.heading || 0);
    toast('Fast travelled to ' + p.name + '. Auto Bhaiya is offended.');
  });
  const pinPlay = btn(bar, 'Play', () => { const p = chosen(); if (!p?.play) return; bigMap(false); clearWaypoint(); p.play(); }, 'btn mapplay hidden', 'Play the chosen game');
  const chosen = () => G.places?.[sel.value] || pins().find(p => p.id === sel.value);
  const choose = p => { travel.disabled = !p; show(pinPlay, !!p?.play); };
  btn(bar, 'Clear waypoint', () => clearWaypoint());
  btn(bar, '+', () => zoomAt(1.4), 'btn', 'Zoom in');
  btn(bar, '-', () => zoomAt(1 / 1.4), 'btn', 'Zoom out');
  btn(bar, 'Close', () => bigMap(false));
  sel.addEventListener('change', () => {
    const p = chosen();
    choose(p);
    if (p) { view.x = p.x; view.z = p.z; view.z0 = Math.max(view.z0, 1.5); setWaypoint(p.x, p.z, p.name); }
  });
  const view = { x: 0, z: 0, z0: 1 };
  const toScreen = (x, z) => [bm.width / 2 + (x - view.x) * view.z0, bm.height / 2 + (z - view.z) * view.z0];
  function drawBig() {
    if (!base) buildBase();
    bm.width = window.innerWidth; bm.height = window.innerHeight;
    bmx.fillStyle = '#0E1B22'; bmx.fillRect(0, 0, bm.width, bm.height);
    if (!base) return;
    const [ox, oy] = toScreen(bounds.x0, bounds.z0), k = view.z0 / bounds.s;
    bmx.drawImage(base, ox, oy, base.width * k, base.height * k);
    bmx.textAlign = 'center'; bmx.textBaseline = 'middle';
    // labels go down in order of importance; one that would cover another tries below, above, right, left, else is left out
    const used = [];
    const hits = (x, y, w, h) => used.some(u => x < u[0] + u[2] && x + w > u[0] && y < u[1] + u[3] && y + h > u[1]);
    const label = (s, x, y, size, color, gap = 0) => {
      bmx.font = `bold ${size}px system-ui,sans-serif`;
      const w = bmx.measureText(s).width + 6, h = size + 4;
      for (const [dx, dy] of gap ? [[0, gap + h / 2], [0, -gap - h / 2], [gap + w / 2, 0], [-gap - w / 2, 0]] : [[0, 0]]) {
        const a = x + dx - w / 2, b = y + dy - h / 2;
        if (hits(a, b, w, h)) continue;
        used.push([a, b, w, h]);
        bmx.lineWidth = 3; bmx.strokeStyle = '#0E1B22'; bmx.lineJoin = 'round';
        bmx.strokeText(s, x + dx, y + dy); bmx.fillStyle = color; bmx.fillText(s, x + dx, y + dy);
        return;
      }
    };
    const P = G.player?.pos, places = Object.values(G.places || {}), marks = targets.concat(G.net?.markers() || []);
    G.route?.sync();
    const R = P && !G.player.inside && G.route?.count > 1 ? G.route : null;
    if (R) routeLine(bmx, R, view.x, view.z, bm.width / 2, bm.height / 2, view.z0, 9, 5);
    const spot = (x, y, r) => used.push([x - r, y - r, r * 2, r * 2]);
    for (const p of places) { const [x, y] = toScreen(p.x, p.z); dot(bmx, x, y, 9, '#F6E7C8', icon(p.kind)); spot(x, y, 8); }
    for (const t of marks) { const [x, y] = toScreen(t.x, t.z); dot(bmx, x, y, 12, t.color || '#F2A93B', t.letter); spot(x, y, 10); }
    // game pins: one that would cover another steps aside, with a thin line back to its true place
    pinAt.length = 0;
    for (const p of pins()) {
      if (view.z0 < (p.kind === 'stop' ? .9 : p.kind === 'sport' || p.kind === 'fight' ? 0 : .6)) continue;
      const [x, y] = toScreen(p.x, p.z), r = p.kind === 'stop' ? 9 : 13; if (x < -40 || y < -40 || x > bm.width + 40 || y > bm.height + 40) continue;
      let X = x, Y = y; find: for (const d of [0, 24, 40, 58]) for (let a = 0; a < (d ? 8 : 1); a++) { const u = x + Math.sin(a * PI / 4) * d, v = y - Math.cos(a * PI / 4) * d; if (!hits(u - r, v - r, r * 2, r * 2)) { X = u; Y = v; break find; } }
      if (X !== x || Y !== y) { bmx.beginPath(); bmx.moveTo(x, y); bmx.lineTo(X, Y); bmx.lineWidth = 2; bmx.strokeStyle = KIND[p.kind][0]; bmx.stroke(); }
      used.push([X - r, Y - r, r * 2, r * 2]); pinAt.push([p, X, Y]);
    }
    for (const [p, x, y] of pinAt) pinMark(bmx, x, y, p, 12);
    if (P) { const [x, y] = toScreen(P.x, P.z); arrow(bmx, x, y, PI - (G.player.heading || 0), 13); spot(x, y, 10); }
    if (waypoint) { let [x, y] = toScreen(waypoint.x, waypoint.z); const on = pinAt.find(([p]) => p.x === waypoint.x && p.z === waypoint.z); if (on) { x = on[1]; y = on[2]; bmx.beginPath(); bmx.arc(x, y, 19, 0, PI * 2); bmx.lineWidth = 4; bmx.strokeStyle = '#d96bff'; bmx.stroke(); } else { dot(bmx, x, y, 8, '#d96bff'); spot(x, y, 8); } label(waypoint.label || 'Waypoint', x, y, 13, '#f0c2ff', on ? 20 : 10); }
    if (view.z0 > .55) for (const p of places.sort((a, b) => rank(a) - rank(b))) {
      if (view.z0 < .9 && rank(p) > 1) continue;
      const [x, y] = toScreen(p.x, p.z); if (p.name !== waypoint?.label) label(p.name, x, y, 12, '#F6E7C8', 10);
    }
    if (view.z0 > 1) for (const [p, x, y] of pinAt) if (p.name !== waypoint?.label && (p.kind === 'sport' || p.kind === 'fight' || view.z0 > (p.kind === 'stop' ? 3 : 1.6))) label(p.name.replace('Bus stop: ', ''), x, y, 12, KIND[p.kind][0], 14);
    if (view.z0 > 1.8) for (const b of G.data?.buildings || []) {
      if (!b.n || !b.p?.length) continue;
      const cx = b.p.reduce((a, p) => a + p[0], 0) / b.p.length, cz = b.p.reduce((a, p) => a + p[1], 0) / b.p.length;
      if (places.some(p => p.door && Math.hypot(p.x - cx, p.z - cz) < 45)) continue;
      const [x, y] = toScreen(cx, cz); label(b.n, x, y, 11, '#ffd9c9');
    }
    // what the colours mean
    bmx.font = 'bold 12px system-ui,sans-serif'; const kn = Object.keys(KIND).length; let ky = bm.height - 14 - 18 * (kn - 1); bmx.fillStyle = 'rgba(14,27,34,.8)'; bmx.fillRect(8, ky - 14, 134, 18 * kn + 10);
    for (const [c, n] of Object.values(KIND)) { bmx.fillStyle = c; bmx.fillRect(16, ky - 5, 11, 11); bmx.fillStyle = '#F6E7C8'; bmx.textAlign = 'left'; bmx.fillText(n, 34, ky + 1); ky += 18; } bmx.textAlign = 'center';
    // north mark
    const nx = bm.width - 34, ny = bm.height - 40;
    dot(bmx, nx, ny, 22, 'rgba(14,27,34,.85)');
    bmx.beginPath(); bmx.moveTo(nx, ny - 17); bmx.lineTo(nx + 7, ny - 2); bmx.lineTo(nx - 7, ny - 2); bmx.closePath(); bmx.fillStyle = '#ff6a4a'; bmx.fill();
    bmx.font = 'bold 14px system-ui,sans-serif'; bmx.fillStyle = '#F6E7C8'; bmx.fillText('N', nx, ny + 9);
  }
  const rank = p => ({ gate: 0, library: 0, lhc: 0, cdh1: 0, anamudi: 0, shopping: 0, dam: 0, stadium: 1, football: 1, ponmudi: 1, agasthya: 1, sispara: 1, physics: 1, chemistry: 1, biology: 1, math: 1 })[p.id] ?? 2;
  function zoomAt(f, sx = bm.width / 2, sy = bm.height / 2) {
    const wx = view.x + (sx - bm.width / 2) / view.z0, wz = view.z + (sy - bm.height / 2) / view.z0;
    view.z0 = Math.max(.25, Math.min(8, view.z0 * f));
    view.x = wx - (sx - bm.width / 2) / view.z0; view.z = wz - (sy - bm.height / 2) / view.z0;
    drawBig();
  }
  const pointers = new Map(), pinAt = []; let dragged = 0, pinch = 0;
  bm.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY); }, { passive: false });
  bm.addEventListener('pointerdown', e => { bm.setPointerCapture(e.pointerId); pointers.set(e.pointerId, [e.clientX, e.clientY]); if (pointers.size === 1) dragged = 0; pinch = 0; });
  bm.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    dragged += Math.abs(dx) + Math.abs(dy);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoomAt(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      pinch = d;
    } else { view.x -= dx / view.z0; view.z -= dy / view.z0; drawBig(); }
  });
  bm.addEventListener('pointerup', e => {
    const single = pointers.size === 1;
    pointers.delete(e.pointerId); pinch = 0;
    if (!single || dragged > 8) return;
    let best = null, bd = 18;
    for (const p of Object.values(G.places || {})) {
      const [x, y] = toScreen(p.x, p.z), d = Math.hypot(x - e.clientX, y - e.clientY);
      if (d < bd) { bd = d; best = p; }
    }
    for (const [p, x, y] of pinAt) { const d = Math.hypot(x - e.clientX, y - e.clientY); if (d < bd) { bd = d; best = p; } }
    sel.value = best ? best.id : ''; choose(best);
    if (best) setWaypoint(best.x, best.z, best.name);
    else setWaypoint(view.x + (e.clientX - bm.width / 2) / view.z0, view.z + (e.clientY - bm.height / 2) / view.z0, 'Waypoint');
  });
  bm.addEventListener('pointercancel', e => { pointers.delete(e.pointerId); pinch = 0; });
  window.addEventListener('resize', () => { if (isOpen(mapEl)) drawBig(); });

  function bigMap(open = !isOpen(mapEl)) {
    if (open === isOpen(mapEl) || (open && (modal || !playing))) return;
    show(mapEl, open);
    if (open) {
      unlockPointer(); show(phoneEl, false);
      sel.textContent = '';
      el('option', '', sel, 'Places...').value = '';
      for (const p of Object.values(G.places || {})) el('option', '', sel, p.name).value = p.id;
      for (const [k, n] of [['sport', 'Sports'], ['fight', 'Fights'], ['fun', 'Short games'], ['trial', 'Time trials'], ['stop', 'Bus stops']]) { const g = el('optgroup', '', sel); g.label = n; for (const p of pins()) if (p.kind === k) el('option', '', g, p.name).value = p.id; }
      choose(null);
      view.x = G.player?.pos.x || 0; view.z = G.player?.pos.z || 0; view.z0 = 1.2;
      drawBig(); mapFrozen = true; G.freeze?.(true);
    } else if (mapFrozen) { mapFrozen = false; if (!isOpen(pauseEl)) G.freeze?.(false); }
  }
  function setWaypoint(x, z, label) {
    if (x == null) return clearWaypoint();
    waypoint = { x, z, label };
    if (isOpen(mapEl)) drawBig();
  }
  function clearWaypoint() { waypoint = null; if (isOpen(mapEl)) drawBig(); }

  /* ---------- phone ---------- */
  const phoneEl = el('div', 'phone hidden');
  const phoneHead = el('div', 'phonehead', phoneEl);
  el('b', '', phoneHead, 'MaruPhone · 2% battery');
  btn(phoneHead, 'Fight Night', () => { show(phoneEl, false); G.ring.open(); }, 'chip', 'Go to Faculty Fight Night');
  btn(phoneHead, 'X', () => show(phoneEl, false), 'chip', 'Close phone');
  const feed = el('div', 'feed', phoneEl);
  const FEED = [
    ['WhatsApp · Batch Group', 'Anyone has notes? Asking for a friend. The friend is me. Exam is in 20 minutes.'],
    ['WhatsApp · Batch Group', 'Is class cancelled? (sent 47 times, answered 0 times)'],
    ['Mail · Prof. Deadlineswamy', 'Gentle reminder: submit by tonight 11:59. Assignment attached tomorrow.'],
    ['Mail · Project Guide', 'pls fix'],
    ['Mess Menu', 'Breakfast: idli. Lunch: rice. Dinner: idli, but with confidence.'],
    ['Attendance Portal', 'Your attendance is 74.99%. Have a nice day.'],
    ['Attendance Portal', 'Portal is under maintenance from today to forever.'],
    ['WhatsApp · Hostel Wing', 'Who took my bucket. I have your name. I mean I have a guess.'],
    ['Mail · Accounts', 'PhD stipend has been processed. (Draft saved, not sent.)'],
    ['Security Bhaiya', 'Monkeys are not allowed in rooms. Monkeys have not read this.'],
    ['Weather', 'Rain. Then rain. Then surprise: rain.'],
    ['Library', 'WiFi is working on one chair only. First come, first serve.'],
    ['Dr. Surprise Kutty', 'No quiz today. :)'],
    ['Mummy', 'Ate food? Why are you online at 3 AM? Ate food?'],
    ['Mail · Prof. Relative Grading', 'Class average is high. This has been corrected.'],
    ['WhatsApp · Batch Group', 'Leech in my shoe, mast. New lab partner.']
  ];
  const notes = [];
  function phone() {
    if (isOpen(phoneEl)) return show(phoneEl, false);
    if (modal || !playing) return;
    unlockPointer();
    feed.textContent = '';
    btn(feed, 'Campus sports', () => { show(phoneEl, false); G.fun.sports(); }, 'btn big');
    btn(feed, 'Quick Fun', () => { show(phoneEl, false); G.quick.menu(); }, 'btn big');
    btn(feed, 'Party night: Indoor Stadium', () => { show(phoneEl, false); G.fun.start('club'); }, 'btn big');
    btn(feed, 'Crime (fictional)', () => { show(phoneEl, false); G.heist.menu(); }, 'btn big');
    btn(feed, 'Radio: next station', () => toast('Radio: ' + G.audio.radio(true)), 'btn'); btn(feed, 'Music', () => { show(phoneEl, false); panel('music'); }, 'btn');
    const items = [...notes.slice(-5).reverse().map(t => ['Recent', t]), ...[...FEED].sort(() => Math.random() - .5).slice(0, 9)];
    for (const [who, msg] of items) { const c = el('div', 'msg', feed); el('b', '', c, who); el('span', '', c, msg); }
    show(phoneEl, true);
  }

  /* ---------- title, pause, panels ---------- */
  const titleEl = el('div', 'screen title hidden');
  const poster = p => { const d = el('div', 'poster', p), im = el('img', '', d); im.alt = ''; im.decoding = 'async'; im.onerror = () => d.remove(); im.src = 'assets/home.webp'; }; poster(titleEl);
  const tbox = el('div', 'titlebox', titleEl);
  el('h1', 'logo', tbox, 'GTA IISER TVM');
  el('p', 'tagline', tbox, 'An unofficial, fan-made campus game');
  const menu = el('div', 'menu', tbox);
  let onPlayCb = null;
  const playBtn = btn(menu, 'Play', () => {
    G.audio?.unlock?.();
    show(titleEl, false); show(hud, true); playing = true;
    if (!G.guide?.due()) showHint(G.isTouch ? 'Left thumb to walk, push far to run · right thumb to look · tap PUNCH 4 times' : 'WASD move · mouse to look · click to punch · right click to block · E interact · X full screen · M map · P phone · Esc pause', 8);
    onPlayCb?.(); G.emit?.('play');
  }, 'btn big');
  fsButton(menu, 'btn'); fsLabel();
  btn(menu, 'Play with a friend', () => panel('friend'));
  btn(menu, 'Controls', () => panel('controls'));
  btn(menu, 'Settings', () => panel('settings'));
  btn(menu, 'Credits', () => panel('credits'));

  const panelEl = el('div', 'screen panel hidden');
  const pbox = el('div', 'card', panelEl);
  const ptitle = el('h2', '', pbox), pbody = el('div', '', pbox);
  btn(pbox, 'Back', () => show(panelEl, false));
  let quality = G.picked || 'med';
  // ---- online room: name, look, code, invite link, who is here
  const mem = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } }, invite = () => (location.hash.match(/room=([A-Za-z0-9]{4,8})/) || [])[1]?.toUpperCase() || '';
  let sayBtn = null, school = 'physics';
  // ---- the real faculty, with what they work on
  function guide() {
    const tabs = el('div', 'says', pbody), list = el('div', 'fac', pbody), draw = () => { [...tabs.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.k === school)); list.textContent = ''; for (const [n, a] of FACULTY[school]) { const r = el('div', 'kv', list); el('b', '', r, n); el('span', '', r, a); } list.scrollTop = 0; };
    for (const k in SCHOOL) btn(tabs, SCHOOL[k], () => { school = k; draw(); }, 'chip').dataset.k = k; draw();
    el('small', '', pbody, 'Real names and research areas from the public pages of iisertvm.ac.in (28 December 2026). The professors who walk and fight in the game are invented.');
  }
  // ---- a room for friends: the code, ways to send it, who is here and how well you are connected
  let autoPick = false, pingT = 0;
  function online(friend) {
    const N = G.net; if (!N) { el('p', '', pbody, 'Wait for the campus to finish loading.'); return; }
    const copy = async (t, what) => { try { await navigator.clipboard.writeText(t); toast(what + ' copied.', 'good'); } catch { toast('Could not copy. The code is ' + N.code, 'bad'); } };
    if (N.online) {
      const ps = [...N.peers.values()];
      el('p', '', pbody, N.status === 'fail' ? N.reason : ps.length ? 'Your friend is here. Press Play and choose a game.' : 'Room is open. Send the code or link, and keep this page open.'); el('div', 'roomcode', pbody, N.code);
      const text = 'Play with me on GTA IISER TVM. Room code ' + N.code, r = el('div', 'says', pbody);
      if (navigator.share) btn(r, 'Share…', () => navigator.share({ title: 'GTA IISER TVM', text, url: N.link() }).catch(() => { }), 'chip');
      btn(r, 'WhatsApp', () => open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + N.link()), '_blank', 'noopener'), 'chip'); btn(r, 'Copy link', () => copy(N.link(), 'Invite link'), 'chip'); btn(r, 'Copy code', () => copy(N.code, 'Code'), 'chip');
      const line = p => { const v = N.via(p); return (v === 'direct' ? 'Direct' : v === 'relay' ? 'Via relay' : 'Connecting…') + (p.rtt && v !== 'none' ? ' · ' + Math.round(p.rtt) + ' ms' : ''); };
      for (const p of ps) { const k = el('div', 'kv', pbody); el('b', '', k, p.name); const t = el('span', '', k, line(p)); btn(k, 'Play', () => { show(panelEl, false); N.duel.pick(p.id); }, 'chip'); const tm = setInterval(() => { if (!t.isConnected) return clearInterval(tm); t.textContent = line(p); }, 1000); }
      if (!ps.length && N.status !== 'fail') { const hint = el('small', '', pbody, 'Looking for your friend… It can take up to half a minute.'); setTimeout(() => { if (hint.isConnected) hint.textContent = 'Nobody yet. Check that your friend has this page open and typed exactly ' + N.code + '. On college Wi-Fi, try mobile data.'; }, 30000); }
      const f = el('div', 'says', pbody); if (N.status === 'fail') btn(f, 'Try again', () => { N.retry(); panel(panelEl.dataset.which); }, 'chip'); btn(f, 'Leave room', () => { autoPick = false; N.stop(); panel(panelEl.dataset.which); }, 'chip');
      if (ps.length) { const say = el('div', 'says', pbody); N.SAY.forEach((t, i) => btn(say, t[1], () => { N.say(i); show(panelEl, false); if (isOpen(pauseEl)) pause(false); }, 'chip', t[2])); }
      return;
    }
    const row = (t, v, max, ph) => { const r = el('div', 'kv', pbody); el('label', '', r, t); const i = el('input', '', r); i.value = v; i.maxLength = max; i.placeholder = ph; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('aria-label', t); return i; };
    const nm = row('Your name', mem('mm-name') || '', 14, 'Nickname'); let look = +(mem('mm-look-as') || 0); const l = el('div', 'kv', pbody); el('b', '', l, 'Friends see you as'); const lg = el('span', '', l), lb = N.LOOKS.map((q, i) => btn(lg, q[2], () => { look = i; lb.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); }, 'chip')); lb.forEach((b, j) => b.setAttribute('aria-pressed', j === look));
    const go = async code => { G.audio?.unlock?.(); mem('mm-name', nm.value); mem('mm-look-as', look); autoPick = true; const t = ptitle.textContent; ptitle.textContent = 'CONNECTING'; await N.start(code, nm.value, look); ptitle.textContent = t; if (isOpen(panelEl)) panel(panelEl.dataset.which); gotFriend(); };
    const join = () => cd.value.trim().length < 4 ? toast('Type the room code first.', 'bad') : go(cd.value);
    let cd; if (friend && invite()) { btn(pbody, 'Join your friend', () => go(invite()), 'btn big'); el('p', '', pbody, 'Room ' + invite()); cd = { value: invite() }; }
    else { btn(pbody, 'Create a room', () => go(''), 'btn big'); cd = row('Room code', invite() || (() => { try { return sessionStorage.getItem('mm-room') || ''; } catch { return ''; } })(), 8, 'From your friend'); btn(pbody, 'Join room', join, 'btn'); }
    el('small', '', pbody, 'Up to 8 players. When your browsers can connect directly, people in the room can technically see your internet address; otherwise messages go sealed through a free public server. Share the code only with friends.');
  }
  // as soon as somebody turns up, go straight to choosing a game
  function gotFriend() { if (!autoPick || !G.net?.peers.size || ptitle.textContent === 'CONNECTING') return; autoPick = false; show(panelEl, false); G.net.duel.pick(); }
  function panel(which) {
    ptitle.textContent = which === 'guide' ? 'FACULTY AND RESEARCH' : which === 'soundcredits' ? 'SOUND CREDITS' : which === 'friend' ? 'PLAY WITH A FRIEND' : which.toUpperCase(); pbody.textContent = '';
    panelEl.dataset.which = which; if (which === 'guide') guide(); else if (which === 'music' || which === 'soundcredits') audioMenu(G, which, pbody, el, btn, panel); else if (which === 'online' || which === 'friend') online(which === 'friend'); else if (which === 'controls') {
      for (const [k, v] of (G.isTouch
        ? [['Left thumb', 'Move / steer. Push far to run'], ['Right thumb', 'Look'], ['JUMP', 'Jump'], ['PUNCH', 'Tap 4 times: jab, cross, hook, uppercut'], ['BLOCK', 'Hold. Press just before a punch lands for a perfect block'], ['FULL SCREEN', 'Top left button'], ['Big gold button', 'Talk, enter, ride, start mission'], ['HORN / BRAKE / GET OFF', 'While riding'], ['Minimap', 'Open map']]
        : [['WASD / arrows', 'Move / drive'], ['Mouse', 'Look'], ['Shift', 'Run'], ['Space', 'Jump / brake'], ['E', 'Interact'], ['Click / G', 'Punch. 4 in a row: jab, cross, hook, uppercut'], ['Right click / Q', 'Hold to block. Press just before a punch lands for a perfect block'], ['X', 'Full screen on / off'], ['F', 'Get on or off cycle, auto, jeep'], ['H', 'Bell / horn'], ['In a car', 'Space hand brake, C camera view, L headlights'], ['R', 'Change music'], ['N / L', 'Day, golden hour, night / rain'], ['1 to 6', 'Quick messages when online'], ['M', 'Map'], ['P', 'Phone'], ['Esc', 'Pause']])) {
        const r = el('div', 'kv', pbody); el('b', '', r, k); el('span', '', r, v);
      }
    } else if (which === 'settings') {
      const q = el('div', 'kv', pbody); el('b', '', q, 'Quality');
      const g = el('span', '', q);
      const bs = ['low', 'med', 'high'].map(v => btn(g, v, () => {
        quality = v; G.emit?.('quality', v); bs.forEach(b => b.setAttribute('aria-pressed', b.textContent === v));
      }, 'chip', 'Quality ' + v));
      bs.forEach(b => b.setAttribute('aria-pressed', b.textContent === quality));
      const l = el('div', 'kv', pbody); el('b', '', l, 'Look speed'); const lg = el('span', '', l), ls = [['slow', .6], ['normal', 1], ['fast', 1.6]].map(([t, v]) => { const b = btn(lg, t, () => { api.lookSpeed = v; try { localStorage.setItem('mm-look', v); } catch { } ls.forEach(q => q[0].setAttribute('aria-pressed', q[1] === v)); }, 'chip', 'Look speed ' + t); b.setAttribute('aria-pressed', v === api.lookSpeed); return [b, v]; });
      const s = el('div', 'kv', pbody); el('b', '', s, 'Sound');
      const sb = btn(el('span', '', s), G.audio?.muted ? 'Off' : 'On', () => {
        const m = !G.audio?.muted; G.audio?.setMuted?.(m); sb.textContent = m ? 'Off' : 'On';
      }, 'chip', 'Toggle sound');
      const mu = el('div', 'kv', pbody); el('b', '', mu, 'Music and voices'); btn(el('span', '', mu), 'Choose', () => panel('music'), 'chip', 'Music and voices');
      prefRows(G, pbody, el, btn); G.drive?.rows(pbody, el, btn);
    } else {
      for (const t of ['Map data (c) OpenStreetMap contributors, ODbL', 'Terrain: Mapzen / SRTM', 'Rendering: Three.js', 'Online play: Trystero (MIT) browser to browser; public MQTT brokers by EMQX and HiveMQ as a fallback', 'People and motion: Microsoft Rocketbox (MIT)', 'Ground, wall, leaf and sky photos: Poly Haven (CC0)', 'Faculty boards: names from the public pages of iisertvm.ac.in', 'Maths Block made for the School of Mathematics, IISER TVM. The profs walking around in it are invented.', 'Fan-made parody, not affiliated with IISER Thiruvananthapuram. Everyone who talks is made up, except Vansh.']) el('p', '', pbody, t);
    }
    panelEl.dataset.which = which; show(panelEl, true);
  }

  const pauseEl = el('div', 'screen pause hidden');
  const pz = el('div', 'card', pauseEl);
  el('h2', '', pz, 'PAUSED');
  el('p', '', pz, 'Attendance is still being counted.');
  btn(pz, 'Resume', () => pause(false), 'btn big');
  btn(pz, 'Map', () => { pause(false); bigMap(true); });
  nightPause = btn(pz, 'Night mode: off', nightToggle, 'btn'); nightWas = undefined;
  fsButton(pz, 'btn'); fsLabel();
  btn(pz, "Today's trial", () => { pause(false); G.share.daily(); });
  btn(pz, 'Fun missions', () => { pause(false); G.fun.menu(); });
  btn(pz, 'Sports', () => { pause(false); G.fun.sports(); });
  btn(pz, 'Quick Fun', () => { pause(false); G.quick.menu(); });
  btn(pz, 'Photo mode', () => { pause(false); G.share.photo(); });
  btn(pz, 'Fight Night', () => { pause(false); G.ring.open(); });
  btn(pz, 'Online', () => panel('online'));
  btn(pz, 'Faculty', () => panel('guide'));
  btn(pz, 'Controls', () => panel('controls'));
  btn(pz, 'Settings', () => panel('settings'));
  btn(pz, 'Music', () => panel('music'));
  btn(pz, 'Restart mission', () => { pause(false); G.emit?.('restartMission'); });
  function pause(on) {
    if (on === isOpen(pauseEl) || !playing || (on && modal)) return;
    show(pauseEl, on); if (!on) show(panelEl, false);
    if (G.state) G.state.paused = on;
    G.freeze?.(on); G.emit?.('pause', on);
    if (on) unlockPointer();
  }

  /* ---------- quiz & choice ---------- */
  function openModal(cls) {
    bigMap(false); show(phoneEl, false); unlockPointer();
    const m = el('div', 'screen modal ' + cls);
    G.freeze?.(true);
    return m;
  }
  const closeModal = m => { m.remove(); modal = null; G.freeze?.(false); };
  const waitFree = make => modal ? modal.done.then(() => waitFree(make)) : make();

  function quiz({ title = 'Surprise Quiz', questions = [], secs = 15 } = {}) {
    return waitFree(() => {
      let resolve;
      const promise = new Promise(r => resolve = r);
      const m = openModal('quiz'), box = el('div', 'card', m);
      el('h2', '', box, title);
      const count = el('div', 'qcount', box), time = el('i', '', el('div', 'qtime', box));
      const q = el('p', 'q', box), opts = el('div', 'opts', box), burn = el('p', 'burn', box);
      burn.setAttribute('role', 'status');
      let i = -1, right = 0, left = 0, answered = true, iv = 0, to = 0, buttons = [];
      const answer = k => {
        if (answered) return;
        answered = true; clearInterval(iv);
        const item = questions[i], ok = k === item.answer; G.audio.meme?.(ok ? 'ding' : Math.random() < .4 ? 'kya' : 'wrong', { vol: .8 });
        if (ok) right++;
        buttons.forEach((b, j) => { b.disabled = true; if (j === item.answer) b.classList.add('right'); else if (j === k) b.classList.add('wrong'); });
        burn.textContent = (k < 0 ? 'Time up. ' : ok ? 'Correct. ' : 'Wrong. ') + (item.burn || '');
        to = setTimeout(next, 2200);
      };
      const next = () => {
        if (++i >= questions.length) {
          const score = questions.length ? right / questions.length : 1;
          closeModal(m); resolve(score); return;
        }
        const item = questions[i];
        count.textContent = `Question ${i + 1}/${questions.length} · press 1-4`;
        q.textContent = item.q; burn.textContent = ''; opts.textContent = '';
        buttons = item.options.map((o, k) => btn(opts, `${k + 1}. ${o}`, () => answer(k), 'opt'));
        answered = false; left = secs; time.style.width = '100%';
        iv = setInterval(() => {
          if (isOpen(pauseEl) || document.hidden) return;
          left -= .1; time.style.width = Math.max(0, left / secs * 100) + '%';
          if (left <= 0) answer(-1);
        }, 100);
      };
      modal = { done: promise, key: k => { if (k < buttons.length) answer(k); } };
      G.audio?.quizAlarm?.();
      next();
      return promise;
    });
  }

  function choice(title, options = []) {
    return waitFree(() => {
      let resolve;
      const promise = new Promise(r => resolve = r);
      const m = openModal('choice'), box = el('div', 'card', m);
      el('h2', '', box, title);
      const pick = k => { if (k >= options.length || !m.isConnected) return; closeModal(m); resolve(k); };
      options.forEach((o, k) => btn(box, `${k + 1}. ${o}`, () => pick(k), 'opt'));
      modal = { done: promise, key: pick };
      return promise;
    });
  }

  window.addEventListener('keydown', e => {
    if (/INPUT/.test(e.target.tagName)) return; if (modal) { const k = '1234'.indexOf(e.key); if (k >= 0) modal.key(k); return; }
    if (!playing || e.repeat) return;
    if (e.code === 'KeyM') { pause(false); bigMap(); }
    else if (e.code === 'KeyP') { if (!G.state?.paused && !isOpen(mapEl)) phone(); }
    else if (e.code === 'Escape') {
      if (isOpen(panelEl)) return show(panelEl, false);
      if (isOpen(mapEl)) bigMap(false);
      else if (isOpen(phoneEl)) show(phoneEl, false);
      else pause(!isOpen(pauseEl));
    }
  });

  /* ---------- small HUD calls ---------- */
  function toast(text, kind = 'info') {
    const t = el('div', 'toast ' + kind, toasts, text);
    notes.push(text); if (notes.length > 20) notes.shift();
    while (toasts.children.length > 3) toasts.firstChild.remove();
    setTimeout(() => t.remove(), 5200);
  }
  function showHint(text, secs) {
    hint.textContent = text; show(hint, true); clearTimeout(hintT);
    hintT = setTimeout(() => show(hint, false), secs * 1000);
  }
  function subtitle(name, text, secs = 4) {
    clearTimeout(subT);
    if (!text) return show(sub, false);
    subName.textContent = name ? name + ': ' : ''; subText.textContent = text; show(sub, true);
    subT = setTimeout(() => show(sub, false), secs * 1000);
  }
  // on phones one button changes with what is in front of you
  function steal(t) { if (!stealBtn || t === stealT) return; stealT = t; stealBtn.textContent = t; show(stealBtn, !!t); }
  function prompt(text) { if (useBtn) { const riding = !!G.player?.vehicle, w = text && !riding ? text.split(' ')[0].toUpperCase() : ''; setText(useBtn, w === 'GO' ? 'GO' : w === 'GET' ? 'OFF' : w); show(useBtn, !!w); if (riding) text = null; } setText(promptEl, text || ''); if (isOpen(promptEl) !== !!text) show(promptEl, !!text); }
  function mission(title, obj) {
    if (!title && !obj) return show(objective, false);
    setText(objTitle, title || ''); setText(objText, obj || ''); show(objective, true);
  }
  function timer(secs) {
    if (secs == null) { if (isOpen(timerEl)) show(timerEl, false); return; }
    const s = Math.max(0, Math.ceil(secs)); if (s === 10 && cache.get('secs') > 10) G.audio.meme?.('cooker', { vol: .7, every: 20 }); cache.set('secs', s);
    setText(timerEl, `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
    if (!isOpen(timerEl)) show(timerEl, true);
    if (timerEl.classList.contains('low') !== s <= 15) timerEl.classList.toggle('low', s <= 15);
  }
  function banner(kind, title, subline) {
    bannerEl.className = 'banner ' + (kind || 'info');
    bannerTitle.textContent = title || ''; bannerSub.textContent = subline || '';
    clearTimeout(bannerT); bannerT = setTimeout(() => show(bannerEl, false), 4200);
  }
  function setLoading(p, text) {
    const v = p > 1 ? p / 100 : p;
    show(loading, v < 1);
    loadBar.style.width = Math.round(Math.max(0, Math.min(1, v)) * 100) + '%';
    if (text) loadText.textContent = text, nextJoke();
  }
  function title(onPlay) {
    onPlayCb = onPlay; playing = false;
    show(loading, false); show(hud, false); show(titleEl, true); G.emit?.('title', { play: playBtn });
  }
  function update(dt = 0) {
    if (!playing) return;
    const s = G.state || {};
    const mins = ((Math.floor(s.clock || 0) % 1440) + 1440) % 1440;
    setText(clockEl, `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`);
    const [money, cg] = rewards(s.money || 0, s.cgpa ?? 0, dt);
    setText(moneyEl, '₹' + Math.round(money));
    const at = s.attendance ?? 0, caf = s.caffeine ?? 0;
    setMeter(mCgpa, cg, 10, cg.toFixed(2), cg < 5);
    setMeter(mAtt, at, 100, Math.round(at) + '%', at < 75);
    setMeter(mCaf, caf, 100, String(Math.round(caf)), false);
    const w = Math.round(s.warnings || 0);
    if (w !== lastWarn) { lastWarn = w; envs.forEach((e, i) => e.classList.toggle('on', i < w)); envRow.classList.toggle('wanted', w >= 5); }
    nightShow();
    const riding = !!G.player?.vehicle;
    if (riding !== lastRiding) { lastRiding = riding; footBtns.forEach(b => show(b, !riding)); rideBtns.forEach(b => show(b, riding)); touch.held.clear(); }
    const P = G.player?.pos;
    if (waypoint && P && !G.player.inside && Math.hypot(P.x - waypoint.x, P.z - waypoint.z) < 8) { clearWaypoint(); toast('Waypoint reached.'); }
    mmClock += dt;
    if (mmClock > .05) { mmClock = 0; drawMini(); }
  }

  const districtEl = el('div', 'district hidden', hud); let districtT;
  function district(name) { districtEl.textContent = name; show(districtEl, false); void districtEl.offsetWidth; show(districtEl, true); clearTimeout(districtT); districtT = setTimeout(() => show(districtEl, false), 3000); }

  // comic word that jumps out of a hit
  function pop(text, at, big) {
    const v = at.clone().project(G.camera); if (v.z > 1) return;
    const e = el('div', 'pow' + (big ? ' big' : ''), hud, text); const wide = innerWidth; if (e.offsetWidth * 1.2 > wide) e.style.fontSize = (parseFloat(getComputedStyle(e).fontSize) * wide / (e.offsetWidth * 1.25)) + 'px'; const half = e.offsetWidth * .59 + 4; e.style.left = Math.max(half, Math.min(wide - half, (v.x + 1) / 2 * wide)) + 'px'; e.style.top = Math.min(80, Math.max(14, (1 - v.y) * 50 - 7)) + '%'; e.style.setProperty('--r', (Math.random() * 20 - 10 | 0) + 'deg');
    setTimeout(() => e.remove(), big ? 1000 : 600);
  }

  let savedLook; try { savedLook = +localStorage.getItem('mm-look'); } catch { }
  const api = {
    lookSpeed: savedLook || 1, guide(k) { if (FACULTY[k]) school = k; unlockPointer(); panel('guide'); }, panel, fight: fightBars, net() { sayBtn = btn(topBtns, 'SAY', () => { unlockPointer(); panel('online'); }, 'chip say-btn hidden', 'Friends and quick messages'); G.on('net', N => { show(sayBtn, N.online); sayBtn.textContent = N.peers.size ? 'FRIENDS ' + N.peers.size : 'ROOM ' + N.code; if (isOpen(panelEl) && (panelEl.dataset.which === 'online' || panelEl.dataset.which === 'friend') && ptitle.textContent !== 'CONNECTING') panel(panelEl.dataset.which); gotFriend(); }); if (invite()) setTimeout(() => { if (!playing) panel('friend'); }, 400); },
    enterGame() { show(panelEl, false); if (!playing) playBtn.click(); else api.closeAll(); }, closeAll() { show(panelEl, false); if (isOpen(pauseEl)) pause(false); if (isOpen(mapEl)) bigMap(false); }, pop, fullscreen, update, title, prompt, steal, subtitle, toast, mission, timer, banner, quiz, choice, phone, bigMap,
    setWaypoint, clearWaypoint, clear: clearWaypoint, touch, setLoading, district,
    get waypoint() { return waypoint; }, get targets() { return targets; },
    setTargets(list) { targets = list || []; if (isOpen(mapEl)) drawBig(); },
    get busy() { return !!modal || isOpen(mapEl) || isOpen(pauseEl) || isOpen(panelEl); },
    get playing() { return playing; }
  };
  return api;
}
