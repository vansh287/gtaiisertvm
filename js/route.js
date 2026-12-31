// GTA-style navigation: a road graph from the map's centre lines, A* to the waypoint or mission target, chevrons on the ground, district names.
import * as THREE from 'three';

const DISTRICTS = [['Hostel Zone', 55, ['anamudi', 'ponmudi', 'agasthya', 'sispara']], ['Academic Block', 55, ['lhc', 'physics', 'chemistry', 'biology', 'math', 'library', 'cif']], ['Sports Complex', 45, ['stadium', 'football', 'basketball', 'futsal', 'tennis']], ['Shopping Complex', 35, ['shopping']], ['Reservoir', 55, ['dam']], ['Main Gate', 40, ['gate', 'busstop']]];
const OFF = 2; // walking across grass counts for more than road

// every line vertex is a node; nearby vertices of different lines are junctions
function graph(lines, ok) {
  const X = [], Z = [], of = [], ends = [], ea = [], eb = [], cells = new Map(), key = (i, j) => i * 4096 + j, seen = new Set();
  const edge = (a, b) => { const k = a < b ? a * 1e5 + b : b * 1e5 + a; if (a !== b && !seen.has(k) && (!ok || ok(X[a], Z[a], X[b], Z[b]))) { seen.add(k); ea.push(a); eb.push(b); } };
  lines.forEach((l, li) => l.P.forEach(([x, z], i) => { const n = X.push(x) - 1; Z.push(z); of.push(li); if (i) edge(n - 1, n); if (!i || i === l.P.length - 1) ends.push(n); const k = key(Math.floor(x / 8), Math.floor(z / 8)); (cells.get(k) || cells.set(k, []).get(k)).push(n); }));
  const near = (n, r, f) => { const i = Math.floor(X[n] / 8), j = Math.floor(Z[n] / 8); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const m of cells.get(key(i + a, j + b)) || []) if (of[m] !== of[n]) { const d = Math.hypot(X[m] - X[n], Z[m] - Z[n]); if (d < r) f(m, d); } };
  for (let n = 0; n < X.length; n++) near(n, 2.6, m => edge(n, m));
  for (const n of ends) { const best = new Map(); near(n, 7, (m, d) => { const b = best.get(of[m]); if (!b || d < b[1]) best.set(of[m], [m, d]); }); for (const [m] of best.values()) edge(n, m); }
  // loose pieces join the rest where the gap is short
  const N = X.length, up = new Int32Array(N).map((_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, join = (a, b) => { up[top(a)] = top(b); };
  for (let e = 0; e < ea.length; e++) join(ea[e], eb[e]);
  for (let pass = 0; pass < 12; pass++) {
    const size = new Map(); for (let n = 0; n < N; n++) size.set(top(n), (size.get(top(n)) || 0) + 1);
    const main = [...size].sort((a, b) => b[1] - a[1])[0][0], gap = new Map();
    for (let n = 0; n < N; n++) { const c = top(n); if (c === main) continue; for (let m = 0; m < N; m++) { if (top(m) === c) continue; const d = (X[m] - X[n]) ** 2 + (Z[m] - Z[n]) ** 2, g = gap.get(c); if (d < 30 * 30 && (!g || d < g[2])) gap.set(c, [n, m, d]); } }
    if (!gap.size) break; for (const [n, m] of gap.values()) if (top(n) !== top(m)) { edge(n, m); join(n, m); }
  }
  const size = new Map(); for (let n = 0; n < N; n++) size.set(top(n), (size.get(top(n)) || 0) + 1);
  const main = [...size].sort((a, b) => b[1] - a[1])[0][0], keep = ea.map((a, e) => e).filter(e => top(ea[e]) === main);
  const first = new Int32Array(N + 1), to = new Int32Array(ea.length * 2), len = new Float32Array(ea.length * 2), L = e => Math.hypot(X[ea[e]] - X[eb[e]], Z[ea[e]] - Z[eb[e]]);
  for (let e = 0; e < ea.length; e++) { first[ea[e] + 1]++; first[eb[e] + 1]++; } for (let n = 0; n < N; n++) first[n + 1] += first[n];
  const at = first.slice(0, N); for (let e = 0; e < ea.length; e++) for (const [a, b] of [[ea[e], eb[e]], [eb[e], ea[e]]]) { to[at[a]] = b; len[at[a]++] = L(e); }
  return { N, X: Float32Array.from(X), Z: Float32Array.from(Z), first, to, len, E: Int32Array.from(keep.flatMap(e => [ea[e], eb[e]])), parts: size.size, joined: size.get(main) };
}

export function createRoute(G) {
  let R = null, RA = null, RD = null, path, cum, pts = 0, seg = 0, segT = 0, offBy = 0, total = 0, left = 0, ahead = 0;
  let g, prev, tail, sx, sz, gx, gz, done, hid, hf, heap = 0;
  const goal = { x: 0, z: 0, color: '' }, last = { x: 0, z: 0, color: '' };
  let since = 9, tick = 0, draw = 0, clock = 0, look = 0, here = null; const seen = {};

  function build() {
    R = RA = graph(G.terrain.lines); const n = R.N, cap = R.to.length + n;
    path = new Float32Array((n + 6) * 2); cum = new Float32Array(n + 6);
    g = new Float32Array(n); prev = new Int32Array(n); tail = new Float32Array(n); sx = new Float32Array(n); sz = new Float32Array(n); gx = new Float32Array(n); gz = new Float32Array(n); done = new Uint8Array(n);
    hid = new Int32Array(cap); hf = new Float32Array(cap);
  }
  // waypoint first, else what the running mission points at
  function pick() {
    const w = G.ui?.waypoint; if (w) { goal.x = w.x; goal.z = w.z; goal.drive = !!w.drive; goal.color = w.drive ? '#3fe08a' : '#d96bff'; return true; }
    goal.drive = false;
    if (!G.missions?.current) return false;
    const L = G.ui?.targets, p = G.player.pos; if (!L?.length) return false;
    let best = null, bd = 1e9; for (let i = 0; i < L.length; i++) { const t = L[i], d = Math.hypot(t.x - p.x, t.z - p.z) + (t.color === '#ff4a3a' ? 1e5 : 0); if (d < bd) { bd = d; best = t; } }
    goal.x = best.x; goal.z = best.z; goal.color = '#ffc23a'; return true;
  }
  function push(id, f) { let i = heap++; while (i) { const up = (i - 1) >> 1; if (hf[up] <= f) break; hid[i] = hid[up]; hf[i] = hf[up]; i = up; } hid[i] = id; hf[i] = f; }
  function pop() { const id = hid[0], f = hf[--heap], last = hid[heap]; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap) break; if (c + 1 < heap && hf[c + 1] < hf[c]) c++; if (hf[c] >= f) break; hid[i] = hid[c]; hf[i] = hf[c]; i = c; } hid[i] = last; hf[i] = f; return id; }
  // nearest road pieces to (x, z), then call f(node, cost, footX, footZ) for both ends of each
  function snap(x, z, f) {
    const { X, Z, E } = R; let min = 1e9;
    for (let pass = 0; pass < 2; pass++) for (let e = 0; e < E.length; e += 2) {
      const a = E[e], b = E[e + 1], dx = X[b] - X[a], dz = Z[b] - Z[a], t = Math.max(0, Math.min(1, ((x - X[a]) * dx + (z - Z[a]) * dz) / (dx * dx + dz * dz || 1))), qx = X[a] + dx * t, qz = Z[a] + dz * t, d = Math.hypot(x - qx, z - qz);
      if (!pass) { if (d < min) min = d; } else if (d <= min + (goal.drive ? 2.5 : 25)) { f(a, d * OFF + Math.hypot(qx - X[a], qz - Z[a]), qx, qz); f(b, d * OFF + Math.hypot(qx - X[b], qz - Z[b]), qx, qz); }
    }
    return min;
  }
  let tx = 0, tz = 0;
  const h = n => Math.hypot(R.X[n] - tx, R.Z[n] - tz);
  // a long vehicle cannot spin round: for the bus, a way that starts behind it costs extra, so the loop roads are preferred
  const behind = n => goal.drive && (R.X[n] - G.player.pos.x) * Math.sin(G.player.heading) + (R.Z[n] - G.player.pos.z) * Math.cos(G.player.heading) < -3 ? 160 : 0;
  const seed = (n, c, x, z) => { c += behind(n); if (c < g[n]) { g[n] = c; sx[n] = x; sz[n] = z; push(n, c + h(n)); } };
  const exit = (n, c, x, z) => { if (c < tail[n]) { tail[n] = c; gx[n] = x; gz[n] = z; } };
  const add = (x, z) => { if (pts && Math.hypot(x - path[pts * 2 - 2], z - path[pts * 2 - 1]) < .3) return; path[pts * 2] = x; path[pts * 2 + 1] = z; cum[pts] = pts ? cum[pts - 1] + Math.hypot(x - path[pts * 2 - 2], z - path[pts * 2 - 1]) : 0; pts++; };
  function solve() {
    if (!R) build();
    // for a vehicle that must keep to the roads (the campus bus), a graph without the footpaths
    R = goal.drive ? RD ||= graph(G.terrain.lines.filter(l => /service|unclassified|residential|tertiary/.test(l.r.k)), (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az); if (L > 14) return false; for (let d = 1.5; d < L; d += 1.5) if (G.physics.blocked(ax + (bx - ax) * d / L, az + (bz - az) * d / L, .4)) return false; return true; }) : RA;
    const P = G.player.pos, { first, to, len } = R; tx = goal.x; tz = goal.z; heap = 0; g.fill(Infinity); tail.fill(Infinity); prev.fill(-1); done.fill(0);
    const d1 = snap(tx, tz, exit), d0 = snap(P.x, P.z, seed), straight = Math.hypot(tx - P.x, tz - P.z);
    let best = Infinity, end = -1;
    if (straight > 12 && straight > d0 + d1) while (heap) {
      if (hf[0] >= best) break; const u = pop(); if (done[u]) continue; done[u] = 1;
      if (g[u] + tail[u] < best) { best = g[u] + tail[u]; end = u; }
      for (let k = first[u]; k < first[u + 1]; k++) { const v = to[k], c = g[u] + len[k]; if (c < g[v]) { g[v] = c; prev[v] = u; sx[v] = sx[u]; sz[v] = sz[u]; push(v, c + h(v)); } }
    }
    pts = 0; add(P.x, P.z);
    if (end >= 0) {
      let m = 0, s = end; for (let u = end; u >= 0; u = prev[u]) { hid[m++] = u; s = u; } // the heap is free now, so it holds the chain
      add(sx[s], sz[s]); while (m) { const u = hid[--m]; add(R.X[u], R.Z[u]); } add(gx[end], gz[end]);
    }
    add(tx, tz); total = cum[pts - 1]; last.x = tx; last.z = tz; last.color = goal.color; since = 0; follow();
  }
  // where on the route the player is now
  function follow() {
    const P = G.player.pos; let bd = 1e18; seg = 0; segT = 0;
    for (let i = 0; i < pts - 1; i++) { const ax = path[i * 2], az = path[i * 2 + 1], dx = path[i * 2 + 2] - ax, dz = path[i * 2 + 3] - az, t = Math.max(0, Math.min(1, ((P.x - ax) * dx + (P.z - az) * dz) / (dx * dx + dz * dz || 1))), d = (P.x - ax - dx * t) ** 2 + (P.z - az - dz * t) ** 2; if (d < bd) { bd = d; seg = i; segT = t; } }
    offBy = Math.sqrt(bd); left = pts > 1 ? total - cum[seg] - segT * (cum[seg + 1] - cum[seg]) + offBy : 0;
  }
  const changed = () => !pts || goal.color !== last.color || Math.hypot(goal.x - last.x, goal.z - last.z) > 4;

  // ---------- chevrons on the road ahead: one mesh, one buffer
  const M = 22, V = new Float32Array(M * 18), I = new Uint16Array(M * 12);
  for (let i = 0; i < M; i++) I.set([0, 1, 3, 0, 3, 2, 1, 4, 5, 1, 5, 3].map(v => v + i * 6), i * 12);
  const geo = new THREE.BufferGeometry(), attr = new THREE.BufferAttribute(V, 3).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', attr); geo.setIndex(new THREE.BufferAttribute(I, 1)); geo.setDrawRange(0, 0);
  const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: .5, depthWrite: false, forceSinglePass: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.visible = false; G.scene.add(mesh);
  // corners across (side) and along the heading: left, tip, left back, tip back, right, right back
  const SHAPE = [[-.7, -.3], [0, .4], [-.7, -.75], [0, -.05], [.7, -.3], [.7, -.75]];
  function chevrons() {
    let n = 0, i = seg, from = cum[seg] + segT * (cum[seg + 1] - cum[seg]);
    for (let s = from + 3; s < from + 62 && s < total - 1.5 && n < M; s += 3) {
      while (i < pts - 2 && cum[i + 1] < s) i++;
      const ax = path[i * 2], az = path[i * 2 + 1], L = cum[i + 1] - cum[i] || 1, dx = (path[i * 2 + 2] - ax) / L, dz = (path[i * 2 + 3] - az) / L, t = s - cum[i];
      for (let k = 0; k < 6; k++) { const [a, f] = SHAPE[k], x = ax + dx * (t + f) - dz * a, z = az + dz * (t + f) + dx * a, o = n * 18 + k * 3; V[o] = x; V[o + 1] = G.heightAt(x, z) + .06; V[o + 2] = z; }
      n++;
    }
    ahead = n; geo.setDrawRange(0, n * 12); attr.needsUpdate = true; mat.color.set(goal.color);
  }

  function district() {
    const p = G.player.pos, Q = G.places; let name = null, best = 1, any = 1e9;
    for (let i = 0; i < DISTRICTS.length; i++) { const [n, r, ids] = DISTRICTS[i]; for (let k = 0; k < ids.length; k++) { const q = Q[ids[k]]; if (!q) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < any) any = d; if (d / r < best) { best = d / r; name = n; } } }
    if (!name && any > 90 && G.terrain.free(p.x, p.z) && G.terrain.inArea(p.x, p.z, 120)) name = 'Rubber Forest';
    if (!name) return;
    if (name !== here && !(clock - seen[name] < 90)) G.ui.district?.(name);
    here = name; seen[name] = clock;
  }

  return {
    get count() { return pts; }, get path() { return path; }, get from() { return seg; }, get left() { return left; }, get color() { return last.color; }, get chevrons() { return ahead; }, get info() { return R && { nodes: R.N, parts: R.parts, joined: R.joined }; }, solve,
    // for the map screen: the game is paused there, so a new waypoint is routed at once
    sync() { if (G.player.inside) return; if (!pick()) pts = 0; else if (changed()) solve(); else follow(); },
    update(dt) {
      if (!G.ui?.playing || G.state.paused) return;
      clock += dt; since += dt;
      if (G.player.inside) { mesh.visible = false; return; }
      if ((look -= dt) <= 0) { look = .5; district(); }
      if ((tick -= dt) <= 0) {
        tick = .1;
        if (!pick()) pts = 0;
        else { if (pts) follow(); if (since >= 1 && (changed() || offBy > 12)) solve(); }
      }
      if ((draw -= dt) <= 0 && pts > 1) { draw = .2; chevrons(); }
      mesh.visible = pts > 1 && left > 4 && ahead > 0;
    }
  };
}
