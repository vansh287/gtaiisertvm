// Loose things that roll, bounce, tip over and get knocked about: balls, plastic chairs, cones and bins.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvas, tex } from './tex.js';
const H = 1 / 90, GR = 9.81, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const box = (w, h, d, c, x = 0, y = 0, z = 0, rx = 0) => col(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), c), tube = (a, b, h, c, y = 0, n = 16) => col(new THREE.CylinderGeometry(a, b, h, n).translate(0, y, 0), c);
const ring = (R, t, c, x, y, z) => col(new THREE.TorusGeometry(R, t, 5, 16).rotateY(Math.PI / 2).translate(x, y, z), c);
const SHAPE = {
  bike: { h: [.12, .5, .72], m: 1.3, geo: () => mergeGeometries([...[-.52, .52].flatMap(z => [ring(.31, .035, '#17191c', 0, -.15, z), ring(.27, .012, '#c9ccc8', 0, -.15, z)]), box(.05, .05, .75, '#c8432b', 0, .1, -.02), box(.05, .05, .62, '#c8432b', 0, -.06, -.14, -.62), box(.05, .5, .05, '#c8432b', 0, -.04, -.3, -.15), box(.05, .62, .05, '#c8432b', 0, .08, .44, -.28), box(.1, .05, .26, '#17191c', 0, .23, -.37), box(.44, .04, .04, '#2b2f33', 0, .41, .34), box(.04, .04, .5, '#c8432b', 0, -.18, -.27)]) },
  board: { h: [.42, .5, .16], m: .6, geo: () => mergeGeometries([box(.84, .52, .04, '#f2b21d', 0, .22, 0), box(.72, .09, .05, '#1b1e20', 0, .34, 0), box(.72, .09, .05, '#1b1e20', 0, .12, 0), ...[-.34, .34].flatMap(x => [box(.05, .74, .05, '#3a3f44', x, -.14, .1, .24), box(.05, .74, .05, '#3a3f44', x, -.14, -.1, -.24)])]) },
  bench: { h: [.8, .3, .24], m: 2.6, geo: () => mergeGeometries([box(1.6, .06, .17, '#8a5a2b', 0, .02, -.08), box(1.6, .06, .17, '#9a6a36', 0, .02, .11), box(1.6, .16, .05, '#8a5a2b', 0, .22, -.22), ...[-.68, .68].flatMap(x => [box(.07, .3, .4, '#2b2f33', x, -.15, 0), box(.05, .3, .05, '#2b2f33', x, .14, -.21)])]) },
  crate: { h: [.28, .19, .2], m: .7, geo: () => mergeGeometries([box(.56, .03, .4, '#7d5a30', 0, -.17, 0), ...[-.19, .19].flatMap(z => [box(.56, .07, .025, '#a8793f', 0, -.08, z), box(.56, .07, .025, '#a8793f', 0, .03, z)]), ...[-.27, .27].map(x => box(.03, .28, .4, '#8f6835', x, -.03, 0)), ...[0, 1, 2, 3, 4, 5].map(i => col(new THREE.SphereGeometry(.095, 8, 6).translate(-.16 + (i % 3) * .16, .11 + (i === 1 ? .04 : 0), i < 3 ? -.09 : .09), i % 2 ? '#e8a51e' : '#7fae2e'))]) },
  chair: { h: [.24, .42, .24], m: 1, geo: () => mergeGeometries([box(.44, .035, .42, '#b5261e', 0, .02, 0), box(.42, .42, .03, '#b5261e', 0, .22, -.21, -.12), ...[-1, 1].flatMap(s => [box(.035, .43, .035, '#9c1f18', s * .19, -.2, .17), box(.035, .43, .035, '#9c1f18', s * .19, -.2, -.17), box(.035, .025, .36, '#b5261e', s * .22, .2, 0), box(.03, .19, .03, '#9c1f18', s * .22, .11, .16)])]) },
  cone: { h: [.17, .33, .17], m: .8, geo: () => mergeGeometries([box(.36, .035, .36, '#d9470f', 0, -.31, 0), tube(.022, .13, .62, '#e8530f', 0), tube(.073, .092, .12, '#f3efe6', .02), tube(.05, .06, .06, '#f3efe6', .17)]) },
  bin: { h: [.2, .36, .2], m: 1.6, geo: () => mergeGeometries([tube(.23, .18, .66, '#1d6b45', -.03, 18), tube(.245, .245, .05, '#154f33', .31, 18), tube(.09, .09, .06, '#0f3a26', .36, 12)]) } };
export function createProps(G) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }), geo = {}, boxes = [], balls = [], group = new THREE.Group(); G.scene.add(group);
  const a = new THREE.Vector3(), ex = new THREE.Vector3(), ey = new THREE.Vector3(), ez = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); let bump = 0;
  const floor = (x, z) => G.heightAt(x, z), solve = (x, z, r) => G.physics.resolve(x, z, r);
  function addBox(kind, x, z, r = 0) {
    const S = SHAPE[kind], I = geo[kind] ||= inst(S), slot = I.count++, y = floor(x, z) + S.h[1] + .01, p = [], o = [], len = []; 
    for (let i = 0; i < 8; i++) { const v = new THREE.Vector3((i & 1 ? 1 : -1) * S.h[0], (i & 2 ? 1 : -1) * S.h[1], (i & 4 ? 1 : -1) * S.h[2]).applyAxisAngle(a.set(0, 1, 0), r); v.x += x; v.y += y; v.z += z; p.push(v); o.push(v.clone()); }
    for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) len.push([i, j, p[i].distanceTo(p[j])]); const mesh = { visible: true, off: false, layers: { enable() { mesh.off = false; }, disable() { mesh.off = true; } } }; const b = { kind, I, slot, mesh, p, o, len, m: S.m, r: Math.max(S.h[0], S.h[2]) * 1.1, c: new THREE.Vector3(x, y, z), still: 0, sleep: false, hy: S.h[1], home: [x, z] }; mesh.position = b.c; boxes.push(b); draw(b); return b;
  }
  function draw(b) { const p = b.p; b.c.set(0, 0, 0); ex.set(0, 0, 0); ey.set(0, 0, 0); for (let i = 0; i < 8; i++) { b.c.add(p[i]); ex.addScaledVector(p[i], i & 1 ? 1 : -1); ey.addScaledVector(p[i], i & 2 ? 1 : -1); } b.c.multiplyScalar(.125); ey.normalize(); ex.addScaledVector(ey, -ex.dot(ey)).normalize(); ez.crossVectors(ex, ey); b.up = ey.y; b.tx = ey.x; b.tz = ey.z; if (b.mesh.visible) m4.makeBasis(ex, ey, ez).setPosition(b.c); else m4.makeScale(0, 0, 0); b.I.setMatrixAt(b.slot, m4); b.I.instanceMatrix.needsUpdate = true; }
  const CAP = 48, inst = S => { const m = new THREE.InstancedMesh(S.geo(), mat, CAP); m.count = 0; m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(); m.box = new THREE.Box3(); group.add(m); return m; };
  function hitBox(b, vx, vy, vz, at = .4) { if (b.start) b.moved = true; b.sleep = false; b.still = 0; const base = b.c.y - b.hy; for (let i = 0; i < 8; i++) { const k = 1 / b.m * (.55 + .9 * Math.max(0, 1 - Math.abs(b.p[i].y - base - at))); b.o[i].x -= vx * k * H; b.o[i].y -= vy * k * H; b.o[i].z -= vz * k * H; } }
  function stepBox(b) {
    let v = 0; for (let i = 0; i < 8; i++) { const P = b.p[i], O = b.o[i]; a.copy(P).sub(O).multiplyScalar(.998); if (a.lengthSq() > .02) a.setLength(.14); O.copy(P); P.add(a); P.y -= GR * H * H; }
    for (let n = 0; n < 4; n++) for (const [i, j, l] of b.len) { a.copy(b.p[j]).sub(b.p[i]); const d = a.length() || 1e-5; a.multiplyScalar((d - l) / d * .5); b.p[i].add(a); b.p[j].sub(a); }
    for (let i = 0; i < 8; i++) { const P = b.p[i], O = b.o[i], r = solve(P.x, P.z, .05); if (r.hit) { P.x = r.x; P.z = r.z; } const y = floor(P.x, P.z); if (P.y < y) { const vy = P.y - O.y; P.y = y; O.y = vy < -.02 ? y + vy * .3 : y; O.x += (P.x - O.x) * .22; O.z += (P.z - O.z) * .22; } v = Math.max(v, P.distanceToSquared(O)); }
    b.still = v < 9e-6 ? b.still + H : 0; if (b.still > .5) b.sleep = true;
  }
  function addBall(kind, x, z) {
    const foot = kind === 'foot', r = foot ? .13 : .14, t = tex(canvas(256, 128, g => { g.fillStyle = foot ? '#f4f2ea' : '#c65f1d'; g.fillRect(0, 0, 256, 128); if (foot) { g.fillStyle = '#17191c'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { g.beginPath(); for (let k = 0; k < 5; k++) g.lineTo(32 + i * 64 + (j % 2) * 32 + Math.cos(k * 1.257) * 13, 20 + j * 44 + Math.sin(k * 1.257) * 11); g.fill(); } } else { g.strokeStyle = '#1b1512'; g.lineWidth = 4; for (const u of [64, 192]) { g.beginPath(); g.moveTo(u, 0); g.lineTo(u, 128); g.stroke(); } g.beginPath(); g.moveTo(0, 64); g.lineTo(256, 64); g.stroke(); for (const u of [0, 128, 256]) { g.beginPath(); g.ellipse(u, 64, 34, 58, 0, 0, 7); g.stroke(); } } }), { repeat: false });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), new THREE.MeshStandardMaterial({ map: t, roughness: .6 })); mesh.castShadow = true; group.add(mesh); const b = { mesh, r, e: foot ? .62 : .78, v: new THREE.Vector3(), home: [x, z], ball: true, t: 0 }; mesh.position.set(x, floor(x, z) + r, z); balls.push(b); return b;
  }
  function stepBall(b, dt) {
    const p = b.mesh.position, v = b.v, g = floor(p.x, p.z) + b.r; v.y -= GR * dt; p.addScaledVector(v, dt); const r = solve(p.x, p.z, b.r); if (r.hit) { const nx = r.x - p.x, nz = r.z - p.z, l = Math.hypot(nx, nz) || 1, d = (v.x * nx + v.z * nz) / l; if (d < 0) { v.x -= 1.65 * d * nx / l; v.z -= 1.65 * d * nz / l; } p.x = r.x; p.z = r.z; }
    if (p.y <= g) { const e = .3, sx = (floor(p.x + e, p.z) - floor(p.x - e, p.z)) / (2 * e), sz = (floor(p.x, p.z + e) - floor(p.x, p.z - e)) / (2 * e); p.y = g; if (v.y < -.9) { if (v.y < -2.2) near(p, .5); v.y *= -b.e; } else v.y = Math.max(0, v.x * sx + v.z * sz); if (Math.abs(sx) + Math.abs(sz) > .05) { v.x -= sx * GR * .6 * dt; v.z -= sz * GR * .6 * dt; } const sp = Math.hypot(v.x, v.z), f = Math.max(0, 1 - (.55 * dt) - (.35 * dt) / Math.max(sp, .02)); v.x *= f; v.z *= f; const n = Math.hypot(v.x, v.z); if (n > .02) { a.set(v.z / n, 0, -v.x / n); b.spin = [a.x, a.z, n / b.r]; } else b.spin = null; }
    if (b.spin) { a.set(b.spin[0], 0, b.spin[1]); b.mesh.quaternion.premultiply(q.setFromAxisAngle(a, b.spin[2] * dt)); }
  }
  const near = (p, k) => { if (bump > 0) return; bump = .12; const d = Math.hypot(p.x - G.player.pos.x, p.z - G.player.pos.z); if (d < 18) G.audio?.knock?.(k * (1 - d / 18)); };
  // something moving at (vx, vz) sweeps a circle through the loose things
  function sweep(x, z, r, vx, vz, power = 1, y = null) {
    const sp = Math.hypot(vx, vz); let n = 0;
    for (const b of balls) { const p = b.mesh.position, dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d > r + b.r || (y !== null && Math.abs(p.y - y) > 1.7) || d < 1e-4) continue; const nx = dx / d, nz = dz / d, rel = (vx - b.v.x) * nx + (vz - b.v.z) * nz; p.x = x + nx * (r + b.r); p.z = z + nz * (r + b.r); if (rel > 0) { b.v.x += (nx * .6 * rel + vx * .4) * 1.5 * power; b.v.z += (nz * .6 * rel + vz * .4) * 1.5 * power; if (sp > 2.5) b.v.y += sp * .32 * power; if (rel > 1.5) near(p, .8); n++; } }
    for (const b of boxes) { const dx = b.c.x - x, dz = b.c.z - z, R = r + b.r, d = Math.hypot(dx, dz); if (d > R || d < 1e-4 || (y !== null && (b.c.y - y > 1.7 || y > b.c.y + .2))) continue; const nx = dx / d, nz = dz / d, over = R - d, into = Math.max(0, vx * nx + vz * nz); b.sleep = false; b.still = 0; for (let i = 0; i < 8; i++) { const e = Math.min(.05, over * .5); b.p[i].x += nx * e; b.p[i].z += nz * e; b.o[i].x += nx * e; b.o[i].z += nz * e; } if (into > .8 && (b.t ?? 0) <= 0) { b.t = .25; hitBox(b, nx * into * .8 + vx * .35, into * .3, nz * into * .8 + vz * .35, power > 1 ? .3 : .45); near(b.c, Math.min(1, into * .25)); n++; } }
    return n;
  }
  // a punch or kick lands on whatever is in front
  function strike(x, z, h) { let n = 0; const fx = Math.sin(h), fz = Math.cos(h); for (const b of [...balls, ...boxes]) { const p = b.ball ? b.mesh.position : b.c, dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d > 1.5 || (dx * fx + dz * fz) / (d || 1) < .35) continue; if (b.ball) b.v.set(fx * 13, 5.2, fz * 13); else hitBox(b, fx * 5.5, 2.6, fz * 5.5, .6); near(p, 1); n++; } return n; }
  function update(dt) {
    bump -= dt; const P = G.player.pos, on = !G.player.inside; group.visible = on; if (!on) return; acc = Math.min(acc + dt, .07);
    for (const b of balls) { const p = b.mesh.position, d = Math.hypot(p.x - P.x, p.z - P.z); b.mesh.visible = d < 130; if (d < 130) { const n = Math.max(1, Math.ceil(dt / .02)); for (let i = 0; i < n; i++) stepBall(b, dt / n); } else if (Math.hypot(p.x - b.home[0], p.z - b.home[1]) > 45) { p.set(b.home[0], floor(...b.home) + b.r, b.home[1]); b.v.set(0, 0, 0); } }
    let any = false; for (const k in geo) geo[k].box.makeEmpty(); for (const b of boxes) { const d = Math.hypot(b.c.x - P.x, b.c.z - P.z), seen = d < 90 && !b.mesh.off; if (seen !== b.mesh.visible) { b.mesh.visible = seen; draw(b); } if (seen) b.I.box.expandByPoint(b.c); if (b.t > 0) b.t -= dt; if (b.row) domino(b, dt); if (d > 140 && b.moved) { for (let i = 0; i < 8; i++) { b.p[i].copy(b.start[i]); b.o[i].copy(b.start[i]); } b.moved = b.fell = false; b.sleep = true; draw(b); } } for (const k in geo) { const I = geo[k]; I.visible = !I.box.isEmpty(); if (I.visible) I.box.getBoundingSphere(I.boundingSphere).radius += 1.2; }
    for (; acc >= H; acc -= H) for (const b of boxes) if (!b.sleep && b.mesh.visible) stepBox(b); for (const b of boxes) if (!b.sleep && b.mesh.visible) draw(b);
  }
  let acc = 0;
  function domino(b, dt) {
    if (b.fell === true || b.up > .86) return;
    if (!b.fell) { b.fell = .11; G.audio?.meme?.('pop', { chance: .25, vol: .5, at: b.c }); return; }
    if ((b.fell -= dt) > 0) return; b.fell = true; const l = Math.hypot(b.tx, b.tz) || 1, fx = b.tx / l, fz = b.tz / l;
    for (const n of b.row) { const dx = n.c.x - b.c.x, dz = n.c.z - b.c.z, d = Math.hypot(dx, dz); if (n !== b && n.up > .86 && d < 1 && (dx * fx + dz * fz) / d > .5) hitBox(n, fx * 3.4, .2, fz * 3.4, .95); }
  }
  // standing things start at rest and are put back once you are far away
  const rest = b => { b.sleep = true; b.start = b.p.map(v => v.clone()); draw(b); return b; };
  function cycleRow(x, z, n, a) {
    const sx = Math.cos(a), sz = -Math.sin(a), row = [];
    for (let i = 0; i < n; i++) { const u = x + sx * i * .6, w = z + sz * i * .6; if (G.physics.blocked(u, w, .3)) break; const b = addBox('bike', u, w, a); b.row = row; row.push(rest(b)); }
    return row;
  }
  function spot(x, z, len, a) { for (let i = 0; i < 60; i++) { const u = x + Math.cos(i * 2.4) * i * .35, w = z + Math.sin(i * 2.4) * i * .35; let ok = G.terrain.surface(u, w) !== 'road'; for (let t = -.5; ok && t <= len; t += .5) if (G.physics.blocked(u + Math.cos(a) * t, w - Math.sin(a) * t, .75)) ok = false; if (ok) return [u, w]; } return null; }
  // ---- where they stand
  const at = (id, f) => { const p = G.places[id], D = p?.door; if (p) D ? f(D.x + D.nx * 5 + D.dx * 5, D.z + D.nz * 5 + D.dz * 5, p) : f(p.x + (p.kind === 'food' ? 2.6 : 0), p.z + (p.kind === 'food' ? 2.6 : 0), p); }, put = (k, x, z, r) => { for (let i = 0; i < 14; i++) { const u = x + (i ? Math.cos(i * 2.4) * i * .28 : 0), w = z + (i ? Math.sin(i * 2.4) * i * .28 : 0); if (!G.physics.blocked(u, w, .35)) return k === 'foot' || k === 'basket' ? addBall(k, u, w) : addBox(k, u, w, r); } };
  at('football', (x, z) => { put('foot', x + 4, z + 35); put('foot', x + 9, z + 36); put('foot', x - 12, z + 34); for (let i = 0; i < 5; i++) put('cone', x - 6 + i * 3, z + 33, 0); }); at('futsal', (x, z) => { put('foot', x + 1, z); for (let i = 0; i < 3; i++) put('cone', x - 3 + i * 3, z + 4, 0); }); at('basketball', (x, z) => { put('basket', x + 1, z + 1); put('basket', x - 2.5, z - 2); });
  at('anamudi', (x, z) => { put('foot', x + 5, z + 5); put('bin', x + 3.2, z + 1.4, .3); put('cone', x - 4, z + 5, .2); put('cone', x - 5.4, z + 5.4, .2); });
  for (const id of ['icafe', 'jcafe', 'thattukada', 'ankita', 'cakeworld', 'cdh1', 'cdh2']) at(id, (x, z) => { for (let i = 0; i < 4; i++) put('chair', x + Math.cos(i * 1.57) * .85, z + Math.sin(i * 1.57) * .85, -i * 1.57 - 1.57); put('bin', x + 1.9, z + 1.2, 0); });
  for (const id of ['lhc', 'library']) at(id, (x, z) => { put('bin', x + 3.4, z + 2.4, .2); put('cone', x - 3.2, z + 3, 0); }); at('gate', (x, z) => { for (let i = 0; i < 4; i++) put('cone', x - 3 + i * 2, z + 5, 0); });
  // cycle stands, roadside boards, benches and fruit crates
  for (const [id, dx, dz, a] of [['anamudi', -9, 12, 0], ['lhc', 8, 11, 1.57], ['library', -8, 10, 0]]) { const p = G.places[id], q = p && spot(p.x + dx, p.z + dz, 4.2, a); if (q) cycleRow(q[0], q[1], 7, a); }
  for (const [id, dx, dz] of [['anamudi', 11, 9], ['gate', 5, 8], ['lhc', -9, 12], ['cdh1', 8, 6], ['cakeworld', -6, 7]]) { const p = G.places[id], q = p && spot(p.x + dx, p.z + dz, 1, 0); if (q) { const b = addBox('board', q[0], q[1], Math.atan2(p.x - q[0], p.z - q[1])); if (b) rest(b); } }
  for (const [id, dx, dz] of [['jcafe', 5, 5], ['thattukada', -5, 4], ['library', 6, 9]]) { const p = G.places[id], q = p && spot(p.x + dx, p.z + dz, 1.6, 0); if (q) rest(addBox('bench', q[0], q[1], 0)); }
  for (const [id, dx, dz] of [['thattukada', 4, 2], ['shopping', 7, 6]]) { const p = G.places[id], q = p && spot(p.x + dx, p.z + dz, 2, 0); if (q) for (let i = 0; i < 4; i++) { const b = addBox('crate', q[0] + (i % 3) * .62 + (i > 2 ? .31 : 0), q[1], 0); if (i > 2) for (let k = 0; k < 8; k++) { b.p[k].y += .39; b.o[k].y += .39; } rest(b); } }
  return { update, sweep, strike, cycleRow, boxes, balls, addBox, addBall };
}
