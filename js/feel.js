// Speed feel: wider view, a little distance, a lean in turns and wind. Also the shake and vibration switches.
import { SPEC } from './vehicles.js';
const load = k => { try { return localStorage.getItem(k) !== 'off'; } catch { return true; } };
export const prefs = { shake: load('mm-shake'), buzz: load('mm-buzz') };

export function prefRows(G, box, el, btn) {
  for (const [key, store, title] of [['shake', 'mm-shake', 'Camera shake'], ['buzz', 'mm-buzz', 'Vibration']]) {
    const r = el('div', 'kv', box); el('b', '', r, title);
    const b = btn(el('span', '', r), prefs[key] ? 'On' : 'Off', () => { prefs[key] = !prefs[key]; b.textContent = prefs[key] ? 'On' : 'Off'; try { localStorage.setItem(store, prefs[key] ? 'on' : 'off'); } catch { } }, 'chip', title);
  }
  if (G.guide) { const r = el('div', 'kv', box); el('b', '', r, 'First steps'); btn(el('span', '', r), 'Replay guide', () => G.guide.replay(), 'chip'); }
}

export function createFeel(G) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let extra = 0, roll = 0, lastH = null;
  const out = { far: 1, roll: 0 };
  return {
    cam(dt, ride) {
      const P = G.player, still = calm.matches, sp = ride ? Math.abs(ride.speed) : P.speed || 0, max = ride ? SPEC[ride.kind]?.max || 16 : 0;
      const fast = ride ? clamp((sp - 3) / (max - 3), 0, 1) : 0, want = still ? 0 : ride ? fast * 9 : sp > 3.6 ? 2 : 0;
      extra += (want - extra) * (1 - Math.exp(-3.5 * dt)); if (extra < .01) extra = 0;
      let turn = 0;
      if (ride && lastH !== null && dt > 0) turn = Math.atan2(Math.sin(ride.h - lastH), Math.cos(ride.h - lastH)) / dt;
      lastH = ride ? ride.h : null;
      roll += ((still ? 0 : clamp(turn * sp * .0022, -.028, .028)) - roll) * (1 - Math.exp(-5 * dt));
      const c = G.camera, fov = (c.aspect > 1 ? 60 : 74) + extra;
      if (Math.abs(c.fov - fov) > .02 || (!extra && c.fov !== fov)) { c.fov = fov; c.updateProjectionMatrix(); }
      out.far = ride ? 1 + extra / 9 * .12 : 1; out.roll = roll;
      G.audio.wind?.(ride ? clamp((sp - 2) / 14, 0, 1) : sp > 3.6 ? .08 : 0);
      return out;
    }
  };
}
