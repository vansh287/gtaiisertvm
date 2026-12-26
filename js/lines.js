// Dialogue, names and looks for every cast member. All fictional.
export const NAMES = { vansh: 'Vansh (D-306)', punched: 'Victim',
  prof_deadline: 'Prof. Deadlineswamy',
  prof_quiz: 'Dr. Surprise Kutty',
  prof_attendance: 'Dr. Proxy Varghese',
  prof_curve: 'Prof. Relative Grading',
  prof_epsilon: 'Prof. Epsilon Pillai',
  prof_integral: 'Dr. Integral Kutty',
  prof_trivial: 'Prof. Trivial Menon',
  prof_lemma: 'Dr. Lemma Kurup',
  prof_infinity: 'Prof. Infinity Nair',
  warden: 'Warden Chettan',
  guard: 'Security Chettan',
  chechi: 'Canteen Chechi',
  senior: 'Eighth-Year Bhaiya',
  phd: 'PhD Chetta',
  topper: 'Topper Machan',
  roomie: 'Roommate Appu',
  student_m: 'Student',
  student_f: 'Student',
  auto: 'Auto Chettan',
  monkey: 'Macaque'
};

export const CAST = {
  prof_epsilon: { scale: 1 }, prof_integral: { female: true, scale: .95 }, prof_trivial: { scale: 1 }, prof_lemma: { scale: 1 }, prof_infinity: { scale: 1 },
  prof_deadline: { skin: 0x9a6a45, hair: 0x4a4644, hairStyle: 'side', top: 0x9fb8d8, topStyle: 'shirt', bottom: 0x33353d, glasses: true, lanyard: true, scale: 1.0 },
  prof_quiz: { skin: 0xb5815a, hair: 0x17110e, hairStyle: 'bun', top: 0x7a2f55, topStyle: 'saree', bottom: 0xc99a3a, glasses: true, lanyard: true, female: true, scale: 0.95 },
  prof_attendance: { skin: 0x8a5a3b, hair: 0x2a2522, hairStyle: 'short', top: 0xe7e2d2, topStyle: 'shirt', bottom: 0x4b4035, glasses: true, beard: true, lanyard: true, scale: 1.02 },
  prof_curve: { skin: 0xc08e66, hair: 0x8d8a86, hairStyle: 'curly', top: 0x586b4a, topStyle: 'kurta', bottom: 0xd8cfbb, glasses: true, beard: true, scale: 1.0 },
  warden: { skin: 0x87573a, hair: 0x15100d, hairStyle: 'short', top: 0x8c3b2e, topStyle: 'shirt', bottom: 0xd9d4c5, beard: true, scale: 1.0 },
  guard: { skin: 0x7b4f35, hair: 0x15100d, hairStyle: 'short', top: 0x7b8fb0, topStyle: 'uniform', bottom: 0x1f2740, cap: true, scale: 1.03 },
  chechi: { skin: 0xa8734e, hair: 0x120d0b, hairStyle: 'bun', top: 0x2e7d6b, topStyle: 'kurta', bottom: 0x7a3048, female: true, scale: 0.93 },
  senior: { skin: 0xa26f4a, hair: 0x17110e, hairStyle: 'long', top: 0x3a3a3e, topStyle: 'tee', bottom: 0x5b6b7c, beard: true, glasses: true, scale: 1.0 },
  phd: { skin: 0xb07c55, hair: 0x1d1612, hairStyle: 'curly', top: 0x4a6a8a, topStyle: 'labcoat', bottom: 0x3b4252, beard: true, glasses: true, lanyard: true, scale: 1.0 },
  topper: { skin: 0xc08e66, hair: 0x100c0a, hairStyle: 'side', top: 0xd9e4f0, topStyle: 'shirt', bottom: 0x2d3346, glasses: true, bag: true, lanyard: true, scale: 0.98 },
  roomie: { skin: 0x94613f, hair: 0x140f0c, hairStyle: 'curly', top: 0xe0a030, topStyle: 'tee', bottom: 0x44506a, scale: 0.99 },
  student_m: { skin: 0xa8734e, hair: 0x15100d, hairStyle: 'short', top: 0x2f5d8a, topStyle: 'tee', bottom: 0x34405c, bag: true, lanyard: true, scale: 1.0 },
  student_f: { skin: 0xb5815a, hair: 0x15100d, hairStyle: 'ponytail', top: 0xb5485d, topStyle: 'kurta', bottom: 0x2b3550, bag: true, female: true, scale: 0.94 },
  auto: { skin: 0x74472f, hair: 0x2b2624, hairStyle: 'short', top: 0xb89b5e, topStyle: 'uniform', bottom: 0x8a7a55, beard: true, scale: 0.99 },
  monkey: { skin: 0xc9967a, hair: 0x7d6a55, scale: 1.0 }
};

const M = (say, rom, en) => ({ say, rom, en, lang: 'ml-IN' });
const H = (say, rom, en) => ({ say, rom, en, lang: 'hi-IN' });

// What the subtitle shows for a line (string, or spoken object with an English caption).
// What people say when hit, bumped, run over, watching, filming or hitting back. deck() deals every line once before any comes round again.
export const REACT = {
  down: [
    M('അയ്യോ! എന്താടാ ഇത്?', 'Ayyo! Enthaada ithu?', 'Ouch! What is this, man?'),
    M('എന്റെ അസൈൻമെന്റ് പോയി!', 'Ente assignment poyi!', 'There goes my assignment!'),
    M('അമ്മേ! നക്ഷത്രം കാണുന്നു!', 'Amme! Nakshathram kaanunnu!', 'Mother! I can see stars!'),
    M('ഞാൻ ഇവിടെ കിടന്നോളാം.', 'Njan ivide kidannolaam.', 'I will just lie down here.'),
    M('ഇടി കൊള്ളാം, ടൈമിംഗ് പോരാ.', 'Idi kollaam, timing poraa.', 'Good punch. Timing needs work.'),
    M('എന്റെ ചായ! എന്റെ ചായ!', 'Ente chaaya! Ente chaaya!', 'My tea! My tea!'),
    H('अबे! ये कैंपस है या अखाड़ा?', 'Abe! Ye campus hai ya akhada?', 'Hey! Is this a campus or a wrestling pit?'),
    H('भाई, नंबर कम आए तो मुझे क्यों मार रहा है?', 'Bhai, number kam aaye toh mujhe kyun maar raha hai?', 'Bro, you got low marks, why hit me?'),
    H('मम्मी को मत बताना!', 'Mummy ko mat batana!', 'Do not tell my mother!'),
    H('थोड़ा धीरे! ईएमआई बाकी है!', 'Thoda dheere! EMI baaki hai!', 'Easy! I still have loans to pay!'),
    H('एक मिनट, मैं लेट के सोचता हूँ।', 'Ek minute, main let ke sochta hoon.', 'One minute, I think better lying down.'),
    H('दाँत गिन लूँ पहले।', 'Daant gin loon pehle.', 'Let me count my teeth first.'),
    'I am writing a mail. With everyone in CC.', 'Peer review was not supposed to be physical.', 'My backup was not backed up!', 'I felt that in my CGPA.', 'Newton called. He wants his third law back.', 'Gravity works. Experiment complete.', 'Can this count as my sports credit?', 'I am fine. The floor broke my fall.'
  ],
  hit: [
    M('ഏയ്! ഏയ്!', 'Ey! Ey!', 'Hey! Hey!'), M('പതുക്കെ!', 'Pathukke!', 'Slowly!'), M('മുഖത്ത് വേണ്ട!', 'Mukhathu venda!', 'Not the face!'), M('എന്തിനാ മോനേ?', 'Enthinaa mone?', 'But why, son?'), M('നിർത്തടാ!', 'Nirthada!', 'Stop it!'),
    H('अरे रे रे!', 'Are re re!', 'Whoa whoa whoa!'), H('चश्मा! चश्मा!', 'Chashma! Chashma!', 'My glasses! My glasses!'), H('ये क्या बदतमीज़ी है?', 'Ye kya badtameezi hai?', 'What manners are these?'), H('मज़ाक था क्या?', 'Mazaak tha kya?', 'Was that a joke?'),
    'Ow! Citation needed!', 'Not the face, I have a viva!', 'Is this about the group project?', 'Bro, use words!', 'That tickled. Slightly.', 'I have a lab at two!'
  ],
  prof: [
    M('നിന്റെ റോൾ നമ്പർ പറ!', 'Ninte roll number para!', 'Tell me your roll number!'), M('ഇതിന് മാർക്ക് ഇല്ല!', 'Ithinu mark illa!', 'No marks for this!'), M('നാളെ ഓഫീസിൽ വാ!', 'Naale officil vaa!', 'Come to my office tomorrow!'),
    H('तुम्हारा रिज़ल्ट देख लूँगा।', 'Tumhara result dekh loonga.', 'I will see your result.'), H('ये सिलेबस में नहीं था!', 'Ye syllabus mein nahi tha!', 'This was not in the syllabus!'),
    'Major revisions required!', 'I will grade this on a curve. A steep one.', 'Who approved this experiment?', 'Reviewer two sends his regards, does he?', 'That punch lacks novelty.', 'See me after class. If I can stand.'
  ],
  guard: [M('ഐഡി കാർഡ് കാണിക്ക്!', 'ID card kaanikku!', 'Show your ID card!'), M('രജിസ്റ്ററിൽ ഒപ്പിട്ടിട്ട് ഇടിക്ക്!', 'Registeril oppittittu idikku!', 'Sign the register, then hit me!'), H('गेट बंद कर दूँगा!', 'Gate band kar doonga!', 'I will close the gate!'), 'Assaulting security needs form 14B!', 'My whistle! Where is my whistle?'],
  bump: [
    M('നോക്കി നടക്ക്!', 'Nokki nadakku!', 'Watch where you walk!'), M('തിരക്കാണോ?', 'Thirakkaano?', 'In a hurry?'), M('ക്യൂ ഉണ്ട് ചേട്ടാ!', 'Queue undu chetta!', 'There is a queue, brother!'), H('देख के भाई!', 'Dekh ke bhai!', 'Look out, bro!'), H('अंधे हो क्या? लेक्चर छूट रहा है?', 'Andhe ho kya? Lecture chhoot raha hai?', 'Are you blind? Missing a lecture?'), H('मैं दीवार नहीं हूँ!', 'Main deewar nahi hoon!', 'I am not a wall!'),
    'Personal space is a fundamental constant!', 'Elastic collision! Momentum conserved!', 'Bro, brakes!', 'Sorry. Wait, why am I sorry?', 'Did you just quantum tunnel into me?', 'Mind the gap, machane!'
  ],
  ride: [
    M('സൈക്കിൾ ആണോ വിമാനം ആണോ?', 'Cycle aano vimaanam aano?', 'Is that a cycle or a plane?'), M('ബ്രേക്ക് പിടിക്കെടാ!', 'Brake pidikkedaa!', 'Hit the brakes!'), M('ഞാൻ സ്പീഡ് ബ്രേക്കർ അല്ല!', 'Njan speed breaker alla!', 'I am not a speed breaker!'), H('लाइसेंस कहाँ से मिला?', 'Licence kahaan se mila?', 'Where did you get that licence?'), H('ये फुटपाथ है, रनवे नहीं!', 'Ye footpath hai, runway nahi!', 'This is a footpath, not a runway!'), H('घंटी तो बजा देता!', 'Ghanti toh baja deta!', 'You could have rung the bell!'),
    'I have been peer-to-peer transferred!', 'Hit and run is not an elective!', 'I saw my whole transcript flash by!', 'Frictionless surface. Assumption false.', 'Ten out of ten landing. Zero out of ten driving.'
  ],
  crowd: [
    M('അടിപൊളി! ഒന്നൂടെ!', 'Adipoli! Onnoode!', 'Superb! Once more!'), M('ഇടി! ഇടി! ഇടി!', 'Idi! Idi! Idi!', 'Fight! Fight! Fight!'), M('ആരെങ്കിലും പോപ്‌കോൺ എടുത്തോ?', 'Aarenkilum popcorn edutho?', 'Did anyone bring popcorn?'), H('वीडियो बना, वीडियो बना!', 'Video bana, video bana!', 'Film it, film it!'), H('मैंने कुछ नहीं देखा।', 'Maine kuch nahi dekha.', 'I saw nothing.'), H('पैसा वसूल!', 'Paisa vasool!', 'Worth every rupee!'), H('वार्डन आ रहा है, भागो!', 'Warden aa raha hai, bhaago!', 'The warden is coming, run!'),
    'This is going on the hostel group.', 'Finally, some practical work.', 'Two hundred rupees on the short one!', 'Better than the 8:30 lecture.', 'Is this the tech fest event?', 'Attendance here is 100 percent.', 'Someone call the ethics committee!'
  ],
  film: [M('ഇത് റീൽ ആക്കും!', 'Ithu reel aakkum!', 'I am making this a reel!'), H('स्टोरी डाल दी तेरी!', 'Story daal di teri!', 'Your story is posted!'), 'Say hi to 400 followers!', 'Uploading. Wifi permitting, by Tuesday.', 'You are trending on the mess group.', 'Evidence saved in three folders.'],
  laugh: [M('ഹ ഹ! ഇത്രേ ഉള്ളോ?', 'Ha ha! Ithre ullo?', 'Ha ha! Is that all?'), H('हा हा! मच्छर ने काटा क्या?', 'Ha ha! Machhar ne kaata kya?', 'Ha ha! Did a mosquito bite me?'), 'My mess food hits harder!', 'Ha! My end-sems hurt more.', 'I survived organic chemistry. You are nothing.'],
  revenge: [M('ഇനി എന്റെ ഊഴം!', 'Ini ente oozham!', 'Now it is my turn!'), M('വാടാ! ഒന്ന് കാണട്ടെ!', 'Vaada! Onnu kaanatte!', 'Come on! Let us see!'), H('अब मेरी बारी!', 'Ab meri baari!', 'My turn now!'), H('ब्याज समेत वापस!', 'Byaaj samet waapas!', 'Returned with interest!'), 'Re-evaluation request submitted!', 'Equal and opposite reaction!', 'This one is from the whole batch!']
};
const decks = new Map();
export function deck(key, list) { let d = decks.get(key); if (!d) decks.set(key, d = { q: [], last: null }); if (!d.q.length) { d.q = [...list]; for (let i = d.q.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [d.q[i], d.q[j]] = [d.q[j], d.q[i]]; } if (d.q.length > 1 && d.q[d.q.length - 1] === d.last) d.q.unshift(d.q.pop()); } return d.last = d.q.pop(); }
export const caption = e => (typeof e === 'string' ? e : `${e.rom} — ${e.en}`);

const STUDENT_ML = [
  M('എന്തുവാടേ, രാവിലെ എട്ടരയ്ക്ക് ക്ലാസ്സോ?', 'Enthuvaade, raavile ettarakku classo?', 'Dude, a class at 8:30?'),
  M('അറ്റൻഡൻസ് പോയി മോനേ!', 'Attendance poyi mone!', 'There goes the attendance, son!'),
  M('പണി കിട്ടി മച്ചാനേ.', 'Pani kitti machaane.', 'We are in trouble, mate.'),
  M('സീൻ ഇല്ല, സപ്ലി ഉണ്ടല്ലോ.', 'Scene illa, supply undallo.', 'No worries, there is always the supplementary.'),
  M('ചായ കുടിച്ചോ?', 'Chaaya kudicho?', 'Had your tea?'),
  M('പഠിച്ചോ? ഒന്നും പഠിച്ചില്ല.', 'Padicho? Onnum padichilla.', 'Did you study? Nothing at all.'),
  M('ഇന്നും സാമ്പാർ തന്നെ!', 'Innum saambaar thanne!', 'Sambar again today!'),
  M('വൈഫൈ പിന്നെയും പോയി.', 'WiFi pinneyum poyi.', 'The wifi is gone again.'),
  M('അയ്യോ, അട്ട കടിച്ചു!', 'Ayyo, atta kadichu!', 'Oh no, a leech bit me!'),
  M('കുരങ്ങൻ എന്റെ പൊറോട്ട കൊണ്ടുപോയി.', 'Kurangan ente porotta kondupoyi.', 'A monkey took my parotta.'),
  M('ഇന്ന് ക്വിസ് ഉണ്ടോ? ദൈവമേ!', 'Innu quiz undo? Daivame!', 'Quiz today? Oh god!'),
  M('നാളെ പഠിക്കാം.', 'Naale padikkaam.', 'I will study tomorrow.'),
  M('ഉറക്കം വരുന്നു മച്ചാനേ.', 'Urakkam varunnu machaane.', 'So sleepy, mate.'),
  M('മഴ തന്നെ മഴ.', 'Mazha thanne mazha.', 'Rain, rain and more rain.'),
  M('അസൈൻമെന്റ് ഒന്ന് തരുമോ?', 'Assignment onnu tharumo?', 'Can I borrow your assignment?'),
  M('പൊളി സാനം!', 'Poli saanam!', 'Absolutely brilliant stuff!'),
  M('കയ്യിൽ പൈസ ഇല്ല.', 'Kayyil paisa illa.', 'I have no money.'),
  M('ഒന്നും മനസ്സിലായില്ല.', 'Onnum manassilaayilla.', 'I understood nothing.'),
  M('പൊന്മുടി പോയാലോ?', 'Ponmudi poyaalo?', 'Shall we go to Ponmudi?'),
  M('സബ്മിഷൻ ഇന്നാണോ? തീർന്നു.', 'Submission innaano? Theernnu.', 'Due today? I am finished.')
];
const STUDENT_HI = [
  H('भाई, अटेंडेंस लगा देना।', 'Bhai, attendance laga dena.', 'Bro, mark my attendance.'),
  H('आज फिर क्विज़?', 'Aaj phir quiz?', 'A quiz again today?'),
  H('कुछ नहीं पढ़ा यार।', 'Kuch nahi padha yaar.', 'Studied nothing, man.'),
  H('मेस का खाना, हाय राम!', 'Mess ka khaana, haaye Ram!', 'This mess food, oh no!'),
  H('वाईफाई फिर गया।', 'WiFi phir gaya.', 'There goes the wifi.'),
  H('बस एक और चाय।', 'Bas ek aur chai.', 'Just one more tea.'),
  H('नींद पूरी नहीं हुई।', 'Neend poori nahi hui.', 'Did not sleep enough.'),
  H('कल से पक्का पढ़ेंगे।', 'Kal se pakka padhenge.', 'Studying from tomorrow, for sure.'),
  H('बंदर मेरा पराठा ले गया!', 'Bandar mera paratha le gaya!', 'The monkey ran off with my paratha!'),
  H('सब मोह माया है।', 'Sab moh maaya hai.', 'It is all an illusion.')
];

export const LINES = {
  punched: [
    { say: 'അയ്യോ! എന്താടാ ഇത്?', rom: 'Ayyo! Enthaada ithu?', en: 'Ouch! What is this, man?', lang: 'ml-IN' },
    { say: 'अबे! ये लैब नहीं है, अखाड़ा है क्या?', rom: 'Abe! Ye lab nahi hai, akhada hai kya?', en: 'Hey! Is this a campus or a wrestling pit?', lang: 'hi-IN' },
    { say: 'എന്റെ അസൈൻമെന്റ് പോയി!', rom: 'Ente assignment poyi!', en: 'There goes my assignment!', lang: 'ml-IN' },
    { say: 'भाई, नंबर कम आए तो मुझे क्यों मार रहा है?', rom: 'Bhai, number kam aaye toh mujhe kyun maar raha hai?', en: 'Bro, you got low marks, why hit me?', lang: 'hi-IN' },
    'I am writing a mail. With everyone in CC.', 'Peer review was not supposed to be physical.'
  ],
  vansh: [
    { say: 'भाई पढ़ाई कल से, आज बस एक मैच', rom: 'Bhai padhai kal se, aaj bas ek match', en: 'Studies from tomorrow, bro. Just one match today.', lang: 'hi-IN' },
    { say: 'असाइनमेंट? कौन सा असाइनमेंट?', rom: 'Assignment? Kaunsa assignment?', en: 'Assignment? Which assignment?', lang: 'hi-IN' },
    { say: 'मैगी बना, फिर दुनिया बचाएंगे', rom: 'Maggi bana, phir duniya bachayenge', en: 'Make Maggi first, then we save the world.', lang: 'hi-IN' },
    { say: 'मैं सो नहीं रहा, आँखें लोड हो रही हैं', rom: 'Main so nahi raha, aankhein load ho rahi hain', en: 'I am not sleeping, my eyes are loading.', lang: 'hi-IN' },
    { say: 'अटेंडेंस पचहत्तर? मेरी तो बैटरी भी इतनी नहीं है', rom: 'Attendance pachattar? Meri toh battery bhi itni nahi hai', en: '75 percent attendance? Even my battery is not that high.', lang: 'hi-IN' },
    { say: 'तीन सौ छह में आया है, चाय पिला के जा', rom: 'Teen sau chhe mein aaya hai, chai pila ke ja', en: 'You came to 306, now buy the tea before you leave.', lang: 'hi-IN' }
  ],
  prof_epsilon: [
    M('എപ്സിലോൺ ചെറുതാണ്, നിന്റെ മാർക്കും.', 'Epsilon cheruthaanu, ninte markum.', 'Epsilon is small. So are your marks.'), M('ഡെൽറ്റ എവിടെ മോനേ?', 'Delta evide mone?', 'Where is the delta, son?'), H('हर एप्सिलॉन के लिए एक असाइनमेंट है।', 'Har epsilon ke liye ek assignment hai.', 'For every epsilon there exists an assignment.'),
    'Your attendance is arbitrarily close to zero.', 'Choose delta wisely. Choose electives more wisely.', 'You are within epsilon of failing. That is continuity.'
  ],
  prof_integral: [
    M('പ്ലസ് സി എവിടെ?', 'Plus C evide?', 'Where is the plus C?'), M('ബൈ പാർട്സ് ചെയ്യ്, കരയണ്ട.', 'By parts cheyyu, karayanda.', 'Do it by parts. Do not cry.'), H('प्लस सी भूल गए? पाँच नंबर गए।', 'Plus C bhool gaye? Paanch number gaye.', 'Forgot the plus C? There go five marks.'),
    'Integrate yourself into the front row.', 'This has no closed form. Like your excuses.', 'The area under your attendance curve is negative.'
  ],
  prof_trivial: [
    M('ഇത് ട്രിവിയൽ ആണ്. മൂന്ന് മണിക്കൂർ മതി.', 'Ithu trivial aanu. Moonnu manikkoor mathi.', 'This is trivial. Three hours will do.'), M('പ്രൂഫ് വായനക്കാരന് വിട്ടു.', 'Proof vaayanakkaaranu vittu.', 'The proof is left to the reader.'), H('ये तो बच्चों का खेल है। पीएचडी वाले बच्चों का।', 'Ye toh bachchon ka khel hai. PhD waale bachchon ka.', 'This is child\'s play. For PhD children.'),
    'Clearly. Obviously. Therefore. Any doubts? No? Good.', 'It is trivial, once you have understood it for ten years.', 'I left the proof as an exercise. It exercised me too.'
  ],
  prof_lemma: [
    M('തിയറത്തിന് മുമ്പ് പതിനേഴ് ലെമ്മ.', 'Theoremathinu munpu pathinezhu lemma.', 'Seventeen lemmas before the theorem.'), M('ചായയ്ക്ക് മുമ്പ് ഒരു ലെമ്മ കൂടി.', 'Chaayaykku munpu oru lemma koodi.', 'One more lemma before tea.'), H('लेम्मा के अंदर लेम्मा है।', 'Lemma ke andar lemma hai.', 'There is a lemma inside the lemma.'),
    'Lemma 4.2 follows from Lemma 4.3, which follows from hope.', 'A theorem is a lemma that got tenure.', 'Your ID card is a corollary. Show me the theorem.'
  ],
  prof_infinity: [
    M('ഈ ലെക്ചർ അനന്തമാണ്.', 'Ee lecture ananthamaanu.', 'This lecture is infinite.'), M('അഞ്ച് മിനിറ്റ് കൂടി. കൗണ്ടബിൾ അല്ല.', 'Anju minute koodi. Countable alla.', 'Five more minutes. Uncountable ones.'), H('मेस की लाइन अनंत है, प्रमाण खुद देख लो।', 'Mess ki line anant hai, pramaan khud dekh lo.', 'The mess queue is infinite. See the proof yourself.'),
    'Some infinities are bigger. Like my slide count.', 'The hotel has infinite rooms. The hostel has none.', 'We will finish the syllabus at infinity.'
  ],
  prof_deadline: [
    M('ഇന്ന് രാത്രി തന്നെ തരണം.', 'Innu raathri thanne tharanam.', 'Submit it tonight itself.'),
    M('സമയം കഴിഞ്ഞു മോനേ.', 'Samayam kazhinju mone.', 'Time is up, son.'),
    M('എവിടെ റിപ്പോർട്ട്?', 'Evide report?', 'Where is the report?'),
    M('നാളെ എന്നൊന്നില്ല.', 'Naale ennonnilla.', 'There is no tomorrow.'),
    M('വേഗം! വേഗം!', 'Vegam! Vegam!', 'Quick! Quick!'),
    M('ഉറക്കം പിന്നെ, സബ്മിഷൻ ആദ്യം.', 'Urakkam pinne, submission aadyam.', 'Sleep later, submit first.'),
    M('ഒരു എക്സ്റ്റൻഷനും ഇല്ല.', 'Oru extensionum illa.', 'No extension at all.'),
    M('ഇത് ചെറിയ അസൈൻമെന്റ് ആണ്.', 'Ithu cheriya assignment aanu.', 'This is a small assignment.'),
    H('आज रात तक चाहिए।', 'Aaj raat tak chahiye.', 'I need it by tonight.'),
    H('बहाना नहीं, रिपोर्ट दो।', 'Bahaana nahi, report do.', 'No excuses, give me the report.'),
    H('देर हुई तो नंबर कटेंगे।', 'Der hui to number katenge.', 'Late means marks cut.'),
    H('सोना बाद में।', 'Sona baad mein.', 'Sleep later.'),
    'Submit by tonight 11:59. I am generous, I know.',
    'The deadline is extended. From yesterday to this morning.',
    'Moodle closes at midnight. Moodle does not accept emotions.',
    'Your report says "as an AI language model". Very honest work.'
  ],
  prof_quiz: [
    M('എല്ലാവരും പേപ്പർ എടുക്കൂ!', 'Ellaavarum paper edukkoo!', 'Everyone, take out a paper!'),
    M('ഇന്ന് ഒരു ചെറിയ ക്വിസ്.', 'Innu oru cheriya quiz.', 'A small quiz today.'),
    M('പേടിക്കണ്ട, പത്ത് ചോദ്യം മാത്രം.', 'Pedikkanda, pathu chodyam maathram.', 'Relax, only ten questions.'),
    M('ബുക്ക് അടയ്ക്കൂ.', 'Book adaykkoo.', 'Close your books.'),
    M('ഇന്നലെ പഠിച്ചില്ലേ?', 'Innale padichille?', 'Did you not study yesterday?'),
    M('സർപ്രൈസ്!', 'Surprise!', 'Surprise!'),
    M('നോക്കി എഴുതരുത്.', 'Nokki ezhutharuthu.', 'No copying.'),
    H('किताब बंद करो।', 'Kitaab band karo.', 'Close the books.'),
    H('आज छोटा सा क्विज़ है।', 'Aaj chhota sa quiz hai.', 'Just a little quiz today.'),
    H('डरो मत, बस फेल होगे।', 'Daro mat, bas fail hoge.', 'Do not worry, you will only fail.'),
    H('इधर-उधर मत देखो।', 'Idhar-udhar mat dekho.', 'Stop looking around.'),
    'Good morning! Take out a sheet of paper.',
    'This is not a surprise quiz. Surprise is only for those not studying.',
    'Five questions, ten minutes, zero warning.',
    'You look relaxed. That is a problem I can solve.'
  ],
  prof_attendance: [
    M('അറ്റൻഡൻസ് എവിടെ മോനേ?', 'Attendance evide mone?', 'Where is your attendance, son?'),
    M('പ്രോക്സി ഇവിടെ നടക്കില്ല.', 'Proxy ivide nadakkilla.', 'Proxy will not work here.'),
    M('എഴുപത്തഞ്ച് ശതമാനം വേണം.', 'Ezhupathanju shathamaanam venam.', 'You need 75 percent.'),
    M('ഇന്നലെ എവിടെ ആയിരുന്നു?', 'Innale evide aayirunnu?', 'Where were you yesterday?'),
    M('ഒരാൾ, മൂന്ന് ശബ്ദം!', 'Oraal, moonnu shabdam!', 'One person, three voices!'),
    M('വൈകി വന്നാൽ ആബ്സെന്റ്.', 'Vaiki vannaal absent.', 'Come late, marked absent.'),
    M('തല എണ്ണട്ടെ.', 'Thala ennatte.', 'Let me count heads.'),
    H('प्रॉक्सी पकड़ी गई!', 'Proxy pakdi gayi!', 'Proxy caught!'),
    H('हाज़िरी कहाँ है?', 'Haaziri kahaan hai?', 'Where is the attendance?'),
    H('पचहत्तर प्रतिशत, समझे?', 'Pachhattar pratishat, samjhe?', 'Seventy-five percent, understood?'),
    H('कल कहाँ थे?', 'Kal kahaan the?', 'Where were you yesterday?'),
    'Seventy-five percent. Not seventy-four point nine.',
    'I count heads, then I count them again. Proxy detected.',
    'Your friend said "present sir" in three different voices.',
    '8:30 class is good for health. Yours, not mine.'
  ],
  prof_curve: [
    M('നിന്റെ മാർക്ക് അല്ല, ക്ലാസ്സിന്റെ മാർക്ക് നോക്ക്.', 'Ninte mark alla, classinte mark nokku.', 'Do not see your marks, see the class.'),
    M('ആവറേജ് കൂടിപ്പോയി.', 'Average koodippoyi.', 'The average went too high.'),
    M('ഗ്രേഡ് വരും, സമയമാകുമ്പോൾ.', 'Grade varum, samayamaakumbol.', 'Grades will come, in due time.'),
    M('ആരെങ്കിലും താഴെ വേണ്ടേ?', 'Aarenkilum thaazhe vende?', 'Someone has to be at the bottom.'),
    M('ടോപ്പർ പണി തന്നു.', 'Topper pani thannu.', 'The topper has ruined it for you.'),
    M('മാർക്ക് ഒരു മായയാണ്.', 'Mark oru maayayaanu.', 'Marks are an illusion.'),
    M('ഇത്തവണ പേപ്പർ എളുപ്പമായിരുന്നു. കഷ്ടം.', 'Ithavana paper eluppamaayirunnu. Kashtam.', 'Easy paper this time. Too bad.'),
    H('सब रिलेटिव है बेटा।', 'Sab relative hai beta.', 'Everything is relative, child.'),
    H('औसत बहुत ऊपर गया।', 'Ausat bahut oopar gaya.', 'The average shot up.'),
    H('नंबर नहीं, रैंक देखो।', 'Number nahi, rank dekho.', 'Look at rank, not marks.'),
    H('किसी को तो नीचे रहना है।', 'Kisi ko to neeche rehna hai.', 'Someone must stay below.'),
    'Do not worry about marks. Worry about everyone else\'s marks.',
    'You scored 92. Class average is 93. Condolences.',
    'You scored 11. Class average is 7. Congratulations, A grade.',
    'I do not give grades. The distribution gives grades.'
  ],
  warden: [
    M('ആരാടാ അവിടെ?', 'Aaraada avide?', 'Who is over there?'),
    M('ലൈറ്റ് ഓഫ് ചെയ്ത് ഉറങ്ങ്.', 'Light off cheythu urangu.', 'Lights off and sleep.'),
    M('ഇൻഡക്ഷൻ സ്റ്റൗ ഇങ്ങ് താ.', 'Induction stove ingu thaa.', 'Hand over that induction stove.'),
    M('തുണി ഇവിടെ ഇടരുത്.', 'Thuni ivide idaruthu.', 'Do not hang clothes here.'),
    M('ചോർച്ച അല്ല, മഴവെള്ള സംഭരണം.', 'Chorcha alla, mazhavella sambharanam.', 'Not a leak, rainwater harvesting.'),
    M('പരാതി എഴുതി തരൂ, നോക്കാം.', 'Paraathi ezhuthi tharoo, nokkaam.', 'Give it in writing, we will see.'),
    M('ഗേറ്റ് അടയ്ക്കാറായി.', 'Gate adaykkaaraayi.', 'The gate is about to close.'),
    M('ബഹളം വെക്കരുത്.', 'Bahalam vekkaruthu.', 'Do not make noise.'),
    M('ചൂടുവെള്ളം? നാളെ നോക്കാം.', 'Chooduvellam? Naale nokkaam.', 'Hot water? Let us see tomorrow.'),
    M('ജനൽ തുറന്നിട്ടാൽ കുരങ്ങൻ വരും.', 'Janal thurannittaal kurangan varum.', 'Leave the window open, monkey comes.'),
    H('इतनी रात को कहाँ?', 'Itni raat ko kahaan?', 'Where to, this late at night?'),
    H('शोर मत करो।', 'Shor mat karo.', 'No noise.'),
    'Night roll call! Put your face where I can see it.',
    'Who is drying clothes in the corridor? It will dry in 2029.',
    'Induction stove? What induction stove? Give it here.'
  ],
  guard: [
    M('ഐഡി കാർഡ് എവിടെ?', 'ID card evide?', 'Where is your ID card?'),
    M('രജിസ്റ്ററിൽ എഴുതൂ.', 'Registeril ezhuthoo.', 'Write in the register.'),
    M('എവിടെ പോകുന്നു ഈ സമയത്ത്?', 'Evide pokunnu ee samayathu?', 'Where are you going at this hour?'),
    M('ഹെൽമെറ്റ് ഇല്ലേ?', 'Helmet ille?', 'No helmet?'),
    M('പതുക്കെ പോ മോനേ.', 'Pathukke po mone.', 'Drive slowly, son.'),
    M('ബസ് പോയി, ഇനി നടന്നോ.', 'Bus poyi, ini nadanno.', 'Bus has gone, now walk.'),
    M('പാഴ്സൽ വന്നിട്ടുണ്ട്.', 'Parcel vannittundu.', 'A parcel has come for you.'),
    M('ചായ കുടിച്ചോ?', 'Chaaya kudicho?', 'Had your tea?'),
    M('കുട എടുത്തോ? മഴ വരും.', 'Kuda edutho? Mazha varum.', 'Took an umbrella? It will rain.'),
    M('ഇത് നീ തന്നെയാണോ ഫോട്ടോയിൽ?', 'Ithu nee thanneyaano photoyil?', 'Is that really you in the photo?'),
    H('आईडी कार्ड दिखाओ।', 'ID card dikhao.', 'Show your ID card.'),
    H('रजिस्टर में लिखो।', 'Register mein likho.', 'Write it in the register.'),
    'ID card, ID card. Face is not enough.',
    'Entry register. Name, roll number, reason for existence.',
    'Coming back at this hour? Studying at the thattukada, is it?'
  ],
  chechi: [
    M('ചായ കുടിച്ചോ മോനേ?', 'Chaaya kudicho mone?', 'Had your tea, son?'),
    M('പഫ്സ് തീർന്നു!', 'Puffs theernnu!', 'Puffs are over!'),
    M('വല്ലതും കഴിക്ക്.', 'Vallathum kazhikku.', 'Eat something.'),
    M('ചില്ലറ ഇല്ല, മിഠായി എടുത്തോ.', 'Chillara illa, mittaayi edutho.', 'No change, take a toffee.'),
    M('പൊറോട്ട ചൂടോടെ ഉണ്ട്.', 'Porotta choodode undu.', 'Parotta is hot and ready.'),
    M('കടം കുറെ ആയി കേട്ടോ.', 'Kadam kure aayi ketto.', 'Your tab is getting long, okay.'),
    M('കുരങ്ങൻ സമൂസ കൊണ്ടുപോയി.', 'Kurangan samoosa kondupoyi.', 'The monkey took the samosa.'),
    M('ഊണ് റെഡി.', 'Oonu ready.', 'Lunch is ready.'),
    M('കണ്ടാലറിയാം, ഉറങ്ങിയിട്ടില്ല.', 'Kandaalariyaam, urangiyittilla.', 'I can tell you have not slept.'),
    M('ഒരു പഴംപൊരി എടുക്കട്ടെ?', 'Oru pazhampori edukkatte?', 'Shall I give you a banana fry?'),
    H('खाना खाया बेटा?', 'Khaana khaaya beta?', 'Have you eaten, child?'),
    H('चाय गरम है।', 'Chai garam hai.', 'The tea is hot.'),
    'One chai? Credit account is already longer than your report.',
    'Mone, eat something. CGPA can wait, stomach cannot.',
    'Puffs are over. Come before the 10:30 class, not after.'
  ],
  senior: [
    M('ഞാനും പണ്ട് പഠിക്കുമായിരുന്നു.', 'Njaanum pandu padikkumaayirunnu.', 'I too used to study, once.'),
    M('സീൻ ഇല്ല മോനേ.', 'Scene illa mone.', 'No worries, kid.'),
    M('അട്ട ഉണ്ട്, ഉപ്പ് എടുത്തോ.', 'Atta undu, uppu edutho.', 'Leeches about, carry salt.'),
    H('भाई, आठ साल हो गए।', 'Bhai, aath saal ho gaye.', 'Bro, it has been eight years.'),
    H('टेंशन मत ले, बैक लगने दे।', 'Tension mat le, back lagne de.', 'Do not stress, let the backlog come.'),
    H('पुराने पेपर पढ़ लो, बस।', 'Purane paper padh lo, bas.', 'Just read old papers.'),
    H('हम भी कभी टॉपर थे।', 'Hum bhi kabhi topper the.', 'Once even I was a topper.'),
    H('अटेंडेंस एक कला है बेटा।', 'Attendance ek kala hai beta.', 'Attendance is an art, kid.'),
    H('सो जा, बाद में मौका नहीं मिलेगा।', 'So ja, baad mein mauka nahi milega.', 'Sleep now, no chance later.'),
    H('डिग्री आएगी, जब आएगी।', 'Degree aayegi, jab aayegi.', 'The degree will come when it comes.'),
    H('वो इलेक्टिव मत लेना।', 'Wo elective mat lena.', 'Do not take that elective.'),
    H('चाय पिला, ज्ञान दूँगा।', 'Chai pila, gyaan doonga.', 'Buy me tea, I will share wisdom.'),
    'I was also sincere once. Then came second semester.',
    'Bro, eight years. The monkeys ask me for directions.',
    'Don\'t take that elective. I took it. Twice.'
  ],
  phd: [
    M('സ്റ്റൈപ്പൻഡ് വന്നിട്ടില്ല.', 'Stipend vannittilla.', 'The stipend has not come.'),
    M('ഗൈഡ് പിന്നെയും പണി തന്നു.', 'Guide pinneyum pani thannu.', 'My guide gave me work again.'),
    M('ഏഴ് വർഷമായി മോനേ.', 'Ezhu varshamaayi mone.', 'Seven years now, kid.'),
    M('എക്സ്പിരിമെന്റ് പൊളിഞ്ഞു.', 'Experiment polinju.', 'The experiment flopped.'),
    M('ഒരു ചായ വാങ്ങി തരുമോ?', 'Oru chaaya vaangi tharumo?', 'Will you buy me a tea?'),
    M('തീസിസ് എന്ന് കേൾക്കരുത്.', 'Thesis ennu kelkkaruthu.', 'Do not say the word thesis.'),
    M('ഇന്നും ലാബിൽ തന്നെ ഉറക്കം.', 'Innum labil thanne urakkam.', 'Sleeping in the lab again.'),
    H('स्टाइपेंड कब आएगा?', 'Stipend kab aayega?', 'When will the stipend come?'),
    H('गाइड ने फिर बोला, ठीक करो।', 'Guide ne phir bola, theek karo.', 'Guide said fix it, again.'),
    H('सातवाँ साल चल रहा है।', 'Saatvaan saal chal raha hai.', 'Year seven is running.'),
    H('एक चाय पिला दो।', 'Ek chai pila do.', 'Buy me one tea.'),
    'Stipend has not come. I am photosynthesising.',
    'My guide replied! It says "pls fix".',
    'Fix what? Nobody knows. I have fixed everything twice.',
    'The reaction works only when nobody is watching.'
  ],
  topper: [
    M('ഞാൻ ഒന്നും പഠിച്ചില്ല, സത്യം.', 'Njaan onnum padichilla, sathyam.', 'I studied nothing, honest.'),
    M('അയ്യോ, അര മാർക്ക് പോയി!', 'Ayyo, ara mark poyi!', 'Oh no, I lost half a mark!'),
    M('സർ, അസൈൻമെന്റ് മറന്നോ?', 'Sir, assignment maranno?', 'Sir, did you forget the assignment?'),
    M('ഒരു എക്സ്ട്രാ ഷീറ്റ് തരുമോ?', 'Oru extra sheet tharumo?', 'Can I get an extra sheet?'),
    M('എന്റെ നോട്ട്സ് തരില്ല.', 'Ente notes tharilla.', 'I am not sharing my notes.'),
    M('ലൈബ്രറിയിൽ പോകാം.', 'Libraryil pokaam.', 'Let us go to the library.'),
    M('ഇത്തവണ തോൽക്കും ഉറപ്പാ.', 'Ithavana tholkkum urappaa.', 'I will definitely fail this time.'),
    H('मैंने कुछ नहीं पढ़ा, सच्ची।', 'Maine kuch nahi padha, sachchi.', 'I studied nothing, really.'),
    H('आधा नंबर कट गया!', 'Aadha number kat gaya!', 'Half a mark gone!'),
    H('सर, होमवर्क भूल गए आप।', 'Sir, homework bhool gaye aap.', 'Sir, you forgot the homework.'),
    H('एक एक्स्ट्रा शीट देना।', 'Ek extra sheet dena.', 'One extra sheet, please.'),
    'Bro did you study? Nothing bro. (Has 40 pages of notes.)',
    'I only revised thrice. I am so dead.',
    'Paper was tough, no? I lost half a mark.',
    'Sir, you forgot to collect the assignment.'
  ],
  roomie: [
    M('എടാ, നിന്റെ ചാർജർ എടുത്തു.', 'Eda, ninte charger eduthu.', 'Hey, I took your charger.'),
    M('എന്റെ അറ്റൻഡൻസ് ഇട്ടോ?', 'Ente attendance itto?', 'Did you mark my attendance?'),
    M('അഞ്ച് മിനിറ്റ് കൂടി ഉറങ്ങട്ടെ.', 'Anju minute koodi urangatte.', 'Let me sleep five more minutes.'),
    M('രാത്രി തട്ടുകട പോകാം.', 'Raathri thattukada pokaam.', 'Night trip to the food stall?'),
    M('നിന്റെ ഷർട്ട് അടിപൊളി. ഞാൻ ഇട്ടു.', 'Ninte shirt adipoli. Njaan ittu.', 'Great shirt. I am wearing it.'),
    M('ഷൂവിൽ അട്ട ഉണ്ട്!', 'Shooil atta undu!', 'There is a leech in the shoe!'),
    M('പത്ത് രൂപ ഉണ്ടോ?', 'Pathu roopa undo?', 'Got ten rupees?'),
    M('ഒരു എപ്പിസോഡ് കൂടി.', 'Oru episode koodi.', 'One more episode.'),
    H('भाई, तेरा चार्जर ले लिया।', 'Bhai, tera charger le liya.', 'Bro, I took your charger.'),
    H('पाँच मिनट और सोने दे।', 'Paanch minute aur sone de.', 'Five more minutes of sleep.'),
    H('मेरी हाज़िरी लगाई?', 'Meri haaziri lagaayi?', 'Did you mark me present?'),
    H('चल, मैगी खाते हैं।', 'Chal, Maggi khaate hain.', 'Come, let us eat Maggi.'),
    'Machane, wake me up five minutes after the class starts.',
    'I borrowed your charger. And your bucket. And your shirt.',
    'Did you mark my attendance? Please say yes.',
    'Wifi works if you hang from the window like this.'
  ],
  student_m: [
    ...STUDENT_ML,
    ...STUDENT_HI,
    'Bro, 8:30 lecture is a human rights issue.',
    'I am at 75.01 percent. Living on the edge.',
    'Slides will be uploaded on Moodle. Which year, not specified.',
    'Viva went well. I told them my name correctly.',
    'Lab record signature illa. Sir is on leave till the deadline.',
    'A leech has better attendance than me.',
    'These LHC steps are our only gym membership.',
    'Hostel wifi is like my ex. One bar and no response.',
    'Mess sambar today: 99 percent water, 1 percent rumour.',
    'Ponmudi plan made. Ponmudi plan cancelled. Tradition.'
  ],
  student_f: [
    ...STUDENT_ML,
    ...STUDENT_HI,
    'I made notes. Now 30 people are my best friend.',
    '8:30 class in monsoon. I swam here.',
    'Attendance 75 percent is my only long-term relationship.',
    'Sir will upload it on Moodle. Sir will not upload it on Moodle.',
    'In viva I forgot my own project title.',
    'My lab record is waiting for a signature since the dinosaurs.',
    'Leech check! Ankles first, gossip later.',
    'By the time I climb to LHC, the lecture is history.',
    'Wifi only works in that one corner. There is a queue.',
    'Sambar again. I can taste the continuity.'
  ],
  auto: [
    M('എങ്ങോട്ടാ സാറേ?', 'Engottaa saare?', 'Where to, sir?'),
    M('മീറ്റർ കേടാ.', 'Meter kedaa.', 'The meter is broken.'),
    M('ചില്ലറ ഉണ്ടോ?', 'Chillara undo?', 'Got any change?'),
    M('കേറിക്കോ, പിടിച്ചിരുന്നോ.', 'Keriko, pidichirunno.', 'Hop in and hold tight.'),
    M('മഴ ആണ്, ഇരുപത് രൂപ കൂടുതൽ.', 'Mazha aanu, irupathu roopa kooduthal.', 'It is raining, twenty extra.'),
    M('റോഡ് ഇല്ല, ഷോർട്ട്കട്ട് ഉണ്ട്.', 'Road illa, shortcut undu.', 'No road, but there is a shortcut.'),
    M('അഞ്ച് മിനിറ്റ് എന്ന് പറഞ്ഞിട്ട്!', 'Anju minute ennu paranjittu!', 'You said five minutes!'),
    M('രാത്രി ഡബിൾ ചാർജ്.', 'Raathri double charge.', 'Double fare at night.'),
    M('ബസ് ഇനി വരില്ല മോനേ.', 'Bus ini varilla mone.', 'No more buses, son.'),
    M('പൊറോട്ട തിന്നിട്ട് പോകാം.', 'Porotta thinnittu pokaam.', 'Parotta first, then we go.'),
    H('कहाँ जाना है?', 'Kahaan jaana hai?', 'Where to?'),
    H('छुट्टा है क्या?', 'Chhutta hai kya?', 'Got change?'),
    'Meter? Ha ha. Good joke, saare.',
    'Station side? Return charge extra. Feelings extra.',
    'Sit tight. Ghat road, I drive by memory.'
  ],
  monkey: [
    M('ക്ർർ! ആ പൊറോട്ട എന്റെയാ.', 'Krr! Aa porotta enteyaa.', 'Krr! That parotta is mine.'),
    M('കീ കീ! പഴം താ.', 'Kee kee! Pazham thaa.', 'Kee kee! Give banana.'),
    M('ഊക്! ജനൽ തുറന്നു തന്നതിന് നന്ദി.', 'Ook! Janal thurannu thannathinu nandi.', 'Ook! Thanks for leaving the window open.'),
    M('ഹൂ! ബാഗിൽ എന്താ?', 'Hoo! Bagil enthaa?', 'Hoo! What is in the bag?'),
    M('ഈക്! എനിക്ക് അറ്റൻഡൻസ് വേണ്ട.', 'Eek! Enikku attendance venda.', 'Eek! I need no attendance.'),
    M('ഗ്ർർ! മെസ്സ് ഫുഡ് വേണ്ട.', 'Grr! Mess food venda.', 'Grr! No mess food for me.'),
    M('ക്രീ! ഈ സൈക്കിൾ എന്റെയാ.', 'Kree! Ee cycle enteyaa.', 'Kree! This cycle is mine.'),
    H('खीं खीं! केला निकालो।', 'Kheen kheen! Kela nikaalo.', 'Kheen! Hand over the banana.'),
    H('ऊक! ये समोसा मेरा है।', 'Ook! Ye samosa mera hai.', 'Ook! This samosa is mine.'),
    H('हू! अपना बैग दिखाओ।', 'Hoo! Apna bag dikhao.', 'Hoo! Show me your bag.'),
    'Khrrr! (Translation: that parotta is mine now.)',
    'Ook. (Your window was open. That is consent.)',
    '*stares at your snack with full tenure*',
    'Kee kee! (75 percent attendance? I have 100.)'
  ]
};
