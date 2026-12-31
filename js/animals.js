import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, polyDist } from './tex.js';

// campus dogs (two instanced draws), egrets (one, wings flap in the shader) and a few butterflies (one)
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const part = (g, c, x, y, z, rx = 0, ry = 0, rz = 0) => {
  const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); if (rx) q.rotateX(rx); if (ry) q.rotateY(ry); if (rz) q.rotateZ(rz); q.translate(x, y, z);
  const n = q.attributes.position.count, col = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(col, i * 3); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); return q;
};
const ball = (r, sx, sy, sz) => new THREE.SphereGeometry(r, 9, 7).scale(sx, sy, sz), box = (a, b, c) => new THREE.BoxGeometry(a, b, c);

function dogs(G, R, group) {
  const n = G.lite ? 2 : 4, mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const body = mergeGeometries([part(ball(.15, 1, 1.05, 2.1), '#ffffff', 0, 0, -.02), part(ball(.14, 1, 1.15, 1), '#ffffff', 0, .02, .18), part(ball(.1, 1, 1, 1.05), '#ffffff', 0, .2, .34), part(box(.075, .07, .14), '#d8ccbc', 0, .165, .46), part(box(.04, .035, .03), '#181410', 0, .18, .535),
    ...[-1, 1].flatMap(s => [part(new THREE.ConeGeometry(.04, .1, 4), '#8a7560', s * .065, .3, .32, -.2, 0, -s * .35), part(box(.02, .02, .012), '#14100c', s * .045, .23, .432)]), part(new THREE.CylinderGeometry(.018, .035, .3, 5), '#efe6da', 0, .14, -.38, -.75)]);
  const leg = mergeGeometries([part(new THREE.CylinderGeometry(.042, .028, .3, 6), '#ffffff', 0, -.15, 0), part(box(.07, .045, .1), '#d8ccbc', 0, -.3, .025)]);
  const make = (g, c) => { const m = new THREE.InstancedMesh(g, mat, c); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; group.add(m); return m; };
  const B = make(body, n), L = make(leg, n * 4), tint = ['#b8813f', '#d9c9a8', '#4a3b30', '#a2673a'];
  for (let i = 0; i < n; i++) { const c = new THREE.Color(tint[i]); B.setColorAt(i, c); for (let j = 0; j < 4; j++) L.setColorAt(i * 4 + j, c); }

  // sleeping places: road verges near the hostels and the messes
  const spot = id => {
    const p = G.places[id]; if (!p) return null; let best = null, bd = 60;
    for (const l of G.terrain.lines) { if (!['service', 'unclassified', 'residential'].includes(l.r.k)) continue; for (let i = 0; i < l.P.length - 1; i++) { const a = l.P[i], b = l.P[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; for (let s = -1; s < 2; s += 2) { const x = a[0] - (b[1] - a[1]) / len * s * (l.hw + .7), z = a[1] + (b[0] - a[0]) / len * s * (l.hw + .7), d = Math.hypot(x - p.x, z - p.z); if (d < bd && d > 6 && !G.physics.blocked(x, z, .6)) { bd = d; best = { x, z, h: Math.atan2(b[0] - a[0], b[1] - a[1]) + (R() - .5) }; } } } }
    return best;
  };
  const list = ['anamudi', 'cdh1', 'lhc', 'ponmudi'].slice(0, n).map((id, i) => { const p = G.places[id], home = spot(id) || { x: p.x + 4, z: p.z + 3, h: R() * 6 }; return { x: home.x, z: home.z, h: home.h, home, state: 'rest', t: 0, cool: 8 + i * 7, run: 0, phase: 0, lie: 1, sit: 0, speed: 0 }; });
  function scare(d, p) {
    if (d.state === 'flee') { d.t = Math.max(d.t, 1); return; } d.state = 'flee'; d.t = 3 + R() * 2; d.cool = 40; d.run = Math.atan2(d.x - p.x, d.z - p.z) + (R() - .5) * .8;
    const q = G.player.pos, dist = Math.hypot(d.x - q.x, d.z - q.z); if (dist < 45) G.audio.yelp?.(1, d);
  }
  G.on('honk', at => { const p = at || G.player.pos; for (const d of list) if (Math.hypot(d.x - p.x, d.z - p.z) < 18) scare(d, p); });
  function go(d, x, z, speed, dt) {
    const dx = x - d.x, dz = z - d.z, len = Math.hypot(dx, dz); if (len < .05) return;
    d.h += wrap(Math.atan2(dx, dz) - d.h) * (1 - Math.exp(-8 * dt)); const s = Math.min(len, speed * dt), q = G.physics.resolve(d.x + Math.sin(d.h) * s, d.z + Math.cos(d.h) * s, .25); d.x = q.x; d.z = q.z; d.speed = speed;
  }
  function think(d, dt) {
    const P = G.player, p = P.pos, dist = Math.hypot(d.x - p.x, d.z - p.z); d.speed = 0; d.cool -= dt; d.t -= dt;
    if ((G.fight?.brawl.foes.length || P.human?.punching) && dist < 12 && d.state !== 'flee') scare(d, p);
    if (d.state === 'flee') { if (d.t <= 0) { d.state = 'home'; d.t = 0; } else go(d, d.x + Math.sin(d.run) * 5, d.z + Math.cos(d.run) * 5, 5.5, dt); }
    else if (d.state === 'follow') {
      if (d.t <= 0 || dist > 30 || G.debug?.ride) { d.state = 'home'; d.cool = 45; d.t = 0; }
      else if (dist > 2.3) go(d, p.x, p.z, dist > 8 ? 4.6 : Math.max(1.6, P.speed || 0), dt); else d.h += wrap(Math.atan2(p.x - d.x, p.z - d.z) - d.h) * (1 - Math.exp(-4 * dt));
    } else {
      if (d.state === 'home') { const e = Math.hypot(d.x - d.home.x, d.z - d.home.z); if (e < .5) d.state = 'rest'; else if (dist > 90 || (d.t < -40 && dist > 30)) { d.x = d.home.x; d.z = d.home.z; } else go(d, d.home.x, d.home.z, 1.5, dt); }
      if (dist < 7 && d.cool <= 0 && !G.debug?.ride && !P.human?.down) { d.cool = 30; if (R() < .6) { d.state = 'follow'; d.t = 18 + R() * 20; } }
    }
  }
  const m = new THREE.Matrix4(), mb = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), s = new THREE.Vector3();
  const HIP = [[.085, .2], [-.085, .2], [.085, -.22], [-.085, -.22]];
  function update(dt, time) {
    const p = G.player.pos;
    for (let i = 0; i < list.length; i++) {
      const d = list[i]; think(d, dt);
      const size = Math.hypot(d.x - p.x, d.z - p.z) > 90 ? 0 : 1, still = d.speed < .05, night = G.state.night;
      const lie = d.state === 'rest' && !night ? 1 : 0, sit = still && (d.state === 'follow' && G.player.speed < .2 || d.state === 'rest' && night) ? 1 : 0;
      const k = 1 - Math.exp(-6 * dt); d.lie += (lie - d.lie) * k; d.sit += (sit - d.sit) * k; d.phase += dt * d.speed * 5.5;
      const ground = G.heightAt(d.x, d.z), y = ground + .34 - d.lie * .2 - d.sit * .08 + (still ? Math.sin(time * 2 + i * 2) * .004 : Math.abs(Math.sin(d.phase)) * .025);
      e.set(-d.sit * .65, d.h, d.lie * .12); mb.compose(v.set(d.x, y, d.z), q.setFromEuler(e), s.setScalar(size)); B.setMatrixAt(i, mb);
      for (let j = 0; j < 4; j++) {
        const rear = j > 1, swing = still ? 0 : Math.sin(d.phase + (j === 0 || j === 3 ? 0 : Math.PI)) * Math.min(.8, .25 + d.speed * .12);
        v.set(HIP[j][0], -.02, HIP[j][1]).applyMatrix4(mb); v.y = Math.max(v.y, ground + .04);
        e.set(swing - d.lie * 1.5 - (rear ? d.sit * 1.45 : 0), d.h, 0); s.set(size, size * (rear || d.lie > .5 ? 1 : 1 + d.sit * .12), size); m.compose(v, q.setFromEuler(e), s); L.setMatrixAt(i * 4 + j, m);
      }
    }
    B.instanceMatrix.needsUpdate = L.instanceMatrix.needsUpdate = true;
  }
  return { update, list };
}

function egretGeo() {
  const wing = s => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([s * .05, .42, .09, s * .62, .42, -.04, s * .05, .42, -.12, s * .62, .42, -.04, s * .4, .42, -.14, s * .05, .42, -.12]), 3)); g.computeVertexNormals(); return g; };
  return mergeGeometries([part(ball(.09, 1, 1, 2.1), '#f7f6f0', 0, .4, 0), part(new THREE.CylinderGeometry(.022, .034, .24, 5), '#f7f6f0', 0, .51, .18, .55), part(ball(.042, 1, 1, 1.3), '#f7f6f0', 0, .62, .26), part(new THREE.ConeGeometry(.018, .13, 4), '#e8a81c', 0, .61, .36, Math.PI / 2),
    part(box(.012, .34, .012), '#2a2a22', .035, .17, 0), part(box(.012, .34, .012), '#2a2a22', -.035, .17, 0), part(new THREE.ConeGeometry(.05, .2, 4), '#eceae2', 0, .41, -.22, -Math.PI / 2), part(wing(1), '#ffffff', 0, 0, 0), part(wing(-1), '#ffffff', 0, 0, 0)]);
}

function egrets(G, R, group) {
  const n = 14, dam = G.terrain.dam, T = { value: 0 }, geo = egretGeo(), fly = new THREE.InstancedBufferAttribute(new Float32Array(n), 1), phase = new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, () => R() * 6.3), 1);
  geo.setAttribute('iFly', fly); geo.setAttribute('iPhase', phase);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#2a2a28' });
  mat.onBeforeCompile = s => { s.uniforms.uT = T; s.vertexShader = 'uniform float uT; attribute float iFly; attribute float iPhase;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
    float span = abs(transformed.x) - .05; if (span > 0.) { transformed.x = sign(transformed.x) * (.05 + span * mix(.07, 1., iFly)); transformed.y += iFly * span * sin(uT * 11. + iPhase) * .75; }`); };
  const mesh = new THREE.InstancedMesh(geo, mat, n); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; group.add(mesh);

  // standing places: the reservoir shore nearest the campus, and the football ground
  const shore = [], cand = [];
  for (const q of dam) for (let a = 0; a < 6.28; a += .5) { const x = q[0] + Math.cos(a) * 4, z = q[1] + Math.sin(a) * 4; if (polyDist(dam, x, z) > 2.5 && G.terrain.inArea(x, z, 5) && !G.physics.blocked(x, z, 3)) cand.push([x, z]); }
  cand.sort((a, b) => Math.hypot(a[0] + 80, a[1] - 150) - Math.hypot(b[0] + 80, b[1] - 150));
  for (const c of cand) if (shore.length < 4 && shore.every(s => Math.hypot(s[0] - c[0], s[1] - c[1]) > 30)) shore.push(c);
  const pitch = G.data.pitches.find(p => /foot ?ball/i.test(p.n || '')), mid = i => pitch ? pitch.p.reduce((s, q) => s + q[i], 0) / pitch.p.length : [-650, -645][i], fx = mid(0), fz = mid(1);
  const field = [[fx - 57, fz], [fx + 57, fz + 6], [fx - 52, fz + 18], [fx + 54, fz - 14]]; // at the edges: the middle is for cricket
  const flocks = [shore.length > 1 ? shore : field, field].map((spots, i) => ({ spots, at: 0, state: 'stand', t: 0, cx: spots[0][0], cz: spots[0][1], from: spots[0], birds: Array.from({ length: n / 2 }, (_, j) => ({ i: i * 7 + j, ox: (R() - .5) * 9, oz: (R() - .5) * 9, h: R() * 6.3, x: 0, y: 0, z: 0, lag: R(), down: true })) }));
  for (const f of flocks) for (const b of f.birds) { b.x = f.cx + b.ox; b.z = f.cz + b.oz; b.y = G.heightAt(b.x, b.z); }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), s = new THREE.Vector3();
  function update(dt, time) {
    T.value = time % 1000; const p = G.player.pos;
    for (const f of flocks) {
      f.t += dt;
      if (f.state === 'stand') {
        if (Math.hypot(f.cx - p.x, f.cz - p.z) < 24 && f.birds.some(b => Math.hypot(b.x - p.x, b.z - p.z) < 9)) {
          f.state = 'circle'; f.t = 0; f.from = f.spots[f.at];
          let best = f.at, score = -1e9; f.spots.forEach((c, i) => { if (i === f.at) return; const k = Math.min(Math.hypot(c[0] - p.x, c[1] - p.z), 60) - Math.hypot(c[0] - f.cx, c[1] - f.cz) * .2 + R() * 10; if (k > score) { score = k; best = i; } }); f.at = best;
          for (const b of f.birds) b.down = false;
        }
      } else if (f.state === 'circle') { if (f.t > 9) { f.state = 'glide'; f.t = 0; } }
      else if (f.birds.every(b => b.down)) f.state = 'stand';
      if (f.state !== 'circle') { f.cx = f.spots[f.at][0]; f.cz = f.spots[f.at][1]; }
      const show = f.birds.some(b => Math.hypot(b.x - p.x, b.z - p.z) < (G.lite ? 130 : 220));
      for (const b of f.birds) {
        let air = 0, peck = 0;
        if (f.state === 'stand') peck = Math.max(0, Math.sin(time * .7 + b.lag * 20) - .6) * 1.6;
        else if (!b.down) {
          let x, y, z;
          if (f.state === 'circle') { const a = f.t * .75 + b.lag * 2.4, r = 9 + b.lag * 6; x = f.from[0] + Math.sin(a) * r + b.ox * .3; z = f.from[1] + Math.cos(a) * r + b.oz * .3; y = G.heightAt(f.from[0], f.from[1]) + Math.min(10, .5 + f.t * 3) + b.lag * 2; }
          else { x = f.cx + b.ox; z = f.cz + b.oz; y = G.heightAt(x, z) + Math.min(9, Math.hypot(x - b.x, z - b.z) * .3); }
          const dx = x - b.x, dy = y - b.y, dz = z - b.z, d = Math.hypot(dx, dy, dz), step = Math.min(d, (f.state === 'glide' ? 11 : 8) * dt);
          if (d > .15) { b.x += dx / d * step; b.y += dy / d * step; b.z += dz / d * step; if (Math.hypot(dx, dz) > .4) b.h += wrap(Math.atan2(dx, dz) - b.h) * (1 - Math.exp(-5 * dt)); }
          else if (f.state === 'glide') b.down = true;
          air = 1;
        }
        fly.array[b.i] += (air - fly.array[b.i]) * (1 - Math.exp(-7 * dt));
        e.set(peck, b.h, 0); m.compose(v.set(b.x, b.y - fly.array[b.i] * .3, b.z), q.setFromEuler(e), s.setScalar(show ? 1.1 : 0)); mesh.setMatrixAt(b.i, m);
      }
    }
    mesh.instanceMatrix.needsUpdate = fly.needsUpdate = true;
  }
  return { update, flocks };
}

function butterflies(G, R, group) {
  const n = 14, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color(), seed = Array.from({ length: n }, () => [R() * 6.3, R() * 6.3, (R() - .5) * 12, (R() - .5) * 12, .4 + R()]);
  for (let i = 0; i < n; i++) c.set(['#ffd23c', '#ff7b2e', '#ffffff', '#6fb7ff'][i % 4]).toArray(col, i * 3);
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; const g = cv.getContext('2d'); g.fillStyle = '#fff'; for (const [x, y, rx, ry] of [[9, 11, 8, 7], [23, 11, 8, 7], [11, 22, 6, 5], [21, 22, 6, 5]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.3); g.fill(); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: .13, map: new THREE.CanvasTexture(cv), alphaTest: .5, vertexColors: true })); pts.frustumCulled = false; group.add(pts);
  let ax = 1e9, az = 0, look = 0, ok = false;
  return { update(dt, time) {
    const p = G.player.pos;
    if ((look -= dt) < 0 && Math.hypot(ax - p.x, az - p.z) > 26) { look = 1; const a = R() * 6.3, x = p.x + Math.sin(a) * 14, z = p.z + Math.cos(a) * 14; if (G.terrain.surface(x, z) === 'grass' && !G.physics.blocked(x, z, 2)) { ax = x; az = z; ok = true; } }
    pts.visible = ok && !G.state.night && !G.state.rain; if (!pts.visible) return;
    const y = G.heightAt(ax, az);
    for (let i = 0; i < n; i++) { const s = seed[i], t = time * .5 + s[0], b = s[1]; pos[i * 3] = ax + s[2] * .7 + Math.sin(t * 1.3 + b) * 1.6; pos[i * 3 + 1] = y + s[4] + Math.sin(time * 9 + b) * .09 + Math.sin(t * 2) * .25; pos[i * 3 + 2] = az + s[3] * .7 + Math.cos(t + b) * 1.6; }
    geo.attributes.position.needsUpdate = true;
  } };
}

export function createAnimals(G) {
  const R = rng(5150), group = new THREE.Group(); G.scene.add(group);
  const D = dogs(G, R, group), E = egrets(G, R, group), F = butterflies(G, R, group); let time = 0;
  return {
    dogs: D.list, flocks: E.flocks, group,
    update(dt) { const inside = !!G.player.inside; group.visible = !inside; if (inside || dt <= 0) return; time += dt; D.update(dt, time); E.update(dt, time); F.update(dt, time); }
  };
}
