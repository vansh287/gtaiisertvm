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
  // on foot: splashes and dust under the shoes, a hop over benches and crates, a skid on wet grass
  let stride = 0, head = null, sx = 0, sz = 0, lean = 0, hopT = 0, fell = 0;
  function foot(dt) {
    const P = G.player, H = P.human, sp = P.speed || 0;
    if (P.vehicle || P.inside || H.down || G.fun?.active || G.ring?.active || G.state.paused) { head = null; sx = sz = lean = 0; return; }
    const h = P.heading, fx = Math.sin(h), fz = Math.cos(h), x = P.pos.x, z = P.pos.z, ground = G.heightAt(x, z), up = P.pos.y - ground > .15, surf = G.terrain.surface(x, z);
    // landing
    if (up) fell = Math.max(fell, P.pos.y - ground); else { if (fell > .4 && G.drive?.spawn) for (let i = 0; i < 6; i++) G.drive.spawn(x, ground + .08, z, Math.cos(i) * 1.2, .3, Math.sin(i) * 1.2, G.state.rain ? '#cfdde6' : '#b9a081', .4, .3, .5, 2, 1); fell = 0; }
    if (!up && sp > 1 && (stride += sp * dt) > (sp > 3.5 ? 1.3 : .8)) {
      stride = 0;
      if (G.drive?.spawn) { if (G.state.rain) for (let i = 0; i < 4; i++) G.drive.spawn(x + fx * .2, ground + .06, z + fz * .2, (Math.random() - .5) * 2, .8 + Math.random() * (sp * .3), (Math.random() - .5) * 2, '#d6e6ef', .55, .12, .4, 1.5, 7); else if (sp > 3.5 && (surf === 'dirt' || surf === 'grass')) G.drive.spawn(x - fx * .3, ground + .1, z - fz * .3, -fx * .6, .35, -fz * .6, surf === 'dirt' ? '#c08a62' : '#a59f73', .35, .28, .6, 2.4, .5); }
    }
    // a bench or a crate ahead at a run: over it
    if ((hopT -= dt) < 0 && !up && sp > 3 && G.props) for (const b of G.props.boxes) { if (b.kind !== 'bench' && b.kind !== 'crate') continue; const dx = b.c.x - x, dz = b.c.z - z, d = Math.hypot(dx, dz); if (d < 1.5 && d > .5 && (dx * fx + dz * fz) / d > .8 && b.up > .7) { G.hop = true; hopT = 1; break; } }
    // wet grass does not turn when you do
    const turn = head === null || dt <= 0 ? 0 : Math.atan2(Math.sin(h - head), Math.cos(h - head)); head = h;
    if (G.state.rain && surf === 'grass' && sp > 3.6 && !up && Math.abs(turn / Math.max(dt, .004)) > 1.6) { const k = Math.min(.5, Math.abs(turn)) * sp * 1.1; if (Math.abs(sx) + Math.abs(sz) < .3) G.audio.meme?.('slip', { chance: .35 }); sx += Math.sin(h - turn) * k * .6; sz += Math.cos(h - turn) * k * .6; lean += -Math.sign(turn) * k * .25; }
    const m = Math.hypot(sx, sz);
    if (m > .08) { if (m > 3.2) { sx *= 3.2 / m; sz *= 3.2 / m; } const q = G.physics.resolve(x + sx * dt, z + sz * dt, .34); P.pos.x = q.x; P.pos.z = q.z; H.group.position.x = q.x; H.group.position.z = q.z; const f = Math.exp(-2.6 * dt); sx *= f; sz *= f; if (Math.random() < dt * 14) G.drive?.spawn?.(x, ground + .08, z, -sx * .3, .8, -sz * .3, '#b7c9a0', .5, .16, .4, 2, 5); }
    lean = Math.max(-.22, Math.min(.22, lean)) * Math.exp(-4 * dt); H.group.rotation.z = lean;
  }
  return {
    cam(dt, ride) {
      foot(dt);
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
