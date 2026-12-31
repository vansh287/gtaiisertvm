// Everything is synthesised with WebAudio. Nothing does anything until unlock().
import { LINES, caption, REACT } from './lines.js';

// lets say() recover the spoken entry if it is only handed the caption text
const BY_CAPTION = new Map();
for (const list of [...Object.values(LINES), ...Object.values(REACT)]) for (const e of list) if (typeof e !== 'string') BY_CAPTION.set(caption(e), e);
const STATIONS = ['Thattukada Tamasha', 'Radio IISER TVM', 'Chenda FM', 'Quantum Beats', 'Radio Off'];

// per character: [pitch, rate, female]
const VOICES = {
  prof_deadline: [0.75, 1.0, false], prof_quiz: [1.35, 1.12, true], prof_attendance: [0.65, 0.92, false],
  prof_curve: [0.9, 0.85, false], warden: [0.7, 1.05, false], guard: [0.55, 0.95, false],
  chechi: [1.2, 1.08, true], senior: [0.85, 0.82, false], phd: [1.0, 0.9, false],
  topper: [1.3, 1.25, false], roomie: [1.1, 1.0, false], student_m: [1.05, 1.08, false],
  student_f: [1.25, 1.08, true], auto: [0.8, 1.18, false], monkey: [2.0, 1.5, false]
};

const hz = n => 440 * Math.pow(2, (n - 69) / 12);

export function createAudio(G) {
  let ctx = null, master = null, sfx = null, radioBus = null, ambBus = null;
  let noiseBuf = null;
  let muted = false;
  let eng = null, engKind = null;
  let rainGain = null, insectGain = null, windGain = null, windWas = 0, skid = null, lastPick = 0, pickRun = 0;
  let station = 0, nextStep = 0, stepNo = 0;
  let birdT = 2, cricketT = 0.5;
  let manifest = {};
  let clip = null;
  let voiceList = [];
  let revIn = null, revOn = false, pending = null;
  const jitter = id => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };

  try {
    if (typeof fetch === 'function') {
      fetch('voices/manifest.json')
        .then(r => (r.ok ? r.json() : {}))
        .then(j => { manifest = j || {}; })
        .catch(() => {});
    }
  } catch (e) { /* offline or file:// */ }

  function loadVoices() {
    try { voiceList = window.speechSynthesis.getVoices() || []; } catch (e) { voiceList = []; }
  }

  function unlock() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        const comp = ctx.createDynamicsCompressor();
        comp.connect(ctx.destination);
        master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(comp);
        sfx = ctx.createGain(); sfx.connect(master);
        if (!G.lite) { // one small room, heard only indoors
          const n = Math.floor(ctx.sampleRate * .7), ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
          const conv = ctx.createConvolver(); conv.buffer = ir; revIn = ctx.createGain(); revIn.gain.value = .22; revIn.connect(conv); conv.connect(master);
        }
        radioBus = ctx.createGain(); radioBus.gain.value = 0; radioBus.connect(master);
        ambBus = ctx.createGain(); ambBus.connect(master);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        rainGain = loopNoise('lowpass', 2600, 0.5);
        insectGain = loopNoise('bandpass', 6200, 14);
        windGain = loopNoise('bandpass', 400, 0.7);
        if (window.speechSynthesis) {
          loadVoices();
          window.speechSynthesis.onvoiceschanged = loadVoices;
        }
      }
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { ctx = null; }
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
    const t = ctx.currentTime + 0.02;
    // original sting: D major lift, C to E resolve
    const chords = [[0, 0.22, [50, 62, 66, 69]], [0.24, 0.22, [52, 64, 67, 72]], [0.48, 1.5, [52, 64, 68, 71, 76]]];
    for (const [at, dur, notes] of chords) for (const n of notes) brass(n, t + at, dur, 0.065);
    [76, 80, 83, 88, 92].forEach((n, i) => tone(hz(n), t + 0.55 + i * 0.09, 0.6, 'triangle', 0.08));
    noise(t + 0.48, 0.9, 'highpass', 6000, 0.08);
    tone(90, t + 0.48, 0.4, 'sine', 0.3, sfx, 0.003, 45);
  }

  function missionFail() {
    if (!ctx) return;
    const t = ctx.currentTime + 0.02;
    [[58, 0], [57, 0.3], [55, 0.6]].forEach(([n, at]) => { brass(n, t + at, 0.3, 0.09); brass(n + 6, t + at, 0.3, 0.05); });
    for (const n of [38, 50, 53, 56]) brass(n, t + 0.92, 1.4, 0.08);
    tone(70, t + 0.92, 0.9, 'sine', 0.35, sfx, 0.01, 35);
  }

  function quizAlarm() {
    if (!ctx) return;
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

  // ---- radio: three generative stations on a 16th-note clock ----
  const PENTA = [0, 3, 5, 7, 10, 12, 15, 17];

  function lofi(i, t, len) {
    const roots = [50, 55, 48, 53];
    const bar = Math.floor(i / 16) % 4, s = i % 16;
    const r = roots[bar];
    if (s === 0 || s === 10) for (const iv of [0, 3, 7, 10, 14]) tone(hz(r + 12 + iv), t + iv * 0.004, len * 7, 'triangle', 0.035, radioBus, 0.03, 0, 1400);
    if (s === 0 || s === 7 || s === 8) tone(110, t, 0.18, 'sine', 0.3, radioBus, 0.004, 45);
    if (s === 4 || s === 12) noise(t, 0.14, 'bandpass', 1700, 0.11, 0.8, radioBus);
    if (s % 2 === 0) noise(t + (s % 4 === 2 ? len * 0.2 : 0), 0.035, 'highpass', 7500, 0.045, 1, radioBus);
    if (s === 0 || s === 6 || s === 11) tone(hz(r - 12), t, len * 3, 'sine', 0.16, radioBus, 0.01);
    if (s % 2 === 0 && Math.random() > 0.62) tone(hz(r + 24 + PENTA[Math.floor(Math.random() * 6)]), t, len * 4, 'sine', 0.06, radioBus, 0.02);
    if (Math.random() > 0.8) noise(t, 0.008, 'highpass', 3000, 0.05, 1, radioBus, 0.001);
  }

  function chendaHit(t, vol, rim) {
    if (rim) {
      noise(t, 0.05, 'bandpass', 2900, vol * 0.8, 2.5, radioBus, 0.001);
      tone(520, t, 0.05, 'triangle', vol * 0.5, radioBus, 0.001, 380);
    } else {
      tone(190, t, 0.14, 'sine', vol, radioBus, 0.002, 105);
      noise(t, 0.07, 'bandpass', 850, vol * 0.6, 1.2, radioBus, 0.001);
    }
  }

  function chenda(i, t, len) {
    const s = i % 16, phrase = Math.floor(i / 16) % 8;
    const pat = phrase < 6 ? 'B.rrB.rrB.r.B.rr' : 'BrrrBrrrBBrrBBBB';
    const c = pat[s];
    if (c === 'B') chendaHit(t, 0.3, false);
    else if (c === 'r') chendaHit(t, 0.14, true);
    else if (phrase >= 4) chendaHit(t + len * 0.5, 0.07, true);
    if (s % 4 === 0) { tone(2300, t, 0.18, 'square', 0.022, radioBus, 0.001); tone(3170, t, 0.15, 'sine', 0.035, radioBus, 0.001); }
    if (s % 8 === 0) tone(75, t, 0.3, 'sine', 0.25, radioBus, 0.003, 55);
    if (phrase >= 2 && s % 4 === 0) {
      const n = [69, 71, 73, 76, 73, 71, 69, 66][(Math.floor(i / 4)) % 8];
      tone(hz(n), t, len * 3.6, 'sawtooth', 0.035, radioBus, 0.04, 0, 1600);
    }
  }

  function synth(i, t, len) {
    const roots = [45, 41, 48, 43];
    const bar = Math.floor(i / 16) % 4, s = i % 16;
    const r = roots[bar];
    const major = bar !== 0;
    if (s % 2 === 0) tone(hz(r - 12 + (s % 4 === 2 ? 12 : 0)), t, len * 1.7, 'sawtooth', 0.11, radioBus, 0.005, 0, 600);
    if (s === 0) for (const iv of [0, major ? 4 : 3, 7, 12]) {
      tone(hz(r + 12 + iv), t, len * 15, 'sawtooth', 0.022, radioBus, 0.15, 0, 1800);
      tone(hz(r + 12 + iv) * 1.008, t, len * 15, 'sawtooth', 0.016, radioBus, 0.15, 0, 1800);
    }
    const arp = [0, 7, 12, major ? 16 : 15][s % 4];
    if (Math.floor(i / 64) % 2 === 1 || s % 2 === 0) tone(hz(r + 24 + arp), t, len * 1.4, 'square', 0.025, radioBus, 0.004, 0, 2600);
    if (s % 4 === 0) tone(130, t, 0.2, 'sine', 0.32, radioBus, 0.003, 42);
    if (s === 4 || s === 12) { noise(t, 0.22, 'bandpass', 2100, 0.13, 0.6, radioBus); tone(200, t, 0.1, 'triangle', 0.08, radioBus, 0.002, 120); }
    if (s % 4 === 2) noise(t, 0.06, 'highpass', 8000, 0.05, 1, radioBus);
  }

  // original comedy tune: tuba oom-pah, plucky chords, a cheeky reed lead with slides, chenda fills
  const LEAD = [[7, 0, 9, 0, 7, 4, 0, 2, 4, 0, 0, 4, 5, 4, 2, 0], [7, 0, 9, 0, 11, 12, 0, 9, 7, 0, 0, 7, 6, 7, 0, 0], [12, 0, 12, 11, 9, 0, 7, 0, 9, 7, 5, 4, 5, 0, 2, 0], [4, 5, 4, 2, 0.01, 0, -5, 0, 0.01, 0, 0, 0, 0.01, 0.01, 0, 0]], CH = [0, 0, 5, 0, 0, 7, 5, 0];
  function comedy(i, t, len) { const s = i % 16, bar = Math.floor(i / 16), c = CH[bar % 8], R0 = 48 + c, ph = Math.floor(bar / 4) % 3; if (s === 0 || s === 8) tone(hz(R0 - 12 + (s ? 7 : 0)), t, len * 2.6, 'sawtooth', .20, radioBus, .02, hz(R0 - 12 + (s ? 7 : 0)) * .985, 420); if (s === 4 || s === 12) for (const v of [4, 7, 12]) tone(hz(R0 + v), t, len * 1.1, 'triangle', .07, radioBus, .004, 0, 2600); if (s % 4 === 2) noise(t, .03, 'highpass', 7000, .05, 1, radioBus); if (s === 4 || s === 12) noise(t, .09, 'bandpass', 1900, .13, .9, radioBus); if (s === 0 || s === 10) tone(120, t, .16, 'sine', .3, radioBus, .003, 48);
    const n = LEAD[bar % 4][s]; if (n) { const f = hz(72 + Math.round(n) + (ph === 1 ? 0 : 0)), w = ph === 2 ? 'triangle' : 'square'; tone(f * .94, t, len * .35, w, .035, radioBus, .004, f, 2200); tone(f, t + len * .25, len * 1.15, w, .055, radioBus, .008, 0, 2400); if (ph === 1) tone(f * 1.5, t + len * .25, len, 'triangle', .03, radioBus, .01, 0, 3000); } if (bar % 4 === 3 && s > 7) { noise(t, .035, 'bandpass', 2600 + s * 90, .16, 2.4, radioBus, .001); if (s % 2) noise(t + len / 2, .03, 'bandpass', 3000, .12, 2.4, radioBus, .001); } if (bar % 8 === 7 && s === 12) tone(620, t, len * 3.4, 'sawtooth', .05, radioBus, .03, 210, 1500); }
  function radio(next) {
    if (next !== false) {
      const d = typeof next === 'number' ? Math.round(next) : 1;
      station = ((station + d) % STATIONS.length + STATIONS.length) % STATIONS.length;
      stepNo = 0;
      if (ctx) { nextStep = ctx.currentTime + 0.05; noise(ctx.currentTime, 0.14, 'bandpass', 1500, 0.08, 0.5, sfx, 0.01, 4000); }
    }
    return STATIONS[station];
  }

  function update(dt) {
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const st = G.state || {};
    const inside = G.player && G.player.inside;
    const riding = !!(G.player && G.player.vehicle);
    if (!riding && eng) engine(null);

    const playing = station < 4 && G.ui?.playing;
    radioBus.gain.setTargetAtTime(playing ? (clip || speaking() ? 0.12 : riding ? 0.55 : 0.26) : 0, t, 0.15);
    if (playing) {
      const bpm = station === 0 ? 116 : station === 1 ? 76 : station === 2 ? 118 : 104;
      const len = 15 / bpm;
      if (nextStep < t - 0.3) nextStep = t + 0.05;
      while (nextStep < t + 0.25) {
        if (station === 0) comedy(stepNo, nextStep, len);
        else if (station === 1) lofi(stepNo, nextStep, len);
        else if (station === 2) chenda(stepNo, nextStep, len);
        else synth(stepNo, nextStep, len);
        stepNo++;
        nextStep += len;
      }
    }

    const rain = !!st.rain, night = !!st.night;
    rainGain.gain.setTargetAtTime(rain ? (inside ? 0.07 : 0.22) : 0, t, 0.6);
    insectGain.gain.setTargetAtTime(rain || inside ? 0 : (night ? 0.035 : 0.018) * (0.7 + Math.sin(t * 0.7) * 0.3), t, 0.5);
    ambBus.gain.setTargetAtTime((riding ? 0.5 : 1) * (clip || speaking() ? 0.45 : 1), t, 0.25);
    if (revIn && !!inside !== revOn) { revOn = !!inside; if (revOn) sfx.connect(revIn); else sfx.disconnect(revIn); }
    // whose mouth should move (face.js)
    if (pending && window.speechSynthesis?.speaking) { api.talker = pending; pending = null; }
    if (api.talker?.u && !speaking() && !window.speechSynthesis.pending) api.talker = null;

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

  function speaking() {
    return !!(window.speechSynthesis && window.speechSynthesis.speaking);
  }

  function stopSay() {
    try {
      pending = api.talker = null;
      if (clip) { clip.pause(); clip = null; }
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    } catch (e) { /* ignore */ }
  }

  // best installed voice for a language ('ml', 'hi', 'en-IN'), or null
  function pickVoice(lang, female) {
    if (!voiceList.length) loadVoices();
    const tag = v => String(v.lang).replace('_', '-').toLowerCase();
    const pool = voiceList.filter(v => tag(v).startsWith(lang.toLowerCase()));
    const re = female ? /female|heera|neerja|veena|zira|samantha|swara|sobhana|kalpana|lekha|ananya|google हिन्दी/i : /\bmale|ravi|prabhat|rishi|david|mark|george|midhun|madhur|hemant/i;
    // the right sex first, then the most natural sounding
    const rank = v => (re.test(v.name) ? 8 : 0) + (/natural|neural|online/i.test(v.name) ? 4 : /google|premium|enhanced/i.test(v.name) ? 2 : 0) + (tag(v) === 'hi-in' ? 1 : 0);
    return pool.sort((a, b) => rank(b) - rank(a))[0] || null;
  }

  function speak(castId, entry) {
    try {
      const synthApi = window.speechSynthesis;
      if (!synthApi || !window.SpeechSynthesisUtterance) return;
      const who = G.face?.find(castId), [p0, r0, female] = VOICES[castId] || [1, 1, !!who?.fem];
      // students differ from each other; nobody sounds like a cartoon
      const own = who ? (who.voiceNo ??= (Math.random() * 9973) | 0) : jitter(castId), many = /^student/.test(castId);
      let pitch = castId === 'monkey' ? p0 : 1 + (p0 - 1) * .8 + (many ? (own % 9 - 4) * .035 : 0); const rate = r0 + (many ? (own % 5 - 2) * .035 : 0);
      let text, voice, lang;
      if (typeof entry === 'string') {
        // drop stage directions such as *unzips your backpack*
        text = entry.replace(/\*[^*]*\*/g, '').replace('Translation:', '').trim();
        voice = pickVoice('en-IN', female) || pickVoice('en', female);
        lang = 'en-IN';
      } else {
        voice = pickVoice(entry.lang.slice(0, 2), female);
        if (voice) { text = entry.say; lang = entry.lang; }
        else {
          text = entry.rom;
          voice = pickVoice('en-IN', female) || pickVoice('hi', female) || pickVoice('en', female);
          lang = 'en-IN';
        }
      }
      if (!text) return;
      const u = new window.SpeechSynthesisUtterance(text);
      if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = lang;
      if (voice && castId !== 'monkey') { // only one sex installed: shift the pitch to suit
        const v = voice.name, isF = /female|heera|neerja|veena|zira|samantha|swara|sobhana|kalpana|lekha/i.test(v), isM = !isF && /male|ravi|prabhat|rishi|david|mark|george|midhun|madhur|hemant/i.test(v);
        if (female && isM) pitch *= 1.25; else if (!female && isF) pitch *= .78;
      }
      const far = who && who !== G.player.human ? who.group.position.distanceTo(G.player.pos) : 0;
      u.pitch = Math.max(.5, Math.min(1.8, pitch)); u.rate = rate; u.volume = far > 40 ? .95 : Math.max(.35, Math.min(.95, 1.15 - far / 22));
      const me = { id: castId, u };
      u.onstart = () => { if (pending === me) { api.talker = me; pending = null; } };
      u.onend = u.onerror = () => { if (pending === me) pending = null; if (api.talker === me) api.talker = null; };
      pending = me;
      synthApi.speak(u);
    } catch (e) { /* speech unavailable */ }
  }

  function say(castId, line) {
    if (!ctx || muted || !line) return;
    const entry = typeof line === 'string' ? (BY_CAPTION.get(line) || line) : line;
    const key = typeof entry === 'string' ? entry : entry.en;
    stopSay();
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
        if (pr && pr.catch) pr.catch(() => { if (clip === a) { clip = null; speak(castId, entry); } });
        return;
      } catch (e) { clip = null; }
    }
    speak(castId, entry);
  }

  const api = {
    unlock, update, engine, step, horn, yelp, crash, pickup, ui, bell, missionPass, missionFail, quizAlarm, thunder, wind, squeal,
    say, stopSay, radio, clap, crowd, talker: null,
    skid() { if (ctx) noise(ctx.currentTime, .16, 'bandpass', 1900, .11, 6, sfx, .02, 1400); },
    swing() { if (ctx) noise(ctx.currentTime, .12, 'bandpass', 900, .16, .8, sfx, .03); }, knock(k = 1) { if (ctx) { const t = ctx.currentTime; tone(120, t, .09, 'sine', .3 * k, sfx, .002, 55); noise(t, .05, 'lowpass', 1100, .3 * k, .7, sfx, .001); } }, smack(k = 1) { if (ctx) { const t = ctx.currentTime; noise(t, .035, 'bandpass', 2300, .5 + k * .4, .9, sfx, .001); noise(t + .008, .1, 'lowpass', 900, .5 * k + .25, .7, sfx, .002); tone(170 - 50 * k, t, .1 + .14 * k, 'sine', .45 + .3 * k, sfx, .002, 42); if (k > .9) noise(t + .5, .12, 'lowpass', 380, .5, .7, sfx, .004); } }, thump() { if (ctx) { const t = ctx.currentTime; tone(150, t, .16, 'sine', .55, sfx, .002, 50); noise(t, .06, 'lowpass', 1400, .5, .7, sfx, .001); } },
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
      if (ctx) master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.03);
    }
  };
  return api;
}
