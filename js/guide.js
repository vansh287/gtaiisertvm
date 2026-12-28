// First-minute guide for new players (one step at a time, each ends the moment you do it) and the next-goal line.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SAVE_KEY } from './missions.js';

const KEY = 'mm-guide', ROADS = ['service', 'unclassified', 'residential', 'tertiary'], wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function createGuide(G) {
  const P = G.player, T = G.terrain, touch = G.isTouch;
  const mem = v => { try { return v === undefined ? localStorage.getItem(KEY) : localStorage.setItem(KEY, v); } catch { return null; } };
  let state = mem(), active = false, step = 0, t = 0, acc = 0, lastA = null, last = null, goal = null, bike = null, dummy = null, hits = 0, fallT = -1, wob = 0, lit = null, said = '', nextT = 0;
  // someone who already has a saved game is not new
  try { if (!state && localStorage.getItem(SAVE_KEY)) mem(state = 'done'); } catch { }
  const room = () => /room=[A-Za-z0-9]{4,8}/.test(location.hash) || !!G.net?.online;
  const due = () => !active && state !== 'done' && !room() && !G.missions.current;

  const hud = document.querySelector('#ui .hud'), make = (tag, cls, parent, text) => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; parent.appendChild(n); return n; };
  const pill = make('div', 'guide hidden', hud), keys = make('span', 'gkeys', pill), label = make('span', '', pill), skip = make('button', 'chip', pill, touch ? 'Skip' : 'Skip (K)');
  pill.setAttribute('role', 'status'); skip.type = 'button';
  skip.addEventListener('click', e => { e.stopPropagation(); skip.blur(); end(); });
  addEventListener('keydown', e => { if (e.code === 'KeyK' && active && G.ui.playing && !G.ui.busy && !/INPUT/.test(e.target.tagName)) end(); });
  const line = make('button', 'nextgoal hidden', hud); line.type = 'button';
  let near = null; line.addEventListener('click', e => { e.stopPropagation(); line.blur(); if (near) { G.ui.setWaypoint(near.x, near.z, near.title); G.ui.toast('Waypoint set: ' + near.title + '.'); } });

  function say(text, k = '', sel = null) {
    const key = text + k + sel;
    if (key !== said) { said = key; label.textContent = text; keys.textContent = ''; for (const c of k) make('kbd', '', keys, c); }
    const el = sel && document.querySelector('#ui ' + sel);
    if (el !== lit) { lit?.classList.remove('pulse'); (lit = el)?.classList.add('pulse'); }
  }
  const mark = (x, z) => G.marker('guide', x ?? null, z, 0xf2a93b);
  const clear = (x, z, r = .8) => !G.physics.blocked(x, z, r) && T.inArea(x, z, 12);
  // a free spot d metres away, preferably where the camera looks
  function ahead(d, h) {
    for (const a of [0, .4, -.4, .9, -.9, 1.5, -1.5, 2.3, -2.3, Math.PI]) { const x = P.pos.x + Math.sin(h + a) * d, z = P.pos.z + Math.cos(h + a) * d; if (clear(x, z) && G.physics.ray(P.pos.x, P.pos.z, x, z) >= 1) return [x, z, h + a]; }
    return [P.pos.x + Math.sin(h) * d, P.pos.z + Math.cos(h) * d, h];
  }
  const view = () => { const v = G.camera.getWorldDirection(tmp); return Math.atan2(v.x, v.z); }, tmp = new THREE.Vector3();
  // the point `far` metres along the roads from x, z, the one that gets furthest away
  function alongRoad(x, z, far) {
    const N = new Map(), node = p => { const k = Math.round(p[0]) + ',' + Math.round(p[1]); let n = N.get(k); if (!n) N.set(k, n = { x: p[0], z: p[1], to: [], d: 1e9, from: null }); return n; };
    for (const l of T.lines) { if (!ROADS.includes(l.r.k)) continue; for (let i = 1; i < l.P.length; i++) { const a = node(l.P[i - 1]), b = node(l.P[i]); if (a !== b) { a.to.push(b); b.to.push(a); } } }
    let s = null, sd = 1e9; for (const n of N.values()) { const d = Math.hypot(n.x - x, n.z - z); if (d < sd) { sd = d; s = n; } }
    if (!s) return null;
    s.d = 0; const q = [s]; let best = null, bd = 0;
    while (q.length) {
      const a = q.shift();
      for (const b of a.to) {
        const L = Math.hypot(b.x - a.x, b.z - a.z);
        if (a.d + L >= far && a !== b.from) { const k = (far - a.d) / L, px = a.x + (b.x - a.x) * k, pz = a.z + (b.z - a.z) * k, d = Math.hypot(px - x, pz - z); if (k >= 0 && d > bd && clear(px, pz, .6)) { bd = d; let n = a; while (n.from && n.from !== s) n = n.from; best = { x: px, z: pz, h: Math.atan2(n.x - x, n.z - z) }; } }
        else if (a.d + L < Math.min(b.d, far)) { b.d = a.d + L; b.from = a; q.push(b); }
      }
    }
    return best;
  }

  // ---------- the straw "Assignment" dummy: one mesh, one picture
  function makeDummy() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#d9b45a'; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 260; i++) { g.strokeStyle = i % 2 ? '#a9802f' : '#f1d589'; g.beginPath(); const x = Math.random() * 256, y = Math.random() * 128; g.moveTo(x, y); g.lineTo(x + Math.random() * 6 - 3, y + 22); g.stroke(); }
    g.fillStyle = '#fbf8ee'; g.fillRect(0, 128, 256, 64); g.fillStyle = '#b32018'; g.font = '900 34px Impact,"Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ASSIGNMENT', 128, 162, 236);
    g.fillStyle = '#6d4a2c'; g.fillRect(0, 192, 256, 64);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    const part = (geo, v0, v1, x, y, z = 0, rz = 0) => { const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, v0 + u.getY(i) * (v1 - v0)); geo.rotateZ(rz); geo.translate(x, y, z); return geo; };
    const geo = mergeGeometries([part(new THREE.CylinderGeometry(.06, .08, .8, 8), .02, .23, 0, .4), part(new THREE.CylinderGeometry(.24, .3, .75, 12), .52, .98, 0, 1.1), part(new THREE.SphereGeometry(.2, 12, 9), .52, .98, 0, 1.68),
      part(new THREE.CylinderGeometry(.07, .07, 1.15, 8), .52, .98, 0, 1.36, 0, Math.PI / 2), part(new THREE.CylinderGeometry(.17, .23, .1, 10), .02, .23, 0, 1.87), part(new THREE.BoxGeometry(.66, .2, .04), .26, .49, 0, 1.08, .31)]);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, color: 0xa8a294, roughness: .95 })); m.castShadow = true; m.rotation.order = 'YXZ'; return m;
  }
  function dropDummy() { if (!dummy) return; G.scene.remove(dummy); dummy.geometry.dispose(); dummy.material.map.dispose(); dummy.material.dispose(); dummy = null; }
  G.on('swing', () => {
    if (!active || step !== 6 || !dummy || fallT >= 0) return; const dx = dummy.position.x - P.pos.x, dz = dummy.position.z - P.pos.z;
    if (Math.hypot(dx, dz) > 2.2 || Math.abs(wrap(Math.atan2(dx, dz) - P.heading)) > 1.2) return;
    const at = dummy.position.clone(); at.y += 1.6; wob = 1; G.audio.smack?.(.7);
    if (++hits >= 2) { fallT = 0; G.ui.pop('SUBMITTED!', at, true); } else G.ui.pop('THAP!', at);
  });

  // ---------- steps
  const STEPS = [
    { in() { lastA = null; acc = 0; }, run() { say(touch ? 'Drag the right side to look' : 'Click, then move mouse to look'); const a = view(); if (lastA !== null && t > .6) acc += Math.abs(wrap(a - lastA)); lastA = a; return acc > 1.1; } },
    { in() { last = null; acc = 0; }, run() { touch ? say('Push the left stick to walk', '', '.stick') : say('Walk', 'WASD'); if (last && !P.vehicle) { const d = Math.hypot(P.pos.x - last[0], P.pos.z - last[1]); if (d < 1) acc += d; } last = [P.pos.x, P.pos.z]; return acc > 3; } },
    { in() { acc = 0; }, run(dt) { touch ? say('Push the stick further to run', '', '.stick') : say('Hold Shift while walking to run'); if (!P.vehicle && P.speed > (G.state.caffeine > 5 ? 3.4 : 2)) acc += dt; return acc > .5; } },
    { in() {
        bike = G.debug.vehicles.find(v => v.kind === 'cycle' && Math.hypot(v.x - P.pos.x, v.z - P.pos.z) < 9);
        if (!bike) { const [x, z] = ahead(6, view()), r = alongRoad(x, z, 60); bike = G.spawnVehicle('cycle', x, z, r ? r.h : P.heading); }
        mark(bike.x, bike.z);
      }, run() { say(touch ? 'Walk to the cycle, tap RIDE' : 'Walk to the cycle, press F', '', '.tb-use'); return !!P.vehicle; } },
    { in() { goal = alongRoad(P.pos.x, P.pos.z, 60) || (([x, z]) => ({ x, z }))(ahead(40, view())); mark(goal.x, goal.z); G.ui.setWaypoint(goal.x, goal.z, 'Gold ring'); },
      run() {
        if (!P.vehicle) { say('Get back on the cycle', '', '.tb-use'); return false; }
        touch ? say('Ride to the gold ring', '', '.stick') : say('Ride to the gold ring', 'WASD');
        return Math.hypot(P.pos.x - goal.x, P.pos.z - goal.z) < 5;
      } },
    { in() { mark(null); G.ui.setWaypoint(null); }, run() { say(touch ? 'Tap GET OFF' : 'Press F to get off', '', '.tb-ride'); return !P.vehicle; } },
    { in() { hits = 0; fallT = -1; wob = 0; dropDummy(); mark(null); const [x, z, h] = ahead(2, P.heading + .5); dummy = makeDummy(); dummy.position.set(x, G.heightAt(x, z), z); dummy.rotation.y = h + Math.PI; G.scene.add(dummy); },
      run() { say(touch ? 'Punch the dummy twice' : 'Punch the dummy twice: click or G', '', '.tb-punch'); return fallT > 1.1; } },
    { in() { mark(null); G.state.money += 50; G.audio.pickup(); G.ui.toast('Nicely done. Pocket money: ₹50.', 'good'); }, run() {
        say('Nicely done!'); if (t < 1.4) return false;
        end();
        G.ui.choice('What next?', ['Start the first mission', 'Explore', 'Play online']).then(i => { if (i === 0) G.missions.start('m1'); else if (i === 2) G.ui.panel('online'); });
        return false;
      } }
  ];
  function go(i) { step = i; t = 0; said = ''; STEPS[i].in?.(); }
  function start() { active = true; mem(state = 'on'); line.classList.add('hidden'); go(0); }
  function end() {
    if (!active) return; active = false; mem(state = 'done'); pill.classList.add('hidden'); lit?.classList.remove('pulse'); lit = null; mark(null);
    if (goal) { G.ui.setWaypoint(null); goal = null; }
    if (dummy && fallT < 0) dropDummy();
  }
  G.on('play', () => { if (due()) start(); });

  function nextGoal() {
    near = null; let best = 1e9;
    if (!active && !G.trials?.active && !G.missions.current && !P.inside && !P.human.down && !G.fight.brawl.foes.length && !document.querySelector('#ui .foe:not(.hidden)'))
      for (const m of G.missions.list) { if (m.done) continue; const r = m.ring, d = Math.hypot(r.x - P.pos.x, r.z - P.pos.z); if (d < best) { best = d; near = { x: r.x, z: r.z, title: m.title }; } }
    line.classList.toggle('hidden', !near || best < 8);
    if (near) { const s = `Next: ${near.title} · ${Math.round(best / 5) * 5} m`; if (line.textContent !== s) line.textContent = s; }
  }

  return {
    skip() { if (active) end(); },
    due, get active() { return active; }, get step() { return step; }, get goal() { return goal; }, get dummy() { return dummy; }, get bike() { return bike; }, end,
    replay() { if (G.missions.current) return G.ui.toast('Finish the mission first.'); if (room()) return G.ui.toast('The guide is for playing alone.'); end(); dropDummy(); G.leaveVehicle?.(); if (G.ui.playing) { start(); G.ui.toast('The guide begins when you resume.'); } else mem(state = 'on'); },
    update(dt) {
      if (!G.ui.playing) return;
      if (dummy) {
        dummy.visible = !P.inside;
        if (fallT >= 0) { fallT += dt; dummy.rotation.x = -Math.min(1.5, fallT * fallT * 9); if (fallT > 8) dropDummy(); }
        else if (wob > 0) { wob = Math.max(0, wob - dt * 2); dummy.rotation.x = -Math.sin(wob * 14) * wob * .25; }
      }
      if ((nextT -= dt) <= 0) { nextT = .3; nextGoal(); }
      if (!active) return;
      if (G.missions.current || G.net?.online) return end();
      const hide = G.state.paused || G.ui.busy; pill.classList.toggle('hidden', !!hide); if (hide) return;
      t += dt;
      if (P.inside && step > 2) return say('Head back outside');
      if (STEPS[step].run(dt) && active) { G.audio.ui(); go(step + 1); }
    }
  };
}
