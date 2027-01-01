// Small things that make the campus feel awake: drifting cloud shadows, eyes adjusting indoors, shadows under vehicles,
// high fives, people who wave, fireflies, and the quick starts on the title screen.
import * as THREE from 'three';
export function createAlive(G) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, { scene, renderer } = G, P = G.player;
  const rnd = (a, b) => a + Math.random() * (b - a), pickOne = a => a[Math.random() * a.length | 0];
  let time = 0, eye = 0, lit = 1, adapt = 1;
  // eyes adjust on the way in and out
  const adjust = k => { if (calm) return; lit = renderer.toneMappingExposure; adapt = k; eye = 1; };
  G.on('enter', () => adjust(.6)); G.on('exit', () => adjust(1.45));
  // ---- soft contact shadows under everything with wheels, one draw
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; { const g = cv.getContext('2d'); g.shadowColor = 'rgba(0,0,0,.72)'; g.shadowBlur = 16; g.shadowOffsetX = 100; g.fillStyle = '#000'; g.fillRect(-88, 12, 40, 40); }
  const MAX = 24, under = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), MAX);
  under.frustumCulled = false; under.renderOrder = 1; under.count = 0; scene.add(under);
  const SIZE = { cycle: [.8, 1.9], scooter: [1.1, 2.1], bike: [1.1, 2.4], auto: [2, 3.3], jeep: [2.6, 4.6], bus: [3.6, 11] }, M = new THREE.Matrix4(), pos = new THREE.Vector3(), sc = new THREE.Vector3(); let bus = null, n = 0;
  function shadowOf(m, kind) {
    const s = SIZE[kind]; if (!s || !m.visible || n >= MAX || Math.abs(m.position.x - G.camera.position.x) > 60 || Math.abs(m.position.z - G.camera.position.z) > 60) return;
    pos.set(m.position.x, Math.min(m.position.y, G.heightAt(m.position.x, m.position.z)) + .08, m.position.z); under.setMatrixAt(n++, M.compose(pos, m.quaternion, sc.set(s[0] * 1.25, 1, s[1] * 1.15)));
  }
  function shadows() {
    n = 0; under.visible = !P.inside; if (P.inside) return; bus ||= scene.children.find(o => o.userData.kind === 'bus');
    for (const v of G.debug?.vehicles || []) shadowOf(v.m, v.kind); for (const a of G.traffic?.list || []) if (!a.off) shadowOf(a.m, a.kind); if (bus) shadowOf(bus, 'bus');
    under.count = n; under.instanceMatrix.needsUpdate = true;
  }
  // ---- fireflies after dark
  const FN = 36, fp = new Float32Array(FN * 3), seed = Array.from({ length: FN }, () => [rnd(-14, 14), rnd(.3, 2.2), rnd(-14, 14), rnd(0, 6.3)]), fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  const flies = new THREE.Points(fg, new THREE.PointsMaterial({ color: '#d8ff7a', size: .07, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); flies.frustumCulled = false; flies.visible = false; scene.add(flies);
  function fireflies() {
    flies.visible = G.state.night && !G.state.rain && !P.inside; if (!flies.visible) return; const t = calm ? 0 : time;
    for (let i = 0; i < FN; i++) { const s = seed[i], wx = P.pos.x + ((s[0] - P.pos.x) % 28 + 42) % 28 - 14, wz = P.pos.z + ((s[2] - P.pos.z) % 28 + 42) % 28 - 14, on = Math.sin(t * 1.7 + s[3] * 5) > -.3;
      fp[i * 3] = wx + Math.sin(t * .6 + s[3]) * .7; fp[i * 3 + 1] = on ? P.pos.y + s[1] + Math.sin(t + s[3] * 2) * .25 : -999; fp[i * 3 + 2] = wz + Math.cos(t * .5 + s[3]) * .7; }
    fg.attributes.position.needsUpdate = true;
  }
  // ---- high five with a friendly student
  const FRIENDS = ['student_m', 'student_f', 'roomie', 'senior', 'topper'], JOKES = ['High five! Attendance +0, friendship +1.', 'Clap heard in the maths block. Someone asked for proof.', 'That was the most teamwork this semester.', 'High five logged. Still not counted as lab hours.', 'Perfect contact. Rare on this campus, like free Wi-Fi.', 'You both pretend that hurt nobody.'];
  let offer = null, left = 0, streak = 0;
  const chip = document.createElement('button'); chip.type = 'button'; chip.className = 'btn hidden'; chip.textContent = G.isTouch ? 'High five' : 'V  High five'; chip.style.cssText = 'position:fixed;left:50%;bottom:calc(30% + 40px);transform:translateX(-50%);z-index:5;text-align:center'; document.getElementById('ui').append(chip);
  const hide = () => { offer = null; chip.classList.add('hidden'); };
  function five() {
    const h = offer; if (!h) return; hide(); const me = P.human; if (me.down || h.down || P.vehicle) return;
    const a = me.group.position, b = h.group.position; if (Math.hypot(a.x - b.x, a.z - b.z) > 2.6) return G.ui.toast('Too far. High fives are not remote.');
    // step in to arm's length
    const gap = Math.hypot(a.x - b.x, a.z - b.z) || 1, nx = b.x + (a.x - b.x) / gap * .92, nz = b.z + (a.z - b.z) / gap * .92; if (!G.physics.blocked(nx, nz, .25)) { P.pos.x = a.x = nx; P.pos.z = a.z = nz; }
    const at = new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2 + 1.55, (a.z + b.z) / 2);
    P.heading = me.group.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); h.group.rotation.y = P.heading + Math.PI; me.reach(at, 1); h.reach(at, 1); h.emote('surprise', 1.2);
    setTimeout(() => { G.audio.clap?.(at); G.audio.chime?.(streak++); G.ui.toast(pickOne(JOKES), 'good'); G.emit('helped', { human: h }); }, 480);
  }
  chip.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); }); chip.onclick = five;
  addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.repeat && !G.ui.busy && !/INPUT/.test(e.target.tagName)) five(); });
  G.on('talked', ({ id, human, npc }) => { if (!human?.reach || !FRIENDS.includes(id) || npc?.foe || npc?.behaviour === 'sit' || human.sit || P.vehicle) return; offer = human; left = 5; chip.classList.remove('hidden'); });
  // ---- now and then somebody waves
  let waveT = 6; const w = new THREE.Vector3();
  function wave() {
    for (const q of G.people.list) { const h = q.human, d = Math.hypot(q.pos.x - P.pos.x, q.pos.z - P.pos.z);
      if (d < 3 || d > 9 || !h.reach || !h.group.visible || q.behaviour === 'sit' || q.behaviour === 'chase' || q.foe || q.reactT > 0 || q.fleeT > 0 || h.down || !FRIENDS.includes(q.id)) continue;
      const to = Math.atan2(P.pos.x - q.pos.x, P.pos.z - q.pos.z), r = h.group.rotation.y; if (Math.cos(to - r) < .35) continue;
      w.set(-.34, 1.68, .22).applyAxisAngle(THREE.Object3D.DEFAULT_UP, r).add(q.pos); h.reach(w, 1.8, 1); return true; }
    return false;
  }
  // ---- title screen: one row of quick starts, from whatever games are loaded
  const registry = G.quickStarts ||= [];
  G.on('title', ({ play }) => {
    const list = [...registry], has = l => list.some(q => q.label.toLowerCase() === l.toLowerCase()), add = (o, label, ...names) => { const f = names.find(k => typeof o?.[k] === 'function'); if (f && !has(label)) list.push({ label, run: () => o[f]() }); };
    if (G.fun?.play && !has('Cricket')) list.push({ label: 'Cricket', run: () => G.fun.play('cricket') }); add(G.fun, 'All sports', 'sports');
    add(G.ring, 'Fight Night', 'open'); add(G.quick, 'Quick Fun', 'menu'); add(G.fun, 'Fun missions', 'menu'); add(G.share, "Today's trial", 'daily');
    if (!list.length) return; const row = document.createElement('div'); row.className = 'quickrow';
    for (const q of list.slice(0, 4)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = q.label; b.onclick = () => { play.click(); G.guide?.skip?.(); setTimeout(q.run, 350); }; row.append(b); }
    play.after(row);
  });
  // something fun close by, for the first message
  G.hello = () => {
    const near = (list, f) => list.reduce((best, q) => Math.min(best, Math.hypot(f(q).x - P.pos.x, f(q).z - P.pos.z)), 1e9);
    const out = [], m = near((G.people?.list || []).filter(q => q.id === 'monkey'), q => q.pos), c = near(G.debug?.vehicles || [], v => v);
    if (c < 60) out.push(`A free cycle is ${Math.max(2, Math.round(c))} m away. The slope does the rest.`);
    if (m < 600) out.push(`Monkeys are planning a snack robbery ${Math.round(m)} m from here. Go and watch.`);
    out.push('Say hello to anyone. Some of them high five back.');
    return pickOne(out);
  };
  function update(dt) {
    time += dt;
    if (eye > 0) { eye = Math.max(0, eye - dt / 1.3); renderer.toneMappingExposure = lit * (1 + (adapt - 1) * eye * eye); }
    const U = G.terrain.U.uCloud.value, s = G.sky.dir, clear = !G.state.night && !G.state.rain && !P.inside;
    U.x = s.x / Math.max(.25, s.y); U.y = s.z / Math.max(.25, s.y); if (!calm) U.z = time % 1000; U.w += ((clear ? .34 : 0) - U.w) * Math.min(1, dt * 1.5);
    shadows(); fireflies();
    if (offer && ((left -= dt) < 0 || offer.down || offer.group.position.distanceTo(P.group?.position || P.pos) > 3.5)) hide();
    if (G.ui.playing && !P.inside && !G.state.paused && (waveT -= dt) < 0) waveT = wave() ? rnd(14, 26) : 2;
  }
  return G.alive = { update, five };
}
