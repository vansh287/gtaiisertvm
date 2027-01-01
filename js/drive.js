// Four-wheelers: a two-axle tyre model in small time steps, body springs, camera views, cockpit, effects and the car controls on touch.
import * as THREE from 'three';
import { SPEC } from './vehicles.js';
import { canvas, tex } from './tex.js';
import { fuse } from './lean.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// wheelbase, gear tops as a share of top speed, pull in each gear
const CAR = { auto: { L: 1.7, g: [.3, .58, 1], mul: [1.7, 1.4, 1.1], bonnet: [0, 1.34, 1.12], high: .24, cy: .17, cz: -.2 }, jeep: { L: 2.25, g: [.2, .38, .6, 1], mul: [1.7, 1.45, 1.2, 1.05], bonnet: [0, 1.5, .62] }, hatch: { L: 2.29, g: [.22, .42, .66, 1], mul: [1.75, 1.45, 1.2, 1], bonnet: [0, 1.22, .92] }, saloon: { L: 2.68, g: [.24, .45, .68, 1], mul: [1.75, 1.45, 1.2, 1.05], bonnet: [0, 1.33, 1.02] } };
CAR.bus = { L: 5.3, g: [.22, .44, .68, 1], mul: [1.8, 1.5, 1.25, 1.1], bonnet: [0, 2.2, 4.9], rim: 1.35, probe: [3.5, 1.75, 0, -1.75, -3.5] };
const VIEWS = ['Chase camera', 'Far camera', 'Bonnet camera', "Driver's seat"];
const read = k => { try { return localStorage.getItem(k); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, v); } catch { } };
const CSS = `.touch.car .zone,.touch.car .stick{display:none}.touch.car.stk .zone,.touch.car.stk .stick{display:block}.touch.car .pad{display:none}
.cbs{position:absolute;inset:0;pointer-events:none;z-index:3}.cbs.hidden,.cbs .hidden,.spd.hidden{display:none}
.cb{position:absolute;pointer-events:auto;touch-action:none;box-sizing:border-box;border-radius:50%;background:rgba(14,27,34,.62);border:2px solid var(--cream);color:var(--cream);font-weight:800;font-size:11px;line-height:1.05;padding:0;user-select:none;-webkit-user-select:none}
.cb.on{background:var(--terra);transform:scale(.94)}
.cb-gas,.cb-brake{border-radius:18px;bottom:calc(14px + var(--sab))}.cb-gas{right:calc(14px + var(--sar));width:72px;height:108px;font-size:15px;background:rgba(31,111,92,.75)}.cb-brake{right:calc(96px + var(--sar));width:66px;height:84px;background:rgba(200,50,31,.72)}
.cb-hand{right:calc(14px + var(--sar));bottom:calc(130px + var(--sab));width:56px;height:56px}.cb-horn{right:calc(80px + var(--sar));bottom:calc(130px + var(--sab));width:56px;height:56px}
.cb-view{left:calc(14px + var(--sal));bottom:calc(162px + var(--sab));width:50px;height:50px}.cb-off{left:calc(70px + var(--sal));bottom:calc(162px + var(--sab));width:50px;height:50px}.cb-light{left:calc(126px + var(--sal));bottom:calc(162px + var(--sab));width:50px;height:50px}
.cwheel{position:absolute;pointer-events:auto;touch-action:none;left:calc(14px + var(--sal));bottom:calc(14px + var(--sab));width:140px;height:140px;border-radius:50%}
.cwheel i{position:absolute;inset:0;border-radius:50%;border:15px solid rgba(14,27,34,.72);box-shadow:0 0 0 2px var(--cream),inset 0 0 0 2px var(--cream);background:linear-gradient(var(--cream),var(--cream)) center/100% 9px no-repeat content-box}
.cwheel i:after{content:'';position:absolute;left:50%;top:-14px;width:8px;height:13px;margin-left:-4px;border-radius:3px;background:var(--gold)}
.spd{position:absolute;right:calc(16px + var(--sar));bottom:calc(16px + var(--sab));width:118px;padding:6px 0 8px;border-radius:16px;background:rgba(14,27,34,.66);border:2px solid var(--cream);color:var(--cream);text-align:center;font-weight:800;pointer-events:none}
.spd b{font-size:28px;line-height:1}.spd span{display:block;font-size:10px;opacity:.85}.spd u{display:block;margin:4px 12px 0;height:5px;border-radius:3px;background:rgba(246,231,200,.25);text-decoration:none;overflow:hidden}.spd u i{display:block;height:100%;width:100%;background:var(--gold);transform-origin:left}
@media (pointer:coarse){.spd{bottom:calc(196px + var(--sab));width:84px;padding:3px 0 5px}.spd b{font-size:20px}}
@media (max-height:430px) and (orientation:landscape){.cb-view,.cb-off,.cb-light{left:calc(166px + var(--sal))}.cb-view{bottom:calc(122px + var(--sab))}.cb-off{bottom:calc(68px + var(--sab))}.cb-light{bottom:calc(14px + var(--sab))}.stk .cb-view,.stk .cb-off,.stk .cb-light{left:calc(180px + var(--sal))}}
@media (pointer:coarse) and (orientation:portrait){.spd{right:calc(168px + var(--sar));bottom:calc(14px + var(--sab));width:56px}.spd span{font-size:8px}.spd u{margin:3px 7px 0}}`;

export function createDrive(G, ctx) {
  const { fight, fx } = ctx, T = G.terrain;
  let ride = null, view = 0, lightsOn = null, steerMode = read('mm-steer') || 'wheel', wheelAng = 0, tilt = 0, padHorn = false, hitT = 0;
  const pedal = { gas: 0, brake: 0, hand: 0 }, out = { f: 0, st: 0, br: false };

  /* ---------- on screen ---------- */
  const hud = document.querySelector('.hud'), el = (tag, cls, parent, text) => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; parent?.appendChild(n); return n; };
  el('style', '', document.head, CSS);
  const spd = el('div', 'spd hidden', hud), spdN = el('b', '', spd, '0'), spdT = el('span', '', spd, 'km/h'), revBar = el('i', '', el('u', '', spd));
  let cbs = null, wheelEl = null, wheelI = null; const layer = document.querySelector('.touch');
  function letGo() { pedal.gas = pedal.brake = pedal.hand = 0; wheelAng = 0; cbs?.querySelectorAll('.on').forEach(b => b.classList.remove('on')); }
  if (G.isTouch && layer) {
    cbs = el('div', 'cbs hidden', layer);
    const btn = (name, label, down, up) => {
      const b = el('button', 'cb cb-' + name, cbs, label); b.type = 'button';
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch { } b.classList.add('on'); G.audio?.unlock(); down(); });
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { b.classList.remove('on'); up?.(); });
      return b;
    };
    for (const [n, label] of [['gas', 'GAS'], ['brake', 'BRAKE'], ['hand', 'HAND BRAKE']]) btn(n, label, () => pedal[n] = 1, () => pedal[n] = 0);
    btn('horn', 'HORN', () => G.audio.horn(ride?.kind)); btn('view', 'VIEW', () => ctx.setDist(cycle())); btn('off', 'GET OFF', () => G.leaveVehicle()); btn('light', 'LIGHT', () => lights());
    wheelEl = el('div', 'cwheel', cbs); wheelI = el('i', '', wheelEl); wheelEl.setAttribute('role', 'slider'); wheelEl.setAttribute('aria-label', 'Steering wheel');
    let id = null, last = 0;
    const ang = e => { const r = wheelEl.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
    wheelEl.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (id !== null) return; id = e.pointerId; last = ang(e); try { wheelEl.setPointerCapture(id); } catch { } G.audio?.unlock(); });
    wheelEl.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const a = ang(e); wheelAng = clamp(wheelAng + wrap(a - last), -2.1, 2.1); last = a; });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) wheelEl.addEventListener(t, e => { if (e.pointerId === id) id = null; });
    wheelEl.held = () => id !== null;
  }
  const onTilt = e => { if (e.beta == null) return; const a = screen.orientation?.angle ?? window.orientation ?? 0; tilt = clamp((a === 90 ? e.beta : a === 270 || a === -90 ? -e.beta : e.gamma) / 28, -1, 1); };
  async function setSteer(m) {
    if (m === 'tilt') { try { const D = window.DeviceOrientationEvent; if (!D || (D.requestPermission && await D.requestPermission() !== 'granted')) throw 0; addEventListener('deviceorientation', onTilt); } catch { G.ui.toast('Tilt is not allowed on this phone. Using the wheel.'); m = 'wheel'; } }
    steerMode = m; write('mm-steer', m); layout(); return m;
  }
  if (steerMode === 'tilt') { if (window.DeviceOrientationEvent && !window.DeviceOrientationEvent.requestPermission) addEventListener('deviceorientation', onTilt); else steerMode = 'wheel'; }
  function layout() {
    if (!layer) return; letGo(); const on = !!ride; layer.classList.toggle('car', on); layer.classList.toggle('stk', steerMode === 'stick'); cbs.classList.toggle('hidden', !on);
    wheelEl.classList.toggle('hidden', steerMode !== 'wheel');
    for (const n of ['gas', 'brake']) cbs.querySelector('.cb-' + n).classList.toggle('hidden', steerMode === 'stick');
  }
  function rows(box, mk, btn) {
    if (!G.isTouch) return; const r = mk('div', 'kv', box); mk('b', '', r, 'Steering'); const g = mk('span', '', r);
    const bs = ['wheel', 'stick', 'tilt'].map(v => btn(g, v, () => setSteer(v).then(mark), 'chip', 'Steering ' + v)), mark = () => bs.forEach(b => b.setAttribute('aria-pressed', b.textContent === steerMode)); mark();
  }

  // keys and the stick arrive as f, st, br; pedals, wheel, tilt and a gamepad add to them
  function input(f, st, br) {
    if (G.isTouch && steerMode !== 'stick') { const p = pedal.gas - pedal.brake; if (p) f = p; const s = steerMode === 'tilt' ? -tilt : -wheelAng / 1.9; if (Math.abs(s) > .03) st = clamp(s, -1, 1); }
    if (pedal.hand) br = true;
    const gp = navigator.getGamepads?.()[0];
    if (gp) { const x = gp.axes[0], p = (gp.buttons[7]?.value || 0) - (gp.buttons[6]?.value || 0); if (Math.abs(x) > .15) st = -x; if (Math.abs(p) > .05) f = p; if (gp.buttons[0]?.pressed) br = true; const h = !!gp.buttons[3]?.pressed; if (h && !padHorn) G.audio.horn(ride?.kind); padHorn = h; }
    out.f = f; out.st = st; out.br = br; return out;
  }

  /* ---------- physics ---------- */
  const probe = [0, 0];
  function step(v, dt, f, st, br, frozen) {
    const inp = frozen ? (out.f = out.st = 0, out.br = false, out) : input(f, st, br); ({ f, st, br } = inp);
    const s = SPEC[v.kind], P = CAR[v.kind], L = P.L, a = L / 2;
    v.lat ??= 0; v.w ??= 0; v.gear ??= 0;
    // someone else changed the speed (countdown, traffic, teleport): keep the slide in step with it
    if (v.speed !== v._sp) { const k = v._sp ? clamp(v.speed / v._sp) : 0; v.lat *= k; v.w *= k; }
    const n = Math.max(1, Math.ceil(dt * 120 - .001)), h = dt / n, surf = T.surface(v.x, v.z), ground = surf === 'grass' ? .55 : surf === 'dirt' ? .8 : 1, mu = ground * (G.state.rain ? .68 : 1);
    const top = s.max * (G.debug?.keys.has('ShiftLeft') ? 1.2 : 1) * (.55 + .45 * ground), G0 = 17 * mu, slope = Math.sin(v.pitch || 0) * 5, x0 = v.x, z0 = v.z, l = s.len * .32;
    let ax = 0, ay = 0, hit = 0, travel = 0;
    probe[0] = l; probe[1] = -l; const pts = P.probe || probe;
    for (let i = 0; i < n; i++) {
      let u = v.speed; const sp = Math.abs(u);
      v.steer = damp(v.steer, st, Math.abs(st) > Math.abs(v.steer) && st * v.steer >= 0 ? 5.5 : 9, h);
      // less lock the faster you go
      const yawMax = s.turn * Math.min(1, sp / 4.5) / (1 + sp * .045), delta = v.steer * Math.min(s.lock || .62, Math.atan(L * yawMax / Math.max(sp, 1.2)) * 1.12);
      if (v.gear < P.g.length - 1 && u > P.g[v.gear] * top * .94) { v.gear++; v.shift = .18; } else if (v.gear > 0 && u < P.g[v.gear - 1] * top * .72) v.gear--;
      v.shift = Math.max(0, (v.shift || 0) - h);
      ax = 0;
      // a heavy vehicle's brake builds up as it is held, and it waits at a stop before it backs
      v.bk = f * u < -.2 ? Math.min(1, (v.bk || 0) + h) : 0; v.rs = f < 0 && u > -.05 && u <= .2 ? (v.rs || 0) + h : f < 0 ? v.rs || 0 : 0;
      if (f * u < -.2) ax = f * (s.brake ? s.brake * (.4 + .6 * v.bk) : 13) * (.45 + .55 * mu);
      else if (f > 0) ax = f * s.acc * P.mul[v.gear] * Math.max(0, 1 - (Math.max(0, u) / top) ** 3) * (v.shift ? .35 : 1) * (.6 + .4 * mu);
      else if (f < 0 && s.brake && u > -.05 && v.rs < .7) { ax = 0; u = 0; }
      else if (f < 0) ax = f * s.acc * 1.2 * Math.max(0, 1 - sp / (top * .3));
      const drag = .35 + sp * sp * .0016 + (f ? 0 : (s.coast || 1) * (.5 + 1.6 * clamp(sp / (P.g[v.gear] * top)))) + (br ? 5.5 * mu : 0) + (surf === 'grass' ? sp * .12 : 0);
      let nu = u + ax * h; nu -= Math.sign(nu) * Math.min(Math.abs(nu), drag * h); nu += slope * h;
      if (!f && Math.abs(nu) < .35 && (br || Math.abs(slope) < 1.4)) nu = 0;
      u = nu;
      // sideways: front and rear tyres each push against their own slip
      if (Math.abs(u) < 2.5) { v.w = damp(v.w, u * Math.tan(delta) / L, 14, h); v.lat = damp(v.lat, 0, 12, h); ay = u * v.w; }
      else {
        const au = Math.abs(u), af = Math.atan2(v.lat + v.w * a - u * Math.tan(delta), au), ar = Math.atan2(v.lat - v.w * a, au), shiftW = clamp(-ax * .012, -.1, .1);
        const Ff = -G0 * (.5 + shiftW) * Math.tanh(af / .13), Fr = -G0 * (.5 - shiftW) * (br ? .3 : 1.12) * Math.tanh(ar / .13);
        ay = Ff * Math.cos(delta) + Fr;
        v.lat += (ay - u * v.w) * h; v.w += (Ff - Fr) / a * h; u += (v.w * v.lat - Math.abs(Ff * Math.sin(delta)) * Math.sign(u) * .25) * h;
        // forgiving: the car wants to go where the wheel points, unless the hand brake is on
        const lim = G0 * .9 / au, want = clamp(u * Math.tan(delta) / L, -lim, lim);
        if (br) v.w = damp(v.w, st * 2.1 * Math.min(1, au / 8), 3.2, h); else { v.w = damp(v.w, want, 5, h); v.lat *= Math.exp(-1.6 * h); }
        const max = au * (mu < .75 ? 1.05 : .85); v.lat = clamp(v.lat, -max, max); v.w = clamp(v.w, -2.8, 2.8);
      }
      v.speed = u; v.h += v.w * h; travel += u * h;
      const sx = Math.sin(v.h), cz = Math.cos(v.h); let x = v.x + (sx * u + cz * v.lat) * h, z = v.z + (cz * u - sx * v.lat) * h, cx = 0, cy = 0, at = 0;
      for (const o of pts) { const px = x + sx * o, pz = z + cz * o, q = G.physics.resolve(px, pz, s.r * .82); if (q.hit) { const dx = q.x - px, dz = q.z - pz; x += dx; z += dz; cx += dx; cy += dz; at = o; } }
      const c = Math.hypot(cx, cy);
      if (c > 1e-5) {
        const nx = cx / c, nz = cy / c; let vx = sx * u + cz * v.lat, vz = cz * u - sx * v.lat; const vn = vx * nx + vz * nz;
        if (vn < 0) {
          hit = Math.max(hit, -vn);
          const bounce = -vn > 4 ? 1.25 : 1; vx -= nx * vn * bounce; vz -= nz * vn * bounce;
          const rub = Math.max(0, 1 - Math.min(.3, -vn * .025) - h * .25); vx *= rub; vz *= rub;
          v.speed = vx * sx + vz * cz; v.lat = vx * cz - vz * sx;
          // a glancing touch turns the nose along the wall
          const nose = (sx * nx + cz * nz) * Math.sign(u || 1);
          if (nose < 0 && nose > -.8) { const tx = sx * Math.sign(u || 1) - nx * nose, tz = cz * Math.sign(u || 1) - nz * nose, turn = wrap(Math.atan2(tx, tz) - (u < 0 ? v.h + Math.PI : v.h)); v.h += turn * Math.min(1, h * 6); v.w *= Math.exp(-8 * h); }
          else v.w += (at > 0 ? 1 : -1) * (cz * nx - sx * nz) * Math.min(1.2, -vn * .08);
        }
      }
      v.x = x; v.z = z;
    }
    // never through a wall, off the map or into the water
    if (G.physics.ray(x0, z0, v.x, v.z) < 1) { v.x = x0; v.z = z0; v.speed *= -.2; v.lat = 0; hit = Math.max(hit, 2); }
    if (!T.inArea(v.x, v.z, 20)) { v.x = x0; v.z = z0; v.speed *= -.3; v.lat = 0; G.ui.toast('Beyond this point: syllabus not covered.'); }
    if (ctx.dam(v.x, v.z) < .5) { v.x = x0; v.z = z0; v.speed *= -.4; v.lat = 0; G.ui.toast('The reservoir is not a shortcut.'); }
    hitT -= dt;
    if (hit > 5 && hitT < 0) { hitT = .6; G.emit('crash', { speed: hit }); G.audio.crash(); v.sq = -1.4; fight.shake = Math.max(fight.shake, Math.min(.8, hit * .07)); }
    if (![v.x, v.z, v.h, v.speed, v.lat, v.w].every(Number.isFinite)) { v.x = x0; v.z = z0; v.h = Number.isFinite(v.h) ? v.h : 0; v.speed = v.lat = v.w = 0; v.steer = 0; }
    v._sp = v.speed;
    v.slip = Math.abs(v.speed) > 1.5 ? Math.atan(v.lat / v.speed) : 0; v.go = v.h + v.slip; v.swing = v.speed > 0 ? clamp(v.slip * .55, -.45, .45) : 0;
    v.ax = damp(v.ax || 0, clamp(ax - (br ? 5 : 0) * Math.sign(v.speed), -13, 13), 8, dt); v.ay = damp(v.ay || 0, clamp(ay, -17, 17), 8, dt);
    v.br = br || f * v.speed < -.2; v.thr = Math.abs(f); v.surf = surf; v.rev = clamp(Math.abs(v.speed) / (P.g[v.gear] * top));
    return travel;
  }

  /* ---------- tyre marks and particles ---------- */
  const MN = 240, mp = new Float32Array(MN * 18), mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); const ma = new Float32Array(MN * 24), maA = new THREE.BufferAttribute(ma, 4); mg.setAttribute('color', maA); let fadeT = 0;
  const marks = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ color: '#0b0b0c', vertexColors: true, transparent: true, opacity: .46, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 })); marks.frustumCulled = false; marks.visible = false; G.scene.add(marks); let mi = 0; const lastMark = [null, null];
  const PN = 90, pp = new Float32Array(PN * 3), pc = new Float32Array(PN * 4), ps = new Float32Array(PN), pg = new THREE.BufferGeometry(), parts = Array.from({ length: PN }, () => ({ t: 9, life: 1, v: new THREE.Vector3(), s: .2, grow: 1, fall: 0, a: .5 })); let pi = 0, emit = 0;
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('col', new THREE.BufferAttribute(pc, 4)); pg.setAttribute('size', new THREE.BufferAttribute(ps, 1));
  const pU = { px: { value: 600 } }, pts = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: pU, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 col; attribute float size; uniform float px; varying vec4 v; void main(){ vec4 e=modelViewMatrix*vec4(position,1.); v=col; gl_Position=projectionMatrix*e; gl_PointSize=min(px*size*.8/-e.z,160.); }', fragmentShader: 'varying vec4 v; void main(){ float r=length(gl_PointCoord*2.-1.); if(r>1.) discard; gl_FragColor=vec4(v.rgb,v.a*(1.-r*r)); }' })); pts.frustumCulled = false; pts.visible = false; G.scene.add(pts);
  const C = new THREE.Color(), at = new THREE.Vector3();
  function spawn(x, y, z, vx, vy, vz, color, a, size, life, grow = 1.5, fall = 0) { const q = parts[pi], i = pi; pi = (pi + 1) % PN; q.t = 0; q.life = life; q.s = size; q.grow = grow; q.fall = fall; q.a = a; q.v.set(vx, vy, vz); pp.set([x, y, z], i * 3); C.set(color); C.toArray(pc, i * 4); }
  function particles(dt) {
    let live = false;
    for (let i = 0; i < PN; i++) { const q = parts[i]; if (q.t >= q.life) { pc[i * 4 + 3] = 0; ps[i] = 0; continue; } live = true; q.t += dt; q.v.y -= q.fall * dt; q.v.multiplyScalar(Math.exp(-1.8 * dt)); pp[i * 3] += q.v.x * dt; pp[i * 3 + 1] += q.v.y * dt; pp[i * 3 + 2] += q.v.z * dt; ps[i] = q.s * (1 + q.grow * q.t / q.life); pc[i * 4 + 3] = q.a * Math.max(0, 1 - q.t / q.life); }
    pts.visible = live && !G.player.inside; if (live) { pU.px.value = G.renderer.domElement.height; pg.attributes.position.needsUpdate = pg.attributes.col.needsUpdate = pg.attributes.size.needsUpdate = true; }
  }
  function mark(k, x, z, h) {
    const w = .085, rx = Math.cos(h) * w, rz = -Math.sin(h) * w, last = lastMark[k], now = [x + rx, G.heightAt(x + rx, z + rz) + .035, z + rz, x - rx, G.heightAt(x - rx, z - rz) + .035, z - rz];
    if (last && Math.hypot(now[0] - last[0], now[2] - last[2]) < .3) return;
    if (last && Math.hypot(now[0] - last[0], now[2] - last[2]) < 3) { mp.set([last[0], last[1], last[2], last[3], last[4], last[5], now[0], now[1], now[2], last[3], last[4], last[5], now[3], now[4], now[5], now[0], now[1], now[2]], mi * 18); for (let q = 0; q < 6; q++) ma.set([1, 1, 1, 1], mi * 24 + q * 4); maA.needsUpdate = true; mi = (mi + 1) % MN; mg.attributes.position.needsUpdate = true; marks.visible = true; }
    lastMark[k] = now;
  }

  /* ---------- lamps: glows for every kind, and a painted headlight patch on the road ---------- */
  const glowTex = tex(canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.3, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), { repeat: false });
  const gp = new Float32Array(12), gc = new Float32Array(12), gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.BufferAttribute(gc, 3));
  const glows = new THREE.Points(gg, new THREE.PointsMaterial({ size: .55, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glows.frustumCulled = false; glows.visible = false; G.scene.add(glows);
  const LAMP = { bus: [[.82, .95, 4.76], [.92, 1.05, -4.77]], auto: [[.3, .66, 1.18], [.52, .75, -1.34]], jeep: [[.34, .84, 1.84], [.68, .89, -1.98]], hatch: [[.6, .7, 1.81], [.69, .8, -1.77]], saloon: [[.56, .74, 2.16], [.62, .77, -2.15]] };
  const BX = 6, BZ = 9, beamG = new THREE.PlaneGeometry(1, 1, BX, BZ), bp = beamG.attributes.position, buv = beamG.attributes.uv;
  const beam = new THREE.Mesh(beamG, new THREE.MeshBasicMaterial({ color: '#ffe6b0', transparent: true, opacity: .45, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, side: THREE.DoubleSide, map: tex(canvas(64, 128, g => { for (let y = 0; y < 128; y++) { const k = y / 127, a = Math.min(1, (1 - k) * 5) * k ** .7, q = g.createLinearGradient(0, 0, 64, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.5, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, y, 64, 1); } }), { repeat: false }) })); beam.frustumCulled = false; beam.visible = false; G.scene.add(beam);
  const lit = () => lightsOn ?? !!(G.state.night || G.state.rain);
  function lights() { lightsOn = !lit(); G.ui.toast('Headlights ' + (lightsOn ? 'on' : 'off')); }
  function lamps(v) {
    const on = lit(), Lp = LAMP[v.kind], car = v.m.userData.lamps; car?.(v.br, on);
    for (let i = 0; i < 4; i++) { const front = i < 2, q = Lp[front ? 0 : 1]; at.set(i % 2 ? q[0] : -q[0], q[1], q[2]).applyQuaternion(v.m.userData.body.quaternion).applyQuaternion(v.m.quaternion).add(v.m.position); at.toArray(gp, i * 3); const k = front ? (on ? (G.state.night ? .8 : .3) : 0) : v.br ? .9 : on && G.state.night ? .25 : 0; gc.set(front ? [k, k * .9, k * .65] : [k, k * .08, k * .04], i * 3); }
    gg.attributes.position.needsUpdate = gg.attributes.color.needsUpdate = true; glows.visible = v.br || on;
    beam.visible = on && G.state.night && G.quality !== 'low';
    if (beam.visible) { const sx = Math.sin(v.h), cz = Math.cos(v.h); for (let i = 0; i < bp.count; i++) { const u = buv.getX(i) - .5, k = buv.getY(i), d = Lp[0][2] + .2 + k * 17, w = u * (1.8 + k * 6), x = v.x + sx * d + cz * w, z = v.z + cz * d - sx * w; bp.setXYZ(i, x, G.heightAt(x, z) + .08, z); } bp.needsUpdate = true; }
  }

  /* ---------- cockpit ---------- */
  const std = (color, roughness = .6, metalness = .1) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const part = (p, g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o; };
  const cockpit = new THREE.Group(), dash = new THREE.Group(), column = new THREE.Group(), rim = new THREE.Group(), needles = [];
  const black = std('#151517', .55), chrome = std('#c9ced2', .2, .9);
  column.rotation.x = -.42; column.add(rim); cockpit.add(column, dash);
  part(rim, new THREE.TorusGeometry(.17, .022, 8, 28), black, 0, 0, 0); for (const r of [Math.PI / 2, -.5, .5 + Math.PI]) part(rim, new THREE.BoxGeometry(.17, .026, .02), black, Math.cos(r) * .085, Math.sin(r) * .085, 0, 0, 0, r); part(rim, new THREE.CylinderGeometry(.045, .045, .03, 14), chrome, 0, 0, -.005, Math.PI / 2);
  part(rim, new THREE.BoxGeometry(.03, .03, .012), std('#f2a93b', .5), 0, .17, -.022); fuse([rim]);
  part(dash, new THREE.BoxGeometry(1.2, .13, .2), std('#201d1b', .8), 0, 0, 0); part(dash, new THREE.BoxGeometry(1.2, .02, .06), chrome, 0, .07, -.07); fuse([dash]);
  const dials = new THREE.Mesh(new THREE.PlaneGeometry(.34, .17), new THREE.MeshBasicMaterial({ toneMapped: false, map: tex(canvas(256, 128, g => { for (const [cx, label, nums] of [[64, 'km/h', ['0', '', '40', '', '80']], [192, 'RPM', ['0', '2', '4', '6', '8']]]) { g.fillStyle = '#0c1013'; g.beginPath(); g.arc(cx, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#c9ced2'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#f6e7c8'; g.font = '700 14px Arial'; g.textAlign = 'center'; g.fillText(label, cx, 98); for (let i = 0; i <= 20; i++) { const a = (.75 + i / 20 * 1.5) * Math.PI, r = i % 5 ? 52 : 46; g.strokeStyle = i > 16 && cx > 99 ? '#ff5533' : '#f6e7c8'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * r, 64 + Math.sin(a) * r); g.lineTo(cx + Math.cos(a) * 58, 64 + Math.sin(a) * 58); g.stroke(); if (i % 5 === 0) g.fillText(nums[i / 5], cx + Math.cos(a) * 36, 69 + Math.sin(a) * 36); } } }), { repeat: false }) }));
  const gauges = new THREE.Group(); gauges.add(dials); gauges.rotation.order = 'YXZ'; gauges.rotation.set(.32, Math.PI, 0); cockpit.add(gauges);
  const ng = new THREE.BoxGeometry(.007, .068, .004).translate(0, .026, 0), nm = new THREE.MeshBasicMaterial({ color: '#ff5533' });
  for (const s of [-1, 1]) needles.push(part(gauges, ng, nm, s * .085, 0, .008));
  function fit(v) {
    const s = SPEC[v.kind].seat, { cy = 0, cz = 0 } = CAR[v.kind]; v.m.userData.body.add(cockpit); rim.visible = !v.m.userData.ownWheel; gauges.scale.setScalar(v.m.userData.ownWheel ? .72 : 1); column.position.set(s[0], s[1] + .9 + cy, s[2] + .5 + cz); dash.position.set(0, s[1] + .83, s[2] + .72); gauges.position.set(s[0], s[1] + (v.m.userData.ownWheel ? .95 : 1.02) + cy, s[2] + .62 + cz); dash.scale.x = v.kind === 'bus' ? 1.85 : v.kind === 'jeep' || v.kind === 'saloon' ? 1.2 : v.kind === 'auto' ? .8 : 1.08; rim.scale.setScalar(CAR[v.kind].rim || 1);
  }

  /* ---------- camera ---------- */
  const eye = new THREE.Vector3(), aim = new THREE.Vector3();
  const inside = () => !!ride && view === 3;
  const mine = () => !!ride;
  function headShow(on) { G.player.human.head?.scale.setScalar(on ? 1 : .001); }
  function cycle() { view = (view + 1) % 4; G.ui.toast(VIEWS[view]); headShow(view !== 3); return ride?.kind === 'bus' ? (view === 1 ? 19 : 12.5) : view === 1 ? 10 : 6; }
  function cam(camera, yaw, pitch) {
    if (!mine()) return;
    if (view < 2) return ride.kind === 'bus' && bus(camera);
    const v = ride, P = CAR[v.kind], s = SPEC[v.kind].seat, body = v.m.userData.body; body.updateWorldMatrix(true, false);
    if (view === 2) eye.set(...P.bonnet); else eye.set(s[0], s[1] + 1.27 + (P.high || 0), s[2] - .02);
    const look = wrap(yaw - v.h), y = view === 2 ? eye.y - .9 : eye.y - (v.kind === 'bus' ? 1.1 : 2.2) - (P.high || 0) * 7 - (pitch - .16) * 8;
    aim.set(eye.x + Math.sin(look) * 9, y, eye.z + Math.cos(look) * 9);
    body.localToWorld(eye); body.localToWorld(aim); camera.position.copy(eye); camera.lookAt(aim);
  }

  // the bus is long: when a wall pulls the chase camera in, lift it over the roof and keep it outside
  function bus(camera) {
    const v = ride, dx = camera.position.x - v.x, dz = camera.position.z - v.z, d = Math.hypot(dx, dz) || 1, min = 9.5;
    if (d >= min) return; const k = min / d; camera.position.set(v.x + dx * k, Math.max(camera.position.y, v.y + 4.2 + (min - d) * .5), v.z + dz * k); camera.lookAt(v.x, v.y + 2, v.z);
  }

  /* ---------- every frame while driving ---------- */
  const hands = [new THREE.Vector3(), new THREE.Vector3()], ray = new THREE.Vector3();
  function after(v, dt) {
    const m = v.m, U = m.userData, body = U.body, s = SPEC[v.kind], sp = Math.abs(v.speed);
    // body on springs: squat, dive and roll
    const k = Math.ceil(dt * 90), h = dt / k, roll = clamp(v.ay * .0046 * (s.lean || 1), -.085, .085), pit = clamp(-v.ax * .0058, -.06, .075);
    v.rl ??= 0; v.rv ??= 0; v.pt ??= 0; v.pv ??= 0;
    for (let i = 0; i < k; i++) { v.rv += ((roll - v.rl) * 90 - v.rv * 11) * h; v.rl += v.rv * h; v.pv += ((pit - v.pt) * 110 - v.pv * 12) * h; v.pt += v.pv * h; }
    if (sp > 3 && !v.air) for (let i = 0; i < 2; i++) { const o = (i ? -1 : 1) * s.r * .75, t = T.surface(v.x + Math.sin(v.h) * s.len * .35 + Math.cos(v.h) * o, v.z + Math.cos(v.h) * s.len * .35 - Math.sin(v.h) * o), k = i ? 'kR' : 'kL', hard = t === 'road' || t === 'paving'; if (v[k] !== undefined && v[k] !== hard) { v.rv += (i ? .3 : -.3) * Math.min(1, sp / 9); v.pv -= .22 * Math.min(1, sp / 9); } v[k] = hard; }
    body.rotation.x = v.pt; body.rotation.z = v.rl;
    // each wheel finds the ground on its own
    const hubs = U.hubs || (U.hubs = U.wheels.map(w => w[0].parent));
    for (let i = 0; i < hubs.length; i++) { const p = hubs[i].position, r = U.wheels[i][1]; ray.set(p.x, 0, p.z).applyQuaternion(m.quaternion).add(m.position); const d = v.air ? -.09 : clamp(G.heightAt(ray.x, ray.z) - ray.y, -.1, .12); p.y = damp(p.y, r + d, 22, dt); }
    U.sync?.();
    // tyres: marks, smoke, dust, spray and exhaust
    const sliding = !v.air && sp > 4 && (Math.abs(v.slip) > .13 || (v.br && sp > 7)), sx = Math.sin(v.h), cz = Math.cos(v.h), back = s.len * .46, side = s.r * .72, rain = G.state.rain;
    emit += dt; const tick = emit > .05; if (tick) emit = 0;
    for (let i = 0; i < 2; i++) {
      const o = i ? -side : side, x = v.x - sx * back + cz * o, z = v.z - cz * back - sx * o;
      if (sliding && v.surf !== 'grass') mark(i, x, z, v.h); else lastMark[i] = null;
      if (!tick || v.air) continue;
      const y = G.heightAt(x, z), dx = -sx * Math.sign(v.speed), dz = -cz * Math.sign(v.speed);
      if (rain && sp > 4) spawn(x, y + .15, z, dx * sp * .2 + (Math.random() - .5) * 2, 1 + Math.random() * sp * .12, dz * sp * .2 + (Math.random() - .5) * 2, '#cfdde6', .34, .25, .55, 2, 7);
      else if (v.surf !== 'road' && v.surf !== 'paving' && sp > 3 && (v.surf === 'dirt' || v.surf === 'grass' || sliding)) spawn(x, y + .12, z, dx * 1.5 + Math.random() - .5, .5 + Math.random() * .6, dz * 1.5 + Math.random() - .5, v.surf === 'grass' ? '#8d8a5c' : '#b9a081', .3, .35, .9, 2.6);
      else if (sliding) spawn(x, y + .15, z, dx + Math.random() - .5, .4 + Math.random() * .4, dz + Math.random() - .5, '#c9c9c9', .26, .35, .8, 2.8);
    }
    if (tick && v.thr > .1 && sp < 12 && Math.random() < .6) { const x = v.x - sx * (back + .7) + cz * -.4, z = v.z - cz * (back + .7) + sx * .4; spawn(x, v.y + .34, z, -sx * 1.3, .25, -cz * 1.3, '#9a9a9a', .22, .14, .7, 2.5); }
    lamps(v);
    // wheel, hands, needles
    const turn = v.steer * (G.isTouch && steerMode === 'wheel' && wheelEl?.held() ? 2.1 : 1.7);
    rim.rotation.z = -turn;
    needles[0].rotation.z = 2.36 - clamp(sp * 3.6 / 80) * 4.71; needles[1].rotation.z = 2.36 - (.12 + .78 * v.rev) * 4.71;
    const seat = s.seat, H = G.player.human;
    if (H.hands) { const t = clamp(turn, -.95, .95); for (let i = 0; i < 2; i++) { const a = (i ? Math.PI : 0) - t; const q = CAR[v.kind].rim || 1; hands[i].set(Math.cos(a) * .17 * q, .9 + (CAR[v.kind].cy || 0) + Math.sin(a) * .155 * q, .47 + (CAR[v.kind].cz || 0) - Math.sin(a) * .045); } H.hands(hands[0], hands[1]); }
    // sound
    const rev = .12 + .88 * v.rev;
    G.audio.engine(v.kind, clamp(sp / s.max), v.thr, rev); G.audio.squeal?.(sliding && v.surf !== 'grass' && v.surf !== 'dirt' ? clamp((Math.abs(v.slip) - .08) * 2.5 + (v.br ? .35 : 0)) * (rain ? .4 : 1) : 0);
    // speed on screen
    const kmh = Math.round(sp * 3.6); if (spdN._v !== kmh) { spdN._v = kmh; spdN.textContent = kmh; } const gear = v.speed < -.3 ? 'R' : sp < .3 ? 'N' : v.gear + 1; if (spdT._v !== gear) { spdT._v = gear; spdT.textContent = 'km/h · gear ' + gear; } revBar.style.transform = `scaleX(${rev.toFixed(2)})`;
    gauges.visible = view >= 2; dash.visible = gauges.visible && !U.ownWheel;
    if (cbs && steerMode === 'wheel') { if (!wheelEl.held()) wheelAng = damp(wheelAng, 0, 9, dt); wheelI.style.transform = `rotate(${wheelAng.toFixed(2)}rad)`; }
  }
  // things that outlive the ride: particles fade, the camera keeps its place
  function update(dt) {
    particles(dt);
    if (marks.visible && (fadeT += dt) > .5) { for (let q = 3; q < ma.length; q += 4) if (ma[q] > 0) ma[q] = Math.max(0, ma[q] - fadeT / 30); fadeT = 0; maA.needsUpdate = true; }
    const p = G.player.inside; marks.visible = !p && mp.length > 0;
    if (ride && p) { glows.visible = beam.visible = false; }
  }

  G.on('vehicle', d => {
    const was = ride; ride = d && SPEC[d.kind]?.car ? G.debug.ride : null;
    if (ride && view === 1) ctx.setDist(ride.kind === 'bus' ? 19 : 10);
    if (was && was !== ride) { const U = was.m.userData; U.lamps?.(false, false); for (let i = 0; i < (U.hubs?.length || 0); i++) U.hubs[i].position.y = U.wheels[i][1]; U.sync?.(); was.rl = was.rv = was.pt = was.pv = was.lat = was.w = was.ax = was.ay = 0; was._sp = undefined; G.audio.squeal?.(0); }
    headShow(!ride || view !== 3);
    if (!ride) { cockpit.removeFromParent(); glows.visible = beam.visible = false; lastMark[0] = lastMark[1] = null; } else fit(ride);
    spd.classList.toggle('hidden', !ride); layout();
  });

  return { step, after, spawn, update, cam, cycle, rows, lights, setSteer, get inside() { return inside(); }, get view() { return view; }, set view(v) { view = v; headShow(v !== 3); }, get steerMode() { return steerMode; }, pedal };
}
