// The radio: real tracks (sounds/music/*.mp3, credits in sounds/CREDITS.txt), loaded one at a time, only when played.
// "Auto" fits the moment; two decks crossfade; ducks under big noises.
// [file, station, real title]  Kevin MacLeod (incompetech.com), CC BY 4.0; Canteen Kuthu was made for this game (CC0)
export const TRACKS = [
  ['duck', 'Mess Duck FM', 'Fluffing a Duck'], ['monkey', 'Campus Monkey 98.3', 'Monkeys Spinning Monkeys'], ['sitar', 'Radio Thattukada', 'Vadodora'],
  ['bolly', 'Backlog Bollywood', 'Naraina'], ['kuthu', 'Mess Hall Kuthu', 'Canteen Kuthu'], ['lofi', 'Library Shh FM', 'Lobby Time'], ['sneak', 'Warden Is Asleep', 'Sneaky Snitch'],
  ['heist', 'Suspicious Behaviour AM', 'Hidden Agenda'], ['chase', 'Attendance Panic FM', 'Run Amok'], ['sport', 'Inter-Batch Finals', 'Pinball Spring'], ['win', 'Convocation FM', 'Take a Chance']
];
const MOODS = { calm: ['duck', 'monkey'], indoor: ['lofi'], night: ['lofi'], drive: ['sitar', 'kuthu', 'bolly'], sport: ['sport', 'kuthu'], chase: ['chase'], heist: ['heist', 'sneak'], sneak: ['sneak'] };
const ORDER = ['auto', ...TRACKS.map(t => t[0]), 'shuffle', 'off'];
const get = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
export const save = (k, v) => { try { localStorage.setItem(k, v); } catch { } };
const SILENT = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';

export function createMusic(G, io) {
  const local = typeof location !== 'undefined' && location.protocol === 'file:'; // files cannot go through WebAudio
  let choice = get('mm-music', 'auto'); if (!ORDER.includes(choice)) choice = 'auto';
  let vol = Math.max(0, Math.min(1, +get('mm-music-vol', .5) || 0));
  let decks = null, cur = 0, mood = 'calm', pend = '', pendT = 0, duckT = 0, duck = 1, shuffled = null;
  const turn = {}, at = {};

  function unlock() {
    if (!decks) {
      decks = [0, 1].map(() => {
        const el = new Audio(); el.preload = 'auto';
        const d = { el, key: null, level: 0, vol: -1, g: null, wait: 0 };
        if (!local && io.ctx()) try { d.g = io.ctx().createGain(); d.g.gain.value = 0; io.ctx().createMediaElementSource(el).connect(d.g); d.g.connect(io.out()); } catch { d.g = null; }
        el.src = SILENT; el.play()?.then(() => { if (!d.key) el.pause(); }, () => { }); // phones want both players started by a tap
        return d;
      });
    }
    for (const d of decks) d.wait = 0;
  }

  const pickShuffle = () => { const rest = TRACKS.map(t => t[0]).filter(k => k !== shuffled); shuffled = rest[Math.random() * rest.length | 0]; };
  function want() {
    if (choice === 'off' || !G.ui?.playing) return null;
    if (choice === 'shuffle') { if (!shuffled) pickShuffle(); return shuffled; }
    if (choice !== 'auto') return choice;
    const list = MOODS[mood]; return list[(turn[mood] || 0) % list.length];
  }

  function feel() {
    const P = G.player, heat = G.heat?.level || 0;
    if (heat > 1 || G.ui.targets?.some(t => t.color === '#ff4a3a')) return 'chase';
    if (heat > 0 || G.heist?.active) return 'heist';
    const fun = G.fun?.active && G.fun.game?.(G.fun.current);
    if (fun?.sport || G.ring?.active || G.trials?.active || G.quick?.active) return 'sport';
    if (fun) return 'sneak';
    if (P.vehicle) return 'drive';
    if (G.state.night) return 'night';
    return P.inside ? 'indoor' : 'calm';
  }

  function enter(m) { if (m === mood) return; turn[mood] = (turn[mood] || 0) + 1; mood = m; }

  function start(d, key) {
    d.key = key; d.wait = 0; d.level = 0; d.vol = -1;
    const el = d.el, t = at[key] || 0;
    el.src = `sounds/music/${key}.mp3`;
    if (t > 3) el.addEventListener('loadedmetadata', () => { if (d.key === key && t < el.duration - 12) el.currentTime = t; }, { once: true });
    play(d);
  }
  const play = d => { d.wait = 2; d.el.play()?.catch(() => { }); };

  function update(dt) {
    if (!decks) return;
    if (G.ui?.playing && choice === 'auto') {
      const m = feel();
      if (m === mood) pend = '';
      else if (m !== pend) { pend = m; pendT = 0; }
      else if ((pendT += dt) > (m === 'chase' ? .3 : m === 'drive' ? 2.5 : 1.4)) enter(m);
    }
    const key = io.muted() || vol <= 0 ? null : want();
    let d = decks[cur];
    if (key && d.key !== key) {
      const other = decks[1 - cur];
      if (d.key && d.level > .02) { at[d.key] = d.el.currentTime; cur = 1 - cur; d = other; }
      if (d.key !== key) { if (d.key) at[d.key] = d.el.currentTime; start(d, key); }
    }
    duckT = Math.max(0, duckT - dt); duck += ((duckT > 0 ? .34 : 1) - duck) * Math.min(1, dt * (duckT > 0 ? 12 : 2.5));
    const riding = G.player?.vehicle ? 1.2 : 1;
    for (const q of decks) {
      if (!q.key) continue;
      const on = q === decks[cur] && !!key;
      q.level = on ? Math.min(1, q.level + dt / 1.5) : Math.max(0, q.level - dt / 1.5);
      const v = Math.min(1, q.level * vol * .8 * duck * riding);
      if (Math.abs(v - q.vol) > .004 || (!v && q.vol)) { q.vol = v; if (q.g) q.g.gain.value = v; else q.el.volume = v * .8; }
      if (!on) { if (!q.level && !q.el.paused) { at[q.key] = q.el.currentTime; q.el.pause(); } continue; }
      if (q.el.ended) { // auto and shuffle move on, a chosen station goes round again
        at[q.key] = 0;
        if (choice === 'shuffle') pickShuffle(); else if (choice === 'auto' && MOODS[mood].length > 1) turn[mood] = (turn[mood] || 0) + 1; else { q.el.currentTime = 0; play(q); }
      } else if (q.el.paused && !document.hidden && (q.wait -= dt) <= 0) play(q);
    }
  }

  function pick(c) {
    if (!ORDER.includes(c)) return;
    choice = c; save('mm-music', c); shuffled = null;
    if (c === 'auto' && G.ui?.playing) mood = feel();
    if (c !== 'off' && c !== 'auto' && c !== 'shuffle') at[c] = 0;
    if (decks) { update(0); const d = decks[cur]; if (d.key && d.el.paused && c !== 'off') play(d); }
  }
  function next() {
    if (choice === 'shuffle') pickShuffle();
    else if (choice === 'auto') turn[mood] = MOODS[mood].length > 1 ? (turn[mood] || 0) + 1 : 0;
    // a mood with one tune has nothing else to offer, so Next leaves Auto
    if (choice === 'off' || choice === 'auto' && MOODS[mood].length < 2) { const i = TRACKS.findIndex(t => t[0] === want()); return pick(TRACKS[(i + 1) % TRACKS.length][0]); }
    if (choice !== 'auto' && choice !== 'shuffle') return pick(TRACKS[(TRACKS.findIndex(t => t[0] === choice) + 1) % TRACKS.length][0]);
    if (decks) update(0);
  }

  const station = c => c === 'auto' ? 'Auto' : c === 'shuffle' ? 'Shuffle' : c === 'off' ? 'Radio Off' : TRACKS.find(t => t[0] === c)[1];

  function hide() { if (decks) for (const d of decks) if (d.key && !d.el.paused) d.el.pause(); }

  return {
    unlock, update, pick, next, hide, station,
    step(n) { pick(ORDER[((ORDER.indexOf(choice) + n) % ORDER.length + ORDER.length) % ORDER.length]); return station(choice); },
    duck(sec) { duckT = Math.max(duckT, sec); },
    setVol(v) { vol = Math.max(0, Math.min(1, v)); save('mm-music-vol', vol); if (decks) update(0); },
    get vol() { return vol; }, get choice() { return choice; }, get mood() { return mood; },
    get now() { const k = want(), t = k && TRACKS.find(q => q[0] === k); return t ? `${t[1]}: ${t[2]}` : 'Nothing. Peaceful, suspicious.'; },
    get state() { return decks?.map(d => ({ key: d.key, level: +d.level.toFixed(2), paused: d.el.paused, t: +d.el.currentTime.toFixed(1), err: d.el.error?.code || 0, web: !!d.g })); }
  };
}

/* ---------- the Music panel and the sound credits ---------- */
const CSS = `.stations{display:grid;grid-template-columns:repeat(auto-fill,minmax(146px,1fr));gap:5px}.stations button{display:block;text-align:left;margin:0;padding:5px 10px;line-height:1.25;border-radius:8px}.stations small{display:block;font-weight:400;opacity:.75;font-size:11px}
.kv input[type=range]{width:min(230px,46vw);accent-color:var(--gold);padding:0;border:0;background:none;min-height:32px}.credits{max-height:56vh}.credits p{margin:3px 0;font-size:13px}.credits a{color:var(--gold)}`;
let styled = false;

export function audioMenu(G, which, box, el, btn, panel) {
  const A = G.audio, M = A?.music; if (!M) return;
  A.unlock();
  if (!styled) { styled = true; el('style', '', document.head, CSS); }
  if (which === 'soundcredits') {
    const list = el('div', 'fac credits', box);
    const row = ([title, by, lic, url]) => { const p = el('p', '', list), a = el(url ? 'a' : 'span', '', p, title); if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; } el('span', '', p, ` · ${by} · ${lic}`); };
    el('b', '', list, 'Music (cut to loops, made mono and quieter)'); CREDITS.music.forEach(row);
    el('b', '', list, 'Sounds and voices (trimmed and levelled; CC BY-SA voices stay under CC BY-SA 4.0)'); CREDITS.clips.forEach(row);
    btn(box, 'Back to music', () => panel('music'), 'chip');
    return;
  }
  const now = el('p', '', box), marks = [];
  const paint = () => { now.textContent = 'On air: ' + M.now; for (const [k, b] of marks) b.setAttribute('aria-pressed', M.choice === k); };
  const grid = el('div', 'stations', box);
  for (const [k, name, sub] of [['auto', 'Auto', 'fits the moment'], ...TRACKS, ['shuffle', 'Shuffle', 'surprise me'], ['off', 'Radio Off', 'sounds stay on']]) {
    const b = btn(grid, name, () => { M.pick(k); paint(); }, 'chip', name); el('small', '', b, sub); marks.push([k, b]);
  }
  const row = t => { const r = el('div', 'kv', box); el('b', '', r, t); return el('span', '', r); };
  btn(row('Skip this one'), 'Next', () => { M.next(); paint(); }, 'chip', 'Next track');
  const slider = (t, value, set) => { const i = el('input', '', row(t)); i.type = 'range'; i.min = 0; i.max = 100; i.value = Math.round(value * 100); i.setAttribute('aria-label', t); i.addEventListener('input', () => { set(i.value / 100); paint(); }); return i; };
  slider('Music volume', M.vol, v => M.setVol(v));
  slider('Effects volume', A.sfxVol, v => A.setSfxVol(v)).addEventListener('change', () => A.meme('pop'));
  const vb = btn(row('Character voices'), A.voices ? 'mumble' : 'off', () => { A.setVoices(!A.voices); vb.textContent = A.voices ? 'mumble' : 'off'; if (A.voices) A.say('chechi', 'Aiyyo, testing, testing!'); }, 'chip', 'Character voices');
  btn(row('Who made these sounds'), 'Credits', () => panel('soundcredits'), 'chip', 'Sound credits');
  paint();
}

export const CREDITS = {
  music: [["Fluffing a Duck","Kevin MacLeod (incompetech.com)","CC BY 4.0","https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100768"],["Monkeys Spinning Monkeys","Kevin MacLeod (incompetech.com)","CC BY 4.0","https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400011"],["Vadodora","Kevin MacLeod (incompetech.com)","CC BY 4.0","https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400049"],["Naraina","Kevin MacLeod (incompetech.com)","CC BY 4.0","https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400053"],["Canteen Kuthu","made for this game (synthesised)","CC0",""],["Lobby Time","Kevin MacLeod (incompetech.com)","CC BY 4.0","https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600054"],["Sneaky Snitch","Kevin MacLeod (incompetech.com)","CC BY 4.0","https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100772"],["Hidden Agenda","Kevin MacLeod (incompetech.com)","CC BY 4.0","https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1200102"],["Run Amok","Kevin MacLeod (incompetech.com)","CC BY 4.0","https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400024"],["Pinball Spring","Kevin MacLeod (incompetech.com)","CC BY 4.0","https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100741"],["Take a Chance","Kevin MacLeod (incompetech.com)","CC BY 4.0","https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1300024"]],
  clips: [["Cinematic Boom, Deep Synth Hit Stab (boom)","DanJFilms","CC0","https://freesound.org/people/DanJFilms/sounds/845165/"],["Deep Boom Hit (boom)","Ontrar-dd","CC0","https://freesound.org/people/Ontrar-dd/sounds/882994/"],["Dun Dun Duuun v.01.mp3 (dun)","divenorth","CC0","https://freesound.org/people/divenorth/sounds/215558/"],["Dun Dun Dun Timpani (dun)","Qvantor","CC0","https://freesound.org/people/Qvantor/sounds/879277/"],["Fail Sound (Wa-Wa-Wah, with Staccato) (sad)","YoshikaMiyafuji","CC0","https://freesound.org/people/YoshikaMiyafuji/sounds/835112/"],["wah wah sad trombone.wav (sad)","kirbydx","CC0","https://freesound.org/people/kirbydx/sounds/175409/"],["Musical, Percussion, Drums, Ba-Dum-Tss (rimshot)","Vein_Adams","CC0","https://freesound.org/people/Vein_Adams/sounds/713649/"],["Joke Drums (rimshot)","dilly_deelin","CC0","https://freesound.org/people/dilly_deelin/sounds/748181/"],["record_scratch.wav (scratch)","ludvique","CC0","https://freesound.org/people/ludvique/sounds/71853/"],["record_scratch.wav (scratch)","simkiott","CC0","https://freesound.org/people/simkiott/sounds/43404/"],["cricket.wav (crickets)","ceich93","CC0","https://freesound.org/people/ceich93/sounds/263865/"],["Airhorn (airhorn)","jacksonacademyashmore","CC0","https://freesound.org/people/jacksonacademyashmore/sounds/414208/"],["Industrial Air Horn (airhorn)","mcpable","CC0","https://freesound.org/people/mcpable/sounds/131930/"],["Boing 2 (boing)","magnuswaker","CC0","https://freesound.org/people/magnuswaker/sounds/540790/"],["Cartoon Boing.wav (boing)","reelworldstudio","CC0","https://freesound.org/people/reelworldstudio/sounds/161122/"],["Nasty fart (fart)","SamsterBirdies","CC0","https://freesound.org/people/SamsterBirdies/sounds/645339/"],["Fart #005 (fart)","bassimat","CC0","https://freesound.org/people/bassimat/sounds/840755/"],["Weirdo Scream.wav (scream)","GreatNate98","CC0","https://freesound.org/people/GreatNate98/sounds/353086/"],["Short male scream (scream)","ihitokage","CC0","https://freesound.org/people/ihitokage/sounds/823246/"],["Short Scream (scream)","riippumattog","CC0","https://freesound.org/people/riippumattog/sounds/788867/"],["Crowd gasp.wav (gasp)","RadioCounseling","CC0","https://freesound.org/people/RadioCounseling/sounds/635110/"],["Shocked gasp.wav (gasp)","GentlemanWalrus","CC0","https://freesound.org/people/GentlemanWalrus/sounds/180005/"],["ShortStockLaughter2.wav (laugh)","ehohnke","CC0","https://freesound.org/people/ehohnke/sounds/242244/"],["laghf.ogg (laugh)","behesht1","CC0","https://freesound.org/people/behesht1/sounds/381818/"],["Voice_Crowd_Small_Expression_Applause_Cheer_Stereo (applause)","Nox_Sound","CC0","https://freesound.org/people/Nox_Sound/sounds/752709/"],["Crowd.Yay.Applause.25ppl.Short.wav (applause)","jessepash","CC0","https://freesound.org/people/jessepash/sounds/139972/"],["aww.wav (aww)","phmiller42","CC0","https://freesound.org/people/phmiller42/sounds/124996/"],["Voice_Crowd_Small_Expression_Awww_Stereo (aww)","Nox_Sound","CC0","https://freesound.org/people/Nox_Sound/sounds/752706/"],["bruh.m4a (bruh)","ivar.nohre","CC0","https://freesound.org/people/ivar.nohre/sounds/506582/"],["Bruh Sound Effect #1 (bruh)","Autellaem","CC0","https://freesound.org/people/Autellaem/sounds/534387/"],["WOW male voice (wow)","ahab2000","CC0","https://freesound.org/people/ahab2000/sounds/398933/"],["Surprised - Wowahh (wow)","Sadiquecat","CC0","https://freesound.org/people/Sadiquecat/sounds/801213/"],["Cash Register Purchase (kaching)","Zott820","CC0","https://freesound.org/people/Zott820/sounds/209578/"],["Purchase Ka-Ching (kaching)","Qvantor","CC0","https://freesound.org/people/Qvantor/sounds/878619/"],["SFX HIGH PITCH ALARM INCREASING FREQ 01.wav (alarm)","Oddworld","CC0","https://freesound.org/people/Oddworld/sounds/125103/"],["House fire or burglar alarm with ending (alarm)","syntheffects","CC0","https://freesound.org/people/syntheffects/sounds/563284/"],["police2.wav (siren)","guitarguy1985","CC0","https://freesound.org/people/guitarguy1985/sounds/70938/"],["Two-Tone Siren Hi-Lo (siren)","Qvantor","CC0","https://freesound.org/people/Qvantor/sounds/882917/"],["FX swanee whistle down.wav (slip)","v0idation","CC0","https://freesound.org/people/v0idation/sounds/497093/"],["classic dizzy take slide whistle.wav (slip)","martian","CC0","https://freesound.org/people/martian/sounds/403002/"],["S24-24 Comedy cartoon cork pop.wav (pop)","craigsmith","CC0","https://freesound.org/people/craigsmith/sounds/676000/"],["Cartoon Pop (Distorted) (pop)","unfa","CC0","https://freesound.org/people/unfa/sounds/245646/"],["Whoosh Fast Pass-By (whoosh)","Qvantor","CC0","https://freesound.org/people/Qvantor/sounds/877978/"],["quick woosh (whoosh)","florianreichelt","CC0","https://freesound.org/people/florianreichelt/sounds/683101/"],["Glass Break (glass)","unfa","CC0","https://freesound.org/people/unfa/sounds/221528/"],["Hard Glass Break 3 (glass)","ElevatorFan2020","CC0","https://freesound.org/people/ElevatorFan2020/sounds/861044/"],["Chewing Crunch Cornflakes Knuspern Schnurpsen Eating Essen Munch (chew)","Borgory","CC0","https://freesound.org/people/Borgory/sounds/548367/"],["Wrong Answer (wrong)","-Andreas","CC0","https://freesound.org/people/-Andreas/sounds/648462/"],["Buzzer sounds (Wrong answer / Error) (wrong)","Breviceps","CC0","https://freesound.org/people/Breviceps/sounds/493163/"],["Correct.mp3 (ding)","LittleRainySeasons","CC0","https://freesound.org/people/LittleRainySeasons/sounds/335908/"],["Correct Bell (ding)","Fupicat","CC0","https://freesound.org/people/Fupicat/sounds/538147/"],["ding (comicbell) (ding)","synthesised for this game","CC0",""],["Fail Jingle Party Horn (fail)","qubodup","CC0","https://freesound.org/people/qubodup/sounds/825292/"],["Cartoon Falling Whistle (fail)","Qvantor","CC0","https://freesound.org/people/Qvantor/sounds/882284/"],["Ta-Da Fanfare (victory)","Qvantor","CC0","https://freesound.org/people/Qvantor/sounds/878609/"],["Game Success Fanfare Short (victory)","el_boss","CC0","https://freesound.org/people/el_boss/sounds/677858/"],["buzz roll.wav (drumroll)","bigjoedrummer","CC0","https://freesound.org/people/bigjoedrummer/sounds/77305/"],["drum roll (drumroll)","owowowwo","CC0","https://freesound.org/people/owowowwo/sounds/197763/"],["Suspense Sting Cellos (suspense)","Qvantor","CC0","https://freesound.org/people/Qvantor/sounds/879275/"],["Dramatic Reveal Rising Brass (suspense)","Qvantor","CC0","https://freesound.org/people/Qvantor/sounds/879278/"],["dhol (dhol1) (dhol)","synthesised for this game","CC0",""],["dhol (dhol2) (dhol)","synthesised for this game","CC0",""],["tabla (tabla1) (tabla)","synthesised for this game, with CC0 tabla samples freesound 689550 (Shōtotsu) and 418377 (Ninad_P)","CC0",""],["tabla (tabla2) (tabla)","synthesised for this game, with CC0 tabla samples freesound 689550 and 418377","CC0",""],["shehnai (shehnai1) (shehnai)","synthesised for this game","CC0",""],["shehnai (shehnai2) (shehnai)","synthesised for this game","CC0",""],["hero (hero1) (hero)","synthesised for this game, with CC0 mridangam phrase freesound 194579 (ajaysm)","CC0",""],["hero (hero2) (hero)","synthesised for this game, with CC0 konnakol recording freesound 176275 (ajaysm)","CC0",""],["swag (swag1) (swag)","synthesised for this game, with CC0 whip freesound 615761 (JayRom01)","CC0",""],["swag (swag2) (swag)","synthesised for this game, with CC0 whip freesound 529925 (SciFiSounds)","CC0",""],["cooker (cooker1) (cooker)","synthesised for this game, over CC0 pressure cooker freesound 383368 (eduardogon)","CC0",""],["cooker (cooker2) (cooker)","synthesised for this game","CC0",""],["tata (tata) (tata)","synthesised for this game","CC0",""],["BEEP BEEP.mp3 (tata)","Anzbot","CC0","https://freesound.org/people/Anzbot/sounds/563346/"],["\"अरे\" said by Manjusha Gore (Lingua Libre / Wikimedia Commons) (arre)","Manjusha Gore","CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:LL-Q1571_(mar)-Manjusha_Gore-%E0%A4%85%E0%A4%B0%E0%A5%87.wav"],["\"अरे\" said by Manjusha Gore (Lingua Libre / Wikimedia Commons) (arre)","Manjusha Gore","CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:LL-Q1571_(mar)-Manjusha_Gore-%E0%A4%85%E0%A4%B0%E0%A5%87.wav"],["\"అరెరే\" said by V Bhavya (Lingua Libre / Wikimedia Commons) (arre)","V Bhavya","CC0","https://commons.wikimedia.org/wiki/File:LL-Q8097_(tel)-V_Bhavya-%E0%B0%85%E0%B0%B0%E0%B1%86%E0%B0%B0%E0%B1%87.wav"],["\"वा\" said by नंदिनी रानडे (Lingua Libre / Wikimedia Commons) (wah)","नंदिनी रानडे","CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:LL-Q1571_(mar)-%E0%A4%A8%E0%A4%82%E0%A4%A6%E0%A4%BF%E0%A4%A8%E0%A5%80_%E0%A4%B0%E0%A4%BE%E0%A4%A8%E0%A4%A1%E0%A5%87-%E0%A4%B5%E0%A4%BE.wav"],["\"मस्त\" said by Manjusha Gore (Lingua Libre / Wikimedia Commons) (wah)","Manjusha Gore","CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:LL-Q1571_(mar)-Manjusha_Gore-%E0%A4%AE%E0%A4%B8%E0%A5%8D%E0%A4%A4.wav"],["\"సూపర్\" said by V Bhavya (Lingua Libre / Wikimedia Commons) (wah)","V Bhavya","CC0","https://commons.wikimedia.org/wiki/File:LL-Q8097_(tel)-V_Bhavya-%E0%B0%B8%E0%B1%82%E0%B0%AA%E0%B0%B0%E0%B1%8D.wav"],["\"अच्छा\" said by AryamanA (Lingua Libre / Wikimedia Commons) (accha)","AryamanA","CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:LL-Q1568_(hin)-AryamanA-%E0%A4%85%E0%A4%9A%E0%A5%8D%E0%A4%9B%E0%A4%BE.wav"],["\"अच्छा\" said by EditorFX (Lingua Libre / Wikimedia Commons) (accha)","EditorFX","CC0","https://commons.wikimedia.org/wiki/File:LL-Q1568_(hin)-EditorFX-%E0%A4%85%E0%A4%9A%E0%A5%8D%E0%A4%9B%E0%A4%BE.wav"],["\"अच्छा\" said by Goutam1962 (Lingua Libre / Wikimedia Commons) (accha)","Goutam1962","CC0","https://commons.wikimedia.org/wiki/File:LL-Q1568_(hin)-Goutam1962-%E0%A4%85%E0%A4%9A%E0%A5%8D%E0%A4%9B%E0%A4%BE.wav"],["\"চলো\" said by Titodutta (Lingua Libre / Wikimedia Commons) (chalo)","Titodutta","CC0","https://commons.wikimedia.org/wiki/File:LL-Q9610_(ben)-Titodutta-%E0%A6%9A%E0%A6%B2%E0%A7%8B.wav"],["\"চলো\" said by Titodutta (Lingua Libre / Wikimedia Commons) (chalo)","Titodutta","CC0","https://commons.wikimedia.org/wiki/File:LL-Q9610_(ben)-Titodutta-%E0%A6%9A%E0%A6%B2%E0%A7%8B.wav"],["\"అయ్యో\" said by V Bhavya (Lingua Libre / Wikimedia Commons) (ayyo)","V Bhavya","CC0","https://commons.wikimedia.org/wiki/File:LL-Q8097_(tel)-V_Bhavya-%E0%B0%85%E0%B0%AF%E0%B1%8D%E0%B0%AF%E0%B1%8B.wav"],["\"അയ്യോ\" said by Vis M (Lingua Libre / Wikimedia Commons) (ayyo)","Vis M","CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:LL-Q36236_(mal)-Vis_M-%E0%B4%85%E0%B4%AF%E0%B5%8D%E0%B4%AF%E0%B5%8B.wav"],["\"ஐயோ\" said by Sriveenkat (Lingua Libre / Wikimedia Commons) (ayyo)","Sriveenkat","CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:LL-Q5885_(tam)-Sriveenkat-%E0%AE%90%E0%AE%AF%E0%AF%8B.wav"],["\"అయ్యో\" said by V Bhavya (Lingua Libre / Wikimedia Commons) (ayyo)","V Bhavya","CC0","https://commons.wikimedia.org/wiki/File:LL-Q8097_(tel)-V_Bhavya-%E0%B0%85%E0%B0%AF%E0%B1%8D%E0%B0%AF%E0%B1%8B.wav"],["\"क्या\" said by AryamanA (Lingua Libre / Wikimedia Commons) (kya)","AryamanA","CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:LL-Q1568_(hin)-AryamanA-%E0%A4%95%E0%A5%8D%E0%A4%AF%E0%A4%BE.wav"],["\"क्या\" said by EditorFX (Lingua Libre / Wikimedia Commons) (kya)","EditorFX","CC0","https://commons.wikimedia.org/wiki/File:LL-Q1568_(hin)-EditorFX-%E0%A4%95%E0%A5%8D%E0%A4%AF%E0%A4%BE.wav"],["\"बस\" said by JayashreeVI (Lingua Libre / Wikimedia Commons) (bas)","JayashreeVI","CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:LL-Q1571_(mar)-JayashreeVI-%E0%A4%AC%E0%A4%B8.wav"],["\"छी\" said by नंदिनी रानडे (Lingua Libre / Wikimedia Commons) (chhee)","नंदिनी रानडे","CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:LL-Q1571_(mar)-%E0%A4%A8%E0%A4%82%E0%A4%A6%E0%A4%BF%E0%A4%A8%E0%A5%80_%E0%A4%B0%E0%A4%BE%E0%A4%A8%E0%A4%A1%E0%A5%87-%E0%A4%9B%E0%A5%80.wav"],["\"என்ன\" said by StarlitNocturne (Lingua Libre / Wikimedia Commons) (enna)","StarlitNocturne","CC BY 4.0","https://commons.wikimedia.org/wiki/File:LL-Q5885_(tam)-StarlitNocturne-%E0%AE%8E%E0%AE%A9%E0%AF%8D%E0%AE%A9.wav"],["\"என்ன\" said by Sriveenkat (Lingua Libre / Wikimedia Commons) (enna)","Sriveenkat","CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:LL-Q5885_(tam)-Sriveenkat-%E0%AE%8E%E0%AE%A9%E0%AF%8D%E0%AE%A9.wav"],["\"എന്താ\" said by BhagyaMohan (Lingua Libre / Wikimedia Commons) (enna)","BhagyaMohan","CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:LL-Q36236_(mal)-BhagyaMohan-%E0%B4%8E%E0%B4%A8%E0%B5%8D%E0%B4%A4%E0%B4%BE.wav"],["\"അടിപൊളി\" said by Netha Hussain (Lingua Libre / Wikimedia Commons) (adipoli)","Netha Hussain","CC0","https://commons.wikimedia.org/wiki/File:LL-Q36236_(mal)-Netha_Hussain-%E0%B4%85%E0%B4%9F%E0%B4%BF%E0%B4%AA%E0%B5%8A%E0%B4%B3%E0%B4%BF.wav"],["\"അടിപൊളി\" said by Vis M (Lingua Libre / Wikimedia Commons) (adipoli)","Vis M","CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:LL-Q36236_(mal)-Vis_M-%E0%B4%85%E0%B4%9F%E0%B4%BF%E0%B4%AA%E0%B5%8A%E0%B4%B3%E0%B4%BF.wav"]]
};
