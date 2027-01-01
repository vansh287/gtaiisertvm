// Time trials on the real roads: start rings, countdown, gates, medals, splits and a ghost of your best run.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { vehicleModel, SPEC } from './vehicles.js';

const TAU = Math.PI * 2, wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI, PINK = 0xff4fd0;
const MEDALS = ['', 'bronze', 'silver', 'gold'];
// `via` are places the road route must pass; `par` is a clean run in seconds (measured by driving the route flat out)
const DEFS = [
  { id: 'class', name: 'Hostel to 8:30 Class', vehicle: 'cycle', par: 120, gap: 60, via: [[113, 300], [-156, -329]] },
  { id: 'reservoir', name: 'Reservoir Loop', vehicle: 'cycle', par: 178, gap: 60, via: [[-110, 191], [-212, 190], [-161, 98], [-153, 40], [-60, 85], [0, 126], [60, 155], [110, 115], [50, 72], [0, 0], [-75, -32], [-205, -100], [-300, -125], [-250, -20], [-200, 32], [-170, 90], [-212, 190], [-110, 191]] },
  { id: 'library', name: 'Gate to Library', vehicle: 'auto', par: 39, gap: 50, via: [[-214, 205], [-218, -103]] },
  { id: 'tour', name: 'Campus Grand Tour', vehicle: 'jeep', par: 240, gap: 85, via: [[-10, 375], [-90, 300], [-110, 191], [-212, 190], [-200, 32], [-60, 85], [110, 115], [0, 0], [-100, -105], [-15, -97], [130, -55], [165, -180], [130, -55], [25, -90], [-95, -115], [-175, -135], [-240, -200], [-180, -330], [-380, -395], [-400, -300], [-300, -125], [-218, -103], [-250, -20], [-225, 223]] },
  { id: 'bus', name: 'Late for the Bus', vehicle: null, par: 47, gap: 35, via: [[-212, 192], [-262, 398]] },
];

// shortest way along the mapped roads
function roadGraph(lines) {
  const N = [], at = new Map();
  const node = (x, z) => { const k = Math.round(x) + ',' + Math.round(z); let n = at.get(k); if (!n) { n = { x, z, e: [] }; at.set(k, n); N.push(n); } return n; };
  const link = (a, b, w) => { if (a === b) return; const d = Math.hypot(a.x - b.x, a.z - b.z) * w; a.e.push([b, d]); b.e.push([a, d]); };
  for (const l of lines) {
    const k = l.r.k; if (k === 'steps') continue; const w = /footway|path|track/.test(k) ? 1.5 : 1; let prev = null;
    for (const p of l.P) { const n = node(p[0], p[1]); if (prev) link(prev, n, w); prev = n; }
  }
  for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) if (Math.abs(N[i].x - N[j].x) < 4 && Math.abs(N[i].z - N[j].z) < 4) link(N[i], N[j], 1.2);
  const near = ([x, z]) => N.reduce((b, n) => (n.x - x) ** 2 + (n.z - z) ** 2 < (b.x - x) ** 2 + (b.z - z) ** 2 ? n : b, N[0]);
  return via => {
    const out = [];
    for (let v = 1; v < via.length; v++) {
      const a = near(via[v - 1]), b = near(via[v]), D = new Map([[a, 0]]), from = new Map(), open = new Set([a]);
      while (open.size) { let u = null; for (const n of open) if (!u || D.get(n) < D.get(u)) u = n; open.delete(u); if (u === b) break; for (const [n, d] of u.e) { const s = D.get(u) + d; if (s < (D.get(n) ?? 1e9)) { D.set(n, s); from.set(n, u); open.add(n); } } }
      const leg = []; for (let n = b; n; n = from.get(n)) leg.push([n.x, n.z]); leg.reverse(); if (out.length) leg.shift(); out.push(...leg);
    }
    return out;
  };
}

// one see-through mesh for the ghost: the vehicle with a simple rider, or a simple walker
function ghostMesh(kind, mat) {
  const parts = [], add = (g, x, y, z) => { g = g.index ? g.toNonIndexed() : g; const q = new THREE.BufferGeometry(); q.setAttribute('position', g.attributes.position.clone()); q.translate(x, y, z); parts.push(q); };
  const person = (x, y, z) => { add(new THREE.CapsuleGeometry(.2, .45, 3, 8), x, y + 1.1, z); add(new THREE.SphereGeometry(.15, 10, 8), x, y + 1.62, z); };
  if (kind) {
    const m = vehicleModel(kind); m.updateMatrixWorld(true);
    const at = new THREE.Matrix4(); (m.children.find(o => o.isLOD)?.levels[0].object || m).traverse(o => { if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, at); add(o.geometry.clone().applyMatrix4(at.premultiply(o.matrixWorld)), 0, 0, 0); } else if (o.isMesh) add(o.geometry.clone().applyMatrix4(o.matrixWorld), 0, 0, 0); });
    if (kind === 'cycle') person(...SPEC.cycle.seat);
  } else { person(0, 0, 0); for (const x of [-.11, .11]) add(new THREE.CapsuleGeometry(.08, .6, 3, 8), x, .4, 0); }
  const mesh = new THREE.Mesh(mergeGeometries(parts), mat); mesh.visible = false; mesh.frustumCulled = false; return mesh;
}

// the run is stored as whole numbers, each one the change since the sample before
const pack = a => a.map((v, i) => i < 3 ? v : v - a[i - 3]), unpack = a => { const o = a.slice(); for (let i = 3; i < o.length; i++) o[i] += o[i - 3]; return o; };
const clock = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;

export function createTrials(G) {
  const P = G.player, T = G.terrain, route = roadGraph(T.lines);
  const trials = DEFS.map(d => {
    const R = route(d.via), r = d.vehicle ? SPEC[d.vehicle].r : .4, len = [0];
    for (let i = 1; i < R.length; i++) len.push(len[i - 1] + Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]));
    const total = len[len.length - 1], head = i => { let a = i, b = i; while (a > 0 && len[i] - len[a] < 4) a--; while (b < R.length - 1 && len[b] - len[i] < 4) b++; return Math.atan2(R[b][0] - R[a][0], R[b][1] - R[a][1]); };
    const gates = [], n = Math.max(2, Math.round(total / d.gap));
    for (let k = 1, i = 0; k <= n; k++) { while (i < R.length - 1 && len[i] < total * k / n - .1) i++; let j = i; while (j > 0 && G.physics.blocked(R[j][0], R[j][1], r + .3)) j--; gates.push({ x: R[j][0], z: R[j][1], h: head(j), s: len[j] }); }
    let s = 0; while (s < R.length - 1 && (G.physics.blocked(R[s][0], R[s][1], r + .3) || (d.id === 'class' && len[s] < 24))) s++;
    const o = { ...d, route: R, gates, len: total, x: R[s][0], z: R[s][1], h: head(s), times: [d.par * 1.55 + 6, d.par * 1.28 + 3, d.par * 1.1 + 1].map(Math.round), save: null };
    try { const v = JSON.parse(localStorage.getItem('mm-trial-' + d.id)); if (v?.t > 0) o.save = v; } catch { }
    return o;
  });
  const medalOf = (tr, t) => t == null ? 0 : t <= tr.times[2] ? 3 : t <= tr.times[1] ? 2 : t <= tr.times[0] ? 1 : 0;

  /* ---------- world: start rings, gates, ghost ---------- */
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color(), dir = new THREE.Vector3();
  const put = (mesh, i, x, y, z, a, k) => { mesh.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, a), S.setScalar(k))); };
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const ringG = new THREE.TorusGeometry(1.5, .12, 6, 36).rotateX(Math.PI / 2).translate(0, .18, 0);
  const rings = new THREE.InstancedMesh(mergeGeometries([ringG, box(.95, .24, .14, 0, 2.55, 0), box(.26, .8, .14, 0, 2.04, 0)]), new THREE.MeshBasicMaterial({ color: PINK }), trials.length);
  const gateG = mergeGeometries([box(.22, 3.2, .22, -4, 1.6, 0), box(.22, 3.2, .22, 4, 1.6, 0), box(8.2, .34, .14, 0, 3.3, 0), new THREE.TorusGeometry(3.6, .09, 4, 40).rotateX(Math.PI / 2).translate(0, .25, 0)]);
  const gates = new THREE.InstancedMesh(gateG, new THREE.MeshBasicMaterial(), 2);
  gates.setColorAt(0, C.set(PINK)); gates.setColorAt(1, C.set(PINK));
  for (const m of [rings, gates]) { m.frustumCulled = false; G.scene.add(m); }
  gates.visible = false;
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: .32, depthWrite: false }), ghosts = {};
  const ghostFor = k => ghosts[k || 'foot'] ||= (m => (G.scene.add(m), m))(ghostMesh(k, ghostMat));

  /* ---------- HUD ---------- */
  const el = (tag, cls, parent, text) => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; parent?.appendChild(n); return n; };
  const hud = el('div', 'trialhud', document.querySelector('.hud'));
  const top = el('div', 'tr-top off', hud), info = el('b', '', top), split = el('span', '', top), nav = el('div', 'tr-nav', top), arrow = el('i', '', nav), far = el('em', '', nav);
  const btn = (p, text, fn) => { const b = el('button', 'tr-btn', p, text); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); G.audio?.ui(); b.blur(); fn(); }); return b; };
  btn(top, G.isTouch ? 'Quit' : 'Quit (Backspace)', () => api.cancel());
  const big = el('div', 'tr-count off', hud);
  const end = el('div', 'tr-end off', hud), endTitle = el('h2', '', end), endTime = el('p', 'tr-time', end), endInfo = el('p', '', end), row = el('div', 'tr-row', end);
  btn(row, G.isTouch ? 'Retry' : 'Retry (R)', () => api.start(last.id, lastOpts));
  btn(row, 'Done', () => { endT = 0; show(end, false); });
  const show = (n, on) => n.classList.toggle('off', !on);
  const txt = (n, v) => { if (n._v !== v) { n._v = v; n.textContent = v; } };

  /* ---------- a run ---------- */
  let run = null, last = null, lastOpts = {}, offer = null, endT = 0, t0 = 0, bigT = 0, tick = 0;
  const gateShow = () => {
    const g = run.tr.gates;
    for (let k = 0; k < 2; k++) {
      const q = g[run.i + k], fin = run.i + k === g.length - 1;
      if (q) put(gates, k, q.x, G.heightAt(q.x, q.z), q.z, q.h, (run.tr.vehicle ? 1 : .65) * (k ? .8 : 1)); else put(gates, k, 0, -999, 0, 0, 0);
      gates.setColorAt(k, C.set(fin ? 0xf2a93b : PINK).multiplyScalar(k ? .4 : 1));
    }
    gates.instanceMatrix.needsUpdate = gates.instanceColor.needsUpdate = true;
    const q = g[run.i]; G.ui.setWaypoint?.(q.x, q.z, run.i === g.length - 1 ? 'Finish' : 'Checkpoint');
  };
  function stop() {
    if (!run) return;
    run = null; gates.visible = false; for (const k in ghosts) ghosts[k].visible = false;
    show(top, false); show(big, false); G.ui.clearWaypoint?.();
  }
  function hold() {
    const tr = run.tr, v = G.debug.ride;
    if (v) { v.x = tr.x; v.z = tr.z; v.h = v.go = tr.h; v.speed = 0; v.m.position.x = v.x; v.m.position.z = v.z; } else P.heading = tr.h;
    P.pos.x = tr.x; P.pos.z = tr.z; P.speed = 0;
  }
  function flash(v) { txt(big, v); show(big, true); bigT = v === 'GO' ? .9 : 9; big.dataset.go = v === 'GO' ? 1 : 0; }
  function start(id, opts = {}) {
    const tr = trials.find(q => q.id === id);
    if (!tr || G.ring?.live || G.missions.current || !G.ui.playing) return false;
    stop(); endT = 0; show(end, false); G.leaveVehicle(); if (P.inside) G.enter(null); P.human.reset();
    G.teleport(tr.x, tr.z, tr.h);
    if (tr.vehicle) { G.spawnVehicle(tr.vehicle, tr.x, tr.z, tr.h, (tr.vehicle === 'cycle' && G.collect?.gold) || undefined); G.mount(); }
    else G.state.caffeine = Math.max(G.state.caffeine, 70);
    const ghost = tr.save?.g ? unpack(tr.save.g) : null;
    run = { tr, i: 0, t: 0, count: opts.countdown === false ? 0 : 3, rec: [], splits: [], ghost, mesh: ghost ? ghostFor(tr.vehicle) : null, wrong: 0, px: tr.x, pz: tr.z, onFinish: opts.onFinish };
    last = tr; lastOpts = opts; t0 = 0;
    gates.visible = true; gateShow(); show(top, true); split.className = ''; txt(split, tr.save ? 'Best ' + clock(tr.save.t) : 'Gold ' + clock(tr.times[2]));
    if (!run.count) flash('GO');
    return true;
  }
  function cancel(why) {
    if (!run) return;
    stop(); G.ui.toast(typeof why === 'string' ? why : 'Trial abandoned. Attendance will not be affected.');
  }
  function finish() {
    const { tr, t, splits, rec, onFinish } = run, old = tr.save?.t, better = old == null || t < old;
    if (better) { tr.save = { t: +t.toFixed(2), s: splits, g: pack(rec) }; try { localStorage.setItem('mm-trial-' + tr.id, JSON.stringify(tr.save)); } catch { } }
    const m = medalOf(tr, t), res = { id: tr.id, time: t, medal: MEDALS[m], best: tr.save.t };
    stop();
    txt(endTitle, m ? MEDALS[m].toUpperCase() + ' MEDAL' : 'FINISHED'); end.dataset.medal = MEDALS[m]; txt(endTime, clock(t));
    txt(endInfo, `${old == null ? 'First run saved.' : better ? `New best by ${(old - t).toFixed(2)} s.` : `${(t - old).toFixed(2)} s behind your best.`} Gold ${clock(tr.times[2])} · Silver ${clock(tr.times[1])} · Bronze ${clock(tr.times[0])}`);
    show(end, true); endT = 20; if (document.pointerLockElement) document.exitPointerLock();
    G.audio?.missionPass();
    G.emit('trial-finish', res); onFinish?.(res);
  }
  addEventListener('keydown', e => {
    if (e.repeat || !G.ui.playing || G.state.paused || /INPUT/.test(e.target.tagName)) return;
    if (e.code === 'Backspace' && run) cancel();
    if (e.code === 'KeyR' && (run || endT > 0)) start(last.id, lastOpts);
  });
  G.on('restartMission', () => cancel('Trial stopped. Back to the mission.'));

  function update(dt) {
    tick += dt; offer = null;
    const inside = !!P.inside;
    rings.visible = !inside && !run;
    if (rings.visible) {
      for (let i = 0; i < trials.length; i++) {
        const q = trials[i], d = Math.hypot(q.x - P.pos.x, q.z - P.pos.z);
        if (d < 3 && !P.vehicle && !G.missions.current && !G.guide?.active) offer = q;
        put(rings, i, q.x, G.heightAt(q.x, q.z), q.z, tick * 1.6, d < 220 ? 1 : 0);
      }
      rings.instanceMatrix.needsUpdate = true;
    }
    if (G.state.paused) return;
    if (bigT > 0 && (bigT -= dt) <= 0) show(big, false);
    if (endT > 0 && (endT -= dt) <= 0) show(end, false);
    if (!run) return;
    if (G.missions.current) return cancel('Trial stopped. A mission needs you.');
    if (inside) return cancel('Trial stopped. Hiding indoors is not a shortcut.');
    const tr = run.tr, kind = P.vehicle?.kind;
    if (run.count > 0) {
      const n = Math.ceil(run.count); run.count -= dt; hold();
      if (run.count <= 0) { flash('GO'); G.audio?.horn(tr.vehicle || 'cycle'); } else if (t0 !== n) { t0 = n; flash(String(n)); G.audio?.ui(); }
    } else {
      if (Math.hypot(P.pos.x - run.px, P.pos.z - run.pz) > 30) return cancel('Trial stopped. Fast travel is cheating.');
      run.wrong = kind && kind !== tr.vehicle ? run.wrong + dt : 0;
      if (run.wrong > 1.5) return cancel(tr.vehicle ? 'Trial stopped. Wrong vehicle.' : 'Trial stopped. This one is on foot.');
      run.t += dt;
      while (run.rec.length / 3 <= run.t * 10) run.rec.push(Math.round(P.pos.x * 10), Math.round(P.pos.z * 10), Math.round(P.heading * 100));
    }
    run.px = P.pos.x; run.pz = P.pos.z;
    let q = tr.gates[run.i];
    if (run.count <= 0 && Math.hypot(q.x - P.pos.x, q.z - P.pos.z) < (tr.vehicle ? 7 : 4.5)) {
      const k = run.i++, t = +run.t.toFixed(2); run.splits.push(t);
      if (run.i >= tr.gates.length) return finish();
      const b = tr.save?.s?.[k]; if (b != null) { txt(split, `${t > b ? '+' : '-'}${Math.abs(t - b).toFixed(2)}`); split.className = t > b ? 'slow' : 'fast'; } else txt(split, 'Split ' + clock(t));
      G.audio?.ui(); gateShow(); q = tr.gates[run.i];
    }
    txt(info, `${tr.name} · ${run.i}/${tr.gates.length} · ${clock(run.t)}`);
    G.camera.getWorldDirection(dir);
    const d = Math.hypot(q.x - P.pos.x, q.z - P.pos.z), a = wrap(Math.atan2(dir.x, dir.z) - Math.atan2(q.x - P.pos.x, q.z - P.pos.z));
    arrow.style.transform = `rotate(${a.toFixed(2)}rad)`; txt(far, Math.round(d) + ' m');
    const g = run.ghost;
    if (g) {
      const m = run.mesh, n = g.length / 3 - 1, f = Math.min(run.t * 10, n), i = Math.floor(f), j = Math.min(i + 1, n), u = f - i;
      const x = (g[i * 3] + (g[j * 3] - g[i * 3]) * u) / 10, z = (g[i * 3 + 1] + (g[j * 3 + 1] - g[i * 3 + 1]) * u) / 10, away = Math.hypot(x - P.pos.x, z - P.pos.z);
      m.visible = away < 150 && away > 1.2;
      if (m.visible) { m.position.set(x, G.heightAt(x, z), z); m.rotation.y = g[i * 3 + 2] / 100 + wrap((g[j * 3 + 2] - g[i * 3 + 2]) / 100) * u; }
    }
  }

  const summary = tr => ({ id: tr.id, name: tr.name, vehicle: tr.vehicle || 'foot', x: tr.x, z: tr.z, get best() { return tr.save?.t ?? null; }, get medal() { return MEDALS[medalOf(tr, tr.save?.t)]; } });
  const api = {
    update, start, cancel,
    list: trials.map(summary),
    def: id => trials.find(q => q.id === id),
    get offer() { return offer; },
    get active() { return !!run; },
    get current() { return run?.tr.id || null; },
    get time() { return run?.t ?? 0; },
    get progress() {
      if (!run) return 0;
      const g = run.tr.gates, q = g[run.i], a = run.i ? g[run.i - 1].s : 0, left = Math.min(q.s - a, Math.hypot(q.x - P.pos.x, q.z - P.pos.z));
      return Math.max(0, Math.min(1, (q.s - left) / run.tr.len));
    }
  };
  return api;
}
