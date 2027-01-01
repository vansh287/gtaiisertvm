// Crashes and stunts: dents, flying bits and sparks, smoke, a comic breakdown and repair, shoves between vehicles,
// jump ramps, and a little money for air time, near misses and drifts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SPEC } from './vehicles.js';

const MASS = { cycle: .25, bike: .5, scooter: .5, auto: .8, hatch: 1.2, saloon: 1.3, jeep: 1.8, bus: 6 };
const UP = 5.5, TOP = 1.2, RH = 1.35, RW = 2.2, SKIRT = .9, LEN = UP * 2 + TOP;

export function createCrash(G) {
  const R = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  /* ---------- flying bits: one instanced box for sparks, glass and parts ---------- */
  const N = 80, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), N), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color(), S = new THREE.Vector3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const bits = Array.from({ length: N }, () => ({ t: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), s: new THREE.Vector3(), a: 0, w: 0, g: 9.8 })); let bi = 0, live = 0;
  for (let i = 0; i < N; i++) { im.setMatrixAt(i, ZERO); im.setColorAt(i, C.set('#fff')); } im.frustumCulled = false; im.visible = false; G.scene.add(im);
  function bit(x, y, z, vx, vy, vz, sx, sy, sz, color, life, g = 9.8) { const b = bits[bi]; im.setColorAt(bi, C.set(color)); bi = (bi + 1) % N; b.t = life; b.p.set(x, y, z); b.v.set(vx, vy, vz); b.s.set(sx, sy, sz); b.a = R() * 6; b.w = (R() - .5) * 18; b.g = g; live = Math.max(live, life); im.instanceColor.needsUpdate = true; }
  function flyBits(dt) {
    if (live <= 0) { if (im.visible) im.visible = false; return; } live -= dt; im.visible = !G.player.inside;
    for (let i = 0; i < N; i++) {
      const b = bits[i]; if (b.t <= 0) continue; b.t -= dt; if (b.t <= 0) { im.setMatrixAt(i, ZERO); continue; }
      b.v.y -= b.g * dt; b.p.addScaledVector(b.v, dt); const f = G.heightAt(b.p.x, b.p.z) + b.s.y / 2 + .02;
      if (b.p.y < f) { b.p.y = f; if (b.v.y < -1.5) { b.v.y *= -.35; b.v.x *= .6; b.v.z *= .6; b.w *= .5; } else { b.v.set(0, 0, 0); b.w = 0; } }
      b.a += b.w * dt; const k = Math.min(1, b.t * 2); M.compose(b.p, Q.setFromEuler(E.set(b.w ? b.a : 0, b.a * .6, b.w ? b.a * .4 : 0)), S.copy(b.s).multiplyScalar(k)); im.setMatrixAt(i, M);
    }
    im.instanceMatrix.needsUpdate = true;
  }
  const sparks = (x, y, z, n, vx = 0, vz = 0) => { for (let i = 0; i < n; i++) bit(x, y + R() * .3, z, vx * .35 + (R() - .5) * 6, R() * 4, vz * .35 + (R() - .5) * 6, .035, .035, .16, R() < .5 ? '#fff3b0' : '#ffb13a', .25 + R() * .35, 12); };
  const glass = (x, y, z, n, vx, vz) => { for (let i = 0; i < n; i++) bit(x, y + R() * .4, z, vx * .3 + (R() - .5) * 4, 1 + R() * 3.5, vz * .3 + (R() - .5) * 4, .07, .015, .05, R() < .5 ? '#bfe8f2' : '#e9fbff', 2.5 + R() * 2); };

  /* ---------- dents: this car's own vertices, pushed in round the point of impact ---------- */
  const pt = new THREE.Vector3(), lp = new THREE.Vector3(), v3 = new THREE.Vector3(), dirv = new THREE.Vector3();
  const panels = (o, fn) => { if (!o || o === G.player.human.group) return; fn(o); for (let i = 0; i < o.children.length; i++) panels(o.children[i], fn); };
  function dent(v, x, y, z, depth) {
    const body = v.m.userData.body; if (!body || (v.dents = (v.dents || 0) + 1) > 14) return; v.m.updateMatrixWorld(true); lp.set(x, y, z); body.worldToLocal(lp);
    dirv.set(-lp.x, 0, -lp.z).normalize(); const RR = .85;
    panels(body, o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return; let g = o.geometry; if (!g.attributes.position || g.attributes.position.count < 60) return;
      if (!g.userData.own) { g = o.geometry = g.clone(); g.userData = { own: true, p: g.attributes.position.array.slice(), n: g.attributes.normal?.array.slice() }; }
      const p = g.attributes.position, n = g.attributes.normal; let hit = false;
      for (let i = 0; i < p.count; i++) {
        v3.fromBufferAttribute(p, i); const d = v3.distanceTo(lp); if (d > RR) continue; hit = true; const k = (1 - d / RR) ** 1.5, q = Math.sin(v3.x * 10 + v3.y * 13 + v3.z * 8);   // broad creases: finer ones turn the smooth bodywork to tinfoil
        p.setXYZ(i, v3.x + dirv.x * depth * k * (1 + q * .7), v3.y - depth * k * .25 * q, v3.z + dirv.z * depth * k * (1 + q * .7));
        if (n) { v3.fromBufferAttribute(n, i); v3.x += Math.sin(q * 4) * k * .25; v3.y += Math.sin(q * 7) * k * .25; v3.z += Math.sin(q * 9) * k * .25; v3.normalize(); n.setXYZ(i, v3.x, v3.y, v3.z); }
      }
      if (hit) { p.needsUpdate = true; if (n) n.needsUpdate = true; }
    });
  }
  function undent(v) {
    v.dents = 0; panels(v.m.userData.body, o => { const g = o.geometry, u = g?.userData; if (!u?.own) return; g.attributes.position.array.set(u.p); g.attributes.position.needsUpdate = true; if (u.n) { g.attributes.normal.array.set(u.n); g.attributes.normal.needsUpdate = true; } });
  }

  /* ---------- damage, breakdown and repair ---------- */
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.15, .05, .8).translate(0, 0, .4), new THREE.MeshStandardMaterial({ roughness: .4, metalness: .3 })); hood.visible = false; G.scene.add(hood);
  const HOOD = { hatch: [.98, .95, '#c9382e'], saloon: [1.0, 1.0, '#e8c53a'], jeep: [1.18, .9, '#2f5d46'] };
  let broken = null, brokeT = 0, popA = 0, popV = 0, smokeT = 0, calm = 0;
  function breakDown(v) {
    broken = v; brokeT = 16; v.broke = true; G.ui.toast('Engine ne resignation de diya. (The engine has resigned.) Wait, or honk at the shop.', 'bad'); G.audio.meme?.('sad');
    const h = HOOD[v.kind]; if (h) { hood.material.color.set(v.m.userData.paint || h[2]); hood.position.set(0, h[0], h[1]); v.m.userData.body.add(hood); hood.visible = true; popA = 0; popV = -9; }
    const p = v.m.position; glass(p.x, p.y + 1, p.z, 10, 0, 0);
  }
  function fixed() { if (broken) broken.broke = false; broken = null; hood.visible = false; hood.removeFromParent(); G.scene.add(hood); }
  function repair(v) { v.dmg = 0; v.bumper = false; if (v === broken) fixed(); undent(v); }
  // where did it hit: the first side of the body that touches something
  const FEEL = [[1, 0], [1, .8], [1, -.8], [0, 1], [0, -1], [-1, 0], [-1, .8], [-1, -.8]];
  function contact(v, s) {
    const sx = Math.sin(v.h), cz = Math.cos(v.h), l = s.len / 2 + .15, w = s.r, ahead = v.ls < 0 ? -1 : 1;
    for (const [f, r] of FEEL) { const x = v.x + sx * f * ahead * l + cz * r * w, z = v.z + cz * f * ahead * l - sx * r * w; if (G.physics.blocked(x, z, .45)) return pt.set(x, v.y + .65, z); }
    for (const a of G.traffic?.list || []) if (near(a, v) < s.len / 2 + a.D.L / 2 + .6) return pt.set((a.x + v.x) / 2, v.y + .65, (a.z + v.z) / 2);
    return pt.set(v.x + sx * l * ahead, v.y + .65, v.z + cz * l * ahead);
  }
  let hitAt = -9, T = 0;
  G.on('crash', d => {
    const v = G.debug.ride, s = v && SPEC[v.kind]; if (!v || T - hitAt < .3) return; hitAt = T;
    const sp = Math.abs(d?.speed || 6), p = contact(v, s), vx = Math.sin(v.h) * v.ls, vz = Math.cos(v.h) * v.ls;
    sparks(p.x, p.y, p.z, Math.min(22, 6 + sp * 1.4), vx, vz);
    if (s.car) { dent(v, p.x, p.y, p.z, clamp(.035 + sp * .013, .05, .24)); if (sp > 7) glass(p.x, p.y + .2, p.z, Math.min(16, sp), vx, vz);
      if (sp > 9 && !v.bumper) { v.bumper = true; bit(p.x, p.y - .1, p.z, vx * .4 + (R() - .5) * 3, 3, vz * .4 + (R() - .5) * 3, 1.25, .13, .15, '#22262a', 18); bit(p.x, p.y + .3, p.z, (R() - .5) * 6, 4, (R() - .5) * 6, .22, .16, .1, '#c9ccc8', 14); G.audio.meme?.('slip', { chance: .6 }); } }
    else if (sp > 6) glass(p.x, p.y, p.z, 6, vx, vz);
    calm = 0; if (G.trials?.active) return; v.dmg = Math.min(100, (v.dmg || 0) + clamp((sp - 3.5) * 4.2, 3, 45));
    if (v.dmg >= 100 && !v.broke && s.car) breakDown(v);
  });
  const horn = G.audio.horn?.bind(G.audio);
  if (horn) G.audio.horn = k => { horn(k); const v = G.debug.ride, shop = G.places.shopping; if (!v || !(v.dmg > 5) || !shop || near(v, shop) > 30) return; const fee = Math.min(20, G.state.money | 0); G.state.money -= fee; repair(v); G.ui.toast(`Shop uncle fixed it with one spanner and much advice. ${fee ? '-₹' + fee : 'On credit.'}`, 'good'); G.audio.meme?.('ding'); };

  /* ---------- a little money for showing off ---------- */
  let purse = 60, airT = 0, driftT = 0, nmCool = 0;
  function pay(n, text) { n = Math.min(Math.round(n), Math.floor(purse)); if (n < 1) return G.ui.toast(text, 'good'); purse -= n; G.state.money += n; G.ui.toast(`${text} +₹${n}`, 'good'); }

  /* ---------- jump ramps: up, a short top, down again, so they work from both ends ---------- */
  const ramps = [];
  function rampAt(px, pz) {
    for (let i = 0; i < 260; i++) {
      const a = i * 2.4, d = 3 + i * .35, cx = px + Math.cos(a) * d, cz = pz + Math.sin(a) * d;
      for (const h of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
        const sx = Math.sin(h), sz = Math.cos(h); let ok = true, lo = 1e9, hi = -1e9;
        for (let u = -16; u <= 16 && ok; u += 2) for (const w of [-3, 0, 3]) { const x = cx + sx * u + sz * w, z = cz + sz * u - sx * w, y = G.terrain.heightAt(x, z), f = G.terrain.surface(x, z); if (f === 'road' || G.physics.blocked(x, z, .8) || !G.terrain.inArea(x, z, 30)) { ok = false; break; } if (!w) { lo = Math.min(lo, y); hi = Math.max(hi, y); } }
        if (ok && hi - lo < 1.4 && !ramps.some(r => Math.hypot(r.x - cx, r.z - cz) < 60)) return ramps.push({ x: cx, z: cz, sx, sz });
      }
    }
  }
  const rise = (u, w) => (u < UP ? u / UP : u > UP + TOP ? (LEN - u) / UP : 1) * RH * Math.min(1, (RW + SKIRT - Math.abs(w)) / SKIRT);
  function floor(x, z) {
    for (let i = 0; i < ramps.length; i++) { const r = ramps[i], dx = x - r.x, dz = z - r.z; if (dx > 8 || dx < -8 || dz > 8 || dz < -8) continue; const u = dx * r.sx + dz * r.sz + LEN / 2, w = dx * r.sz - dz * r.sx; if (u > 0 && u < LEN && Math.abs(w) < RW + SKIRT) return G.terrain.heightAt(x, z) + Math.max(0, rise(u, w)); }
    return null;
  }
  function buildRamps() {
    for (const [id, dx, dz] of [['football', 30, -40], ['stadium', 40, 10], ['gate', 40, -30]]) { const p = G.places[id]; if (p) rampAt(p.x + dx, p.z + dz); }
    const geos = [], col = new THREE.Color();
    for (const r of ramps) {
      const us = [0, UP / 4, UP / 2, UP * .75, UP, UP + TOP, UP + TOP + UP / 4, UP + TOP + UP / 2, LEN - UP / 4, LEN], ws = [-RW - SKIRT, -RW, -RW + .35, 0, RW - .35, RW, RW + SKIRT], P = [], K = [];
      const at = (u, w) => { const a = u - LEN / 2, x = r.x + r.sx * a + r.sz * w, z = r.z + r.sz * a - r.sx * w; return [x, G.terrain.heightAt(x, z) + rise(u, w) + .03, z]; };
      for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < ws.length; j++) {
        const q = [at(us[i], ws[j]), at(us[i + 1], ws[j]), at(us[i + 1], ws[j + 1]), at(us[i], ws[j + 1])], edge = j === 0 || j === ws.length - 2, lip = j === 1 || j === ws.length - 3;
        col.set(edge ? '#5a3a22' : lip ? (i % 2 ? '#1b1e20' : '#f2b21d') : i === 4 ? '#f2b21d' : i % 2 ? '#a8713d' : '#96602f');
        for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...q[k]); K.push(col.r, col.g, col.b); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); geos.push(g);
    }
    if (!geos.length) return; const m = new THREE.Mesh(mergeGeometries(geos), G.quality === 'low' ? new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide })); m.receiveShadow = m.castShadow = G.quality !== 'low'; m.geometry.computeBoundingSphere(); G.scene.add(m);
    api.mesh = m;
  }

  /* ---------- shoves between vehicles ---------- */
  const eu = new THREE.Euler(0, 0, 0, 'YXZ'), pushed = new Set();
  function shove(v, s, dt) {
    const L = G.debug.vehicles, sx = Math.sin(v.h), cz = Math.cos(v.h), l = s.len * .3;
    for (let i = 0; i < L.length; i++) {
      const o = L[i]; if (o === v || Math.abs(o.x - v.x) > 8 || Math.abs(o.z - v.z) > 8) continue; const t = SPEC[o.kind]; if (!t) continue;
      for (const j of [l, -l]) {
        const dx = o.x - v.x - sx * j, dz = o.z - v.z - cz * j, d = Math.hypot(dx, dz), min = s.r + t.r; if (d >= min || d < .01) continue;
        const m1 = MASS[v.kind] || 1, m2 = MASS[o.kind] || 1, share = m1 / (m1 + m2), nx = dx / d, nz = dz / d, vn = (sx * nx + cz * nz) * v.speed;
        o.x += nx * (min - d) * share; o.z += nz * (min - d) * share; v.x -= nx * (min - d) * (1 - share); v.z -= nz * (min - d) * (1 - share);
        if (vn > 1) { o.kx = (o.kx || 0) + nx * vn * share * 1.5; o.kz = (o.kz || 0) + nz * vn * share * 1.5; o.ks = (o.ks || 0) + (nx * cz - nz * sx) * vn * share * (j > 0 ? .6 : -.6); v.speed *= 1 - (1 - share) * .55; if (vn > 4.5 && T - (o.bang ?? -9) > 1) { o.bang = T; G.audio.crash(); G.emit('crash', { speed: vn }); if (m2 < .7) o.tip = (R() < .5 ? -1 : 1) * 1.35; } }
        pushed.add(o); break;
      }
    }
    for (const o of pushed) {
      const q = G.physics.resolve(o.x + (o.kx || 0) * dt, o.z + (o.kz || 0) * dt, SPEC[o.kind].r); o.x = q.x; o.z = q.z; o.h += (o.ks || 0) * dt; const k = Math.exp(-2.4 * dt); o.kx = (o.kx || 0) * k; o.kz = (o.kz || 0) * k; o.ks = (o.ks || 0) * k;
      o.roll = (o.roll || 0) + ((o.tip || 0) - (o.roll || 0)) * Math.min(1, dt * 7); o.y = G.heightAt(o.x, o.z); o.m.position.set(o.x, o.y + Math.abs(Math.sin(o.roll)) * .12, o.z); o.m.quaternion.setFromEuler(eu.set(o.pitch || 0, o.h, o.roll));
      if (Math.abs(o.kx) + Math.abs(o.kz) + Math.abs(o.ks) < .08 && Math.abs((o.tip || 0) - o.roll) < .03) pushed.delete(o);
    }
  }

  let was = false, scrape = 0, surf = '';
  function update(dt) {
    T += dt; flyBits(dt); if (api.mesh) api.mesh.visible = !G.fun?.active; // no ramps in the frame during a match
 purse = Math.min(60, purse + dt * .2); nmCool -= dt;
    const trial = !!G.trials?.active, v = G.debug.ride;
    if (broken) { brokeT -= dt; if (brokeT <= 0 || trial) { const b = broken; b.dmg = trial ? 0 : 55; fixed(); if (!trial) G.ui.toast('Engine cooled down. Drive like it owes you nothing.'); } else if (hood.visible) { popV += (( -1.05 - popA) * 60 - popV * 5) * dt; popA += popV * dt; hood.rotation.x = popA; } }
    if (!v || G.player.inside) { if (v) v.ls = 0; airT = driftT = 0; was = trial; return; }
    const s = SPEC[v.kind], sp = Math.abs(v.speed), sx = Math.sin(v.h), cz = Math.cos(v.h);
    if (trial && !was) repair(v); was = trial;
    if (v.o2) v.o2 = 0;
    // a damaged engine gives less; a trial is always run on a sound one
    if (!trial && v.dmg > 60) { const top = v.broke ? 2.5 : s.max * (1 - (v.dmg - 60) / 400); if (sp > top) v.speed = Math.sign(v.speed) * Math.max(top, sp - 14 * dt); }
    v.ls = v.speed;
    if ((calm += dt) > 20 && v.dmg > 0 && !v.broke) v.dmg = Math.max(0, v.dmg - dt);
    // smoke from the bonnet
    if (v.dmg > 45 && (smokeT -= dt) < 0) { smokeT = v.broke ? .07 : .22; const f = s.car ? s.len * .34 : -.2, d = v.dmg > 80 ? '#3c3c3e' : '#b9bcbd'; G.drive?.spawn?.(v.x + sx * f + (R() - .5) * .3, v.y + (s.car ? 1.05 : .6), v.z + cz * f + (R() - .5) * .3, (R() - .5) * .5, 1.2 + R(), (R() - .5) * .5, d, v.broke ? .75 : .45, .9, 2, 2.6, -.5); }
    shove(v, s, dt);
    // a side scraping along a wall throws sparks
    if (sp > 6 && (scrape -= dt) < 0) { scrape = .07; for (const k of [1, -1]) { const x = v.x + cz * k * (s.r + .12), z = v.z - sx * k * (s.r + .12); if (G.physics.blocked(x, z, .16)) { sparks(x, v.y + .3, z, 3, sx * v.speed, cz * v.speed); break; } } }
    // two-wheelers feel the edge of the tar
    if (!s.car && sp > 3) { const f = G.terrain.surface(v.x, v.z); if (surf && f !== surf) v.sq = (v.sq || 0) - .5; surf = f; }
    // air time
    if (v.air) airT += dt; else { if (airT > .45 && !trial) { pay(airT * 12, `Hero entry! ${airT.toFixed(1)} s in the air.`); G.audio.meme?.('wow', { chance: .7 }); } airT = 0; }
    // drifting
    if (s.car && sp > 8 && !v.air && Math.abs(v.slip || 0) > .2) driftT += dt; else { if (driftT > .9 && !trial && T - hitAt > 1) pay(driftT * 3, 'Drift! Tyres filed a complaint.'); driftT = 0; }
    // near misses
    for (const a of G.traffic?.list || []) {
      const dx = v.x - a.x, dz = v.z - a.z; if (Math.abs(dx) > 9 || Math.abs(dz) > 9) { a.nm = 0; continue; }
      const fx = Math.sin(a.h), fz = Math.cos(a.h), al = Math.abs(dx * fx + dz * fz), gap = Math.abs(dx * fz - dz * fx) - a.r - s.r * .6;
      if (sp > 8 && al < a.D.L / 2 && gap > 0 && gap < 1) a.nm ||= T; else if (a.nm && al > a.D.L / 2 + 1.5) { if (hitAt < a.nm - .2 && nmCool < 0 && !trial) { nmCool = 4; pay(4, 'Near miss! That mirror felt the breeze.'); G.audio.meme?.('whoosh'); } a.nm = 0; }
    }
  }
  const api = { floor, update, repair, ramps, bit, sparks, mesh: null, build: buildRamps };
  return api;
}
