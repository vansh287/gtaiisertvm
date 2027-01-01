// Badminton singles in the Indoor Stadium. Positions are local to the hall: x across the court, z along it, you at +z, the net at z = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit, clamp, lerp, rnd } from './sportkit.js';
import { OPPS, MODES, UMPIRE, enterHall, standCrowd, fitter, makeArm, pose, stroke, WIND, AFTER, createRally } from './racketkit.js';
import { num, int } from './duel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const HW = 3.05, SW = 2.59, HL = 6.7, SHORT = 1.98, VT = 6.8, G0 = 9.81, H = 1 / 240, REACH = .48, TOP = 2.62;
const netH = x => 1.524 + .026 * Math.min(1, (x / HW) ** 2);
const rad = d => d * Math.PI / 180;

/* ---------- flight: gravity and drag that grows with the square of the speed ---------- */
function fly(p, v, h = H) { const s = v.length() * G0 / (VT * VT); v.x -= v.x * s * h; v.y -= (G0 + v.y * s) * h; v.z -= v.z * s * h; p.addScaledVector(v, h); }
// one step with the net in the way; true if it has just hit the net
function step(p, v) {
  const z0 = p.z, y0 = p.y; fly(p, v);
  if (z0 * p.z <= 0 && z0 !== p.z) { const k = z0 / (z0 - p.z), y = y0 + (p.y - y0) * k; if (y < netH(p.x) && y > .6 && Math.abs(p.x) < HW + .04) { p.z = Math.sign(z0) * .05; v.set(v.x * .1, Math.min(0, v.y) * .2, -v.z * .07); return true; } }
  return false;
}
function path(from, vel, t0) {
  const p = from.clone(), v = vel.clone(), out = []; let net = false;
  for (let i = 0; i < 2400 && p.y > 0; i++) { if (step(p, v)) net = true; if (i % 3 === 0 || p.y <= 0) out.push({ t: t0 + (i + 1) * H, x: p.x, y: Math.max(0, p.y), z: p.z }); }
  out.net = net; return out;
}
// launch velocity from `from` to the floor point (x, z): the flattest listed elevation that clears the net
const ELEV = { clear: [46, 53, 60], drop: [0, 10, 20, 30, 40, 50, 60], smash: [-24, -19, -14, -10, -6, -2, 3, 8, 14], serveHigh: [55, 62], serveLow: [8, 14, 20, 28, 36, 46] };
const MARGIN = { clear: .5, drop: .13, smash: .07, serveHigh: .8, serveLow: .1 };
const sp = V(), sv = V();
function solve(from, x, z, kind, max = 55) {
  const dx = x - from.x, dz = z - from.z, D = Math.hypot(dx, dz), ux = dx / D, uz = dz / D, netAt = from.z * z < 0 ? Math.abs(from.z / (uz || 1e-6)) : -1;
  const sim = (s, e) => { sp.set(0, from.y, 0); sv.set(0, Math.sin(e) * s, Math.cos(e) * s); let ny = 9; for (let i = 0; i < 1600 && sp.y > 0; i++) { const u = sp.z, y = sp.y; fly(sp, sv, 1 / 160); if (u < netAt && sp.z >= netAt) ny = y + (sp.y - y) * (netAt - u) / (sp.z - u); } return { d: sp.z, ny }; };
  let best = null;
  for (const deg of ELEV[kind]) {
    const e = rad(deg); let lo = .5, hi = max; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (sim(m, e).d < D) lo = m; else hi = m; }
    const r = sim(lo, e); best = { s: lo, e, ux, uz };
    if (netAt < 0 || (r.ny > netH(from.x + ux * netAt) + MARGIN[kind] && r.d > D - .4)) break;
  }
  return best;
}
const launch = (L, ds = 1, dyaw = 0, de = 0) => { const s = L.s * ds, e = L.e + de, c = Math.cos(dyaw), n = Math.sin(dyaw), ux = L.ux * c - L.uz * n, uz = L.ux * n + L.uz * c; return V(ux * Math.cos(e) * s, Math.sin(e) * s, uz * Math.cos(e) * s); };

/* ---------- strokes, in the player's own space (x left, y up, z forward) ---------- */
const READY = pose([-.2, 1.08, .3], [.15, .75, .65], [1, 0, .2]);
const STROKES = {
  over: { wind: pose([-.38, 1.55, -.12], [.2, .25, -1], [0, .3, 1], -.8, -.1), follow: pose([.04, 1.0, .36], [.35, -.7, .45], [0, -.5, 1], .45, .24), palm: [0, -.1, 1], at: [-.32, 2.18, .34], bias: [0, .55, -.1] },
  side: { wind: pose([-.52, 1.22, -.1], [-.85, .2, -.45], [0, 0, 1], -.65, 0), follow: pose([.02, 1.3, .4], [.6, .35, .7], [0, 0, 1], .45, .08), palm: [0, 0, 1], at: [-.82, 1.28, .36], bias: [-.35, .12, 0] },
  back: { wind: pose([.14, 1.24, .2], [.9, .25, -.2], [0, 0, -1], .7, .05), follow: pose([-.45, 1.3, .36], [-.7, .4, .6], [0, 0, -1], -.3, 0), palm: [0, 0, -1], at: [.5, 1.25, .42], bias: [.35, .15, 0] },
  under: { wind: pose([-.46, 1.02, -.16], [-.35, -.6, -.7], [0, 0, 1], -.35, .2), follow: pose([-.14, 1.34, .42], [.2, .75, .6], [0, .4, 1], .2, .05), palm: [0, .25, 1], at: [-.55, .65, .8], bias: [0, -.4, .15] },
  serve: { wind: pose([-.46, .98, -.2], [-.3, -.7, -.6], [0, 0, 1], -.3, .1), follow: pose([-.1, 1.3, .4], [.25, .7, .6], [0, .4, 1], .15, 0), palm: [0, .2, 1], at: [-.34, .92, .55], bias: [-.2, -.6, 0] },
};
const kindOf = (y, lx) => y > 1.7 ? 'over' : y < 1.02 ? 'under' : lx > .12 ? 'back' : 'side';
const toLocal = (x, z, face) => [x * Math.cos(face) - z * Math.sin(face), x * Math.sin(face) + z * Math.cos(face)];
const toWorld = (lx, lz, face) => [lx * Math.cos(face) + lz * Math.sin(face), -lx * Math.sin(face) + lz * Math.cos(face)];
// where to stand to take the shuttle at point c
function stance(c, bx, face) {
  const kind = kindOf(c.y, toLocal(c.x - bx, 0, face)[0]), a = STROKES[kind].at, [ox, oz] = toWorld(a[0], a[2], face); return { kind, x: c.x - ox, z: c.z - oz };
}
const SH = V(-.17, 1.38, .02), tmpC = V(), tmpG = V(), tmpD = V();
function hitPose(kind, c, dip) {
  const S = STROKES[kind], sh = tmpG.copy(SH); sh.y -= dip; const u = tmpD.copy(c).sub(sh).normalize(); u.x += S.bias[0]; u.y += S.bias[1]; u.z += S.bias[2]; u.normalize();
  const g = c.clone().addScaledVector(u, -REACH), r = g.clone().sub(sh), l = r.length(); if (l > .54) { g.copy(sh).addScaledVector(r, .54 / l); u.copy(c).sub(g).normalize(); }
  if (Math.abs(g.x) < .12 && g.z < .18) g.z = .18;
  return { g, d: u.clone(), p: V(...S.palm), twist: 0, bend: kind === 'under' ? .45 : .06 };
}

const SHOT_BTN = [['clear', 'Clear', 'K'], ['drop', 'Drop', 'J'], ['smash', 'Smash', 'L']];
const LEVEL = {
  // help: how fast you run to the shuttle by yourself when you leave the stick alone
  junior: { speed: 4.7, react: .19, slack: .9, err: .045, press: .08, smashErr: .2, smash: .45, max: 30, judge: .45, lazy: 1, help: 3, dig: .78 },
  sec: { speed: 5.2, react: .15, slack: .95, err: .03, press: .06, smashErr: .13, smash: .34, max: 33, judge: .2, lazy: .5, help: 3, dig: .8 },
  prof: { speed: 5.4, react: .14, slack: 1, err: .012, press: .025, smashErr: .07, smash: .25, max: 32, judge: .05, lazy: .2, help: 2.9, dig: .86 },
};

export const createBadminton = F => {
  const { G } = F;
  let K = null, R, court, ring, cue, ball, crowd, rackets, S = null;
  const arms = new Map(), fit = fitter(), mine = V();
  const armOf = h => { let a = arms.get(h); if (!a) arms.set(h, a = makeArm(h)); return a; };
  const W = (x, y, z) => mine.set(R.ox + x, R.y + y, R.oz + z);
  let net = null; // a friend on the far side (createRally in js/racketkit.js)

  /* ---------- things, built once ---------- */
  function makeRacket(col) {
    const g = new THREE.Group(), add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
    add(new THREE.CylinderGeometry(.017, .019, .18, 8), K.mat('#1c1c1f', .9)); add(new THREE.CylinderGeometry(.0055, .0055, .27, 6).translate(0, -.225, 0), K.mat('#c9ced4', .3, { metalness: .5 }));
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => V(Math.cos(i / 24 * 6.2832) * .112, -.48 + Math.sin(i / 24 * 6.2832) * .13, 0)), true);
    add(new THREE.TubeGeometry(curve, 48, .0095, 6, true), K.mat(col, .35, { emissive: col, emissiveIntensity: .25 }));
    const parts = []; for (let x = -.09; x < .095; x += .02) parts.push(new THREE.BoxGeometry(.0028, 2 * .127 * Math.sqrt(1 - (x / .11) ** 2), .002).translate(x, -.48, 0)); for (let y = -.11; y < .115; y += .02) parts.push(new THREE.BoxGeometry(2 * .11 * Math.sqrt(1 - (y / .128) ** 2), .0028, .002).translate(0, -.48 + y, 0));
    add(mergeGeometries(parts), new THREE.MeshBasicMaterial({ color: '#f4f1e4' }));
    return g;
  }
  function shuttleGeo() {
    const paint = (geo, c) => { geo = geo.toNonIndexed(); const col = new THREE.Color(c), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(a, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); geo.deleteAttribute('uv'); return geo; };
    const parts = [paint(new THREE.SphereGeometry(.033, 14, 8, 0, 6.2832, 0, 1.5708), '#e9d3ad'), paint(new THREE.CylinderGeometry(.033, .033, .016, 14).translate(0, -.008, 0), '#1f7a46'), paint(new THREE.CylinderGeometry(.03, .082, .12, 16, 1, true).translate(0, -.076, 0), '#dcdcd6'), paint(new THREE.TorusGeometry(.058, .004, 5, 20).rotateX(Math.PI / 2).translate(0, -.085, 0), '#c8432b')];
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; parts.push(paint(new THREE.BoxGeometry(.009, .135, .004).translate(0, -.078, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, 0, .03)).multiply(new THREE.Matrix4().makeTranslation(0, -.015, 0)).multiply(new THREE.Matrix4().makeRotationX(-.38)).multiply(new THREE.Matrix4().makeTranslation(0, .015, 0))), '#ffffff')); }
    return mergeGeometries(parts);
  }
  function buildCourt() {
    const g = new THREE.Group(), MW = 7.6, ML = 15.4, k = 133;
    const mat = K.sign(MW, ML, (c, w, h) => {
      c.fillStyle = '#14553f'; c.fillRect(0, 0, w, h); c.fillStyle = '#23875c'; const X = m => w / 2 + m * k, Y = m => h / 2 + m * k; c.fillRect(X(-HW), Y(-HL), HW * 2 * k, HL * 2 * k);
      c.fillStyle = '#ffffff'; const lw = .05 * k, V0 = (x, a, b) => c.fillRect(X(x) - lw / 2, Y(a), lw, (b - a) * k), H0 = (z, a, b) => c.fillRect(X(a), Y(z) - lw / 2, (b - a) * k, lw);
      for (const x of [-HW + .025, -SW, SW, HW - .025]) V0(x, -HL, HL);
      for (const z of [-HL + .025, -HL + .76, -SHORT, SHORT, HL - .76, HL - .025]) H0(z, -HW, HW);
      V0(0, -HL, -SHORT); V0(0, SHORT, HL);
    }, Math.round(MW * k));
    mat.side = THREE.FrontSide; mat.roughness = .85;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(MW, ML).rotateX(-Math.PI / 2), mat); floor.position.y = .014; floor.receiveShadow = true; g.add(floor);
    const post = K.mat('#2b3338', .5);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.56, 10).translate(0, .78, 0), post); p.position.x = s * (HW + .02); g.add(p); const b = new THREE.Mesh(new THREE.BoxGeometry(.34, .06, .34), post); b.position.set(s * (HW + .12), .03, 0); g.add(b); }
    const lines = [], N = 120, top = x => netH(x) - .02, bottom = x => netH(x) - .76;
    for (let i = 0; i <= N; i++) { const x = -HW + i / N * HW * 2; lines.push(x, bottom(x), 0, x, top(x), 0); }
    for (let j = 0; j <= 14; j++) for (let i = 0; i < 12; i++) { const a = -HW + i / 12 * HW * 2, b = a + HW / 6; lines.push(a, lerp(bottom(a), top(a), j / 14), 0, b, lerp(bottom(b), top(b), j / 14), 0); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
    g.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#101614', transparent: true, opacity: .8 })));
    const tape = (yf, h, col) => { const t = new THREE.PlaneGeometry(HW * 2, h, 24, 1), a = t.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) + yf(a.getX(i))); const o = new THREE.Mesh(t, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); g.add(o); };
    tape(x => netH(x) - .022, .055, '#ffffff'); tape(x => netH(x) - .76, .018, '#c9d0cc');
    return g;
  }
  function build() {
    K = createKit(F, 'badminton');
    court = K.add(buildCourt());
    ring = K.add(new THREE.Mesh(new THREE.RingGeometry(.2, .29, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23a', transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide })));
    cue = K.cue(.2);
    ball = K.ball(.034, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .6, emissive: '#555550' }), shuttleGeo());
    rackets = [makeRacket('#ff6a2a'), makeRacket('#2a9bff')];
    for (const [k, name, key] of SHOT_BTN) { const b = K.button(G.isTouch ? name : `${name} [${key}]`, () => press(k), k === 'smash' ? 'main' : ''); b.dataset.shot = k; }
    K.buttons = [...K.btns.children];
  }

  /* ---------- a game ---------- */
  const side = p => p.i === 0 ? 1 : -1; // which half: you +z, them -z
  const other = p => S.pl[1 - p.i];
  function person(i, h, face) { return { i, h, arm: armOf(h), x: 0, z: 0, face, sw: null, v: 0, plan: null, dip: 0, step: 0 }; }
  function start(mode, duel, resume) {
    if (!K) build();
    mode = OPPS[mode] ? mode : 'junior';
    K.open(); R = enterHall(G); court.position.set(R.ox, R.y, R.oz);
    crowd ??= standCrowd(K, R); crowd.show(true);
    K.on.swipe = d => { const u = d.dx / d.len, up = -d.dy / d.len; press(up > .35 ? 'clear' : up < -.35 ? 'down' : 'auto', Math.abs(u) > .25 ? clamp(u * 1.15, -1, 1) : null); }; K.on.up = d => { if (!d.swiped) press('auto'); };
    net = duel ? createRally(K, duel) : null; const O = net ? net.opp : OPPS[mode], them = net ? net.man() : K.man(O.role, O.seed); them.group.userData.near = false;
    S = { mode, O, L: net ? LEVEL.sec : LEVEL[mode], now: 0, pl: [person(0, K.me, Math.PI), person(1, them, 0)], score: [0, 0], server: 0, phase: 'pre', t: 0, rally: 0, path: null, flight: false, netted: false, last: -1, serveShot: false, armed: null, acc: 0, rallies: [], hits: 0 };
    ball.on(true); ball.trail = false; net?.open(S, resume); positions(true); hud(); K.stick(true);
    if (net) return;
    G.ui.subtitle(O.name, mode === 'prof' ? 'Aaram se khelenge. Galti nahi karunga. \u2014 We play slowly. I do not miss.' : mode === 'sec' ? 'Jaldi, court 5 baje tak hi hai. \u2014 Hurry, the court is only till 5.' : 'Sir, halka khelna, pehla semester hai. \u2014 Go easy, it is my first semester.', 4);
  }
  function stop() {
    rackets[0].removeFromParent(); for (const a of arms.values()) a.release(); K.close(); crowd?.show(false); S = net = null;
  }
  // where both stand for the next serve
  function positions(jump) {
    const even = S.score[S.server] % 2 === 0, s = S.server === 0 ? 1 : -1, sx = (even ? 1 : -1) * s; // the server's own right hand side when even
    for (const p of S.pl) { const me = p.i === S.server, z = side(p) * (me ? 2.75 : 3.5), x = me ? sx * .85 : -sx * 1.25; p.home = [x, z]; p.sw = null; p.plan = null; if (jump) { p.x = x; p.z = z; } }
    S.serveX = sx;
  }
  function hud() {
    const n = S.O.name.replace(/^(Prof\. |First-year )/, '').replace('Relative Grading', 'Prof.');
    K.score(`${S.score[0]} \u2013 ${S.score[1]}`, `You vs ${n}${G.isTouch && innerWidth < innerHeight ? '' : ' \u00b7 to 11'}`);
    K.balls([`Rally ${S.hits}`, net ? 'To 11' : `Best ${K.best.get('rally')}`]);
  }

  /* ---------- your buttons ---------- */
  function press(shot, aim = null) {
    if (!S) return; const me = S.pl[0];
    if (S.phase === 'serve' && S.server === 0) return serve(me, shot, aim);
    if (S.phase !== 'rally' || S.last === 0 || me.sw) return;
    S.armed = { shot, aim, at: S.now };
    plan(me);
  }
  // the first moment the shuttle can be taken from where this person can get to
  function intercept(p, speed, slack, from, highest = 2.3) {
    const s = side(p); let best = null;
    for (const q of S.path) {
      if (q.t < from || q.z * s < .12 || q.y > highest || q.y < .14) continue;
      const st = stance(q, p.x, p.face), d = Math.hypot(st.x - p.x, st.z - p.z);
      if (d <= speed * Math.max(0, q.t - S.now - .1) + slack) return { t: q.t, c: V(q.x, q.y, q.z), kind: st.kind, x: st.x, z: st.z, d };
      if (!best || d - speed * (q.t - S.now) < best.over) best = { t: q.t, c: V(q.x, q.y, q.z), kind: st.kind, x: st.x, z: st.z, d, over: d - speed * (q.t - S.now), miss: true };
    }
    return best;
  }
  function plan(me) {
    if (!S.armed || !S.path) return;
    const a = S.armed, it = intercept(me, 5.2, .8, S.now + .07, a.shot === 'drop' ? 2.0 : a.shot === 'smash' || a.shot === 'down' ? TOP : 2.3);
    if (!it) { me.sw = { t: -.14, kind: 'over', c: V(me.x + .3, 2, me.z - .3), air: true }; S.armed = null; net?.swing(me.sw); return; }
    if (it.t - S.now > 1.1) return; // pressed early: wait for it
    // the best moment is while the shuttle is still high: too long before it, or once it has dropped, costs power and aim
    const lead = it.t - a.at, best = S.best ?? it.t, late = Math.max(0, it.t - best - .1), early = Math.max(0, lead - .42); a.q = clamp(1 - early * .45 - late * .9, .62, 1); a.fine = !early && late < .05; if (S.phase === 'rally') K.timing(late > .02 ? .05 + late : early ? -.045 - early * .3 : 0, .05, .3);
    me.plan = it; S.armed = null;
    me.plan.shot = a.shot; me.plan.aim = a.aim; me.plan.q = a.q; me.plan.fine = a.fine;
    me.sw = { t: Math.max(-WIND, S.now - it.t), kind: it.kind, c: it.c, T: it.t, hop: clamp(it.c.y - 2.25, 0, TOP - 2.25) }; net?.swing(me.sw, it.t - S.launched);
  }

  /* ---------- serving and hitting ---------- */
  function serve(p, shot, aim) {
    if (p.sw) return;
    p.sw = { t: -.34, kind: 'serve', serve: true, shot: shot === 'drop' || shot === 'down' ? 'serveLow' : 'serveHigh', aim, c: null }; S.phase = 'swing'; if (!p.i) net?.swing(p.sw);
  }
  function choose(p, c) {
    const depth = Math.abs(c.z), opp = other(p), od = Math.abs(opp.z);
    if (c.y >= 1.9) return depth < 4.4 && Math.random() < (p.i ? .55 : .3) ? 'smash' : Math.random() < .68 ? 'clear' : 'drop';
    if (depth < 2.6 && c.y < 1.45) return od > 3 ? 'drop' : 'clear';
    return Math.random() < .75 ? 'clear' : 'drop';
  }
  function strike(p, shot, aim, q, err) {
    const s = side(p), opp = other(p), c = ball.p.clone().sub(W(0, 0, 0)), L = S.L;
    const fine = !p.i && p.fine; let kind = shot === 'down' ? (c.y > 1.8 ? 'smash' : 'drop') : shot, tx, tz, max = p.i ? L.max : fine ? 37 : 28;
    if (kind === 'smash' && c.y < 1.8) { kind = 'clear'; if (!p.i) K.tip('Too low to smash. Smash only from above your head.'); }
    if (p.sw.serve) {
      const dir = -S.serveX; tx = dir * (aim == null ? rnd(.6, 1.9) : clamp(1.25 + aim * dir * .9, .35, 2.25));
      tz = -s * (kind === 'serveLow' ? rnd(2.35, 2.7) : rnd(5.3, 6.0));
    } else {
      const away = Math.abs(opp.x) > .25 ? -Math.sign(opp.x) : (Math.random() < .5 ? -1 : 1);
      tx = aim != null ? aim * 2.05 : away * rnd(.4, p.i ? (S.mode === 'junior' ? 1.9 : 2.2) : 1.8);
      const depth = kind === 'clear' ? (p.i && S.mode === 'junior' ? rnd(4.2, 5.6) : rnd(5.3, 6.05)) : kind === 'drop' ? (Math.abs(c.z) < 2.2 ? rnd(.55, 1.1) : rnd(.95, 1.7)) : rnd(3.1, 4.6);
      tz = -s * depth;
    }
    const from = c.clone(), sol = solve(from, tx, tz, kind, max);
    let ds = 1, dy = 0, de = 0;
    const slop = p.i ? 0 : (1 - q);
    ds += rnd(-1, 1) * (.012 + slop * .22); dy += rnd(-1, 1) * (.008 + slop * .13); de += rnd(-1, 1) * (.008 + slop * .1);
    if (err === 'net') { de -= .2; ds *= .8; if (kind === 'clear' || kind === 'serveHigh') { de -= .55; ds = .45; } }
    else if (err === 'long') ds = kind === 'drop' ? 1.9 : 1.45;
    else if (err === 'wide') dy += (tx >= 0 ? 1 : -1) * (p.sw.serve ? .3 : .32);
    const v = launch(sol, ds, dy, de);
    net?.stroke({ p: from, v }, { kind, serve: !!p.sw.serve }); S.launched = S.now; S.v = v; S.from = from; S.path = path(from, v, S.now); S.flight = true; S.netted = false; S.last = p.i; S.serveShot = p.sw.serve; S.acc = 0; S.hits++; S.phase = 'rally'; S.kind = kind; S.kinds = (S.kinds || {}); S.kinds[kind] = (S.kinds[kind] || 0) + 1; S.best = null;
    K.sound.pock(kind === 'smash' ? 1.9 : kind === 'drop' ? .55 : 1.1); K.tip(''); hud();
    if (kind === 'smash') { K.sound.bat(.5); if (!p.i) K.big(fine ? 'PERFECT SMASH!' : 'SMASH!', false, .6); crowd.cheer(.5); }
    if (!p.i) { K.hit(kind === 'smash' ? 1 : kind === 'drop' ? .15 : .35, ball.p); ball.hot = kind === 'smash' ? 1 : 0; } else if (kind === 'smash') K.hit(.4);
    // the other side now thinks about it
    opp.plan = null; opp.sw = opp.sw?.t < AFTER && opp.sw.t > 0 ? opp.sw : null; S.armed = null;
    if (opp.i === 1 && !net) think(opp, kind);
  }
  // the other phone hit it: the same shuttle leaves their racket here
  function arrive(m) {
    const from = V(-num(m.p[0], -5, 5, 0), num(m.p[1], 0, 3.2, 1), -num(m.p[2], -8, 8, -2)), v = V(-num(m.v[0], -45, 45, 0), num(m.v[1], -45, 45, 5), -num(m.v[2], -45, 45, 10)), kind = ['clear', 'drop', 'smash', 'serveHigh', 'serveLow'].includes(m.kind) ? m.kind : 'clear', opp = S.pl[1];
    S.launched = S.now; S.v = v; S.from = from; S.path = path(from, v, S.now); S.flight = true; S.netted = false; S.last = 1; S.serveShot = !!m.serve; S.acc = 0; S.hits = int(m.h, 1, 999, S.hits + 1); S.phase = 'rally'; S.kind = kind; S.best = null; S.armed = null; S.pl[0].plan = null;
    if (!opp.sw || opp.sw.t < -.06) opp.sw = { t: 0, kind: m.serve ? 'serve' : kindOf(from.y, 0), c: from.clone(), serve: !!m.serve };
    ball.p.copy(W(from.x, from.y, from.z)); K.sound.pock(kind === 'smash' ? 1.9 : kind === 'drop' ? .55 : 1.1); if (kind === 'smash') { K.sound.bat(.5); K.hit(.4); } hud();
  }
  function think(p, kind) {
    const L = S.L, end = S.path[S.path.length - 1], s = side(p);
    p.react = S.now + L.react + (kind === 'smash' && S.mode === 'junior' ? .08 : 0);
    if (end.z * s < 0 || S.path.net) return;
    const outBy = S.serveShot ? Math.max(SHORT - Math.abs(end.z), Math.abs(end.z) - HL, Math.abs(end.x) - SW) : Math.max(Math.abs(end.x) - SW, Math.abs(end.z) - HL);
    if (outBy > L.judge || (outBy > .05 && Math.random() > L.lazy * .5)) return; // it is going out: leave it
    const tired = clamp(1 - (S.hits - 14) * .022, .55, 1); // long rallies wear them down
    // a smash is dug out on instinct: a lunge from where they stand, if it comes near enough. Aim it away from them to beat it
    const dig = kind === 'smash' && Math.random() < L.dig; if (dig) p.react = S.now + .06;
    const it = intercept(p, L.speed * tired * (dig ? 1.35 : 1), L.slack * tired + (dig ? .75 : 0), dig ? S.now + .27 : p.react + (1 - tired) * .5, S.mode === 'prof' ? 2.2 : 2.3); if (!it) return; it.dig = dig;
    // a serve may not be volleyed back before it is a fair one, so wait until it has crossed
    p.plan = it; p.plan.smashed = kind === 'smash';
  }
  function contact(p) {
    const sw = p.sw, pl = p.plan;
    const c = ball.p;
    if (sw.serve) {
      c.copy(p.arm.head);
      const err = p.i && Math.random() < S.L.err * .5 ? (Math.random() < .5 ? 'net' : 'long') : null;
      strike(p, sw.shot, sw.aim, .96, err); return;
    }
    if (!pl || sw.air) { K.sound.boot(.25); return; }
    const at = W(pl.c.x, pl.c.y, pl.c.z), gap = p.arm.head.distanceTo(at);
    if (gap > (pl.dig ? 1.05 : .62) || S.phase !== 'rally' || S.last === p.i) { if (!p.i && S.phase === 'rally') K.big('Missed!', true, .7); p.plan = null; return; }
    let err = null, q = pl.q ?? 1, shot = pl.shot;
    if (p.i) {
      const L = S.L, stretched = pl.d > 1.7 || pl.c.y < .55, risk = L.err + (stretched ? L.press : 0) + (pl.smashed ? L.smashErr : 0) + (S.pl[0].fine ? .025 : 0) + clamp((S.hits - 10) * .01, 0, .1);
      if (Math.random() < risk) { err = ['net', 'long', 'wide'][Math.random() * 3 | 0]; }
      shot = pl.c.y > 1.9 && Math.abs(pl.c.z) < 4.6 && Math.random() < L.smash ? 'smash' : S.mode === 'prof' ? (Math.random() < (other(p).z > 3.2 ? .42 : .2) ? 'drop' : 'clear') : choose(p, pl.c);
      if (shot === 'smash' && S.mode !== 'sec' && S.mode !== 'prof' && pl.d > 1.2) shot = 'clear';
    } else {
      if (shot === 'auto') shot = choose(p, pl.c); if (shot === 'down') shot = pl.c.y > 1.8 ? 'smash' : 'drop';
      if (pl.d > 2.6) q = Math.min(q, .85);
      // an awkward or rushed stroke sometimes goes astray
      if (Math.random() < (1 - q) * .4 + (S.kind === 'smash' ? .08 : 0) + (pl.c.y < .4 ? .06 : 0) + (shot === 'smash' ? clamp((Math.abs(pl.c.z) - 3.4) * .11, .02, .3) * (pl.fine ? .5 : 1) : 0)) err = ['net', 'long', 'wide'][Math.random() * 3 | 0];
    }
    if (gap < .62) c.copy(p.arm.head); else c.copy(at); p.plan = null; p.fine = !!pl.fine;
    strike(p, shot, p.i ? null : pl.aim ?? aimHeld(), q, err);
  }
  const aimHeld = () => { const m = K.move(); return Math.abs(m.x) > .45 ? Math.sign(m.x) : null; };

  /* ---------- the umpire ---------- */
  function land(x, z) {
    if (net && S.last === 0) return; // their phone is the umpire for my shot
    const hitter = S.last, hs = hitter === 0 ? 1 : -1;
    let winner, call;
    if (z * hs > 0) { winner = 1 - hitter; call = S.netted ? 'NET!' : 'Did not cross'; }
    else {
      const wide = Math.abs(x) > SW + .03, long = Math.abs(z) > HL + .03;
      let bad = wide ? 'WIDE!' : long ? 'LONG!' : null;
      if (S.serveShot && !bad) { if (Math.abs(z) < SHORT - .03) bad = 'SHORT!'; else if (x * -S.serveX < -.03) bad = 'WRONG BOX!'; }
      if (bad) { winner = 1 - hitter; call = bad; } else { winner = hitter; call = 'IN!'; }
    }
    point(winner, call);
  }
  function point(winner, call, told) {
    if (net && !told) net.point(winner, call);
    S.flight = false; S.phase = 'point'; S.t = 1.8; S.score[winner]++; S.server = winner; S.best = null; if (winner === 0 && call === 'IN!' && S.kind === 'smash') K.slow(.45, 500); S.armed = null;
    const rally = S.hits; S.rallies.push(rally); for (const p of S.pl) p.plan = null; K.best.set(rally, 'rally');
    const mineP = winner === 0; K.big(call === 'IN!' ? (mineP ? 'YOUR POINT!' : `${S.O.name.split(' ')[0] === 'Prof.' ? 'PROF\u2019S' : 'THEIR'} POINT`) : call, !mineP, 1.3);
    hud(); S.hits = 0;
    if (/NET|Did not/.test(call)) K.voice('guard', 'Umpire', 'net', UMPIRE.net); else if (call !== 'IN!') K.voice('guard', 'Umpire', 'out', UMPIRE.out);
    else if (!net && (Math.random() < .6 || rally > 7)) K.voice(S.O.role === 'senior' ? 'senior' : S.O.role, S.O.name, S.mode + mineP, mineP ? S.O.lines.lose : S.O.lines.win);
    if (rally >= 6 || mineP) { crowd.cheer(rally >= 6 ? 2 : 1); if (rally >= 6) K.sound.cheer(); else K.sound.clap(); }
    K.sound.good(mineP ? 3 : 0);
  }
  function over() {
    const [a, b] = S.score, won = a > b, money = won ? S.O.money : 0, long = Math.max(0, ...S.rallies);
    S.phase = 'over'; K.stick(false); if (won) { K.sound.cheer(); crowd.cheer(4); } K.voice('guard', 'Umpire', 'match', UMPIRE.match);
    if (net) return K.finish(won ? 'YOU WIN' : 'YOU LOSE', `${a} \u2013 ${b} against ${S.O.name}.\nLongest rally: ${long} shots.`, won ? 100 : 20, net.D.buttons());
    K.finish(won ? 'YOU WIN' : 'YOU LOSE', `${a} \u2013 ${b} against ${S.O.name}.\nLongest rally: ${long} shots.\n\n${won ? (S.mode === 'prof' ? 'He has asked for a re-evaluation of the shuttle.' : 'The sports committee may consider you. After the paperwork.') : (b - a > 6 ? 'The shuttle filed a complaint: you never visited.' : 'So close. Blame the fan. There is no fan.')}`, money);
  }

  /* ---------- every frame ---------- */
  function move(p, tx, tz, speed, dt) {
    const s = side(p); tx = clamp(tx, -3.7, 3.7); tz = s * clamp(tz * s, .4, 7.5);
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz) || 1e-6, want = d > .02 ? Math.min(speed, d * 14) : 0, k = Math.min(1, dt * (p.i ? 22 : 13));
    p.sx = (p.sx || 0) + (dx / d * want - (p.sx || 0)) * k; p.sz = (p.sz || 0) + (dz / d * want - (p.sz || 0)) * k; p.x += p.sx * dt; p.z += p.sz * dt; const go = Math.hypot(p.sx, p.sz) > .15; p.mx = go ? p.sx : 0; p.mz = go ? p.sz : 0;
  }
  function animate(p, dt) {
    const h = p.h, sw = p.sw, v = Math.hypot(p.mx || 0, p.mz || 0), back = (p.mz || 0) * side(p) > .5;
    const hop = sw?.hop ? sw.hop * Math.max(0, 1 - (Math.min(0, sw.t) / WIND) ** 2) * Math.max(0, 1 - (Math.max(0, sw.t) / .26) ** 2) : 0; h.group.position.set(R.ox + p.x, R.y + .014 + hop, R.oz + p.z); h.group.rotation.set(0, p.face, 0);
    h.setPose(v > 2.9 ? 'run' : v > .2 ? 'walk' : 'idle', back ? -v : v, dt);
    let st, dip = 0, stp = 0, left;
    if (sw) {
      const S2 = STROKES[sw.kind], t = sw.t;
      let c = null;
      if (sw.serve) c = tmpC.set(...S2.at);
      else { const [lx, lz] = toLocal(sw.c.x - p.x, sw.c.z - p.z, p.face); c = tmpC.set(lx, sw.c.y - hop, lz); }
      const low = sw.kind === 'under' ? 1 : sw.c && !sw.serve && sw.c.y < 1.3 && Math.hypot(c.x, c.z) > 1 ? .6 : 0;
      const env = clamp(Math.min((t + .3) / .2, (AFTER - t) / .25), 0, 1); dip = low * .26 * env; stp = low * .42 * env;
      if (sw.kind === 'over') dip = .05 * env;
      st = stroke(READY, S2.wind, hitPose(sw.kind, c, dip), S2.follow, t);
      const up = sw.kind === 'over' && t < -.02 ? clamp(1 + t * 1.5, 0, 1) : 0;
      left = sw.serve ? (t < 0 ? tmpG.set(-.14, 1.02, .5) : tmpG.set(.22, 1.0, .3)) : up ? tmpG.set(.16, 1.45 + up * .25, .32) : tmpG.set(.34, 1.05 - dip, .22);
    } else {
      const holding = (S.phase === 'serve' || S.phase === 'pre') && p.i === S.server;
      st = stroke(READY, READY, holding ? STROKES.serve.wind : READY, READY, holding ? 0 : 9);
      left = holding ? tmpG.set(-.12, 1.02, .46) : tmpG.set(.3, 1.02, .24);
    }
    p.arm.body(st.twist, st.bend + .04, dip, stp);
    p.arm.hold(rackets[p.i], REACH, st.g, st.d, st.p, left);
  }
  const prevQ = new THREE.Quaternion(), UP = V(0, 1, 0), dirV = V();
  function update(dt) {
    if (!S) return; dt = Math.min(dt, .05); K.tick(dt); crowd.update(dt);
    const me = S.pl[0], opp = S.pl[1];
    if (S.phase === 'over') { for (const p of S.pl) { p.mx = p.mz = 0; p.sw = null; animate(p, dt); } K.syncMe(); return; }
    const real = dt; if (net) dt = net.pace(dt, opp.meetAt, !!S.sim && S.sim.p.y < .4 && S.sim.p.z < 0 && S.v?.y < 0); S.now += dt;
    if (net) { net.take({ ball: arrive, point: (w, c) => point(w, c, true) }); net.follow(opp, real); net.pos({ x: me.x, z: me.z }); }
    if (S.phase === 'pre' || S.phase === 'serve') {
      for (const p of S.pl) if (!(net && p.i)) move(p, p.home[0], p.home[1], 3, real);
      if (S.phase === 'pre' && (S.t -= dt) <= 0 && S.pl.every(p => (net && p.i) || Math.hypot(p.x - p.home[0], p.z - p.home[1]) < .1)) { S.phase = 'serve'; S.t = 1.1; K.tip(S.server === 0 ? (G.isTouch ? 'Your serve: swipe up for a long one, down for a short one.' : 'Your serve: Space or K high, J short. A / D aims.') : `${S.O.name} to serve.`); }
      else if (!net && S.phase === 'serve' && S.server === 1 && (S.t -= dt) <= 0) serve(opp, Math.random() < (S.mode === 'prof' ? .5 : .25) ? 'drop' : 'clear', null);
    } else if (S.phase === 'point') {
      me.mx = me.mz = 0; if (!net) opp.mx = opp.mz = 0;
      if ((S.t -= dt) <= 0) { const [a, b] = S.score; if ((Math.max(a, b) >= 11 && Math.abs(a - b) >= 2) || Math.max(a, b) >= 15) over(); else { S.phase = 'pre'; S.t = .4; S.path = null; positions(false); if (a >= 10 || b >= 10) K.big(`${a >= b ? 'GAME' : 'MATCH'} POINT`, a < b, 1); } }
    }
    if (S.phase === 'over') return;
    if (S.phase === 'rally' || S.phase === 'swing') rallyMove(real);
    // swings
    for (const p of S.pl) {
      if (p.i && !p.sw && p.plan && S.phase === 'rally' && S.now >= p.plan.t - WIND) p.sw = { t: S.now - p.plan.t, kind: p.plan.kind, c: p.plan.c, T: p.plan.t };
      const sw = p.sw; let hit = false;
      if (sw) { if (sw.t < 0) { sw.t = sw.T ? S.now - sw.T : sw.t + dt; if (sw.t >= 0) { sw.t = 0; hit = true; } } else sw.t += dt; }
      animate(p, dt);
      if (hit && !(net && p.i)) contact(p);
      if (p.sw === sw && sw && sw.t > AFTER) p.sw = null;
    }
    // shuttle
    if (S.flight && S.phase !== 'over') {
      S.acc += dt; let n = 0;
      const b = S.sim ||= { p: V() }; if (S.simFrom !== S.from) { S.simFrom = S.from; b.p.copy(S.from); }
      while (S.acc >= H && n++ < 40) { S.acc -= H; if (step(b.p, S.v)) { S.netted = true; K.sound.knock(.5); } if (b.p.y <= .02) { b.p.y = .02; S.flight = false; K.sound.knock(.25); break; } }
      ball.p.copy(W(b.p.x, b.p.y, b.p.z)); dirV.copy(S.v).normalize();
      if (!S.flight && S.phase === 'rally') land(b.p.x, b.p.z);
    } else if (S.phase === 'pre' || S.phase === 'serve' || S.phase === 'swing') {
      const p = S.pl[S.server], t = p.sw?.t ?? -1; dirV.set(0, -1, 0);
      const [lx, lz] = [t > -.2 ? lerp(-.16, -.34, clamp((t + .2) / .2, 0, 1)) : -.16, t > -.2 ? lerp(.5, .56, (t + .2) / .2) : .5], [ox, oz] = toWorld(lx, lz, p.face);
      ball.p.copy(W(p.x + ox, t > -.2 ? lerp(1.12, .92, clamp((t + .2) / .2, 0, 1)) : 1.12, p.z + oz));
    }
    ball.draw(R.y + .014, dt); ball.trail = S.flight && S.v.length() > 9;
    const k = 1.55; ball.mesh.scale.setScalar(k);
    prevQ.setFromUnitVectors(UP, dirV); if (S.phase === 'rally' && S.now - (S.path?.[0].t || 0) < .06) ball.mesh.quaternion.slerp(prevQ, .6); else ball.mesh.quaternion.copy(prevQ);
    marker();
    K.syncMe();
  }
  function rallyMove(dt) {
    const me = S.pl[0], opp = S.pl[1], L = S.L;
    // you: the stick, helped a little towards where the shuttle is coming
    const m = K.move(), moving = Math.hypot(m.x, m.y) > .15;
    if (S.armed) plan(me);
    let tx = me.x, tz = me.z, sp2 = 0;
    const incoming = S.phase === 'rally' && S.last === 1;
    if (incoming) {
      const end = S.path[S.path.length - 1], out = Math.abs(end.x) > SW + .12 || Math.abs(end.z) > HL + .12 || (S.serveShot && Math.abs(end.z) < SHORT - .12);
      const it = me.plan || (out || S.path.net ? null : intercept(me, 4.6, .5, S.now + .05, 2.3));
      if (it) { tx = it.x; tz = it.z; sp2 = me.plan ? 5.4 : L.help; }
    } else if (S.phase === 'rally') { tx = 0; tz = 3.4; sp2 = 1.7; }
    if (moving && !(me.plan && me.sw?.t > -.2)) { const gx = m.x * 4.8, gz = -m.y * 4.8, d = Math.hypot(tx - me.x, tz - me.z), pull = incoming && d > .05 ? (me.plan ? 2.5 : 1.1) : 0; const vx = gx + (tx - me.x) / (d || 1) * pull, vz = gz + (tz - me.z) / (d || 1) * pull, v = Math.hypot(vx, vz); move(me, me.x + vx, me.z + vz, Math.min(v, 5.4), dt); }
    else if (S.phase === 'swing' && S.server === 0) { me.mx = me.mz = 0; }
    else move(me, tx, tz, sp2, dt);
    // them
    if (net) return;
    if (opp.plan && S.now >= opp.react) move(opp, opp.plan.x, opp.plan.z, L.speed * (opp.plan.dig ? 1.9 : opp.plan.d > 1 ? 1.15 : 1) * clamp(1 - (S.hits - 14) * .022, .55, 1), dt);
    else if (S.phase === 'rally' && S.last === 1) move(opp, 0, -3.3, L.speed * .6, dt);
    else opp.mx = opp.mz = 0;
  }
  function marker() {
    const live = S.phase === 'rally' && S.flight && S.path;
    ring.visible = !!live; cue.off(); let go = false, smash = false;
    if (live) {
      const e = S.path[S.path.length - 1], mineR = e.z > 0 && S.last === 1, out = Math.abs(e.x) > SW + .03 || Math.abs(e.z) > HL + .03 || (S.serveShot && Math.abs(e.z) < SHORT - .03);
      ring.position.copy(W(e.x, .03, e.z));
      if (mineR && !out && !S.pl[0].sw) { const it = intercept(S.pl[0], 4.2, .7, S.now + .07, 2.3); if (it && !it.miss) { const lead = it.t - S.now; if (lead > .08) S.best = Math.min(S.best ?? 9e9, it.t); go = lead < .5; smash = it.c.y > 1.85; const w = W(it.c.x, it.c.y, it.c.z); cue.at(w.x, w.y, w.z, lead - .24, .2); } }
      ring.material.color.set(out ? '#ff4a3a' : go ? '#46ff7a' : mineR ? '#ffd23a' : '#ffffff'); ring.material.opacity = mineR ? .95 : .45; ring.scale.setScalar(go ? 1.6 + Math.sin(S.now * 18) * .14 : 1.25);
      if (go && S.score[0] + S.score[1] < 3) K.tip(G.isTouch ? 'Swipe up: far. Down: smash.' : 'NOW! Space, or K / J / L.');
      else if (mineR && out && !S.netted) K.tip('Red ring: it is going out. Leave it.');
    }
    for (const b of K.buttons) b.classList.toggle('go', go && (b.dataset.shot !== 'smash' || smash));
  }
  function snapshot() { return net && S && S.phase !== 'over' ? net.scores(S.score, S.server) : null; }
  function toComputer() {
    if (!net || !S) return; net.close(); net = null; S.mode = 'sec'; S.L = LEVEL.sec; S.O = { ...OPPS.sec, name: 'the computer' }; const opp = S.pl[1]; opp.meetAt = null; positions(S.phase === 'pre' || S.phase === 'serve');
    if (S.phase === 'rally' && S.last === 0 && S.flight) think(opp, S.kind); if (S.phase === 'serve') S.t = 1; hud();
  }
  function eye(cam) {
    if (!S) return;
    const pts = [];
    for (const x of [-HW, HW]) for (const z of [-HL, HL]) pts.push(V(x, 0, z));
    pts.push(V(-HW, 1.56, 0), V(HW, 1.56, 0), V(0, 2.3, 5.8));
    const f = fit(cam.aspect, pts, cam.aspect < 1 ? .6 : .48, .97), x = R.ox + S.pl[0].x * .16;
    K.cam(x + f.pos.x, R.y + f.pos.y, R.oz + f.pos.z, x, R.y + f.target.y, R.oz + f.target.z, 4, f.vf / (cam.aspect > 1 ? 1 : 1.45)); K.eye(cam);
  }
  return {
    id: 'badminton', name: 'Badminton', sport: true, how: 'Singles to 11. Get to the ring, then swipe (or K / J / L) as the shuttle arrives.', color: 0x2fbf71, room: 'stadium', seated: true, modes: MODES,
    at: () => { const p = G.places.stadium; return { x: p.x - 6, z: p.z + 4 }; },
    icon: () => [[new THREE.ConeGeometry(.34, .6, 14, 1, true).translate(0, 1.75, 0), '#f4f4ee'], [new THREE.SphereGeometry(.17, 14, 10).translate(0, 1.42, 0), '#2fbf71'], [new THREE.CylinderGeometry(.05, .05, 1.1, 8).translate(0, .65, 0), '#2fbf71']],
    start, stop, update, eye, online: [['badminton', 'Badminton', 'First to 11, win by two (15 at most). Each of you plays your own shots.']], snapshot, toComputer,
    key: c => { if (c === 'KeyK') press('clear'); else if (c === 'KeyJ') press('drop'); else if (c === 'KeyL') press('smash'); else if (c === 'Space') press('auto'); },
    get state() { return S; }, press,
  };
};
