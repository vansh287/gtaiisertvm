// "Phone in the Exam": three quick rounds in a classroom. Peek at the phone under the desk while the invigilator looks away, or answer three silly questions honestly.
import * as THREE from 'three';

const NAME = 'Invigilator Backlog Banerjee';
const QS = [
  ['The mess served sambar Monday, Tuesday and Wednesday. What is your best guess for Thursday?', 'Sambar', 'A five-course surprise', 'Silence'],
  ['Define "deadline".', 'The last moment to submit', 'A kind of noodle', 'A rumour spread by professors'],
  ['What is 7 x 8?', '56', '54', 'Whatever the topper says'],
  ['A class starts at 8:30. You wake at 8:45. You are', 'Late', 'Early for tomorrow', 'The class'],
  ['Which of these is an output device?', 'Printer (on a good day)', 'Warden', 'Mess ladle'],
  ['At sea level, water boils at about', '100 \u00b0C', 'When the mess cook allows', 'Room temperature'],
  ['Which comes first in a lab report?', 'The title', 'The excuses', 'The made-up data'],
  ['Four friends split a 40 rupee plate equally. Each pays', '10 rupees', '40 rupees', '"Next time, pakka"'],
  ['How many hours are there in one day?', '24', '48 before an exam', 'Not enough'],
];
const PHONE = ['Mitochondria is the powerhouse of the mess.', 'Option E. (There is no option E.)', '42 sambar.', 'Yes, according to a video with 11 views.', 'I am a phone, not a miracle.', 'Refer to the previous answer, which does not exist.'];
const LINES = {
  start: [{ rom: 'Phone bag mein, aankhen paper par.', en: 'Phones in the bag, eyes on the paper.' }, { rom: 'Teen round, zero bahane.', en: 'Three rounds, zero excuses.' }],
  warn: [{ rom: 'Khun khun... kuch roshni si dikhi.', en: 'Ahem... did I see a glow?' }, { rom: 'Peeche wale, main dekh raha hoon.', en: 'You at the back, I am watching.' }, { rom: 'Desk ke neeche kya hai, hmm?', en: 'What is under that desk, hmm?' }, { rom: 'Meri gardan ghoomne wali hai.', en: 'My neck is about to turn.' }],
  ringFail: [{ rom: 'Kiska phone baja? Ringtone bhi "Padh le beta" hai!', en: 'Whose phone? Even the ringtone says "go study"!' }, { rom: 'Wah, exam mein concert!', en: 'Wow, a concert in the exam!' }],
  caught: [{ rom: 'Pakde gaye! Phone ko bhi roll number doon kya?', en: 'Caught! Should I give your phone a roll number too?' }, { rom: 'Beta, desk transparent nahi, par tumhara chehra hai.', en: 'The desk is not transparent, but your face is.' }, { rom: 'Yeh phone ab mere saath ghar jaayega.', en: 'This phone is coming home with me.' }],
  whisper: [{ rom: 'Psst... pakka sahi hai, trust me.', en: 'Psst... it is definitely right, trust me.' }, { rom: 'Psst... maine khud padha tha, shayad.', en: 'Psst... I read it myself, maybe.' }],
};
const CAUGHT = ['Your phone has been confiscated. It will be released after it passes the exam on its own.', 'He read your search history aloud: "how to pass without study". The hall clapped.', 'Punishment: write "I will peek more carefully" 100 times. He crossed out "carefully".', 'He took the phone, opened the camera and took a selfie with your blank answer sheet.'];
const HONEST = ['You passed with zero help. The hall is suspicious. Nobody does that.', 'Honest pass. Your phone feels unwanted and has started a group chat without you.', 'Clean pass. Banerjee shook your hand, then checked it for notes.'];
const CHEAT = ['You copied "Mitochondria is the powerhouse of the mess". 4/10, awarded for confidence.', 'Pass! The examiner stopped reading at line one and needed a lie down.', 'You passed. Your phone now claims the degree.'];
const FAIL = ['Result: supplementary. The good news: same questions. The bad news: same you.', 'You scored less than the blank sheet next to you, which got a mark for neatness.', 'Failed. Your phone has blocked you out of embarrassment.'];
const WALK = [[-1.95, -3.7], [-1.95, 3.5], [1.95, 3.5], [1.95, -3.7]];
const ROUND = [{ t: 24, v: 1, gap: [3, 4.8], warn: 1 }, { t: 20, v: 1.35, gap: [2.3, 3.8], warn: .8 }, { t: 17, v: 1.7, gap: [1.7, 3], warn: .68 }];

export function createExam(F) {
  const { G, I, el, btn, show, txt } = F, P = G.player;
  const root = el('div', 'off', F.hud), top = el('div', 'fun-top', root), info = el('b', '', top);
  const ansM = F.meter(top, 'Answer', '#5fd08a'), susM = F.meter(top, 'Suspicion', '#e2483a');
  btn(top, G.isTouch ? 'Quit' : 'Quit (Backspace)', () => G.fun.quit()).style.marginTop = '5px';
  const qBox = el('div', 'fun-q', root), qText = el('b', '', qBox), opts = [0, 1, 2].map(i => btn(qBox, '', () => answer(i))), copy = btn(qBox, '', () => answer(3));
  const warn = el('div', 'fun-warn off', root, '\u26a0 HE IS TURNING! HANDS UP!'), ring = btn(root, G.isTouch ? '\u{1F4F1} RINGING! TAP TO SILENCE' : '\u{1F4F1} RINGING! PRESS Q', () => silence(), 'fun-ring off');
  const phone = el('div', 'fun-phone off', root), peek = btn(root, G.isTouch ? 'HOLD TO PEEK' : 'HOLD E\nPEEK', () => { }, 'fun-peek'); peek.style.whiteSpace = 'pre-line';
  let held = false;
  peek.addEventListener('pointerdown', e => { e.preventDefault(); held = true; try { peek.setPointerCapture(e.pointerId); } catch { } });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) peek.addEventListener(n, () => held = false);

  let man = null, room = null, hidden = null, S = null;
  const eyeAt = new THREE.Vector3(), eyeTo = new THREE.Vector3(), wantAt = new THREE.Vector3(), wantTo = new THREE.Vector3();
  const rand = (a, b) => a + Math.random() * (b - a), shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };

  function round(n) {
    const R = ROUND[n], q = S.qs[n], order = shuffle([0, 1, 2]);
    Object.assign(S, { n, R, t: R.t, bar: 0, phase: 'play', right: order.indexOf(0), event: S.events[n], eventAt: R.t * rand(.45, .75), low: 0, ringT: 0 });
    txt(qText, `Q${n + 1}. ${q[0]}`); order.forEach((k, i) => { txt(opts[i], `${i + 1}. ${q[k + 1]}`); show(opts[i], true); });
    S.phoneText = PHONE[Math.random() * PHONE.length | 0]; show(copy, false); show(qBox, true); show(ring, false);
  }
  function start() {
    G.enter('class', 'lhc'); room = I.current;
    hidden = room.humans?.find(h => /prof/.test(h.cast)); if (hidden) hidden.group.visible = false;
    if (!man) { man = G.makeCast('prof_deadline'); G.scene.add(man.group); }
    man.reset(); man.group.visible = true;
    S = { x: room.ox - 1.95, z: room.oz - 3.7, a: 0, wp: 1, mode: 'walk', mt: 2.6, sus: 0, peeked: false, score: 0, qs: shuffle([...QS]).slice(0, 3), events: shuffle(['ring', 'whisper', 'battery']), look: false, out: null };
    P.pos.set(room.ox, room.y, room.oz + 1.36); P.heading = Math.PI; P.speed = 0; held = false; G.debug.keys.delete('KeyE');
    eyeAt.set(room.ox + .75, room.y + 2.05, room.oz + 3.5); eyeTo.set(room.ox - .15, room.y + .95, room.oz - .6);
    show(root, true); show(warn, false); show(peek, true); show(top, true); round(0);
    F.say('backlog', NAME, 'start', LINES.start);
    G.ui.toast(G.isTouch ? 'Answer honestly, or hold PEEK and copy from the phone.' : 'Answer honestly (1-3), or hold E to peek and copy.');
  }
  function stop() { G.camera.fov = G.camera.aspect > 1 ? 60 : 74; G.camera.updateProjectionMatrix(); show(root, false); if (man) { man.group.visible = false; } if (hidden) hidden.group.visible = true; held = false; G.audio.stopSay(); S = null; }
  function next() { if (S.n < 2) { S.phase = 'gap'; S.gap = 1.6; show(qBox, false); show(ring, false); show(warn, false); } else finish(); }
  function answer(i) {
    if (!S || S.phase !== 'play') return;
    if (i === 3) { if (S.bar < 100) return; S.score++; S.peeked = true; G.ui.toast(`You wrote: "${S.phoneText}"`); }
    else if (i === S.right) { S.score++; G.audio.pickup(); G.ui.toast('Written. It even looks right.', 'good'); }
    else G.ui.toast('Written with full confidence. Wrong, but confident.', 'bad');
    next();
  }
  function reward(money, cgpa) { G.state.money += money; G.state.cgpa = Math.max(0, Math.min(10, G.state.cgpa + cgpa)); }
  function close(kind, title, text) {
    S.phase = 'done'; S.out = kind; show(qBox, false); show(peek, false); show(phone, false); show(ring, false); show(warn, false);
    F.showCard(title, text, [['Sit it again', F.again], ['Leave the hall', F.end]]);
  }
  function finish() {
    const pick = a => a[Math.random() * a.length | 0];
    if (S.score >= 2 && !S.peeked) { reward(150, .15); G.audio.missionPass(); close('honest', 'HONEST PASS', `${pick(HONEST)}\n\n${S.score}/3  \u00b7  +\u20b9150  \u00b7  CGPA +0.15`); }
    else if (S.score >= 2) { reward(80, .05); G.audio.missionPass(); close('cheat', 'PASSED, TECHNICALLY', `${pick(CHEAT)}\n\n${S.score}/3  \u00b7  +\u20b980  \u00b7  CGPA +0.05`); }
    else { reward(0, -.05); G.audio.missionFail(); close('fail', 'BACKLOG', `${pick(FAIL)}\n\n${S.score}/3  \u00b7  CGPA -0.05`); }
  }
  function caught() {
    S.phase = 'caught'; S.gap = 3.2; held = false; reward(0, -.15); G.audio.missionFail(); show(qBox, false); show(peek, false); show(phone, false); show(ring, false); show(warn, false);
    F.say('backlog', NAME, 'caught', LINES.caught);
  }
  function silence() { if (S?.ringT > 0) { S.ringT = 0; show(ring, false); G.ui.toast('Silenced. Your heart is still ringing.'); } }
  function turn(x, z, dt) { const want = Math.atan2(x - S.x, z - S.z); let d = want - S.a; d = Math.atan2(Math.sin(d), Math.cos(d)); S.a += d * Math.min(1, dt * 9); }
  function beat() { if (S.mode !== 'walk') return; S.mode = 'warn'; S.mt = S.R.warn; show(warn, true); F.say('backlog', NAME, 'warn', LINES.warn); G.audio.knock(); }

  function update(dt) {
    if (!S) return;
    const peeking = S.phase === 'play' && (held || G.debug.keys.has('KeyE'));
    let pose = 'idle', sp = 0;
    if (S.phase === 'play') {
      S.t -= dt; S.mt -= dt; if (S.t < 6 && S.t + dt >= 6) G.audio.meme?.('cooker', { vol: .7 });
      if (S.mode === 'walk') {
        const w = WALK[S.wp], x = room.ox + w[0], z = room.oz + w[1], d = Math.hypot(x - S.x, z - S.z);
        if (d < .15) S.wp = (S.wp + 1) % WALK.length; else { sp = S.R.v; const k = Math.min(d, sp * dt) / d; S.x += (x - S.x) * k; S.z += (z - S.z) * k; turn(x, z, dt); pose = 'walk'; }
        if (S.mt <= 0) beat();
      } else {
        if (S.mode === 'look') turn(P.pos.x, P.pos.z, dt);
        if (S.mt <= 0) {
          if (S.mode === 'warn') { S.mode = 'look'; S.mt = rand(1.3, 2.1); S.seenIn = .2; txt(warn, '\u{1F440} HE IS WATCHING'); }
          else { S.mode = 'walk'; S.mt = rand(...S.R.gap); show(warn, false); txt(warn, '\u26a0 HE IS TURNING! HANDS UP!'); }
        }
      }
      if (S.mode === 'look') S.seenIn -= dt;
      const watched = S.mode === 'look' && S.seenIn <= 0;
      // walking straight at you from close by, he notices too
      const near = S.mode === 'walk' && Math.hypot(S.x - P.pos.x, S.z - P.pos.z) < 2.6 && (Math.sin(S.a) * (P.pos.x - S.x) + Math.cos(S.a) * (P.pos.z - S.z)) > 1.2;
      if (peeking) {
        S.peeked = true; if (S.low <= 0) S.bar = Math.min(100, S.bar + dt * 19);
        if (watched) S.sus += dt * 85; else if (near) S.sus += dt * 28;
      } else S.sus = Math.max(0, S.sus - dt * 3);
      S.low -= dt;
      if (S.event && S.t <= S.eventAt) {
        const e = S.event; S.event = null;
        if (e === 'ring') { S.ringT = 2.4; show(ring, true); }
        else if (e === 'battery') { S.low = 4; S.peekNote = 'Battery 1%\nPhone is thinking...'; G.ui.toast('Low battery! The phone is saving its energy for reels.', 'bad'); }
        else { const wrong = (S.right + 1 + (Math.random() * 2 | 0)) % 3; F.say('whisper', 'Friend', 'whisper', LINES.whisper); G.ui.toast(`Friend whispers: "It is ${wrong + 1}, ${wrong + 1}!"`); }
      }
      if (S.ringT > 0) {
        const n = Math.floor(S.ringT / .4); S.ringT -= dt; if (Math.floor(S.ringT / .4) !== n) G.audio.chime(n % 2 ? 4 : 0);
        if (S.ringT <= 0) { show(ring, false); S.sus += 35; F.say('backlog', NAME, 'ringFail', LINES.ringFail); S.mode = 'look'; S.mt = 1.2; S.seenIn = .7; show(warn, false); }
      }
      show(copy, S.bar >= 100); if (S.bar >= 100) txt(copy, `4. Copy the phone: "${S.phoneText}"`);
      if (S.sus >= 100) { S.sus = 100; caught(); }
      else if (S.t <= 0) { G.ui.toast('Time! You submitted a blank page and a small drawing.', 'bad'); next(); }
    } else if (S.phase === 'gap') { if ((S.gap -= dt) <= 0) round(S.n + 1); }
    else if (S.phase === 'caught') {
      const x = room.ox - .9, z = P.pos.z - .15, d = Math.hypot(x - S.x, z - S.z);
      turn(P.pos.x, P.pos.z, dt); if (d > .1) { const k = Math.min(d, 2.4 * dt) / d; S.x += (x - S.x) * k; S.z += (z - S.z) * k; pose = 'walk'; sp = 2; } else pose = 'talk';
      if ((S.gap -= dt) <= 0) close('caught', 'CAUGHT!', `${CAUGHT[Math.random() * CAUGHT.length | 0]}\n\nCGPA -0.15`);
    }
    man.group.position.set(S.x, room.y, S.z); man.group.rotation.y = S.a; man.setPose(pose, sp, dt);
    P.human.group.position.set(P.pos.x, room.y, P.pos.z); P.human.group.rotation.set(0, Math.PI, 0); P.human.setPose('sit', 0, dt); P.human.look?.(peeking ? 0 : Math.sin(performance.now() / 900) * .25);
    S.peeking = peeking;
    show(phone, peeking); if (peeking) txt(phone, S.low > 0 ? S.peekNote : S.bar >= 100 ? `FOUND IT:\n${S.phoneText}` : `PhoneBhai (free trial)\nSearching${'.'.repeat(1 + (S.bar / 7 | 0) % 3)} ${S.bar | 0}%`);
    if (S.phase === 'play' || S.phase === 'gap') txt(info, `Round ${S.n + 1}/3  \u00b7  ${Math.max(0, Math.ceil(S.t))} s  \u00b7  ${S.score} right`);
    ansM(S.bar); susM(S.sus);
  }
  function eye(cam) {
    if (!S) return;
    const tall = cam.aspect < 1;
    if (tall && cam.fov !== 88) { cam.fov = 88; cam.updateProjectionMatrix(); }
    wantAt.set(room.ox + (tall ? .35 : .75), room.y + (tall ? 2.4 : 2.05), room.oz + (tall ? 4.3 : 3.5)); wantTo.set(room.ox - .15, room.y + (tall ? .8 : .95), room.oz - .6);
    if (S.peeking) { wantAt.z -= .55; wantTo.set(room.ox, room.y + .65, room.oz + .5); }
    eyeAt.lerp(wantAt, .08); eyeTo.lerp(wantTo, .08); cam.position.copy(eyeAt); cam.lookAt(eyeTo); P.human.group.visible = true;
  }
  return {
    id: 'exam', name: 'Phone in the Exam', room: 'class', seated: true, place: 'lhc', off: [7, 6], color: '#3fa7ff',
    icon: () => [[new THREE.BoxGeometry(.6, 1.05, .12).translate(0, 1.55, 0), '#16232b'], [new THREE.BoxGeometry(.48, .84, .14).translate(0, 1.58, 0), '#8ff0b0'], [new THREE.CylinderGeometry(.05, .05, 1, 8).translate(0, .6, 0), '#3fa7ff']],
    start, stop, update, eye, idle: () => { held = false; },
    key: c => { if (c === 'KeyQ') silence(); else if (/^Digit[1-4]$/.test(c)) answer(+c[5] - 1); },
    get state() { return S; },
  };
}
