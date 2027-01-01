// The party set inside the Indoor Stadium: stage, LED screen, dance floor, lights, mirror ball, smoke and confetti.
// Positions are local to the hall. Everything hangs from one group, so it packs away in one go.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const FLOOR = { x: 8.2, z0: -8.7, z1: 7 };
const PAL = { dj: ['#ff9f1c', '#ff4d6d', '#2ec4b6', '#ffd60a', '#8ac926', '#b5179e'], club: ['#7b2cff', '#00e5ff', '#ff2bd6', '#2b5dff', '#00ffa3', '#ff3864'] };
const WORDS = {
  dj: [['HOSTEL FEST', 'attendance optional'], ['ATTENDANCE WILL', 'NOT BE TAKEN'], ['DHOL IS LIFE', 'viva is later'], ['MESS CLOSED?', 'WE DANCE'], ['DJ LEMMA', 'hence proved']],
  club: [['ATTENDANCE WILL', 'NOT BE TAKEN'], ['DJ LEMMA', 'Q.E.D.'], ['NO PROXY ON', 'THE DANCE FLOOR'], ['ASSIGNMENT DUE', 'TOMORROW, SADLY'], ['WARDEN IS', 'ASLEEP']]
};
const BANNERS = {
  dj: ['HOSTEL FEST: ATTENDANCE OPTIONAL', 'DHOL + DJ = NO SLEEP', 'MESS WALON KO BHI BULAO'],
  club: ['CLUB NIGHT  ·  DJ LEMMA', 'NO ID, NO ENTRY', 'NO PROXY DANCING']
};

export function createSet(G, low) {
  const g = new THREE.Group(); g.name = 'party';
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  const parts = [], neons = [];
  const paint = (geo, color) => { geo = geo.index ? geo.toNonIndexed() : geo; const c = new THREE.Color(color), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); geo.deleteAttribute('uv'); return geo; };
  const box = (list, w, h, d, x, y, z, c, ry = 0, rz = 0) => list.push(paint(new THREE.BoxGeometry(w, h, d).rotateZ(rz).rotateY(ry).translate(x, y, z), c));
  const cyl = (list, r0, r1, h, x, y, z, c, seg = 12) => list.push(paint(new THREE.CylinderGeometry(r0, r1, h, seg).translate(x, y, z), c));

  /* ---------- the fixed things: stage, desk, speakers, truss, stall, rope ---------- */
  box(parts, 13, .9, 4, 0, .45, -11.4, '#1c1a24'); box(parts, 13.1, .06, 4.1, 0, .9, -11.4, '#2d2a3a');
  box(parts, 2.9, 1, .8, 0, 1.4, -10.55, '#15131d'); box(parts, 3.1, .07, .95, 0, 1.93, -10.55, '#3a3650');
  for (const s of [-1, 1]) { cyl(parts, .3, .3, .06, s * .8, 1.99, -10.55, '#0b0b0f'); cyl(parts, .09, .09, .07, s * .8, 2, -10.55, '#d64550'); box(parts, .06, .03, .4, s * .58, 2.02, -10.55, '#c9c9d1', .5 * s); }
  box(parts, .55, .08, .34, 0, 2, -10.5, '#55506e'); box(parts, .5, .32, .03, .0, 2.16, -10.72, '#8f8ab0', 0, 0);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { box(parts, 1.25, .98, .9, s * 5.55, 1.4 + k, -9.95, k % 2 ? '#121118' : '#17161f'); box(parts, 1.27, .03, .92, s * 5.55, 1.9 + k, -9.95, '#3a3650'); }
  for (const s of [-1, 1]) { for (const dx of [-.16, .16]) box(parts, .07, 6.6, .07, s * 7.1 + dx, 3.3, -9.5, '#9aa0ac'); for (let y = .3; y < 6.4; y += .55) box(parts, .04, .62, .04, s * 7.1, y + .2, -9.5, '#787e8a', 0, y % 1.1 > .5 ? .5 : -.5); }
  for (const [z, y] of [[-9.5, 6.55], [1.5, 6.7]]) { for (const dy of [-.14, .14]) box(parts, 14.4, .06, .06, 0, y + dy, z, '#9aa0ac'); for (let x = -7; x < 7; x += .6) box(parts, .04, .42, .04, x + .3, y, z, '#787e8a', 0, x % 1.2 > .5 ? .7 : -.7); }
  for (const s of [-1, 1]) for (const x of [2, 5]) { cyl(parts, .17, .22, .3, s * x, 6.3, -9.45, '#22212b', 10); cyl(parts, .17, .22, .3, s * x, 6.45, 1.5, '#22212b', 10); }
  // the screen's frame
  for (const y of [1.45, 5.75]) box(parts, 10.35, .12, .16, 0, y, -13.32, '#0d0c12'); for (const s of [-1, 1]) box(parts, .12, 4.4, .16, s * 5.12, 3.6, -13.32, '#0d0c12');
  // the bar: nimbu paani, chai and cold coffee, nothing else
  box(parts, .7, 1.02, 2.6, -8.1, .51, 1.5, '#7a4a24'); box(parts, .86, .07, 2.76, -8.06, 1.06, 1.5, '#caa36a');
  for (const e of [-1, 1]) box(parts, .07, 2.6, .07, -8.4, 1.3, 1.5 + e * 1.35, '#c9cfc8'); box(parts, 1.15, .08, 3, -8.05, 2.62, 1.5, '#d64550');
  for (let i = 0; i < 4; i++) { cyl(parts, .11, .09, .34, -8.05, 1.27, .6 + i * .22, ['#c8e26a', '#c8e26a', '#b9773f', '#6b4428'][i], 10); }
  cyl(parts, .2, .2, .36, -8.1, 1.28, 2.3, '#c9ccd2', 14);
  // ID check
  for (const [x, z] of [[5.7, 5.2], [7.3, 5.2], [5.7, 6.6]]) { cyl(parts, .04, .04, 1, x, .5, z, '#c9a227', 8); cyl(parts, .16, .2, .05, x, .025, z, '#8d7420', 10); }
  box(parts, 1.6, .05, .05, 6.5, .92, 5.2, '#a1162c'); box(parts, .05, .05, 1.4, 5.7, .92, 5.9, '#a1162c');
  const fixed = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, emissive: '#ffffff', emissiveIntensity: .025 })); g.add(fixed);

  // glowing edges, all one mesh: their colour turns with the bar
  box(neons, 13.1, .07, .04, 0, .88, -9.37, '#ffffff'); box(neons, 13.1, .05, .04, 0, .06, -9.37, '#ffffff'); for (const s of [-1, 1]) { box(neons, .05, .9, .04, s * 6.53, .45, -9.37, '#ffffff'); box(neons, .07, 5.8, .05, s * 7.35, 3.3, -9.45, '#ffffff'); box(neons, .05, .06, 31, s * 8.93, .47, 0, '#ffffff'); }
  box(neons, 2.9, .05, .03, 0, 1.86, -10.14, '#ffffff'); box(neons, 2.9, .05, .03, 0, .96, -10.14, '#ffffff');
  const neonM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }); g.add(new THREE.Mesh(mergeGeometries(neons), neonM));

  /* ---------- words on cloth: one picture, cut into strips ---------- */
  const canvasTex = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return [c.getContext('2d'), t]; };
  const [bg, bt] = canvasTex(1024, 512);
  const strip = (w, h, x, y, z, i, ry = 0) => { const p = new THREE.PlaneGeometry(w, h), uv = p.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) * .25); return p.rotateY(ry).translate(x, y, z); };
  g.add(new THREE.Mesh(mergeGeometries([strip(5.6, .68, 0, .47, -9.36, 0), strip(3.6, .7, -6, 5.6, -9.38, 1), strip(3.6, .7, 6, 5.6, -9.38, 2), strip(2.8, .52, -7.72, 2.2, 1.5, 3, Math.PI / 2)]), new THREE.MeshBasicMaterial({ map: bt, side: THREE.DoubleSide, color: '#d8d8d8' })));
  function drawBanners(style) {
    const rows = [...BANNERS[style], 'NIMBU PAANI ₹10 · CHAI ₹12 · COLD COFFEE ₹30'], bgs = style === 'dj' ? ['#b8332c', '#1f5f99', '#1f7a4a', '#7a4a24'] : ['#140d2b', '#1a0f3d', '#2a0a33', '#231a12'];
    rows.forEach((t, i) => { bg.fillStyle = bgs[i]; bg.fillRect(0, i * 128, 1024, 128); bg.strokeStyle = style === 'dj' || i === 3 ? '#ffe2a0' : '#5ef2ff'; bg.lineWidth = 8; bg.strokeRect(10, i * 128 + 10, 1004, 108); bg.fillStyle = '#fff3d6'; bg.textAlign = 'center'; bg.textBaseline = 'middle'; let s = 74; do bg.font = `900 ${s -= 4}px system-ui, sans-serif`; while (bg.measureText(t).width > 950 && s > 20); bg.fillText(t, 512, i * 128 + 68); });
    bt.needsUpdate = true;
  }

  /* ---------- the big LED screen ---------- */
  const [sg, st] = canvasTex(480, 200);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(10.1, 4.18), new THREE.MeshBasicMaterial({ map: st, toneMapped: false, fog: false })); screen.position.set(0, 3.6, -13.3); g.add(screen);

  /* ---------- the floor that lights up ---------- */
  const NX = 11, NZ = 11, tiles = new THREE.InstancedMesh(new THREE.PlaneGeometry(.93, .93).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: .82, depthWrite: false }), NX * NZ);
  for (let i = 0; i < NX * NZ; i++) { tiles.setMatrixAt(i, M4.makeTranslation(i % NX - 5, .016, (i / NX | 0) - 8.6)); tiles.setColorAt(i, C.set('#222')); } tiles.frustumCulled = false; g.add(tiles);

  /* ---------- soft round picture for smoke, dots and shadows ---------- */
  const [rg, soft] = canvasTex(64, 64); { const q = rg.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.5, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); rg.fillStyle = q; rg.fillRect(0, 0, 64, 64); soft.needsUpdate = true; }

  /* ---------- moving beams ---------- */
  const BEAMS = [[-5, 6.2, -9.45], [-2, 6.2, -9.45], [2, 6.2, -9.45], [5, 6.2, -9.45], [-5, 6.35, 1.5], [-2, 6.35, 1.5], [2, 6.35, 1.5], [5, 6.35, 1.5]];
  const cone = new THREE.CylinderGeometry(.07, .95, 7, low ? 10 : 16, 1, true).translate(0, -3.5, 0); { const p = cone.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = Math.pow(1 + p.getY(i) / 7.2, 1.6) * .9 + .03; a[i * 3] = a[i * 3 + 1] = a[i * 3 + 2] = k; } cone.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
  const beams = new THREE.InstancedMesh(cone, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }), BEAMS.length);
  beams.frustumCulled = false; BEAMS.forEach((b, i) => { beams.setMatrixAt(i, M4.makeTranslation(...b)); beams.setColorAt(i, C.set('#fff')); }); g.add(beams);

  /* ---------- laser fans (club only) ---------- */
  const RAYS = 11, lp = new Float32Array(2 * RAYS * 6), lc = new Float32Array(2 * RAYS * 6), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
  const lasers = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); lasers.frustumCulled = false; g.add(lasers);

  /* ---------- mirror ball and its spots ---------- */
  const BALL = new THREE.Vector3(0, 5.2, -3.4);
  const ballG = new THREE.IcosahedronGeometry(.55, 2); { const n = ballG.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i += 3) { const k = .25 + Math.random() * .75; for (let j = 0; j < 3; j++) { a[(i + j) * 3] = k * .85; a[(i + j) * 3 + 1] = k * .9; a[(i + j) * 3 + 2] = k; } } ballG.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
  const ball = new THREE.Mesh(ballG, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); ball.position.copy(BALL); g.add(ball);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 1.6, 5), new THREE.MeshBasicMaterial({ color: '#555' })); rod.position.set(0, 6.5, -3.4); g.add(rod);
  const ND = low ? 110 : 200, dirs = new Float32Array(ND * 3);
  for (let i = 0; i < ND; i++) { const y = -.98 + 1.12 * (i + .5) / ND, r = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); }
  const dots = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: soft, transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }), ND); dots.frustumCulled = false; g.add(dots);

  /* ---------- speaker cones that thump ---------- */
  const woof = new THREE.InstancedMesh(mergeGeometries([paint(new THREE.RingGeometry(.2, .36, 16), '#55516e'), paint(new THREE.CircleGeometry(.2, 16), '#26242f'), paint(new THREE.CircleGeometry(.08, 10).translate(0, 0, .02), '#a7a2c4')]), new THREE.MeshBasicMaterial({ vertexColors: true }), 6);
  const woofAt = []; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) woofAt.push([s * 5.55, 1.4 + k, -9.49]); woof.frustumCulled = false; g.add(woof);

  /* ---------- string lights (hostel fest only) ---------- */
  const bulbs = [], wire = [];
  for (const z of [-7.5, -3, 1.5, 6]) { let prev = null; for (let i = 0; i <= 22; i++) { const u = i / 22, x = -9.2 + 18.4 * u, y = 5.3 - 1.1 * 4 * u * (1 - u), p = [x, y, z]; if (prev) wire.push(...prev, ...p); prev = p; if (i && i < 22) bulbs.push([x, y - .08, z]); } }
  const strings = new THREE.Group(); g.add(strings);
  const bm = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.085), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), bulbs.length);
  bulbs.forEach((b, i) => { bm.setMatrixAt(i, M4.makeTranslation(...b)); bm.setColorAt(i, C.set(['#ffd166', '#ff6b6b', '#7bf1a8', '#72ddf7'][i % 4])); }); bm.frustumCulled = false; strings.add(bm);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); strings.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#2a2a30' })));

  /* ---------- smoke and confetti ---------- */
  const NS = low ? 16 : 28, smoke = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: soft, transparent: true, opacity: .2, depthWrite: false, fog: false }), NS), sp = new Float32Array(NS * 7); smoke.frustumCulled = false; g.add(smoke); // x y z vx vy vz life
  const NC = low ? 220 : 420, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.1, .065), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), NC), cp = new Float32Array(NC * 8); // x y z vx vy vz angle spin
  for (let i = 0; i < NC; i++) conf.setColorAt(i, C.set(PAL.dj[i % 6])); conf.frustumCulled = false; g.add(conf);

  /* ---------- round shadows under the dancers, one draw for all ---------- */
  const blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(.8, .8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft, color: '#000', transparent: true, opacity: .55, depthWrite: false }), 34); blobs.frustumCulled = false; blobs.count = 0; g.add(blobs);
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  let style = 'dj', calm = false, ang = 0, lastTile = -1, scrT = 0, msg = null, msgT = 0, nConf = 0, confOn = false, smokeOn = false, t = 0;
  for (let i = 0; i < NS; i++) smoke.setMatrixAt(i, ZERO); for (let i = 0; i < NC; i++) conf.setMatrixAt(i, ZERO); smoke.visible = conf.visible = false;

  function setStyle(s, c) { style = s; calm = c; strings.visible = s === 'dj'; lasers.visible = s === 'club'; lastTile = -1; drawBanners(s); beams.material.opacity = s === 'club' ? .22 : .15; dots.material.opacity = s === 'club' ? .7 : .4; const p = PAL[s]; for (let i = 0; i < NC; i++) conf.setColorAt(i, C.set(p[i % 6])); conf.instanceColor.needsUpdate = true; }

  function burst(n = 1) {
    confOn = smokeOn = true; conf.visible = smoke.visible = true;
    for (let i = 0; i < NC * n; i++) { const k = (nConf++ % NC) * 8, s = i % 2 ? 1 : -1; cp[k] = s * (4 + Math.random()); cp[k + 1] = 1.1; cp[k + 2] = -9.1; cp[k + 3] = -s * (1 + Math.random() * 4); cp[k + 4] = 4 + Math.random() * 4.5; cp[k + 5] = 1 + Math.random() * 5.5; cp[k + 6] = Math.random() * 6; cp[k + 7] = 3 + Math.random() * 9; }
    for (let i = 0; i < NS; i++) { const k = i * 7, s = i % 2 ? 1 : -1; sp[k] = s * (6 - Math.random()); sp[k + 1] = .9; sp[k + 2] = -9 + Math.random(); sp[k + 3] = -s * (.4 + Math.random() * 1.6); sp[k + 4] = .25 + Math.random() * .8; sp[k + 5] = .3 + Math.random() * 1.2; sp[k + 6] = 2.6 + Math.random() * 1.6; }
  }
  const say = (a, b, secs = 4) => { msg = [a, b]; msgT = secs; scrT = 0; };

  function drawScreen(beat, hype, toDrop) {
    const bar = Math.floor(beat / 4), f = beat - Math.floor(beat), p = PAL[style], mode = calm ? 3 : Math.floor(bar / 8) % 4, kick = calm ? .3 : 1 - f;
    const h = p[Math.floor(bar / 2) % 6], h2 = p[(Math.floor(bar / 2) + 2) % 6];
    sg.globalAlpha = 1; sg.fillStyle = '#0a0716'; sg.fillRect(0, 0, 480, 200);
    if (mode === 0) for (let i = 0; i < 24; i++) { const v = (.25 + .75 * Math.abs(Math.sin(i * 1.7 + Math.floor(beat * 2) * 2.3))) * (.45 + .55 * kick) * (60 + 110 * hype); sg.fillStyle = p[i % 6]; sg.fillRect(i * 20 + 2, 200 - v, 16, v); }
    else if (mode === 1) for (let i = 0; i < 6; i++) { sg.strokeStyle = p[(i + bar) % 6]; sg.lineWidth = 9; sg.beginPath(); sg.arc(240, 100, ((i + f) % 6) * 45 + 10, 0, 7); sg.stroke(); }
    else if (mode === 2) for (let i = -2; i < 16; i++) { sg.fillStyle = i % 2 ? h : h2; sg.globalAlpha = .5; const x = i * 40 + (beat * 20) % 80; sg.beginPath(); sg.moveTo(x, 0); sg.lineTo(x + 30, 0); sg.lineTo(x - 50, 200); sg.lineTo(x - 80, 200); sg.fill(); }
    else { const q = sg.createLinearGradient(0, 0, 480, 200); q.addColorStop(0, h); q.addColorStop(1, h2); sg.globalAlpha = .45; sg.fillStyle = q; sg.fillRect(0, 0, 480, 200); }
    sg.globalAlpha = 1; sg.textAlign = 'center'; sg.textBaseline = 'middle';
    let lines = msg || (toDrop > 0 && toDrop <= 8 ? ['DROP IN', String(Math.ceil(toDrop))] : WORDS[style][Math.floor(bar / 4) % WORDS[style].length]);
    lines.forEach((t2, i) => { let s = i ? 44 : 60; do sg.font = `900 ${s -= 2}px system-ui, sans-serif`; while (sg.measureText(t2).width > 452 && s > 14); const y = 68 + i * 66; sg.lineWidth = 7; sg.strokeStyle = '#000c'; sg.strokeText(t2, 240, y); sg.fillStyle = i ? '#ffe27a' : '#fff'; sg.fillText(t2, 240, y); });
    // the scan lines of a cheap LED wall
    sg.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < 200; y += 5) sg.fillRect(0, y, 480, 2);
    st.needsUpdate = true;
  }

  // beat: where the song is. e: { hype 0..1, toDrop beats, cam }
  function frame(beat, dt, e) {
    t += dt; const p = PAL[style], f = beat - Math.floor(beat), bar = Math.floor(beat / 4), kick = Math.max(0, 1 - f * 2.2), hype = e.hype;
    if (msgT > 0 && (msgT -= dt) <= 0) msg = null;
    if ((scrT -= dt) <= 0) { scrT = low ? .09 : .055; drawScreen(beat, hype, e.toDrop); }
    neonM.color.set(p[(calm ? bar >> 1 : bar) % 6]);
    // floor: a new pattern on each beat (each bar when calm), never faster than that
    const step = calm ? bar : Math.floor(beat);
    if (step !== lastTile) { lastTile = step; const pat = Math.floor(bar / 4) % 4; for (let i = 0; i < NX * NZ; i++) { const x = i % NX, z = i / NX | 0; let on, c;
      if (pat === 0) { on = (x + z + step) % 2; c = (bar + (x > 5)) % 6; } else if (pat === 1) { const r = Math.max(Math.abs(x - 5), Math.abs(z - 5)); on = (r + 6 - step % 6) % 3 === 0; c = (r + bar) % 6; } else if (pat === 2) { on = (x + step) % 3 === 0; c = (x + bar) % 6; } else { const h = Math.sin(i * 91.7 + step * 47.3) * 999; on = h - Math.floor(h) > .55; c = (i + step) % 6; }
      tiles.setColorAt(i, C.set(on ? p[c] : style === 'dj' ? '#3a2a44' : '#120c2a').multiplyScalar(on ? (calm ? .45 : .8) : 1)); } tiles.instanceColor.needsUpdate = true; }
    const sp1 = calm ? .25 : .55 + hype * .5; ang += dt * sp1;
    BEAMS.forEach((b, i) => { const front = i < 4, s = i % 4 < 2 ? -1 : 1; E.set((front ? -.55 : .5) + Math.sin(ang * 1.3 + i) * .45, 0, Math.sin(ang + i * 1.9) * .6 * s); Q.setFromEuler(E); beams.setMatrixAt(i, M4.compose(V.fromArray(b), Q, S.setScalar(1))); beams.setColorAt(i, C.set(p[(i + (calm ? 0 : bar)) % 6])); });
    beams.instanceMatrix.needsUpdate = beams.instanceColor.needsUpdate = true;
    if (lasers.visible) { let k = 0; for (const s of [-1, 1]) for (let i = 0; i < RAYS; i++) { const u = (i / (RAYS - 1) - .5) * (1.5 + (calm ? 0 : .6 * Math.sin(ang * .9))), tilt = -.1 + Math.sin(ang * .7 + s) * .16; C.set(p[(s > 0 ? 1 : 4 + (bar >> 2)) % 6]).multiplyScalar(calm ? .35 : .45 + .35 * kick + .2 * hype);
      lp[k] = s * 4.6; lp[k + 1] = 5.95; lp[k + 2] = -13.1; lp[k + 3] = s * 4.6 + Math.sin(u + s * -.25 + Math.sin(ang * .5) * .3 * s) * 20; lp[k + 4] = 5.95 + Math.sin(tilt) * 20; lp[k + 5] = -13.1 + Math.cos(u) * 20; C.toArray(lc, k); C.multiplyScalar(.15).toArray(lc, k + 3); k += 6; } lg.attributes.position.needsUpdate = lg.attributes.color.needsUpdate = true; }
    // mirror ball: each spot is where its ray meets the floor, a wall or the screen end
    ball.rotation.y += dt * .5; const ca = Math.cos(ball.rotation.y), sa = Math.sin(ball.rotation.y);
    for (let i = 0; i < ND; i++) { const dx = dirs[i * 3] * ca + dirs[i * 3 + 2] * sa, dy = dirs[i * 3 + 1], dz = -dirs[i * 3] * sa + dirs[i * 3 + 2] * ca; let d = dy < -.01 ? (.03 - BALL.y) / dy : 1e9, face = 0; const tx = dx ? ((dx > 0 ? 8.85 : -8.85) - BALL.x) / dx : 1e9, tz = dz < -.01 ? (-13.25 - BALL.z) / dz : dz > .01 ? (19.8 - BALL.z) / dz : 1e9; if (tx < d) { d = tx; face = 1; } if (tz < d) { d = tz; face = 2; }
      V.set(BALL.x + dx * d, BALL.y + dy * d, BALL.z + dz * d); if (face === 0) Q.setFromAxisAngle(S.set(1, 0, 0), -Math.PI / 2); else if (face === 1) Q.setFromAxisAngle(UP, dx > 0 ? -Math.PI / 2 : Math.PI / 2); else Q.setFromAxisAngle(UP, dz < 0 ? 0 : Math.PI); const k = d > 22 ? 0 : .13 + d * .012; dots.setMatrixAt(i, M4.compose(V, Q, S.set(k, k, k))); } dots.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 6; i++) { const k = 1 + (calm ? .04 : .2 + hype * .12) * kick; woof.setMatrixAt(i, M4.compose(V.fromArray(woofAt[i]), Q.identity(), S.set(k, k, k))); } woof.instanceMatrix.needsUpdate = true;
    if (smokeOn) { let any = false; for (let i = 0; i < NS; i++) { const k = i * 7, life = sp[k + 6] -= dt; if (life <= 0) { smoke.setMatrixAt(i, ZERO); continue; } any = true; const d = Math.exp(-dt); sp[k] += sp[k + 3] * dt; sp[k + 1] += sp[k + 4] * dt; sp[k + 2] += sp[k + 5] * dt; sp[k + 3] *= d; sp[k + 5] *= d; const size = (4.4 - life) * .75 * Math.min(1, life); smoke.setMatrixAt(i, M4.compose(V.set(sp[k], sp[k + 1], sp[k + 2]), e.cam.quaternion, S.setScalar(size))); } smoke.instanceMatrix.needsUpdate = true; if (!any) smokeOn = smoke.visible = false; }
    if (confOn) { let any = false; for (let i = 0; i < NC; i++) { const k = i * 8; if (cp[k + 1] <= 0) { conf.setMatrixAt(i, ZERO); continue; } any = true; const d = Math.exp(-1.7 * dt); cp[k + 3] *= d; cp[k + 5] *= d; cp[k + 4] = Math.max(-1.1, cp[k + 4] - 7 * dt); cp[k + 6] += cp[k + 7] * dt; cp[k] += (cp[k + 3] + Math.sin(cp[k + 6] * .6) * .35) * dt; cp[k + 1] += cp[k + 4] * dt; cp[k + 2] += cp[k + 5] * dt; E.set(cp[k + 6], cp[k + 6] * .7, 0); conf.setMatrixAt(i, M4.compose(V.set(cp[k], cp[k + 1], cp[k + 2]), Q.setFromEuler(E), S.setScalar(1))); } conf.instanceMatrix.needsUpdate = true; if (!any) confOn = conf.visible = false; }
    return p;
  }

  return { g, frame, setStyle, burst, say, blobs, pal: () => PAL[style], get style() { return style; } };
}
