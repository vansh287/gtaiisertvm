// The campus map picture, painted once: hill shade, rubber trees, shore, cased roads, buildings with shadows.
const HARD = /^(tertiary|unclassified|service|residential)$/;
export function paintMap(G, bounds) {
  const d = G.data, T = G.terrain, k = bounds.s, W = bounds.x1 - bounds.x0, H = bounds.z1 - bounds.z0;
  const base = document.createElement('canvas'); base.width = Math.ceil(W * k); base.height = Math.ceil(H * k);
  const c = base.getContext('2d');
  // ground: light from the north west, higher ground a little warmer
  const step = 4, nx = Math.ceil(W / step) + 1, nz = Math.ceil(H / step) + 1, h = new Float32Array(nx * nz);
  let lo = 1e9, hi = -1e9; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const v = h[j * nx + i] = G.heightAt(bounds.x0 + i * step, bounds.z0 + j * step); if (v < lo) lo = v; if (v > hi) hi = v; }
  const low = document.createElement('canvas'); low.width = nx; low.height = nz; const lc = low.getContext('2d'), img = lc.createImageData(nx, nz), D = img.data;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const q = j * nx + i, dx = (h[i < nx - 1 ? q + 1 : q] - h[i ? q - 1 : q]) / (2 * step), dz = (h[j < nz - 1 ? q + nx : q] - h[j ? q - nx : q]) / (2 * step);
    const s = Math.max(.6, Math.min(1.5, 1 + (dx + dz) * 1.3)), e = (h[q] - lo) / (hi - lo || 1), o = q * 4;
    D[o] = (30 + e * 34) * s; D[o + 1] = (66 + e * 20) * s; D[o + 2] = (50 + e * 4) * s; D[o + 3] = 255;
  }
  lc.putImageData(img, 0, 0);
  c.imageSmoothingQuality = 'high'; c.drawImage(low, -step / 2 * k, -step / 2 * k, nx * step * k, nz * step * k);
  c.scale(k, k); c.translate(-bounds.x0, -bounds.z0);
  const trace = p => { for (let i = 0; i < p.length; i++) i ? c.lineTo(p[i][0], p[i][1]) : c.moveTo(p[i][0], p[i][1]); };
  const path = (p, close) => { c.beginPath(); trace(p); if (close) c.closePath(); };
  // trees wherever nothing else is: shadow, crown and highlight in one pass each
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, trees = [];
  for (let z = bounds.z0; z < bounds.z1; z += 8) for (let x = bounds.x0; x < bounds.x1; x += 8) { const tx = x + rnd() * 6, tz = z + rnd() * 6, r = 2 + rnd() * 2; if (T.free(tx, tz)) trees.push(tx, tz, r); }
  for (const [ox, oz, f, col] of [[1.4, 1.6, 1, 'rgba(0,14,8,.34)'], [0, 0, .9, 'rgba(62,116,66,.55)'], [-.7, -.8, .42, 'rgba(140,180,104,.34)']]) {
    c.beginPath(); for (let i = 0; i < trees.length; i += 3) { const x = trees[i] + ox, z = trees[i + 1] + oz, r = trees[i + 2] * f; c.moveTo(x + r, z); c.arc(x, z, r, 0, 6.2832); } c.fillStyle = col; c.fill();
  }
  c.lineCap = c.lineJoin = 'round';
  if (d.campus?.length) { path(d.campus, true); c.strokeStyle = '#F2A93B'; c.lineWidth = 2.6; c.setLineDash([10, 7]); c.stroke(); c.setLineDash([]); }
  for (const p of d.pitches || []) if (p.p?.length) { path(p.p, true); c.fillStyle = p.s === 'parking' ? '#5d6a68' : '#5c9457'; c.fill(); c.strokeStyle = 'rgba(246,231,200,.55)'; c.lineWidth = .8; c.stroke(); }
  for (const w of d.water || []) if (w.p?.length) { path(w.p, true); c.strokeStyle = '#8fcbd2'; c.lineWidth = 5; c.stroke(); c.fillStyle = '#2f749a'; c.fill(); c.save(); c.clip(); c.strokeStyle = 'rgba(132,196,210,.3)'; c.lineWidth = 14; c.stroke(); c.restore(); }
  // paths under roads; every road casing goes down before any road, so junctions stay open
  const roads = (d.roads || []).filter(r => r.p?.length), main = roads.filter(r => HARD.test(r.k)), foot = roads.filter(r => !HARD.test(r.k));
  const lines = (L, col, w) => { c.beginPath(); for (const r of L) trace(r.p); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  lines(foot, 'rgba(10,26,20,.6)', 3.2); lines(foot, '#b7bd9c', 1.7);
  const wide = r => r.k === 'tertiary' ? 9 : r.k === 'unclassified' ? 7.5 : 6.4;
  for (const r of main) lines([r], '#15241f', wide(r) + 2.6);
  for (const r of main) lines([r], r.k === 'tertiary' ? '#f3ddA0' : '#e4dcc4', wide(r));
  const builds = (d.buildings || []).filter(b => b.p?.length);
  c.beginPath(); for (const b of builds) { for (let i = 0; i < b.p.length; i++) i ? c.lineTo(b.p[i][0] + 3, b.p[i][1] + 3.6) : c.moveTo(b.p[i][0] + 3, b.p[i][1] + 3.6); c.closePath(); } c.fillStyle = 'rgba(0,10,8,.45)'; c.fill();
  for (const b of builds) { path(b.p, true); c.fillStyle = '#C4613C'; c.fill(); c.strokeStyle = '#F6E7C8'; c.lineWidth = .8; c.stroke(); }
  return base;
}
