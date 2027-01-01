// Procedural humans, macaques and the campus NPC population.
import * as THREE_NS from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CAST, caption } from './lines.js';
import { createMinds } from './minds.js';
import { castActor, castSpec } from './actors.js';

const PI = Math.PI;
let sharedMat = null;
function material(T) {
  if (!sharedMat) sharedMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  return sharedMat;
}

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shade(T, hex, k) { return new T.Color(hex).multiplyScalar(k).getHex(); }

// A small geometry kit: every primitive gets vertex colours and can be merged.
function kit(T) {
  const col = new T.Color();
  function paint(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    g.deleteAttribute('uv');
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    col.set(color);
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    return g;
  }
  return {
    paint,
    // profile: [[radius, y], ...] ordered bottom to top
    lathe(profile, color, seg = 14, sx = 1, sz = 1, x = 0, y = 0, z = 0, phiStart = 0, phiLength = PI * 2) {
      const pts = profile.map(p => new T.Vector2(p[0], p[1]));
      const g = new T.LatheGeometry(pts, seg, phiStart, phiLength);
      g.scale(sx, 1, sz);
      return paint(g, color, x, y, z);
    },
    ball(r, color, sx, sy, sz, x, y, z, ws = 12, hs = 9, rx = 0, ry = 0, rz = 0) {
      const g = new T.SphereGeometry(r, ws, hs);
      g.scale(sx, sy, sz);
      return paint(g, color, x, y, z, rx, ry, rz);
    },
    dome(r, color, sx, sy, sz, x, y, z, thetaStart, thetaLength, rx = 0, ws = 22, hs = 9, phiStart = 0, phiLength = PI * 2) {
      const g = new T.SphereGeometry(r, ws, hs, phiStart, phiLength, thetaStart, thetaLength);
      g.scale(sx, sy, sz);
      return paint(g, color, x, y, z, rx);
    },
    cap(r, len, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, rad = 8) {
      const g = new T.CapsuleGeometry(r, len, 3, rad);
      g.scale(sx, sy, sz);
      return paint(g, color, x, y, z, rx, ry, rz);
    },
    box(w, h, d, color, x, y, z, rx = 0, ry = 0, rz = 0) {
      return paint(new T.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz);
    },
    cyl(r1, r2, h, color, x, y, z, rx = 0, ry = 0, rz = 0, seg = 10, open = false) {
      return paint(new T.CylinderGeometry(r1, r2, h, seg, 1, open), color, x, y, z, rx, ry, rz);
    },
    torus(r, tube, color, x, y, z, rx = 0, ry = 0, rz = 0, arc = PI * 2, seg = 18, sx = 1, sy = 1, sz = 1) {
      const g = new T.TorusGeometry(r, tube, 6, seg, arc);
      g.scale(sx, sy, sz);
      return paint(g, color, x, y, z, rx, ry, rz);
    },
    mesh(parts, parent, T2 = T) {
      const merged = mergeGeometries(parts, false);
      for (const p of parts) p.dispose();
      merged.computeBoundingSphere();
      const m = new T2.Mesh(merged, material(T2));
      m.castShadow = true;
      m.receiveShadow = false;
      parent.add(m);
      return m;
    }
  };
}

function buildHead(T, K, o, rand) {
  const p = [];
  const skin = o.skin, hair = o.hair;
  const dark = shade(T, skin, 0.8);
  // skull, jaw, neck
  p.push(K.ball(0.105, skin, 0.95, 1.12, 1.02, 0, 0.125, 0, 26, 20));
  p.push(K.ball(0.08, skin, o.female ? 0.9 : 1.0, 0.72, 0.98, 0, 0.074, 0.017, 18, 12));
  p.push(K.cyl(0.044, 0.05, 0.11, skin, 0, 0.022, -0.004, 0, 0, 0, 12, true));
  for (const s of [-1, 1]) {
    p.push(K.ball(0.026, skin, 0.42, 1.0, 0.7, s * 0.1, 0.12, -0.004, 10, 8));
    p.push(K.ball(0.012, dark, 0.35, 1.0, 0.7, s * 0.109, 0.12, 0.0, 8, 6));
    p.push(K.ball(0.017, 0xf2eee8, 1.05, 0.68, 0.5, s * 0.037, 0.134, 0.095, 12, 8));
    p.push(K.ball(0.0072, 0x2a160c, 1, 1, 0.6, s * 0.036, 0.134, 0.103, 8, 6));
    p.push(K.ball(0.0034, 0x050302, 1, 1, 0.6, s * 0.036, 0.134, 0.1068, 6, 4));
    p.push(K.torus(0.019, 0.0028, dark, s * 0.037, 0.134, 0.099, 0, 0, 0, PI, 10, 1, 0.75, 1));
    p.push(K.cap(0.0045, 0.03, shade(T, hair, 0.8), s * 0.038, 0.161, 0.1, 0, 0, PI / 2 + s * 0.1));
  }
  // nose
  p.push(K.cap(0.01, 0.03, skin, 0, 0.116, 0.103, -0.3, 0, 0));
  p.push(K.ball(0.0135, skin, 1.15, 0.8, 0.9, 0, 0.098, 0.108, 10, 8));
  // mouth
  const lip = o.female ? 0xa0444a : shade(T, skin, 0.62);
  p.push(K.cap(0.0047, 0.03, lip, 0, 0.066, 0.096, 0, 0, PI / 2));
  p.push(K.cap(0.0042, 0.022, shade(T, lip, 1.12), 0, 0.058, 0.093, 0, 0, PI / 2));

  const style = o.cap ? 'short' : (o.hairStyle || 'short');
  const hy = 0.128;
  if (style !== 'bald') {
    p.push(K.dome(0.109, hair, 0.99, 1.13, 1.05, 0, hy, -0.004, 0, PI * 0.5, -0.5));
    // back and sides of the hairline
    p.push(K.dome(0.108, hair, 0.99, 1.1, 1.04, 0, hy, -0.005, PI * 0.3, PI * 0.36, 0, 18, 6, PI * 1.08, PI * 0.84));
    // sideburns
    for (const s of [-1, 1]) p.push(K.box(0.008, 0.045, 0.022, hair, s * 0.097, 0.145, 0.028));
  }
  if (style === 'side') {
    p.push(K.ball(0.07, hair, 1.25, 0.45, 1.0, 0.022, 0.218, 0.028, 14, 9, 0, 0, -0.22));
    p.push(K.ball(0.045, hair, 1.0, 0.5, 0.9, -0.045, 0.21, 0.045, 10, 7, 0, 0, 0.35));
  } else if (style === 'short') {
    p.push(K.ball(0.075, hair, 1.1, 0.42, 1.05, 0, 0.214, 0.012, 16, 9));
  } else if (style === 'curly') {
    for (let i = 0; i < 44; i++) {
      const u = (i + 0.5) / 44;
      const th = Math.acos(1 - u * 0.95);
      const ph = i * 2.39996;
      let x = Math.sin(th) * Math.sin(ph) * 0.105;
      let y = Math.cos(th) * 0.115;
      let z = Math.sin(th) * Math.cos(ph) * 0.11;
      if (z > 0.045 && y < 0.06) { z = -z; }
      p.push(K.ball(0.026 + rand() * 0.008, shade(T, hair, 0.85 + rand() * 0.4), 1, 1, 1, x, hy + y, z - 0.008, 7, 5));
    }
  } else if (style === 'bun') {
    p.push(K.ball(0.052, hair, 1.1, 0.95, 0.9, 0, 0.14, -0.125, 14, 10));
    p.push(K.torus(0.045, 0.009, o.female ? 0xf3efe0 : shade(T, hair, 1.3), 0, 0.14, -0.122));
    p.push(K.ball(0.07, hair, 1.25, 0.4, 1.0, 0, 0.215, 0.0, 14, 8));
  } else if (style === 'long') {
    p.push(K.lathe([[0.07, -0.09], [0.115, -0.05], [0.112, 0.05], [0.116, 0.12], [0.106, 0.17], [0.08, 0.205]], hair, 18, 1, 0.95, 0, 0, -0.012, PI * 0.5, PI));
    p.push(K.ball(0.072, hair, 1.25, 0.45, 1.0, 0, 0.214, 0.008, 14, 8));
    for (const s of [-1, 1]) p.push(K.cap(0.022, 0.13, hair, s * 0.097, 0.075, -0.022));
  } else if (style === 'ponytail') {
    p.push(K.torus(0.022, 0.009, 0xc0392b, 0, 0.165, -0.115, 0.5, 0, 0));
    p.push(K.cap(0.033, 0.13, hair, 0, 0.082, -0.14, 0.3, 0, 0, 1, 1, 0.75, 10));
    p.push(K.ball(0.02, hair, 0.8, 1.6, 0.7, 0, -0.012, -0.165, 8, 6));
    p.push(K.ball(0.07, hair, 1.2, 0.42, 1.0, 0.012, 0.215, 0.01, 14, 8));
  }
  if (o.female && style !== 'bald') p.push(K.ball(0.004, 0xb3202a, 1, 1, 0.5, 0, 0.176, 0.104, 6, 4));
  if (o.female) for (const s of [-1, 1]) p.push(K.ball(0.006, 0xd9a52e, 1, 1.4, 1, s * 0.104, 0.095, 0.0, 6, 4));
  if (o.beard) {
    const bc = shade(T, hair, 1.05);
    p.push(K.dome(0.084, bc, 1.0, 0.76, 1.0, 0, 0.076, 0.018, PI * 0.57, PI * 0.43, 0, 18, 7, 0, PI));
    for (const s of [-1, 1]) {
      p.push(K.cap(0.0055, 0.026, bc, s * 0.019, 0.078, 0.101, 0, 0, PI / 2 + s * 0.28));
      p.push(K.cap(0.009, 0.05, bc, s * 0.084, 0.09, 0.035, 0.45, 0, 0));
    }
  }
  if (o.glasses) {
    const f = 0x1b1b22;
    for (const s of [-1, 1]) {
      p.push(K.torus(0.025, 0.0032, f, s * 0.038, 0.134, 0.113, 0, 0, 0, PI * 2, 16, 1.1, 0.85, 1));
      p.push(K.box(0.004, 0.004, 0.11, f, s * 0.087, 0.14, 0.06, 0, s * 0.22, 0));
    }
    p.push(K.box(0.022, 0.004, 0.004, f, 0, 0.14, 0.115));
  }
  if (o.cap) {
    const c = o.capColor || 0x1f2740;
    p.push(K.dome(0.114, c, 1.0, 1.05, 1.06, 0, 0.162, -0.004, 0, PI * 0.5, -0.12));
    p.push(K.cyl(0.115, 0.115, 0.022, shade(T, c, 0.8), 0, 0.171, -0.002, -0.12, 0, 0, 22, true));
    p.push(K.ball(0.07, shade(T, c, 0.65), 1.1, 0.12, 0.85, 0, 0.176, 0.105, 16, 6, 0.1));
    p.push(K.ball(0.012, 0xd9a52e, 1, 1, 0.4, 0, 0.215, 0.11, 8, 6));
  }
  return p;
}

function buildTorso(T, K, o) {
  const p = [];
  const top = o.top, fem = !!o.female, style = o.topStyle;
  const waist = fem ? 0.114 : 0.137;
  const chest = fem ? 0.14 : 0.155;
  const profile = [[0.001, -0.03], [waist, -0.02], [waist * 0.97, 0.08], [chest * 0.9, 0.19], [chest, 0.29], [chest * 1.03, 0.36], [0.138, 0.42], [0.09, 0.46], [0.05, 0.485], [0.001, 0.49]];
  p.push(K.lathe(profile, top, 22, 1.12, 0.69));
  for (const s of [-1, 1]) {
    p.push(K.ball(0.058, top, 1.05, 0.9, 0.95, s * (fem ? 0.142 : 0.158), 0.392, 0, 14, 10));
    p.push(K.cap(0.035, 0.1, top, s * 0.09, 0.437, -0.006, 0, 0, PI / 2 - s * 0.3));
  }
  p.push(K.cyl(0.043, 0.05, 0.07, o.skin, 0, 0.49, -0.004, 0, 0, 0, 12, true));
  const dark = shade(T, top, 0.72);
  if (style === 'shirt' || style === 'uniform' || style === 'labcoat') {
    for (const s of [-1, 1]) p.push(K.box(0.055, 0.012, 0.042, shade(T, top, 1.15), s * 0.037, 0.473, 0.047, 0.55, s * 0.55, s * -0.2));
    p.push(K.box(0.018, 0.36, 0.008, dark, 0, 0.2, chest * 0.69 - 0.004, 0.02));
    for (let i = 0; i < 4; i++) p.push(K.ball(0.0065, 0xf4f1ea, 1, 1, 0.5, 0, 0.1 + i * 0.085, chest * 0.69 + 0.001, 6, 4));
  } else {
    p.push(K.torus(0.055, 0.008, dark, 0, 0.47, 0.004, PI / 2 + 0.22, 0, 0));
  }
  if (style === 'kurta') {
    p.push(K.box(0.022, 0.15, 0.008, 0xd9b25a, 0, 0.375, chest * 0.69 + 0.002, -0.08));
    for (let i = 0; i < 3; i++) p.push(K.ball(0.006, dark, 1, 1, 0.5, 0, 0.33 + i * 0.045, chest * 0.69 + 0.01, 6, 4));
    if (fem) {
      const dup = o.bottom;
      for (const s of [-1, 1]) {
        p.push(K.cap(0.028, 0.34, dup, s * 0.11, 0.27, 0.087, -0.04, 0, s * 0.16, 1.2, 1, 0.3));
        p.push(K.cap(0.028, 0.36, dup, s * 0.11, 0.24, -0.11, 0.04, 0, s * 0.1, 1.2, 1, 0.3));
      }
    }
  }
  if (style === 'uniform') {
    for (const s of [-1, 1]) {
      p.push(K.box(0.085, 0.014, 0.045, o.bottom, s * 0.145, 0.447, 0, 0, 0, s * -0.3));
      p.push(K.box(0.06, 0.05, 0.01, dark, s * 0.072, 0.31, chest * 0.69 + 0.002, 0, s * 0.3, 0));
    }
    p.push(K.lathe([[waist * 1.04, -0.01], [waist * 1.05, 0.035]], 0x151515, 22, 1.13, 0.71));
    p.push(K.box(0.04, 0.03, 0.01, 0xc9a84a, 0, 0.012, waist * 0.72 + 0.004));
  }
  if (style === 'saree') {
    const d = o.bottom;
    // bare midriff and the pallu across the chest, falling behind the left shoulder
    p.push(K.lathe([[waist * 1.03, 0.02], [waist * 1.0, 0.1]], o.skin, 22, 1.13, 0.71));
    p.push(K.cap(0.05, 0.37, d, 0.0, 0.245, 0.092, 0, 0, -0.62, 1.25, 1, 0.25, 10));
    p.push(K.cap(0.06, 0.46, d, 0.12, 0.15, -0.115, 0.06, 0, 0, 1.2, 1, 0.22, 10));
    p.push(K.cap(0.047, 0.05, d, 0.125, 0.432, -0.008, PI / 2, 0, 0, 1.1, 1, 0.5));
    p.push(K.box(0.14, 0.018, 0.008, 0xe6c35c, 0.12, -0.12, -0.133));
  }
  if (style === 'labcoat') {
    const w = 0xeef0ee;
    const coat = [[waist * 1.14, -0.06], [waist * 1.1, 0.08], [chest * 1.0, 0.19], [chest * 1.09, 0.29], [chest * 1.12, 0.36], [0.152, 0.425], [0.1, 0.468], [0.065, 0.488]];
    p.push(K.lathe(coat, w, 24, 1.13, 0.73, 0, 0, 0, 0.34, PI * 2 - 0.68));
    for (const s of [-1, 1]) {
      p.push(K.ball(0.07, w, 1.05, 0.9, 0.95, s * 0.168, 0.39, 0, 14, 10));
      p.push(K.box(0.035, 0.2, 0.012, 0xdde0de, s * 0.052, 0.335, chest * 0.73 + 0.006, -0.05, s * 0.3, s * -0.22));
    }
    p.push(K.box(0.055, 0.06, 0.008, 0xdde0de, 0.095, 0.27, chest * 0.73 + 0.001, 0, 0.45, 0));
    p.push(K.cyl(0.004, 0.004, 0.05, 0x2255aa, 0.088, 0.312, chest * 0.73 + 0.006));
  }
  const front = chest * 0.69 + (style === 'labcoat' ? 0.018 : 0.012);
  if (o.lanyard) {
    for (const s of [-1, 1]) p.push(K.box(0.011, 0.25, 0.005, 0x1a5fb4, s * 0.033, 0.355, front - 0.006, -0.1, 0, s * 0.25));
    p.push(K.box(0.062, 0.084, 0.007, 0xf6f6f2, 0, 0.19, front));
    p.push(K.box(0.062, 0.017, 0.008, 0x1a5fb4, 0, 0.222, front + 0.001));
    p.push(K.box(0.024, 0.03, 0.008, o.skin, -0.012, 0.188, front + 0.001));
  }
  if (o.bag) {
    const b = o.bagColor || 0x27303f;
    p.push(K.cap(0.105, 0.14, b, 0, 0.23, -0.176, 0, 0, 0, 1.22, 1, 0.66, 16));
    p.push(K.cap(0.065, 0.06, shade(T, b, 1.45), 0, 0.17, -0.234, 0, 0, 0, 1.25, 1, 0.45, 12));
    p.push(K.torus(0.035, 0.008, b, 0, 0.4, -0.17, 0, 0, 0, PI, 10));
    for (const s of [-1, 1]) {
      p.push(K.torus(0.124, 0.013, shade(T, b, 0.8), s * 0.112, 0.31, -0.012, 0, PI / 2, 0, PI * 2, 24, 0.98, 1.2, 1));
    }
  }
  return p;
}

export function createHuman(THREE, opts = {}) {
  const T = THREE || THREE_NS;
  const o = Object.assign({ skin: 0xa8734e, hair: 0x15100d, hairStyle: 'short', top: 0x3a6ea5, topStyle: 'shirt', bottom: 0x2f3748, scale: 1, seed: 1 }, opts);
  if (o.female === undefined) o.female = o.topStyle === 'saree';
  const rand = rng(o.seed * 7919 + 13);
  const K = kit(T);
  const style = o.topStyle;
  const fem = o.female;

  const group = new T.Group();
  const body = new T.Group();
  group.add(body);
  const hips = new T.Group(); hips.position.y = 0.94; body.add(hips);
  const spine = new T.Group(); spine.position.y = 0.04; hips.add(spine);
  const head = new T.Group(); head.position.y = 0.50; head.scale.setScalar(1.1); head.rotation.order = 'YXZ'; spine.add(head);

  const saree = style === 'saree';
  const hasSkirt = saree || style === 'kurta' || style === 'labcoat';
  const lower = o.bottom;

  // pelvis
  const w = fem ? 0.135 : 0.128;
  K.mesh([
    K.lathe([[0.001, -0.125], [0.07, -0.11], [w, -0.05], [w * 1.02, 0.01], [fem ? 0.11 : 0.126, 0.065], [0.001, 0.07]], lower, 18, 1.14, 0.75),
    K.lathe([[(fem ? 0.112 : 0.128), 0.035], [(fem ? 0.11 : 0.127), 0.062]], 0x211c18, 18, 1.15, 0.77)
  ], hips);

  K.mesh(buildTorso(T, K, o), spine);
  K.mesh(buildHead(T, K, o, rand), head);

  let skirt = null;
  if (hasSkirt) {
    skirt = new T.Group();
    skirt.position.y = 0.05;
    hips.add(skirt);
    const parts = [];
    if (saree) {
      parts.push(K.lathe([[0.168, -0.91], [0.158, -0.7], [0.145, -0.4], [0.158, -0.16], [0.14, -0.05], [0.112, 0.01]], o.bottom, 26, 1.12, 0.92));
      parts.push(K.lathe([[0.172, -0.91], [0.166, -0.855]], 0xe6c35c, 26, 1.13, 0.93));
      for (let i = -2; i <= 2; i++) parts.push(K.box(0.012, 0.82, 0.008, shade(T, o.bottom, 0.78), i * 0.028, -0.47, 0.142 - Math.abs(i) * 0.004));
    } else if (style === 'kurta') {
      parts.push(K.lathe([[0.168, -0.36], [0.158, -0.22], [0.147, -0.07], [fem ? 0.116 : 0.131, 0.03]], o.top, 22, 1.14, 0.82));
      parts.push(K.lathe([[0.171, -0.36], [0.168, -0.333]], 0xd9b25a, 22, 1.145, 0.825));
    } else {
      parts.push(K.lathe([[0.182, -0.42], [0.166, -0.2], [0.152, -0.04], [0.14, 0.04]], 0xeef0ee, 22, 1.14, 0.8, 0, 0, 0, 0.36, PI * 2 - 0.72));
      for (const s of [-1, 1]) parts.push(K.box(0.065, 0.07, 0.01, 0xdde0de, s * 0.11, -0.17, 0.122, -0.1, s * 0.6, 0));
    }
    K.mesh(parts, skirt);
  }

  const sleeveC = style === 'labcoat' ? 0xeef0ee : o.top;
  const arms = [], legs = [];
  const full = style === 'kurta' || style === 'labcoat' || style === 'uniform' || (style === 'shirt' && rand() > 0.4);
  for (const s of [1, -1]) {
    const sh = new T.Group();
    sh.position.set(s * (fem ? 0.172 : 0.194), 0.392, 0);
    spine.add(sh);
    const up = [];
    up.push(K.lathe([[0.001, -0.3], [0.031, -0.285], [0.034, -0.2], [0.041, -0.11], [0.047, -0.01], [0.038, 0.03], [0.001, 0.045]], o.skin, 12));
    if (style === 'tee' || saree) {
      const end = saree ? -0.13 : -0.16;
      up.push(K.lathe([[0.046, end], [0.05, -0.08], [0.054, -0.01], [0.043, 0.035], [0.001, 0.052]], o.top, 12));
      up.push(K.torus(0.045, 0.004, shade(T, o.top, 0.7), 0, end, 0, PI / 2, 0, 0, PI * 2, 12));
    } else {
      up.push(K.lathe([[0.038, -0.295], [0.042, -0.2], [0.048, -0.1], [0.055, -0.01], [0.044, 0.035], [0.001, 0.052]], sleeveC, 12));
    }
    K.mesh(up, sh);
    const el = new T.Group(); el.position.y = -0.28; sh.add(el);
    const fo = [];
    fo.push(K.lathe([[0.001, -0.25], [0.022, -0.245], [0.025, -0.19], [0.034, -0.08], [0.033, 0], [0.02, 0.028], [0.001, 0.034]], o.skin, 12));
    if (full) {
      fo.push(K.lathe([[0.029, -0.215], [0.033, -0.15], [0.04, -0.06], [0.039, 0], [0.024, 0.032], [0.001, 0.04]], sleeveC, 12));
      fo.push(K.torus(0.029, 0.0045, shade(T, sleeveC, 0.82), 0, -0.213, 0, PI / 2, 0, 0, PI * 2, 12));
    } else if (style === 'shirt') {
      fo.push(K.lathe([[0.039, -0.06], [0.039, 0], [0.024, 0.032], [0.001, 0.04]], sleeveC, 12));
    }
    // palm, fingers, thumb
    fo.push(K.ball(0.034, o.skin, 0.55, 1.15, 0.95, 0, -0.285, 0.002, 10, 8));
    for (let f = 0; f < 4; f++) fo.push(K.cap(0.0075, 0.038, o.skin, 0, -0.325 + Math.abs(f - 1.5) * 0.004, -0.022 + f * 0.0155, -0.08, 0, 0, 1, 1, 1, 6));
    fo.push(K.cap(0.0095, 0.033, o.skin, -s * 0.008, -0.288, 0.035, -0.6, 0, 0, 1, 1, 1, 6));
    if (s === 1 && !saree) fo.push(K.torus(0.025, 0.006, 0x222222, 0, -0.232, 0, PI / 2, 0, 0, PI * 2, 12));
    if (saree || (fem && !full)) fo.push(K.torus(0.026, 0.0035, 0xd9a52e, 0, -0.215, 0, PI / 2, 0, 0, PI * 2, 12));
    K.mesh(fo, el);
    arms.push(sh, el);

    const hp = new T.Group(); hp.position.set(s * (fem ? 0.088 : 0.084), -0.02, 0); hips.add(hp);
    K.mesh([K.lathe([[0.001, -0.465], [0.048, -0.44], [0.055, -0.36], [0.071, -0.2], [0.082, -0.06], [0.072, 0.02], [0.001, 0.055]], lower, 14)], hp);
    const kn = new T.Group(); kn.position.y = -0.43; hp.add(kn);
    K.mesh([
      K.lathe([[0.001, -0.415], [0.038, -0.41], [0.037, -0.34], [0.05, -0.17], [0.053, -0.05], [0.054, 0.0], [0.035, 0.04], [0.001, 0.05]], lower, 14),
      K.torus(0.038, 0.006, shade(T, lower, 0.75), 0, -0.398, 0, PI / 2, 0, 0, PI * 2, 14)
    ], kn);
    const an = new T.Group(); an.position.y = -0.40; kn.add(an);
    const ft = [];
    ft.push(K.cyl(0.031, 0.034, 0.07, o.skin, 0, -0.012, 0, 0, 0, 0, 10, true));
    const sandals = o.sandals !== undefined ? o.sandals : (saree || style === 'kurta' || style === 'tee');
    if (sandals) {
      const sole = o.shoeColor || 0x4a2f1e;
      ft.push(K.cap(0.045, 0.14, sole, 0, -0.077, 0.045, PI / 2, 0, 0, 1.1, 1, 0.3, 10));
      ft.push(K.cap(0.038, 0.11, o.skin, 0, -0.053, 0.045, PI / 2, 0, 0, 1.08, 1, 0.6, 10));
      for (let t = 0; t < 4; t++) ft.push(K.ball(0.011, o.skin, 1, 0.85, 1.3, -0.027 + t * 0.018, -0.063, 0.138 - Math.abs(t - 1) * 0.005, 6, 5));
      ft.push(K.torus(0.042, 0.007, sole, 0, -0.058, 0.082, 0, 0, 0, PI, 10, 1.05, 0.8, 1));
      ft.push(K.torus(0.036, 0.006, sole, 0, -0.04, 0.012, 0, 0, 0, PI, 10, 1.05, 0.8, 1));
    } else {
      const sc = o.shoeColor || (style === 'tee' ? 0xe8e6e0 : 0x1c1714);
      ft.push(K.cap(0.048, 0.13, sc, 0, -0.05, 0.043, PI / 2, 0, 0, 1.08, 1, 0.75, 12));
      ft.push(K.ball(0.045, sc, 1.05, 0.9, 1.05, 0, -0.042, -0.002, 12, 8));
      ft.push(K.cap(0.05, 0.14, shade(T, sc, 0.55), 0, -0.079, 0.045, PI / 2, 0, 0, 1.1, 1, 0.2, 12));
      for (let l = 0; l < 3; l++) ft.push(K.box(0.04, 0.005, 0.007, 0x88878a, 0, -0.014 - l * 0.003, 0.04 + l * 0.019));
    }
    K.mesh(ft, an);
    legs.push(hp, kn, an);
  }
  group.scale.setScalar(o.scale);

  const [shL, elL, shR, elR] = arms;
  const [hipL, knL, anL, hipR, knR, anR] = legs;

  // pose channels
  const N = 20;
  const cur = new Float32Array(N), tgt = new Float32Array(N);
  let phase = rand() * PI * 2;
  let clock = rand() * 20;
  let first = true;
  let lookYaw = 0, lookCur = 0;

  function setPose(mode, speed = 0, dt = 0.016) {
    clock += dt;
    tgt.fill(0);
    const c = clock;
    // 0 hipY 1 spineX 2 spineY 3 headX 4 headY 5 thighL 6 thighR 7 kneeL 8 kneeR 9 footL
    // 10 footR 11 shLx 12 shRx 13 shLz 14 shRz 15 elLx 16 elRx 17 elRz 18 spineZ 19 headZ
    tgt[13] = 0.09; tgt[14] = -0.09; tgt[15] = -0.14; tgt[16] = -0.14;
    if (mode === 'walk' || mode === 'run' || mode === 'chase') {
      const run = mode !== 'walk';
      const v = speed > 0.05 ? speed : (run ? 4 : 1.3);
      phase += dt * v * PI * 2 / (run ? 2.4 : 1.4);
      const s = Math.sin(phase), cs = Math.cos(phase);
      const A = (run ? 0.85 : 0.46) * (saree ? 0.55 : 1);
      tgt[5] = -s * A - (run ? 0.18 : 0);
      tgt[6] = s * A - (run ? 0.18 : 0);
      const B = run ? 1.55 : 0.85;
      tgt[7] = 0.08 + Math.max(0, cs) * B;
      tgt[8] = 0.08 + Math.max(0, -cs) * B;
      tgt[9] = -(tgt[5] + tgt[7]) * 0.35;
      tgt[10] = -(tgt[6] + tgt[8]) * 0.35;
      tgt[0] = run ? Math.abs(s) * 0.075 - 0.05 : Math.abs(cs) * 0.035 - 0.022;
      tgt[1] = run ? 0.22 : 0.05;
      tgt[2] = s * (run ? 0.14 : 0.07);
      tgt[3] = run ? -0.12 : -0.02;
      tgt[4] = -tgt[2] * 0.7;
      tgt[11] = s * (run ? 0.85 : 0.38);
      tgt[12] = -s * (run ? 0.85 : 0.38);
      tgt[15] = run ? -1.45 - s * 0.25 : -0.25 - Math.max(0, -s) * 0.3;
      tgt[16] = run ? -1.45 + s * 0.25 : -0.25 - Math.max(0, s) * 0.3;
      if (mode === 'chase') {
        tgt[11] = -1.35 + s * 0.3; tgt[12] = -1.35 - s * 0.3;
        tgt[15] = -0.3; tgt[16] = -0.3; tgt[1] = 0.28;
      }
    } else if (mode === 'sit') {
      tgt[0] = -0.42; tgt[5] = -1.5; tgt[6] = -1.5; tgt[7] = 1.5; tgt[8] = 1.55;
      tgt[11] = -0.38; tgt[12] = -0.38; tgt[15] = -0.85; tgt[16] = -0.85;
      tgt[1] = 0.04 + Math.sin(c * 1.7) * 0.012;
      tgt[3] = Math.sin(c * 0.7) * 0.06; tgt[4] = Math.sin(c * 0.33) * 0.3;
    } else if (mode === 'ride') {
      tgt[0] = -0.2; tgt[5] = -1.4; tgt[6] = -1.4; tgt[7] = 1.5; tgt[8] = 1.5;
      tgt[9] = -0.1; tgt[10] = -0.1;
      tgt[1] = 0.2; tgt[3] = -0.16;
      tgt[11] = -1.02; tgt[12] = -1.02; tgt[15] = -0.34; tgt[16] = -0.34;
      tgt[13] = 0.16; tgt[14] = -0.16;
    } else {
      const br = Math.sin(c * 1.8);
      tgt[1] = br * 0.014;
      tgt[0] = br * 0.003;
      tgt[18] = Math.sin(c * 0.45) * 0.02;
      tgt[3] = Math.sin(c * 0.6) * 0.035;
      tgt[4] = Math.sin(c * 0.31) * 0.22;
      tgt[11] = br * 0.02; tgt[12] = -br * 0.02;
      if (mode === 'talk') {
        const g = Math.max(0, Math.sin(c * 1.1)), h = Math.max(0, Math.sin(c * 0.8 + 2.6));
        tgt[12] = -0.25 - g * 0.3 + Math.sin(c * 4.1) * 0.06 * g;
        tgt[16] = -0.35 - g * 1.1 + Math.sin(c * 5.3) * 0.18 * g;
        tgt[11] = -h * 0.35;
        tgt[15] = -0.14 - h * 1.2 + Math.sin(c * 4.7) * 0.15 * h;
        tgt[3] = Math.sin(c * 3.2) * 0.05;
        tgt[4] = Math.sin(c * 0.9) * 0.12;
        tgt[19] = Math.sin(c * 1.4) * 0.05;
      } else if (mode === 'wave') {
        tgt[14] = -2.45; tgt[12] = -0.15; tgt[16] = -0.15;
        tgt[17] = -0.35 + Math.sin(c * 8) * 0.45;
        tgt[19] = 0.06; tgt[4] = 0;
      }
    }
    const k = first ? 1 : Math.min(1, 1 - Math.exp(-dt * 14));
    first = false;
    for (let i = 0; i < N; i++) cur[i] += (tgt[i] - cur[i]) * k;
    lookCur += (lookYaw - lookCur) * Math.min(1, dt * 6);
    hips.position.y = 0.94 + cur[0];
    spine.rotation.x = cur[1]; spine.rotation.y = cur[2]; spine.rotation.z = cur[18];
    const lk = Math.min(1, Math.abs(lookCur) * 2);
    head.rotation.x = cur[3];
    head.rotation.y = cur[4] * (1 - lk) + lookCur;
    head.rotation.z = cur[19];
    hipL.rotation.x = cur[5]; hipR.rotation.x = cur[6];
    knL.rotation.x = cur[7]; knR.rotation.x = cur[8];
    anL.rotation.x = cur[9]; anR.rotation.x = cur[10];
    shL.rotation.x = cur[11]; shR.rotation.x = cur[12];
    shL.rotation.z = cur[13]; shR.rotation.z = cur[14];
    elL.rotation.x = cur[15]; elR.rotation.x = cur[16]; elR.rotation.z = cur[17];
    if (skirt) {
      const fwd = -(cur[5] + cur[6]) * 0.5;
      const sit = Math.max(0, Math.min(1, fwd / 1.4));
      skirt.rotation.x = -fwd * 0.96;
      skirt.scale.y = 1 - sit * (saree ? 0.45 : 0.1);
    }
  }
  setPose('idle', 0, 0.016);

  return { group, setPose, head, look(yaw) { lookYaw = yaw; } };
}

export function createMonkey(THREE, opts = {}) {
  const T = THREE || THREE_NS;
  const K = kit(T);
  const fur = opts.hair || 0x7d6a55, pale = 0xbfae93, face = opts.skin || 0xc9967a;
  const group = new T.Group();
  const body = new T.Group(); body.position.y = 0.34; group.add(body);
  K.mesh([
    K.ball(0.13, fur, 1.0, 1.02, 1.35, 0, 0.0, -0.05, 12, 9),
    K.ball(0.125, fur, 1.05, 1.1, 1.1, 0, 0.03, 0.1, 12, 9),
    K.ball(0.095, pale, 0.9, 0.8, 1.6, 0, -0.055, 0.02, 10, 7)
  ], body);
  const head = new T.Group(); head.position.set(0, 0.12, 0.23); head.rotation.order = 'YXZ'; body.add(head);
  const hp = [
    K.ball(0.092, fur, 1.05, 1.0, 0.95, 0, 0.03, 0, 14, 10),
    K.ball(0.064, face, 1.05, 1.05, 0.55, 0, 0.02, 0.064, 12, 9),
    K.ball(0.04, face, 1.15, 0.75, 1.0, 0, -0.012, 0.088, 10, 7),
    K.ball(0.045, shade(T, fur, 0.65), 1.4, 0.4, 0.8, 0, 0.115, -0.005, 8, 5),
    K.cap(0.002, 0.028, 0x5a2e22, 0, -0.025, 0.127, 0, 0, PI / 2)
  ];
  for (const s of [-1, 1]) {
    hp.push(K.ball(0.033, face, 0.4, 1.0, 0.8, s * 0.1, 0.045, -0.005, 8, 6));
    hp.push(K.ball(0.015, 0x3a1d0a, 1, 1, 0.6, s * 0.025, 0.04, 0.098, 8, 6));
    hp.push(K.ball(0.004, 0xffffff, 1, 1, 1, s * 0.021, 0.045, 0.108, 5, 4));
    hp.push(K.cap(0.009, 0.028, shade(T, face, 0.7), s * 0.027, 0.062, 0.092, 0, 0, PI / 2 - s * 0.18));
    hp.push(K.ball(0.005, 0x2a1510, 1, 1, 1, s * 0.01, -0.004, 0.127, 5, 4));
  }
  K.mesh(hp, head);
  const tail = new T.Group(); tail.position.set(0, 0.03, -0.2); body.add(tail);
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(0, 0, 0), new T.Vector3(0, 0.05, -0.15), new T.Vector3(0, 0.17, -0.25),
    new T.Vector3(0.01, 0.32, -0.24), new T.Vector3(0.03, 0.37, -0.14)
  ]);
  K.mesh([
    K.paint(new T.TubeGeometry(curve, 16, 0.022, 6, false), fur),
    K.ball(0.023, shade(T, fur, 0.7), 1, 1, 1, 0.03, 0.37, -0.14, 8, 6)
  ], tail);
  const limbs = [];
  for (const [x, y, z, back] of [[0.09, 0, 0.13, 0], [-0.09, 0, 0.13, 0], [0.095, 0, -0.14, 1], [-0.095, 0, -0.14, 1]]) {
    const g = new T.Group(); g.position.set(x, y, z); body.add(g);
    K.mesh([
      K.cap(back ? 0.048 : 0.034, 0.1, fur, 0, -0.09, back ? 0.025 : 0, back ? -0.35 : 0.05),
      K.cap(0.024, 0.13, fur, 0, -0.23, back ? 0.015 : 0.008, back ? 0.3 : -0.05),
      K.ball(0.033, shade(T, face, 0.6), 0.9, 0.5, 1.5, 0, -0.322, 0.025, 8, 6)
    ], g);
    limbs.push(g);
  }
  group.scale.setScalar(opts.scale || 1);

  let phase = Math.random() * 6, clock = Math.random() * 20, lookYaw = 0;
  function setPose(mode, speed = 0, dt = 0.016) {
    clock += dt;
    const moving = mode === 'walk' || mode === 'run' || mode === 'chase';
    const k = Math.min(1, dt * 12);
    let bx = 0, by = 0.34, f0 = 0, f1 = 0, b0 = 0, b1 = 0, hx = 0, hy = 0, tx = Math.sin(clock * 1.6) * 0.12;
    if (moving) {
      const v = speed > 0.05 ? speed : 2;
      phase += dt * (5 + v * 2.6);
      const s = Math.sin(phase), l = Math.sin(phase - 1.9);
      f0 = -s * 0.75; f1 = -Math.sin(phase + 0.5) * 0.75;
      b0 = -l * 0.75; b1 = -Math.sin(phase - 1.4) * 0.75;
      by = 0.34 + Math.abs(Math.sin(phase * 0.5 + 0.4)) * 0.06;
      bx = s * 0.14;
      hx = -bx * 0.8;
      tx = -0.4 + l * 0.25;
    } else {
      // sitting back on haunches, scratching now and then
      bx = -0.62; by = 0.27;
      f0 = 0.5; f1 = 0.5; b0 = -0.55; b1 = -0.55;
      hx = 0.55 + Math.sin(clock * 2.3) * 0.05;
      hy = Math.sin(clock * 0.9) * 0.6 + Math.sin(clock * 2.1) * 0.2;
      tx = -0.75;
      if (Math.sin(clock * 0.55) > 0.7) f1 = -1.9 + Math.sin(clock * 22) * 0.18;
    }
    body.rotation.x += (bx - body.rotation.x) * k;
    body.position.y += (by - body.position.y) * k;
    limbs[0].rotation.x += (f0 - limbs[0].rotation.x) * k;
    limbs[1].rotation.x += (f1 - limbs[1].rotation.x) * k;
    limbs[2].rotation.x += (b0 - limbs[2].rotation.x) * k;
    limbs[3].rotation.x += (b1 - limbs[3].rotation.x) * k;
    head.rotation.x += (hx - head.rotation.x) * k;
    head.rotation.y += ((lookYaw || hy) - head.rotation.y) * k;
    tail.rotation.x += (tx - tail.rotation.x) * k;
  }
  setPose('idle', 0, 1);
  return { group, setPose, head, look(yaw) { lookYaw = yaw; } };
}

const SKINS = [0xc99a72, 0xb5815a, 0xa8734e, 0x9a6a45, 0x8a5a3b, 0x74472f, 0xd0a47e];
const HAIRS = [0x100c0a, 0x17110e, 0x22170f, 0x2b1d14];
const TOPS = [0x2f5d8a, 0xb5485d, 0x2e7d6b, 0xd9a52e, 0x6b4b8a, 0xd8d4ca, 0x222428, 0xc4572f, 0x4f7d3a, 0x8a2f3a, 0x3d8fa8];
const BOTTOMS = [0x2b3550, 0x34405c, 0x1f2023, 0x5b5245, 0x4a5a70, 0x6b2f45, 0xbfb5a0];

function studentLook(id, seed) {
  const r = rng(seed * 104729 + 7);
  const pick = a => a[Math.floor(r() * a.length)];
  const fem = id === 'student_f';
  const topStyle = fem ? pick(['kurta', 'kurta', 'tee', 'shirt']) : pick(['tee', 'tee', 'shirt', 'shirt', 'kurta']);
  return Object.assign({}, CAST[id], {
    skin: pick(SKINS), hair: pick(HAIRS),
    hairStyle: fem ? pick(['ponytail', 'long', 'bun', 'ponytail']) : pick(['short', 'side', 'curly', 'short']),
    top: pick(TOPS), bottom: pick(BOTTOMS), topStyle,
    bag: r() > 0.45, bagColor: pick([0x27303f, 0x5a2430, 0x23402f, 0x3b3b40]),
    glasses: r() > 0.68, lanyard: r() > 0.55, beard: !fem && r() > 0.75,
    scale: (fem ? 0.91 : 0.97) + r() * 0.08, seed
  });
}

function wrapAngle(a) {
  while (a > PI) a -= PI * 2;
  while (a < -PI) a += PI * 2;
  return a;
}

export function createPeople(G) {
  const T = G.THREE || THREE_NS;
  const list = [];
  const rand = rng(20261226);
  let serial = 1;
  let benchGeo = null;
  let lastX = G.player.pos.x, lastZ = G.player.pos.z;
  let velX = 0, velZ = 0;
  let hidden = false;
  let chatter = 6;

  const blocked = (x, z, r) => (G.blocked ? G.blocked(x, z, r) : false);
  const height = (x, z) => (G.heightAt ? G.heightAt(x, z) : 0);
  const roads = ((G.data && G.data.roads) || []).filter(r => r.p && r.p.length > 1);

  // roads that pass near a named place are the busy ones
  const busy = roads.filter(r => {
    let len = 0;
    for (let i = 1; i < r.p.length; i++) len += Math.hypot(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1]);
    if (len < 25) return false;
    const places = Object.values(G.places || {});
    return r.p.some(pt => places.some(pl => Math.hypot(pl.x - pt[0], pl.z - pt[1]) < 45));
  });
  const walkRoads = busy.length ? busy : roads;

  function freeSpot(x, z, spread) {
    for (let i = 0; i < 24; i++) {
      const a = rand() * PI * 2;
      const d = 1.5 + rand() * spread * (1 + i / 12); // keep doorways clear
      const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      if (!blocked(px, pz, 0.4) && !list.some(n => Math.hypot(n.pos.x - px, n.pos.z - pz) < 1.1)) return [px, pz];
    }
    return [x, z];
  }

  function makeTrack(road, seg, along, dir) {
    return { p: road.p, seg, along, dir, off: 1.5 + rand() * 0.9, speed: 1.05 + rand() * 0.45, x: 0, z: 0 };
  }

  function nearestTrack(x, z) {
    let best = null, bd = Infinity, bs = 0, ba = 0;
    for (const r of roads) {
      for (let i = 0; i < r.p.length - 1; i++) {
        const ax = r.p[i][0], az = r.p[i][1], dx = r.p[i + 1][0] - ax, dz = r.p[i + 1][1] - az;
        const l2 = dx * dx + dz * dz;
        if (l2 < 0.01) continue;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
        if (d < bd) { bd = d; best = r; bs = i; ba = t * Math.sqrt(l2); }
      }
    }
    return best ? makeTrack(best, bs, ba, rand() > 0.5 ? 1 : -1) : null;
  }

  // advance along the polyline and leave the edge-of-road target in tr.x / tr.z
  function stepTrack(tr, dist) {
    const p = tr.p;
    tr.along += dist * tr.dir;
    let len = 0;
    for (let guard = 0; guard < 8; guard++) {
      len = Math.hypot(p[tr.seg + 1][0] - p[tr.seg][0], p[tr.seg + 1][1] - p[tr.seg][1]);
      if (tr.along > len) {
        if (tr.seg < p.length - 2) { tr.along -= len; tr.seg++; continue; }
        tr.along = len; tr.dir = -1;
      } else if (tr.along < 0) {
        if (tr.seg > 0) { tr.seg--; tr.along += Math.hypot(p[tr.seg + 1][0] - p[tr.seg][0], p[tr.seg + 1][1] - p[tr.seg][1]); continue; }
        tr.along = 0; tr.dir = 1;
      }
      break;
    }
    const ax = p[tr.seg][0], az = p[tr.seg][1];
    const l = Math.hypot(p[tr.seg + 1][0] - ax, p[tr.seg + 1][1] - az) || 1;
    const dx = (p[tr.seg + 1][0] - ax) / l, dz = (p[tr.seg + 1][1] - az) / l;
    let x = ax + dx * tr.along - dz * tr.off * tr.dir;
    let z = az + dz * tr.along + dx * tr.off * tr.dir;
    if (blocked(x, z, 0.3)) { x = ax + dx * tr.along; z = az + dz * tr.along; }
    tr.x = x; tr.z = z;
  }

  function setBench(npc, on) {
    if (on && !npc.bench && npc.id !== 'monkey') {
      if (!benchGeo) {
        const K = kit(T);
        const parts = [K.box(0.62, 0.06, 0.34, 0x7a5232, 0, 0.405, -0.04)];
        for (const sx of [-0.27, 0.27]) for (const sz of [-0.16, 0.08]) parts.push(K.box(0.045, 0.4, 0.045, 0x3a3d42, sx, 0.18, sz));
        benchGeo = mergeGeometries(parts, false);
        for (const p of parts) p.dispose();
      }
      npc.bench = new T.Mesh(benchGeo, material(T));
      npc.bench.castShadow = true;
      npc.human.group.add(npc.bench);
    }
    if (npc.bench) npc.bench.visible = on;
  }

  function spawn(castId, x, z, options = {}) {
    const id = CAST[castId] ? castId : 'student_m';
    let seed = serial++;
    const student = id === 'student_m' || id === 'student_f';
    const look = student ? studentLook(id, seed) : Object.assign({ seed }, CAST[id]);
    if (student) { // the least-used body, and never the same outfit twice
      let best = 1e9, pick = seed; for (let k = 0; k < 10 && best >= 10; k++) { const c = castSpec(id, seed + k * 997, true), v = list.reduce((a, o) => a + (o.human.model === c.model ? 10 : 0) + (o.human.mark === c.mark ? 1000 : 0) + (o.human.model === c.model && o.human.style?.tint === c.look.tint ? 40 : 0), 0); if (v < best) { best = v; pick = seed + k * 997; } } seed = pick;
    }
    const human = id === 'monkey' ? createMonkey(T, look) : castActor(id, seed, { crowd: true });
    const pos = human.group.position;
    pos.set(x, height(x, z), z);
    const heading = options.heading !== undefined ? options.heading : rand() * PI * 2;
    human.group.rotation.y = heading;
    const npc = {
      id, name: id, stunT: 0, back: 0, reactT: 0, foe: null, fleeT: 0, pos, human, behaviour: 'idle',
      heading, idleMode: options.idleMode || 'idle', track: null, bench: null,
      talkT: 0, jumpT: 0, jx: 0, jz: 0, lastLine: -1,
      setBehaviour(b) {
        npc.behaviour = b;
        if (b === 'wander' && !npc.track) npc.track = nearestTrack(pos.x, pos.z);
        setBench(npc, b === 'sit');
      }
    };
    if (options.track) npc.track = options.track;
    npc.setBehaviour(options.behaviour || 'idle');
    G.scene.add(human.group);
    minds.born(npc, seed);
    list.push(npc);
    return npc;
  }

  function remove(npc) {
    const i = list.indexOf(npc);
    if (i < 0) return;
    list.splice(i, 1); minds.forget(npc);
    if (npc.bench) npc.human.group.remove(npc.bench);
    G.scene.remove(npc.human.group);
    if (npc.human.actor) npc.human.dispose(); else npc.human.group.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  }

  const minds = createMinds(G, { list, moveTo: (n, x, z) => moveTo(n, x, z), height, blocked });

  // ---- population ----
  function atPlace(castId, placeId, behaviour, spread = 2.2, idleMode = 'idle') {
    const pl = G.places && G.places[placeId];
    if (!pl) return null;
    const [x, z] = freeSpot(pl.x, pl.z, spread);
    const n = spawn(castId, x, z, { behaviour, idleMode, heading: Math.atan2(pl.x - x, pl.z - z) || (pl.heading || 0) }); n.auto = true; n.place = placeId; return n;
  }

  function group(placeId, n, sitting) {
    const pl = G.places && G.places[placeId];
    if (!pl) return 0;
    const [cx, cz] = freeSpot(pl.x + (rand() - 0.5) * 6, pl.z + (rand() - 0.5) * 6, 3);
    let made = 0; const members = [];
    const start = rand() * PI * 2;
    for (let i = 0; i < n; i++) {
      const a = start + i * PI * 2 / Math.max(2, n);
      const r = n === 1 ? 0 : 0.85;
      let x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r;
      if (blocked(x, z, 0.3)) [x, z] = freeSpot(cx, cz, 1.5);
      const who = spawn(rand() > 0.5 ? 'student_f' : 'student_m', x, z, {
        behaviour: sitting ? 'sit' : 'idle',
        idleMode: n > 1 && i % 2 === 0 ? 'talk' : 'idle',
        heading: n === 1 ? (pl.heading || 0) : a + PI
      });
      who.auto = true; who.place = placeId; members.push(who); made++;
    }
    if (!sitting) minds.gang(members);
    return made;
  }

  function wanderers(n) {
    for (let i = 0; i < n && walkRoads.length; i++) {
      const road = walkRoads[Math.floor(rand() * walkRoads.length)];
      const seg = Math.floor(rand() * (road.p.length - 1));
      const tr = makeTrack(road, seg, 0, rand() > 0.5 ? 1 : -1);
      stepTrack(tr, rand() * 12);
      spawn(rand() > 0.5 ? 'student_f' : 'student_m', tr.x, tr.z, { behaviour: 'wander', track: tr }).auto = true;
    }
  }

  function populate() {
    let total = G.lite ? 24 : G.quality === 'high' ? 52 : 38;
    atPlace('guard', 'gate', 'idle');
    atPlace('warden', 'anamudi', 'idle');
    atPlace('chechi', 'icafe', 'idle');
    atPlace('phd', 'chemistry', 'idle');
    atPlace('prof_deadline', 'lhc', 'idle', 4);
    atPlace('prof_quiz', 'chemistry', 'idle', 5);
    atPlace('prof_epsilon', 'math', 'idle', 4, 'talk');
    atPlace('prof_integral', 'math', 'idle', 5);
    atPlace('prof_trivial', 'math', 'idle', 6, 'laugh');
    atPlace('prof_lemma', 'math', 'idle', 7);
    atPlace('prof_infinity', 'math', 'idle', 9, 'talk');
    atPlace('prof_attendance', 'library', 'idle', 4);
    atPlace('prof_curve', 'physics', 'idle');
    atPlace('senior', 'cdh1', 'sit', 4);
    atPlace('topper', 'library', 'idle', 3);
    atPlace('roomie', 'anamudi', 'idle', 4, 'talk');
    atPlace('auto', 'busstop', 'idle');
    atPlace('monkey', 'cdh1', 'idle', 6);
    atPlace('monkey', 'cdh2', 'idle', 5);
    atPlace('monkey', 'cdh1', 'idle', 9);
    // the people who keep the campus running, and Annan; on top of the crowd, each far from the others
    for (const [who, where] of [['annan', 'thattukada'], ['uncle', 'thattukada'], ['cook', 'cdh1'], ['cleaner', 'anamudi'], ...(G.lite ? [] : [['shopkeeper', 'shopping'], ['banker', 'shopping'], ['clerk', 'library']])]) if (atPlace(who, where, 'idle', 3)) total++;
    const plan = [
      ['g', 'math', 3, false],
      ['w', 4], ['g', 'lhc', 3, false], ['g', 'jcafe', 2, true], ['g', 'cdh1', 2, false], ['g', 'library', 2, false],
      ['w', 4], ['g', 'icafe', 2, true], ['g', 'anamudi', 2, false], ['g', 'cdh2', 2, false], ['g', 'cakeworld', 2, true],
      ['w', 4], ['g', 'ponmudi', 2, false], ['g', 'thattukada', 3, false], ['g', 'football', 2, false], ['g', 'biology', 1, false],
      ['w', 4], ['g', 'agasthya', 2, false], ['g', 'basketball', 2, false], ['g', 'shopping', 2, false]
    ];
    for (let i = 0; i < plan.length && list.length < total; i++) {
      const s = plan[i], left = total - list.length;
      if (s[0] === 'w') wanderers(Math.min(s[1], left));
      else group(s[1], Math.min(s[2], left), s[3]);
    }
    if (list.length < total) wanderers(total - list.length);
  }
  populate();

  function moveTo(npc, x, z) {
    if (!blocked(x, z, 0.3)) { npc.pos.x = x; npc.pos.z = z; }
    else if (!blocked(x, npc.pos.z, 0.3)) npc.pos.x = x;
    else if (!blocked(npc.pos.x, z, 0.3)) npc.pos.z = z;
    else return false;
    return true;
  }

  function update(dt) {
    if (!(dt > 0)) return;
    const player = G.player;
    const p = player.pos;
    const k = Math.min(1, dt * 8);
    let rawX = (p.x - lastX) / dt, rawZ = (p.z - lastZ) / dt;
    lastX = p.x; lastZ = p.z;
    if (Math.abs(rawX) > 60 || Math.abs(rawZ) > 60) { rawX = 0; rawZ = 0; } // teleport
    velX += (rawX - velX) * k; velZ += (rawZ - velZ) * k;

    if (player.inside) {
      if (!hidden) { for (let i = 0; i < list.length; i++) list[i].human.group.visible = false; hidden = true; }
      return;
    }
    hidden = false;
    minds.update(dt);
    ambient(dt);
    const vspeed = Math.hypot(velX, velZ);
    const inVehicle = !!player.vehicle;

    const cam = G.camera, ce = cam.matrixWorld.elements, fl = Math.hypot(ce[8], ce[10]) || 1, fx = -ce[8] / fl, fz = -ce[10] / fl, wide = Math.tan(cam.fov * Math.PI / 360) * cam.aspect * 1.35;
    for (let i = 0; i < list.length; i++) {
      const n = list[i];
      const pos = n.pos;
      let dx = p.x - pos.x, dz = p.z - pos.z;
      let d = Math.sqrt(dx * dx + dz * dz);
      const vis = d < (G.lite ? 95 : 130) * (G.cull?.detail ?? 1);
      n.human.group.visible = vis; if (d > 12) n.nerve = undefined;
      if (n.behaviour !== 'chase' && !vis) continue;
      const cd = Math.hypot(G.camera.position.x - pos.x, G.camera.position.z - pos.z); if (cd < .75) n.human.group.visible = false; n.human.far?.(d > (G.lite ? 18 : 40)); let away = false; if (d > 13 && !n.human.down && !n.foe) { const ox = pos.x - cam.position.x, oz = pos.z - cam.position.z, al = ox * fx + oz * fz; if (al < -1 || Math.abs(ox * fz - oz * fx) > al * wide + 3) { away = true; n.human.group.visible = false; } } n.lod = (n.lod || 0) + 1; const every = G.lite ? d < 9 ? 1 : d < 22 ? 2 : d < 45 ? 3 : 5 : d < 22 ? 1 : d < 45 ? 2 : 4, animate = !away && d < 95 && (n.lod + i) % every === 0;
      let mode = n.behaviour === 'sit' ? 'sit' : n.idleMode;
      let speed = 0, face = null, moved = false, tempo = 1, life = null;
      if (n.human.down) { n.human.setPose('idle', 0, dt); continue; }
      if (n.stunT > 0) { n.stunT -= dt; n.human.look(0); n.human.group.userData.near = true; n.human.setPose(n.back > .3 ? 'walk' : 'idle', -(n.back || 0), dt); continue; }
      if (n.foe) continue; // brawl.js moves people who are fighting
      if (n.reactT > 0 && n.fleeT <= 0) {
        n.reactT -= dt; const q = n.reactAt?.rag?.state === 1 ? n.reactAt.rag.mid : n.reactAt?.group.position || p, g = n.human.group; g.rotation.y += wrapAngle(Math.atan2(q.x - pos.x, q.z - pos.z) - g.rotation.y) * Math.min(1, dt * 5);
        n.human.look(0); if (animate) { g.userData.near = d < 16; n.human.setPose(n.reactMode, 0, dt * every); } continue;
      }

      if (inVehicle && vspeed > 5 && d < 6 && n.jumpT <= 0 && n.behaviour !== 'sit') {
        const closing = -(velX * dx + velZ * dz) / (vspeed * (d || 1));
        if (closing > 0.75 && (n.nerve ??= Math.random()) > .45) { // the rest freeze
          const side = (velX * -dz - velZ * -dx) > 0 ? 1 : -1;
          n.jx = -velZ / vspeed * side; n.jz = velX / vspeed * side;
          n.jumpT = 0.55;
        }
      }

      if (n.fleeT > 0 && n.behaviour !== 'chase') {
        n.fleeT -= dt; const q = d || 1; moveTo(n, pos.x - dx / q * 4.2 * dt, pos.z - dz / q * 4.2 * dt); moved = true; mode = 'run'; speed = 4.2; face = Math.atan2(-dx, -dz);
      } else if (n.jumpT > 0) {
        n.jumpT -= dt;
        moveTo(n, pos.x + n.jx * 4.5 * dt, pos.z + n.jz * 4.5 * dt);
        moved = true;
        mode = 'run'; speed = 4.5;
        face = Math.atan2(dx, dz);
      } else if (n.behaviour === 'chase') {
        face = Math.atan2(dx, dz);
        if (d > 1.1) {
          const step = Math.min(4.6 * dt, d - 1.05);
          if (moveTo(n, pos.x + dx / d * step, pos.z + dz / d * step)) moved = true;
          mode = 'chase'; speed = 4.6;
        } else mode = 'talk';
      } else if ((life = minds.drive(n, dt, d, dx, dz, inVehicle))) {
        mode = life.mode; speed = life.speed; face = life.face; moved = life.moved; tempo = life.tempo;
      } else if (n.behaviour === 'wander' && n.track) {
        const tr = n.track; if (!n.paced && n.human.pace) { n.paced = true; tr.speed = n.human.pace * (.94 + Math.random() * .12); }
        const stop = (d < 2.2 && !inVehicle) || n.talkT > 0;
        if (stop) {
          face = Math.atan2(dx, dz);
          mode = n.talkT > 0 ? 'talk' : 'idle';
        } else {
          stepTrack(tr, tr.speed * dt);
          let tx = tr.x - pos.x, tz = tr.z - pos.z;
          const td = Math.sqrt(tx * tx + tz * tz);
          if (td > 0.001) {
            const step = Math.min(td, (tr.speed + (td > 0.5 ? 0.8 : 0.05)) * dt);
            pos.x += tx / td * step; pos.z += tz / td * step;
            face = Math.atan2(tx, tz);
            moved = true;
          }
          mode = n.jog ? 'run' : 'walk'; speed = tr.speed;
        }
      } else {
        if (n.talkT > 0) mode = n.behaviour === 'sit' ? 'sit' : 'talk';
        if (n.behaviour !== 'sit') {
          if (d < 3.5) face = Math.atan2(dx, dz);
          else face = n.heading;
        }
      }
      if (n.talkT > 0) n.talkT -= dt;

      if (moved) pos.y = height(pos.x, pos.z);
      if (n.jumpT > 0) pos.y = height(pos.x, pos.z) + Math.sin(Math.max(0, n.jumpT) / 0.55 * PI) * 0.45;
      if (face !== null) {
        const g = n.human.group;
        g.rotation.y = wrapAngle(g.rotation.y + wrapAngle(face - g.rotation.y) * Math.min(1, dt * (moved ? 6 : 4)));
      }
      if (animate) {
        let yaw = 0;
        if (d < (moved ? 3.5 : 6) && !inVehicle) {
          yaw = wrapAngle(Math.atan2(dx, dz) - n.human.group.rotation.y);
          yaw = Math.abs(yaw) > (moved ? 1.3 : 1.9) ? 0 : Math.max(-1.1, Math.min(1.1, yaw)) * (moved ? .6 : 1);
        }
        n.human.look(yaw);
        n.human.group.userData.near = d < 16; n.human.setPose(mode, speed, dt * every * tempo);
      }
    }
  }

  function nearest(pos, maxDist = 3) {
    if (G.player.inside) return null;
    let best = null, bd = maxDist * maxDist;
    for (let i = 0; i < list.length; i++) {
      const dx = list[i].pos.x - pos.x, dz = list[i].pos.z - pos.z;
      const d = dx * dx + dz * dz;
      if (d <= bd) { bd = d; best = list[i]; }
    }
    return best;
  }

  function talk(npc) {
    if (!npc) return null;
    const line = minds.greet(npc);
    npc.talkT = 3.5; npc.human.spoke = performance.now();
    return { id: npc.id, name: npc.name, text: caption(line), raw: line, npc };
  }

  // at most one unprompted line every ~9 s, from someone within 12 m
  function ambient(dt) {
    chatter -= dt;
    if (chatter > 0 || G.ui?.busy || G.state?.paused) return;
    chatter = 1; // nobody around: look again shortly
    const p = G.player.pos;
    let pick = null, seen = 0;
    for (let i = 0; i < list.length; i++) {
      const dx = list[i].pos.x - p.x, dz = list[i].pos.z - p.z;
      if (dx * dx + dz * dz < 144 && !list[i].human.down && !list[i].alarm && Math.random() * ++seen < 1) pick = list[i];
    }
    if (!pick) return;
    chatter = 9 + Math.random() * 2;
    const t = talk(pick);
    G.audio?.say?.(t.id, t.raw);
    G.ui?.subtitle?.(t.name, t.text, 4);
  }

  return { update, list, nearest, talk, spawn, remove, alarm: minds.alarm, remember: minds.remember, prompt: minds.prompt };
}
