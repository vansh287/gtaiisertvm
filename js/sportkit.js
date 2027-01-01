// What every sport shares: players, ball, camera, score strip, swipe / stick / keys, a seated crowd and saved bests.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { castActor } from './actors.js';
import { prefs } from './feel.js';

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], ease = k => k * k * (3 - 2 * k);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

const CSS = `.sk,.sk div{box-sizing:border-box}.sk{position:absolute;inset:0;pointer-events:none}.sk .sk-pad{position:absolute;inset:0;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;clip-path:polygon(0 calc(54px + var(--sat)),calc(236px + var(--sal)) calc(54px + var(--sat)),calc(236px + var(--sal)) 0,100% 0,100% 100%,0 100%)}body.fun-sport .topbtns .chip[aria-label='Open phone'],body.fun-sport .topbtns .chip[aria-label='Open map']{display:none}
.sk-top{position:absolute;left:50%;top:calc(8px + var(--sat));transform:translateX(-50%);display:flex;align-items:center;gap:12px;background:rgba(14,27,34,.92);border:1px solid rgba(242,169,59,.5);border-radius:10px;padding:6px 12px;font-size:13px;white-space:nowrap}.sk-top b{font-size:22px;line-height:1.1;color:#ffd98a}.sk-top small{display:block;font-size:11px;opacity:.85}.sk-top .fun-btn{padding:6px 10px;font-size:12px}
.sk-two{display:flex;flex-direction:column;align-items:center;gap:1px}.sk-two .fun-btn{padding:3px 9px}.sk-two small{font-size:10px;color:#9fd8ff}.sk-dots{display:flex;gap:4px}.sk-dots i{min-width:21px;height:21px;border-radius:11px;background:#24414d;font:700 11px/21px inherit;font-style:normal;text-align:center;padding:0 4px;color:#f6e7c8}.sk-dots i.g{background:#2f8f55}.sk-dots i.r{background:#b8382c}.sk-dots i.y{background:#d79a24;color:#1b1b1b}
.sk-big{position:absolute;left:50%;top:27%;transform:translate(-50%,-50%);font-weight:900;font-size:clamp(28px,8vmin,64px);color:#ffe2a0;text-shadow:0 3px 0 #0b1216,0 0 22px #000a;text-align:center;white-space:nowrap;animation:skpop .28s ease-out}.sk-big.bad{color:#ff9a86}@keyframes skpop{from{transform:translate(-50%,-50%) scale(1.5);opacity:0}}
.sk-tip{position:absolute;left:50%;bottom:calc(14px + var(--sab));transform:translateX(-50%);max-width:min(560px,60vw);background:rgba(14,27,34,.86);border-radius:9px;padding:6px 12px;font-size:13px;text-align:center}
.sk-btns{position:absolute;right:calc(14px + var(--sar));bottom:calc(14px + var(--sab));display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;max-width:min(330px,46vw)}.sk-btns .fun-btn{min-width:74px;min-height:46px}.sk-btns .fun-btn.main{background:#c8541d;border-color:#ffd98a;font-size:17px;min-width:112px;min-height:58px}.sk-btns .fun-btn.on{background:#2f8f55}.sk-btns .fun-btn.go{background:#2f8f55;animation:skgo .4s infinite alternate}@keyframes skgo{to{filter:brightness(1.35)}}
.sk-meter{position:absolute;left:50%;bottom:calc(58px + var(--sab));transform:translateX(-50%);width:min(320px,50vw);height:18px;border-radius:9px;background:#0b1216d8;border:2px solid #f6e7c8;overflow:hidden}.sk-meter u{position:absolute;top:0;bottom:0;background:#2f8f55}.sk-meter u+u{background:#8ff0b0}.sk-meter i{position:absolute;top:-2px;bottom:-2px;width:5px;margin-left:-2px;background:#fff;box-shadow:0 0 5px #000}
.sk-time{position:absolute;left:calc(22px + var(--sal));top:34%;width:124px;text-align:center;font:800 15px/1.2 inherit;text-shadow:0 1px 4px #000;pointer-events:none}.sk-time span{display:block;height:6px;border-radius:3px;margin-top:4px;background:linear-gradient(90deg,#e2553a 0 14%,#e8b13a 14% 36%,#4fd07c 36% 64%,#e8b13a 64% 86%,#e2553a 86%);position:relative}.sk-time i{position:absolute;top:-4px;width:4px;height:14px;margin-left:-2px;border-radius:2px;background:#fff;box-shadow:0 0 4px #000}
.sk-stick{position:absolute;left:calc(24px + var(--sal));bottom:calc(24px + var(--sab));width:118px;height:118px;border-radius:50%;background:#0e1b2288;border:2px solid #f6e7c855;pointer-events:auto;touch-action:none}.sk-stick i{position:absolute;left:50%;top:50%;width:50px;height:50px;margin:-25px;border-radius:50%;background:#f6e7c8cc}
body.fun-sport .touch,body.fun-sport .say-btn{display:none!important}body.fun-sport .toasts{top:calc(74px + var(--sat))}body.fun-sport .subtitle{bottom:calc(58px + var(--sab));top:auto}
@media (max-height:430px){.sk-top{padding:3px 10px;gap:9px}.sk-top b{font-size:18px}.sk-tip{font-size:12px;padding:4px 9px;max-width:44vw}.sk-meter{bottom:calc(46px + var(--sab))}body.fun-sport .subtitle{top:calc(62px + var(--sat));bottom:auto}body.fun-sport:not(.fun-bus) .subtitle{left:calc(10px + var(--sal));transform:none;max-width:27vw;text-align:left}}
@media (orientation:landscape) and (max-width:1000px){.sk-top{left:calc(316px + env(safe-area-inset-left,0px));transform:none}}
@media (orientation:portrait){.sk-big{top:43%}.sk-top{top:calc(56px + var(--sat));gap:8px;max-width:96vw}.sk-tip{bottom:auto;top:calc(116px + var(--sat));width:92vw;max-width:92vw}body.fun-sport .toasts{top:calc(172px + var(--sat))}body.fun-sport .subtitle{top:calc(222px + var(--sat));bottom:auto}.sk-btns{max-width:62vw}.sk-meter{bottom:calc(196px + var(--sab));width:70vw}.sk-dots i{min-width:18px;height:18px;line-height:18px}}`;
let styled = false;

export function createKit(F, id) {
  const { G, el, btn, show, txt } = F, P = G.player;
  if (!styled) { styled = true; document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS })); }

  /* ---------- screen ---------- */
  const root = el('div', 'sk off', F.hud), pad = el('div', 'sk-pad', root), top = el('div', 'sk-top', root), left = el('div', '', top), score = el('b', '', left), sub = el('small', '', left), dots = el('div', 'sk-dots', top);
  btn(top, 'Quit', () => G.fun.quit());
  const bigEl = el('div', 'sk-big off', root), tipEl = el('div', 'sk-tip off', root), btns = el('div', 'sk-btns', root);
  const timeEl = el('div', 'sk-time off', root), timeT = el('div', '', timeEl), timeI = el('i', '', el('span', '', timeEl));
  const bar = el('div', 'sk-meter off', root), z1 = el('u', '', bar), z2 = el('u', '', bar), needle = el('i', '', bar);
  let bigT = 0, timeS = 0, two = null, twoT = 0, twoD = null; const quitB = top.lastChild, tags = [];
  const K = {
    G, F, P, THREE, root, btns,
    // score strip: K.score('24/1', 'Need 7 from 4'), K.balls(['1','4','W']) with classes by content
    score(a, b) { txt(score, a); txt(sub, b || ''); },
    balls(list) { const key = list.join('|'); if (dots._k === key) return; dots._k = key; dots.textContent = ''; for (const t of list) el('i', /^[46]$|^G$|^✓$/.test(t) ? 'g' : /^W$|^✗$/.test(t) ? 'r' : t === '·' ? '' : 'y', dots, t); },
    big(t, bad, secs = 1.3) { bigEl.classList.toggle('bad', !!bad); bigEl.style.animation = 'none'; void bigEl.offsetWidth; bigEl.style.animation = ''; txt(bigEl, t); show(bigEl, true); bigT = secs; },
    tip(t) { txt(tipEl, t || ''); show(tipEl, !!t); },
    // a button at the lower right. cls 'main' for the big one
    button(text, fn, cls = '') { const b = btn(btns, text, fn, cls); return b; },
    // timing or power bar: K.meter(0..1, centre, half width) or K.meter(null) to hide
    meter(v, mid = .5, half = .12) { if (v == null) return show(bar, false); show(bar, true); z1.style.left = (mid - half * 2) * 100 + '%'; z1.style.width = half * 400 + '%'; z2.style.left = (mid - half) * 100 + '%'; z2.style.width = half * 200 + '%'; needle.style.left = clamp(v, 0, 1) * 100 + '%'; },
    best: { get(k = '') { try { return +localStorage.getItem('mm-sport-' + id + k) || 0; } catch { return 0; } }, set(v, k = '') { const b = this.get(k), up = v > b; if (up) try { localStorage.setItem('mm-sport-' + id + k, v); } catch { } return up; } },
  };

  /* ---------- hands on: swipe anywhere, stick on touch, keys on a laptop ---------- */
  // K.on.down(e) / move(d) / up(d): d = {x,y (0..1 of the screen), dx,dy,len (in short-side units), ms}
  K.on = {}; let g0 = null;
  const unit = () => Math.min(innerWidth, innerHeight), info = e => ({ x: e.clientX / innerWidth, y: e.clientY / innerHeight, dx: (e.clientX - g0.x) / unit(), dy: (e.clientY - g0.y) / unit(), len: Math.hypot(e.clientX - g0.x, e.clientY - g0.y) / unit(), ms: performance.now() - g0.t });
  pad.addEventListener('pointerdown', e => { e.preventDefault(); g0 = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; try { pad.setPointerCapture(e.pointerId); } catch { } K.on.down?.(info(e)); });
  // K.on.swipe(d) fires once, as soon as the finger has clearly set off; d.swiped on up tells a tap from a swipe
  pad.addEventListener('pointermove', e => { if (!g0 || e.pointerId !== g0.id) return; const d = info(e); if (!g0.s && K.on.swipe && d.len > .085) { g0.s = true; K.on.swipe(d); } d.swiped = g0.s; K.on.move?.(d); });
  for (const n of ['pointerup', 'pointercancel']) pad.addEventListener(n, e => { if (!g0 || e.pointerId !== g0.id) return; const d = info(e); if (n === 'pointerup' && !g0.s && K.on.swipe && d.len > .045) { g0.s = true; K.on.swipe(d); } d.swiped = g0.s; g0 = null; if (n === 'pointerup') K.on.up?.(d); });
  let stick = null; const st = { x: 0, y: 0 };
  K.stick = on => {
    if (!G.isTouch) return; if (!stick) {
      stick = el('div', 'sk-stick off', root); const nub = el('i', '', stick); let pid = null;
      const set = e => { const r = stick.getBoundingClientRect(), x = (e.clientX - r.x - r.width / 2) / (r.width / 2), y = (e.clientY - r.y - r.height / 2) / (r.height / 2), l = Math.max(1, Math.hypot(x, y)); st.x = x / l; st.y = -y / l; nub.style.transform = `translate(${st.x * 34}px,${-st.y * 34}px)`; }, off = () => { pid = null; st.x = st.y = 0; nub.style.transform = ''; };
      stick.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pid = e.pointerId; try { stick.setPointerCapture(pid); } catch { } set(e); }); stick.addEventListener('pointermove', e => { if (e.pointerId === pid) set(e); }); stick.addEventListener('pointerup', off); stick.addEventListener('pointercancel', off); stick._off = off;
    } show(stick, on); if (!on) stick._off();
  };
  const down = c => G.debug.keys.has(c);
  // x right, y up (away from the player), each -1..1
  K.move = () => ({ x: (down('KeyD') || down('ArrowRight') ? 1 : 0) - (down('KeyA') || down('ArrowLeft') ? 1 : 0) || st.x, y: (down('KeyW') || down('ArrowUp') ? 1 : 0) - (down('KeyS') || down('ArrowDown') ? 1 : 0) || st.y });
  K.held = down;

  /* ---------- people ---------- */
  const cast = {}, used = new Set();
  // a player by role ('student_m', 'student_f', 'prof_lemma', 'guard' ...). The same id and seed gives the same person back
  K.man = (role, seed = 1) => { const h = cast[role + seed] ??= castActor(role, seed); h.reset(); h.group.visible = true; h.group.userData.near = true; G.scene.add(h.group); used.add(h); return h; };
  K.put = (h, x, y, z, face) => { h.group.position.set(x, y, z); if (face !== undefined) h.group.rotation.set(0, face, 0); };
  K.face = (h, x, z, dt, rate = 10) => { const p = h.group.position, r = h.group.rotation; r.y += wrap(Math.atan2(x - p.x, z - p.z) - r.y) * Math.min(1, dt * rate); };
  // run or walk towards a point on the floor; returns the distance still to go. The caller sets the height
  K.go = (h, x, z, speed, dt, lookX, lookZ) => { const p = h.group.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), s = Math.min(d, speed * dt); if (d > .06) { p.x += dx / d * s; p.z += dz / d * s; } const back = lookX !== undefined; K.face(h, back ? lookX : x, back ? lookZ : z, d > .06 || back ? dt : 0, 12); const v = d > .06 ? s / dt : 0; h.setPose(v > 3.1 ? 'run' : v > .15 ? 'walk' : 'idle', v, dt); return Math.max(0, d - s); };
  K.me = P.human;
  // your own character is moved by the sport: keep the game's idea of where you are in step
  K.syncMe = () => { P.pos.copy(P.human.group.position); P.heading = P.human.group.rotation.y; P.speed = 0; };

  /* ---------- things ---------- */
  const things = new Set(); K.add = o => { things.add(o); G.scene.add(o); return o; };
  const toon = {}; K.mat = (c, rough = .7, o) => toon[c + rough] ??= new THREE.MeshStandardMaterial({ color: c, roughness: rough, ...o });
  K.sign = (w, h, draw, pw = 512) => { const c = document.createElement('canvas'); c.width = pw; c.height = Math.round(pw * h / w); draw(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, roughness: .75, side: THREE.DoubleSide }); };
  // a ball with a round shadow and a short trail; set b.p, call b.draw(floorY)
  K.ball = (r, color, geo) => {
    const N = 26, F = 6, m = K.add(new THREE.Mesh(geo || new THREE.SphereGeometry(r, 16, 12), color.isMaterial ? color : K.mat(color, .45))), sh = K.add(new THREE.Mesh(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .38, depthWrite: false }))), tr = K.add(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .13, depthWrite: false }), N)), M = new THREE.Matrix4(), old = Array.from({ length: F }, () => new THREE.Vector3(0, -99, 0)), q = new THREE.Vector3(); tr.frustumCulled = false; m.castShadow = true;
    const b = { mesh: m, p: new THREE.Vector3(), v: new THREE.Vector3(), r, on(v) { m.visible = sh.visible = tr.visible = v; for (const o of old) o.set(0, -99, 0); }, trail: true, spin: 0, hot: 0,
      // hot: a well struck ball leaves a golden streak for a while
      draw(floor, dt = .016) { m.position.copy(b.p); m.rotation.x += b.spin * dt; const k = Math.max(0, b.p.y - floor); sh.position.set(b.p.x, floor + .025, b.p.z); sh.scale.setScalar(r * (1.25 + Math.min(2.2, k * .14))); sh.material.opacity = .42 / (1 + k * .12); if (old[0].distanceToSquared(b.p) > 9) for (const o of old) o.copy(b.p); old.unshift(old.pop().copy(b.p)); tr.visible = b.trail && m.visible; b.hot = Math.max(0, b.hot - dt); tr.material.color.set(b.hot > 0 ? '#ffc23a' : '#ffffff'); tr.material.opacity = b.hot > 0 ? .3 : .13; for (let i = 0; i < N; i++) { const u = i / N, f = u * (F - 1), j = f | 0, s = r * (1 - u) * .95; q.lerpVectors(old[j], old[j + 1], f - j); tr.setMatrixAt(i, M.makeScale(s, s, s).setPosition(q)); } tr.instanceMatrix.needsUpdate = true; } };
    b.on(false); return b;
  };
  /* the timing cue: a ring that closes onto the spot where you will meet the ball. Press as the two rings touch.
     cue.at(x, y, z, seconds left until the right moment, good window); cue.off() */
  K.cue = (size = .16) => {
    const g = K.add(new THREE.Group()), mk = (a, b) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 36), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .9, depthTest: false, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 6; g.add(m); return m; }, still = mk(size * .86, size), run = mk(size * .93, size * 1.05); g.visible = false;
    return { off() { g.visible = false; }, at(x, y, z, left, win = .07) { g.visible = left < 1.1 && left > -.25; if (!g.visible) return; g.position.set(x, y, z); g.quaternion.copy(G.camera.quaternion); run.scale.setScalar(1 + Math.max(0, left) * 4.2); const c = Math.abs(left) < win ? '#46ff7a' : left < 0 ? '#ff6a4a' : '#ffd23a'; run.material.color.set(c); still.material.color.set(Math.abs(left) < win ? '#46ff7a' : '#ffffff'); run.material.opacity = clamp(1.3 - left, .25, .95); } };
  };
  // rows of cheap seated spectators: places = [[x, y, z, face], ...]; call crowd.cheer(secs) and crowd.update(dt)
  K.crowd = places => {
    const col = ['#c8432b', '#2d6cb5', '#e0a62c', '#3f8f5a', '#e9e6da', '#7a4a9a', '#1f3b57', '#d97b9a'], skin = ['#8d5a3b', '#a8734e', '#6f4630', '#b9835c'], bodyG = mergeGeometries([new THREE.CapsuleGeometry(.17, .34, 4, 10).translate(0, .48, 0), new THREE.CapsuleGeometry(.09, .3, 3, 8).rotateX(Math.PI / 2).translate(-.1, .2, .2), new THREE.CapsuleGeometry(.09, .3, 3, 8).rotateX(Math.PI / 2).translate(.1, .2, .2)]), headG = mergeGeometries([new THREE.SphereGeometry(.12, 12, 9).translate(0, .9, 0)]), hairG = new THREE.SphereGeometry(.128, 12, 7, 0, 6.3, 0, 1.7).translate(0, .92, -.012);
    const n = places.length, mk = g => { const m = K.add(new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .9 }), n)); m.frustumCulled = false; return m; }, A = [mk(bodyG), mk(headG), mk(hairG)], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), c = new THREE.Color(); let t = 0, up = 0, still = false;
    places.forEach((p, i) => { A[0].setColorAt(i, c.set(pick(col))); A[1].setColorAt(i, c.set(pick(skin))); A[2].setColorAt(i, c.set('#17110d')); });
    const o = { cheer(s = 1.6) { up = Math.max(up, s); }, show(v) { for (const m of A) m.visible = v; }, update(dt) { t += dt; up -= dt; if (up <= 0 && still) return; still = up <= 0; places.forEach((p, i) => { const j = up > 0 ? Math.abs(Math.sin(t * 8 + i * 1.7)) * .22 : 0; M.compose(V.set(p[0], p[1] + j, p[2]), Q.setFromAxisAngle(U, p[3] + (up > 0 ? Math.sin(t * 5 + i) * .12 : 0)), S); for (const m of A) m.setMatrixAt(i, M); }); for (const m of A) m.instanceMatrix.needsUpdate = true; } }; o.update(0); return o;
  };
  /* two hands on a bat, racket or paddle. grip = where the hands are, dir = where the blade points, both in the player's own space (x left, y up, z forward).
     tool: a mesh whose origin is the grip and whose blade runs down -y with its face along +z; roll turns the face */
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), dn = new THREE.Vector3(0, -1, 0), h1 = new THREE.Vector3(), h2 = new THREE.Vector3(), off2 = new THREE.Vector3();
  K.grip = (h, tool, grip, dir, roll = 0, two = true, other) => { if (tool.parent !== h.group) h.group.add(tool); dir.normalize(); tool.position.copy(grip); tool.quaternion.copy(qb.setFromUnitVectors(dn, dir)).multiply(qa.setFromAxisAngle(dn, roll)); h1.copy(grip).addScaledVector(dir, -.09); h2.copy(grip).addScaledVector(dir, .05); h.hands(two ? h1 : other || off2.set(.32, 1.02, .28), h2, 1); };

  /* ---------- camera ---------- */
  const at = new THREE.Vector3(), to = new THREE.Vector3(), wa = new THREE.Vector3(), wt = new THREE.Vector3(); let rate = 5, rateT = 8, fov = 55, snap = true, last = 0;
  // K.cam(x,y,z, tx,ty,tz, how fast, fov); K.cut() jumps there at once
  K.cam = (x, y, z, tx, ty, tz, r = 5, f = 55) => { wa.set(x, y, z); wt.set(tx, ty, tz); rate = r; rateT = r * 1.7; fov = f; };
  K.cut = () => { snap = true; };
  let fovN = 55; K.eye = cam => { const cut = snap, now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; if (snap) { at.copy(wa); to.copy(wt); snap = false; } else { at.lerp(wa, 1 - Math.exp(-rate * dt)); to.lerp(wt, 1 - Math.exp(-rateT * dt)); } const f = cam.aspect > 1 ? fov : Math.min(88, fov * 1.45); fovN = cut ? f : fovN + (f - fovN) * Math.min(1, dt * 6); if (cam.fov !== fovN) { cam.fov = fovN; cam.updateProjectionMatrix(); } cam.position.copy(at); cam.lookAt(to); if (kick > .01) { const s = kick * .05, t = now * .06; cam.position.x += Math.sin(t * 1.7) * s; cam.position.y += Math.cos(t * 2.3) * s; cam.rotateZ(Math.sin(t) * kick * .012); kick *= Math.exp(-9 * dt); } };

  /* ---------- the weight of a hit: the world holds its breath, the camera kicks, the phone buzzes ---------- */
  const calm = matchMedia('(prefers-reduced-motion: reduce)'); let kick = 0, slowTill = 0;
  K.hit = (k = .5, at) => { if (!calm.matches) { G.fight && (G.fight.stop = Math.max(G.fight.stop, .02 + .055 * Math.min(1.2, k))); if (prefs.shake) kick = Math.max(kick, k); } if (prefs.buzz && G.isTouch) try { navigator.vibrate?.(Math.round(8 + 26 * k)); } catch { } if (at && k > .6) G.fx?.puff(at.x, at.y - .08, at.z, 4, .3 * k); };
  K.slow = (k = .4, ms = 600) => { if (calm.matches || twoD?.alive) return; G.slow = k; slowTill = performance.now() + ms; };
  // how early (-) or late (+) you were, in seconds; win is what counts as perfect
  K.timing = (err, win = .045, wide = .2) => { const e = Math.abs(err), w = e <= win ? 'PERFECT' : e < win * 2.2 ? (err < 0 ? 'A bit early' : 'A bit late') : err < 0 ? 'EARLY' : 'LATE'; txt(timeT, w); timeEl.style.color = e <= win ? '#7dffa6' : e < win * 2.2 ? '#ffd98a' : '#ff9a86'; timeI.style.left = clamp(50 + err / wide * 50, 2, 98) + '%'; show(timeEl, true); timeS = .9; return w; };

  /* ---------- sounds and words ---------- */
  const A = G.audio; K.sound = { bat: k => A.bat?.(k), pock: k => A.pock?.(k), boot: k => A.boot?.(k), whistle: n => A.whistle?.(n), stumps: () => A.stumps?.(), cheer: () => A.crowd?.(), clap: () => A.clap?.(), good: k => A.chime?.(k), knock: k => A.knock?.(k) };
  const recent = {}; K.line = (key, pool) => { const r = recent[key] ??= []; let l = pool.filter(x => !r.includes(x)); if (!l.length) { r.length = 0; l = pool; } const v = pick(l); r.push(v); if (r.length > pool.length * .6) r.shift(); return v; };
  K.voice = (cast, name, key, pool) => { const l = K.line(key, pool), t = `${l.rom} \u2014 ${l.en}`; G.ui.subtitle(name, t, 2.6 + t.length * .02); A.say(cast, l); return l; };
  // money and mood at the end of a game, then the card
  K.finish = (title, text, money = 0, buttons) => { if (money) G.state.money += money; F.showCard(title, text + (money ? `\n\n+\u20b9${money}` : ''), buttons || [['Play again', F.again], ['Done', F.end]]); };

  /* ---------- a friend on the other side: a chat button and the state of the line in the score strip, names over heads ---------- */
  K.duel = d => { two?.remove(); two = null; twoD = d || null; if (!d) return; two = document.createElement('div'); two.className = 'sk-two'; btn(two, 'Chat', () => G.net.duel.chat()); el('small', '', two, ''); top.insertBefore(two, quitB); twoT = 0; };
  K.tag = (h, text, color = '#ffd27a', y = 1.98) => {
    const c = document.createElement('canvas'); c.width = 384; c.height = 72; const g = c.getContext('2d'); g.font = '800 40px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = Math.min(380, g.measureText(text).width + 36); g.fillStyle = 'rgba(14,27,34,.82)'; g.beginPath(); g.roundRect(192 - w / 2, 8, w, 56, 16); g.fill(); g.fillStyle = color; g.fillText(text, 192, 38, 356);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.renderOrder = 7; s.scale.set(.96, .18, 1); s.position.y = y; h.group.add(s); tags.push(s); return s;
  };
  K.untag = () => { for (const s of tags.splice(0)) { s.removeFromParent(); s.material.map.dispose(); s.material.dispose(); } };

  /* ---------- beginning and end ---------- */
  K.open = () => { show(root, true); K.cut(); K.tip(''); K.meter(null); K.balls([]); show(bigEl, false); show(timeEl, false); F.free(); for (const o of things) o.visible = true; document.body.classList.add('fun-sport'); };
  K.close = () => { K.duel(null); K.untag(); show(root, false); K.on = {}; g0 = null; if (stick) K.stick(false); for (const h of used) { h.reset(); G.scene.remove(h.group); } used.clear(); for (const o of things) o.visible = false; K.me.reset(); K.me.look?.(0); G.camera.fov = G.camera.aspect > 1 ? 60 : 74; G.camera.updateProjectionMatrix(); G.slow = 1; slowTill = kick = 0; document.body.classList.remove('fun-sport'); };
  K.tick = dt => { if (bigT > 0 && (bigT -= dt) <= 0) show(bigEl, false); if (timeS > 0 && (timeS -= dt) <= 0) show(timeEl, false); if (slowTill && performance.now() > slowTill) { slowTill = 0; G.slow = 1; } if (two && (twoT -= dt) <= 0) { twoT = .5; txt(two.lastChild, !twoD.alive ? '' : twoD.via === 'direct' ? `Direct ${Math.round(twoD.rtt() * 1000)} ms` : twoD.via === 'relay' ? `Relay ${Math.round(twoD.rtt() * 1000)} ms` : 'Waiting…'); two.style.display = twoD.alive ? '' : 'none'; } };
  return K;
}
