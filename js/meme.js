// Comedy sound clips (sounds/*.mp3, see sounds/CREDITS.txt) and the character mumble.
// name: [seconds of each variant]
export const CLIPS = {
  boom: [1.73, 1.49], dun: [2.48, 2.4], sad: [1.52, 3.29], rimshot: [2.2, 1.44], scratch: [0.42, 0.68],
  crickets: [2.51], airhorn: [1.33, 1.41], boing: [0.89, 1.18], fart: [0.63, 1.54], scream: [1.57, 0.78, 0.68],
  gasp: [1.25, 0.58], laugh: [1.78, 1.91], applause: [2.56, 2.4], aww: [1.78, 1.57], bruh: [0.58, 0.58],
  wow: [0.94, 0.78], kaching: [1.44, 0.84], alarm: [1.91, 1.8], siren: [2.33, 2.61], slip: [1.18, 0.84],
  pop: [0.39, 0.18], whoosh: [0.6, 0.18], glass: [0.45, 0.73], chew: [2.06], wrong: [0.97, 1.2],
  ding: [0.58, 1.31, 1.02], fail: [2.46, 2.4], victory: [2.22, 2.22], drumroll: [1.8, 1.73], suspense: [2.51, 2.51],
  dhol: [1.7, 1.49], tabla: [2.14, 1.36], shehnai: [2.43, 2.3], hero: [2.87, 2.69], swag: [1.73, 1.25],
  cooker: [1.96, 1.8], tata: [1.36, 1.15], arre: [0.45, 0.37, 0.81], wah: [0.81, 0.58, 0.55], accha: [0.58, 0.73, 0.65],
  chalo: [0.47, 0.39], ayyo: [0.52, 0.58, 0.52, 0.6], kya: [0.39, 0.37], bas: [0.78], chhee: [0.63],
  enna: [0.5, 0.76, 0.42], adipoli: [0.68, 0.65],
};

// clips: decoded once and played through WebAudio; from a double-clicked file (no fetch) they fall back to audio elements
export function createClips(G, io) {
  const local = typeof location !== 'undefined' && location.protocol === 'file:';
  const cache = new Map(), last = {}, turn = {}, live = [];
  const now = () => performance.now() / 1000;

  function load(file) {
    let p = cache.get(file);
    if (!p) {
      p = fetch('sounds/' + file).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => new Promise((ok, no) => io.ctx().decodeAudioData(a, ok, no)));
      cache.set(file, p);
    }
    return p;
  }
  // fetch everything quietly once the game is running, one at a time
  function preload() {
    if (local) return;
    const q = Object.entries(CLIPS).flatMap(([n, d]) => d.map((_, i) => `${n}_${i + 1}.mp3`));
    const next = () => { const f = q.shift(); if (f) load(f).then(next, next); };
    next();
  }

  function element(file, vol) {
    try { const a = new Audio('sounds/' + file); a.volume = Math.max(0, Math.min(1, vol * io.level())); const p = a.play(); p?.catch(() => { }); return a; } catch { return null; }
  }

  function meme(name, { vol = 1, at = null, chance = 1, every = 0 } = {}) {
    const d = CLIPS[name];
    if (!d || !io.ctx() || io.muted() || document.hidden) return false;
    const t = now();
    if (t - (last[name] ?? -1e9) < Math.max(1.5, every)) return false;
    let dist = 0;
    if (at && at.x !== undefined) { const p = G.player.pos; dist = Math.hypot(at.x - p.x, at.z - p.z); if (dist > 60) return false; } else at = null;
    for (let i = live.length - 1; i >= 0; i--) if (live[i] <= t) live.splice(i, 1);
    if (live.length >= 3 || chance < 1 && Math.random() >= chance) return false;
    const v = turn[name] = ((turn[name] ?? (Math.random() * d.length | 0)) + 1) % d.length, file = `${name}_${v + 1}.mp3`, sec = d[v];
    last[name] = t; live.push(t + sec);
    if (vol >= .5) io.duck(sec * .85);
    const byElement = () => element(file, vol * Math.max(.05, 1 / (1 + dist / 14)));
    if (local) byElement();
    else load(file).then(buf => {
      if (now() - t > 1.2 || io.muted()) return; // too late to be funny
      const s = io.ctx().createBufferSource(); s.buffer = buf; s.connect(io.place(at, vol * .9)); s.start();
    }, byElement);
    return true;
  }

  return { meme, preload, load, playing: () => live.filter(e => e > now()).length };
}

/* ---------- the mumble: a few soft syllables, each person with their own pitch ---------- */
// per character: [pitch, female]
const VOICES = {
  prof_deadline: [.8, false], prof_quiz: [1.2, true], prof_attendance: [.72, false], prof_curve: [.92, false], warden: [.75, false], guard: [.66, false],
  chechi: [1.12, true], senior: [.86, false], phd: [1.0, false], topper: [1.32, false], roomie: [1.15, false], student_m: [1.08, false], student_f: [1.15, true], auto: [.85, false], monkey: [4.6, false]
};
const VOWELS = [[780, 1200], [520, 1850], [330, 2250], [500, 900], [360, 760], [640, 1600]];
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

export function voiceOf(cast, who) {
  const many = /^student|friend/.test(cast) || !VOICES[cast], [p, fem] = VOICES[cast] || [1, !!who?.fem];
  const own = who ? (who.voiceNo ??= Math.random() * 9973 | 0) : hash(String(cast)) % 9973;
  return { f0: (fem ? 205 : 122) * p * (many ? 1 + (own % 11 - 5) * .04 : 1), fem, own, monkey: cast === 'monkey' };
}

// RBJ band-pass, coefficients updated as the vowel glides
function band(sr, q) {
  let b = 0, a1 = 0, a2 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return {
    set(f) { const w = 2 * Math.PI * Math.min(f, sr * .45) / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al; b = al / a0; a1 = -2 * Math.cos(w) / a0; a2 = (1 - al) / a0; },
    run(x) { const y = b * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }
  };
}

export function mumbleWave(sr, voice, text) {
  const clean = String(text).replace(/\*[^*]*\*/g, '').trim(), len = clean.replace(/[^\p{L}\p{N}]/gu, '').length || 4;
  let seed = hash(clean + voice.own); const rnd = () => (seed = (Math.imul(seed, 48271) + 11) >>> 0) / 4294967296;
  const ask = /\?\s*$/.test(clean), shout = /!/.test(clean), total = Math.max(.4, Math.min(1.2, .24 + len * .017));
  const n = Math.max(2, Math.min(8, Math.round(total / (voice.monkey ? .11 : .15))));
  const syl = []; let sum = 0;
  for (let i = 0; i < n; i++) { const w = .7 + rnd() * .6 + (i === n - 1 ? .35 : 0); syl.push(w); sum += w; }
  const out = new Float32Array(Math.ceil(sr * (total + .06))), f1 = band(sr, 5), f2 = band(sr, 7), tract = voice.monkey ? 1.5 : voice.fem ? 1.14 : 1;
  let pos = 0, ph = 0, lp = 0, body = 0, soft = 0, was = VOWELS[0];
  for (let i = 0; i < n; i++) {
    const d = Math.floor(syl[i] / sum * total * sr), gap = Math.floor(sr * (.008 + rnd() * .018)), len2 = Math.max(1, d - gap);
    const v = VOWELS[voice.monkey ? 2 + (rnd() * 3 | 0) : rnd() * VOWELS.length | 0];
    const locus = [[was[0] * .6, was[1]], [300, 850], [300, 1900], [260, 2300], [420, 700]][rnd() * 5 | 0]; // the consonant it starts from
    const p = voice.f0 * (1 + (rnd() - .5) * (voice.monkey ? .5 : .28) - .14 * i / n + (shout ? .14 : 0) + (ask && i === n - 1 ? .22 : 0));
    const bend = ask && i === n - 1 ? .3 : (rnd() - .45) * .22, loud = (.8 + rnd() * .2) * (i === 0 ? 1.1 : 1);
    for (let k = 0; k < len2 && pos + k < out.length; k++) {
      const u = k / len2;
      if (!(k & 63)) { const g = Math.min(1, u / .35); f1.set((locus[0] + (v[0] - locus[0]) * g) * tract); f2.set((locus[1] + (v[1] - locus[1]) * g) * tract); }
      const f = p * (1 + bend * (u - .5) + .018 * Math.sin((pos + k) / sr * 38));
      ph += f / sr; if (ph >= 1) ph -= 1;
      lp += ((1 - 2 * ph) - lp) * .45; // a softened sawtooth: the vocal cords
      body += (lp - body) * .09;
      const env = Math.min(1, k / (sr * .018), (len2 - k) / (sr * .04));
      const y = (f1.run(lp) * 1.5 + f2.run(lp) * 1.0 + body * .22) * env * env * (3 - 2 * env) * loud;
      soft += (y - soft) * .6; out[pos + k] = soft;
    }
    pos += d; was = v;
  }
  let sq = 0, m = 0; for (let i = 0; i < pos; i++) { sq += out[i] * out[i]; m = Math.max(m, Math.abs(out[i])); }
  const g = Math.min(.17 / (Math.sqrt(sq / pos) || 1), .8 / (m || 1)); for (let i = 0; i < out.length; i++) out[i] *= g;
  return out;
}

// a mono 16-bit wav, for playing the mumble when WebAudio is not available to files
export function wavURL(data, sr) {
  const b = new DataView(new ArrayBuffer(44 + data.length * 2)), s = (o, t) => { for (let i = 0; i < t.length; i++) b.setUint8(o + i, t.charCodeAt(i)); };
  s(0, 'RIFF'); b.setUint32(4, 36 + data.length * 2, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, sr, true); b.setUint32(28, sr * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, data.length * 2, true);
  for (let i = 0; i < data.length; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i])) * 32767, true);
  return URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }));
}
