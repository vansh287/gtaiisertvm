// Effects and ambience are synthesised with WebAudio; comedy clips and the mumble are in meme.js, the radio in music.js.
// Nothing does anything until unlock().
import { createClips, voiceOf, mumbleWave } from './meme.js';
import { createMusic, save } from './music.js';
const hz = n => 440 * Math.pow(2, (n - 69) / 12);

export function createAudio(G) {
  let ctx = null, master = null, comp = null, sfx = null, musicBus = null, ambBus = null;
  let noiseBuf = null;
  let muted = false;
  let eng = null, engKind = null;
  let rainGain = null, insectGain = null, windGain = null, windWas = 0, skid = null, lastPick = 0, pickRun = 0;
  let birdT = 2, cricketT = 0.5;
  let manifest = {};
  let clip = null, voiceNode = null;
  let revIn = null, revOn = false, mouth = null, sayEnd = 0;
  const store = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
  let sfxVol = Math.max(0, Math.min(1, +store('mm-sfx-vol', 1) || 0)), voices = store('mm-mumble', 'on') !== 'off';

  try {
    if (typeof fetch === 'function') {
      fetch('voices/manifest.json')
        .then(r => (r.ok ? r.json() : {}))
        .then(j => { manifest = j || {}; })
        .catch(() => {});
    }
  } catch (e) { /* offline or file:// */ }

  function unlock() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        comp = ctx.createDynamicsCompressor();
        comp.connect(ctx.destination);
        master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(comp);
        sfx = ctx.createGain(); sfx.gain.value = sfxVol; sfx.connect(master);
        if (!G.lite) { // one small room, heard only indoors
          const n = Math.floor(ctx.sampleRate * .7), ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
          const conv = ctx.createConvolver(); conv.buffer = ir; revIn = ctx.createGain(); revIn.gain.value = .22; revIn.connect(conv); conv.connect(master);
        }
        musicBus = ctx.createGain(); musicBus.connect(master);
        ambBus = ctx.createGain(); ambBus.connect(master);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        rainGain = loopNoise('lowpass', 2600, 0.5);
        insectGain = loopNoise('bandpass', 6200, 14);
        windGain = loopNoise('bandpass', 400, 0.7);
        music.unlock(); setTimeout(clips.preload, 5000);
      }
      if (ctx.state === 'suspended') ctx.resume();
      music.unlock();
    } catch (e) { console.warn('audio', e); ctx = null; }
  }

  function loopNoise(type, freq, q) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(ambBus);
    src.start(0, Math.random());
    g.f = f;
    return g;
  }

  function envelope(t, vol, attack, dur, dest) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.01, dur));
    g.connect(dest);
    return g;
  }

  function tone(freq, t, dur, type = 'sine', vol = 0.2, dest = sfx, attack = 0.005, slide = 0, cutoff = 0) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    const g = envelope(t, vol, attack, dur, dest);
    if (cutoff) {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff;
      o.connect(f); f.connect(g);
    } else o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function noise(t, dur, type, freq, vol, q = 1, dest = sfx, attack = 0.003, slide = 0) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (slide) f.frequency.exponentialRampToValueAtTime(slide, t + dur);
    s.connect(f); f.connect(envelope(t, vol, attack, dur, dest));
    s.start(t, Math.random() * Math.max(0, 1.9 - dur));
    s.stop(t + dur + 0.05);
  }

  // ---- engines ----
  function killEngine() {
    if (!eng) return;
    const e = eng; eng = null;
    try {
      const t = ctx.currentTime;
      e.out.gain.setTargetAtTime(0, t, 0.05);
      for (const s of e.sources) s.stop(t + 0.3);
    } catch (err) { /* already stopped */ }
  }

  function buildEngine(kind) {
    const cfg = kind === 'hatch' || kind === 'saloon'
      ? { a: 'sawtooth', b: 'triangle', base: kind === 'hatch' ? 46 : 36, range: 110, ratio: 2, lfo: .5, depth: .22, type: 'lowpass', cut: 620, q: 2, vol: .15 } : kind === 'bike'
      ? { a: 'sawtooth', b: 'square', base: 46, range: 92, ratio: .5, lfo: .24, depth: .85, type: 'lowpass', cut: 560, q: 4, vol: .24 }
      : kind === 'auto'
      ? { a: 'square', b: 'sawtooth', base: 58, range: 130, ratio: 2.01, lfo: 0.5, depth: 0.42, type: 'bandpass', cut: 700, q: 1.1, vol: 0.15 }
      : kind === 'jeep' || kind === 'bus'
        ? { a: 'sawtooth', b: 'square', base: 30, range: 62, ratio: 0.5, lfo: 0.75, depth: 0.35, type: 'lowpass', cut: 380, q: 2, vol: 0.2 }
        : { a: 'sawtooth', b: 'triangle', base: 40, range: 105, ratio: 1.5, lfo: 0.33, depth: 0.55, type: 'lowpass', cut: 850, q: 3, vol: 0.17 };
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lfo = ctx.createOscillator();
    o1.type = cfg.a; o2.type = cfg.b; lfo.type = 'square';
    const filt = ctx.createBiquadFilter(); filt.type = cfg.type; filt.frequency.value = cfg.cut; filt.Q.value = cfg.q;
    const am = ctx.createGain(); am.gain.value = 1 - cfg.depth;
    const depth = ctx.createGain(); depth.gain.value = cfg.depth;
    const out = ctx.createGain(); out.gain.value = 0;
    o1.connect(filt); o2.connect(filt); filt.connect(am); lfo.connect(depth); depth.connect(am.gain); am.connect(out); out.connect(sfx);
    o1.frequency.value = cfg.base; o2.frequency.value = cfg.base * cfg.ratio; lfo.frequency.value = cfg.base * cfg.lfo;
    o1.start(); o2.start(); lfo.start();
    return { cfg, o1, o2, lfo, filt, out, sources: [o1, o2, lfo] };
  }

  function engine(kind, speed01 = 0, throttle = 0, rev = null) {
    if (!ctx) return;
    kind = kind || null;
    if (kind !== engKind || (kind && !eng)) {
      killEngine();
      engKind = kind;
      if (kind) eng = buildEngine(kind);
    }
    if (!eng) return;
    const t = ctx.currentTime, c = eng.cfg;
    const s = Math.max(0, Math.min(1, Math.abs(speed01) || 0));
    const th = Math.max(0, Math.min(1, Math.abs(throttle) || 0));
    // fake gear changes
    const gear = s < 0.33 ? s / 0.33 : s < 0.66 ? 0.35 + (s - 0.33) / 0.33 * 0.5 : 0.55 + (s - 0.66) / 0.34 * 0.45;
    const f = c.base + c.range * (rev ?? gear) + th * 9;
    eng.o1.frequency.setTargetAtTime(f, t, 0.06);
    eng.o2.frequency.setTargetAtTime(f * c.ratio, t, 0.06);
    eng.lfo.frequency.setTargetAtTime(f * c.lfo, t, 0.06);
    eng.filt.frequency.setTargetAtTime(c.cut * (0.8 + s * 0.6 + th * 0.5), t, 0.08);
    eng.out.gain.setTargetAtTime(c.vol * (0.55 + th * 0.3 + s * 0.15), t, 0.08);
  }

  function step(surface) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const j = 0.85 + Math.random() * 0.3;
    if (surface === 'grass') noise(t, 0.11, 'bandpass', 2600 * j, 0.09, 0.7, sfx, 0.012);
    else if (surface === 'water') { noise(t, 0.18, 'bandpass', 900 * j, 0.16, 1.4, sfx, 0.01, 2400); }
    else if (surface === 'mud') { noise(t, 0.14, 'lowpass', 500 * j, 0.2, 2); }
    else if (surface === 'wood') { tone(150 * j, t, 0.08, 'triangle', 0.14); noise(t, 0.05, 'bandpass', 900, 0.08, 2); }
    else if (surface === 'tile' || surface === 'indoor') { noise(t, 0.05, 'highpass', 1800 * j, 0.07); tone(230 * j, t, 0.05, 'sine', 0.08); }
    else { noise(t, 0.07, 'lowpass', 1300 * j, 0.13, 0.8); tone(95 * j, t, 0.06, 'sine', 0.09); }
  }

  // a sound from somewhere else: quieter, duller and to one side
  function place(at, vol = 1) {
    if (!at || at.x === undefined) { if (vol >= 1) return sfx; const g = ctx.createGain(); g.gain.value = vol; g.connect(sfx); return g; }
    const p = G.player.pos, e = G.camera.matrixWorld.elements, dx = at.x - p.x, dz = at.z - p.z, d = Math.hypot(dx, dz);
    const g = ctx.createGain(), f = ctx.createBiquadFilter(); g.gain.value = vol * Math.max(.05, 1 / (1 + d / 14)); f.type = 'lowpass'; f.frequency.value = 14000 / (1 + d / 9); g.connect(f);
    if (ctx.createStereoPanner) { const s = ctx.createStereoPanner(); s.pan.value = d < 1 ? 0 : Math.max(-.85, Math.min(.85, (dx * e[0] + dz * e[2]) / d)); f.connect(s); s.connect(sfx); } else f.connect(sfx);
    return g;
  }

  function clap(at) { if (!ctx) return; const t = ctx.currentTime, out = place(at); noise(t, .05, 'bandpass', 1500, .7, .8, out, .001); noise(t + .008, .11, 'bandpass', 2600, .35, 1.4, out, .002); }
  function crowd(at) { // a few people going "ohhh!" and clapping
    if (!ctx) return; const t = ctx.currentTime, out = place(at);
    for (let i = 0; i < 5; i++) { const f = 210 + Math.random() * 260, d = i * .06; tone(f, t + d, .7 + Math.random() * .3, 'sawtooth', .035, out, .12, f * (1.25 + Math.random() * .2), 1300); }
    for (let i = 0; i < 9; i++) noise(t + .15 + Math.random() * .9, .05, 'bandpass', 1300 + Math.random() * 1500, .14, 1, out, .001);
  }

  function horn(k, vol = 1, at) {
    G.emit?.('honk', at);
    if (!ctx) return;
    const out = place(at, at ? Math.min(1, vol * 1.5) : vol);
    const t = ctx.currentTime;
    const kind = k || engKind || (G.player && G.player.vehicle && G.player.vehicle.kind) || 'scooter';
    if (kind === 'cycle') { for (const d of [0, .11, .34, .45]) { tone(2350, t + d, .35, 'sine', .12, out, .001); tone(3890, t + d, .22, 'sine', .05, out, .001); } return; }
    if (kind === 'auto') {
      // rubber bulb horn: pom pom
      for (const d of [0, 0.27]) {
        tone(262, t + d, 0.2, 'sawtooth', 0.25, out, 0.03, 225, 1300);
        tone(393, t + d, 0.18, 'square', 0.08, out, 0.03, 340, 1100);
      }
    } else if (kind === 'jeep' || kind === 'bus') {
      tone(311, t, 0.55, 'sawtooth', 0.17, out, 0.02, 0, 2200);
      tone(392, t, 0.55, 'sawtooth', 0.15, out, 0.02, 0, 2200);
    } else {
      for (const d of [0, 0.17]) {
        tone(880, t + d, 0.12, 'square', 0.1, out, 0.008, 0, 3500);
        tone(1108, t + d, 0.12, 'square', 0.06, out, 0.008, 0, 3500);
      }
    }
  }

  // a dog's yelp
  function yelp(vol = 1, at) { if (!ctx) return; const t = ctx.currentTime, out = place(at, vol); for (const d of [0, .17]) tone(980, t + d, .13, 'triangle', .16, out, .01, 520, 2600); }

  function crash() {
    if (!ctx) return;
    const fall = /cycle|scooter|bike/.test(G.player.vehicle?.kind); clips.meme(fall || Math.random() < .5 ? 'ayyo' : 'glass', { vol: .9, chance: .8, every: 20 }); if (fall) clips.meme('slip', { vol: .6, chance: .4, every: 20 });
    const t = ctx.currentTime;
    noise(t, 0.45, 'lowpass', 2800, 0.5, 0.7, sfx, 0.002, 200);
    tone(110, t, 0.3, 'sine', 0.45, sfx, 0.003, 38);
    for (let i = 0; i < 6; i++) tone(500 + Math.random() * 2200, t + 0.03 + Math.random() * 0.25, 0.09, 'triangle', 0.07);
  }

  function pickup() {
    if (!ctx) return;
    const t = ctx.currentTime;
    pickRun = t - lastPick < 4 ? Math.min(6, pickRun + 1) : 0; lastPick = t; // quick pickups climb
    [76, 81, 85, 88].map(n => n + pickRun * 2).forEach((n, i) => {
      tone(hz(n), t + i * 0.055, 0.18, 'triangle', 0.16);
      tone(hz(n + 12), t + i * 0.055, 0.1, 'sine', 0.05);
    });
  }

  // tyres crying in a slide
  function squeal(k) {
    if (!ctx || (!skid && !k)) return;
    skid ||= loopNoise('bandpass', 1500, 9);
    skid.gain.setTargetAtTime(k * .5, ctx.currentTime, k ? .03 : .08); skid.f.frequency.setTargetAtTime(1150 + k * 500 + Math.random() * 120, ctx.currentTime, .05);
  }

  // rushing air, louder and brighter with speed
  function wind(s) {
    if (!ctx || Math.abs(s - windWas) < 0.01 && (s || !windWas)) return;
    windWas = s;
    windGain.gain.setTargetAtTime(s * s * 0.5, ctx.currentTime, 0.2);
    windGain.f.frequency.setTargetAtTime(350 + s * 1100, ctx.currentTime, 0.2);
  }

  function ui() {
    if (!ctx) return;
    tone(720, ctx.currentTime, 0.06, 'triangle', 0.1, sfx, 0.003, 980);
  }

  function brass(n, t, dur, vol) {
    tone(hz(n), t, dur, 'sawtooth', vol, sfx, 0.03, 0, 1900);
    tone(hz(n) * 1.006, t, dur, 'sawtooth', vol * 0.7, sfx, 0.03, 0, 1900);
  }

  function bell(n = 1) { if (!ctx) return; for (let i = 0; i < n; i++) { const t = ctx.currentTime + i * .22; tone(880, t, .7, 'triangle', .25); tone(2090, t, .35, 'sine', .08); } }
  function missionPass() {
    if (!ctx) return;
    music.duck(2.2); if (clips.meme(Math.random() < .4 ? 'dhol' : 'victory', { vol: .9, every: 20 })) return;
    const t = ctx.currentTime + 0.02;
    // original sting: D major lift, C to E resolve
    const chords = [[0, 0.22, [50, 62, 66, 69]], [0.24, 0.22, [52, 64, 67, 72]], [0.48, 1.5, [52, 64, 68, 71, 76]]];
    for (const [at, dur, notes] of chords) for (const n of notes) brass(n, t + at, dur, 0.065);
    [76, 80, 83, 88, 92].forEach((n, i) => tone(hz(n), t + 0.55 + i * 0.09, 0.6, 'triangle', 0.08));
    noise(t + 0.48, 0.9, 'highpass', 6000, 0.08);
    tone(90, t + 0.48, 0.4, 'sine', 0.3, sfx, 0.003, 45);
  }

  function missionFail(clip = 'fail') {
    if (!ctx) return;
    music.duck(2.2); if (clips.meme(clip, { vol: .9, every: 15 })) return;
    const t = ctx.currentTime + 0.02;
    [[58, 0], [57, 0.3], [55, 0.6]].forEach(([n, at]) => { brass(n, t + at, 0.3, 0.09); brass(n + 6, t + at, 0.3, 0.05); });
    for (const n of [38, 50, 53, 56]) brass(n, t + 0.92, 1.4, 0.08);
    tone(70, t + 0.92, 0.9, 'sine', 0.35, sfx, 0.01, 35);
  }

  function quizAlarm() {
    if (!ctx) return;
    music.duck(1.5);
    const t = ctx.currentTime;
    for (let i = 0; i < 6; i++) tone(i % 2 ? 740 : 988, t + i * 0.16, 0.14, 'square', 0.11, sfx, 0.005, 0, 3000);
  }

  function thunder() {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(t, 0.25, 'highpass', 900, 0.22);
    noise(t + 0.08, 1.9, 'lowpass', 420, 0.6, 0.6, sfx, 0.08, 60);
    noise(t + 0.55, 1.4, 'lowpass', 240, 0.45, 0.8, sfx, 0.2, 50);
    tone(52, t + 0.1, 1.6, 'sine', 0.3, sfx, 0.1, 28);
  }

  // moments worth a noise that no single game announces
  let chased = false, motor = false, foes = [];
  function moments() {
    const chase = (G.heat?.level || 0) > 1 || !!G.ui?.targets?.some(t => t.color === '#ff4a3a');
    if (chase && !chased) clips.meme('hero', { every: 40 });
    const on = /scooter|bike|jeep|hatch|saloon/.test(G.player?.vehicle?.kind);
    if (on && !motor) clips.meme('swag', { chance: .6, every: 45 });
    const now = G.fight?.brawl?.foes || [];
    if (foes.length && !now.length && foes.some(f => f.t.h.down) && !G.player.human.down) clips.meme('hero', { every: 20 });
    chased = chase; motor = on; if (now.length) foes = now.slice(); else if (foes.length) foes = [];
  }

  function update(dt) {
    music.update(dt);
    if (!ctx || ctx.state !== 'running') return;
    if (G.ui?.playing) moments();
    const t = ctx.currentTime;
    const st = G.state || {};
    const inside = G.player && G.player.inside;
    const riding = !!(G.player && G.player.vehicle);
    if (!riding && eng) engine(null);

    const rain = !!st.rain, night = !!st.night;
    const talking = t < sayEnd;
    rainGain.gain.setTargetAtTime(rain ? (inside ? 0.07 : 0.22) : 0, t, 0.6);
    insectGain.gain.setTargetAtTime(rain || inside ? 0 : (night ? 0.035 : 0.018) * (0.7 + Math.sin(t * 0.7) * 0.3), t, 0.5);
    ambBus.gain.setTargetAtTime((riding ? 0.5 : 1) * (talking || clip ? 0.45 : 1) * sfxVol, t, 0.25);
    if (revIn && !!inside !== revOn) { revOn = !!inside; if (revOn) sfx.connect(revIn); else sfx.disconnect(revIn); }
    // whose mouth should move (face.js)
    if (mouth && !talking) { if (api.talker === mouth) api.talker = null; mouth = null; }

    if (!night && !rain && !inside) {
      birdT -= dt;
      if (birdT <= 0) {
        birdT = 1.5 + Math.random() * 5;
        const base = 2000 + Math.random() * 2000;
        const n = 2 + Math.floor(Math.random() * 4);
        const up = Math.random() > 0.5;
        for (let i = 0; i < n; i++) tone(base * (1 + i * 0.03), t + i * 0.13, 0.09, 'sine', 0.035, ambBus, 0.02, base * (up ? 1.35 : 0.75));
      }
    } else if (night && !rain) {
      cricketT -= dt;
      if (cricketT <= 0) {
        cricketT = 0.45 + Math.random() * 0.5;
        const f = 4100 + Math.random() * 500;
        const v = inside ? 0.008 : 0.028;
        for (let i = 0; i < 4; i++) tone(f, t + i * 0.045, 0.03, 'sine', v, ambBus, 0.006);
      }
    }
  }

  function stopSay() {
    try {
      mouth = api.talker = null; sayEnd = 0;
      if (clip) { clip.pause(); clip = null; }
      if (voiceNode) { voiceNode.onended = null; voiceNode.stop(); voiceNode = null; }
    } catch (e) { /* ignore */ }
  }

  // a short funny non-word mumble that fits the person and the length of the caption
  function mumble(castId, text) {
    const who = G.face?.find(castId), data = mumbleWave(22050, voiceOf(castId, who), text);
    const far = who && who !== G.player.human ? who.group.position.distanceTo(G.player.pos) : 0;
    const buf = ctx.createBuffer(1, data.length, 22050); buf.getChannelData(0).set(data);
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf;
    g.gain.value = far > 40 ? .95 : Math.max(.35, Math.min(.95, 1.15 - far / 22));
    s.connect(g); g.connect(sfx); s.start(ctx.currentTime + .03);
    const me = { id: castId }; api.talker = mouth = me; voiceNode = s; sayEnd = ctx.currentTime + .03 + data.length / 22050; music.duck(data.length / 22050 + .2);
    s.onended = () => { if (voiceNode === s) voiceNode = null; if (api.talker === me) api.talker = null; };
  }

  function say(castId, line) {
    if (!ctx || muted || !voices || !line) return;
    const text = typeof line === 'string' ? line : line.rom || line.en || line.say || '';
    const key = typeof line === 'string' ? line : line.en;
    stopSay();
    // your own recordings in voices/ still win (voices/README.txt)
    let files = (manifest && (manifest[key] || manifest[castId])) || null;
    if (files && !Array.isArray(files) && typeof files === 'object') files = files[key] || null;
    if (typeof files === 'string') files = [files];
    if (files && files.length) {
      try {
        const a = new window.Audio('voices/' + files[Math.floor(Math.random() * files.length)]);
        clip = a;
        const me = { id: castId }; a.onplaying = () => { if (clip === a) api.talker = me; };
        a.onended = a.onpause = () => { if (clip === a) clip = null; if (api.talker === me) api.talker = null; };
        const pr = a.play();
        if (pr && pr.catch) pr.catch(() => { if (clip === a) { clip = null; mumble(castId, text); } });
        return;
      } catch (e) { clip = null; }
    }
    mumble(castId, text);
  }

  const clips = createClips(G, { ctx: () => ctx, muted: () => muted, level: () => .8 * sfxVol, place: (at, vol) => place(at, vol), duck: sec => music.duck(sec) });
  const music = createMusic(G, { ctx: () => ctx, muted: () => muted, out: () => musicBus });
  // nothing plays on behind a hidden page
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stopSay(); music.hide(); ctx?.suspend?.(); } else { ctx?.resume?.(); music.unlock(); }
  });

  const api = {
    unlock, update, engine, step, horn, yelp, crash, pickup, ui, bell, missionPass, missionFail, quizAlarm, thunder, wind, squeal,
    say, stopSay, clap, crowd, talker: null, music, meme: clips.meme, clips,
    radio(next) { if (next === false) return music.station(music.choice); if (ctx) noise(ctx.currentTime, .14, 'bandpass', 1500, .08, .5, sfx, .01, 4000); return music.step(typeof next === 'number' ? Math.round(next) : 1); },
    get sfxVol() { return sfxVol; }, setSfxVol(v) { sfxVol = Math.max(0, Math.min(1, v)); save('mm-sfx-vol', sfxVol); if (ctx) sfx.gain.setTargetAtTime(sfxVol, ctx.currentTime, .03); },
    get voices() { return voices; }, setVoices(on) { voices = !!on; save('mm-mumble', voices ? 'on' : 'off'); if (!voices) stopSay(); },
    get nodes() { return { ctx, comp, master }; },
    skid() { if (ctx) noise(ctx.currentTime, .16, 'bandpass', 1900, .11, 6, sfx, .02, 1400); },
    swing() { if (ctx) noise(ctx.currentTime, .12, 'bandpass', 900, .16, .8, sfx, .03); }, knock(k = 1) { if (ctx) { const t = ctx.currentTime; tone(120, t, .09, 'sine', .3 * k, sfx, .002, 55); noise(t, .05, 'lowpass', 1100, .3 * k, .7, sfx, .001); } }, smack(k = 1) { if (ctx) { if (k >= 1) clips.meme('boom', { chance: .6, every: 20 }); const t = ctx.currentTime; noise(t, .035, 'bandpass', 2300, .5 + k * .4, .9, sfx, .001); noise(t + .008, .1, 'lowpass', 900, .5 * k + .25, .7, sfx, .002); tone(170 - 50 * k, t, .1 + .14 * k, 'sine', .45 + .3 * k, sfx, .002, 42); if (k > .9) noise(t + .5, .12, 'lowpass', 380, .5, .7, sfx, .004); } }, thump() { if (ctx) { const t = ctx.currentTime; tone(150, t, .16, 'sine', .55, sfx, .002, 50); noise(t, .06, 'lowpass', 1400, .5, .7, sfx, .001); } },
    // sport: bat on ball, stumps, strings, boot and the referee
    bat(k = 1) { if (ctx) { const t = ctx.currentTime; tone(620, t, .05, 'triangle', .34 * k, sfx, .001, 210); tone(190, t, .1, 'sine', .3 * k, sfx, .001, 90); noise(t, .035, 'bandpass', 2300, .5 * k, .9, sfx, .001); } },
    pock(k = 1) { if (ctx) { const t = ctx.currentTime; tone(1150, t, .035, 'triangle', .22 * k, sfx, .001, 640); noise(t, .03, 'bandpass', 3400, .3 * k, 1.2, sfx, .001); } },
    boot(k = 1) { if (ctx) { const t = ctx.currentTime; tone(150, t, .13, 'sine', .5 * k, sfx, .001, 48); noise(t, .05, 'lowpass', 900, .4 * k, .7, sfx, .001); } },
    stumps() { if (ctx) for (let i = 0; i < 5; i++) { const t = ctx.currentTime + i * .045 * (1 + Math.random()); tone(700 + Math.random() * 500, t, .06, 'triangle', .22, sfx, .001, 380); noise(t, .03, 'bandpass', 2600, .25, 1, sfx, .001); } },
    whistle(n = 1) { if (ctx) for (let i = 0; i < n; i++) { const t = ctx.currentTime + i * .24, d = i === n - 1 ? .42 : .16; tone(2850, t, d, 'square', .05, sfx, .01, 2900); tone(3020, t, d, 'sine', .09, sfx, .01, 2960); } },
    chime(k = 0) { if (ctx) { const t = ctx.currentTime, n = 79 + Math.min(k, 8) * 2; tone(hz(n), t, .16, 'triangle', .18); tone(hz(n + 7), t + .07, .3, 'sine', .14); } },
    muted: false,
    setMuted(b) {
      muted = !!b;
      api.muted = muted;
      if (muted) stopSay();
      music.update(0);
      if (ctx) master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.03);
    }
  };
  return api;
}
