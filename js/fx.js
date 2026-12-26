// Small effects: dust when a body lands, stars round a dizzy head.
import * as THREE from 'three';
import { canvas, tex } from './tex.js';
export function createFx(G) {
  const soft = tex(canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), { repeat: false });
  const dust = [], N = 26; for (let i = 0; i < N; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#b9a081', transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; G.scene.add(s); dust.push({ s, t: 9, v: new THREE.Vector3() }); } let next = 0;
  function puff(x, y, z, n = 8, k = 1) { for (let i = 0; i < n; i++) { const d = dust[next++ % N], a = Math.random() * 6.28, r = .5 + Math.random() * 1.1; d.t = 0; d.k = k; d.s.visible = true; d.s.position.set(x + Math.cos(a) * .15, y + .08, z + Math.sin(a) * .15); d.v.set(Math.cos(a) * r, .3 + Math.random() * .7, Math.sin(a) * r); } }
  const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .022 : .052, a = i * Math.PI / 5; sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } const sg = new THREE.ExtrudeGeometry(sh, { depth: .012, bevelEnabled: false }), sm = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffae00', emissiveIntensity: .7, roughness: .4 });
  const rings = [0, 1, 2].map(() => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(sg, sm); m.position.set(Math.cos(i * 1.257) * .24, 0, Math.sin(i * 1.257) * .24); g.add(m); } g.visible = false; G.scene.add(g); return { g, t: 0, h: null }; }), at = new THREE.Vector3();
  function stars(h, secs = 2.4) { if (!h.head) return; const r = rings.find(q => q.h === h) || rings.reduce((a, b) => a.t < b.t ? a : b); r.h = h; r.t = secs; }
  function update(dt) {
    for (const d of dust) { if (d.t > .8) { d.s.visible = false; continue; } d.t += dt; d.v.multiplyScalar(Math.exp(-3 * dt)); d.s.position.addScaledVector(d.v, dt); d.s.scale.setScalar((.18 + d.t * .9) * d.k); d.s.material.opacity = Math.max(0, .5 * (1 - d.t / .8)); }
    for (const r of rings) { r.t -= dt; r.g.visible = r.t > 0 && !!r.h?.group.visible; if (!r.g.visible) continue; r.h.head.getWorldPosition(at); r.g.position.lerp(at.setY(at.y + .3), r.g.userData.on === r.h ? .5 : 1); r.g.userData.on = r.h; r.g.rotation.y += dt * 5; r.g.scale.setScalar(Math.min(1, r.t * 3)); for (const m of r.g.children) m.rotation.y += dt * 6; }
  }
  return { puff, stars, update };
}
