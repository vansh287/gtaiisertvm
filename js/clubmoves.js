// Dancing, in time with the song: every move is a function of the beat, built from the actor's own knees, hands and legs.
import * as THREE from 'three';

const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), ax = new THREE.Vector3(), L = new THREE.Vector3(), R = new THREE.Vector3(), foot = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
const turn = (d, bone, axis, a) => { if (!bone || Math.abs(a) < .01) return; bone.getWorldQuaternion(q2); q1.setFromAxisAngle(ax.copy(axis).applyQuaternion(d.h.group.quaternion), a); q1.multiply(q2); bone.parent.getWorldQuaternion(q3).invert(); bone.quaternion.copy(q3.multiply(q1)); bone.updateMatrixWorld(true); };

// a dancer: an actor with its place on the floor, its own size and its own way of being slightly off
export function dancer(h, x, y, z, face, off = 0, amp = 1) {
  h.group.position.set(x, y, z); h.group.rotation.set(0, face, 0); h.group.updateMatrixWorld(true);
  h.setPose('idle', 0, .016); h.group.updateMatrixWorld(true); h.head.getWorldPosition(ax);
  return { h, x, y, z, face, off, amp, k: Math.max(.9, Math.min(1.12, (ax.y - y) / 1.6)), spine: h.bone('Bip01_Spine1') || h.bone('Bip01_Spine'), neck: h.bone('Bip01_Neck'), shade: h.shade, move: 'two', seed: Math.random() * 9 | 0 };
}

const PI = Math.PI, sin = Math.sin, abs = Math.abs, frac = v => v - Math.floor(v), mod = (v, n) => ((v % n) + n) % n;
const ROBOT = [[.48, 1.42, .1, -.28, 1.76, .3], [.28, 1.78, .32, -.48, 1.42, .08], [.22, 1.2, .48, -.24, 1.6, .34], [.48, 1.42, .06, -.48, 1.42, .06], [.16, 1.62, .4, -.4, 1.1, .18], [.44, 1.75, .08, -.2, 1.12, .44]];
// each move fills m: crouch, lean, split, twist, nod, side step, forward step, hop, both hands and maybe one foot
const m = { drop: 0, lean: 0, split: 0, twist: 0, look: 0, sx: 0, sz: 0, hop: 0, leg: 0, fx: 0, fy: 0, fz: 0, hands: true };
const hands = (a, b, c, d, e, f) => { L.set(a, b, c); R.set(d, e, f); };
const MOVE = {
  two(b, a) { const s = sin(PI * b), c = abs(s); m.sx = s * .17 * a; m.drop = .02 + .075 * (1 - c) * a; m.twist = s * .22; hands(.22 + .07 * s, 1.12 + .14 * c * a, .32, -.22 + .07 * s, 1.12 + .14 * c * a, .32); if (c > .25) { m.leg = s > 0 ? -1 : 1; m.fx = m.leg * .11; m.fy = .08 + .1 * c; m.fz = .06; } },
  bhangra(b, a) { const sh = abs(sin(2 * PI * b)) * .09 * a, f = frac(b), k = sin(PI * f), s = (Math.floor(b) & 1) ? 1 : -1; m.drop = .03 + .09 * (1 - k) * a; m.twist = .2 * sin(PI * b / 2); m.look = .18 * sin(PI * b / 2); hands(.4, 1.72 + sh, .14, -.4, 1.72 + sh, .14); m.leg = s; m.fx = s * .17; m.fy = .1 + .3 * k * a; m.fz = .14 * k; },
  clap(b, a) { const k = Math.pow(abs(Math.cos(PI * b)), 3), x = .5 - .47 * k, y = 1.72 + .24 * k; m.drop = .02 + .08 * k * a; m.sx = sin(PI * b / 2) * .08; hands(x, y, .14, -x, y, .14); },
  wiper(b, a) { const w = sin(PI * b) * a; m.drop = .34 + .05 * abs(w); m.lean = .34; m.split = .06; m.twist = w * .45; hands(.34, 1.02, -.08, .52 * w - .08, .52, .46); },
  robot(b) { const i = Math.floor(b * 2), f = Math.min(1, frac(b * 2) * 3.4), A = ROBOT[mod(i * 5 + 1, 6)], B = ROBOT[mod((i + 1) * 5 + 1, 6)], k = f * f * (3 - 2 * f), v = n => A[n] + (B[n] - A[n]) * k; hands(v(0), v(1), v(2), v(3), v(4), v(5)); m.twist = (((i + 1) % 3) - 1) * .36; m.look = ((i % 3) - 1) * -.5; m.drop = .07; },
  jump(b, a) { const f = frac(b), k = sin(PI * f); m.hop = .27 * k * a; m.drop = .16 * (1 - k) * (1 - k); const p = .14 * k; hands(.28, 1.86 + p, .12, -.28, 1.86 + p, .12); },
  shy(b) { const t = b - .24, s = sin(PI * t), wave = Math.floor(b / 4) % 4 === 3; m.sx = s * .055; m.drop = .015 + .025 * (1 - abs(s)); m.look = sin(b * .42) * .7; hands(.19, 1.02, .16, wave ? -.38 : -.18, wave ? 1.52 + .08 * sin(PI * b * 2) : 1.04 + .03 * s, wave ? .22 : .17); },
  nagin(b, a) { const w = sin(PI * b) * .22 * a, c = abs(sin(PI * b)); hands(w + .05, 1.98, .16, w - .05, 1.98, .16); m.drop = .1 + .07 * (1 - c); m.twist = .4 * sin(PI * b / 2); m.sx = -w * .5; m.look = w; m.lean = .06; },
  bulb(b, a) { const c = Math.cos(PI * b * 2) * .09, s = sin(PI * b * 2) * .09, h = abs(sin(PI * b)); hands(.4 + c, 1.8 + .1 * h, .18 + s, -.4 - c, 1.8 + .1 * h, .18 - s); m.drop = .03 + .09 * (1 - h) * a; m.twist = .18 * sin(PI * b / 2); },
  freeze(b, a, d) { m.split = .28; m.drop = .14; const v = d.seed % 3; m.twist = v === 1 ? -.5 : .5; m.look = -m.twist; if (v === 0) hands(.55, 1.9, .1, .02, 1.5, .34); else if (v === 1) hands(.04, 1.44, .3, -.5, 1.9, .06); else hands(.46, 1.62, .22, -.46, 1.08, .26); },
  stumble(b) { m.drop = .24; m.lean = .3; m.look = sin(b * 9) * .3; hands(.15, 1.5, .24, -.15, 1.5, .24); },
  // the DJ: one hand on the headphones, one on the deck; both up on the big bars
  deck(b) { const up = Math.floor(b / 4) % 8 === 7, c = abs(sin(PI * b)); m.drop = .02 + .035 * (1 - c); m.look = .12 * sin(PI * b / 4); if (up) hands(.42, 1.9 + .1 * c, .1, -.42, 1.9 + .1 * c, .1); else { hands(.14, 1.6, .02, -.24 + .06 * sin(PI * b * 2), 1.08, .42); m.twist = .08 * sin(PI * b / 2); } },
  cross() { hands(-.1, 1.24, .22, .1, 1.28, .25); },
  sticks(b) { const a = Math.max(0, 1 - frac(b) * 2.4), a2 = Math.max(0, 1 - frac(b * 2 + .5) * 2.4); hands(.34, 1.2 - .2 * a, .34, -.34, 1.2 - .2 * a2, .34); m.drop = .04 + .06 * a; m.twist = .12 * sin(PI * b / 2); m.sx = sin(PI * b / 4) * .1; }
};
export const MOVES = Object.keys(MOVE).slice(0, 9);

export function dance(d, move, beat, dt, still) {
  const h = d.h, b = beat + d.off;
  m.drop = m.lean = m.split = m.twist = m.look = m.sx = m.sz = m.hop = m.leg = 0;
  (MOVE[move] || MOVE.two)(b, d.amp, d);
  const c = Math.cos(d.face), s = Math.sin(d.face);
  h.group.position.set(d.x + c * m.sx + s * m.sz, d.y + m.hop, d.z - s * m.sx + c * m.sz); h.group.rotation.y = d.face;
  h.setPose('idle', 0, still ? 0 : dt);
  if (m.drop > .01 || m.split) h.stance(m.drop, m.lean, m.split); else { h.wake(); h.group.updateMatrixWorld(true); }
  turn(d, d.spine, UP, m.twist); turn(d, d.neck, UP, m.look);
  if (move === 'wiper' || move === 'stumble') turn(d, d.spine, X, m.lean * .8);
  const k = d.k, drop = m.drop * .8; L.y = L.y * k - drop; R.y = R.y * k - drop; h.hands(L, R);
  if (m.leg) { foot.set(m.fx, m.fy, m.fz); h.group.updateMatrixWorld(true); h.group.localToWorld(foot); h.leg(m.leg, foot); }
  if (d.shade) d.shade.visible = false;
}
