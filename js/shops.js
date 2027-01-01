// The places worth robbing: two ATM cabins and the State Bank of Chai front outdoors; the bank hall and Cake World inside.
// Cake World's look is a typical town bakery: no public page showed the real Vithura shop, and no logo is copied.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvas, tex, grain, rng, area, inside, polyDist } from './tex.js';
import { fuse } from './lean.js';
import { pic } from './actors.js';

const S = (c, r = .8, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o }), B = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const FLAT = {}, flat = c => FLAT[c] ||= B(c); // one material per colour, so fused lamps and flames share a draw
const box = (w, h, d, r = 0) => r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n);
const put = (p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.receiveShadow = true; p.add(o); return o; };
const text = (w, h, draw) => tex(canvas(w, h, draw), { repeat: false });
// every sign in a room is painted on one sheet, so all of them are one draw
function signSheet() {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), t = tex(c, { repeat: false }), material = B('#ffffff', { map: t }); let x = 0, y = 0, row = 0;
  return (p, pw, ph, w, h, draw, px, py, pz, rx = 0, ry = 0) => {
    if (x + w > W) { x = 0; y += row + 4; row = 0; } g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g); g.restore(); t.needsUpdate = true;
    const geo = new THREE.PlaneGeometry(pw, ph), uv = geo.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (x + uv.getX(i) * w) / W, 1 - (y + (1 - uv.getY(i)) * h) / H); x += w + 4; row = Math.max(row, h);
    return put(p, geo, material, px, py, pz, rx, ry);
  };
}
function lines(g, rows, x, y, gap, font, fill, align = 'center') { g.textAlign = align; g.textBaseline = 'middle'; rows.forEach((r, i) => { g.fillStyle = Array.isArray(fill) ? fill[i % fill.length] : fill; g.font = Array.isArray(font) ? font[Math.min(i, font.length - 1)] : font; g.fillText(r, x, y + i * gap); }); }
// soft dark patch under furniture, one material for every room so it is one draw
let shadeM; const shade = (p, x, z, w, d, y = .012) => { shadeM ||= B('#ffffff', { map: text(64, 64, g => { const q = g.createRadialGradient(32, 32, 6, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.6)'); q.addColorStop(.6, 'rgba(0,0,0,.3)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, toneMapped: false }); put(p, new THREE.PlaneGeometry(w, d), shadeM, x, y, z, -Math.PI / 2); };
const repeatPic = (n, a, b) => { const t = new THREE.Texture(pic(n)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(a, b); t.anisotropy = 4; t.needsUpdate = true; return t; };
// painted wall with its own soft light: brighter high up, darker into the floor
const wallTex = (top, dado, trim, rep) => { const t = tex(canvas(256, 256, g => { g.fillStyle = top; g.fillRect(0, 0, 256, 256); let q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, 'rgba(255,255,255,.18)'); q.addColorStop(.5, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(60,40,20,.18)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.fillStyle = dado; g.fillRect(0, 178, 256, 78); g.fillStyle = trim; g.fillRect(0, 172, 256, 8); q = g.createLinearGradient(0, 226, 0, 256); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = q; g.fillRect(0, 226, 256, 30); grain(g, 256, 256, 9); })); t.repeat.set(rep, 1); return t; };

// ---------- a shared room shell
function shell(I, id, ox, w, d, H, wall, floorM, ceil = '#f4f1e8') {
  const r = I.room(id, ox, 0), walls = (len, rep) => S('#ffffff', .88, { map: wallTex(...wall, rep) });
  const floor = r.floor(w, d, floorM); r.ceil(w, d, S(ceil, .95, { emissive: ceil, emissiveIntensity: .22 }), 0, 0, H);
  const wm = walls(w, 4), sm = walls(d, 3);
  r.wall(-w / 2, -d / 2, w / 2, -d / 2, H, wm); r.wall(-w / 2, d / 2, w / 2, d / 2, H, wm); r.wall(-w / 2, -d / 2, -w / 2, d / 2, H, sm); r.wall(w / 2, -d / 2, w / 2, d / 2, H, sm);
  r.keep = [r.g, floor]; r.people = []; r.spawn = [0, d / 2 - 1.5, Math.PI]; r.wake = r.spawn; r.exit = [0, d / 2 - .45, 1.05];
  // the door you came in by, with the daylight outside
  const day = B('#dfe9ee', { map: repeatPic('sky_day', .14, .4) }); day.map.offset.set(.3, .15);
  put(r.g, box(1.7, 2.35, .04), S('#3b4246', .4, { metalness: .6 }), 0, 1.17, d / 2 - .1); put(r.g, new THREE.PlaneGeometry(1.5, 2.15), day, 0, 1.12, d / 2 - .13, 0, Math.PI); put(r.g, box(.06, 2.15, .05), S('#3b4246', .4, { metalness: .6 }), 0, 1.12, d / 2 - .15);
  return r;
}
// furniture that is also in the way
const solid = (G, r, x, z, w, d) => { const X = r.ox + x, Z = r.oz + z, a = w / 2, b = d / 2; for (const [p, q, s, t] of [[-a, -b, a, -b], [a, -b, a, b], [a, b, -a, b], [-a, b, -a, -b]]) G.physics.wall(X + p, Z + q, X + s, Z + t); };
function fan(r, x, z, y) { const f = new THREE.Group(); f.position.set(x, y, z); r.g.add(f); const m = S('#7a5b45', .5); put(f, cyl(.13, .15, .12), m); put(f, cyl(.015, .015, .34, 6), m, 0, .2, 0); for (let i = 0; i < 3; i++) { const b = box(.62, .014, .14); b.translate(.42, 0, 0); put(f, b, m, 0, 0, 0, 0, i * 2.094); } r.keep.push(f); return f; }

// ---------- the bank hall
function bankRoom(G, I) {
  const R = rng(31), granite = tex(canvas(256, 256, g => { g.fillStyle = '#c9c1b4'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1400; i++) { g.fillStyle = ['#8d8478', '#e8e2d6', '#a9a093'][i % 3]; g.fillRect(R() * 256, R() * 256, 2 + R() * 3, 2 + R() * 3); } g.strokeStyle = 'rgba(70,60,50,.55)'; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); })); granite.repeat.set(11, 9);
  const r = shell(I, 'bank', 1600, 16, 13, 3.2, ['#efe3c4', '#1f4f6b', '#c99a3a'], S('#ffffff', .25, { map: granite })), g = r.g, H = 3.2;
  const sign = signSheet(), wood = S('#ffffff', .5, { map: repeatPic('laminate_floor_02_diff', 1.4, .5) }), dark = S('#5b4334', .55), steel = S('#aeb4b8', .28, { metalness: .85 }), black = S('#1b1d20', .6), white = S('#f1eee6', .5), red = S('#9c2b25', .6), glass = S('#bfe3ee', .06, { transparent: true, opacity: .2, depthWrite: false }), brass = S('#c9a24a', .3, { metalness: .8 }), paper = S('#f4f0e2', .9), glow = flat('#fffbee'), green = S('#2f6b3c', .7), blue = S('#2c5876', .6);
  // counter with glass and three windows
  put(g, box(9.6, 1.05, .6, .03), wood, -2.6, .525, -1.9); put(g, box(9.8, .07, .82, .02), dark, -2.6, 1.085, -1.9); put(g, box(9.6, .1, .04), brass, -2.6, .86, -1.58); solid(G, r, -2.6, -1.9, 9.6, .7); shade(g, -2.6, -1.6, 10.4, 1.4);
  for (let i = 0; i < 4; i++) { const x = -7.4 + i * 3.2; put(g, box(.08, 1.15, .08), steel, x, 1.69, -1.95); }
  put(g, box(9.65, .07, .09), steel, -2.6, 2.28, -1.95);
  ['CASH', 'DEPOSIT', 'ENQUIRY (closed)'].forEach((t, i) => { const x = -5.8 + i * 3.2; for (const s of [-1, 1]) put(g, box(1.15, .88, .02), glass, x + s * .92, 1.57, -1.95); put(g, box(.72, .5, .02), glass, x, 1.86, -1.95); sign(g, 1.2, .22, 256, 48, q => { q.fillStyle = '#1f4f6b'; q.fillRect(0, 0, 256, 48); lines(q, [t], 128, 25, 0, '800 26px Arial', '#fff'); }, x, 2.46, -1.9); put(g, box(.5, .06, .3), black, x + .8, 1.15, -2.05); put(g, box(.42, .32, .04), black, x - .9, 1.34, -2.12, -.15); put(g, box(.34, .02, .24), paper, x + .45, 1.13, -1.7, 0, .2); });
  // behind the counter: chairs, files, a clock
  for (let i = 0; i < 3; i++) { const x = -5.8 + i * 3.2; put(g, box(.5, .08, .48, .02), blue, x, .48, -3.5); put(g, box(.5, .6, .08, .02), blue, x, .86, -3.76); put(g, cyl(.04, .04, .46, 8), steel, x, .23, -3.5); }
  for (let i = 0; i < 5; i++) { const x = -3.9 + i * .82; put(g, box(.76, 2.0, .42, .02), S('#8f9699', .5, { metalness: .4 }), x, 1, -6.2); for (let k = 0; k < 4; k++) put(g, box(.2, .04, .02), black, x, .35 + k * .47, -5.975); for (let k = 0; k < 3; k++) put(g, box(.2 + R() * .3, .08 + R() * .18, .3), [paper, red, green, S('#c7a45a', .9)][(i + k) % 4], x - .2 + k * .2, 2.08, -6.2, 0, R() * .4); }
  solid(G, r, -2.26, -6.2, 4.2, .5);
  put(g, cyl(.24, .24, .05, 24), white, .9, 2.55, -6.38, Math.PI / 2); put(g, box(.02, .16, .01), black, .9, 2.61, -6.34); put(g, box(.13, .02, .01), black, .96, 2.55, -6.34);
  // the token display that never moves
  put(g, box(1.7, .62, .1, .02), black, -2.6, 2.82, -2.0); sign(g, 1.6, .54, 256, 90, q => { q.fillStyle = '#140d0b'; q.fillRect(0, 0, 256, 90); lines(q, ['NOW SERVING', '013'], 128, 22, 42, ['700 20px Arial', '900 46px monospace'], ['#ffb347', '#ff4a36']); }, -2.6, 2.82, -1.94);
  // the manager's glass cabin
  for (const [w, x] of [[1.5, -7.25], [1.1, -4.85]]) { put(g, box(w, 2.3, .04), glass, x, 1.15, -3.5); put(g, box(w, .06, .08), steel, x, 2.32, -3.5); solid(G, r, x, -3.5, w, .08); } put(g, box(.04, 2.3, 2.9), glass, -4.3, 1.15, -4.95); put(g, box(.08, .06, 2.9), steel, -4.3, 2.32, -4.95); solid(G, r, -4.3, -4.95, .08, 2.9);
  put(g, box(1.7, .08, .8, .02), dark, -6.4, .76, -4.9); put(g, box(1.6, .7, .06), dark, -6.4, .38, -4.55); solid(G, r, -6.4, -4.8, 1.7, .8); shade(g, -6.4, -4.8, 2.4, 1.5);
  put(g, box(.6, .9, .1, .04), black, -6.4, .95, -5.95); put(g, box(.5, .34, .04), black, -6.9, 1.0, -4.9, 0, .3); put(g, box(.24, .01, .3), paper, -6.1, .805, -4.85); put(g, box(.09, .006, .09), S('#ffe45e', .8), -5.8, .806, -4.8);
  sign(g, .9, .2, 256, 56, q => { q.fillStyle = '#5a2430'; q.fillRect(0, 0, 256, 56); lines(q, ['BRANCH MANAGER'], 128, 29, 0, '800 24px Georgia', '#f6e7c8'); }, -7.25, 1.9, -3.47);
  // the vault: a round steel door in the back wall, with bundles behind it
  const VX = 5.2, VZ = -6.32;
  put(g, new THREE.CircleGeometry(1.16, 40), flat('#17120c'), VX, 1.35, -6.41);
  const note = [S('#7fae8c', .8), S('#c98f6b', .8), S('#9a8fc4', .8)];
  for (let s = 0; s < 3; s++) { put(g, box(1.8, .04, .14), steel, VX, .75 + s * .52, -6.34); for (let i = 0; i < 8; i++) for (let k = 0, n = 2 + (R() * 3 | 0); k < n; k++) { const x = VX - .74 + i * .21, y = .81 + s * .52 + k * .08; put(g, box(.17, .072, .1), note[(i + s) % 3], x, y, -6.33); put(g, box(.045, .076, .104), white, x, y, -6.33); } }
  put(g, new THREE.TorusGeometry(1.2, .1, 10, 44), steel, VX, 1.35, -6.33);
  const vault = new THREE.Group(); vault.position.set(VX - 1.18, 1.35, VZ + .14); g.add(vault);
  put(vault, cyl(1.12, 1.12, .2, 40), steel, 1.18, 0, 0, Math.PI / 2); put(vault, new THREE.TorusGeometry(.86, .045, 8, 40), S('#6d7377', .35, { metalness: .8 }), 1.18, 0, .11); for (let i = 0; i < 10; i++) put(vault, cyl(.055, .055, .06, 10), brass, 1.18 + Math.cos(i * .628) * .98, Math.sin(i * .628) * .98, .12, Math.PI / 2); put(vault, box(.18, .5, .14), black, 0, .45, .02); put(vault, box(.18, .5, .14), black, 0, -.45, .02);
  const wheel = new THREE.Group(); wheel.position.set(1.18, 0, .2); vault.add(wheel); put(wheel, new THREE.TorusGeometry(.4, .045, 8, 30), brass); for (let i = 0; i < 3; i++) put(wheel, cyl(.03, .03, .86, 8), brass, 0, 0, 0, 0, 0, i * 1.047); for (let i = 0; i < 6; i++) put(wheel, new THREE.SphereGeometry(.07, 10, 8), brass, Math.cos(i * 1.047) * .43, Math.sin(i * 1.047) * .43, 0); put(wheel, cyl(.12, .12, .12, 16), steel, 0, 0, .02, Math.PI / 2);
  r.keep.push(vault, wheel);
  sign(g, 1.9, .3, 256, 40, q => { q.fillStyle = '#111'; q.fillRect(0, 0, 256, 40); lines(q, ['STRONG ROOM  ·  STAFF ONLY'], 128, 21, 0, '800 16px Arial', '#ffd23a'); }, VX, 2.88, -6.4);
  // posters, calendar, notice
  const poster = (t, sub, bg, fg) => q => { q.fillStyle = bg; q.fillRect(0, 0, 256, 340); q.strokeStyle = fg; q.lineWidth = 6; q.strokeRect(12, 12, 232, 316); lines(q, t, 128, 78, 52, '900 44px Arial', fg); lines(q, sub, 128, 250, 24, '700 17px Arial', fg); };
  [[['LOAN LO', 'TENSION', 'LO'], ['(Take a loan, take stress)', 'EMI: your lifelong friend'], '#e9b949', '#3a2414'], [['KYC', 'KIYA?', 'PHIR SE'], ['(Did your KYC? Do it again)', 'Bring 6 photos'], '#1f4f6b', '#f6e7c8'], [['SAVE', 'TODAY'], ['Interest: 2.1 percent.', 'Lose slowly, with us.'], '#2f6b3c', '#f6e7c8']].forEach((p, i) => { sign(g, .95, 1.26, 256, 340, poster(...p), -7.9, 1.9, -1 + i * 2.1, 0, Math.PI / 2); });
  sign(g, 1.9, .95, 512, 256, q => { q.fillStyle = '#f7f3e6'; q.fillRect(0, 0, 512, 256); q.fillStyle = '#7b2418'; q.fillRect(0, 0, 512, 56); lines(q, ['STATE BANK OF CHAI'], 256, 29, 0, '900 34px Arial', '#fff'); lines(q, ['Pen is tied. Please do not take the string.', 'Lunch: 1:00 to 1:30 (in spirit, till 3:00)', 'Server is down since Tuesday.', 'Counter 3 was opened once, in 2019.'], 256, 94, 42, '700 22px Arial', '#222'); }, 7.9, 1.95, 1.2, 0, -Math.PI / 2);
  // queue posts and ropes, waiting bench, water, plants, slip desk
  for (const x of [-3.3, -1.5]) { for (let i = 0; i < 3; i++) { const z = .1 + i * 1.35; put(g, cyl(.035, .035, 1.0, 10), steel, x, .5, z); put(g, cyl(.16, .18, .05, 16), steel, x, .025, z); put(g, new THREE.SphereGeometry(.06, 10, 8), brass, x, 1.02, z); if (i < 2) put(g, cyl(.022, .022, 1.35, 8), red, x, .93, z + .675, Math.PI / 2); } solid(G, r, x, 1.45, .08, 2.7); }
  for (let i = 0; i < 4; i++) { const z = .4 + i * .62; put(g, box(.5, .07, .52, .02), blue, 7.4, .45, z); put(g, box(.08, .5, .52, .02), blue, 7.66, .75, z); } put(g, box(.06, .42, 2.3), steel, 7.4, .22, 1.33); solid(G, r, 7.45, 1.33, .7, 2.5); shade(g, 7.4, 1.33, 1.2, 3);
  put(g, box(.4, 1.0, .4, .04), white, 7.5, .5, 4.4); put(g, cyl(.17, .17, .42, 14), S('#5aa9d6', .1, { transparent: true, opacity: .6 }), 7.5, 1.23, 4.4); solid(G, r, 7.5, 4.4, .45, .45);
  for (const [x, z] of [[-7.4, 5.9], [7.4, 5.9], [3.4, -2.0]]) { put(g, cyl(.22, .17, .42, 12), S('#a5522e', .8), x, .21, z); for (let i = 0; i < 9; i++) put(g, new THREE.SphereGeometry(.13, 7, 5), green, x + (R() - .5) * .34, .55 + R() * .4, z + (R() - .5) * .34); solid(G, r, x, z, .45, .45); shade(g, x, z, .8, .8); }
  put(g, box(1.2, .06, .5, .02), wood, -6.3, 1.0, 3.6); put(g, box(.1, 1.0, .4), dark, -6.3, .5, 3.6); put(g, box(.2, .01, .28), paper, -6.5, 1.04, 3.6, 0, .3); put(g, cyl(.006, .006, .16, 5), blue, -6.15, 1.04, 3.65, 0, 0, Math.PI / 2); solid(G, r, -6.3, 3.6, 1.2, .5); shade(g, -6.3, 3.6, 1.8, 1);
  for (const x of [-5, -1, 3]) for (const z of [-4, .4, 4]) put(g, box(1.3, .04, .24), glow, x, H - .02, z);
  // cameras that sweep
  const cams = [[-7.6, 5.9, 2.4], [7.6, -2.2, -.9]].map(([x, z, a]) => { const c = new THREE.Group(); c.position.set(x, 2.85, z); g.add(c); put(c, box(.14, .14, .34, .03), white, 0, 0, .12, .35); put(c, cyl(.05, .05, .04, 12), black, 0, -.07, .3, Math.PI / 2 + .35); put(c, new THREE.SphereGeometry(.018, 6, 5), flat('#ff3020'), .05, .02, .31); put(c, box(.05, .24, .05), black, 0, .14, 0); c.userData.a = a; r.keep.push(c); return c; });
  // the lunch board that goes up on the counter
  const lunch = new THREE.Group(); lunch.position.set(-2.6, 1.42, -1.72); g.add(lunch); put(lunch, box(1.5, .6, .04, .02), S('#f7f3e6', .7)); sign(lunch, 1.42, .52, 512, 190, q => { q.fillStyle = '#f7f3e6'; q.fillRect(0, 0, 512, 190); lines(q, ['LUNCH BREAK', 'come after some time (which time? yes)'], 256, 70, 70, ['900 66px Arial', '700 24px Arial'], ['#a8261f', '#222']); }, 0, 0, .025); r.keep.push(lunch);
  r.light(-4, 2.9, -4.4, 12, 9); r.light(2.5, 2.9, -4.2, 13, 9); r.light(-4, 2.9, 1.5, 14, 11); r.light(3.5, 2.9, 1.5, 14, 11);
  fuse(r.keep);
  return { room: r, vault, wheel, cams, lunch, vaultAt: [VX, -5.0], counterAt: [-2.6, -.95] };
}

// ---------- cakes
const FLAVOURS = [['#3b1f14', '#f6efe2', '#b3121f'], ['#8e1b22', '#f7eede', '#8e1b22'], ['#d99a3b', '#b8721f', '#f6efe2'], ['#f3e9d8', '#fffaf0', '#c8283a'], ['#f0c93c', '#fff4c2', '#3f8f3a'], ['#2a140d', '#4a2416', '#d9a441'], ['#e8d5a8', '#5b2f1a', '#f6efe2'], ['#6b3a1e', '#8a4f26', '#c8283a'], ['#f28fb0', '#ffd3e2', '#6a3fa0'], ['#f2a23a', '#ffc45e', '#2f7d3a']];
export const FLAVOUR_NAMES = ['Black Forest', 'Red Velvet', 'Butterscotch', 'White Forest', 'Pineapple', 'Choco Truffle', 'Vancho', 'Plum Cake', 'Strawberry', 'Mango'];
const M = {}; const mat = c => M[c] ||= S(c, .55);
function cake(p, x, y, z, k, rad = .2, h = .13) {
  const [body, top, dot] = FLAVOURS[k % FLAVOURS.length], square = k % 4 === 3;
  put(p, cyl(rad + .035, rad + .035, .015, 20), mat('#d8c27a'), x, y + .008, z);
  put(p, square ? box(rad * 1.7, h, rad * 1.7, .02) : cyl(rad, rad, h, 22), mat(body), x, y + h / 2 + .015, z); put(p, square ? box(rad * 1.74, .025, rad * 1.74, .008) : cyl(rad * 1.02, rad * 1.02, .025, 22), mat(top), x, y + h + .02, z);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; put(p, new THREE.SphereGeometry(rad * .11, 7, 5), mat(i % 2 ? dot : top), x + Math.cos(a) * rad * .74, y + h + .05, z + Math.sin(a) * rad * .74); }
  put(p, new THREE.SphereGeometry(rad * .16, 8, 6), mat(dot), x, y + h + .06, z);
}
// the three tier display cake, as one group that can be carried; tiers can lose slices
export function giantCake() {
  const g = new THREE.Group(), tiers = [];
  put(g, cyl(.56, .56, .04, 30), mat('#c9a24a'), 0, .02, 0);
  [[.5, .3, '#fff3e4', '#f28fb0', 0], [.36, .27, '#f28fb0', '#fff3e4', .3], [.23, .24, '#fff3e4', '#6a3fa0', .57]].forEach(([r, h, body, trim, y]) => { const t = new THREE.Group(); t.position.y = .04 + y; g.add(t); tiers.push(t); put(t, cyl(r, r, h, 30), mat(body), 0, h / 2, 0); put(t, new THREE.TorusGeometry(r, .028, 8, 30), mat(trim), 0, h, 0, Math.PI / 2); put(t, new THREE.TorusGeometry(r + .005, .024, 8, 30), mat(trim), 0, .025, 0, Math.PI / 2); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; put(t, new THREE.SphereGeometry(.045, 8, 6), mat('#c8283a'), Math.cos(a) * r * .82, h + .035, Math.sin(a) * r * .82); } });
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; put(g, cyl(.012, .012, .14, 6), mat('#6fd0e8'), Math.cos(a) * .11, .92, Math.sin(a) * .11); put(g, new THREE.SphereGeometry(.022, 6, 5), flat('#ffb02e'), Math.cos(a) * .11, 1.01, Math.sin(a) * .11); }
  fuse([g]); return g;
}

// ---------- Cake World
function cakeRoom(G, I) {
  const R = rng(53), checker = tex(canvas(256, 256, g => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#d9c7a8' : '#f3ead6'; g.fillRect(x * 128, y * 128, 128, 128); g.strokeStyle = 'rgba(90,60,40,.4)'; g.lineWidth = 2; g.strokeRect(x * 128, y * 128, 128, 128); } grain(g, 256, 256, 10); })); checker.repeat.set(8, 7);
  const r = shell(I, 'cake', 1800, 12, 10, 3.1, ['#fbe9c8', '#7d2338', '#e0b15a'], S('#ffffff', .22, { map: checker })), g = r.g, H = 3.1;
  const sign = signSheet(), wood = S('#ffffff', .5, { map: repeatPic('laminate_floor_02_diff', 1.2, .4) }), maroon = S('#7d2338', .5), white = S('#f7f3ea', .45), steel = S('#b9bec2', .25, { metalness: .85 }), black = S('#1d1e21', .6), glass = S('#cfeaf2', .04, { transparent: true, opacity: .16, depthWrite: false }), lit = flat('#fff3d4'), tray = S('#c9ccd0', .35, { metalness: .7 }), puff = S('#c8862c', .7), crust = S('#a8641c', .75);
  // lit glass counter with two shelves of cakes
  const CX = -1.2, CZ = -2.2, L = 6.4;
  put(g, box(L, .52, .82, .03), maroon, CX, .26, CZ); put(g, box(L, .06, .04), S('#e0b15a', .35, { metalness: .7 }), CX, .46, CZ + .43); put(g, box(L, .03, .8), white, CX, .535, CZ); put(g, box(L - .04, .018, .5), white, CX, .88, CZ - .14); put(g, box(L, .04, .82), steel, CX, 1.27, CZ);
  put(g, box(L, .72, .012), glass, CX, .91, CZ + .41); for (const s of [-1, 1]) put(g, box(.012, .72, .8), glass, CX + s * L / 2, .91, CZ); for (let i = 0; i <= 4; i++) put(g, box(.035, .73, .035), steel, CX - L / 2 + i * L / 4, .91, CZ + .41);
  put(g, box(L - .1, .02, .03), lit, CX, 1.24, CZ + .36); put(g, box(L - .1, .012, .02), lit, CX, .868, CZ + .1);
  for (let i = 0; i < 10; i++) { const x = CX - L / 2 + .38 + i * .628; cake(g, x, .55, CZ + .16, i, .21, .14); cake(g, x, .89, CZ - .16, (i + 4) % 10, .17, .11); }
  solid(G, r, CX, CZ, L, .85); shade(g, CX, CZ + .15, L + .8, 1.6);
  sign(g, L, .2, 1024, 32, q => { q.fillStyle = '#fff8ea'; q.fillRect(0, 0, 1024, 32); FLAVOUR_NAMES.forEach((t, i) => lines(q, [t + '  ₹' + [60, 75, 55, 60, 45, 70, 65, 40, 60, 65][i]], 51 + i * 102.4, 17, 0, '700 13px Arial', '#5a1a28')); }, CX, .41, CZ + .432);
  // puffs and snacks on the counter end, till, jars
  put(g, box(1.5, 1.0, .82, .03), wood, 2.9, .5, CZ); put(g, box(1.6, .06, .9, .02), maroon, 2.9, 1.03, CZ); solid(G, r, 2.9, CZ, 1.5, .85); shade(g, 2.9, CZ + .1, 2.2, 1.5);
  put(g, box(.44, .2, .36, .03), black, 3.25, 1.16, CZ); put(g, box(.36, .22, .04), black, 3.25, 1.38, CZ - .14, -.25); sign(g, .3, .16, 64, 32, q => { q.fillStyle = '#0d2a1c'; q.fillRect(0, 0, 64, 32); lines(q, ['₹ 0.00'], 32, 17, 0, '700 13px monospace', '#6dffa0'); }, 3.25, 1.385, CZ - .112, -.25);
  put(g, box(.72, .4, .5), glass, 2.55, 1.28, CZ); for (const y of [1.09, 1.28]) { put(g, box(.66, .015, .42), tray, 2.55, y, CZ); for (let i = 0; i < 6; i++) { const x = 2.33 + (i % 3) * .22, z = CZ - .09 + (i / 3 | 0) * .18; put(g, new THREE.SphereGeometry(.075, 8, 6), y > 1.2 ? puff : crust, x, y + .035, z).scale.set(1.1, .5, .85); } }
  for (let i = 0; i < 3; i++) { put(g, cyl(.08, .08, .2, 12), glass, 2.35 + i * .2, 1.59, CZ - .1); for (let k = 0; k < 9; k++) put(g, new THREE.SphereGeometry(.028, 6, 4), mat(['#d23b5a', '#3f9e5a', '#e8b42a'][i]), 2.35 + i * .2 + (R() - .5) * .08, 1.52 + R() * .11, CZ - .1 + (R() - .5) * .08); }
  // back wall: name, menu boards, bread racks
  sign(g, 4.6, .62, 768, 104, q => { q.fillStyle = '#7d2338'; q.fillRect(0, 0, 768, 104); q.strokeStyle = '#e0b15a'; q.lineWidth = 6; q.strokeRect(6, 6, 756, 92); lines(q, ['CAKE WORLD'], 384, 44, 0, '900 58px Georgia', '#fff3d4'); lines(q, ['bakes · cakes · cool bar'], 384, 84, 0, 'italic 700 20px Georgia', '#e0b15a'); }, -1.2, 2.68, -4.9);
  [['CAKES (1 kg)', ['Black Forest .... 550', 'Butterscotch ..... 500', 'Red Velvet ....... 750', 'Plum ................. 400', 'Name on cake .. free']], ['HOT & SNACKS', ['Egg puffs ........... 18', 'Veg puffs ........... 15', 'Cream bun .......... 20', 'Samosa ................ 15', 'Chai ..................... 12']], ['COOL BAR', ['Lime juice ........... 20', 'Sharjah shake ..... 50', 'Falooda ................ 70', 'Ice cream ............. 30', 'Sorry, no credit']]].forEach(([t, rows], i) => sign(g, 1.5, 1.1, 300, 220, q => { q.fillStyle = '#20302a'; q.fillRect(0, 0, 300, 220); q.strokeStyle = '#c99a5a'; q.lineWidth = 8; q.strokeRect(4, 4, 292, 212); lines(q, [t], 150, 30, 0, '900 24px Arial', '#ffd76a'); lines(q, rows, 24, 66, 32, '700 19px Arial', '#f4f0e2', 'left'); }, -2.9 + i * 1.7, 1.75, -4.9));
  for (let s = 0; s < 3; s++) { put(g, box(1.7, .04, .4), wood, 3.6, .9 + s * .52, -4.7); for (let i = 0; i < 5; i++) { const x = 2.92 + i * .34; if (s === 2) put(g, cyl(.09, .09, .26, 10), mat(['#d23b5a', '#e8b42a', '#3f7fae', '#3f9e5a', '#a24fb0'][i]), x, 2.09, -4.7); else put(g, box(.28, .14, .2, .06), s ? puff : crust, x, .99 + s * .52, -4.7); } }
  // chest freezer with a glass lid, and a drinks cooler
  put(g, box(.8, .82, 1.7, .05), white, 5.5, .41, -.6); put(g, box(.7, .02, 1.6), glass, 5.5, .88, -.6); for (let i = 0; i < 10; i++) put(g, cyl(.13, .11, .16, 12), mat(FLAVOURS[i][1]), 5.34 + (i % 2) * .32, .76, -1.24 + (i / 2 | 0) * .32); sign(g, 1.5, .36, 320, 76, q => { q.fillStyle = '#1f6fb0'; q.fillRect(0, 0, 320, 76); lines(q, ['ICE CREAM  from ₹30'], 160, 40, 0, '900 27px Arial', '#fff'); }, 5.09, .46, -.6, 0, -Math.PI / 2); solid(G, r, 5.5, -.6, .85, 1.75); shade(g, 5.4, -.6, 1.4, 2.4);
  put(g, box(.6, 1.9, .9, .04), black, 5.6, .95, -3.2); put(g, box(.02, 1.6, .78), glass, 5.27, 1.02, -3.2); put(g, box(.02, .06, .8), lit, 5.3, 1.84, -3.2); for (let s = 0; s < 3; s++) for (let i = 0; i < 4; i++) put(g, cyl(.06, .06, .3, 10), mat(['#d23b2a', '#f09a1a', '#2f7d3a', '#e8e4da'][(i + s) % 4]), 5.38, .45 + s * .48, -3.48 + i * .19); solid(G, r, 5.6, -3.2, .65, .95);
  // tables and chairs
  const red = S('#b3352c', .5);
  const chair = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); put(g, box(.42, .05, .42, .02), red, x, .45, z, 0, a); put(g, box(.42, .46, .045, .02), red, x - s * .2, .74, z - c * .2, 0, a); for (const e of [-1, 1]) for (const f of [-1, 1]) put(g, cyl(.018, .022, .45, 6), red, x + e * .17 * c + f * .17 * s, .22, z - e * .17 * s + f * .17 * c); };
  const tables = [[-3.9, .4], [3.1, 1.2], [3.4, 3.4]]; for (const [x, z] of tables) { put(g, cyl(.46, .46, .04, 28), white, x, .73, z); put(g, cyl(.47, .47, .025, 28), steel, x, .715, z); put(g, cyl(.04, .04, .7, 8), steel, x, .36, z); put(g, cyl(.26, .3, .04, 18), steel, x, .02, z); chair(x - .72, z, Math.PI / 2); chair(x + .72, z, -Math.PI / 2); shade(g, x, z, 2.2, 1.4); solid(G, r, x, z, .8, .8); }
  cake(g, -3.9, .75, .4, 0, .12, .08); put(g, cyl(.035, .028, .09, 10), white, -3.65, .8, .55); put(g, cyl(.1, .1, .012, 16), white, 3.1, .757, 1.2); put(g, new THREE.SphereGeometry(.06, 8, 6), puff, 3.1, .79, 1.2).scale.y = .6;
  // windows at the front, lamps over the counter, plant
  const sky = B('#e9f1f4', { map: repeatPic('sky_day', .2, .35) }); for (const x of [-3.4, 3.4]) { put(g, new THREE.PlaneGeometry(2.6, 1.5), sky, x, 1.65, 4.9, 0, Math.PI); for (const e of [-1.32, -.44, .44, 1.32]) put(g, box(.06, 1.56, .06), white, x + e, 1.65, 4.88); for (const y of [.88, 2.43]) put(g, box(2.7, .06, .06), white, x, y, 4.88); sign(g, 2.5, .34, 384, 52, q => { q.fillStyle = '#fff3d4'; q.fillRect(0, 0, 384, 52); lines(q, [x < 0 ? 'EGGLESS ALSO AVAILABLE' : 'ORDER 1 DAY BEFORE'], 192, 28, 0, '900 26px Arial', '#7d2338'); }, x, 2.66, 4.88, 0, Math.PI); }
  for (let i = 0; i < 5; i++) { const x = CX - 2.6 + i * 1.3; put(g, cyl(.006, .006, .5, 5), black, x, H - .25, CZ + .1); put(g, new THREE.ConeGeometry(.17, .17, 18, 1, true), S('#7d2338', .4, { side: THREE.DoubleSide }), x, H - .56, CZ + .1); put(g, new THREE.SphereGeometry(.065, 10, 8), lit, x, H - .62, CZ + .1); }
  for (const [x, z] of [[-3, 2], [2.6, 2.4], [2.6, -3.6], [-4, -3.6]]) put(g, box(.9, .03, .9), lit, x, H - .02, z);
  const blade = fan(r, 0, 1.4, 2.72);
  // the display cake on its stand near the window
  const SX = -4.2, SZ = 3.1; put(g, cyl(.62, .62, .05, 30), white, SX, .68, SZ); put(g, cyl(.07, .07, .66, 12), steel, SX, .34, SZ); put(g, cyl(.35, .4, .05, 20), steel, SX, .025, SZ); solid(G, r, SX, SZ, 1.0, 1.0); shade(g, SX, SZ, 1.9, 1.9);
  sign(g, .7, .22, 224, 70, q => { q.fillStyle = '#fff8ea'; q.fillRect(0, 0, 224, 70); lines(q, ['DISPLAY ONLY', 'please do not run away with it'], 112, 22, 28, ['900 24px Arial', '700 13px Arial'], '#7d2338'); }, SX, .52, SZ + .64, -.25);
  const big = giantCake(); big.position.set(SX, .7, SZ); g.add(big);
  r.keep.push(big);
  r.light(-3, 2.7, -2.4, 11, 8); r.light(1.2, 2.7, -2.4, 11, 8); r.light(-3, 2.7, 2.2, 12, 9); r.light(2.8, 2.7, 2.2, 12, 9);
  fuse(r.keep);
  return { room: r, big, fan: blade, stand: [SX, SZ], counterAt: [CX, -1.25], tillAt: [2.9, -1.25], tables };
}

// ---------- outdoors
function spotNear(G, ax, az) { // flat, off the road, clear of walls and doors, nearest to the wished place
  const T = G.terrain, roads = T.lines.filter(l => ['service', 'unclassified', 'residential', 'tertiary'].includes(l.r.k));
  const road = (x, z) => { let d = 1e9, q = null; for (const l of roads) for (let i = 1; i < l.P.length; i++) { const a = l.P[i - 1], b = l.P[i], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))), e = Math.hypot(x - a[0] - u * t, z - a[1] - v * t) - l.hw; if (e < d) { d = e; q = [a[0] + u * t, a[1] + v * t]; } } return [d, q]; };
  for (let rad = 0; rad < 40; rad += 1.5) for (let a = 0; a < 6.28; a += rad ? 1.6 / rad : 7) {
    const x = ax + Math.cos(a) * rad, z = az + Math.sin(a) * rad; if (G.physics.blocked(x, z, 2.4) || T.surface(x, z) === 'road' || G.data.buildings.some(b => inside(b.p, x, z) || polyDist(b.p, x, z) < 2.6)) continue;
    const [d, q] = road(x, z); if (d < 2 || Object.values(G.places).some(p => Math.hypot(p.x - x, p.z - z) < 5.5)) continue;
    const h = G.heightAt(x, z); if ([[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].some(([i, j]) => Math.abs(G.heightAt(x + i, z + j) - h) > .4)) continue;
    return { x, z, h: Math.atan2(q[0] - x, q[1] - z) };
  }
  return null;
}
function outdoorArt() { // one picture holds every outdoor sign
  const t = text(1024, 512, g => {
    g.fillStyle = '#0d5a8a'; g.fillRect(0, 0, 512, 128); lines(g, ['ATM', 'STATE BANK OF CHAI'], 256, 48, 55, ['900 72px Arial', '800 30px Arial'], ['#fff', '#ffd76a']);
    g.fillStyle = '#0b2030'; g.fillRect(512, 0, 512, 256); lines(g, ['Swagat hai (Welcome)', 'Insert card.', 'Insert patience.', 'Cash available: maybe'], 768, 44, 56, ['800 40px Arial', '700 34px Arial'], '#9fe8ff');
    g.fillStyle = '#7b2418'; g.fillRect(0, 128, 512, 128); g.strokeStyle = '#ffd76a'; g.lineWidth = 8; g.strokeRect(6, 134, 500, 116); lines(g, ['STATE BANK OF CHAI', 'IISER campus branch (fictional)'], 256, 180, 46, ['900 42px Arial', '700 24px Arial'], ['#fff', '#ffd76a']);
    g.fillStyle = '#f7f3e6'; g.fillRect(0, 256, 512, 256); lines(g, ['BANKING HOURS', '10:00 to 4:00', 'Lunch 1:00 to 1:30', 'Server: down', 'Please remove helmet and banana'], 256, 292, 46, ['900 38px Arial', '700 30px Arial'], '#222');
    g.fillStyle = '#16222b'; g.fillRect(512, 256, 512, 256); g.fillStyle = '#2e4b5c'; g.fillRect(540, 276, 200, 236); g.fillRect(790, 276, 200, 236); g.fillStyle = 'rgba(190,230,255,.22)'; g.beginPath(); g.moveTo(560, 500); g.lineTo(700, 290); g.lineTo(730, 290); g.lineTo(590, 500); g.fill(); lines(g, ['PUSH'], 765, 400, 0, '800 20px Arial', '#fff');
  });
  const m = new THREE.MeshBasicMaterial({ map: t, color: '#d6d6d6' });
  const pane = (w, h, x0, y0, x1, y1) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / 1024, 1 - (y0 + (1 - uv.getY(i)) * (y1 - y0)) / 512); return g; };
  return { m, atm: () => pane(2.1, .52, 0, 0, 512, 128), screen: () => pane(.52, .34, 512, 0, 1024, 256), bank: w => pane(w, w / 4, 0, 128, 512, 256), hours: () => pane(.9, .45, 0, 256, 512, 512), doors: () => pane(2.2, 2.5, 512, 256, 1024, 512) };
}
function atmCabin(G, art, at) {
  const g = new THREE.Group(), y = G.heightAt(at.x, at.z); g.position.set(at.x, y, at.z); g.rotation.y = at.h; G.scene.add(g);
  const steel = S('#aeb4b8', .3, { metalness: .8 }), blue = S('#0d5a8a', .5), white = S('#eef0ee', .5), black = S('#17181a', .6), floor = S('#8d8a84', .7), glass = S('#a9d8e8', .05, { transparent: true, opacity: .24, depthWrite: false }), red = S('#c0392b', .6);
  put(g, box(2.3, .5, 2.1), floor, 0, -.17, 0); for (const x of [-1.08, 1.08]) for (const z of [-.98, .98]) put(g, box(.09, 2.45, .09), steel, x, 1.3, z);
  put(g, box(2.35, .14, 2.15, .02), white, 0, 2.6, 0); put(g, box(2.3, .52, .1), blue, 0, 2.92, 1.02); put(g, art.atm(), art.m, 0, 2.92, 1.08); put(g, box(2.3, .52, 2.0), blue, 0, 2.92, -.04);
  put(g, box(2.1, 2.3, .02), glass, 0, 1.3, -.98); for (const x of [-1.08, 1.08]) { put(g, box(.02, 2.3, 1.9), glass, x, 1.3, 0); put(g, box(.04, .06, 1.9), steel, x, 1.1, 0); }
  for (const x of [-.86, .86]) put(g, box(.4, 2.3, .02), glass, x, 1.3, .98);
  put(g, box(.8, 1.5, .5, .04), blue, 0, .83, -.66); put(g, box(.64, .46, .05), black, 0, 1.36, -.4, -.14); put(g, art.screen(), art.m, 0, 1.362, -.368, -.14); put(g, box(.44, .04, .22), steel, 0, 1.02, -.34, .35); for (let i = 0; i < 12; i++) put(g, box(.06, .018, .045), black, -.1 + (i % 3) * .1, 1.075 - (i / 3 | 0) * .022, -.4 + (i / 3 | 0) * .056, .35); put(g, box(.34, .05, .06), black, 0, .82, -.4); put(g, box(.1, .02, .04), S('#36e07a', .4, { emissive: '#36e07a', emissiveIntensity: .8 }), .27, 1.02, -.4);
  put(g, new THREE.SphereGeometry(.09, 12, 8, 0, 6.3, Math.PI / 2, Math.PI / 2), black, .72, 2.53, -.6); put(g, box(.24, .02, .3), white, .7, .09, .2, 0, .5); put(g, cyl(.13, .11, .36, 10), S('#3f6b3c', .7), -.8, .26, -.6);
  // the guard's plastic chair, out front and to one side
  const cx = 1.75, cz = .75; put(g, box(.44, .05, .44, .02), red, cx, .45, cz); put(g, box(.44, .42, .04, .02), red, cx, .72, cz - .22, -.08); for (const a of [-.18, .18]) for (const b of [-.18, .18]) put(g, cyl(.02, .026, .45, 6), red, cx + a, .22, cz + b);
  fuse([g]);
  const c = Math.cos(at.h), s = Math.sin(at.h), w = (lx, lz) => [at.x + c * lx + s * lz, at.z - s * lx + c * lz];
  for (const [a, b, d, e] of [[-1.15, -1.05, 1.15, -1.05], [-1.15, -1.05, -1.15, 1], [1.15, -1.05, 1.15, 1], [-1.15, 1, -.65, 1], [.65, 1, 1.15, 1]]) G.physics.wall(...w(a, b), ...w(d, e));
  const front = w(0, .25), chair = w(cx, cz);
  return { g, x: front[0], z: front[1], h: at.h, y, guard: { x: chair[0], z: chair[1], h: at.h }, out: w(0, 2.2) };
}
function bankFront(G, art) {
  const b = G.data.buildings.find(q => /Shopping/.test(q.n || '')), door = G.places.shopping?.door; if (!b) return null;
  let P = b.p; if (area(P) < 0) P = [...P].reverse();
  let best = null, bs = -1e9;
  for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 7) continue; const dx = (c[0] - a[0]) / L, dz = (c[1] - a[1]) / L;
    for (const sg of [1, -1]) for (let t = 4; t <= L - 3; t += 2.5) { const x = a[0] + dx * t, z = a[1] + dz * t, nx = dz * sg, nz = -dx * sg; if (G.data.buildings.some(o => inside(o.p, x + nx * 1.2, z + nz * 1.2) || inside(o.p, x + nx * 3.4, z + nz * 3.4)) || !inside(b.p, x - nx * .5, z - nz * .5) || G.physics.blocked(x + nx * 1.6, z + nz * 1.6, 1) || G.physics.blocked(x + nx * 3.4, z + nz * 3.4, 1) || !G.physics.blocked(x - nx * .2, z - nz * .2, .35)) continue;
      const far = door ? Math.hypot(x - door.x, z - door.z) : 30; if (far < 11) continue; let road = 1e9; for (const l of G.terrain.lines) for (const p of l.P) road = Math.min(road, Math.hypot(p[0] - x - nx * 5, p[1] - z - nz * 5));
      const slope = Math.abs(G.heightAt(x + nx * 2, z + nz * 2) - b.base), sc = -road - slope * 12 - far * .1; if (sc > bs) { bs = sc; best = { x, z, nx, nz }; } } }
  if (!best) return null;
  const { x, z, nx, nz } = best, y = G.heightAt(x + nx * 1.4, z + nz * 1.4), g = new THREE.Group(); g.position.set(x + nx * .42, y, z + nz * .42); g.rotation.y = Math.atan2(nx, nz); G.scene.add(g);
  const wall = S('#e7dcc0', .85), maroon = S('#7b2418', .6), steel = S('#aeb4b8', .3, { metalness: .8 }), black = S('#17181a', .6), white = S('#eef0ee', .5), step = S('#8d8a84', .8);
  put(g, box(5.6, 4.6, .6), wall, 0, 1.6, -.23); put(g, box(5.8, .2, .5), maroon, 0, 3.94, .08); put(g, art.bank(5.2), art.m, 0, 3.15, .1); put(g, box(5.3, 1.38, .08), maroon, 0, 3.15, .03);
  put(g, box(2.4, 2.65, .1), steel, -.4, 1.32, .07); put(g, art.doors(), art.m, -.4, 1.27, .13);
  put(g, art.hours(), art.m, 1.75, 1.55, .09); put(g, box(1.0, .55, .04), maroon, 1.75, 1.55, .055);
  put(g, box(.16, .16, .32, .03), white, -2.35, 2.35, .24, .35); put(g, cyl(.05, .05, .04, 10), black, -2.35, 2.29, .41, Math.PI / 2 + .35); put(g, box(3.4, .16, .8), step, -.4, .02, .45); put(g, box(3.0, .08, .9), maroon, -.4, 2.74, .45, .12);
  fuse([g]);
  // the marker sits in front of the painted door, which is a little left of the middle
  G.places.bank = { id: 'bank', name: 'State Bank of Chai', x: x + nx * 1.8 - nz * .4, z: z + nz * 1.8 + nx * .4, heading: Math.atan2(nx, nz), kind: 'other', door: { x, z, nx, nz, dx: -nz, dz: nx }, base: y };
  return { g, y };
}

export function createShops(G, I) {
  G.physics.layer(1); const bank = bankRoom(G, I), shop = cakeRoom(G, I); G.physics.layer(0);
  const art = outdoorArt(), front = bankFront(G, art), atms = [];
  const sh = G.places.shopping, gate = G.places.gate;
  for (const [id, name, p, off] of [['atm1', 'ATM at the Shopping Complex', sh, [9, 4]], ['atm2', 'ATM at the Main Gate', gate, [7, -6]]]) { if (!p) continue; const at = spotNear(G, p.x + off[0], p.z + off[1]); if (!at) continue; const c = atmCabin(G, art, at); c.id = id; c.name = name; atms.push(c); }
  return { bank, shop, front, atms };
}
