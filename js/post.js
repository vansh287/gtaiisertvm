// Lens and light effects drawn after the scene: ambient occlusion, light shafts, motion blur, bloom, tone mapping, colour grade and film grain.
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const DEPTH = `uniform sampler2D tDepth; uniform vec2 uNF; float lin(float d){ return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); } float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;
export function createPost(G, quality) {
  const { renderer, scene, camera } = G, high = quality === 'high', HF = THREE.HalfFloatType, LF = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: HF, samples: high ? 4 : 2, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }), mixT = new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false }), aoA = new THREE.WebGLRenderTarget(4, 4, { ...LF, type: HF }), aoB = new THREE.WebGLRenderTarget(4, 4, { ...LF, type: HF }), ray = new THREE.WebGLRenderTarget(4, 4, LF);
  const nf = new THREE.Vector2(camera.near, camera.far), D = { tDepth: { value: rt.depthTexture }, uNF: { value: nf } }, quad = new FullScreenQuad(), size = new THREE.Vector2(), M = (u, f, defines = {}) => new THREE.ShaderMaterial({ uniforms: { ...D, ...u }, vertexShader: VS, fragmentShader: 'varying vec2 u;\n' + DEPTH + f, depthTest: false, depthWrite: false, defines, toneMapped: false });
  // two things in one pass: how much open sky each point sees within arm's reach (alpha), and the coloured light its lit neighbours bounce onto it (rgb)
  const ao = M({ tC: { value: rt.texture }, uP: { value: new THREE.Vector2() }, uPx: { value: new THREE.Vector2() }, uR: { value: .8 } }, `uniform sampler2D tC; uniform vec2 uP,uPx; uniform float uR;
    vec3 pos(vec2 q){ float z=lin(texture2D(tDepth,q).x); return vec3((q*2.-1.)*uP*z,-z); }
    void main(){ float d=texture2D(tDepth,u).x; vec3 P=pos(u); float z=-P.z; if(d>=.99999||z>130.){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
     vec3 a=pos(u+vec2(uPx.x,0.))-P,b=P-pos(u-vec2(uPx.x,0.)),c=pos(u+vec2(0.,uPx.y))-P,e=P-pos(u-vec2(0.,uPx.y)); vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
     float R=uR*(1.+z*.035), rad=clamp(R/(uP.y*2.*z),uPx.y*3.,.16), ph=ign(gl_FragCoord.xy)*6.2832, s=0.; vec3 gi=vec3(0.);
     for(int i=0;i<TAPS;i++){ float f=(float(i)+.5)/float(TAPS), t=ph+f*TURNS; vec2 q=u+vec2(cos(t)*uP.y/uP.x,sin(t))*rad*f*(mod(float(i),3.)>1.5?2.6:1.); vec3 v=pos(q)-P; float l=dot(v,v); { float c=max(0.,dot(v,N)/sqrt(l+1e-4)-.05), w=c/(1.+l*.35)*smoothstep(R*R*22.,R*R*3.,l); vec3 e=texture2D(tC,q).rgb; if(e.r+e.g+e.b>=0.) gi+=min(e,vec3(3.))*w; } s+=max(0.,dot(v,N)-.012*z*.12-.012)/(l+.02)*sqrt(l)*smoothstep(R*R*1.6,R*R*.2,l); }
     float o=1.-min(1.,s/float(TAPS)*2.1); float ff=smoothstep(45.,130.,z); gl_FragColor=vec4(gi/float(TAPS)*(1.-ff),mix(o,1.,ff)); }`, { TAPS: high ? 15 : 9, TURNS: high ? '31.4' : '18.8' });
  const blur = M({ tA: { value: null }, uD: { value: new THREE.Vector2() } }, `uniform sampler2D tA; uniform vec2 uD; void main(){ float z=lin(texture2D(tDepth,u).x), w=0.; vec4 s=vec4(0.); for(int i=-3;i<=3;i++){ vec2 q=u+uD*float(i); float k=exp(-float(i*i)*.16)*max(0.,1.-abs(lin(texture2D(tDepth,q).x)-z)/(z*.03+.05)); s+=texture2D(tA,q)*k; w+=k; } gl_FragColor=w>0.?s/w:texture2D(tA,u); }`);
  // light shafts: sky seen along the line towards the sun
  const shaft = M({ uS: { value: new THREE.Vector2() }, uA: { value: 1 } }, `uniform vec2 uS; uniform float uA; void main(){ vec2 st=(uS-u)*.82/float(TAPS), q=u+st*ign(gl_FragCoord.xy); float s=0.,k=1.,w=0.; for(int i=0;i<TAPS;i++){ vec2 d=(q-uS)*vec2(uA,1.); s+=step(.99999,texture2D(tDepth,clamp(q,0.,1.)).x)*k*(1.-smoothstep(.1,.85,length(d))); w+=k; k*=.965; q+=st; } vec2 e=(u-uS)*vec2(uA,1.); gl_FragColor=vec4(vec3(s/w*exp(-length(e)*1.25)),1.); }`, { TAPS: high ? 30 : 18 });
  const mix = M({ tC: { value: rt.texture }, tA: { value: aoA.texture }, tR: { value: ray.texture }, uRay: { value: new THREE.Color() }, uAO: { value: 1 }, uInv: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uBlur: { value: 0 }, uNear: { value: 3 } }, `uniform sampler2D tC,tA,tR; uniform vec3 uRay; uniform float uAO,uBlur,uNear; uniform mat4 uInv,uPrev; float ok(float x){ return x>=0.&&x<80.?x:x>=80.?80.:0.; } // one broken pixel would spread through the glow
    void main(){ float d=texture2D(tDepth,u).x, z=lin(d); vec3 c=texture2D(tC,u).rgb;
    #ifdef BLUR
     if(uBlur>0.){ vec4 w=uInv*vec4(vec3(u,d)*2.-1.,1.); vec4 o=uPrev*vec4(w.xyz/w.w,1.); vec2 v=(u-(o.xy/o.w*.5+.5))*uBlur; float l=length(v); v*=min(1.,.028/max(l,1e-5))*smoothstep(uNear,uNear+1.2,z); if(l>.0012){ float n=1., j=ign(gl_FragCoord.xy)-.5; for(int i=0;i<6;i++){ vec2 q=u+v*((float(i)+.5+j)/6.-.5); float k=step(uNear,lin(texture2D(tDepth,q).x)); vec3 e=texture2D(tC,q).rgb; if(!(e.r+e.g+e.b>=0.)) k=0.; else c+=e*k; n+=k; } c/=n; } }
    #endif
     float l=dot(c,vec3(.25,.6,.15)), o; vec4 ag=texture2D(tA,u); vec3 alb=c/(l+.22); o=mix(1.,ag.a,uAO*(1.-smoothstep(.5,1.8,l)*.55)); c*=mix(vec3(o),vec3(1.),vec3(.10,.04,0.)*(1.-o)); c+=ag.rgb*min(alb,vec3(2.))*uAO*.85; c+=uRay*texture2D(tR,u).r; gl_FragColor=vec4(ok(c.r),ok(c.g),ok(c.b),1.); }`, high ? { BLUR: 1 } : {});
  const end = M({ tC: { value: mixT.texture }, uT: { value: 0 }, uGrain: { value: .035 }, uCA: { value: high ? .0011 : 0 } }, `uniform sampler2D tC; uniform float uT,uGrain,uCA; void main(){ vec2 e=u-.5; float r2=dot(e,e); vec3 c=texture2D(tC,u).rgb; if(uCA>0.){ c.r=texture2D(tC,u+e*r2*uCA*8.).r; c.b=texture2D(tC,u-e*r2*uCA*8.).b; } gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
     c=gl_FragColor.rgb; float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.12); c=mix(c,c*c*(3.-2.*c),.14); c=pow(max(c,0.),vec3(.94)); c*=mix(vec3(.975,1.,1.03),vec3(1.03,1.,.96),smoothstep(.1,.85,l)); c*=1.-r2*.34;
     float g=fract(sin(dot(gl_FragCoord.xy+uT*61.7,vec2(12.9898,78.233)))*43758.5453)-.5; c+=g*uGrain*(1.-l*.65); gl_FragColor=vec4(c,1.); }`); end.toneMapped = true;
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .24, .6, .95), VP = new THREE.Matrix4(), old = new THREE.Matrix4(), s3 = new THREE.Vector3(), lastEye = new THREE.Vector3(); let first = true, t = 0; const api = { level: high ? 3 : 2, bloom, rt, mixT };
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); quad.render(renderer); };
  api.setSize = (w, h, ratio) => { const W = Math.max(8, Math.floor(w * ratio)), H = Math.max(8, Math.floor(h * ratio)), k = high ? .6 : .5; size.set(W, H); rt.setSize(W, H); mixT.setSize(W, H); aoA.setSize(W * k | 0, H * k | 0); aoB.setSize(W * k | 0, H * k | 0); ray.setSize(W / 4 | 0, H / 4 | 0); bloom.setSize(W, H); first = true; };
  api.render = dt => {
    t = (t + dt) % 10; const auto = renderer.autoClear; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera); renderer.autoClear = false; camera.updateMatrixWorld(); nf.set(camera.near, camera.far); const ty = Math.tan(camera.fov * Math.PI / 360);
    if (api.level > 0) { ao.uniforms.uP.value.set(ty * camera.aspect, ty); ao.uniforms.uPx.value.set(1 / aoA.width, 1 / aoA.height); pass(ao, aoA); blur.uniforms.tA.value = aoA.texture; blur.uniforms.uD.value.set(1 / aoA.width, 0); pass(blur, aoB); blur.uniforms.tA.value = aoB.texture; blur.uniforms.uD.value.set(0, 1 / aoA.height); pass(blur, aoA); } mix.uniforms.uAO.value = api.level > 0 ? 1 : 0;
    // sun on screen, faded out when it is behind you or far off the edge
    let k = 0; const sky = G.sky; if (api.level > 1 && !G.player.inside && sky.shaft) { s3.copy(sky.dir).multiplyScalar(1000).add(camera.position).project(camera); const face = camera.getWorldDirection(lastDir).dot(sky.dir); if (face > .05 && s3.z < 1) { const x = s3.x * .5 + .5, y = s3.y * .5 + .5, out = Math.max(0, Math.abs(x - .5) - .5, Math.abs(y - .5) - .5); k = Math.max(0, 1 - out / .55) * Math.min(1, (face - .05) * 3); if (k > .01) { shaft.uniforms.uS.value.set(x, y); shaft.uniforms.uA.value = camera.aspect; pass(shaft, ray); } } }
    mix.uniforms.uRay.value.set(sky.glow || '#ffd9a0').multiplyScalar(k > .01 ? k * sky.shaft : 0);
    if (high) { VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); const jump = lastEye.distanceTo(camera.position) > 3; mix.uniforms.uInv.value.copy(VP).invert(); mix.uniforms.uPrev.value.copy(first || jump ? VP : old); mix.uniforms.uBlur.value = api.level > 2 && !first && !jump ? Math.min(1.4, .0085 / Math.max(dt, .004)) : 0; mix.uniforms.uNear.value = (G.eyeDist || 3) + .7; old.copy(VP); lastEye.copy(camera.position); first = false; }
    pass(mix, mixT); bloom.renderToScreen = false; bloom.render(renderer, null, mixT, dt, false); end.uniforms.uT.value = t; pass(end, null); renderer.autoClear = auto;
  };
  const lastDir = new THREE.Vector3(); return api;
}
