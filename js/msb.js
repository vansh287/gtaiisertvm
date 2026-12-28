// School of Mathematics (deep blue, white recesses, gold lettering) joined to the white-over-blue Administrative Complex, after the institute's inauguration photos.
// Which wing is which, the floor count of the maths wing and everything behind the fronts are estimates.
import * as THREE from 'three';
import { canvas, tex, rng, lerp } from './tex.js';

// one picture for windows, doors, lamps and all lettering: [x, y, w, h] in a 1024 square
// paved forecourt in front of both entrances: terrain.js keeps trees and grass off it
export const YARD = { p: [[-216, -219.5], [-185.2, -226], [-175.5, -218], [-187, -193], [-197, -197], [-210, -206]] };
const T = { lit: [0, 0, 256, 256], dark: [256, 0, 256, 256], curtain: [512, 0, 256, 256], lamp: [768, 0, 256, 256], som: [0, 256, 1024, 128], granite: [0, 384, 1024, 256], admin: [0, 640, 1024, 128], hindi: [0, 768, 1024, 128], door: [0, 896, 256, 128] };
function atlas(uNight) {
  const q = G_Q, S = 1024 * q;
  const draw = f => canvas(S, S, g => { g.scale(q, q); f(g); });
  const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const words = (g, t, [x, y, w, h], fill, px, fam = 'Trebuchet MS', edge) => { g.textAlign = 'center'; g.textBaseline = 'middle'; let s = px; do { g.font = `700 ${s}px "${fam}",Arial,sans-serif`; s -= 3; } while (g.measureText(t).width > w - 30); if (edge) { g.fillStyle = edge; g.fillText(t, x + w / 2 + 4, y + h / 2 + 5); } g.fillStyle = fill; g.fillText(t, x + w / 2, y + h / 2); };
  const pane = (g, [x, y, w, h], a, b) => { const k = g.createLinearGradient(x, y, x + w * .5, y + h); k.addColorStop(0, a); k.addColorStop(.5, b); k.addColorStop(1, '#10161c'); box(g, k, x, y, w, h); };
  const bars = (g, [x, y, w, h], c, nx, t = 12) => { for (let i = 0; i <= nx; i++) box(g, c, x + Math.min(w - t, Math.max(0, i * w / nx - t / 2)), y, t, h); for (const v of [0, .3, 1]) box(g, c, x, y + Math.min(h - t, v * h), w, t); };
  const map = draw(g => {
    for (const k of ['lit', 'dark']) { pane(g, T[k], '#66808f', '#232e38'); box(g, 'rgba(216,206,184,.45)', T[k][0] + 12, 90, 70, 160); bars(g, T[k], '#3a2a24', 3); }
    pane(g, T.curtain, '#4f8289', '#1d3944'); bars(g, T.curtain, '#aab4b8', 2, 6); box(g, '#ffe3ae', ...T.lamp);
    words(g, 'School of Mathematics', T.som, '#dcb65a', 104, 'Trebuchet MS', '#4a3a14');
    const [x, y, w, h] = T.granite; box(g, '#141517', x, y, w, h); const R = rng(9); for (let i = 0; i < 900; i++) box(g, `rgba(200,200,205,${R() * .16})`, x + R() * w, y + R() * h, 3, 3);
    words(g, 'School of', [x, y + 20, 620, 100], '#e0ba60', 92, 'Trebuchet MS', '#3d2f0e'); words(g, 'Mathematics', [x, y + 130, 900, 110], '#e0ba60', 112, 'Trebuchet MS', '#3d2f0e'); words(g, '−  ×  ÷  +', [x + 660, y + 20, 340, 90], '#e0ba60', 70);
    words(g, 'Administrative Complex', T.admin, '#0c2260', 100); words(g, 'प्रशासनिक परिसर', T.hindi, '#0c2260', 96, 'Nirmala UI');
    pane(g, T.door, '#7fa0a8', '#27424b'); bars(g, T.door, '#2b2624', 2, 12); for (const d of [-22, 16]) box(g, '#d9dde0', 128 + d, 946, 7, 44);
  });
  const em = draw(g => { box(g, '#000', 0, 0, 1024, 1024); box(g, '#ffcf87', 0, 0, 256, 256); bars(g, T.lit, '#000', 3); box(g, '#3b3326', ...T.curtain); bars(g, T.curtain, '#000', 2, 6); box(g, '#ffdc9c', ...T.lamp); g.globalAlpha = .35; words(g, 'School of Mathematics', T.som, '#dcb65a', 104); g.globalAlpha = 1; box(g, '#5a4a30', ...T.door); });
  const ro = draw(g => { box(g, '#070', 0, 0, 1024, 1024); for (const k of ['lit', 'dark', 'curtain', 'door']) box(g, '#010', ...T[k]); });
  const m = new THREE.MeshStandardMaterial({ map: tex(map, { repeat: false }), emissiveMap: tex(em, { repeat: false }), roughnessMap: tex(ro, { repeat: false, srgb: false }), roughness: 1, alphaTest: .4, emissive: 0xffffff, envMapIntensity: 1.6 });
  m.onBeforeCompile = s => { s.uniforms.uNight = uNight; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= .03 + uNight * 1.3;'); };
  m.customProgramCacheKey = () => 'msb'; return m;
}
// festival nights: green floodlight from below with slow blue and violet patterns, painted into the wall shader (no new lights)
function festive(G, plain, y0) {
  const uF = G.festU ||= { value: 0 }, uT = G.festT ||= { value: 0 }, m = plain.clone(), was = plain.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.uFest = uF; s.uniforms.uFT = uT;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vF,vFn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=position; vFn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vF,vFn; uniform float uFest,uFT;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 if(uFest>0.&&abs(vFn.y)<.6){ float h=vF.y-${y0.toFixed(2)}, x=dot(vF.xz,vec2(-vFn.z,vFn.x))+sin(uFT*.11)*3., lum=dot(diffuseColor.rgb,vec3(.3,.6,.1));
  float up=(.75+.25*(1.-fract(h/3.6)))*(1.15-h*.025);
  vec3 c=vec3(.015,.62,.17)*(lum*.85+.07)*up;
  vec2 q=vec2(mod(x,24.)-12., h-8.5-sin(uFT*.23+floor(x/24.)*2.3)*2.5); float d=length(q), a=atan(q.y,q.x)+uFT*.14, k=floor(d/.9)*4.+4., u=(fract(a*k/6.2832)-.5)*6.2832*max(d,.3)/k;
  float dot_=smoothstep(.34,.2,length(vec2(u*1.5,(fract(d/.9)-.5)*.9)))*smoothstep(4.6,3.,d)*step(.7,d);
  c+=mix(vec3(.08,.2,.95),vec3(.45,.18,.8),.5+.5*sin(uFT*.17+floor(x/24.)*1.7))*dot_*(.2+lum)*.55;
  totalEmissiveRadiance+=c*uFest; }`); };
  m.customProgramCacheKey = () => 'msbfest'; return m;
}
const uvOf = k => { const [x, y, w, h] = T[k], e = 1.5; return [(x + e) / 1024, 1 - (y + h - e) / 1024, (x + w - e) / 1024, 1 - (y + e) / 1024]; };
let G_Q = 1;

export function createMSB(G, Tr, b, { Mesher, col, hipRoof, plain, roof, uNight, group }) {
  G_Q = G.lite || G.quality === 'low' ? .5 : 1;
  const C = Object.fromEntries(Object.entries({ blue: '#2a5285', blue2: '#1e406c', white: '#eef0ee', cream: '#e9e2d0', frame: '#3b2b26', trim: '#9c4a3a', steel: '#8d959c', dark: '#3e4146', stone: '#8d857a', pave: '#b9b0a2', pave2: '#98897c', maroon: '#7c3138', leaf: '#3f6e34', yellow: '#e2bc34', green: '#2f7a4a' }).map(([k, v]) => [k, col(v)]));
  const Q = b.p.map(p => [...p]); // map outline: 0 north tip, 1 east, 2 and 3 south wing end, 4 and 5 the inner corner, 6 and 7 west end
  const [q0, q1, q2, q3, q4, q5, q6, q7] = Q, base = b.base, pl = base + .3, FL = 3.6;
  const P = new Mesher(), D = new Mesher(), W = new Mesher(), RF = new Mesher(); // shell, close detail, windows and lettering, tiled roof
  const lite = G.lite || G.quality === 'low', R = rng(77);
  // a wall face seen from outside: u along it from a, out from it
  const face = (a, c) => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]), dx = (c[0] - a[0]) / L, dz = (c[1] - a[1]) / L, nx = dz, nz = -dx, pt = (u, o = 0) => [a[0] + dx * u + nx * o, a[1] + dz * u + nz * o];
    return { L, dx, dz, nx, nz, pt,
      flat: (u0, u1, y0, y1, o, k, M = P) => M.wall(pt(u0, o), pt(u1, o), y0, y1, k, [0, 0, (u1 - u0) * .3, (y1 - y0) * .3]),
      block: (u0, u1, y0, y1, o0, o1, k, M = P) => { const [x, z] = pt((u0 + u1) / 2, (o0 + o1) / 2); M.box(x, z, dx, dz, (u1 - u0) / 2, (o1 - o0) / 2, y0, y1, k, .3); },
      pic: (key, u0, u1, y0, y1, o) => { const [s0, t0, s1, t1] = uvOf(key); W.wall(pt(u0, o), pt(u1, o), y0, y1, C.white, [s1, t0, s0, t1]); } }; };
  const window_ = (F, u0, u1, y0, y1, o, detail = true) => { F.pic(R() < .45 ? 'lit' : 'dark', u0, u1, y0, y1, o); if (!detail || lite) return; F.block(u0 - .08, u1 + .08, y0 - .1, y0, o - .02, o + .14, C.cream, D); F.block(u0 - .06, u1 + .06, y1, y1 + .09, o - .02, o + .1, C.frame, D); for (const u of [u0, (u0 + u1) / 2, u1]) F.block(u - .04, u + .04, y0, y1, o - .02, o + .05, C.frame, D); };

  // ---- maths wing: deep blue render, each bay a deep recess holding a white panel beside a dark window
  const mathTop = pl + FL * 3;
  function maths(a, c, from = 0) { const F = face(a, c), n = Math.max(1, Math.round((F.L - from) / 4.4)), w = (F.L - from) / n;
    F.flat(0, F.L, base - .8, pl + .35, .06, C.dark); F.flat(0, F.L, pl + .35, mathTop + 1.1, 0, C.blue);
    for (let f = 0; f <= 3; f++) { const y = pl + f * FL; F.block(from, F.L, f ? y - .75 : y + .35, f < 3 ? y + .75 : y + .25, 0, .34, C.blue); if (f && f < 3 && !lite) F.block(from, F.L, y + .02, y + .06, .34, .355, C.blue2, D); }
    for (let i = 0; i <= n; i++) { const u = from + i * w; F.block(Math.max(from, u - .55), Math.min(F.L, u + .55), pl + .35, mathTop + .25, 0, .36, C.blue); }
    for (let i = 0; i < n; i++) for (let f = 0; f < 3; f++) { const u0 = from + i * w + .55, u1 = u0 + w - 1.1, y0 = pl + f * FL + .75, y1 = pl + (f + 1) * FL - .75, m = lerp(u0, u1, .42), flip = (i + f) % 2;
      F.flat(u0, u1, y0, y1, .02, C.white); window_(F, flip ? u0 + .05 : m, flip ? u1 - (m - u0) : u1 - .05, y0 + .05, y1 - .05, .05);
      if (i % 3 === 1 && f && !lite) { const s = flip ? u1 - .5 : u0 + .5; F.block(s - .3, s + .3, y0 + .1, y0 + .55, .03, .28, C.white, D); F.block(s - .2, s + .2, y0 + .16, y0 + .48, .28, .29, C.dark, D); } }
    F.block(0, F.L, mathTop + .25, mathTop + 1.1, -.25, .22, C.blue); F.block(0, F.L, mathTop + 1.1, mathTop + 1.2, -.3, .3, C.white);
    return F; }
  const south = maths(q5, q6, 3.4), west = maths(q6, q7), north = maths(q7, q0);
  P.cap([q0, q5, q6, q7], mathTop + .4, C.stone);
  // the joint with the admin complex: a full-height glass stair bay between blue fins
  south.flat(.25, 3.15, pl, mathTop + 1.4, .03, C.blue2); south.pic('curtain', .5, 2.9, pl + .1, pl + FL * 1.5, .06); south.pic('curtain', .5, 2.9, pl + FL * 1.5, mathTop + .9, .06);
  for (const u of [.25, 3.15]) south.block(u - .22, u + .22, base - .5, mathTop + 1.7, 0, .7, C.white); south.block(0, 3.4, mathTop + 1.5, mathTop + 1.75, -.3, .8, C.white);
  for (let f = 1; f < 4; f++) south.block(.4, 3, pl + f * FL - .09, pl + f * FL + .09, 0, .5, C.steel, D);
  // west end, seen from the road: the name in gold high on a blue panel
  { const m = west.L / 2; west.block(m - 7, m + 7, pl + FL * 2 - .75, pl + FL * 2 + .75, .3, .42, C.blue2); west.pic('som', m - 6.4, m + 6.4, pl + FL * 2 - .72, pl + FL * 2 + .88, .44); }
  // roof: parapet above, a white stair room, tanks and cooling units
  { const roofBox = (x, z, hl, hd, h, k, M = P) => M.box(x, z, south.dx, south.dz, hl, hd, mathTop + .4, mathTop + .4 + h, k, .3); roofBox(-196, -237, 4, 3, 3, C.white); roofBox(-196, -237, 4.3, 3.3, .18, C.blue);
    for (const [x, z] of [[-206, -231], [-209, -230.4], [-207, -235.5]]) roofBox(x, z, 1, .6, .9, C.steel, D); for (const [x, z] of [[-188, -237], [-185.8, -239]]) { roofBox(x, z, .8, .8, 1.8, C.dark, D); } }

  // ---- entrance: white reveal, glass doors, canopy on two columns, gold name over it
  const um = 17, F = south, door = F.pt(um);
  F.block(um - 4.6, um + 4.6, pl + .35, pl + FL * 2 - .7, .3, .46, C.white); F.pic('door', um - 2, um - .02, pl, pl + 2.75, .48); F.pic('door', um + .02, um + 2, pl, pl + 2.75, .48);
  for (const u of [-2.08, 0, 2.08]) F.block(um + u - .07, um + u + .07, pl, pl + 2.8, .46, .56, C.frame); F.block(um - 2.15, um + 2.15, pl + 2.75, pl + 2.9, .46, .56, C.frame);
  F.block(um - 5, um + 5, pl + 3.05, pl + 3.4, .3, 3.1, C.white); F.block(um - 5.05, um + 5.05, pl + 3.4, pl + 3.55, .3, 3.15, C.trim);
  F.block(um - 4.9, um + 4.9, pl + 3.85, pl + 5.25, .34, .5, C.blue2); F.pic('som', um - 4.8, um + 4.8, pl + 3.95, pl + 5.15, .52);
  for (const u of [-4.5, 4.5]) { F.block(um + u - .19, um + u + .19, base - .4, pl + 3.05, 2.6, 2.98, C.white); F.block(um + u - .27, um + u + .27, base - .4, pl + .5, 2.52, 3.06, C.blue); G.physics.circle(...F.pt(um + u, 2.79), .32); }
  F.block(um - 4, um + 4, base - .4, pl - .02, .3, 1.5, C.stone); F.block(um - 4, um + 4, base - .4, base + .15, 1.5, 2, C.stone);
  // ramp with a steel rail beside the steps
  { const u0 = um + 5.4, u1 = um + 10, p = (u, o, y) => { const [x, z] = F.pt(u, o); return [x, y, z]; }; F.block(um + 4, u0, base - .4, pl - .02, .3, 1.7, C.pave);
    P.quad(p(u0, 1.7, pl - .02), p(u1, 1.7, base + .03), p(u1, .34, base + .03), p(u0, .34, pl - .02), C.pave); P.tri(p(u0, 1.7, pl - .02), p(u0, 1.7, base), p(u1, 1.7, base + .03), [0, 0], [0, 1], [1, 0], C.stone);
    for (let i = 0; i <= 4; i++) { const u = lerp(u0, u1, i / 4), y = lerp(pl, base, i / 4); F.block(u - .03, u + .03, y - .1, y + .95, 1.62, 1.68, C.steel, D); }
    const a = p(u0, 1.65, pl + .98), c = p(u1, 1.65, base + .98); D.quad(a, [a[0], a[1] - .08, a[2]], [c[0], c[1] - .08, c[2]], c, C.steel); D.quad(c, [c[0], c[1] - .08, c[2]], [a[0], a[1] - .08, a[2]], a, C.steel); }

  // ---- administrative complex: four floors, white above two blue ones, tiled roof on struts
  const AT = pl + FL * 4, admin = [q0, q1, q2, q3, q4, q5];
  function wing(a, c, o = {}) { const F = face(a, c), u0 = o.from || 0, u1 = F.L - (o.to || 0), n = Math.max(1, Math.round((u1 - u0) / 4)), w = (u1 - u0) / n;
    F.flat(0, F.L, base - .8, pl + .35, .06, C.dark); F.flat(0, F.L, pl + .35, pl + FL * 2 + .25, 0, C.blue); F.flat(0, F.L, pl + FL * 2 + .25, AT, 0, C.white);
    for (const f of [1, 2, 3]) F.block(0, F.L, pl + f * FL - (f < 3 ? .3 : .08), pl + f * FL + (f < 3 ? .3 : .08), 0, f < 3 ? .3 : .12, f < 3 ? C.blue : C.white);
    for (let i = 0; i <= n; i++) { const u = u0 + i * w; F.block(Math.max(0, u - .4), Math.min(F.L, u + .4), pl + .35, pl + FL * 2 + .3, 0, .3, C.blue); }
    for (let i = 0; i < n; i++) for (let f = 0; f < 4; f++) { const s = u0 + i * w + .4, e = s + w - .8, y = pl + f * FL;
      if (f < 2) { const m = (i + f) % 2 ? lerp(s, e, .6) : lerp(s, e, .4), l = (i + f) % 2; F.flat(s, e, y + .7, y + 3, .02, C.white); window_(F, l ? s + .05 : m, l ? m : e - .05, y + .75, y + 2.95, .05); }
      else window_(F, s + (w - .8) / 2 - .75, s + (w - .8) / 2 + .75, y + .95, y + 2.75, .04); }
    F.block(0, F.L, AT, AT + .35, -.2, .35, C.white); return F; }
  const glassStrip = (F, u0, u1) => { F.flat(u0 - .35, u1 + .35, pl, AT, .34, C.blue2); for (let f = 0; f < 4; f++) F.pic('curtain', u0, u1, pl + f * FL + (f ? 0 : .1), pl + (f + 1) * FL, .38); for (const u of [u0 - .2, u1 + .2]) F.block(u - .18, u + .18, base - .4, AT + .1, 0, .55, C.blue); };
  wing(q0, q1); wing(q1, q2); const end = wing(q2, q3); glassStrip(end, end.L * .4, end.L * .4 + 1.7); // the tall dark window on the end wall
  const inner = wing(q3, q4, { to: 4.6 }); glassStrip(inner, inner.L - 3.8, inner.L - .9);
  // above the maths roof the admin wall still shows
  { const F = face(q5, q0); F.flat(0, F.L, mathTop, AT, 0, C.white); for (let u = 2; u < F.L - 3; u += 4) window_(F, u, u + 1.5, AT - 2.55, AT - .75, .04, false); F.block(0, F.L, AT, AT + .35, -.2, .35, C.white); }
  P.cap(admin, AT + .3, C.stone);
  hipRoof({ roof: RF, plain: P }, admin, AT + 1.15, 2.5, 7, undefined, 2.2);
  for (let i = 0; i < admin.length - 1; i++) { const F = face(admin[i], admin[i + 1]); if (i === 4 || lite) continue; for (let u = 1; u < F.L; u += 3.4) { F.block(u - .05, u + .05, AT + .3, AT + 1.1, .1, .2, C.steel, D); F.block(u - .05, u + .05, AT + .72, AT + .84, .1, 1.9, C.steel, D);
    const s = (d, o, y) => { const [x, z] = F.pt(u + d, o); return [x, y, z]; }; for (const [a, c] of [[-.06, .06], [.06, -.06]]) D.quad(s(a, .06, AT - .95), s(a, .06, AT - .75), s(a, 1.85, AT + .84), s(a, 1.85, AT + .64), C.white); } }

  // ---- central front: canted white portal round a glass wall, names above
  const E = face(q4, q5), em = E.L / 2;
  E.flat(0, E.L, base - .8, pl + .1, .05, C.dark); E.flat(0, E.L, pl, AT + 1.5, .02, C.white); E.block(0, E.L, AT + 1.5, AT + 1.75, -.4, .25, C.trim);
  for (const s of [0, 1]) { const u = s ? E.L - 1.15 : .35; E.flat(u - .1, u + .9, pl, pl + FL * 2.6, .04, C.blue); for (let f = 0; f < 2; f++) E.pic('curtain', u + .1, u + .7, pl + f * FL * 1.25 + .15, pl + (f + 1) * FL * 1.25, .07); }
  E.pic('admin', em - 4.8, em + 4.8, pl + FL * 3.55, pl + FL * 3.55 + 1.2, .1);
  for (const s of [-1.6, 1.6]) window_(E, em + s - 1.5, em + s + 1.5, pl + FL * 2.55, pl + FL * 3.25, .06, false);
  { const y1 = pl + 6.4, p = (u, o, y) => { const [x, z] = E.pt(u, o); return [x, y, z]; };
    for (const s of [-1, 1]) { const at = (u, o, y) => p(em + u * s, o, y), quad = (a, c, d, e, k) => s > 0 ? P.quad(a, c, d, e, k) : P.quad(e, d, c, a, k);
      quad(at(3.55, 1.7, base), at(2.75, 1.7, y1), at(3.9, 1.7, y1), at(4.95, 1.7, base), C.white); // front of the leg
      quad(at(4.95, 1.7, base), at(3.9, 1.7, y1), at(3.9, 0, y1), at(4.95, 0, base), C.white); // outer side
      quad(at(3.55, 0, base), at(2.75, 0, y1), at(2.75, 1.7, y1), at(3.55, 1.7, base), C.blue2); // inner side
      G.physics.wall(...E.pt(em + s * 3.6, 1.7), ...E.pt(em + s * 4.9, 1.7)); }
    E.block(em - 3.9, em + 3.9, y1, y1 + 1.15, 0, 1.75, C.white); E.block(em - 4.05, em + 4.05, y1 + 1.15, y1 + 1.38, 0, 1.85, C.trim); E.pic('hindi', em - 3.4, em + 3.4, y1 + .12, y1 + .99, 1.78); }
  E.block(em - 3.2, em + 3.2, pl + 3.05, pl + 3.3, 0, 1.4, C.steel);
  for (let i = 0; i < 6; i++) E.pic('curtain', em - 3.1 + i * 1.04, em - 3.1 + (i + 1) * 1.04, pl + 3.3, pl + 6.35, .12);
  for (let i = 0; i < 4; i++) E.pic('door', em - 2.6 + i * 1.3, em - 1.3 + i * 1.3, pl, pl + 3.02, .12);
  for (let i = 0; i < 3; i++) E.block(em - 2.6, em + 2.6, base - .4, pl - i * .11, 1.6 + i * .45, 2.05 + i * .45, i % 2 ? C.pave2 : C.stone);
  // stone-faced planters with red copings either side of the steps
  for (const s of [-1, 1]) { const u0 = em + s * 3 - .2, u1 = em + s * 5.6 + .2, a = Math.min(u0, u1), c = Math.max(u0, u1); E.block(a, c, base - .4, base + .75, 2.3, 3.6, C.stone); E.block(a - .06, c + .06, base + .75, base + .86, 2.24, 3.66, C.maroon); for (let u = a + .5; u < c - .3; u += .8) E.block(u - .32, u + .32, base + .86, base + 1.3 + R() * .2, 2.6, 3.3, C.leaf, D);
    G.physics.wall(...E.pt(a, 3.6), ...E.pt(c, 3.6)); G.physics.wall(...E.pt(a, 2.3), ...E.pt(c, 2.3)); }

  // ---- forecourt of the maths wing: paving, striped kerb, planters, the black name stone, lamps
  { // the ground itself is painted as paving (YARD)
    for (let u = um - 7.5, i = 0; u < um + 7.4; u += 1, i++) if (!lite && Math.abs(u + .5 - um) > 3) F.block(u, u + 1, base - .2, base + .18, 9.4, 9.65, i % 2 ? C.yellow : C.green, D); }
  for (const [u, o] of [[um - 6.4, 1.3], [um + 11.4, 1.3], [um + 7, 6.5]]) { F.block(u - .7, u + .7, base - .2, base + .6, o - .5, o + .5, C.maroon, D); F.block(u - .75, u + .75, base + .6, base + .68, o - .55, o + .55, C.cream, D); F.block(u - .5, u + .5, base + .68, base + 1.15, o - .35, o + .35, C.leaf, D); F.block(u - .25, u + .3, base + 1.15, base + 1.5, o - .2, o + .2, C.leaf, D); G.physics.circle(...F.pt(u, o), .7); }
  { const u = um - 7.6, o = 7.2; F.block(u - 2.5, u + 2.5, base - .3, base + .55, o - .35, o + .35, C.maroon); F.block(u - 2.3, u + 2.3, base + .55, base + 3, o - .15, o + .15, C.dark); F.pic('granite', u - 2.2, u + 2.2, base + .7, base + 1.8 + 1.1, o + .16); G.physics.wall(...F.pt(u - 2.5, o), ...F.pt(u + 2.5, o)); }
  for (const [f, u, o] of [[F, um - 8.6, 10], [F, um + 8.6, 10], [E, em - 6.4, 5.2], [E, em + 6.4, 5.2], [west, 4, 3.4], [west, west.L - 4, 3.4]]) { f.block(u - .06, u + .06, base - .3, base + 3.6, o - .06, o + .06, C.dark, D); f.block(u - .24, u + .24, base + 3.82, base + 3.92, o - .24, o + .24, C.dark, D); const [x, z] = f.pt(u, o); for (let i = 0; i < 4; i++) { const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], [a0, b0] = c[i], [a1, b1] = c[(i + 1) % 4], [s0, t0, s1, t1] = uvOf('lamp'); W.wall([x + a1 * .16, z + b1 * .16], [x + a0 * .16, z + b0 * .16], base + 3.55, base + 3.82, C.white, [s0, t0, s1, t1]); } G.physics.circle(x, z, .2); }

  for (let i = 0; i < Q.length; i++) { const a = Q[i], c = Q[(i + 1) % Q.length]; G.physics.wall(a[0], a[1], c[0], c[1]); }

  // ---- three draws: walls with the fine work at the tail so it can be skipped from afar, glass and lettering, roof tiles
  const near = D.p.length / 3, shell = P.p.length / 3; for (const k of ['p', 'n', 'u', 'c']) { const to = P[k]; for (const v of D[k]) to.push(v); }
  const walls = P.mesh(festive(G, plain, pl)), glass = W.mesh(atlas(uNight), false), tiles = RF.mesh(roof), mid = new THREE.Vector3(-187, base, -220); group.add(walls, glass, tiles);
  walls.onBeforeRender = (r, s, cam) => walls.geometry.setDrawRange(0, cam.position.distanceToSquared(mid) > (lite ? 4900 : 25600) ? shell : shell + near);

  const [x, z] = F.pt(um, 4.4), place = { id: 'math', name: 'School of Mathematics', x, z, heading: Math.atan2(F.nx, F.nz), kind: 'study', door: { x: door[0], z: door[1], nx: F.nx, nz: F.nz, dx: F.dx, dz: F.dz }, base };
  G.places.math = place; G.msb = { shell, near };
}
