// The two short capers, "Phone in the Exam" and "The Paper Leak": their markers, shared screen bits and the rule that only one thing runs at a time.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createExam } from './exam.js';
import { createLeak } from './leak.js';
import { SPORTS } from './sports.js';
import { createClub } from './club.js';

const CSS = `.fun-hud,.fun-hud div{box-sizing:border-box}.fun-hud{position:fixed;inset:0;pointer-events:none;z-index:30;color:#f6e7c8}.fun-hud .off{display:none!important}
.fun-top{position:absolute;left:50%;top:calc(8px + var(--sat));transform:translateX(-50%);width:min(360px,62vw);background:rgba(14,27,34,.9);border:1px solid rgba(242,169,59,.5);border-radius:10px;padding:7px 10px;text-align:center;font-size:13px}
.fun-meter{display:flex;align-items:center;gap:6px;margin-top:4px;font-size:11px;text-align:left}.fun-meter span{width:62px}.fun-meter i{flex:1;height:8px;border-radius:4px;background:#0006;overflow:hidden}.fun-meter b{display:block;height:100%;width:0}
.fun-btn{pointer-events:auto;font:inherit;font-weight:700;color:#f6e7c8;background:#24414d;border:1px solid #f2a93b88;border-radius:8px;padding:8px 12px;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}
.fun-q{position:absolute;left:calc(10px + var(--sal));bottom:calc(10px + var(--sab));width:min(400px,58vw);background:rgba(14,27,34,.92);border-radius:10px;padding:9px;display:flex;flex-direction:column;gap:5px;font-size:13px}.fun-q .fun-btn{text-align:left;padding:7px 10px}
.fun-peek{position:absolute;right:calc(16px + var(--sar));bottom:calc(16px + var(--sab));width:104px;height:104px;border-radius:50%;background:#b04a33;font-size:14px}
.fun-phone{position:absolute;right:calc(136px + var(--sar));bottom:calc(16px + var(--sab));width:min(190px,30vw);background:#0b1216;border:3px solid #3a4a52;border-radius:16px;padding:10px 9px;font:12px monospace;color:#8ff0b0;white-space:pre-line}
.fun-warn{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);font-weight:900;font-size:clamp(20px,5vmin,34px);color:#fff;background:#c2261de8;border-radius:10px;padding:8px 18px;white-space:nowrap}
.fun-ring{position:absolute;left:50%;top:52%;transform:translate(-50%,-50%);background:#e0a62c;color:#1b1b1b;font-size:17px;padding:14px 20px;animation:funring .2s infinite alternate}@keyframes funring{to{margin-left:8px}}
.fun-card{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#0e1b2288;pointer-events:auto;padding:10px}.fun-card>div{background:#f6e7c8;color:#1b2a30;border-radius:12px;padding:16px 20px;width:min(440px,94vw);max-height:94vh;overflow:auto;text-align:center}.fun-card h2{margin:0 0 8px;font-size:22px}.fun-card p{margin:0 0 12px;font-size:14px;line-height:1.4;white-space:pre-line}.fun-card .fun-btn{margin:3px 4px;background:#16382c}
@media (orientation:portrait){.fun-top{top:calc(52px + var(--sat));width:92vw}.fun-q{width:calc(100vw - 20px);bottom:calc(150px + var(--sab))}.fun-phone{width:200px}}
body.fun-on .stats,body.fun-on .minimap,body.fun-on .objective,body.fun-on .district,body.fun-on .guide,body.fun-on .nextgoal,body.fun-on .foe,body.fun-on .touch .pad{display:none!important}body.fun-exam .touch{display:none!important}
body.fun-on .toasts{top:calc(130px + var(--sat))}@media (pointer:coarse) and (orientation:landscape){body.fun-on .subtitle{bottom:auto;top:calc(100px + var(--sat))}}body.fun-exam .subtitle{bottom:auto;top:calc(130px + var(--sat))}@media (orientation:portrait){body.fun-exam .subtitle{top:calc(180px + var(--sat))}body.fun-on .toasts{top:calc(262px + var(--sat))}}
@media (max-height:430px){.fun-top{width:270px;padding:4px 8px;font-size:12px}.fun-meter{margin-top:2px}.fun-top .fun-btn{position:absolute;left:100%;top:0;margin:0 0 0 6px!important}body.fun-on .toasts{top:calc(8px + var(--sat));max-width:184px}body.fun-on .subtitle{bottom:auto;top:calc(68px + var(--sat));max-width:52vw}}`;

export function createFun(G, I) {
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));
  const P = G.player, el = (tag, cls, parent, text) => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; parent?.appendChild(n); return n; };
  const hud = el('div', 'fun-hud', document.body);
  const show = (n, on) => n.classList.toggle('off', !on);
  const txt = (n, v) => { if (n._v !== v) { n._v = v; n.textContent = v; } };
  const btn = (p, text, fn, cls = '') => { const b = el('button', 'fun-btn ' + cls, p, text); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); G.audio?.ui(); b.blur(); fn(); }); return b; };
  const meter = (p, name, color) => { const m = el('div', 'fun-meter', p); el('span', '', m, name); const b = el('b', '', el('i', '', m)); b.style.background = color; return v => { const w = Math.round(Math.max(0, Math.min(100, v))) + '%'; if (b._w !== w) b.style.width = b._w = w; }; };
  const free = () => { if (document.pointerLockElement) document.exitPointerLock(); };
  let card = null;
  const closeCard = () => { card?.remove(); card = null; };
  const showCard = (title, text, buttons) => { closeCard(); free(); card = el('div', 'fun-card', hud); const c = el('div', '', card); el('h2', '', c, title); el('p', '', c, text); for (const [t, fn] of buttons) btn(c, t, () => { closeCard(); fn?.(); }); };
  const last = {};
  // a Hindi line with its English caption, never the same one twice running
  const say = (cast, name, key, pool) => { let i = Math.random() * pool.length | 0; if (i === last[key]) i = (i + 1) % pool.length; last[key] = i; const l = pool[i], t = `${l.rom} \u2014 ${l.en}`; G.ui.subtitle(name, t, 3 + t.length * .025); G.audio.say(cast, l); return i; };

  let cur = null, saved = null;
  const api = { active: false, offer: null, get seated() { return !!cur?.seated; }, get current() { return cur?.id || null; }, game: id => games.find(g => g.id === id) };
  const ctx = { G, I, hud, el, btn, show, txt, meter, showCard, closeCard, say, free, get card() { return !!card; }, end: () => end(true), again: () => { const { id } = cur, m = mode; end(true); start(id, m); } };
  let mode, duel = null; const games = [createExam(ctx), createLeak(ctx), createClub(ctx), ...SPORTS.map(c => c(ctx))];

  // two: the duel object from js/duel.js when a friend is on the other side
  function start(id, m, two) {
    const g = games.find(q => q.id === id);
    if (!g || cur || !G.ui.playing) return false;
    if (G.missions.current || G.trials.active || G.ring?.active || G.quick?.active || P.human.down) { G.ui.toast('Ek kaam at a time. Finish what you are doing first.'); return false; }
    saved = { inside: P.inside, pos: P.pos.clone(), h: P.heading, caffeine: G.state.caffeine };
    G.leaveVehicle(); free(); G.ui.clearWaypoint?.();
    cur = g; mode = m; duel = two || null; api.active = true; document.body.classList.add('fun-on', 'fun-' + id);
    G.guide?.skip?.(); g.start(m, duel, duel?.resume); api.offer = null; if (g.sport) G.audio.meme?.('chalo', { chance: .6, every: 30 });
    return true;
  }
  // restore: back to where it began (not when a mission or a trial has already taken the player elsewhere)
  function end(restore) {
    if (!cur) return;
    const g = cur; cur = null; api.active = false; closeCard(); const two = duel; duel = null; two?.leave(); g.stop(); document.body.classList.remove('fun-on', 'fun-' + g.id); G.ui.subtitle('', '');
    if (!restore) return;
    if (P.inside === g.room) G.enter(null);
    if (saved.inside) G.enter(saved.inside); else if (P.inside) G.enter(null);
    if (saved.inside) { P.pos.copy(saved.pos); P.heading = saved.h; } else G.teleport(saved.pos.x, saved.pos.z, saved.h);
  }
  const quit = () => { if (!cur) return; const sport = cur.sport, bye = cur.bye, two = duel?.alive; end(true); G.audio.meme?.('tata', { every: 20 }); G.ui.toast(two ? 'You left the match.' : sport ? 'Walked off. It goes in the books as rain.' : bye || 'Caper abandoned. Nobody saw anything.'); };
  addEventListener('keydown', e => {
    if (!cur || e.repeat || !G.ui.playing || G.state.paused) return;
    if (e.code === 'Backspace') quit(); else if (!card) cur.key?.(e.code, e); else if (e.code === 'Enter') { e.preventDefault(); card.querySelector('button')?.click(); }
  });
  addEventListener('keyup', e => { if (cur && !card) cur.keyup?.(e.code); });
  G.on('restartMission', () => end(true));

  // one post-and-sign marker for each
  const marks = games.map(g => {
    const p = g.at?.() || G.places[g.place] || G.places.lhc, q = G.physics.resolve(p.x + (g.off?.[0] || 0), p.z + (g.off?.[1] || 0), 1.4); g.x = q.x; g.z = q.z;
    const paint = (geo, c) => { geo = geo.toNonIndexed(); const col = new THREE.Color(c), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(a, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
    const parts = [paint(new THREE.TorusGeometry(1.1, .09, 6, 28).rotateX(Math.PI / 2).translate(0, .15, 0), g.color), ...g.icon().map(([geo, c]) => paint(geo, c))];
    const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ vertexColors: true })); m.position.set(q.x, G.heightAt(q.x, q.z), q.z); G.scene.add(m); return m;
  });

  function menu() {
    if (cur) return showCard('Already busy', 'One caper at a time.', [['Carry on', null], ['Quit it', quit]]);
    showCard('Fun missions', 'Short, silly, under 90 seconds each.', [...games.filter(g => !g.sport).map(g => [g.name, () => start(g.id)]), ['Back', null]]);
    G.state.paused = false;
  }

  // sports: one card with them all, then the choices each one offers
  const sports = () => {
    if (cur) return menu(); if (!G.ui.playing) return;
    showCard('Campus sports', 'Real rules, unreal umpiring. Pick one and you are taken there.', [...games.filter(g => g.sport).map(g => [g.name, () => play(g.id)]), ['Back', null]]);
  };
  const play = id => { const g = games.find(q => q.id === id); if (!g?.modes) return start(id); const two = g.online ? [...(G.net?.peers.values() || [])].slice(0, 4) : []; showCard(g.name, g.how, [...two.map(p => ['Play against ' + p.name, () => G.net.duel.setup(id, p.id)]), ...g.modes.map(([k, n]) => [n, () => start(id, k)]), ['Back', null]]); };

  let t = 0;
  function update(dt) {
    t += dt; api.offer = null;
    for (let i = 0; i < marks.length; i++) {
      const m = marks[i], g = games[i], d = Math.hypot(g.x - P.pos.x, g.z - P.pos.z);
      m.visible = !P.inside && !cur && d < 160;
      if (!m.visible) continue;
      m.rotation.y = t * 1.2;
      if (d < 2.4 && !P.vehicle && !G.missions.current && !G.trials.active) api.offer = { text: 'Play: ' + g.name, fn: () => g.sport ? play(g.id) : start(g.id) };
    }
    if (!cur) return;
    if (G.missions.current || G.trials.active || (P.inside || null) !== (cur.room || null)) { end(false); return; }
    hud.style.display = G.state.paused || G.ui.busy ? 'none' : '';
    // a friend does not stop when you open a menu, so neither does a match against one
    if (duel?.alive || (!G.state.paused && !G.ui.busy)) { for (let i = G.debug.speed | 0 || 1; i > 0 && cur; i--) cur.update(dt); }
    else cur.idle?.();
  }
  return Object.assign(api, { update, start, quit, menu, sports, play, end, list: games, eye: cam => cur?.eye(cam) });
}
