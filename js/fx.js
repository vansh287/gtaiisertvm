// Small effects: dust when a body lands, stars round a dizzy head.
import * as THREE from 'three';
import { canvas, tex } from './tex.js';
export function createFx(G) {
  const soft = tex(canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), { repeat: false });
  const dust = [], N = 26; for (let i = 0; i < N; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#b9a081', transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; G.scene.add(s); dust.push({ s, t: 9, v: new THREE.Vector3() }); } let next = 0;
  function puff(x, y, z, n = 8, k = 1) { for (let i = 0; i < n; i++) { const d = dust[next++ % N], a = Math.random() * 6.28, r = .5 + Math.random() * 1.1; d.t = 0; d.k = k; d.s.visible = true; d.s.position.set(x + Math.cos(a) * .15, y + .08, z + Math.sin(a) * .15); d.v.set(Math.cos(a) * r, .3 + Math.random() * .7, Math.sin(a) * r); } }
  const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .022 : .052, a = i * Math.PI / 5; sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } const sg = new THREE.ExtrudeGeometry(sh, { depth: .012, bevelEnabled: false }), sm = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffae00', emissiveIntensity: .7, roughness: .4 });
  const rings = [0, 1, 2].map(() => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(sg, sm); m.position.set(Math.cos(i * 1.257) * .24, 0, Math.sin(i * 1.257) * .24); g.add(m); } g.visible = false; G.scene.add(g); return { g, t: 0, h: null }; }), at = new THREE.Vector3();
  function stars(h, secs = 2.4) { if (!h.head) return; const r = rings.find(q => q.h === h) || rings.reduce((a, b) => a.t < b.t ? a : b); r.h = h; r.t = secs; }
  function update(dt) {
    for (const d of dust) { if (d.t > .8) { d.s.visible = false; continue; } d.t += dt; d.v.multiplyScalar(Math.exp(-3 * dt)); d.s.position.addScaledVector(d.v, dt); d.s.scale.setScalar((.18 + d.t * .9) * d.k); d.s.material.opacity = Math.max(0, .5 * (1 - d.t / .8)); }
    for (const r of rings) { r.t -= dt; r.g.visible = r.t > 0 && !!r.h?.group.visible; if (!r.g.visible) continue; r.h.head.getWorldPosition(at); r.g.position.lerp(at.setY(at.y + .3), r.g.userData.on === r.h ? .5 : 1); r.g.userData.on = r.h; r.g.rotation.y += dt * 5; r.g.scale.setScalar(Math.min(1, r.t * 3)); for (const m of r.g.children) m.rotation.y += dt * 6; }
  }
  return { puff, stars, update };
}
// Things in the air: sunlit dust, falling leaves, fireflies at night. One draw call that follows the camera.
export function createAir(G) {
  const N = G.quality === 'high' ? 620 : G.quality === 'low' ? 140 : 340, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3), k = new Float32Array(N * 2); for (let i = 0; i < N; i++) { p.set([Math.random() * 26, Math.random() * 9, Math.random() * 26], i * 3); k[i * 2] = i < N * .09 ? 1 : i < N * .2 ? 2 : 0; k[i * 2 + 1] = Math.random(); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('kd', new THREE.BufferAttribute(k, 2));
  const U = { t: { value: 0 }, c: { value: new THREE.Vector3() }, y: { value: 0 }, px: { value: 600 }, wind: { value: .5 }, night: { value: 0 }, day: { value: 1 }, inside: { value: 0 }, sun: { value: new THREE.Vector3() }, col: { value: new THREE.Color() } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: `attribute vec2 kd; uniform float t,y,px,wind,night,day,inside; uniform vec3 c,sun; varying vec4 v; varying float a;
void main(){ vec3 q=position; float s=kd.y; if(kd.x>.5&&kd.x<1.5){ q.y-=t*(.55+s*.4); q.x+=t*wind*1.2+sin(t*1.7+s*40.)*.35; q.z+=cos(t*1.3+s*31.)*.35; } else { q+=vec3(sin(t*.31+s*50.)*.6+t*wind*.12,sin(t*.23+s*70.)*.4,cos(t*.27+s*60.)*.6); }
 vec3 b=vec3(26.,9.,26.), o=vec3(c.x-13.,y-.3,c.z-13.); q=mod(q-o,b)+o; vec4 e=viewMatrix*vec4(q,1.); float d=-e.z; gl_Position=projectionMatrix*e; vec3 vd=normalize(q-cameraPosition); float fwd=pow(max(dot(vd,sun),0.),6.);
 if(kd.x<.5){ a=(.10+1.1*fwd)*day*(1.-night)+inside*.22; gl_PointSize=px*.011/d; } else if(kd.x<1.5){ a=.95*(1.-inside)*day*step(.35,s); gl_PointSize=px*.085/d; } else { float f=pow(max(0.,sin(t*(.9+s)+s*90.)),6.); a=night*f*(1.-inside)*step(q.y-y,2.6); gl_PointSize=px*.05/d; }
 a*=smoothstep(.4,1.4,d)*(1.-smoothstep(9.,13.,d)); v=vec4(kd.x,s,t*(1.5+s*2.)+s*20.,d); if(a<.004) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `varying vec4 v; varying float a; uniform vec3 col; void main(){ vec2 q=gl_PointCoord*2.-1.; if(v.x>.5&&v.x<1.5){ float c=cos(v.z),s=sin(v.z); q=mat2(c,-s,s,c)*q; q.y/=.25+.35*abs(sin(v.z*.7)); float w=.62*(1.-q.x*q.x); if(abs(q.y)>w||abs(q.x)>.95) discard; gl_FragColor=vec4(mix(vec3(.30,.26,.05),vec3(.42,.17,.04),v.y)*(1.-.4*step(abs(q.y),.06))*col*.8,a); } else { float r=dot(q,q); if(r>1.) discard; float f=(1.-r)*(1.-r); gl_FragColor=v.x>1.5?vec4(vec3(1.6,2.6,.5)*(f+pow(max(0.,1.-r*6.),2.)*3.),a*f):vec4(col*1.3,a*f); } }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; G.scene.add(o); G.noMirror = [o];
  return { update(dt) { const s = G.state, i = !!G.player.inside, c = G.camera; U.t.value = (U.t.value + dt) % 5000; U.c.value.copy(c.position); U.y.value = G.player.pos.y; U.px.value = G.renderer.domElement.height; U.wind.value = s.rain ? 1.4 : .5; U.night.value = s.night ? 1 : 0; U.day.value = s.rain && !i ? .25 : 1; U.inside.value = i ? 1 : 0; U.sun.value.copy(G.sky.dir); U.col.value.set(i ? '#fff0d8' : G.sky.glow).multiplyScalar(s.night ? .15 : 1); } };
}
