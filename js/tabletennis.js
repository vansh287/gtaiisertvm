// Table tennis in the Indoor Stadium. Positions are local to the hall: x across the table, z along it, you at +z, the net at z = 0.
import * as THREE from 'three';
import { createKit, clamp, lerp, rnd } from './sportkit.js';
import { OPPS, MODES, UMPIRE, enterHall, standCrowd, fitter, makeArm, pose, stroke, WIND, AFTER, createRally } from './racketkit.js';
import { num, int } from './duel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const HL = 1.37, HW = .7625, TOP = .76, NET = TOP + .1525, R0 = .02, G0 = 9.81, H = 1 / 240, PLANE = 1.5, REACH = .135;

/* ---------- flight: gravity, air drag and the dip or float that spin gives ---------- */
// b = {p, v, top}; returns what it met in this step: 'near' or 'far' (a bounce on that half), 'net', 'floor' or null
function step(b, h = H) {
  const p = b.p, v = b.v, s = v.length(), z0 = p.z, y0 = p.y;
  v.x -= v.x * s * .11 * h; v.y -= (G0 + v.y * s * .11 + b.top * Math.abs(v.z) * .75) * h; v.z -= v.z * s * .11 * h; p.addScaledVector(v, h);
  if (z0 * p.z <= 0 && z0 !== p.z && Math.abs(p.x) < .915) { const y = y0 + (p.y - y0) * z0 / (z0 - p.z); if (y < NET + R0 && y > TOP - .02) { p.z = Math.sign(z0) * .025; v.set(v.x * .2, Math.min(v.y, 0) * .3, -v.z * .12); b.top = 0; return 'net'; } }
  if (v.y < 0 && p.y <= TOP + R0 && y0 > TOP + R0 - .04 && Math.abs(p.x) <= HW + .012 && Math.abs(p.z) <= HL + .012) { p.y = TOP + R0; v.y *= -.9; v.z = v.z * .92 + Math.sign(v.z) * b.top * .7; v.x *= .93; b.top *= .6; return p.z > 0 ? 'near' : 'far'; }
  if (p.y <= R0) { p.y = R0; v.set(v.x * .4, -v.y * .5, v.z * .4); return 'floor'; }
  return null;
}
const clone = b => ({ p: b.p.clone(), v: b.v.clone(), top: b.top });
function path(ball, t0) {
  const b = clone(ball), out = [], ev = [];
  for (let i = 0; i < 620; i++) { const e = step(b); if (e) ev.push(e); if (i % 3 === 0 || e) out.push({ t: t0 + (i + 1) * H, x: b.p.x, y: b.p.y, z: b.p.z, vy: b.v.y, ev: ev.slice(), e }); if (e === 'floor') break; }
  return out;
}
// velocity that carries the ball from `from` to the point `to` in T seconds; a longer, higher flight if the net is in the way
function aimAt(from, to, T, top) {
  let v;
  for (let k = 0; k < 6; k++, T *= 1.13) {
    v = to.clone().sub(from).divideScalar(T); v.y += G0 * T / 2;
    let low = 9;
    for (let j = 0; j < 6; j++) {
      const b = { p: from.clone(), v: v.clone(), top }; low = 9; const n = Math.round(T * 240);
      for (let i = 0; i < n; i++) { const z0 = b.p.z, s = b.v.length(); b.v.x -= b.v.x * s * .11 * H; b.v.y -= (G0 + b.v.y * s * .11 + b.top * Math.abs(b.v.z) * .75) * H; b.v.z -= b.v.z * s * .11 * H; b.p.addScaledVector(b.v, H); if (z0 * b.p.z <= 0) low = b.p.y; }
      v.addScaledVector(b.p.sub(to), -1 / T);
    }
    if (low > NET + R0 + .025) break;
  }
  return v;
}
// the same, but tried out first: if the ball would not land on the far half, play it slower and with less spin. returns [v, top]
function sure(from, to, T, top) {
  const want = to.z > 0 ? 'near' : 'far'; let v;
  for (const [k, sp] of [[1, 1], [1.15, .8], [1.3, .5], [1.5, .25], [1.8, 0]]) { v = aimAt(from, to, T * k, top * sp); const b = { p: from.clone(), v: v.clone(), top: top * sp }; let e = null; for (let i = 0; i < 480 && !e; i++) e = step(b); if (e === want) return [v, top * sp]; }
  return [v, 0];
}
// a serve bounces on your own half first: try a few first bounces and keep the one whose second lands nearest the spot
function serveAt(from, s, tx, tz, top, fast) {
  let best = null, score = 1e9;
  for (const zb of [.3, .5, .7, .9, 1.1]) for (const T of [.14, .18, .22, .27, .33]) {
    const T1 = T * fast, bx = lerp(from.x, tx, (PLANE - zb) / (PLANE - tz * s)), to = V(bx, TOP + R0, s * zb), v = to.clone().sub(from).divideScalar(T1); v.y += G0 * T1 / 2;
    const b = { p: from.clone(), v: v.clone(), top }; const ev = []; let hit = null, netY = 0;
    for (let i = 0; i < 300 && ev.length < 2; i++) { const z0 = b.p.z, y0 = b.p.y, e = step(b); if (z0 * b.p.z <= 0) netY = y0; if (e) { ev.push(e); if (ev.length === 2) hit = b.p.clone(); } }
    if (ev[0] !== (s > 0 ? 'near' : 'far') || ev[1] !== (s > 0 ? 'far' : 'near') || netY < NET + .035) continue;
    const c = Math.abs(hit.x - tx) + Math.abs(hit.z - tz) + Math.max(0, netY - NET - .12) * 2; if (c < score) { score = c; best = v; }
  }
  return best || aimAt(from, V(tx, TOP + R0, tz), .7, top);
}

/* ---------- strokes, in the player's own space (x left, y up, z forward) ---------- */
const READY = pose([-.27, 1.02, .34], [-.1, .2, .95], [1, 0, 0]);
const STROKES = {
  top: { wind: pose([-.46, .8, .08], [-.6, -.45, .6], [0, .2, 1], -.5, .2), follow: pose([-.06, 1.34, .38], [.3, .65, .65], [0, -.4, 1], .35, .2), palm: [0, -.15, 1] },
  push: { wind: pose([-.3, 1.14, .18], [-.25, .35, .9], [0, .8, .5], -.15, .15), follow: pose([-.2, .94, .56], [-.1, -.05, 1], [0, 1, .35], .05, .28), palm: [0, .7, .7] },
  smash: { wind: pose([-.55, 1.42, -.08], [-.55, .7, .25], [0, .2, 1], -.7, 0), follow: pose([.04, 1.0, .46], [.55, -.2, .75], [0, -.5, 1], .45, .3), palm: [0, -.3, 1] },
  back: { wind: pose([.0, .92, .22], [.9, -.1, .35], [0, 0, -1], .25, .2), follow: pose([-.34, 1.18, .5], [-.35, .45, .82], [0, -.3, -1], -.2, .18), palm: [0, -.15, -1] },
};
const SH = V(-.17, 1.36, .03);
function hitPose(kind, c) {
  const S = STROKES[kind], u = c.clone().sub(SH).normalize(); u.x += kind === 'back' ? .5 : -.45; u.y += .25; u.normalize();
  const g = c.clone().addScaledVector(u, -REACH), r = g.clone().sub(SH), l = r.length(); if (l > .57) { g.copy(SH).addScaledVector(r, .57 / l); u.copy(c).sub(g).normalize(); }
  return { g, d: u, p: V(...S.palm), twist: 0, bend: clamp((l - .45) * .9 + (1.05 - c.y) * .5, .05, .55) };
}

const SHOT_BTN = [['push', 'Push', 'J'], ['top', 'Topspin', 'K'], ['smash', 'Smash', 'L']];
const LEVEL = {
  // pull: how strongly your paddle is drawn onto the ball's line
  junior: { speed: 2.2, react: .16, err: .05, hard: .22, place: .55, T: [.48, .58], smash: .35, pull: .8, near: .3 },
  sec: { speed: 3, react: .1, err: .03, hard: .12, place: .62, T: [.4, .5], smash: .6, pull: .7, near: .28 },
  prof: { speed: 3.2, react: .09, err: .012, hard: .07, place: .68, T: [.44, .54], smash: .3, pull: .64, near: .26 },
};

export const createTableTennis = F => {
  const { G } = F;
  let K = null, R, table, ball, ring, cue, crowd, paddles, faded = null, clear = null, S = null;
  const arms = new Map(), fit = fitter(), mine = V(), cam2 = new THREE.PerspectiveCamera();
  const armOf = h => { let a = arms.get(h); if (!a) arms.set(h, a = makeArm(h)); return a; };
  const W = (x, y, z) => mine.set(R.ox + x, R.y + y, R.oz + z);
  let net = null; // a friend on the far side (createRally in js/racketkit.js)

  function makePaddle() {
    const g = new THREE.Group(), add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
    add(new THREE.BoxGeometry(.03, .11, .024).translate(0, -.005, 0), K.mat('#b98a52', .7));
    add(new THREE.CylinderGeometry(.084, .084, .009, 28).rotateX(Math.PI / 2).translate(0, -.135, 0), K.mat('#d9b177', .6));
    add(new THREE.CircleGeometry(.081, 28).translate(0, -.135, .0052), K.mat('#e0261c', .8, { emissive: '#5a0a06' }));
    add(new THREE.CircleGeometry(.081, 28).rotateY(Math.PI).translate(0, -.135, -.0052), K.mat('#141414', .8));
    return g;
  }
  function buildTable() {
    const g = new THREE.Group(), box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const top = K.sign(HW * 2, HL * 2, (c, w, h) => { const k = w / (HW * 2), lw = .022 * k; c.fillStyle = '#14508c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(0, 0, lw, h); c.fillRect(w - lw, 0, lw, h); c.fillRect(0, 0, w, lw); c.fillRect(0, h - lw, w, lw); c.fillRect(w / 2 - 1.5, 0, 3, h); }, 512);
    top.side = THREE.FrontSide; top.roughness = .5;
    box(HW * 2, .03, HL * 2, 0, TOP - .016, 0, K.mat('#0f3157', .6)); const face = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, HL * 2).rotateX(-Math.PI / 2), top); face.position.y = TOP + .0005; face.receiveShadow = true; g.add(face);
    const dark = K.mat('#23282d', .5);
    for (const x of [-.6, .6]) for (const z of [-1.05, 1.05]) box(.055, TOP - .03, .055, x, (TOP - .03) / 2, z, dark);
    for (const z of [-1.05, 1.05]) box(1.25, .05, .04, 0, .3, z, dark);
    for (const s of [-1, 1]) box(.022, .17, .022, s * .915, TOP + .08, 0, dark);
    const lines = []; for (let x = -.915; x <= .916; x += .0305) lines.push(x, TOP, 0, x, NET - .012, 0); for (let y = TOP; y < NET - .01; y += .023) lines.push(-.915, y, 0, .915, y, 0);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
    g.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#0c1116', transparent: true, opacity: .85 })));
    const tape = new THREE.Mesh(new THREE.PlaneGeometry(1.83, .018), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide })); tape.position.y = NET - .009; g.add(tape);
    // the barriers that keep stray balls off the court
    for (const [x, z, w, d] of [[-2.6, -1.9, .06, 1.5], [-2.6, 0, .06, 1.5], [2.6, -1.9, .06, 1.5], [2.6, 0, .06, 1.5], [-.8, -3.9, 1.5, .06], [.8, -3.9, 1.5, .06]]) box(w, .6, d, x, .34, z, K.mat('#7d2431', .8));
    return g;
  }
  function build() {
    K = createKit(F, 'tt');
    table = K.add(buildTable());
    ball = K.ball(R0, new THREE.MeshStandardMaterial({ color: '#ffb12b', roughness: .4, emissive: '#7a4300' }));
    cue = K.cue(.075);
    ring = K.add(new THREE.Mesh(new THREE.RingGeometry(.045, .075, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide })));
    paddles = [makePaddle(), makePaddle()];
    for (const [k, name, key] of SHOT_BTN) { const b = K.button(G.isTouch ? name : `${name} [${key}]`, () => press(k), k === 'top' ? 'main' : ''); b.dataset.shot = k; }
    K.buttons = [...K.btns.children];
    K.root.querySelector('.sk-pad').addEventListener('pointermove', e => { if (S && e.pointerType === 'mouse') point2x(e.clientX / innerWidth); });
  }
  // your own player is seen through, so that the table behind stays readable
  function fade(on) {
    const m = K.me.group.getObjectByProperty('isSkinnedMesh', true); if (!m) return;
    if (!on) { if (faded) m.material = faded; faded = null; return; }
    faded = m.material;
    clear ??= faded.map(a => { const c = a.clone(); c.onBeforeCompile = a.onBeforeCompile; c.customProgramCacheKey = a.customProgramCacheKey; c.transparent = true; c.opacity = .5; return c; });
    m.material = clear;
  }

  /* ---------- a game ---------- */
  const side = p => p.i === 0 ? 1 : -1;
  function person(i, h, face) { return { i, h, arm: armOf(h), x: 0, z: side({ i }) * 1.95, px: i ? -.2 : .2, face, sw: null, plan: null, mx: 0 }; }
  function start(mode, duel, resume) {
    if (!K) build();
    mode = OPPS[mode] ? mode : 'junior';
    K.open(); R = enterHall(G); table.position.set(R.ox, R.y, R.oz);
    crowd ??= standCrowd(K, R); crowd.show(true);
    net = duel ? createRally(K, duel) : null; const O = net ? net.opp : OPPS[mode], them = net ? net.man() : K.man(O.role, O.seed); them.group.userData.near = false;
    S = { mode, O, L: net ? LEVEL.sec : LEVEL[mode], now: 0, pl: [person(0, K.me, Math.PI), person(1, them, 0)], score: [0, 0], server: 0, phase: 'pre', t: .6, hits: 0, rallies: [], path: null, b: { p: V(0, -5, 0), v: V(), top: 0 }, acc: 0, live: false, armed: null, last: -1, hand: -9, input: .2 };
    ball.on(true); ball.trail = false; fade(true); hud(); K.stick(true);
    // a drag sideways carries the paddle; a flick up or down plays the stroke
// it reads the finger while it moves, so you can slide and flick again and again without lifting it
    let trail = [], flicked = false;
    K.on.down = d => { trail = [[performance.now(), 0, 0]]; flicked = false; };
    K.on.move = d => {
      const now = performance.now(); trail.push([now, d.dx, d.dy]); while (trail.length > 2 && now - trail[0][0] > 130) trail.shift(); const [t0, x0, y0] = trail[0], fx = d.dx - x0, fy = d.dy - y0, quick = Math.abs(fy) > .075 && Math.abs(fy) > Math.abs(fx) * .6;
      if (quick && !(S.flick > S.now - .3)) { S.flick = S.now; flicked = true; trail = [[now, d.dx, d.dy]]; press(fy > 0 ? 'push' : Math.abs(fy) / Math.max(16, now - t0) > .0042 ? 'smash' : 'top', Math.abs(fx) > .025 ? clamp(fx / Math.abs(fy) * 1.3, -1, 1) : null); }
      else if (d.len > .025 && Math.abs(fx) > Math.abs(fy)) point2x(d.x);
    };
    K.on.up = d => { if (!flicked && d.len < .05) press('auto'); };
    if (net) { net.open(S, resume); hud(); return; }
    G.ui.subtitle(O.name, mode === 'prof' ? 'Ek class average game khelte hain. \u2014 Let us play a class average game.' : mode === 'sec' ? 'TT room ki chaabi mere paas hai. \u2014 I hold the key to the TT room.' : 'Maine sirf mess ke table pe khela hai. \u2014 I have only played on a mess table.', 4);
  }
  function stop() { paddles[0].removeFromParent(); for (const a of arms.values()) a.release(); fade(false); K.close(); crowd?.show(false); S = net = null; }
  function hud() {
    const n = net ? S.O.name : S.mode === 'junior' ? 'Junior' : S.mode === 'sec' ? 'Sports Secretary' : 'Prof.';
    K.score(`${S.score[0]} \u2013 ${S.score[1]}`, `You vs ${n}${G.isTouch && innerWidth < innerHeight ? '' : ' \u00b7 to 11'} \u00b7 ${S.server ? 'their' : 'your'} serve`);
    K.balls([`Rally ${S.hits}`, net ? 'To 11' : `Best ${K.best.get('rally')}`]);
  }

  /* ---------- your hand ---------- */
  // where on the screen your finger is, as a place across the table
  function point2x(sx) { if (!S) return; const k = S.span || 1.2; S.input = clamp((sx - .5) * 2 * k, -1.15, 1.15); S.hand = S.now; }
  function press(shot, aim = null) {
    if (!S) return; const me = S.pl[0];
    if (S.phase === 'serve' && S.server === 0) return serve(me, shot, aim);
    if (S.phase !== 'rally' || S.last === 0 || me.sw) return;
    S.armed = { shot, aim, at: S.now };
    plan(me);
  }
  // where and when this player meets the ball: after its bounce, as it reaches the back of the table
  function meet(p) {
    const s = side(p), mineB = s > 0 ? 'near' : 'far'; let best = null;
    for (const q of S.path) {
      const n = q.ev.filter(e => e === mineB).length; if (!n) continue; if (n > 1 || q.e === 'floor') break;
      if (q.y < .68 && best) break;
      best = q; if (q.z * s >= PLANE - .04) break;
    }
    return best ? { t: best.t, c: V(best.x, Math.max(.72, best.y), best.z) } : null;
  }
  function plan(me) {
    if (!S.armed || !S.path) return;
    const a = S.armed, it = meet(me);
    if (!it || S.now > it.t + .07) { me.sw = { t: -.1, kind: 'top', c: V(me.px, 1, PLANE), air: true }; S.armed = null; return; }
    if (it.t - S.now > WIND + .02) return; // the arm starts just in time
    const lead = it.t - a.at, e = lead - .2, q = clamp(1.12 - Math.max(0, Math.abs(e) - .04) * 1.15, .62, 1); K.timing(-e, .1, .4); a.fine = Math.abs(e) < .1;
    me.plan = { ...it, shot: a.shot, aim: a.aim, q, fine: a.fine }; S.armed = null;
    me.sw = { t: Math.max(-WIND, Math.min(-.001, S.now - it.t)), T: it.t, c: it.c, kind: kindFor(me, a.shot, it.c) }; net?.swing(me.sw);
  }
  function kindFor(p, shot, c) {
    const local = (c.x - p.x) * (p.i ? 1 : -1); if (local > -.08) return 'back';
    return shot === 'push' ? 'push' : shot === 'smash' || (shot === 'auto' && c.y > 1.12) ? 'smash' : 'top';
  }

  /* ---------- serving and hitting ---------- */
  function serve(p, shot, aim) {
    if (p.sw) return;
    p.sw = { t: -.45, kind: 'push', serve: true, shot: shot === 'auto' ? 'top' : shot, aim, c: V(p.px, 1.03, side(p) * PLANE) }; S.phase = 'swing'; if (!p.i) net?.swing(p.sw);
  }
  function strike(p, shot, aim, q, err) {
    const s = side(p), opp = S.pl[1 - p.i], b = S.b, L = S.L, from = b.p.clone(), isServe = !!p.sw.serve;
    let kind = shot === 'auto' ? (from.y > 1.1 ? 'smash' : from.y < .9 ? 'push' : 'top') : shot === 'smash' && isServe ? 'top' : shot;
    if (kind === 'smash' && from.y < NET + .07) { kind = 'top'; if (!p.i) K.tip('Too low to smash: that was a topspin.'); }
    const away = Math.abs(opp.px) > .1 ? -Math.sign(opp.px) : (Math.random() < .5 ? -1 : 1);
    let tx = aim != null ? aim * .6 : p.i ? away * rnd(.05, L.place) : away * rnd(.15, .55), tz = -s * rnd(.65, 1.12);
    let top = kind === 'push' ? -.7 : kind === 'smash' ? .25 : .85, T = kind === 'push' ? .58 : kind === 'smash' ? (p.fine ? .22 : .27) : p.fine ? .4 : .46;
    if (p.i) { T = kind === 'smash' ? .3 : rnd(...L.T); }
    if (!p.i) { const slop = 1 - q; tx += rnd(-1, 1) * (.03 + slop * .5); tz += rnd(-1, 1) * (.05 + slop * .5); }
    if (err === 'wide') tx = (tx >= 0 ? 1 : -1) * rnd(.86, 1.0);
    if (err === 'long') tz = -s * rnd(1.52, 1.8);
    let v;
    if (isServe) v = serveAt(from, s, tx, -s * (kind === 'push' ? rnd(.45, .7) : rnd(.8, 1.1)), top *= .5, p.i ? (S.mode === 'sec' ? .95 : 1.2) : kind === 'push' ? 1.2 : 1.05);
    else if (err === 'long' || err === 'wide') v = aimAt(from, V(tx, TOP + R0, tz), T, top);
    else [v, top] = sure(from, V(clamp(tx, -.7, .7), TOP + R0, clamp(tz, -1.28, 1.28)), T, top);
    if (err === 'net') { v.y -= 1.1; v.multiplyScalar(.9); }
    b.v.copy(v); b.top = top; net?.stroke(b, { top, kind, serve: isServe }); S.path = path(b, S.now); if (net && !p.i) opp.meetAt = meet(opp)?.t ?? null; S.live = true; S.acc = 0; S.last = p.i; S.serveShot = isServe; S.got = { own: 0, their: 0, net: false }; S.hits++; S.phase = 'rally'; S.kind = kind; S.armed = null;
    S.kinds = S.kinds || {}; S.kinds[kind] = (S.kinds[kind] || 0) + 1;
    K.sound.pock(kind === 'smash' ? 2 : kind === 'push' ? .7 : 1.2); K.tip(''); hud();
    if (kind === 'smash') { K.sound.bat(.45); if (!p.i) K.big(p.fine ? 'PERFECT SMASH!' : 'SMASH!', false, .5); crowd.cheer(.5); }
    if (!p.i) { K.hit(kind === 'smash' ? .85 : kind === 'top' ? .3 : .12); ball.hot = kind === 'smash' ? .8 : 0; } else if (kind === 'smash') K.hit(.35);
    opp.plan = null;
    if (opp.i === 1 && !net) { const it = meet(opp); opp.plan = it && { ...it, smashed: kind === 'smash', wide: Math.abs(it.c.x - opp.px) > .5 }; S.react = S.now + L.react; }
  }
  function contact(p) {
    const sw = p.sw, b = S.b;
    if (sw.serve) { b.p.set(p.arm.head.x - R.ox, p.arm.head.y - R.y, p.arm.head.z - R.oz); strike(p, sw.shot, sw.aim, .95, p.i && Math.random() < S.L.err * .3 ? 'net' : null); return; }
    const pl = p.plan; p.plan = null;
    if (!pl || sw.air || S.phase !== 'rally' || S.last === p.i) { K.sound.boot(.2); return; }
    const gap = Math.abs((p.i ? p.px : p.px) - pl.c.x);
    if (gap > (p.i ? .2 : S.L.near)) { if (!p.i) K.big(pl.c.x > p.px ? 'Missed: go right' : 'Missed: go left', true, .9); return; }
    let err = null, shot = pl.shot, q = pl.q ?? 1;
    if (p.i) {
      const L = S.L, risk = L.err + (pl.smashed ? L.hard : 0) + (pl.wide ? L.err : 0) + (S.pl[0].fine ? L.err * .8 + .03 : 0) + clamp((S.hits - 8) * .012, 0, .14);
      if (Math.random() < risk) err = ['net', 'long', 'wide'][Math.random() * 3 | 0];
      shot = pl.c.y > 1.06 && Math.random() < L.smash ? 'smash' : Math.random() < (S.mode === 'prof' ? .7 : S.mode === 'junior' ? .55 : .25) ? 'push' : 'top';
    } else if (Math.random() < (1 - q) * .45 + (S.kind === 'smash' ? .1 : 0)) err = ['net', 'long', 'wide'][Math.random() * 3 | 0];
    b.p.set(p.arm.head.x - R.ox, p.arm.head.y - R.y, p.arm.head.z - R.oz - side(p) * .03);
    b.p.x = lerp(b.p.x, pl.c.x, .3); p.fine = !!pl.fine;
    strike(p, shot, p.i ? null : pl.aim, q, err);
  }

  // the other phone hit it: the same ball leaves their paddle here
  function arrive(m) {
    const b = S.b; b.p.set(-num(m.p[0], -2, 2, 0), num(m.p[1], 0, 3, 1), -num(m.p[2], -3, 3, -1)); b.v.set(-num(m.v[0], -20, 20, 0), num(m.v[1], -20, 20, 0), -num(m.v[2], -25, 25, 4)); b.top = num(m.top, -2, 2, 0);
    const kind = ['top', 'push', 'smash'].includes(m.kind) ? m.kind : 'top', opp = S.pl[1]; S.path = path(b, S.now); S.live = true; S.acc = 0; S.last = 1; S.serveShot = !!m.serve; S.got = { own: 0, their: 0, net: false }; S.hits = int(m.h, 1, 999, S.hits + 1); S.phase = 'rally'; S.kind = kind; S.armed = null; S.pl[0].plan = null;
    if (!opp.sw || opp.sw.t < -.06) opp.sw = { t: 0, kind: kindFor(opp, kind, b.p), c: b.p.clone() };
    K.sound.pock(kind === 'smash' ? 2 : kind === 'push' ? .7 : 1.2); if (kind === 'smash') { K.sound.bat(.45); K.hit(.35); } hud();
  }

  /* ---------- the umpire ---------- */
  function event(e) {
    const h = S.last, hs = h === 0 ? 'near' : 'far', g = S.got;
    if (S.phase !== 'rally') return;
    if (net && h === 0) { if (e === 'net') K.sound.knock(.3); else if (e !== 'floor') K.sound.pock(.45); return; } // the friend who receives a ball is its umpire
    if (e === 'net') { g.net = true; K.sound.knock(.3); return; }
    if (e === 'floor') return dead();
    K.sound.pock(.45);
    if (e === hs) { // the hitter's own half
      if (S.serveShot && !g.own && !g.their) g.own = 1; else if (g.their) point(h, 'Not returned'); else point(1 - h, g.net ? 'NET!' : 'Own half!');
    } else if (g.their) point(h, h === 0 ? 'WINNER!' : 'Double bounce');
    else if (S.serveShot && !g.own) point(1 - h, 'FAULT!');
    else { g.their = 1; if (S.serveShot && g.net) { net?.let_(); let_(); } }
  }
  function let_() { S.phase = 'point'; S.t = 1; S.hits = 0; S.let = true; K.big('LET: again', false, .9); }
  function dead() {
    if (S.phase !== 'rally' || (net && S.last === 0)) return;
    if (S.got.their) point(S.last, S.last === 0 ? 'WINNER!' : 'Too good'); else point(1 - S.last, S.got.net ? 'NET!' : 'OUT!');
  }
  function point(winner, call, told) {
    if (net && !told) net.point(winner, call);
    S.phase = 'point'; S.t = 1.5; S.score[winner]++; if (winner === 0 && S.kind === 'smash') K.slow(.45, 450); S.armed = null; for (const p of S.pl) p.plan = null;
    const total = S.score[0] + S.score[1], deuce = S.score[0] >= 10 && S.score[1] >= 10; if (deuce || total % 2 === 0) S.server = 1 - S.server;
    const rally = S.hits; S.rallies.push(rally); K.best.set(rally, 'rally'); S.hits = 0;
    const me = winner === 0; K.big(/NET|OUT|FAULT|Own/.test(call) ? call : me ? 'YOUR POINT!' : 'THEIR POINT', !me, 1.2); hud();
    if (/NET/.test(call)) K.voice('guard', 'Umpire', 'net', UMPIRE.net); else if (/OUT/.test(call)) K.voice('guard', 'Umpire', 'out', UMPIRE.out);
    else if (!net && (Math.random() < .6 || rally > 7)) K.voice(S.O.role, S.O.name, S.mode + me, me ? S.O.lines.lose : S.O.lines.win);
    if (rally >= 6) { crowd.cheer(2); K.sound.cheer(); } else if (me) { crowd.cheer(.8); K.sound.clap(); }
    K.sound.good(me ? 3 : 0);
  }
  const won = () => Math.max(...S.score) >= 11 && Math.abs(S.score[0] - S.score[1]) >= 2;
  function over() {
    const [a, b] = S.score, win = a > b, long = Math.max(0, ...S.rallies);
    S.phase = 'over'; K.stick(false); if (win) { K.sound.cheer(); crowd.cheer(4); } K.voice('guard', 'Umpire', 'match', UMPIRE.match);
    if (net) return K.finish(win ? 'YOU WIN' : 'YOU LOSE', `${a} \u2013 ${b} against ${S.O.name}.\nLongest rally: ${long} shots.`, win ? 100 : 20, net.D.buttons());
    K.finish(win ? 'YOU WIN' : 'YOU LOSE', `${a} \u2013 ${b} against ${S.O.name}.\nLongest rally: ${long} shots.\n\n${win ? (S.mode === 'prof' ? 'He is moving the pass mark as we speak.' : 'The hostel common room table is yours until dinner.') : 'The ball has asked to be played by someone else.'}`, win ? S.O.money : 0);
  }

  /* ---------- every frame ---------- */
  function animate(p, dt) {
    const h = p.h, sw = p.sw, v = p.mx || 0;
    h.group.position.set(R.ox + p.x, R.y, R.oz + p.z); h.group.rotation.set(0, p.face, 0);
    h.setPose(Math.abs(v) > .25 ? 'walk' : 'idle', Math.min(1.6, Math.abs(v)), dt);
    const local = (x, y, z) => V((x - p.x) * (p.i ? 1 : -1), y, (z - p.z) * (p.i ? 1 : -1));
    // at rest the paddle stays under the ball's line
    const rest = local(p.px, .99, side(p) * PLANE); rest.x = clamp(rest.x, -.62, .25); rest.z = clamp(rest.z, .25, .5);
    const back = rest.x > -.08, u = V(-.1, .2, .95).normalize();
    const ready = { g: rest.clone().addScaledVector(u, -REACH), d: u, p: V(back ? 0 : 1, 0, back ? -1 : .3), twist: 0, bend: .2 };
    let st = stroke(ready, ready, ready, ready, 9), left = V(.3, 1.0, .25), stp = 0;
    if (sw) {
      const S2 = STROKES[sw.kind], c = local(sw.c.x, sw.c.y, sw.c.z);
      st = stroke(ready, S2.wind, hitPose(sw.kind, c), S2.follow, sw.t);
      stp = .2 * clamp(Math.min((sw.t + .3) / .2, (AFTER - sw.t) / .25), 0, 1);
      if (sw.serve && sw.t < .1) left = V(.02, 1.02, .42);
    } else if ((S.phase === 'serve' || S.phase === 'pre') && p.i === S.server) left = V(.02, 1.02, .42);
    p.arm.body(st.twist, st.bend + .08, .07, stp);
    p.arm.hold(paddles[p.i], REACH, st.g, st.d, st.p, left);
  }
  function footwork(dt) {
    const me = S.pl[0], opp = S.pl[1], m = K.move(), L = S.L;
    if (Math.abs(m.x) > .12) { S.input = clamp(S.input + m.x * 1.9 * dt, -1.15, 1.15); S.hand = S.now; }
    const coming = S.phase === 'rally' && S.last === 1, it = coming ? (me.plan || meet(me)) : null;
    let want = S.input, sp2 = 5;
    if (it && Math.abs(it.c.x - S.input) < .5) want = lerp(S.input, it.c.x, L.pull); // a little magnet
    if (S.now - S.hand > 1.2) { sp2 = S.mode === 'junior' ? 1.9 : 1.6; want = it ? it.c.x : S.phase === 'rally' ? 0 : S.input; S.input = me.px; } // nobody steering: it follows by itself
    me.px += clamp(want - me.px, -sp2 * dt, sp2 * dt);
    if (net) net.follow(opp, dt); else if (opp.plan && S.now >= S.react) opp.px += clamp(opp.plan.c.x - opp.px, -L.speed * dt, L.speed * dt);
    else if (S.phase === 'rally' && S.last === 1) opp.px -= clamp(opp.px, -.8 * dt, .8 * dt);
    for (const p of S.pl) {
      if (net && p.i) continue;
      const s = side(p), x = p.px + (p.i ? 1 : -1) * (p.px * s > -.18 ? .38 : -.04), c = p.plan?.c || p.sw?.c, z = s * clamp(c ? c.z * s + .42 : 1.95, 1.56, 2.1);
      const nx = p.x + clamp(x - p.x, -2.6 * dt, 2.6 * dt); p.mx = (nx - p.x) / Math.max(dt, .001); p.x = nx; p.z += clamp(z - p.z, -2 * dt, 2 * dt);
    }
  }
  function update(dt) {
    if (!S) return; dt = Math.min(dt, .05); K.tick(dt); crowd.update(dt);
    if (S.phase === 'over') { for (const p of S.pl) { p.mx = 0; p.sw = null; animate(p, dt); } K.syncMe(); return; }
    const real = dt; if (net) dt = net.pace(dt, S.pl[1].meetAt); S.now += dt;
    if (net) net.take({ ball: arrive, point: (w, c) => point(w, c, true), let_ });
    if (S.phase === 'pre') { if ((S.t -= dt) <= 0) { S.phase = 'serve'; S.t = 1.1; K.tip(S.server === 0 ? (G.isTouch ? 'Your serve: flick up. Slide sideways to move.' : 'Your serve: Space or J / K. Mouse or A / D moves.') : `${S.O.name} to serve.`); } }
    else if (S.phase === 'serve') { if (S.server === 1 && !net) { const p = S.pl[1]; p.px += clamp(.15 - p.px, -dt, dt); if ((S.t -= dt) <= 0) serve(p, Math.random() < .5 ? 'push' : 'top', null); } }
    else if (S.phase === 'point') { if ((S.t -= dt) <= 0) { if (won()) over(); else { S.phase = 'pre'; S.t = .3; S.live = false; S.path = null; for (const p of S.pl) p.sw = null; if (!S.let && (S.score[0] >= 10 || S.score[1] >= 10) && S.score[0] !== S.score[1]) K.big(`${S.score[0] > S.score[1] ? 'GAME' : 'MATCH'} POINT`, S.score[0] < S.score[1], .9); S.let = false; hud(); } } }
    if (S.phase === 'over') return;
    footwork(real); if (net) net.pos({ x: S.pl[0].x, z: S.pl[0].z, p: S.pl[0].px });
    if (S.armed) plan(S.pl[0]);
    const opp = S.pl[1];
    if (!opp.sw && opp.plan && S.phase === 'rally' && S.now >= opp.plan.t - WIND) opp.sw = { t: Math.min(-.001, S.now - opp.plan.t), T: opp.plan.t, c: opp.plan.c, kind: kindFor(opp, 'top', opp.plan.c) };
    for (const p of S.pl) {
      const sw = p.sw; let hit = false;
      if (sw) { if (sw.t < 0) { sw.t = sw.T ? S.now - sw.T : sw.t + dt; if (sw.t >= 0) { sw.t = 0; hit = true; } } else sw.t += dt; }
      animate(p, dt);
      if (hit && !(net && p.i)) contact(p);
      if (p.sw === sw && sw && sw.t > AFTER) p.sw = null;
    }
    // the ball
    const b = S.b;
    if (S.live) {
      S.acc += dt; let n = 0;
      while (S.acc >= H && n++ < 16 && S.live) { S.acc -= H; const e = step(b); if (e) event(e); if (e === 'floor') { S.live = false; } if (S.phase === 'rally' && (Math.abs(b.p.z) > 3.4 || Math.abs(b.p.x) > 2.4)) { if (net && S.last === 0) break; dead(); } }
      ball.p.copy(W(b.p.x, b.p.y, b.p.z));
    } else if (S.phase !== 'point') {
      const p = S.pl[S.server], s = side(p), t = p.sw?.t ?? -1;
      // held in the free hand, then a small toss onto the paddle
      const toss = clamp((t + .45) / .45, 0, 1), from = V(p.x + (p.i ? 1 : -1) * .02, 1.08, p.z - s * .42), to = V(p.px, 1.03, s * PLANE);
      b.p.lerpVectors(from, to, t > -.45 ? toss : 0); if (t > -.45) b.p.y += Math.sin(toss * Math.PI) * .22;
      ball.p.copy(W(b.p.x, b.p.y, b.p.z));
    }
    const over2 = Math.abs(b.p.x) < HW && Math.abs(b.p.z) < HL && b.p.y > TOP - .01;
    ball.draw(R.y + (over2 ? TOP : 0), dt); ball.mesh.scale.setScalar(1.45); ball.trail = S.live && b.v.length() > 6;
    marker();
    K.syncMe();
  }
  function marker() {
    const coming = S.phase === 'rally' && S.live && S.last === 1 && S.path;
    let go = false, smash = false; ring.visible = false; cue.off();
    if (coming && !S.pl[0].sw) {
      const bounce = !S.got.their && S.path.find(q => q.e === 'near'), it = meet(S.pl[0]);
      if (bounce) { ring.visible = true; ring.position.copy(W(bounce.x, TOP + .004, bounce.z)); }
      if (it) { const lead = it.t - S.now; go = lead < .34 && lead > .06; smash = it.c.y > 1.05; const w = W(it.c.x, it.c.y, it.c.z); cue.at(w.x, w.y, w.z, lead - .2, .1); if (go && S.score[0] + S.score[1] < 3) K.tip(G.isTouch ? 'Flick up: spin. Down: push.' : 'NOW! Space, or J / K / L.'); }
    }
    ring.material.color.set(go ? '#46ff7a' : '#ffffff');
    for (const b of K.buttons) b.classList.toggle('go', go && (b.dataset.shot !== 'smash' || smash));
  }
  function snapshot() { return net && S && S.phase !== 'over' ? net.scores(S.score, S.server) : null; }
  function toComputer() {
    if (!net || !S) return; net.close(); net = null; S.mode = 'sec'; S.L = LEVEL.sec; S.O = { ...OPPS.sec, name: 'the computer' }; const opp = S.pl[1]; opp.meetAt = null;
    if (S.phase === 'rally' && S.last === 0) { const it = meet(opp); opp.plan = it && { ...it, smashed: false, wide: false }; S.react = S.now + S.L.react; }
    if (S.phase === 'serve') S.t = 1; hud();
  }
  function eye(cam) {
    if (!S) return;
    const pts = [V(-HW, TOP, -HL), V(HW, TOP, -HL), V(-HW - .04, TOP, HL), V(HW + .04, TOP, HL), V(0, 1.42, -1.9), V(-.6, .84, PLANE + .05), V(.6, .84, PLANE + .05)];
    const tall = cam.aspect < 1, f = fit(cam.aspect, pts, tall ? .7 : .64, tall ? .98 : .92), x = R.ox + S.pl[0].px * .12;
    K.cam(x + f.pos.x, R.y + f.pos.y, R.oz + f.pos.z, x, R.y + f.target.y, R.oz + f.target.z, 4, f.vf / (cam.aspect > 1 ? 1 : 1.45)); K.eye(cam);
    // how far across the table a finger at the edge of the screen reaches
    if (S.fit !== f) { S.fit = f; cam2.fov = f.vf; cam2.aspect = cam.aspect; cam2.updateProjectionMatrix(); cam2.position.copy(f.pos); cam2.lookAt(f.target); cam2.updateMatrixWorld(true); const edge = V(1, TOP, PLANE).project(cam2).x; S.span = 1.1 / Math.max(.2, edge); }
  }
  return {
    id: 'tt', name: 'Table Tennis', sport: true, how: 'To 11. Drag to move the paddle; tap, flick or J / K / L as the ball arrives.', color: 0x2f8fe0, room: 'stadium', seated: true, modes: MODES,
    at: () => { const p = G.places.stadium; return { x: p.x + 6, z: p.z + 4 }; },
    icon: () => [[new THREE.CylinderGeometry(.34, .34, .08, 20).rotateX(Math.PI / 2).translate(0, 1.7, 0), '#e0261c'], [new THREE.BoxGeometry(.12, .34, .08).translate(0, 1.24, 0), '#b98a52'], [new THREE.SphereGeometry(.12, 12, 9).translate(.45, 1.9, 0), '#ffb12b'], [new THREE.CylinderGeometry(.05, .05, .9, 8).translate(0, .6, 0), '#2f8fe0']],
    start, stop, update, eye, press, online: [['tt', 'Table tennis', 'First to 11, win by two. Each of you plays your own shots.']], snapshot, toComputer,
    key: c => { if (c === 'KeyJ') press('push'); else if (c === 'KeyK') press('top'); else if (c === 'KeyL') press('smash'); else if (c === 'Space') press('auto'); },
    get state() { return S; },
  };
};
