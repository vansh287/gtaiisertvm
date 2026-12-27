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
  warden: 'Warden Ji',
  guard: 'Security Bhaiya',
  chechi: 'Canteen Didi',
  senior: 'Eighth-Year Bhaiya',
  phd: 'PhD Didi',
  topper: 'Topper Ji',
  roomie: 'Roommate Appu',
  student_m: 'Student',
  student_f: 'Student',
  auto: 'Auto Bhaiya',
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

const H = (say, rom, en) => ({ say, rom, en, lang: 'hi-IN' });

// What the subtitle shows for a line (string, or spoken Hindi with an English caption).
// What people say when hit, bumped, run over, watching, filming or hitting back. deck() deals every line once before any comes round again.
export const REACT = {
  block: [
    H('पकड़ लिया!', 'Pakad liya!', 'Caught it!'),
    H('इतना धीरे?', 'Itna dheere?', 'That slow?'),
    H('ये वाला सिलेबस में था!', 'Ye waala syllabus mein tha!', 'This one was in the syllabus!'),
    'Blocked. Like my scholarship.', 'I saw that one coming since orientation.'
  ],
  taunt: [
    H('आजा मैदान में!', 'Aaja maidaan mein!', 'Come into the ring!'),
    H('डर गया क्या?', 'Darr gaya kya?', 'Scared, are you?'),
    H('एक और, मुफ्त में!', 'Ek aur, muft mein!', 'One more, free of charge!'),
    H('अब लैब नहीं, रिंग है ये!', 'Ab lab nahi, ring hai ye!', 'This is a ring now, not a lab!'),
    H('हाथ हैं या नूडल्स?', 'Haath hain ya noodles?', 'Are those arms or noodles?'),
    'Your stance has no control group.', 'Come on. I skipped gym but I read about it.'
  ],
  win: [
    H('हो गया? घर जा।', 'Ho gaya? Ghar ja.', 'Done? Go home.'),
    H('आज के लिए इतना काफी है।', 'Aaj ke liye itna kaafi hai.', 'That is enough for today.'),
    H('सप्लीमेंट्री में मिलते हैं!', 'Supplementary mein milte hain!', 'See you in the supplementary!'),
    'Result declared: absent and defeated.', 'Please collect your dignity from the lost and found.'
  ],
  giveup: [
    H('बस भाई, हार गया मैं!', 'Bas bhai, haar gaya main!', 'Enough, bro. I lost!'),
    H('माफ कर दो, लैब जाना है!', 'Maaf kar do, lab jaana hai!', 'Forgive me, I have a lab to attend!'),
    H('तू जीता, चाय मेरी तरफ से।', 'Tu jeeta, chai meri taraf se.', 'You win. Tea is on me.'),
    'I withdraw this submission.', 'Fine. You win. Update the leaderboard.'
  ],
  join: [
    H('मेरे दोस्त को हाथ लगाया?', 'Mere dost ko haath lagaya?', 'You touched my friend?'),
    H('रुक, मैं भी आया!', 'Ruk, main bhi aaya!', 'Wait, I am coming too!'),
    'Group project! Everyone contributes!'
  ],
  down: [
    H('हाय! तारे दिख रहे हैं!', 'Haaye! Taare dikh rahe hain!', 'Ouch! I can see stars!'),
    H('मेरा असाइनमेंट गया!', 'Mera assignment gaya!', 'There goes my assignment!'),
    H('मैं यहीं लेटा रहूँगा।', 'Main yahin leta rahunga.', 'I will just lie down here.'),
    H('मेरी चाय! मेरी चाय!', 'Meri chai! Meri chai!', 'My tea! My tea!'),
    H('अबे! ये कैंपस है या अखाड़ा?', 'Abe! Ye campus hai ya akhada?', 'Hey! Is this a campus or a wrestling pit?'),
    H('भाई, नंबर कम आए तो मुझे क्यों मार रहा है?', 'Bhai, number kam aaye toh mujhe kyun maar raha hai?', 'Bro, you got low marks, why hit me?'),
    H('मम्मी को मत बताना!', 'Mummy ko mat batana!', 'Do not tell my mother!'),
    H('थोड़ा धीरे! ईएमआई बाकी है!', 'Thoda dheere! EMI baaki hai!', 'Easy! I still have loans to pay!'),
    H('एक मिनट, मैं लेट के सोचता हूँ।', 'Ek minute, main let ke sochta hoon.', 'One minute, I think better lying down.'),
    H('दाँत गिन लूँ पहले।', 'Daant gin loon pehle.', 'Let me count my teeth first.'),
    'I am writing a mail. With everyone in CC.', 'Peer review was not supposed to be physical.', 'My backup was not backed up!', 'I felt that in my CGPA.', 'Newton called. He wants his third law back.', 'Gravity works. Experiment complete.', 'Can this count as my sports credit?', 'I am fine. The floor broke my fall.'
  ],
  hit: [
    H('धीरे भाई!', 'Dheere bhai!', 'Easy, bro!'),
    H('मुँह पे नहीं!', 'Muh pe nahi!', 'Not the face!'),
    H('रुक जा!', 'Ruk ja!', 'Stop it!'),
    H('अरे रे रे!', 'Are re re!', 'Whoa whoa whoa!'), H('चश्मा! चश्मा!', 'Chashma! Chashma!', 'My glasses! My glasses!'), H('ये क्या बदतमीज़ी है?', 'Ye kya badtameezi hai?', 'What manners are these?'), H('मज़ाक था क्या?', 'Mazaak tha kya?', 'Was that a joke?'),
    'Ow! Citation needed!', 'Not the face, I have a viva!', 'Is this about the group project?', 'Bro, use words!', 'That tickled. Slightly.', 'I have a lab at two!'
  ],
  prof: [
    H('रोल नंबर बताओ!', 'Roll number batao!', 'Tell me your roll number!'),
    H('इसके नंबर नहीं मिलेंगे!', 'Iske number nahi milenge!', 'No marks for this!'),
    H('कल मेरे ऑफिस में आना!', 'Kal mere office mein aana!', 'Come to my office tomorrow!'),
    H('तुम्हारा रिज़ल्ट देख लूँगा।', 'Tumhara result dekh loonga.', 'I will see your result.'), H('ये सिलेबस में नहीं था!', 'Ye syllabus mein nahi tha!', 'This was not in the syllabus!'),
    'Major revisions required!', 'I will grade this on a curve. A steep one.', 'Who approved this experiment?', 'Reviewer two sends his regards, does he?', 'That punch lacks novelty.', 'See me after class. If I can stand.'
  ],
  guard: [H('गेट बंद कर दूँगा!', 'Gate band kar doonga!', 'I will close the gate!'), 'Assaulting security needs form 14B!', 'My whistle! Where is my whistle?'],
  bump: [
    H('लाइन लगी है भाई!', 'Line lagi hai bhai!', 'There is a queue, brother!'),
H('देख के भाई!', 'Dekh ke bhai!', 'Look out, bro!'), H('अंधे हो क्या? लेक्चर छूट रहा है?', 'Andhe ho kya? Lecture chhoot raha hai?', 'Are you blind? Missing a lecture?'), H('मैं दीवार नहीं हूँ!', 'Main deewar nahi hoon!', 'I am not a wall!'),
    'Personal space is a fundamental constant!', 'Elastic collision! Momentum conserved!', 'Bro, brakes!', 'Sorry. Wait, why am I sorry?', 'Did you just quantum tunnel into me?', 'Mind the gap, bhai!'
  ],
  ride: [
    H('साइकिल है या हवाई जहाज़?', 'Cycle hai ya hawai jahaaz?', 'Is that a cycle or an aeroplane?'),
    H('ब्रेक मार!', 'Brake maar!', 'Hit the brakes!'),
H('लाइसेंस कहाँ से मिला?', 'Licence kahaan se mila?', 'Where did you get that licence?'), H('ये फुटपाथ है, रनवे नहीं!', 'Ye footpath hai, runway nahi!', 'This is a footpath, not a runway!'), H('घंटी तो बजा देता!', 'Ghanti toh baja deta!', 'You could have rung the bell!'),
    'I have been peer-to-peer transferred!', 'Hit and run is not an elective!', 'I saw my whole transcript flash by!', 'Frictionless surface. Assumption false.', 'Ten out of ten landing. Zero out of ten driving.'
  ],
  crowd: [
    H('मस्त! एक और!', 'Mast! Ek aur!', 'Superb! One more!'),
    H('मारो! मारो! मारो!', 'Maaro! Maaro! Maaro!', 'Fight! Fight! Fight!'),
    H('कोई पॉपकॉर्न लाया क्या?', 'Koi popcorn laaya kya?', 'Did anyone bring popcorn?'),
H('वीडियो बना, वीडियो बना!', 'Video bana, video bana!', 'Film it, film it!'), H('मैंने कुछ नहीं देखा।', 'Maine kuch nahi dekha.', 'I saw nothing.'), H('पैसा वसूल!', 'Paisa vasool!', 'Worth every rupee!'), H('वार्डन आ रहा है, भागो!', 'Warden aa raha hai, bhaago!', 'The warden is coming, run!'),
    'This is going on the hostel group.', 'Finally, some practical work.', 'Two hundred rupees on the short one!', 'Better than the 8:30 lecture.', 'Is this the tech fest event?', 'Attendance here is 100 percent.', 'Someone call the ethics committee!'
  ],
  film: [
    H('इसकी रील बनेगी!', 'Iski reel banegi!', 'This is becoming a reel!'),
H('स्टोरी डाल दी तेरी!', 'Story daal di teri!', 'Your story is posted!'), 'Say hi to 400 followers!', 'Uploading. Wifi permitting, by Tuesday.', 'You are trending on the mess group.', 'Evidence saved in three folders.'],
  laugh: [
    H('बस इतना ही?', 'Bas itna hi?', 'Is that all?'),
H('हा हा! मच्छर ने काटा क्या?', 'Ha ha! Machhar ne kaata kya?', 'Ha ha! Did a mosquito bite me?'), 'My mess food hits harder!', 'Ha! My end-sems hurt more.', 'I survived organic chemistry. You are nothing.'],
  revenge: [
    H('आ जा, दिखाता हूँ!', 'Aa ja, dikhaata hoon!', 'Come on, I will show you!'),
    H('मेस का खाना खाया है, डरता नहीं!', 'Mess ka khaana khaaya hai, darta nahi!', 'I eat mess food. I fear nothing!'),
H('अब मेरी बारी!', 'Ab meri baari!', 'My turn now!'), H('ब्याज समेत वापस!', 'Byaaj samet waapas!', 'Returned with interest!'), 'Re-evaluation request submitted!', 'Equal and opposite reaction!', 'This one is from the whole batch!']
};
const decks = new Map();
export function deck(key, list) { let d = decks.get(key); if (!d) decks.set(key, d = { q: [], last: null }); if (!d.q.length) { d.q = [...list]; for (let i = d.q.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [d.q[i], d.q[j]] = [d.q[j], d.q[i]]; } if (d.q.length > 1 && d.q[d.q.length - 1] === d.last) d.q.unshift(d.q.pop()); } return d.last = d.q.pop(); }
export const caption = e => (typeof e === 'string' ? e : `${e.rom} — ${e.en}`);

const STUDENT_HI = [
  H('साढ़े आठ बजे क्लास? इंसानियत कहाँ है?', 'Saadhe aath baje class? Insaaniyat kahaan hai?', 'Class at 8:30? Where is humanity?'),
  H('जोंक ने काट लिया यार!', 'Jonk ne kaat liya yaar!', 'A leech bit me, man!'),
  H('आज फिर सांभर!', 'Aaj phir sambar!', 'Sambar again today!'),
  H('कुछ समझ नहीं आया।', 'Kuch samajh nahi aaya.', 'I understood nothing.'),
  H('असाइनमेंट दे ना, बस देखूँगा।', 'Assignment de na, bas dekhunga.', 'Give me your assignment. I will only look.'),
  H('बारिश, बारिश और बारिश।', 'Baarish, baarish aur baarish.', 'Rain, rain and more rain.'),
  H('पोनमुडी चलें क्या?', 'Ponmudi chalein kya?', 'Shall we go to Ponmudi?'),
  H('सबमिशन आज है? गए काम से।', 'Submission aaj hai? Gaye kaam se.', 'Due today? We are finished.'),
  H('जेब में पैसे नहीं, दिल में बैक है।', 'Jeb mein paise nahi, dil mein back hai.', 'No money in my pocket, a backlog in my heart.'),
  H('चाय पी ली?', 'Chai pi li?', 'Had your tea?'),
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
    { say: 'अबे! ये लैब नहीं है, अखाड़ा है क्या?', rom: 'Abe! Ye lab nahi hai, akhada hai kya?', en: 'Hey! Is this a campus or a wrestling pit?', lang: 'hi-IN' },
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
    H('एप्सिलॉन छोटा है, तुम्हारे नंबर उससे भी छोटे।', 'Epsilon chhota hai, tumhare number usse bhi chhote.', 'Epsilon is small. Your marks are smaller.'),
    H('डेल्टा कहाँ है बेटा?', 'Delta kahaan hai beta?', 'Where is the delta, child?'),
H('हर एप्सिलॉन के लिए एक असाइनमेंट है।', 'Har epsilon ke liye ek assignment hai.', 'For every epsilon there exists an assignment.'),
    'Your attendance is arbitrarily close to zero.', 'Choose delta wisely. Choose electives more wisely.', 'You are within epsilon of failing. That is continuity.'
  ],
  prof_integral: [
    H('बाय पार्ट्स करो, रोना नहीं।', 'By parts karo, rona nahi.', 'Do it by parts. No crying.'),
    H('लिमिट भूल गए? अपनी लिमिट में रहो।', 'Limit bhool gaye? Apni limit mein raho.', 'Forgot the limits? Stay within yours.'),
H('प्लस सी भूल गए? पाँच नंबर गए।', 'Plus C bhool gaye? Paanch number gaye.', 'Forgot the plus C? There go five marks.'),
    'Integrate yourself into the front row.', 'This has no closed form. Like your excuses.', 'The area under your attendance curve is negative.'
  ],
  prof_trivial: [
    H('ये तो ट्रिवियल है। बस तीन घंटे।', 'Ye toh trivial hai. Bas teen ghante.', 'This is trivial. Only three hours.'),
    H('प्रूफ घर से करके लाना।', 'Proof ghar se karke laana.', 'Bring the proof from home.'),
H('ये तो बच्चों का खेल है। पीएचडी वाले बच्चों का।', 'Ye toh bachchon ka khel hai. PhD waale bachchon ka.', 'This is child\'s play. For PhD children.'),
    'Clearly. Obviously. Therefore. Any doubts? No? Good.', 'It is trivial, once you have understood it for ten years.', 'I left the proof as an exercise. It exercised me too.'
  ],
  prof_lemma: [
    H('थ्योरम से पहले सत्रह लेम्मा।', 'Theorem se pehle satrah lemma.', 'Seventeen lemmas before the theorem.'),
    H('चाय से पहले एक लेम्मा और।', 'Chai se pehle ek lemma aur.', 'One more lemma before tea.'),
H('लेम्मा के अंदर लेम्मा है।', 'Lemma ke andar lemma hai.', 'There is a lemma inside the lemma.'),
    'Lemma 4.2 follows from Lemma 4.3, which follows from hope.', 'A theorem is a lemma that got tenure.', 'Your ID card is a corollary. Show me the theorem.'
  ],
  prof_infinity: [
    H('ये लेक्चर अनंत है।', 'Ye lecture anant hai.', 'This lecture is infinite.'),
    H('पाँच मिनट और। गिनना मत।', 'Paanch minute aur. Ginna mat.', 'Five more minutes. Do not count them.'),
H('मेस की लाइन अनंत है, प्रमाण खुद देख लो।', 'Mess ki line anant hai, pramaan khud dekh lo.', 'The mess queue is infinite. See the proof yourself.'),
    'Some infinities are bigger. Like my slide count.', 'The hotel has infinite rooms. The hostel has none.', 'We will finish the syllabus at infinity.'
  ],
  prof_deadline: [
    H('समय खत्म, बेटा।', 'Samay khatam, beta.', 'Time is up, child.'),
    H('कल नाम की कोई चीज़ नहीं होती।', 'Kal naam ki koi cheez nahi hoti.', 'There is no such thing as tomorrow.'),
    H('एक्सटेंशन? वो क्या होता है?', 'Extension? Wo kya hota hai?', 'Extension? What is that?'),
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
    H('सरप्राइज़! पेपर निकालो।', 'Surprise! Paper nikaalo.', 'Surprise! Take out a paper.'),
    H('कल पढ़ा नहीं था क्या?', 'Kal padha nahi tha kya?', 'Did you not study yesterday?'),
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
    H('एक आदमी, तीन आवाज़ें!', 'Ek aadmi, teen aawaazein!', 'One person, three voices!'),
    H('देर से आए तो एब्सेंट।', 'Der se aaye toh absent.', 'Come late, marked absent.'),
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
    H('टॉपर ने सबका काम बिगाड़ दिया।', 'Topper ne sabka kaam bigaad diya.', 'The topper ruined it for everyone.'),
    H('पेपर आसान था? अफसोस।', 'Paper aasaan tha? Afsos.', 'The paper was easy? My condolences.'),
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
    H('कौन है वहाँ?', 'Kaun hai wahaan?', 'Who is over there?'),
    H('लाइट बंद करो और सो जाओ।', 'Light band karo aur so jao.', 'Lights off and sleep.'),
    H('इंडक्शन चूल्हा इधर दो।', 'Induction chulha idhar do.', 'Hand over that induction stove.'),
    H('लीकेज नहीं है, वर्षा जल संचयन है।', 'Leakage nahi hai, varsha jal sanchayan hai.', 'Not a leak. Rainwater harvesting.'),
    H('शिकायत लिख के दो, देखेंगे।', 'Shikayat likh ke do, dekhenge.', 'Give the complaint in writing, we will see.'),
    H('गेट बंद होने वाला है।', 'Gate band hone waala hai.', 'The gate is about to close.'),
    H('इतनी रात को कहाँ?', 'Itni raat ko kahaan?', 'Where to, this late at night?'),
    H('शोर मत करो।', 'Shor mat karo.', 'No noise.'),
    'Night roll call! Put your face where I can see it.',
    'Who is drying clothes in the corridor? It will dry in 2029.',
    'Induction stove? What induction stove? Give it here.'
  ],
  guard: [
    H('इस टाइम कहाँ जा रहे हो?', 'Is time kahaan ja rahe ho?', 'Where are you going at this hour?'),
    H('हेलमेट कहाँ है?', 'Helmet kahaan hai?', 'Where is the helmet?'),
    H('धीरे चलाओ बेटा।', 'Dheere chalao beta.', 'Ride slowly, child.'),
    H('बस गई, अब पैदल जाओ।', 'Bus gayi, ab paidal jao.', 'The bus has gone. Walk now.'),
    H('फोटो में ये तुम ही हो?', 'Photo mein ye tum hi ho?', 'Is that really you in the photo?'),
    H('आईडी कार्ड दिखाओ।', 'ID card dikhao.', 'Show your ID card.'),
    H('रजिस्टर में लिखो।', 'Register mein likho.', 'Write it in the register.'),
    'ID card, ID card. Face is not enough.',
    'Entry register. Name, roll number, reason for existence.',
    'Coming back at this hour? Studying at the tea stall, is it?'
  ],
  chechi: [
    H('समोसे खत्म!', 'Samose khatam!', 'Samosas are over!'),
    H('छुट्टा नहीं है, टॉफी ले लो।', 'Chhutta nahi hai, toffee le lo.', 'No change, take a toffee.'),
    H('उधार बहुत हो गया, समझे?', 'Udhaar bahut ho gaya, samjhe?', 'Your tab is too long, understood?'),
    H('बंदर समोसा ले गया।', 'Bandar samosa le gaya.', 'The monkey took the samosa.'),
    H('शकल बता रही है, सोए नहीं हो।', 'Shakal bata rahi hai, soye nahi ho.', 'Your face says you have not slept.'),
    H('खाना खाया बेटा?', 'Khaana khaaya beta?', 'Have you eaten, child?'),
    H('चाय गरम है।', 'Chai garam hai.', 'The tea is hot.'),
    'One chai? Credit account is already longer than your report.',
    'Beta, eat something. CGPA can wait, stomach cannot.',
    'Puffs are over. Come before the 10:30 class, not after.'
  ],
  senior: [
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
    H('एक्सपेरिमेंट फिर फेल।', 'Experiment phir fail.', 'The experiment failed again.'),
    H('थीसिस का नाम मत लो।', 'Thesis ka naam mat lo.', 'Do not say the word thesis.'),
    H('आज भी लैब में ही सोना है।', 'Aaj bhi lab mein hi sona hai.', 'Sleeping in the lab again tonight.'),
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
    H('मेरे नोट्स नहीं मिलेंगे।', 'Mere notes nahi milenge.', 'You are not getting my notes.'),
    H('चलो लाइब्रेरी चलते हैं।', 'Chalo library chalte hain.', 'Come, let us go to the library.'),
    H('इस बार पक्का फेल।', 'Is baar pakka fail.', 'Failing for sure this time.'),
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
    H('तेरी शर्ट मस्त है। मैंने पहन ली।', 'Teri shirt mast hai. Maine pehan li.', 'Great shirt. I am wearing it.'),
    H('जूते में जोंक है!', 'Joote mein jonk hai!', 'There is a leech in the shoe!'),
    H('दस रुपये हैं क्या?', 'Das rupaye hain kya?', 'Got ten rupees?'),
    H('बस एक एपिसोड और।', 'Bas ek episode aur.', 'Just one more episode.'),
    H('भाई, तेरा चार्जर ले लिया।', 'Bhai, tera charger le liya.', 'Bro, I took your charger.'),
    H('पाँच मिनट और सोने दे।', 'Paanch minute aur sone de.', 'Five more minutes of sleep.'),
    H('मेरी हाज़िरी लगाई?', 'Meri haaziri lagaayi?', 'Did you mark me present?'),
    H('चल, मैगी खाते हैं।', 'Chal, Maggi khaate hain.', 'Come, let us eat Maggi.'),
    'Bhai, wake me up five minutes after the class starts.',
    'I borrowed your charger. And your bucket. And your shirt.',
    'Did you mark my attendance? Please say yes.',
    'Wifi works if you hang from the window like this.'
  ],
  student_m: [
    ...STUDENT_HI,
    'Bro, 8:30 lecture is a human rights issue.',
    'I am at 75.01 percent. Living on the edge.',
    'Slides will be uploaded on Moodle. Which year, not specified.',
    'Viva went well. I told them my name correctly.',
    'Lab record signature pending. Sir is on leave till the deadline.',
    'A leech has better attendance than me.',
    'These LHC steps are our only gym membership.',
    'Hostel wifi is like my ex. One bar and no response.',
    'Mess sambar today: 99 percent water, 1 percent rumour.',
    'Ponmudi plan made. Ponmudi plan cancelled. Tradition.'
  ],
  student_f: [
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
    H('मीटर खराब है।', 'Meter kharaab hai.', 'The meter is broken.'),
    H('बैठ जाओ, कस के पकड़ना।', 'Baith jao, kas ke pakadna.', 'Sit down and hold tight.'),
    H('बारिश है, बीस रुपये ज़्यादा।', 'Baarish hai, bees rupaye zyaada.', 'It is raining, twenty extra.'),
    H('रोड नहीं है, शॉर्टकट है।', 'Road nahi hai, shortcut hai.', 'There is no road, but there is a shortcut.'),
    H('रात का डबल चार्ज।', 'Raat ka double charge.', 'Double fare at night.'),
    H('कहाँ जाना है?', 'Kahaan jaana hai?', 'Where to?'),
    H('छुट्टा है क्या?', 'Chhutta hai kya?', 'Got change?'),
    'Meter? Ha ha. Good joke, sir.',
    'Station side? Return charge extra. Feelings extra.',
    'Sit tight. Ghat road, I drive by memory.'
  ],
  monkey: [
    H('कीं कीं! अटेंडेंस नहीं चाहिए।', 'Keen keen! Attendance nahi chahiye.', 'Kee kee! I need no attendance.'),
    H('ईक! ये साइकिल मेरी है।', 'Eek! Ye cycle meri hai.', 'Eek! This cycle is mine.'),
    H('हू! खिड़की खुली छोड़ने का धन्यवाद।', 'Hoo! Khidki khuli chhodne ka dhanyavaad.', 'Hoo! Thanks for leaving the window open.'),
    H('खीं खीं! केला निकालो।', 'Kheen kheen! Kela nikaalo.', 'Kheen! Hand over the banana.'),
    H('ऊक! ये समोसा मेरा है।', 'Ook! Ye samosa mera hai.', 'Ook! This samosa is mine.'),
    H('हू! अपना बैग दिखाओ।', 'Hoo! Apna bag dikhao.', 'Hoo! Show me your bag.'),
    'Khrrr! (Translation: that parotta is mine now.)',
    'Ook. (Your window was open. That is consent.)',
    '*stares at your snack with full tenure*',
    'Kee kee! (75 percent attendance? I have 100.)'
  ]
};
