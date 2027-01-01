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
  cook: 'Mess Chechi', cleaner: 'Raju Bhaiya', shopkeeper: 'Shop Bhaiya', clerk: 'Office Babu', banker: 'Manager Madam', uncle: 'Chai Uncle', annan: 'Annan',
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
  cook: {}, cleaner: {}, shopkeeper: {}, clerk: {}, banker: {}, uncle: {}, annan: {},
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

// ---- what each sort of person says. One line per row, "Hindi in Latin letters | English".
const S = s => s.trim().split('\n').map(l => { const [rom, en] = l.split('|').map(q => q.trim()); return H(rom, rom, en); });
// hi: an ordinary hello. see: what they say on seeing trouble
export const TRAIT = {
  coward: { hi: S(`
    Tum ho? Maine socha warden aa gaya. | It is you? I thought it was the warden.
    Dheere bolo, deewaron ke kaan hain. | Speak softly, the walls have ears.
    Bhai, peeche koi bandar toh nahi? | Bro, is there a monkey behind me?
    Main kuch nahi jaanta, pehle hi bata doon. | I know nothing, telling you in advance.
    Aaj surprise quiz hai kya? Dil baith gaya. | Surprise quiz today? My heart sank.
    Andhere mein hostel jaana? Kabhi nahi. | Walk to the hostel in the dark? Never.
    Mera phone vibrate hua, main darr gaya. | My phone buzzed and I jumped.
    Tum itne paas kyun khade ho? | Why are you standing so close?
    Saanp nahi tha, rassi thi. Phir bhi bhaaga. | It was a rope, not a snake. I still ran.
    Lab mein light gayi, main chillaya. | The lab lights went out and I screamed.
    Sir ne naam liya toh main behosh ho jaunga. | If sir calls my name I will faint.
    Chalo, saath chalte hain. Akele risky hai. | Come, walk with me. Alone is risky.
    Maine insurance le liya hai. Campus ke liye. | I bought insurance. Just for campus.`), see: S(`
    Bhaago! Bachao! Mummy! | Run! Save me! Mummy!
    Maine kuch nahi dekha! Main yahan tha hi nahi! | I saw nothing! I was never here!
    Meri attendance bachi rahe bas! | Just let my attendance survive!
    Ye sapna hai, ye sapna hai! | This is a dream, this is a dream!
    Main chhupne ja raha hoon, mat dhoondhna! | I am going to hide, do not look for me!
    Arre baap re! Ulti disha! | Oh my god! Wrong direction, go back!
    Mera koi lena dena nahi! | This has nothing to do with me!
    Hostel! Seedha hostel! Kundi band! | Hostel! Straight to the hostel! Lock the door!
    Dil ki dhadkan DJ ban gayi! | My heart is a DJ right now!
    Pehle main bachunga, phir doston ko bataunga! | First I survive, then I tell my friends!
    Ye mere syllabus se bahar hai! | This is outside my syllabus!
    Bhai rasta do, jaan bachani hai! | Make way, I have a life to save. Mine!`) },
  hero: { hi: S(`
    Koi problem ho toh bolna, main hoon. | Any trouble, tell me. I am here.
    Subah sau push up kiye. Do gine maine. | A hundred push ups this morning. I counted two.
    Bag bhaari hai? Do, main utha loon. | Heavy bag? Give it, I will carry it.
    Campus safe hai jab tak main jaag raha hoon. | Campus is safe while I am awake.
    Kal ek chhipkali pakdi. Puri wing ne taali bajayi. | Caught a lizard yesterday. The whole wing clapped.
    Seniors se darne ka nahi. Main bhi senior hoon. | Do not fear seniors. I am one too.
    Bandar ne samosa chheena, maine wapas liya. Aadha. | A monkey took my samosa. I got half back.
    Lift band hai? Main seedhiyon se do baar chadhta hoon. | Lift broken? I climb the stairs twice.
    Kisi ko tang kiya toh pehle mujhse baat karna. | Bother anyone and you talk to me first.
    Dosti mein no deadline. | No deadlines in friendship.
    Main NCC mein tha. Ek hafte. | I was in the NCC. For a week.
    Himmat rakho, mid sem bhi guzar jayega. | Be brave, the mid sem will pass too.
    Sabka bhala ho, mera CGPA bhi. | May everyone do well, my CGPA too.`), see: S(`
    Ruk wahin! Main aa raha hoon! | Stop right there! I am coming!
    Mere campus mein ye sab nahi chalega! | Not on my campus!
    Haath lagaya toh haath milana padega, zor se! | Now you get a very firm handshake!
    Bhaag mat! Main thaka hua hoon! | Do not run! I am tired!
    Aaj hero banne ka mauka mil gaya! | Finally my hero moment!
    Wapas kar, warna mess tak peechha karunga! | Give it back or I follow you to the mess!
    Sab peeche ho jao, main sambhalta hoon! | Everybody back, I have this!
    Galat bande se panga liya! | You picked the wrong person!
    Pakda gaya! Almost! | Got you! Almost!
    Insaaf hoga, lunch se pehle! | Justice before lunch!
    Tere jaise ke liye hi gym join kiya tha! | This is why I joined the gym!
    Abhi dikhata hoon sports quota! | Watch my sports quota now!`) },
  filmer: { hi: S(`
    Smile karo, story daal raha hoon. | Smile, this is going on my story.
    Bhai ek baar phir se aao, angle sahi nahi tha. | Walk in again, the angle was bad.
    Mere 212 followers intezaar mein hain. | My 212 followers are waiting.
    Battery do percent. Charger hai? | Two percent battery. Got a charger?
    Sunset dekha? Maine chaalis photo li. | Saw the sunset? I took forty photos.
    Campus vlog day 47. Aaj bhi kuch nahi hua. | Campus vlog day 47. Nothing happened again.
    Bandar ki reel viral ho gayi. Main nahi hua. | The monkey reel went viral. I did not.
    Bolo, like share subscribe. | Say it: like, share, subscribe.
    Mess ki thaali ka cinematic shot liya. | I took a cinematic shot of the mess thali.
    Ruko, filter laga loon. | Wait, let me put a filter.
    Phone gira toh main bhi gir jaunga. | If my phone falls, I fall.
    Tum content ho, bura mat maanna. | You are content now, no offence.
    Storage full hai. Yaadein delete karni padengi. | Storage full. Memories must go.`), see: S(`
    Ruk ruk ruk, camera on! | Wait wait wait, camera on!
    Ye toh viral hai bhai, viral! | This is viral, bro, viral!
    Thoda left, light achhi hai! | A bit to the left, better light!
    Ek baar aur karo, record nahi hua! | Do it again, it did not record!
    Guys dekho kya ho raha hai! | Guys, look what is happening!
    Zoom in! Zoom in! | Zoom in! Zoom in!
    Live aa gaya main, sab join karo! | I am live, everyone join!
    Vertical ya horizontal, jaldi socho! | Vertical or horizontal, think fast!
    Exclusive hai, sirf mere paas! | Exclusive, only I have it!
    Iska background music baad mein lagaunga! | I will add the music later!
    Saboot! Sab phone mein qaid hai! | Proof! It is all on my phone!
    Views aayenge, CGPA jaaye bhaad mein! | Views are coming, forget the CGPA!`) },
  snitch: { hi: S(`
    Tumne aaj class bunk ki na? Bas pooch raha hoon. | You bunked today, right? Just asking.
    Warden meri contacts mein favourite hai. | The warden is in my favourites.
    Kettle rakhna mana hai. Tumhare room mein hai? | Kettles are banned. Got one in your room?
    Maine sab note kiya hai, date ke saath. | I have noted everything, with dates.
    Proxy lagayi thi? Achha. Theek. Likh liya. | Marked a proxy? Fine. Noted.
    Main complaint nahi karta, bas forward karta hoon. | I do not complain, I only forward.
    Raat ko teen baje kaun gaana baja raha tha? | Who was playing songs at 3 a.m.?
    Gate register mein tumhara naam dekha. | I saw your name in the gate register.
    Security bhaiya aur main, roz chai. | Security bhaiya and I have tea daily.
    Rule 14, page 9. Padha hai? | Rule 14, page 9. Read it?
    Mere paas screenshot hai. Kiska, baad mein. | I have a screenshot. Of whom, later.
    Bike bina helmet dekhi maine. Sirf bata raha hoon. | Saw a bike with no helmet. Just saying.
    Class rep ka election aa raha hai. Vote dena. | Class rep election soon. Vote for me.`), see: S(`
    Security! Security! Main bata raha hoon! | Security! Security! I am telling!
    Ye seedha warden ko jayega! | This goes straight to the warden!
    Hello, control room? Ek case hai. | Hello, control room? I have a case.
    Ek minute, number mera speed dial pe hai. | One minute, they are on speed dial.
    Haan sir, wahi, abhi, mere saamne! | Yes sir, that one, right now, in front of me!
    Naam nahi pata, lekin shakal yaad hai! | No name, but I remember the face!
    Complaint number mil jayega, tension mat lo! | You will get a complaint number, relax!
    Maine kaha tha na, ek din pakde jaoge! | I told you, one day you would get caught!
    Mera good conduct certificate pakka! | My good conduct certificate is sealed!
    Photo, time, location, sab bhej diya! | Photo, time, location, all sent!
    Rulebook jeet gayi! | The rulebook wins!
    Mass mail aa raha hai, CC mein sab! | A mass mail is coming, everyone in CC!`) },
  chill: { hi: S(`
    Aaram se bhai, sem lamba hai. | Easy, bro. The semester is long.
    Chai ho jaye? Baaki sab baad mein. | Tea? Everything else can wait.
    Deadline kal hai. Kal dekhenge. | Deadline is tomorrow. We will see tomorrow.
    Baarish, chai, aur neend. Bas. | Rain, tea, sleep. That is all.
    Attendance bas ek number hai. Chhota number. | Attendance is just a number. A small one.
    Bench pe baitho, duniya ko jaane do. | Sit on the bench, let the world go.
    Tension lene ka nahi, dene ka bhi nahi. | Do not take stress, do not give it either.
    Maine aaj kuch nahi kiya. Bahut achha kiya. | I did nothing today. Did it very well.
    Hawa achhi hai. Free hai. | Nice breeze. And it is free.
    Bandar bhi relax hai, unse seekho. | Even the monkeys are relaxed, learn from them.
    Jo hoga, grace marks mein hoga. | Whatever happens, grace marks exist.
    Snooze button mera guru hai. | The snooze button is my guru.
    Kya jaldi hai? Pahad kahin nahi ja rahe. | What is the hurry? The hills are not leaving.`), see: S(`
    Arre wah. Chai ke saath live show. | Oh nice. A live show with my tea.
    Interesting. Ek sip aur. | Interesting. One more sip.
    Sab shaant. Main toh hoon hi. | All calm. I certainly am.
    Isse pehle bhi dekha hai. Second sem mein. | Seen this before. In second sem.
    Koi popcorn? Nahi? Chai hi sahi. | No popcorn? Tea will do.
    Bhai log, dheere, chai gir jayegi. | Gently, people, my tea will spill.
    Ye bhi guzar jayega. | This too shall pass.
    Achha scene hai, climax batana. | Good scene, tell me the ending.
    Main witness nahi, audience hoon. | I am not a witness, I am audience.
    Paanch mein se teen. Acting weak thi. | Three out of five. Weak acting.
    Hmm. Kalyug. | Hmm. What times we live in.
    Panic karne ka bhi time hota hai. Abhi nahi. | There is a time to panic. Not now.`) },
  joker: { hi: S(`
    Knock knock. Kaun? Attendance. Attendance kaun? Exactly. | Knock knock. Who? Attendance. Which attendance? Exactly.
    Mera CGPA aur WiFi, dono ek bar. | My CGPA and the WiFi: both one bar.
    Mess ki daal mein daal dhoondh raha hoon, teen din se. | Searching the mess dal for dal, three days now.
    Maine itna padha ki neend aa gayi. Do minute mein. | I studied so hard I slept. Within two minutes.
    Photon ne hostel kyun chhoda? Mass nahi tha. | Why did the photon leave the hostel? No mass.
    Tum wahi ho na? Haan? Main bhi nahi. | You are that one, no? Yes? Me neither.
    Leech ne mujhe chhod diya. Bola, khoon mein caffeine zyada. | The leech let me go: too much caffeine.
    Proof trivial hai. Trivial yaani mujhe nahi aata. | The proof is trivial, meaning I do not know it.
    Maine gym join kiya. Paise ka vazan kam hua. | Joined the gym. My wallet lost weight.
    Alarm aur main, toxic relationship. | Me and my alarm: toxic relationship.
    Lab coat pehen ke doctor banne chala tha. | Put on a lab coat and felt like a doctor.
    Aaj ka joke free, kal ka subscription. | Today's joke is free, tomorrow needs a subscription.
    Constant hoon main. Constant confusion. | I am a constant. Constant confusion.`), see: S(`
    Ha ha! Ye toh comedy circus hai! | Ha ha! This is a full circus!
    Interval kab hai? | When is the interval?
    Iska viva lo koi! | Someone take this one's viva!
    Bhai action movie kam, padhai zyada! | Fewer action films, more study!
    Stuntman ka budget kam tha kya? | Low budget for a stuntman?
    Ye practical mein aayega! | This will come in the practicals!
    Olympics mein bhejo isko! | Send this one to the Olympics!
    Physics ro rahi hai! | Physics is crying!
    Mummy kehti thi, aise dost mat banana! | Mummy warned me about friends like this!
    Full paisa vasool, free mein! | Full value, and it was free!
    Mera assignment bhi le jao, please! | Take my assignment too, please!
    Agla episode kab? | When is the next episode?`) },
  strict: { hi: S(`
    ID card kahan hai? Dikhna chahiye. | Where is your ID card? It should be visible.
    Ye chalne ka tareeka hai? Seedha chalo. | Is that how one walks? Stand straight.
    Library mein awaaz nahi. Bahar bhi dheere. | No noise in the library. Softly outside too.
    Samay ki kadar karo. Main har minute ginta hoon. | Value time. I count every minute.
    Plate khud dhona. Koi nauker nahi hai. | Wash your own plate. Nobody is your servant.
    Do minute late matlab late. | Two minutes late means late.
    Chappal mein lab? Bilkul nahi. | Slippers in the lab? Absolutely not.
    Cycle stand mein khadi karo, sadak pe nahi. | Park the cycle in the stand, not on the road.
    Light aur fan band karke nikalna. | Switch off lights and fan when leaving.
    Assignment haath se likho, copy se nahi. | Write the assignment yourself.
    Hamare zamane mein WiFi nahi tha, padhai thi. | In my time there was no WiFi, there was study.
    Namaste bolna seekho. Achha, ab seekh gaye. | Learn to greet people. Good, now you have.
    Kachra dustbin mein. Nishana sahi rakho. | Litter in the bin. Aim properly.`), see: S(`
    Ye kya tamasha hai? Abhi ruko! | What is this circus? Stop at once!
    Sharam karo! Padhne aaye ho ya ye karne? | Shame! Did you come to study or for this?
    Apna roll number batao. Turant. | Your roll number. Immediately.
    Disciplinary committee ka naam suna hai? | Ever heard of the disciplinary committee?
    Tumhare ghar pe pata hai ye sab? | Do they know about this at home?
    Yahin khade raho. Hilna mat. | Stand right there. Do not move.
    Ye campus hai, film set nahi! | This is a campus, not a film set!
    Ek mauka tha tumhare paas. Tha. | You had one chance. Had.
    Likh ke doge maafinama. Do page. | You will write an apology. Two pages.
    Meri nazar ke saamne? Itni himmat! | In front of my eyes? The nerve!
    Security ko bulana hi padega. | I shall have to call security.
    Agli baar direct director ke paas! | Next time, straight to the Director!`) }
};
export const SIT = {
  helped: S(`
    Arre mera hero! Chai meri taraf se. | My hero! Tea is on me.
    Kal tumne bachaya, yaad hai mujhe. | You saved me, I remember.
    Tum achhe insaan ho. Rare species. | You are a good person. A rare species.
    Aao aao, tumhare liye seat rakhi hai. | Come, I kept you a seat.
    Notes chahiye? Tumhe free. | Need notes? Free for you.
    Tumhara karz hai mujh par. EMI mein dunga. | I owe you. I will pay in instalments.
    Dekho sab, ye banda help karta hai! | Look everyone, this one actually helps!
    Proxy chahiye toh bolna. Mazaak. Shayad. | Need a proxy, just ask. Joking. Maybe.
    Tumse milke din ban jata hai. | Meeting you makes my day.
    Mera snack, tumhara snack. Aadha. | My snack is your snack. Half of it.
    Maine doston ko tumhare baare mein bataya. | I told my friends about you.
    Phir girunga toh tum hi uthana. | If I fall again, you do the lifting.
    Dost woh jo girne par uthaye. | A friend picks you up when you fall.`),
  punched: S(`
    Tum! Door se baat karo. | You! Talk from a distance.
    Mera jabda abhi tak dard karta hai. | My jaw still hurts.
    Haath jeb mein rakho pehle. | Hands in your pockets first.
    Maine tumhe yaad rakha hai. Achhe se nahi. | I remember you. Not fondly.
    Phir se? Main ready hoon. Bhaagne ke liye. | Again? I am ready. To run.
    Sorry bolo, dil se. Aur samosa ke saath. | Say sorry from the heart. With a samosa.
    Tumhare saath insurance ke bina nahi. | Not near you without insurance.
    Wo mukka syllabus mein nahi tha. | That punch was not in the syllabus.
    Meri mummy tumse milna chahti hai. Gusse mein. | My mother wants to meet you. Angrily.
    Anger management club hai campus mein. Join karo. | Campus has an anger club. Join it.
    Tumhare naam pe maine ek complaint draft ki hai. | I drafted a complaint with your name.
    Main maaf kar sakta hoon. Aaj nahi. | I can forgive. Not today.
    Pehle muthi kholo, phir namaste. | Open your fist first, then say hello.`),
  robbed: S(`
    Mera saamaan! Wapas kab karoge? | My things! When will you return them?
    Chor! Matlab, namaste. | Thief! I mean, hello.
    Meri jeb se door raho. | Stay away from my pocket.
    Ab main paise joote mein rakhta hoon. | I keep my money in my shoe now.
    Tumne mera sab le liya, attendance bhi le lo. | You took everything, take my attendance too.
    Wo mera mahine ka mess fee tha. | That was my month's mess fee.
    Main tumhe dekh ke phone chhupa raha hoon. | I see you, I hide my phone.
    Kela dikha ke loota tha tumne. Kela! | You robbed me with a banana. A banana!
    Security ke paas tumhari drawing hai. | Security has a sketch of you.
    Gaadi meri thi. EMI bhi meri hai. | The vehicle was mine. So are the instalments.
    Insurance wale ne hansna band nahi kiya. | The insurance man is still laughing.
    Bhai, kam se kam charger wapas karo. | At least return the charger.
    Agli baar pooch lena, shayad de deta. | Next time ask, I might just give it.`),
  helpUp: S(`
    Aah, shukriya yaar. Ghutna gaya, dil bach gaya. | Thanks. The knee is gone, the heart survived.
    Tum farishte ho, dhool wale. | You are a dusty angel.
    Dheere uthao, main nazuk hoon. | Lift gently, I am delicate.
    Gir nahi raha tha, zameen check kar raha tha. | I was not falling, I was checking the floor.
    Thank you. Kisi ko mat batana. | Thank you. Tell no one.
    Chashma bhi dhoondh do, please. | Find my glasses too, please.
    Tumne utha liya! Duniya mein achhai hai. | You lifted me! There is good in the world.
    Meri kamar ne bhi thank you bola. | My back also says thanks.
    Haath do. Haan, ab theek. | Give me your hand. There, better.
    Itni care? Mummy ko bataunga. | Such care? I will tell Mummy.
    Bach gaya. Lab report bhi bach gayi. | Saved. So is the lab report.
    Ek chai udhaar rahi. | I owe you one tea.`),
  rain: S(`
    Baarish! Kapde bahar sookh rahe hain! | Rain! My clothes are drying outside!
    Chhata laaya nahi. Kabhi nahi laata. | No umbrella. Never carry one.
    Bhaago, laptop bhig jayega! | Run, the laptop will get wet!
    Kerala ki baarish bina notice ke aati hai. | Rain here arrives without notice.
    Aaj class cancel honi chahiye. | Class should be cancelled today.
    Pakode aur chai, abhi ke abhi! | Fritters and tea, right now!
    Joote gaye. Phir se. | There go the shoes. Again.
    Leech season shuru. | Leech season begins.
    Do minute mein baadal, teen mein baadh. | Clouds in two minutes, flood in three.
    Mera assignment kaagaz ka tha! | My assignment was made of paper!
    Yahin khade raho, ruk jayegi. Do ghante mein. | Wait here, it will stop. In two hours.
    Bheegne ka bhi ek mazaa hai. Nahi hai. | Getting wet is fun. It is not.
    Ek chhata, paanch log. Maths lagao. | One umbrella, five people. Do the maths.`),
  horn: S(`
    Kaan hain mere, horn museum nahi! | These are ears, not a horn museum!
    Pee pee band karo! | Stop the beeping!
    Aa raha hoon, hat raha hoon! | Moving, moving!
    Itna horn? Train ho kya? | So much horn? Are you a train?
    Silent zone hai ye! | This is a silent zone!
    Dil bahar aa gaya! | My heart jumped out!
    Sadak sabki hai! | The road belongs to all!
    Brake bhi hota hai gaadi mein! | Vehicles also have brakes!
    Haan haan, dikh gaye tum. | Yes yes, I see you.
    Horn OK please, matlab nahi. | Horn OK please, but no.
    Neend tod di tumne. | You woke me up.
    Main bhi bajaun? Peeeep! | Shall I honk too? Beeeep!`),
  aside: S(`
    Aap pehle. | After you.
    Nikal jao, nikal jao. | Go ahead, go ahead.
    Arre, dheere. | Hey, easy.
    Side, side. Ho gaya. | Aside, aside. Done.
    Sorry, beech mein khada tha. | Sorry, I was in the way.
    Rasta lo, maharaj. | Your path, your majesty.
    Itni jaldi? Mess khul gaya kya? | Such a hurry? Is the mess open?
    Takra mat jana. | Do not bump into me.
    Jaao, late ho rahe ho. | Go, you are late.
    Excuse me bhi bol sakte ho. | You could say excuse me.
    Main hat gaya, khush? | I moved. Happy?
    Bachke, chai garam hai. | Careful, hot tea.`),
  queue: S(`
    Line peeche se shuru hoti hai. | The queue starts at the back.
    Aaj kya bana hai? Mat batao. | What is cooking today? Do not tell me.
    Beech mein ghusna mana hai. | No cutting in.
    Token kho gaya, phir se. | Lost my token again.
    Paneer ka din hai, isliye itni line. | It is paneer day, hence the queue.
    Bees minute se khada hoon. | Standing here twenty minutes.
    Dost ke liye jagah rakhi hai. Chaar dost. | Saving a spot for a friend. Four friends.
    Aage badho, aage badho. | Move up, move up.
    Papad khatam hone wala hai! | The papad is about to finish!
    Plate geeli hai, dil bhi. | The plate is wet, so is my heart.
    Sambar phir se, par bhook hai. | Sambar again, but I am hungry.
    Doosri baar aaya hoon, kisi ko mat batana. | This is my second round, tell no one.`),
  tea: S(`
    Ek chai, do ghante ki baat. | One tea, two hours of talk.
    Cutting chai, full gossip. | Half a tea, full gossip.
    Adrak wali hai. Zindagi wapas. | Ginger tea. Life returns.
    Chai ke bina main loading hoon. | Without tea I am buffering.
    Ye paanchvi hai. Gin raha hoon. | This is the fifth. I am counting.
    Steel ka tumbler, sone ka swaad. | Steel tumbler, golden taste.
    Break paanch minute ka tha, kal. | The five minute break began yesterday.
    Sutta nahi, chai. Campus rule. | Tea only. Campus rule.
    Garam hai, phoonk ke. | Hot, blow on it.
    Udhaar likh lo bhaiya. | Put it on my tab.
    Biscuit dubaya, biscuit gaya. | Dipped the biscuit, lost the biscuit.
    Chai pe charcha, syllabus pe nahi. | We discuss over tea, never the syllabus.`),
  phone: S(`
    Bas ek reel aur. Pachaasvi. | Just one more reel. The fiftieth.
    Group pe phir sau message. | A hundred messages in the group again.
    Moodle pe kuch upload hua? Nahi? Shukar. | Anything new on Moodle? No? Thank god.
    Mummy ka call. Haan, kha liya. | Mummy calling. Yes, I ate.
    Network ek bar. Main hilunga nahi. | One bar of network. I shall not move.
    Ye meme dekho. Nahi, ruko, load ho raha. | Look at this meme. Wait, loading.
    Result aaya kya? Refresh. | Results out? Refresh.
    Screen time nau ghante. Proud. | Screen time nine hours. Proud.
    Typing... typing... kuch nahi bheja. | Typing... typing... sent nothing.
    Alarm lagaya hai, paanch. | I set alarms. Five of them.
    Lecture recording 2x pe. Samajh 0.5x. | Lecture at 2x speed. Understanding at 0.5x.
    Battery gayi toh duniya gayi. | If the battery dies, the world ends.`),
  jog: S(`
    Hat jao, fit ho raha hoon! | Move, I am getting fit!
    Pehla din hai, aakhri bhi shayad. | First day. Possibly the last.
    Ek round aur, phir paratha. | One more lap, then parotta.
    Saans... kahan... gayi... | Where... did my... breath go...
    Subah ki hawa, free membership. | Morning air, free membership.
    Dhaal pe main champion hoon. | Downhill, I am a champion.
    Kaun kehta hai scholars bhaagte nahi? | Who says scholars cannot run?
    Bandar peeche hai, isliye speed. | A monkey is behind me, hence the speed.
    Personal best! Dheere wala. | Personal best! For slowness.
    Bas lamp post tak. Agla lamp post. | Only to that lamp post. The next one.
    Shoes naye hain, dikhane nikla. | New shoes. Came out to show them.
    Warm up hi thaka deta hai. | The warm up already tired me.`),
  sleep: S(`
    Hmm... paanch minute... | Hmm... five more minutes...
    Sir, main sun raha tha... | Sir, I was listening...
    Present sir... present... | Present sir... present...
    Ammi... dosa... | Mum... dosa...
    Deadline... bhaag gayi... | The deadline... ran away...
    Integral... zzz... plus C... | The integral... zzz... plus C...
    Main jaag raha hoon. Zzz. | I am awake. Zzz.
    Quiz... nahi... nahi... | No... no quiz...
    Charger... mera... | My... charger...
    Lift... chal rahi hai... sapna... | The lift... works... what a dream...
    Ek aur paper... zzz... | One more paper... zzz...
    Mat jagao, cycle bech doonga. | Do not wake me, I will sell the cycle.`),
  sweep: S(`
    Pair uthao, jhaadu aa raha hai. | Lift your feet, broom coming.
    Abhi saaf kiya, abhi ganda. | Just cleaned, already dirty.
    Wrapper kiska hai? Bolo. | Whose wrapper is this? Speak.
    Bandar se zyada kachra tum karte ho. | You litter more than the monkeys.
    Pattjhad hai, meri overtime. | Leaves falling, my overtime.
    Geela hai, dheere chalo. | Wet floor, walk slowly.
    Dustbin paas mein hai, dikhta nahi? | The bin is right there, cannot see it?
    Bees saal se saaf kar raha, exam nahi diya. | Twenty years of cleaning, zero exams.
    Chhat se mat phenko, neeche main hoon. | Do not throw from above, I am below.
    Mera jhaadu, mera raaj. | My broom, my kingdom.
    Side mein khade raho, beta. | Stand aside, child.
    Campus chamakta hai, naam kisi aur ka. | The campus shines, someone else takes credit.`),
  cook: S(`
    Garam garam! Thanda hone se pehle! | Piping hot! Before it cools!
    Aaj special hai. Kal wala, garam karke. | Today's special. Yesterday's, reheated.
    Khana poora khao, plate saaf. | Finish your food, clean plate.
    Namak kam? Upar se daalo. | Less salt? Add it yourself.
    Dosa khatam. Idli lo. | Dosa is over. Take idli.
    Line mein aao, sabko milega. | Queue up, everyone gets some.
    Bandar kitchen mein ghusa tha. Tumhara dost? | A monkey got into the kitchen. Your friend?
    Doosra helping? Pehle plate dikhao. | Seconds? Show me your plate first.
    Ghar jaisa khana. Kiske ghar, mat poocho. | Just like home. Whose home, do not ask.
    Subah chaar baje se khadi hoon. | Standing here since four.
    Achhar free, shikayat mana. | Pickle is free, complaints are banned.
    Kha ke jao, dimaag chalega. | Eat first, then the brain works.`),
  call: S(`
    Haan security? Jaldi aaiye. | Hello security? Come quickly.
    Gate ke paas nahi, idhar, haan idhar. | Not near the gate, here, yes here.
    Banda abhi bhi yahin hai. | The person is still here.
    Nahi sir, prank nahi hai. | No sir, it is not a prank.
    Hold pe music baj raha hai... | I am on hold, with music...
    Haan, main shikayat karta hoon. Dobara. | Yes, I am complaining. Again.
    Location bhej diya hai. | I have sent the location.
    Rang, kapde, sab bata raha hoon. | Colour, clothes, I am telling everything.
    Mera naam gupt rakhiye. Zor se bola. Oops. | Keep my name secret. Said it loudly. Oops.
    Do minute, woh aa rahe hain. | Two minutes, they are coming.
    Sir, aap neend mein the? Uthiye! | Sir, were you asleep? Wake up!
    Haan wahi, roz wala. | Yes, the same one as always.`),
  staff: S(`
    Beta, khana khaya? | Child, have you eaten?
    Kaam hai mujhe, jaldi bolo. | I have work, be quick.
    Naya batch, purani shararat. | New batch, old mischief.
    Form teen copy mein, neeli syahi. | Form in triplicate, blue ink.
    Lunch ke baad aana. Har kaam. | Come after lunch. For everything.
    Chhutta nahi hai, toffee lo. | No change, take a toffee.
    KYC ho gaya? Phir karo. | KYC done? Do it again.
    Udhaar kal. Aaj nakad. | Credit tomorrow. Cash today.
    Server down hai. Hamesha. | The server is down. Always.
    Signature match nahi ho raha. | Your signature does not match.
    Dus saal pehle sab shaant tha. | Ten years ago it was all peaceful.
    Padhai karo, ghoomna baad mein. | Study now, wander later.`)
};

// ---- meme flavour: short catchphrases everyone knows, bent to campus life. Reactions draw from these too.
export const MEME = {
  robbery: S(`
    Arre bhai bhai bhai! Paisa le gaya! | Oh brother! The money is gone!
    Paisa hi paisa... kisi aur ki jeb mein. | Money, money... in someone else's pocket.
    Jaldi wahan se hato! Loot chal rahi hai! | Move it! A robbery is on!
    Aayein? Din dahaade? | Huh? In broad daylight?
    Khatam. Tata. Bye bye, fellowship. | Finished. Goodbye, fellowship.
    Ye toh scam hai! Poora scam! | This is a scam! A complete scam!
    Control, bhai, control! Wo wallet hai! | Control, brother! That is a wallet!
    Kehna kya chahte ho? Ye udhaar hai? | What are you saying? This is a loan?
    Chori mein bhi innovation! Gazab! | Innovation even in theft! Amazing!
    Pehli fursat mein security bulao! | Call security, first thing!
    Utha le re baba... chor ko utha le! | Lord, take the thief away!
    Aise kaise? Mera token bhi le gaya! | How can this be? He took my mess token too!`),
  carjack: S(`
    Meri gaadi! Khatam, tata, bye bye! | My ride! Finished, goodbye!
    Aayein? Wo tumhari gaadi thi? | Huh? Was that your ride?
    Bhai ne test drive le li. Permanent. | He took a test drive. A permanent one.
    Gaadi gayi, EMI reh gayi! | The vehicle left, the instalments stayed!
    Ek dum se waqt badal diya, maalik badal diya! | Times changed at once, so did the owner!
    Utha le re baba... gaadi hi utha li! | Lord! He really did lift the vehicle!
    Jaldi wahan se hato! Naya driver hai! | Out of the way! New driver!
    Arre bhai bhai bhai! Helmet toh lo! | Brother! At least take the helmet!
    Kaise? Chaabi toh mere paas hai! | How? I still have the key!
    Kharidi nahi, borrow ki. Forever. | Not bought. Borrowed. Forever.
    Pehli fursat mein nikal gaya! Gaadi lekar! | He left at the first chance. With the ride!
    Control! Petrol bharwa ke wapas dena! | Control! Return it with a full tank!`),
  crash: S(`
    Arre bhai bhai bhai! | Oh brother, brother, brother!
    Deewar se kehna kya chahte ho? | What are you trying to tell the wall?
    Licence lottery mein mila kya? | Did you win that licence in a lottery?
    Control, bhai, control! | Control yourself, brother!
    Khatam. Gaadi bhi, attendance bhi. | Finished. The vehicle and the attendance.
    Insurance wala: aayein? | The insurance man: huh?
    Ek dum se deewar aa gayi! | The wall came out of nowhere!
    Newton khush hua! Physics zinda hai! | Newton is pleased! Physics lives!
    Rukna tha bhai, rukna! | You had to stop, brother!
    Ye stunt syllabus ke bahar hai! | This stunt is out of syllabus!
    Jaldi wahan se hato, dobara karega! | Move, he will do it again!
    Gaadi: tata, bye bye. | The vehicle says goodbye.`),
  fight: S(`
    Aise kaise? Shant raho yaar! | How can this be? Calm down, friends!
    Ek dum se scene badal diya! | The scene changed all at once!
    Arre bhai bhai bhai! Dangal! | Brother! A wrestling match!
    Control, bhai, control! | Control, brothers, control!
    Aayein? Lecture chhod ke ye? | Huh? Skipping class for this?
    Kehna kya chahte ho dono? | What are you two trying to say?
    Jaldi wahan se hato! Haath chal rahe hain! | Move away! Hands are flying!
    Pehli fursat mein video! | A video, first thing!
    Paisa hi paisa hoga, ticket lagao! | Riches await, sell tickets!
    Khatam! Dosti, tata, bye bye! | Finished! Goodbye, friendship!
    Bas karo, ab rulaoge kya? | Enough, will you make me cry?
    Utha le re baba... dono ko utha le! | Lord, take both of them away!`),
  punched: S(`
    Aise kaise maar sakte ho? | How can you just hit someone?
    Aayein? Bina notice ke? | Huh? Without any notice?
    Mujhe kyun toda? | Why did you break me?
    Pehli fursat mein nikal yahan se! | Get out of here, first thing!
    Kehna kya chahte ho, muthi se? | What is your fist trying to say?
    Control, bhai! Main insaan hoon. | Control! I am a human being.
    Utha le re baba... isko utha le! | Lord, take this one away!
    Itna gussa? Pehle chai pi lo. | So angry? Have tea first.
    Dil pe nahi, jabde pe le liya. | I took it not to heart but to the jaw.
    Jaldi hato! Ye banda maarta hai! | Move! This one hits!
    Dosti khatam, tata, bye bye. | Friendship over, goodbye.
    Arre bhai bhai bhai, chashma! | Brother, brother, my glasses!`),
  rain: S(`
    Khatam. Hairstyle, tata, bye bye. | Finished. Goodbye, hairstyle.
    Arre bhai bhai bhai, baadal phat gaya! | Brother, the sky has burst!
    Pehli fursat mein chhata kharido. | Buy an umbrella, first thing.
    Ek dum se mausam badal diya! | The weather changed all at once!
    Utha le re baba... baadal utha le! | Lord, take the clouds away!
    Kapde? Khatam, tata, bye bye. | The laundry? Finished, goodbye.
    Jaldi andar! Baadal ka update aaya! | Inside, quick! The clouds have updated!
    Aayein? Phir se? | Huh? Again?
    Paani hi paani hoga... hostel aane do. | Water, water everywhere... wait till you see the hostel.
    Control, baadal, control! | Control yourself, clouds!
    Kehna kya chahte ho, aasmaan? | What are you trying to say, sky?
    Mausam mast hai. Sirf reel ke liye. | Lovely weather. For reels only.`),
  exam: S(`
    Aayein? Open book tha? | Huh? It was open book?
    Jaldi wahan se hato, invigilator aa raha! | Move, the invigilator is coming!
    Aise kaise? Poora out of syllabus! | How can this be? All of it out of syllabus!
    Kehna kya chahte ho, question paper? | What are you trying to say, question paper?
    Ek dum se syllabus badal diya! | The syllabus changed all at once!
    Utha le re baba... backlog ko utha le! | Lord, take away my backlog!
    Paper dekha. Aayein? | Saw the paper. Huh?
    Raat bhar padha. Galat subject. | Studied all night. Wrong subject.
    CGPA: tata, bye bye. | CGPA: goodbye.
    Control! Sirf quiz hai. Sirf. | Control! It is only a quiz. Only.
    Pehli fursat mein revision. Kal se. | Revision first thing. From tomorrow.
    Paisa hi paisa hoga... fellowship aane do. | Riches await... let the fellowship arrive.
    Arre bhai bhai bhai, surprise test! | Brother! A surprise test!`),
  mess: S(`
    Khatam. Dosa, tata, bye bye. | Finished. Goodbye, dosa.
    Pehli fursat mein line mein lago! | Get in line, first thing!
    Aise kaise? Chai mein bhi sambar? | How can this be? Sambar in the tea too?
    Sambar dekha. Aayein? | Saw the sambar. Huh?
    Ek dum se menu badal diya! | The menu changed all at once!
    Paneer hi paneer hoga... Sunday aane do. | Paneer everywhere... just wait for Sunday.
    Kehna kya chahte ho, upma? | What are you trying to say, upma?
    Mess fee: khatam, tata, bye bye. | The mess fee: gone, goodbye.
    Jaldi hato, papad khatam ho raha! | Move, the papad is running out!
    Control, bhai! Doosra laddoo nahi. | Control! No second laddoo.
    Utha le re baba... aaj ka tinda utha le! | Lord, take away today's tinda!
    Arre bhai bhai bhai, biryani! | Brother, brother, biryani!`),
  sports: S(`
    Aise kaise out? Replay dikhao! | How is that out? Show the replay!
    Khatam, over, tata, bye bye. | Over over. Goodbye.
    Arre bhai bhai bhai! Kya shot! | Brother! What a shot!
    Jaldi wahan se hato, ball aa rahi hai! | Move, ball coming!
    Kehna kya chahte ho, umpire? | What are you saying, umpire?
    Match khatam, tata, bye bye! | Match over, goodbye!
    Aayein? Wo catch chhod diya? | Huh? He dropped that?
    Ek dum se game badal diya! | The game flipped all at once!
    Out hai! Pehli fursat mein nikal! | Out! Off you go, first thing!
    Control, bhai! Gully rules hain. | Control! Street rules apply.
    Utha le re baba... is fielder ko! | Lord, take this fielder away!
    Paisa hi paisa hoga, IPL mein jao. | Riches await, go to the big league.`)
};
// a few more for each sort of person
const more = (t, k, s) => TRAIT[t][k].push(...S(s));
more('coward', 'see', `Arre bhai bhai bhai! Main gaya! | Brother! I am off!
Khatam. Himmat, tata, bye bye. | Finished. Goodbye, courage.`);
more('coward', 'hi', `Aayein? Kisne bulaya? | Huh? Who called me?
Control, dil, control. | Easy, heart, easy.`);
more('hero', 'see', `Pehli fursat mein ruk ja! | Stop, first thing!
Control, bhai, control! Main aa gaya! | Control! I have arrived!`);
more('hero', 'hi', `Kehna kya chahte ho? Seedha bolo. | What are you trying to say? Say it straight.`);
more('filmer', 'see', `Arre bhai bhai bhai, content! | Brother, brother, content!
Paisa hi paisa hoga, reel aane do! | Riches await, let the reel drop!`);
more('filmer', 'hi', `Ek dum se angle badal diya! | The angle changed all at once!`);
more('snitch', 'see', `Pehli fursat mein complaint! | A complaint, first thing!
Kehna kya chahte ho? Warden se kehna. | Whatever you mean, tell the warden.`);
more('snitch', 'hi', `Aayein? Proxy? Likh liya. | Huh? Proxy? Noted.`);
more('chill', 'see', `Control, bhai, control. Chai piyo. | Control, control. Drink tea.`);
more('chill', 'hi', `Ek dum se kuch nahi badalta. Baitho. | Nothing changes all at once. Sit.`);
more('joker', 'see', `Khatam, tata, bye bye, shanti! | Goodbye, peace and quiet!
Jaldi wahan se hato, mujhe dekhne do! | Move, let me watch!`);
more('joker', 'hi', `Utha le re baba... mera alarm utha le. | Lord, take my alarm away.`);
more('strict', 'see', `Control! Abhi ke abhi control! | Control! This very instant!
Pehli fursat mein mere office! | My office, first thing!`);
more('strict', 'hi', `Kehna kya chahte ho, ye dress code? | What is this dress code supposed to say?`);

// ---- Annan: the calmest, coolest man on campus. The joke is the style: every small thing is a climax scene.
export const ANNAN = {
  enter: S(`
    Mind it! Annan aa gaya. | Mind it! Annan has arrived.
    Eda mone! Background music bajao. | Hey son! Cue the background music.
    Ek chai. Slow motion mein. | One tea. In slow motion.
    Hawa ruko. Ab chalo. | Wind, wait. Now blow.
    Vera level entry. Free of cost. | A next-level entry. Free of charge.`),
  talk: S(`
    Mind it! Chashma utarne ka bhi style hota hai. | Mind it! Even removing shades needs style.
    Scene illa, mone. Annan hai na. | No worries, son. Annan is here.
    Adipoli! Chai ne bhi salute kiya. | Superb! Even the tea saluted.
    Vera level! Aaj ka dosa gol tha. | Next level! Today's dosa was round.
    Thaggedhe le... except for the mess bill. | Never backing down... except for the mess bill.
    Ayyo! Attendance? Annan ko attendance dhoondhti hai. | Oh! Attendance? Attendance looks for Annan.
    Main line mein nahi lagta. Line mujhse lagti hai. Joke hai, lagta hoon. | I do not queue; the queue queues me. Kidding, I queue.
    Eda mone, padhai karo. Style baad mein aayega. | Study first, son. Style comes later.
    Chhata kholna hai? Pehle baadal se permission. | Opening an umbrella? The clouds need to be ready.
    Mera ek minute, film ka interval. | One minute of mine is a whole interval.
    Bill? Annan bill deta hai. Kal. | The bill? Annan pays it. Tomorrow.
    Adipoli parotta. Do aur, dheere se lao. | Superb parotta. Two more, bring them slowly.
    Maine deadline ko dekha. Deadline ne date badha di. | I looked at the deadline. It gave an extension.
    Scene illa. Exam ko bolo Annan aaya tha. | No problem. Tell the exam Annan dropped by.
    Mind it! Cycle bhi park aise karte hain. | Mind it! This is how you park a cycle.
    Ayyo, itna drama? Wo mera department hai. | Oh, such drama? That is my department.`),
  rain: S(`
    Chhata... khul... gaya. Mind it! | The umbrella... has... opened. Mind it!
    Vera level baarish. Annan ke level ki. | Next-level rain. Almost Annan's level.
    Eda mone, andar jao. Bheegna sirf hero ka kaam. | Get inside, son. Getting drenched is hero's work.`),
  join: S(`
    Eda mone! Ruk! Annan ke saamne nahi. | Hey son! Stop! Not in front of Annan.
    Mind it! Ye scene mera hai. | Mind it! This scene is mine.
    Ayyo! Galat jagah, galat time, galat banda. | Oh! Wrong place, wrong time, wrong person.
    Thaggedhe le! Chai thandi hone do. | Never backing down! Let the tea go cold.
    Scene illa, sab peeche. Slowly. | No problem, everyone back. Slowly.`),
  leave: S(`
    Kaam ho gaya. Ab slow motion. | Job done. Now, slow motion.
    Adipoli. Peeche mudke nahi dekhte. | Superb. We do not look back.
    Annan ko jaana hoga. Chai thandi ho rahi. | Annan must go. The tea is cooling.
    Mind it! Baaki tum sambhalo. | Mind it! You handle the rest.`)
};
