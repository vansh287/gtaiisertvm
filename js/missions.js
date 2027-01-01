// GTA IISER TVM missions: data-driven steps, random events, show-cause chase, autosave.
export const SAVE_KEY = 'maruthamala.save.v1';
const NAMES = { prof_deadline: 'Prof. Deadlineswamy', prof_quiz: 'Dr. Surprise Kutty', prof_attendance: 'Dr. Proxy Varghese', prof_curve: 'Prof. Relative Grading',
  warden: 'Warden Ji', guard: 'Security Bhaiya', chechi: 'Canteen Didi', senior: 'Eighth-Year Bhaiya', phd: 'PhD Didi', topper: 'Topper Ji', roomie: 'Roommate Appu', auto: 'Auto Bhaiya', monkey: 'Macaque', you: 'You' };

/* ---------- quiz bank: [question, correct, wrong, wrong, wrong, burn] ---------- */
const REAL = [
  ['SI unit of force?', 'Newton', 'Joule', 'Pascal', 'Watt', 'Newton got an apple. You get a mess banana.'],
  ['Acceleration due to gravity near Earth, roughly?', '9.8 m/s²', '8.9 m/s²', '98 m/s²', '1.6 m/s²', 'Your grades fall at exactly this rate.'],
  ['Kinetic energy of mass m at speed v (non-relativistic)?', '½mv²', 'mv', 'mgh', 'mv²', 'You have zero v, so zero energy. Checks out.'],
  ['Work done by the magnetic force on a moving point charge?', 'Zero', 'qvB', 'Always positive', 'Always negative', 'Like you in group projects: changes direction, does no work.'],
  ['Unit of electrical resistance?', 'Ohm', 'Farad', 'Henry', 'Tesla', 'Resistance is also how you feel about 8:30 class.'],
  ['Speed of light in vacuum, approximately?', '3 × 10⁸ m/s', '3 × 10⁶ m/s', '340 m/s', '3 × 10¹⁰ m/s', 'Still slower than gossip in the hostel.'],
  ['Time period of a simple pendulum (small swings) depends on?', 'Length and g', 'Mass of bob', 'Colour of bob', 'Mass and length only', 'The bob has no weight in this decision. Like you.'],
  ['In an isolated system, total entropy...', 'Never decreases', 'Always decreases', 'Is always zero', 'Must stay negative', 'Your room is a verified experiment.'],
  ['pH of pure water at 25 °C?', '7', '0', '14', '1', 'Mess sambar is still under investigation.'],
  ['Number of particles in one mole, approximately?', '6.022 × 10²³', '6.022 × 10²²', '3.14 × 10²³', '9.81 × 10²³', 'Still fewer than your pending assignments.'],
  ['Atomic number of carbon?', '6', '12', '8', '14', 'Twelve is the mass number, bhai.'],
  ['Shape of a methane molecule?', 'Tetrahedral', 'Square planar', 'Linear', 'Trigonal planar', 'Tetrahedral, like your four excuses pointing everywhere.'],
  ['Which is a noble gas?', 'Argon', 'Nitrogen', 'Chlorine', 'Hydrogen', 'Argon reacts to nothing. Like the portal to your complaint.'],
  ['A catalyst speeds a reaction by...', 'Lowering activation energy', 'Raising ΔG', 'Shifting equilibrium to products', 'Being used up completely', 'Chai is a catalyst for submissions.'],
  ['Which organelle makes most ATP in animal cells?', 'Mitochondrion', 'Ribosome', 'Golgi body', 'Lysosome', 'Powerhouse of the cell. You may now graduate from school.'],
  ['Which base is found in RNA but normally not in DNA?', 'Uracil', 'Thymine', 'Adenine', 'Guanine', 'U got it? Or U did not.'],
  ['Where does translation happen?', 'Ribosome', 'Nucleolus only', 'Lysosome', 'Cell wall', 'Lost in translation, like the lab manual.'],
  ['Cell division that halves the chromosome number?', 'Meiosis', 'Mitosis', 'Binary fission', 'Budding', 'Your stipend also underwent meiosis.'],
  ['Derivative of sin x?', 'cos x', '−cos x', '−sin x', 'tan x', 'Sine up for tutorials next time.'],
  ['∫ (1/x) dx for x > 0?', 'ln x + C', '−1/x² + C', 'x + C', '1 + C', 'Do not forget +C. The TA will not forget.'],
  ['Determinant of the 2×2 identity matrix?', '1', '0', '2', '4', 'Easiest mark of your life. Screenshot it.'],
  ['Value of e^(iπ) + 1?', '0', '1', '2', '−1', 'Euler did this without WiFi.'],
  ['Probability of exactly one head in two fair coin tosses?', '1/2', '1/4', '1/3', '3/4', 'Same odds as the projector working? Optimistic.'],
  ['Eigenvalues of a real symmetric matrix are...', 'Real', 'Purely imaginary', 'Always zero', 'Always positive', 'Real. Unlike your lab readings.']
];
const JOKE = [
  ['Minimum attendance to be allowed to write exams here?', '75%', '50%', 'Vibes%', '100% emotionally', 'Dr. Proxy Varghese sheds a single tear.'],
  ['"Submit by tonight" means...', 'Before 11:59 PM', 'Before next semester', 'Spiritually submitted', 'Ask a senior', 'And the portal dies at 11:58.'],
  ['Your project guide replies "pls fix". You should fix...', 'Everything, to be safe', 'Nothing', 'The guide', 'Only the date', 'Version final_final_v7 incoming.'],
  ['Where does WiFi work best?', 'Library', 'Your bed', 'Inside the lift', 'Under the dam', 'Every corner has one bar. Of disappointment.'],
  ['A macaque takes your food. Correct response?', 'Let it go', 'Negotiate', 'Chase it', 'File an RTI', 'The macaque has better attendance than you.'],
  ['Relative grading means...', 'Your grade depends on others', 'Your relatives grade you', 'Grades travel near light speed', 'Everyone gets 10', 'Topper Ji has entered the chat. No worries for you, only for the others.'],
  ['Best time to start an assignment?', 'The day it is given', '11:40 PM', 'After viva', 'Next birth', 'Correct answer, never once attempted.'],
  ['The roof is leaking in the lecture hall. This is called...', 'Monsoon', 'A feature', 'Hydrology practical', 'Free AC', 'Bring an umbrella indoors, bhaiya.'],
  ['A leech on your ankle is...', 'A normal campus day', 'A rare honour', 'A new stipend', 'Your lab partner', 'It has taken more from you than it gives. Like fees.'],
  ['"The stipend will come soon" has a half-life of...', 'Longer than uranium-238', 'Two minutes', 'One week', 'It does not decay, it arrives', 'PhD Didi laughs, then stops.'],
  ['How many weeks before exams do you find the textbook?', 'What textbook', 'Sixteen', 'Two semesters', 'It finds you', 'The PDF is 900 pages. You read the cover.'],
  ['The lab experiment gives a perfect straight line. You...', 'Become suspicious', 'Publish', 'Cry with joy', 'Frame it', 'Nobody’s data is that adipoli.'],
  ['8:30 AM lecture attendance is mostly...', 'Physically present, mentally buffering', 'Full and alert', 'Monkeys only', 'Sent by courier', 'You are doing it right now.'],
  ['Mess food rating scale begins at...', 'Edible', 'Michelin', 'Ten out of ten', 'Mummy-level', 'Special dinner means the same curry with a cashew.'],
  ['Group project: how many of 4 members work?', 'One', 'Four', 'Five', 'Depends on the moon', 'And the other three present the slides.'],
  ['"Any doubts?" The correct answer is...', 'Silence', 'Yes, all of it', 'Who are you', 'Is this physics', 'Asking a doubt extends class by 40 minutes.'],
  ['Curfew excuse most likely to work?', 'None of them', 'I was in the lab', 'My watch is on IST minus 2', 'The auto was philosophical', 'Warden Ji has heard all three since 2008.'],
  ['What powers a student at 3 AM?', 'Chai and fear', 'ATP alone', 'Solar energy', 'Attendance', 'Mitochondria have left the chat.'],
  ['Eighth-Year Bhaiya graduates when...', 'Nobody knows', 'May', 'He feels like it is Tuesday', 'Yesterday', 'He is now a protected heritage structure.'],
  ['CGPA stands for...', 'Cumulative Grade Point Average', 'Can Get Parotta Anytime', 'Chai, Grind, Panic, Attend', 'Cry Gently, Pretend Alright', 'Technically correct is the best correct.'],
  ['The lab manual says "the result is obvious". It is...', 'Not obvious', 'Obvious', 'Printed in the appendix', 'On the WhatsApp group', 'Proof left as an exercise for your sanity.'],
  ['Monsoon laundry dries in...', 'Theory only', 'One hour', 'Ten minutes', 'The morning sun', 'Day six. The towel has developed an ecosystem.'],
  ['Who knows the previous year question paper?', 'A senior who wants chai', 'Nobody ever', 'The macaque', 'The website', 'Knowledge is free. Chai is not.'],
  ['Your code worked on the first run. You...', 'Check you ran the right file', 'Celebrate', 'Submit immediately', 'Call Mummy', 'It was yesterday’s file. Adipoli.']
];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const decks = { real: [], joke: [] };
function draw(kind) {
  if (!decks[kind].length) decks[kind] = shuffle(kind === 'real' ? REAL : JOKE);
  const [q, ok, a, b, c, burn] = decks[kind].pop();
  const options = shuffle([ok, a, b, c]);
  return { q, options, answer: options.indexOf(ok), burn };
}
const questions = n => Array.from({ length: n }, (_, i) => draw(i % 2 ? 'joke' : 'real'));

/* ---------- missions ---------- */
const say = (...lines) => ({ type: 'say', lines });
const go = (place, text, via = 'any') => ({ type: 'goto', place, text, via });
const talk = (cast, place, text, ...lines) => ({ type: 'talk', cast, place, text, lines });

const MISSIONS = [
  { id: 'm1', title: '8:30 AM, Allegedly', letter: 'A', color: '#F2A93B', at: 'anamudi', passTitle: 'PRESENT, SIR', reward: { money: 100, attendance: 5, cgpa: .2 }, steps: [
    { type: 'do', fn: c => { c.G.enter?.('hostel'); if (c.G.state) c.G.state.clock = 8 * 60 + 5; } },
    say(['roomie', 'Bhai! Wake up. 8:30 class. Dr. Kutty is taking it. I am not coming, you mark me.'], ['you', 'Five more minutes. Or five more semesters.']),
    { type: 'leave', text: 'Get out of the hostel before the bed wins.' },
    { type: 'clock', to: ['jcafe', 'lhc'], speed: 2.4, slack: 60 },
    go('jcafe', 'Grab chai at J Cafe. Brain does not boot without it.'),
    say(['chechi', 'One chai, beta. You look like a failed titration.']),
    { type: 'do', fn: c => { c.bump('caffeine', 40); c.bump('money', -10); c.G.audio?.pickup?.(); } },
    go('lhc', 'Sprint to the Lecture Hall Complex before class starts.'),
    { type: 'clock', off: true },
    say(['prof_quiz', 'Good morning! Keep your bags outside. Surprise!']),
    { type: 'quiz', title: 'Dr. Surprise Kutty: 8:30 Quiz', n: 4, pass: .25 }
  ] },
  { id: 'm2', title: 'Proxy War', letter: 'B', color: '#C4512D', at: 'sispara', passTitle: 'PROXY SURVIVED', reward: { money: 150, attendance: 4 }, steps: [
    talk('roomie', 'sispara', 'Meet Appu. He has an "emergency".', ['roomie', 'Bro, one small proxy. Just say "present sir" in a deeper voice.'], ['you', 'Deeper than your attendance hole?']),
    go('lhc', 'Go to the LHC and mark Appu present.'),
    { type: 'wait', secs: 3, text: 'Signing as Appu. Practising his ugly signature...' },
    say(['prof_attendance', 'Appu? Appu had a moustache yesterday. You do not even have a future.'], ['prof_attendance', 'Stop there! Seventy. Five. Percent!']),
    { type: 'do', fn: c => c.bump('warnings', 1) },
    { type: 'escape', cast: 'prof_attendance', text: 'Escape Dr. Proxy Varghese. Get 60 m away and stay away.' },
    say(['roomie', 'Adipoli! Also I was in class only. Plan changed. Sorry.'])
  ] },
  { id: 'm3', title: 'Submit By Tonight', letter: 'C', color: '#7fb2ff', at: 'library', passTitle: 'SUBMITTED 11:58', night: true, reward: { money: 200, cgpa: .5 }, steps: [
    talk('prof_deadline', 'physics', 'Prof. Deadlineswamy wants you. Meet him at Physics.', ['prof_deadline', 'Lab record. Five signatures. Upload by tonight 11:59.'], ['you', 'Sir, you told us at 9 PM.'], ['prof_deadline', 'Then you had full three hours notice.']),
    { type: 'clock', to: ['physics', 'chemistry', 'biology', 'math', 'cif', 'library'], speed: 3, slack: 100 },
    { type: 'collect', kind: 'paper', spots: ['physics', 'chemistry', 'biology', 'math', 'cif'], text: 'Collect 5 signed lab record pages from the science blocks.' },
    go('library', 'WiFi works only at the library. Run.'),
    { type: 'wait', secs: 6, text: 'Uploading... 99%... 99%... still 99%...' },
    { type: 'clock', off: true },
    say(['prof_deadline', 'Received. Deadline is now extended by one week for everyone else.'])
  ] },
  { id: 'm4', title: 'Parotta Run', letter: 'D', color: '#f6d27a', at: 'agasthya', passTitle: 'PAROTTA SECURED', night: true, reward: { money: 180, caffeine: 20 }, steps: [
    talk('senior', 'agasthya', 'Eighth-Year Bhaiya is hungry.', ['senior', 'Listen junior. Parotta and egg curry or veg, your wish. From Ankita. Before curfew.'], ['you', 'And money?'], ['senior', 'I am a student since 2017. Think.']),
    { type: 'goto', place: 'ankita', via: 'cycle', text: 'Cycle to Ankita.' },
    { type: 'collect', kind: 'parotta', spots: ['ankita'], text: 'Pick up the parotta.' },
    { type: 'do', fn: c => c.bump('money', -80) },
    say(['guard', 'Aye! Cycle! Curfew! ID card dikhao!']),
    { type: 'escape', cast: 'guard', text: 'Lose Security Bhaiya. Keep the parotta warm.' },
    { type: 'clock', to: ['anamudi'], speed: 4, slack: 45 },
    { type: 'goto', place: 'anamudi', via: 'cycle', text: 'Cycle back to Anamudi D Block before curfew.' },
    { type: 'clock', off: true },
    say(['senior', 'Good. Only two parottas? Next time bring gravy also. Now go study.'])
  ] },
  { id: 'm5', title: 'Monkey Business', letter: 'E', color: '#b98255', at: 'cdh1', passTitle: 'IDENTITY RESTORED', reward: { money: 120, cgpa: .1 }, steps: [
    { type: 'spawn', cast: 'monkey', place: 'cdh1', behaviour: 'wander' },
    say(['monkey', 'Khee khee!'], ['you', 'That is my ID card! Without it I am legally a tourist.'], ['guard', 'No ID, no mess, no library. Monkey has both now.']),
    { type: 'collect', kind: 'idcard', spots: ['cdh1', 'cdh2', ['cdh1', 18, -12], ['cdh2', -16, 14]], text: 'Collect the chewed ID card pieces around CDH 1 and 2.' },
    say(['guard', 'Photo is half eaten. Honestly it looks more like you now.'])
  ] },
  { id: 'm6', title: 'Relative Grading', letter: 'F', color: '#c59bff', at: 'math', passTitle: 'CURVE BENT', reward: { money: 100, cgpa: .4 }, steps: [
    talk('prof_curve', 'math', 'Prof. Relative Grading has an announcement.', ['prof_curve', 'Class average is 82. Very bad. Somebody must suffer for science.']),
    talk('topper', 'library', 'Find Topper Ji at the library.', ['topper', 'Yaar, I studied nothing. Only revised seven times.']),
    { type: 'choice', title: 'Topper Ji hands you her notes to hold. You...', options: ['Sabotage: swap them with the mess menu', 'Help: quiz him and lower your own curve'], then: i => i === 0
      ? [say(['topper', 'Question one: derive... idli sambar?! MY NOTES!']), { type: 'do', fn: c => { c.bump('cgpa', .3); c.bump('warnings', 2); c.ui?.toast('Curve bent. Conscience also bent.', 'bad'); } }, { type: 'escape', cast: 'topper', text: 'Topper is angry and surprisingly fast. Escape.' }]
      : [say(['topper', 'You helped me? Nobody helps me. Take my extra formula sheet.']), { type: 'do', fn: c => { c.bump('cgpa', -.1); c.bump('money', 100); c.ui?.toast('Karma +1. CGPA says: what about me.', 'good'); } }] },
    talk('prof_curve', 'math', 'Face the curve at Mathematics.', ['prof_curve', 'Now we measure you against everyone else. Especially against him.']),
    { type: 'quiz', title: 'Prof. Relative Grading: Viva on a Curve', n: 5, pass: .4 }
  ] },
  { id: 'm8', title: 'Proof by Intimidation', letter: 'H', color: '#6fd0e8', at: 'math', side: 1, passTitle: 'QED', reward: { money: 150, cgpa: .3, attendance: 4 }, steps: [
    talk('prof_epsilon', 'math', 'Prof. Epsilon Pillai lost a proof.', ['prof_epsilon', 'My proof is missing. For every epsilon of peace, there exists a delta of students.']),
    { type: 'collect', kind: 'paper', spots: ['math', ['math', 16, 10], ['math', -18, 12], 'library'], text: 'Collect the lost pages of the proof around the Maths Block.' },
    talk('prof_trivial', 'math', 'Ask Prof. Trivial Menon to check it.', ['prof_trivial', 'Trivial. Obvious. Clear. I did not read it.']),
    { type: 'quiz', title: 'School of Mathematics: Oral Exam', n: 4, pass: .5, own: [
      { q: 'What must you write after every indefinite integral?', options: ['+ C', 'Sorry', 'QED', 'Nothing, I am brave'], answer: 0, burn: 'Dr. Integral Kutty deducts five marks for each missing C.' },
      { q: 'What is 0! (zero factorial)?', options: ['0', '1', 'Undefined', 'Very excited zero'], answer: 1, burn: 'There is one way to arrange nothing. Ask your notes.' },
      { q: 'Which of these is a prime number?', options: ['51', '57', '91', '97'], answer: 3, burn: '51, 57 and 91 only look prime. Like some projects.' },
      { q: 'What does 0.999... (forever) equal?', options: ['Almost 1', '1', '0.9', 'My CGPA'], answer: 1, burn: 'Exactly 1. Not almost. The argument is older than the hostel.' }] },
    say(['prof_epsilon', 'Excellent. The proof is complete. The error is on page one.'])
  ] },
  { id: 'm7', title: 'Convocation, Maybe', letter: 'G', color: '#5fbf7f', at: 'gate', passTitle: 'SEMESTER SURVIVED', finale: true, reward: { money: 500, cgpa: .5, attendance: 10 }, steps: [
    talk('auto', 'gate', 'Auto Bhaiya is offering a farewell tour.', ['auto', 'Convocation? Full campus I will show. Meter is broken, emotions extra.']),
    { type: 'clock', to: ['library', 'biology', 'stadium', 'dam', 'lhc'], speed: 5, slack: 120 },
    { type: 'goto', place: 'library', via: 'auto', text: 'Tour: the Library. Take the auto.' },
    say(['auto', 'Here students sleep in complete silence.']),
    { type: 'goto', place: 'biology', via: 'auto', text: 'Tour: Biology block.' },
    say(['auto', 'Inside, a PhD bhaiya is waiting for his cells since 2019.']),
    { type: 'goto', place: 'stadium', via: 'auto', text: 'Tour: the Stadium.' },
    say(['auto', 'Sports ground. You will recognise it from never.']),
    { type: 'goto', place: 'dam', via: 'auto', text: 'Tour: the Dam view.' },
    say(['auto', 'Beautiful, no? Take photo. Network will upload it next year.']),
    { type: 'goto', place: 'lhc', via: 'any', text: 'Final stop: the LHC.' },
    { type: 'clock', off: true },
    { type: 'enter', id: 'lhc', place: 'lhc', text: 'Go inside the LHC for your convocation.' },
    say(['warden', 'Beta, you made it. I had bet against you.'], ['prof_quiz', 'Congratulations. One last surprise: your degree has a viva.'], ['prof_deadline', 'Submit the degree back by tonight for corrections.'])
  ] }
];

export function createMissions(G) {
  let run = null, lastId = null, autoT = -1, saveT = 0, eventT = 90, warnT = 0, prevWarn = 0, ev = null, chaser = null, armed = {}, markersOn = false, targetKey = '';
  const done = new Set();
  const stats = { metres: 0, quizzes: 0, score: 0, fails: 0, busted: 0, pickups: 0, crashes: 0, events: 0 };
  let lastPos = null, lastHit = 0, scene = null;

  const P = () => G.player;
  const place = ref => {
    const [id, ox, oz] = Array.isArray(ref) ? ref : [ref, 0, 0];
    const p = G.places?.[id] || Object.values(G.places || {})[0] || { x: 0, z: 0, heading: 0, name: id };
    return { x: p.x + (ox || 0), z: p.z + (oz || 0), heading: p.heading || 0, name: p.name || id, id };
  };
  const ringAt = {};
  const ring = m => { if (ringAt[m.id]) return ringAt[m.id]; const p = place(m.at), D = G.places?.[p.id]?.door; const w = m.side ? -8 : 8, q = D ? free(D.x + D.nx * 6.5 - D.dx * w, D.z + D.nz * 6.5 - D.dz * w) : p; return ringAt[m.id] = { ...p, x: q.x, z: q.z }; };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const free = (x, z, offset = 0) => {
    for (let r = offset; r < offset + 14; r += 2) for (let a = 0; a < 6.28; a += .8) {
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (!G.blocked?.(px, pz, .6)) return { x: px, z: pz };
    }
    return { x, z };
  };
  const bump = (key, v) => {
    const s = G.state; if (!s) return;
    const max = { cgpa: 10, attendance: 100, caffeine: 100, warnings: 5, money: 1e7 }[key];
    s[key] = Math.max(0, Math.min(max, (s[key] || 0) + v));
  };
  const speak = (cast, text) => {
    const secs = Math.max(2.8, text.length * .065);
    G.ui?.subtitle(NAMES[cast] || cast, text, secs);
    if (cast !== 'you') G.audio?.say?.(cast, text);
    return secs;
  };
  const spawn = (cast, x, z, behaviour) => G.people?.spawn?.(cast, x, z, { behaviour });
  const despawn = npc => { if (npc) G.people?.remove?.(npc); };
  const mk = (id, x, z, color) => G.marker?.(id, x, z, parseInt(color.slice(1), 16));
  const unmk = id => G.marker?.(id, null);

  /* ---------- save ---------- */
  function save() {
    try {
      const { cgpa, attendance, money, warnings, caffeine } = G.state || {};
      localStorage.setItem(SAVE_KEY, JSON.stringify({ done: [...done], stats, state: { cgpa, attendance, money, warnings, caffeine } }));
    } catch (e) { /* storage blocked: play without saving */ }
  }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (!d) return false;
      (d.done || []).forEach(id => done.add(id));
      Object.assign(stats, d.stats);
      for (const [k, v] of Object.entries(d.state || {})) if (Number.isFinite(v) && G.state) G.state[k] = v;
      return true;
    } catch (e) { return false; }
  }

  /* ---------- step engine ---------- */
  function cleanStep() {
    const s = run?.s; if (!s) return;
    unmk('step');
    s.pickups?.forEach(p => p?.remove?.());
    if (s.chase) despawn(s.chase);
  }
  function objective(text) { run.objective = text; G.ui?.mission(run.m.title, text); }
  function spawnRide(kind) {
    if (P()?.vehicle?.kind === kind || P()?.inside) return false;
    const q = free(P().pos.x, P().pos.z, 3);
    G.spawnVehicle?.(kind, q.x, q.z, P().heading || 0);
    G.ui?.toast(`Your ${kind} is waiting next to you. Get on.`);
    return true;
  }
  G._run = () => run;
  function begin() {
    const step = run.steps[run.i];
    if (!step) return pass();
    const s = run.s = { t: 0 };
    if (step.text) objective(step.text);
    switch (step.type) {
      case 'goto': {
        const p = place(step.place);
        mk('step', p.x, p.z, '#F2A93B'); G.ui?.setWaypoint(p.x, p.z, p.name);
        if (step.via === 'cycle' || step.via === 'auto' || step.via === 'jeep') s.ride = !P()?.inside && (spawnRide(step.via), true);
        break;
      }
      case 'talk': {
        const p = place(step.place), q = free(p.x, p.z, 3);
        let npc = run.npcs[step.cast];
        if (npc) despawn(npc);
        npc = run.npcs[step.cast] = spawn(step.cast, q.x, q.z, 'idle');
        s.pos = q; mk('step', q.x, q.z, '#F2A93B'); G.ui?.setWaypoint(q.x, q.z, NAMES[step.cast]);
        break;
      }
      case 'spawn': {
        const p = place(step.place), q = free(p.x, p.z, 5);
        despawn(run.npcs[step.cast]); run.npcs[step.cast] = spawn(step.cast, q.x, q.z, step.behaviour || 'idle');
        break;
      }
      case 'collect': {
        s.left = 0; s.spots = []; s.pickups = [];
        step.spots.forEach(ref => {
          const p = place(ref), q = free(p.x, p.z, 4), spot = { ...q, taken: false };
          s.spots.push(spot); s.left++;
          const token = run;
          s.pickups.push(G.addPickup?.({ x: q.x, z: q.z, kind: step.kind, onTake: () => {
            if (run !== token || spot.taken) return;
            spot.taken = true; s.left--; stats.pickups++; G.audio?.pickup?.();
            if (s.left) objective(`${step.text} (${step.spots.length - s.left}/${step.spots.length})`);
          } }));
        });
        break;
      }
      case 'escape': {
        const q = free(P().pos.x, P().pos.z, 12);
        despawn(run.npcs[step.cast]); delete run.npcs[step.cast];
        s.chase = spawn(step.cast, q.x, q.z, 'chase'); s.away = 0;
        G.ui?.clearWaypoint?.();
        break;
      }
      case 'clock': {
        if (step.off) run.deadline = null;
        else {
          let from = P().inside ? place(run.m.at) : P().pos, total = 0;
          for (const id of step.to) { const p = place(id); total += dist(from, p); from = p; }
          run.deadline = Math.round(total / step.speed + step.slack);
        }
        if (step.off) G.ui?.timer(null);
        break;
      }
      case 'enter': {
        const p = place(step.place || run.m.at);
        mk('step', p.x, p.z, '#F2A93B'); G.ui?.setWaypoint(p.x, p.z, p.name);
        break;
      }
      case 'quiz': {
        const token = run;
        stats.quizzes++;
        G.ui?.quiz({ title: step.title, questions: step.own || questions(step.n), secs: 18 }).then(score => {
          if (run !== token) return;
          stats.score += Math.round(score * step.n);
          bump('cgpa', (score - .5) * .6);
          if (score < step.pass) fail(`Quiz score ${Math.round(score * 100)}%. The paper was also disappointed.`);
          else s.ok = true;
        });
        break;
      }
      case 'choice': {
        const token = run;
        G.ui?.choice(step.title, step.options).then(i => {
          if (run !== token) return;
          run.steps.splice(run.i + 1, 0, ...step.then(i)); s.ok = true;
        });
        break;
      }
      case 'say': s.n = 0; s.next = 0; break;
      case 'do': step.fn({ G, ui: G.ui, bump }); s.ok = true; break;
    }
  }
  function tick(dt) {
    const step = run.steps[run.i], s = run.s, pl = P();
    if (!step || !s) return;
    s.t += dt;
    let ok = s.ok;
    switch (step.type) {
      case 'goto': {
        const p = place(step.place);
        const indoors = (pl.inside === 'lhc' && p.id === 'lhc') || (pl.inside === 'hostel' && p.id === 'anamudi');
        if (s.ride === false && !pl.inside) { s.ride = true; spawnRide(step.via); }
        const near = !pl.inside && dist(pl.pos, p) < 7;
        const need = step.via === 'foot' ? !pl.vehicle : step.via === 'any' || pl.vehicle?.kind === step.via;
        if (near && !need && !s.told) { s.told = true; G.ui?.toast(`You need the ${step.via} for this one.`, 'bad'); spawnRide(step.via); }
        ok = indoors || (near && need);
        break;
      }
      case 'talk': {
        if (!s.started && !pl.inside && dist(pl.pos, run.npcs[step.cast]?.pos || s.pos) < 4.5) { s.started = true; unmk('step'); s.n = 0; s.next = s.t; }
        if (s.started && s.t >= s.next) {
          const l = step.lines[s.n++];
          if (l) s.next = s.t + speak(...l); else ok = true;
        }
        break;
      }
      case 'say': if (s.t >= s.next) { const l = step.lines[s.n++]; if (l) s.next = s.t + speak(...l); else ok = true; } break;
      case 'spawn': case 'clock': ok = true; break;
      case 'leave': ok = !pl.inside && s.t > 1; break;
      case 'enter': ok = pl.inside === step.id; break;
      case 'collect': ok = s.left <= 0; break;
      case 'wait': ok = s.t >= step.secs; break;
      case 'escape': {
        const c = s.chase?.pos, d = pl.inside || !c ? 999 : dist(pl.pos, c);
        s.away = d > 60 ? s.away + dt : 0;
        if (s.away > 0) G.ui?.mission(run.m.title, `${step.text} Hold... ${Math.max(0, Math.ceil(6 - s.away))}`);
        else G.ui?.mission(run.m.title, step.text);
        if (s.t > 4 && d < 1.3) return fail(`Caught by ${NAMES[step.cast] || 'authority'}. Explain it to the committee.`);
        ok = s.away >= 6 || (!s.chase && s.t > 3) || s.t > 150;
        break;
      }
    }
    if (ok && run) { cleanStep(); G.ui?.clearWaypoint?.(); run.i++; begin(); }
  }

  /* ---------- mission lifecycle ---------- */
  function stop() {
    if (!run) return;
    cleanStep();
    Object.values(run.npcs).forEach(despawn);
    G.ui?.mission(null); G.ui?.timer(null); G.ui?.clearWaypoint?.();
    if (run.m.night) G.setNight?.(run.wasNight);
    run = null; eventT = 80;
  }
  function start(id) {
    offer = null;
    const m = MISSIONS.find(x => x.id === id); if (!m) return false;
    stop(); endEvent(); endChase();
    lastId = id; autoT = -1;
    run = { m, steps: [...m.steps], i: 0, npcs: {}, deadline: null, wasNight: !!G.state?.night };
    MISSIONS.forEach(x => unmk('m:' + x.id)); markersOn = false;
    if (m.night) G.setNight?.(true);
    G.ui?.banner('info', m.title, 'Mission ' + m.letter);
    objective('');
    begin();
    return true;
  }
  function pass() {
    const m = run.m;
    done.add(m.id); stop();
    for (const [k, v] of Object.entries(m.reward || {})) bump(k, v);
    G.audio?.missionPass?.();
    const r = m.reward || {};
    G.ui?.banner('pass', m.passTitle || 'MISSION PASSED', `+₹${r.money || 0}${r.cgpa ? ` · CGPA +${r.cgpa}` : ''}${r.attendance ? ` · Attendance +${r.attendance}` : ''}`);
    armed[m.id] = false; save();
    if (m.finale) credits();
  }
  function fail(why) {
    if (!run) return;
    const id = run.m.id;
    stats.fails++; stop();
    armed[id] = false;
    bump('cgpa', -.2);
    G.audio?.missionFail?.();
    G.ui?.banner('fail', 'BACKLOG', why);
    G.ui?.toast('Stand on the marker and press E to retry, or use Restart mission in the pause menu.');
    save();
  }
  function credits() {
    setTimeout(() => G.ui?.choice(
      `THE END. Walked ${(stats.metres / 1000).toFixed(1)} km · ${stats.quizzes} quizzes (${stats.score} right) · ${stats.pickups} things picked up · ${stats.fails} backlogs · ${stats.busted} times CGPA'd · ${stats.crashes} crashes · 0 full nights of sleep`,
      ['Keep roaming the campus', 'Apply for a PhD (also keep roaming)']), 4500);
  }

  /* ---------- show-cause chase ---------- */
  function endChase() { if (chaser) despawn(chaser.npc); chaser = null; }
  function busted(why) {
    stats.busted++;
    endChase(); endEvent(); stop();
    const h = place('anamudi');
    if (P()?.inside) G.enter?.(null);
    G.teleport?.(h.x, h.z, h.heading);
    if (G.state) { G.state.warnings = 0; G.state.cgpa = Math.max(5, G.state.cgpa || 0); }
    bump('money', -50);
    G.audio?.missionFail?.('shehnai');
    G.ui?.banner('wasted', "CGPA'D", why);
    armed = {}; MISSIONS.forEach(m => armed[m.id] = false);
    save();
  }
  function wanted(dt) {
    const w = G.state?.warnings || 0;
    if (w > prevWarn) warnT = 0;
    prevWarn = w;
    if (w > 0 && w < 5 && !chaser) { warnT += dt; if (warnT > 90) { warnT = 0; bump('warnings', -1); G.ui?.toast('One show-cause notice got lost in the office. Lucky.', 'good'); } }
    if ((G.state?.cgpa ?? 1) <= 0) return busted('CGPA reached zero. Even the leech left you.');
    if (w >= 5 && !chaser && !P().inside && !run?.s?.chase) {
      const q = free(P().pos.x, P().pos.z, 14);
      const npc = spawn('guard', q.x, q.z, 'chase');
      if (npc) { chaser = { npc, t: 0, away: 0 }; speak('guard', 'Five notices! Stop there, ID card dikhao!'); }
    }
    if (chaser) {
      chaser.t += dt;
      const d = P().inside ? 999 : dist(P().pos, chaser.npc.pos);
      chaser.away = d > 70 ? chaser.away + dt : 0;
      if (chaser.t > 4 && d < 1.5) return busted('Security Bhaiya caught you. Back to the hostel.');
      if (chaser.away > 10) { endChase(); if (G.state) G.state.warnings = 3; G.ui?.toast('You lost the guard. He lost interest and two notices.', 'good'); }
    }
  }

  /* ---------- random events ---------- */
  function endEvent() {
    if (!ev) return;
    ev.end?.(); ev = null;
    G.ui?.timer(null); G.ui?.mission(null); G.ui?.clearWaypoint?.(); unmk('event');
  }
  const race = (title, id, secs, text, win, lose) => {
    const p = place(id);
    mk('event', p.x, p.z, '#ff5a3c'); G.ui?.setWaypoint(p.x, p.z, p.name); G.ui?.mission(title, text);
    ev = { left: secs, tick(dt) {
      this.left -= dt; G.ui?.timer(this.left);
      const there = P().inside === id || (!P().inside && dist(P().pos, p) < 8);
      if (there) { endEvent(); win(); } else if (this.left <= 0) { endEvent(); lose(); }
    } };
  };
  const EVENTS = [
    () => {
      speak('prof_quiz', 'Dr. Surprise Kutty has appeared! Two questions, no escape.');
      const token = ev = { tick() {} };
      G.ui?.quiz({ title: 'Dr. Surprise Kutty has appeared', questions: questions(2), secs: 15 }).then(score => {
        stats.quizzes++; stats.score += Math.round(score * 2);
        bump('cgpa', (score - .5) * .5);
        G.ui?.toast(score >= .5 ? 'Survived the surprise. Kutty is visibly upset.' : 'Internal marks left the building.', score >= .5 ? 'good' : 'bad');
        if (ev === token) ev = null;
      });
    },
    () => {
      speak('prof_attendance', 'Attendance raid! LHC in ninety seconds or you are a ghost.');
      race('Attendance Raid', 'lhc', 90, 'Reach the LHC in 90 seconds.',
        () => { bump('attendance', 6); G.ui?.toast('Present! Attendance up. Soul down.', 'good'); },
        () => { bump('attendance', -7); bump('warnings', 1); G.ui?.toast('Marked absent. Even your shadow got 75%.', 'bad'); });
    },
    () => {
      speak('prof_deadline', 'Mail from me: submit by tonight. What to submit, you know.');
      race('Submit By Tonight', 'library', 150, 'Upload from the library before 11:59.',
        () => { bump('cgpa', .2); G.ui?.toast('Submitted. It was the wrong file, but submitted.', 'good'); },
        () => { bump('cgpa', -.3); bump('warnings', 1); G.ui?.toast('Missed deadline. "Network issue" rejected.', 'bad'); });
    },
    () => {
      const was = !!G.state?.rain;
      G.setRain?.(true); G.audio?.thunder?.(); G.ui?.toast('Sudden rain. Umbrella status: in the room, dry and useless.');
      ev = { left: 45, tick(dt) { if ((this.left -= dt) <= 0) endEvent(); }, end: () => G.setRain?.(was) };
    },
    () => {
      const was = !!G.state?.night;
      G.setNight?.(true); G.ui?.toast('Power cut! Generator will come after the exam.', 'bad'); speak('roomie', 'Bhai, bijli gayi. No studying today, universe decided.');
      ev = { left: 30, tick(dt) { if ((this.left -= dt) <= 0) endEvent(); }, end: () => G.setNight?.(was) };
    },
    () => {
      speak('chechi', 'Mess special today! Run before it becomes regular.');
      race('Mess Special', 'cdh1', 100, 'Reach CDH 1 before the special gets over.',
        () => { bump('caffeine', 25); bump('money', -20); bump('cgpa', .1); G.ui?.toast('One cashew found in the payasam. Historic.', 'good'); },
        () => { G.ui?.toast('Special over. Enjoy legacy sambar.'); });
    },
    () => {
      speak('monkey', 'Khee khee!');
      const loss = Math.min(G.state?.money || 0, 40);
      bump('money', -loss); bump('caffeine', -15); G.audio?.meme?.(Math.random() < .5 ? 'enna' : 'bruh', { every: 20 });
      G.ui?.toast(`A macaque stole your snack and ₹${loss}. It did not say sorry.`, 'bad');
    },
    () => {
      speak('guard', 'ID card dikhao!');
      const token = ev = { tick() {} };
      G.ui?.choice('Security Bhaiya: "ID card dikhao."', ['Show ID (the photo from a better time)', 'Say "Bhaiya, I am from here only"', 'Offer him chai']).then(i => {
        if (i === 0) { G.ui?.toast('He compares photo and face for one full minute. Passed.', 'good'); }
        else if (i === 1) { bump('warnings', 1); G.ui?.toast('"Everybody is from here only." Notice issued.', 'bad'); }
        else if ((G.state?.money || 0) >= 10) { bump('money', -10); bump('warnings', -1); G.ui?.toast('Chai accepted. One notice mysteriously disappears.', 'good'); }
        else { bump('warnings', 1); G.ui?.toast('You offered chai with no money. That is fraud.', 'bad'); }
        if (ev === token) ev = null;
      });
    }
  ];
  let lastEvent = -1;
  function randomEvent() {
    let i = Math.random() * EVENTS.length | 0;
    if (i === lastEvent) i = (i + 1) % EVENTS.length;
    lastEvent = i; stats.events++;
    EVENTS[i]();
  }

  /* ---------- free roam markers ---------- */
  let offer = null;
  function freeRoam(dt) {
    offer = null;
    if (!markersOn) {
      markersOn = true;
      for (const m of MISSIONS) if (!done.has(m.id)) { const p = ring(m); mk('m:' + m.id, p.x, p.z, m.color); }
    }
    if (!P().inside) for (const m of MISSIONS) {
      if (done.has(m.id)) continue;
      const d = dist(P().pos, ring(m));
      if (d < 3.2 && !ev && !chaser) offer = m;
    }
    if (ev) ev.tick(dt);
    else if (!chaser && !P().inside && autoT < 0 && (eventT -= dt) <= 0) { eventT = 260 + Math.random() * 160; randomEvent(); }
  }
  function targets() {
    let list = [];
    if (run) {
      const step = run.steps[run.i], s = run.s;
      if (step?.type === 'goto' || step?.type === 'enter') list = [{ ...place(step.place || run.m.at), color: '#F2A93B', letter: run.m.letter }];
      else if (step?.type === 'talk' && s?.pos && !s.started) list = [{ x: s.pos.x, z: s.pos.z, color: '#F2A93B', letter: '!' }];
      else if (step?.type === 'collect') list = s.spots.filter(q => !q.taken).map(q => ({ x: q.x, z: q.z, color: '#7fe0ff', letter: '?' }));
      else if (s?.chase?.pos) list = [{ x: s.chase.pos.x, z: s.chase.pos.z, color: '#ff4a3a', letter: '!' }];
    } else list = MISSIONS.filter(m => !done.has(m.id)).map(m => { const p = ring(m); return { x: p.x, z: p.z, color: m.color, letter: m.letter }; });
    if (chaser?.npc.pos) list.push({ x: chaser.npc.pos.x, z: chaser.npc.pos.z, color: '#ff4a3a', letter: '!' });
    scene = list;
    const key = list.map(t => `${t.letter}${t.x | 0},${t.z | 0}`).join(';');
    if (key !== targetKey) { targetKey = key; G.ui?.setTargets?.(list); }
  }

  function update(dt) {
    if (!G.player?.pos || !G.state || G.state.paused || G.ui?.busy || G.ui?.playing === false) return;
    dt = Math.min(dt || 0, .1);
    const pos = P().pos;
    if (lastPos && !P().inside) { const d = Math.hypot(pos.x - lastPos.x, pos.z - lastPos.z); if (d < 5) stats.metres += d; }
    lastPos = { x: pos.x, z: pos.z };
    if (autoT > 0 && (autoT -= dt) <= 0) { autoT = -1; if (!run) start('m1'); }
    wanted(dt);
    if (run) {
      if (run.deadline != null) {
        run.deadline -= dt; G.ui?.timer(run.deadline);
        if (run.deadline <= 0) fail('Time up. The clock does not give grace marks.');
      }
      if (run) tick(dt);
    } else freeRoam(dt);
    targets();
    if ((saveT += dt) > 15) { saveT = 0; save(); }
  }

  G.on?.('play', () => {
    autoT = -1; eventT = 240; if (G.guide?.due()) return; if (!done.has('m1') && G.hello) G.ui?.toast(G.hello()); else if (!done.has('m1')) G.ui?.toast('Free roam. Go anywhere. Stand on a gold ring and press ' + (G.isTouch ? 'the gold button' : 'E') + ' if you want a mission.');
    else G.ui?.toast('Welcome back. Your backlogs missed you.');
  });
  G.on?.('restartMission', () => {
    const id = run?.m.id || lastId;
    if (!id) return G.ui?.toast('No mission to restart. Life has no restart either.');
    if (P()?.inside) G.enter?.(null);
    const p = ring(MISSIONS.find(m => m.id === id));
    stop(); G.teleport?.(p.x, p.z, p.heading); start(id);
  });
  G.on?.('crash', e => { stats.crashes++; if ((e?.speed || 0) > 9) bump('caffeine', 5); });
  G.on?.('hitnpc', () => { if (Date.now() - lastHit < 5000) return; lastHit = Date.now(); bump('warnings', 1); G.ui?.toast('You bumped a human. A show-cause notice is born.', 'bad'); });
  G.on?.('interact', () => {
    const step = run?.steps[run.i];
    if (step?.type === 'enter' && !P().inside && dist(P().pos, place(step.place || run.m.at)) < 9) G.enter?.(step.id);
  });
  load();

  return {
    update, start, save, load,
    get offer() { return run ? null : offer; },
    get current() { return run?.m || null; },
    get scene() { return run ? scene : null; },
    list: MISSIONS.map(m => ({ id: m.id, title: m.title, at: m.at, get done() { return done.has(m.id); }, get ring() { return ring(m); } }))
  };
}
