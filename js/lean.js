// Draws the same picture with far less work: small parts are fused into one piece, things that never move are not recalculated,
// and things too small to notice in the distance are skipped.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
let gloss = false; export const keepGloss = b => { gloss = b; };
const FM = {}, fused = side => FM[side] ||= (() => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, side }); m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rme; varying vec3 vRme;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRme=rme;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRme;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vRme.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vRme.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vColor.rgb*vRme.z;'); }; m.customProgramCacheKey = () => 'fused'; return m; })();
// `keep` lists the parts that still move on their own (body, wheels); everything below each becomes one mesh
export function fuse(keep) {
  const K = new Set(keep), rel = new THREE.Matrix4();
  for (const root of keep) {
    root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), gone = [];
    const walk = o => { for (const c of o.children) { if (K.has(c)) continue; if (c.isMesh && !c.isSkinnedMesh && !c.isInstancedMesh && !Array.isArray(c.material)) gone.push(c); walk(c); } }; walk(root);
    for (const o of gone) {
      const m = o.material, done = !!o.geometry.attributes.rme, plain = !done && !m.map && !m.transparent && !m.normalMap && m.isMeshStandardMaterial && !(gloss && m.isMeshPhysicalMaterial), mat = plain ? fused(m.side) : m; let g = o.geometry.clone().applyMatrix4(rel.multiplyMatrices(inv, o.matrixWorld)); if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (!(k === 'position' || k === 'normal' || (done && /^(color|rme)$/.test(k)) || (k === 'uv' && !plain && !done))) g.deleteAttribute(k); g.morphAttributes = {};
      if (plain) { const n = g.attributes.position.count, c = new Float32Array(n * 3), r = new Float32Array(n * 3), ro = m.isMeshPhysicalMaterial ? Math.min(m.roughness, .2) : m.roughness, e = m.emissive.r + m.emissive.g > 0 ? m.emissiveIntensity : 0; for (let i = 0; i < n * 3; i += 3) { c[i] = m.color.r; c[i + 1] = m.color.g; c[i + 2] = m.color.b; r[i] = ro; r[i + 1] = m.metalness; r[i + 2] = e; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('rme', new THREE.BufferAttribute(r, 3)); }
      const b = by.get(mat) || by.set(mat, { L: [], cast: false }).get(mat); b.L.push(g); b.cast ||= o.castShadow;
    }
    for (const o of gone) o.removeFromParent();
    for (const [mat, b] of by) {
      // parts can only be joined when they carry the same data: what one of them lacks (mostly uv on hand-made sheets) goes from all
      for (const g of b.L) for (const k of Object.keys(g.attributes)) if (!b.L.every(q => q.attributes[k])) for (const q of b.L) q.deleteAttribute(k);
      const g = b.L.length > 1 ? mergeGeometries(b.L) : b.L[0], o = new THREE.Mesh(g, mat); o.castShadow = b.cast; o.receiveShadow = true; root.add(o); }
  }
}
// hidden rooms and far people keep their old positions until they are shown again
const was = THREE.Object3D.prototype.updateMatrixWorld; THREE.Object3D.prototype.updateMatrixWorld = function (force) { if (!this.visible && !force) return; was.call(this, force); };
export const freeze = g => { g.updateMatrixWorld(true); g.updateMatrixWorld = () => { }; };
// shadows from four smooth samples instead of twenty-five
export function quickShadows() {
  const k = 'shadowmap_pars_fragment', s = THREE.ShaderChunk[k], a = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )'); if (a < 0 || b < 0) return;
  THREE.ShaderChunk[k] = s.slice(0, a) + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
   vec2 st = shadowCoord.xy * shadowMapSize - .5, sf = fract(st), sb = (floor(st) + .5) / shadowMapSize, tx = 1. / shadowMapSize; sf = sf * sf * (3. - 2. * sf);
   shadow = mix(mix(texture2DCompare(shadowMap, sb, shadowCoord.z), texture2DCompare(shadowMap, sb + vec2(tx.x, 0.), shadowCoord.z), sf.x), mix(texture2DCompare(shadowMap, sb + vec2(0., tx.y), shadowCoord.z), texture2DCompare(shadowMap, sb + tx, shadowCoord.z), sf.x), sf.y);
` + s.slice(b);
}
export function createCull(G) {
  const L = [], c = new THREE.Vector3(), sp = new THREE.Sphere(), bx = new THREE.Box3(); let n = 0;
  return { detail: 1, add(o, moving) { if (moving) { L.push({ o, r: 2, m: true }); return; } bx.setFromObject(o); if (bx.isEmpty()) return; bx.getBoundingSphere(sp); if (sp.radius < 16) L.push({ o, r: sp.radius, x: sp.center.x, y: sp.center.y, z: sp.center.z }); },
    update() { if (G.player.inside) return; const p = G.camera.position; for (let i = n++ % 8; i < L.length; i += 8) { const q = L[i], o = q.o; const x = q.m ? o.position.x : q.x, z = q.m ? o.position.z : q.z, d = Math.hypot(x - p.x, z - p.z); o.visible = d < (30 + q.r * 62) * this.detail; } } };
}
