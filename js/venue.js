// Scenes: a sports ground dresses up for match day (flags, floodlights, pavilion, chai stall, a stray dog on the pitch),
// birds and butterflies over the campus, and a short fly-through the first time you play.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvas, tex } from './tex.js';

const FLAG = ['#e4572e', '#f2a93b', '#2e9e6b', '#3a6ea5', '#f4f1e4', '#c2447a'];
const BOARDS = ['HOWZAT? No idea.', 'Umpire is also the bowler\u2019s roommate', 'Attendance: 74.9%. Still not enough.', 'Maggi break at drinks', 'No third umpire. Only vibes.', 'Man of the match gets one chai'];

export function createVenue(G) {
  const scene = G.scene, R = Math.random, uT = { value: 0 }, LO = G.quality === 'low';
  const paint = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const box = (w, h, d, c, x, y, z, ry = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z), c);
  const pole = (r, h, c, x, y, z) => paint(new THREE.CylinderGeometry(r * .7, r, h, 6).translate(x, y + h / 2, z), c);
  const tri = (a, b, c, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); g.computeVertexNormals(); return paint(g, col); };
  const solid = LO ? new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide }), lit = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const glowT = tex(canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 1, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,230,180,.55)'); q.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), { repeat: false });

  const washT = tex(canvas(128, 128, g => { const q = g.createRadialGradient(64, 64, 8, 64, 64, 64); q.addColorStop(0, '#6a6a60'); q.addColorStop(.6, '#4a4a44'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }), { repeat: false });

  /* ---------- one ground, dressed: one mesh of things, one of lamps, one of boards, one of glows ---------- */
  // half sizes hw, hd of the playing area round (cx, cz)
  function dress(cx, cz, hw, hd, round) {
    const S = [], L = [], glow = [], gy = (x, z) => G.heightAt(x, z), big = hw > 20;
    const ring = (k, n) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; if (round) return [cx + Math.sin(a) * (hw + k), cz + Math.cos(a) * (hd + k)]; const u = i / n * 4, f = u % 1, s = u | 0, w = hw + k, d = hd + k; return s === 0 ? [cx - w + 2 * w * f, cz - d] : s === 1 ? [cx + w, cz - d + 2 * d * f] : s === 2 ? [cx + w - 2 * w * f, cz + d] : [cx - w, cz + d - 2 * d * f]; });
    // bunting right round, on thin poles
    const posts = ring(big ? 7.5 : 2.6, big ? 32 : 16), top = big ? 3.4 : 2.9;
    posts.forEach(([x, z], i) => {
      const y = gy(x, z); S.push(pole(.06, top + .1, '#d8d4c4', x, y, z)); const [u, w] = posts[(i + 1) % posts.length], v = gy(u, w), len = Math.hypot(u - x, w - z), n = Math.max(2, len / (LO ? 1.35 : .75) | 0);
      const at = t => [x + (u - x) * t, y + top + (v - y) * t - Math.sin(t * Math.PI) * .35, z + (w - z) * t];
      for (let k = 0; k < n; k++) { const a = at((k + .1) / n), b = at((k + .85) / n), m = at((k + .48) / n); S.push(tri(a, b, [m[0], m[1] - .42, m[2]], FLAG[(i * 7 + k) % FLAG.length])); }
      if (i % 2 === 0) for (let k = 1; k < 4; k++) { const p = at(k / 4); L.push(paint(new THREE.SphereGeometry(.07, 6, 4).translate(p[0], p[1] - .04, p[2]), ['#ffe9a8', '#ff9d7a', '#a8e0ff'][k % 3])); glow.push(p[0], p[1] - .04, p[2]); }
    });
    // floodlight towers at the corners
    const fh = big ? 15 : 8, heads = [];
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const x = cx + sx * (hw * (round ? .72 : 1) + (big ? 10 : 3.6)), z = cz + sz * (hd * (round ? .72 : 1) + (big ? 10 : 3.6)), y = gy(x, z), ry = Math.atan2(cx - x, cz - z);
      S.push(pole(.22, fh, '#8b949a', x, y, z), box(2.2, 1.1, .18, '#3a4248', x, y + fh + .35, z, ry));
      for (let i = 0; i < 8; i++) { const lx = (i % 4 - 1.5) * .48, ly = (i / 4 | 0) * .42 - .2, px = x + Math.cos(ry) * lx + Math.sin(ry) * .14, pz = z - Math.sin(ry) * lx + Math.cos(ry) * .14; L.push(box(.34, .3, .06, '#fff7dd', px, y + fh + .35 + ly, pz, ry)); }
      heads.push(x, y + fh + .35, z);
      G.physics.circle(x, z, .25);
    }
    // pavilion: a striped tent with benches, and a chai stall beside it
    const px = cx - hw - (big ? 13 : 7), pz = cz, py = gy(px, pz), span = big ? 12 : 6;
    for (const a of [-1, 1]) for (const b of [-1, 1]) S.push(pole(.08, 2.7, '#d8d4c4', px + a * 2, py, pz + b * span / 2));
    const n = big ? 8 : 4; for (let i = 0; i < n; i++) { const z0 = pz - span / 2 - .3 + (span + .6) * i / n, z1 = z0 + (span + .6) / n, c = i % 2 ? '#f4f1e4' : '#d4452f'; for (const a of [-1, 1]) { const e = [px + a * 2.4, py + 2.65, z0], f = [px + a * 2.4, py + 2.65, z1], g = [px, py + 3.7, z0], h = [px, py + 3.7, z1]; S.push(tri(e, f, g, c), tri(f, h, g, c), tri(e, [px + a * 2.4, py + 2.35, (z0 + z1) / 2], f, c)); } }
    for (let i = 0; i < 3; i++) { const z = pz + (i - 1) * span * .3; S.push(box(.5, .08, span * .24, '#8a5a2b', px + 1.2, py + .45, z), box(.1, .45, span * .24, '#2b2f33', px + 1.2, py + .22, z), box(.55, .35, .45, '#2d6cb5', px - .6, py + .18, z + .4)); }
    const tx = px, tz = pz + span / 2 + 3.2, ty = gy(tx, tz);
    S.push(box(1.1, .95, 2.2, '#2e7d5b', tx, ty + .48, tz), box(1.25, .08, 2.35, '#c9ccc8', tx, ty + 1, tz), pole(.17, .3, '#b9bec2', tx, ty + 1.03, tz - .6), pole(.05, .16, '#b9bec2', tx + .1, ty + 1.3, tz - .6));
    for (let i = 0; i < 6; i++) S.push(pole(.045, .12, '#e8c47a', tx + .3, ty + 1.04, tz - .1 + i * .17));
    for (const a of [-1.15, 1.15]) S.push(pole(.05, 2.4, '#5b4a32', tx - .4, ty, tz + a));
    S.push(box(1.5, .07, 2.7, '#f2a93b', tx - .05, ty + 2.42, tz));
    G.physics.circle(tx, tz, .9);
    // cycles left leaning beside the tent
    for (let i = 0; i < 4; i++) { const x = px - 1.5 + i * .55, z = pz - span / 2 - 2.4, y = gy(x, z); for (const k of [-.5, .5]) S.push(paint(new THREE.TorusGeometry(.3, .035, 5, 14).rotateY(Math.PI / 2).translate(x, y + .34, z + k), '#17191c')); S.push(box(.04, .04, .8, FLAG[i], x, y + .6, z), box(.04, .45, .04, FLAG[i], x, y + .5, z - .22), box(.4, .04, .04, '#2b2f33', x, y + .92, z + .42), box(.04, .45, .04, FLAG[i], x, y + .7, z + .42)); }
    // boards with lines nobody approved, facing the middle
    const bw = big ? 5.6 : 3.2, bh = bw / 5.6, boards = [], tx2 = tex(canvas(512, 608, g => { g.fillStyle = '#fff'; g.fillRect(0, 576, 512, 32); BOARDS.forEach((s, i) => { g.fillStyle = ['#12303a', '#7c1f1f', '#1f5c40', '#5b3a86', '#8a5a10', '#1c4a86'][i]; g.fillRect(0, i * 96, 512, 96); g.strokeStyle = '#f6e7c8'; g.lineWidth = 4; g.strokeRect(6, i * 96 + 6, 500, 84); g.fillStyle = '#fff3d6'; let f = 40; do g.font = `800 ${f--}px Arial`; while (g.measureText(s).width > 476); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 256, i * 96 + 50); }); }), { repeat: false });
    [[cx + hw + (big ? 9 : 3.4), cz - hd * .45], [cx + hw + (big ? 9 : 3.4), cz + hd * .45], [cx - hw * .6, cz + hd + (big ? 9.5 : 3.4)], [cx + hw * .6, cz + hd + (big ? 9.5 : 3.4)], [cx - hw * .6, cz - hd - (big ? 9.5 : 3.4)], [cx + hw * .6, cz - hd - (big ? 9.5 : 3.4)]].forEach(([x, z], i) => {
      const y = gy(x, z), g = new THREE.PlaneGeometry(bw, bh), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setY(k, (32 + (5 - i + uv.getY(k)) * 96) / 608); g.rotateY(Math.atan2(cx - x, cz - z)).translate(x, y + 1.5 + bh / 2, z); boards.push(g); S.push(pole(.07, 1.5 + bh / 2, '#5b6368', x, y, z));
    });
    const g = new THREE.Group(), mesh = (geos, m) => { const o = new THREE.Mesh(mergeGeometries(geos), m); g.add(o); return o; };
    if (LO) {
      const plain = g => g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2).fill(8 / 608), 2));
      const all = S.concat(L).map(g => (plain(g), g)).concat(boards.map(b => { const n = b.toNonIndexed(); n.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 3).fill(.9), 3)); return n; }));
      mesh(all, new THREE.MeshLambertMaterial({ map: tx2, vertexColors: true, side: THREE.DoubleSide }));
    } else { mesh(S, solid).receiveShadow = true; mesh(L, lit); mesh(boards, new THREE.MeshBasicMaterial({ map: tx2, side: THREE.DoubleSide, color: '#e8e4da' })); }
    const cloud = (p, size) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const o = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowT, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .9, fog: false })); g.add(o); return o; };
    g.userData.night = [cloud(glow, .9), cloud(heads, big ? 11 : 6)];
    // the floodlights' wash on the grass: no real light, just brightness laid over the ground
    { const n = 24, w = (hw + 12) * 2, d = (hd + 12) * 2, geo = new THREE.PlaneGeometry(w, d, n, n).rotateX(-Math.PI / 2).translate(cx, 0, cz), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, gy(p.getX(i), p.getZ(i)) + .16);
      const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: washT, color: '#7f8f80', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -40 })); o.renderOrder = 1; g.add(o); g.userData.night.push(o); }
    // steam off the chai
    const st = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 14 }, (_, i) => [tx + .1, ty + 1.45, tz - .6]).flat(), 3)), new THREE.PointsMaterial({ map: glowT, color: '#dfe6e8', size: .35, transparent: true, opacity: .35, depthWrite: false })); if (!LO) g.add(st);
    st.onBeforeRender = () => { const p = st.geometry.attributes.position; for (let i = 0; i < 14; i++) { const k = (uT.value * .45 + i / 14) % 1; p.setXYZ(i, tx + .1 + Math.sin(k * 7 + i) * .12 * k, ty + 1.45 + k * 1.2, tz - .6 + Math.cos(k * 5 + i) * .1 * k); } p.needsUpdate = true; };
    g.userData.field = { cx, cz, hw, hd }; scene.add(g); return g;
  }

  /* ---------- the pitch invader ---------- */
  const dog = (() => {
    const S = [box(.26, .28, .62, '#b98a54', 0, .42, 0), box(.22, .22, .24, '#b98a54', 0, .62, .38), box(.11, .09, .14, '#8a6238', 0, .58, .55), box(.05, .12, .05, '#6e4c2b', -.08, .77, .36), box(.05, .12, .05, '#6e4c2b', .08, .77, .36), box(.05, .3, .05, '#b98a54', 0, .68, -.36), box(.03, .03, .02, '#16110c', -.06, .66, .5), box(.03, .03, .02, '#16110c', .06, .66, .5)];
    const g = new THREE.Group(); if (LO) for (const x of [-.09, .09]) for (const z of [.22, -.22]) S.push(box(.07, .32, .07, '#8a6238', x, .16, z)); g.add(new THREE.Mesh(mergeGeometries(S), solid));
    const legG = box(.07, .32, .07, '#8a6238', 0, -.16, 0), legs = (LO ? [] : [[-.09, .22], [.09, .22], [-.09, -.22], [.09, -.22]]).map(([x, z]) => { const m = new THREE.Mesh(legG, solid); m.position.set(x, .32, z); g.add(m); return m; });
    g.visible = false; scene.add(g); return { g, legs, t: 14, run: null };
  })();
  function invade(dt, F) {
    const D = dog; if (!D.run) { if ((D.t -= dt) > 0) return; const a = R() * 6.28, r = Math.max(F.hw, F.hd) + 4; D.run = { a, u: 0, x0: F.cx + Math.sin(a) * r, z0: F.cz + Math.cos(a) * r, x1: F.cx - Math.sin(a + .9) * r, z1: F.cz - Math.cos(a + .9) * r, len: r * 1.9 }; D.g.visible = true; G.ui.toast('Pitch invader: one stray dog, zero tickets.'); G.audio.meme?.('laugh', { chance: .5 }); }
    const q = D.run; q.u += dt * 7 / q.len; const x = q.x0 + (q.x1 - q.x0) * q.u, z = q.z0 + (q.z1 - q.z0) * q.u + Math.sin(q.u * 9) * 2.5, h = Math.atan2(x - D.g.position.x, z - D.g.position.z);
    D.g.position.set(x, G.heightAt(x, z) + Math.abs(Math.sin(uT.value * 11)) * .07, z); D.g.rotation.y = h; D.legs.forEach((l, i) => l.rotation.x = Math.sin(uT.value * 22 + (i === 1 || i === 2 ? Math.PI : 0)) * .8);
    if (q.u >= 1) { D.run = null; D.g.visible = false; D.t = 30 + R() * 30; }
  }

  const court = n => { const p = G.data.pitches.find(q => q.n === n); if (!p) return null; const P = p.p.slice(0, 4), cx = P.reduce((a, q) => a + q[0], 0) / 4, cz = P.reduce((a, q) => a + q[1], 0) / 4, r = Math.max(...P.map(q => Math.hypot(q[0] - cx, q[1] - cz))); return [cx, cz, r * .8, r * .8, false]; };
  const GROUND = { cricket: () => [-617, -632, 41, 41, true], penalty: () => court('Futsal Court'), kabaddi: () => court('Kabaddi Court') }, built = {};

  /* ---------- birds at dawn and dusk, butterflies by day: moved wholly on the graphics card ---------- */
  function flock(n, geo, frag, vert) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(geo, 3)); const s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = R(); g.setAttribute('s', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: uT, c: { value: new THREE.Vector3() } }, side: THREE.DoubleSide, vertexShader: 'attribute vec4 s; uniform float t; uniform vec3 c; varying vec4 v;\n' + vert, fragmentShader: 'varying vec4 v; void main(){ ' + frag + ' }' })); m.frustumCulled = false; m.visible = false; scene.add(m); return m;
  }
  const birds = flock(16, [0, 0, .25, -.9, 0, -.15, 0, 0, -.2, 0, 0, .25, .9, 0, -.15, 0, 0, -.2], 'gl_FragColor=vec4(.09,.09,.11,1.);',
    'void main(){ v=s; float a=t*.07+s.x*.9, r=55.+s.y*25.; vec3 q=position; q.y+=abs(q.x)*sin(t*7.+s.z*20.)*.55; float h=a+1.57; q.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xz; vec3 o=c+vec3(cos(a)*r+s.z*9.,32.+s.w*7.,sin(a)*r+s.x*9.); gl_Position=projectionMatrix*viewMatrix*vec4(o+q*.8,1.); }');
  const moths = flock(14, [0, 0, 0, -.09, 0, .06, -.07, 0, -.06, 0, 0, 0, .09, 0, .06, .07, 0, -.06], 'vec3 k=v.x<.33?vec3(.95,.72,.1):v.x<.66?vec3(.95,.95,.9):vec3(.2,.55,.9); gl_FragColor=vec4(k,1.);',
    'void main(){ v=s; float w=t*(.25+s.y*.2)+s.x*40.; vec3 o=vec3(mod(s.z*28.-c.x+14.,28.)-14.+c.x, c.y, mod(s.w*28.-c.z+14.,28.)-14.+c.z); o+=vec3(sin(w)*1.6+sin(w*3.1)*.4, .6+s.y*.9+sin(w*5.)*.18, cos(w*.8)*1.6); vec3 q=position; q.y+=abs(q.x)*sin(t*22.+s.y*30.)*1.4; float a=w; q.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xz; gl_Position=projectionMatrix*viewMatrix*vec4(o+q,1.); }');

  /* ---------- the first look round ---------- */
  let intro = null;
  function flyThrough() {
    const P = G.player.pos, h = G.player.heading, Y = (x, z, up) => new THREE.Vector3(x, G.terrain.heightAt(x, z) + up, z), at = id => G.places[id] || G.places.anamudi, lhc = at('lhc'), lib = at('library'), dam = at('dam'), hos = at('anamudi');
    const eye = new THREE.CatmullRomCurve3([Y(dam.x - 40, dam.z + 90, 85), Y(hos.x + 100, hos.z + 60, 78), Y(lib.x + 60, lib.z + 40, 70), Y(lhc.x + 60, lhc.z + 75, 55), Y(hos.x + 60, hos.z + 60, 42), Y(P.x - Math.sin(h) * 5, P.z - Math.cos(h) * 5, 2.6)]);
    const see = new THREE.CatmullRomCurve3([Y(dam.x, dam.z - 60, 0), Y(hos.x, hos.z, 8), Y(lib.x, lib.z, 8), Y(lhc.x, lhc.z, 8), Y(hos.x, hos.z, 4), Y(P.x, P.z, 1.5)]);
    const el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:60;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;color:#f6e7c8;text-align:center;font-weight:800';
    el.innerHTML = '<div style="background:#0b1216;padding:calc(10px + var(--sat,0px)) 12px 10px;font-size:clamp(15px,4vmin,26px)"></div><div style="background:#0b1216;padding:12px;font-size:14px">Tap or press any key to skip</div>';
    document.body.appendChild(el); document.body.classList.add('intro');
    const stop = e => { e?.stopPropagation(); e?.preventDefault?.(); el.remove(); removeEventListener('keydown', stop, true); document.body.classList.remove('intro'); intro = null; };
    el.addEventListener('pointerdown', stop); setTimeout(() => intro && addEventListener('keydown', stop, true), 400);
    intro = { t: 0, eye, see, el, stop, say: el.firstChild, line: '' };
  }
  const LINES = ['IISER Thiruvananthapuram. Unofficially.', 'Hills, hostels and one very serious reservoir.', 'Classes start at 8:30. Allegedly.', 'Your room is here. Your attendance is not.'];
  const look = new THREE.Vector3();
  function eye(camera) {
    if (!intro) return; const k = Math.min(1, intro.t / 11), u = k * k * (3 - 2 * k) * .35 + k * .65;
    camera.position.copy(intro.eye.getPoint(u)); camera.position.y = Math.max(camera.position.y, G.terrain.heightAt(camera.position.x, camera.position.z) + 2.4); camera.lookAt(intro.see.getPoint(u, look)); camera.updateMatrixWorld();
  }

  let asked = false;
  function update(dt) {
    uT.value = (uT.value + dt) % 1000;
    if (!asked && G.ui.playing) {
      asked = true; const q = location.search; let seen = false; try { seen = localStorage.getItem('mm-intro') === '1'; localStorage.setItem('mm-intro', '1'); } catch { }
      if (/[?&]intro\b/.test(q) || (!seen && !/HeadlessChrome/.test(navigator.userAgent) && !/[?&](join|duel|room)=/.test(q))) flyThrough();
    }
    if (intro) { intro.t += dt; const s = LINES[Math.min(3, intro.t / 2.8 | 0)]; if (s !== intro.line) intro.say.textContent = intro.line = s; if (intro.t > 11 || G.fun?.active || G.missions?.current) intro.stop(); }
    const out = !G.player.inside, h = G.state.clock / 60, night = !!G.state.night || h >= 18.5 || h < 6.2, id = G.fun?.current, now = out && GROUND[id] ? id : null;
    for (const k in built) built[k].visible = k === now;
    if (now && !built[now]) { const a = GROUND[now](); if (a) built[now] = dress(...a); }
    if (now && built[now]) { for (const o of built[now].userData.night) o.visible = night; invade(dt, built[now].userData.field); } else if (dog.run || dog.g.visible) { dog.run = null; dog.g.visible = false; dog.t = 14; }
    const calm = out && !G.state.rain && !night;
    birds.visible = calm && (h >= 16.2 || h < 9); if (birds.visible) birds.material.uniforms.c.value.set(G.player.pos.x, G.player.pos.y, G.player.pos.z);
    moths.visible = calm && !G.fun?.active && G.terrain.surface(G.player.pos.x, G.player.pos.z) === 'grass'; if (moths.visible) moths.material.uniforms.c.value.set(G.player.pos.x, G.player.pos.y, G.player.pos.z);
  }
  return { update, eye, fly: flyThrough, dog, get intro() { return !!intro; } };
}
