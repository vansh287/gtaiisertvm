// Thirty lost ID cards hidden around the campus, with small rewards on the way.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// found by a flood fill from the main gate, so each one can be walked to
const SPOTS = [[-119,153],[-60,232],[47,215],[165,-184],[-386,-470],[-300,398],[-115,215],[-104,-73],[-98,281],[-160,198],[-188,262],[-139,300],[-31,293],[74,35],[-104,-132],[-26,-118],[109,-130],[227,-10],[104,-193],[-33,35],[59,110],[21,104],[-63,113],[1,357],[-227,-59],[-177,424],[27,312],[-180.2,-214.8],[-383,-256],[-421,-286]];
const LINES = ['Photo from first year. Unrecognisable.', 'Expired in 2019. Still gets mess food.', 'Someone has been marked absent all semester.', 'Smells faintly of sambar.', 'The owner has since graduated. Twice.', 'Used as a bookmark in a book nobody finished.', 'The hostel gate has been asking about this one.', 'Laminated with cello tape. Engineering.', 'Signature looks like a lab reading.', 'Lost during a quiz. So was the hope.'];
const REWARDS = { 5: 'Lost and found tip: ₹100.', 10: 'Chai on the house. Caffeine full.', 20: 'A golden cycle is now yours.', 30: 'New title: Lost and Found Department. ₹1000 honorarium, paid on time for once.' };

export function createCollect(G) {
  let found = new Set();
  try { found = new Set(JSON.parse(localStorage.getItem('mm-cards') || '[]').filter(i => i >= 0 && i < SPOTS.length)); } catch { }

  // one card shape: white card, green band, a face, and a gold halo around it
  const part = (g, color) => { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
  const box = (w, h, d, y, c) => part(new THREE.BoxGeometry(w, h, d).translate(0, y, 0), c);
  const geo = mergeGeometries([box(.4, .56, .04, 0, '#f7f4ea'), box(.42, .13, .05, .2, '#1f8f6c'), box(.17, .2, .05, -.02, '#a8734c'), box(.28, .04, .05, -.19, '#333a40'), part(new THREE.TorusGeometry(.46, .025, 6, 28), '#ffd23f')]);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true }), SPOTS.length || 1);
  mesh.frustumCulled = false; mesh.count = 0; G.scene.add(mesh);
  const M = new THREE.Matrix4(), H = SPOTS.map(([x, z]) => G.heightAt(x, z));

  const hud = document.querySelector('.hud'), pop = Object.assign(document.createElement('div'), { className: 'cardpop off' }); hud.appendChild(pop);
  const note = document.createElement('p'); document.querySelector('.pause .card')?.appendChild(note);
  const label = () => `Lost ID cards ${found.size}/${SPOTS.length}${found.size >= SPOTS.length ? ' · Lost and Found Department' : ''}`;
  note.textContent = label(); G.on('pause', () => note.textContent = label());

  let tt = 0, popT = 0, last = -99, streak = 0;
  // the golden cycle waits beside you, or outside the hostel when you come back
  const goldCycle = (x, z, h) => { const q = G.physics.resolve(x, z, .7); G.spawnVehicle('cycle', q.x, q.z, h, api.gold); };
  G.on('play', () => { if (api.gold && !G.player.vehicle) { const p = G.places.anamudi; goldCycle(p.x + 2.5, p.z, p.heading); } });

  function take(i) {
    found.add(i); const n = found.size;
    try { localStorage.setItem('mm-cards', JSON.stringify([...found])); } catch { }
    streak = tt - last < 25 ? streak + 1 : 0; last = tt; G.audio?.chime(streak);
    pop.textContent = `ID cards ${n}/${SPOTS.length}`; pop.classList.remove('off'); popT = 3;
    G.ui.toast(LINES[(n - 1) % LINES.length]);
    if (REWARDS[n]) {
      G.ui.toast(REWARDS[n], 'good');
      if (n === 5) G.state.money += 100;
      if (n === 10) G.state.caffeine = 100;
      if (n === 20) goldCycle(G.player.pos.x + 2, G.player.pos.z + 1, G.player.heading);
      if (n === 30) { G.state.money += 1000; G.ui.banner('pass', 'LOST AND FOUND', 'All 30 ID cards recovered. The office is speechless.'); }
    }
    G.emit('card', { n });
  }

  function update(dt) {
    tt += dt;
    if (popT > 0 && (popT -= dt) <= 0) pop.classList.add('off');
    mesh.visible = !G.player.inside;
    if (!mesh.visible || G.state.paused) return;
    const p = G.player.pos; let n = 0;
    for (let i = 0; i < SPOTS.length; i++) {
      if (found.has(i)) continue;
      const x = SPOTS[i][0], z = SPOTS[i][1], dx = x - p.x, dz = z - p.z, d = dx * dx + dz * dz;
      if (d < 1.6 * 1.6) { take(i); continue; }
      if (d > 110 * 110) continue;
      M.makeRotationY(tt * 1.8 + i).setPosition(x, H[i] + .95 + Math.sin(tt * 2.4 + i) * .1, z); mesh.setMatrixAt(n++, M);
    }
    mesh.count = n; if (n) mesh.instanceMatrix.needsUpdate = true;
  }

  const api = {
    update, spots: SPOTS,
    get count() { return found.size; },
    total: 30,
    get gold() { return found.size >= 20 ? '#e8b923' : null; }
  };
  return api;
}
