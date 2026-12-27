// Hydraulic erosion: thousands of raindrops run downhill, pick up soil where the slope is steep and drop it where it flattens. Same result on every device.
import { rng } from './tex.js';
export function erode(H, nx, nz, cell, { drops = 42000, seed = 77, max = 3.2 } = {}) {
  const R = rng(seed), O = H.slice(), wear = new Float32Array(H.length), BR = []; let ws = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const w = Math.max(0, 2.4 - Math.hypot(i, j)); if (w) { BR.push([j * nx + i, w]); ws += w; } } for (const b of BR) b[1] /= ws;
  for (let d = 0; d < drops; d++) {
    let x = 4 + R() * (nx - 9), z = 4 + R() * (nz - 9), dx = 0, dz = 0, v = 1, water = 1, soil = 0;
    for (let s = 0; s < 46; s++) {
      const i = x | 0, j = z | 0, u = x - i, w = z - j, k = j * nx + i, a = H[k], b = H[k + 1], c = H[k + nx], e = H[k + nx + 1], gx = ((b - a) * (1 - w) + (e - c) * w) / cell, gz = ((c - a) * (1 - u) + (e - b) * u) / cell, h = a * (1 - u) * (1 - w) + b * u * (1 - w) + c * (1 - u) * w + e * u * w;
      dx = dx * .12 - gx * .88; dz = dz * .12 - gz * .88; const l = Math.hypot(dx, dz); if (l < 1e-5) break; dx /= l; dz /= l; x += dx; z += dz; if (x < 3 || z < 3 || x > nx - 4 || z > nz - 4) break;
      const i2 = x | 0, j2 = z | 0, u2 = x - i2, w2 = z - j2, k2 = j2 * nx + i2, h2 = H[k2] * (1 - u2) * (1 - w2) + H[k2 + 1] * u2 * (1 - w2) + H[k2 + nx] * (1 - u2) * w2 + H[k2 + nx + 1] * u2 * w2, dh = h2 - h, cap = Math.max(-dh / cell, .012) * v * water * 3.4;
      if (soil > cap || dh > 0) { const q = dh > 0 ? Math.min(dh, soil) : (soil - cap) * .3; soil -= q; H[k] += q * (1 - u) * (1 - w); H[k + 1] += q * u * (1 - w); H[k + nx] += q * (1 - u) * w; H[k + nx + 1] += q * u * w; }
      else { const q = Math.min((cap - soil) * .3, -dh); soil += q; for (const [o, g] of BR) { H[k + o] -= q * g; } wear[k] += water; }
      v = Math.sqrt(Math.max(.01, v * v - dh * .9)); water *= .978;
    }
  }
  let top = 0; for (let k = 0; k < H.length; k++) { H[k] = Math.max(O[k] - max, Math.min(O[k] + max * .6, H[k])); wear[k] = Math.log1p(wear[k]); top = Math.max(top, wear[k]); }
  const S = new Float32Array(H.length); for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; S[k] = (wear[k] * 4 + wear[k - 1] + wear[k + 1] + wear[k - nx] + wear[k + nx]) / 8 / top; } return S; // 0 dry .. 1 main channel
}
