# MARUTHAMALA – unofficial IISER TVM campus game (browser, Three.js 0.170, ES modules, no build step)
Import map gives `three` and `three/addons/`. Units = metres, y up, +x east, +z south. No network assets, no other libs. No real people's names, no real institute logo.
Tone: GTA-style presentation, Indian science-campus sarcasm and memes (Hinglish + a little Malayalam in Latin script: chetta, chechi, machane, adipoli, scene illa, sheri). Punch at systems/situations (attendance, deadlines, relative grading, mess food, leaking roofs, leeches, wifi, monkeys, monsoon, PhD stipend delay, project guides who reply "pls fix"), never at region, religion, caste, gender, bodies, or self-harm. All professors are FICTIONAL.
Cast ids: prof_deadline (Prof. Deadlineswamy: "submit by tonight 11:59"), prof_quiz (Dr. Surprise Kutty: surprise quizzes), prof_attendance (Dr. Proxy Varghese: 75% attendance), prof_curve (Prof. Relative Grading), warden (Warden Chettan), guard (Security Chettan), chechi (Canteen Chechi), senior (Eighth-Year Bhaiya), phd (PhD Chetta, year 7), topper (Topper Machan), roomie (Roommate Appu), student_m, student_f, auto (Auto Chettan), monkey (a macaque who steals food).

Global game object `G` (created by main.js, passed to every module):
 G.THREE, G.scene, G.camera, G.quality ('low'|'med'|'high'), G.isTouch, G.data (campus.json: buildings[{n,l,p:[[x,z]..]}], roads[{k,n,p}], pitches[{n,s,p}], water[{p}], campus[[x,z]..])
 G.heightAt(x,z) ground height; G.blocked(x,z,r) true if inside a wall/tree
 G.places: {id:{id,name,x,z,heading,kind}} (x,z = walkable spot outside the door). ids: gate, anamudi, ponmudi, agasthya, sispara, cdh1, cdh2, jcafe, icafe, cakeworld, library, lhc, physics, chemistry, biology, math, cif, animal, shopping, hospital, crucible, stadium, football, basketball, futsal, tennis, dam, vfr, ankita, thattukada, busstop
 G.player: {pos:Vector3, heading, speed, vehicle:null|{kind:'scooter'|'auto'|'jeep'}, inside:null|'hostel'|'lhc'|'mess', human}
 G.state: {cgpa:0..10, attendance:0..100, caffeine:0..100, money:int, warnings:0..5 (GTA stars, shown as envelopes "show-cause notices"), night:bool, rain:bool, paused:bool, clock:minutes since 00:00}
 G.teleport(x,z,heading), G.freeze(bool), G.setNight(bool), G.setRain(bool), G.enter(id|null), G.spawnVehicle(kind,x,z,heading), G.addPickup({x,z,kind:'coffee'|'idcard'|'parotta'|'paper',onTake}) -> {remove()}, G.marker(id,x,z,color)/G.marker(id,null) (3D light column), G.emit(name,data)/G.on(name,fn).
 Events emitted by main: 'enter' {id}, 'exit', 'vehicle' {kind|null}, 'crash' {speed}, 'hitnpc' {npc}, 'interact' (E with nothing nearby), 'pickup' {kind}
## js/people.js
 export function createHuman(THREE, opts) -> {group (feet at y=0, faces +z, 1.72 m), setPose(mode, speed, dt)} modes: idle, walk, run, sit, ride, talk, wave, chase. opts:{skin,hair,hairStyle,top,topStyle('shirt'|'tee'|'kurta'|'uniform'|'saree'|'labcoat'),bottom,bag,glasses,lanyard,beard,cap,scale,seed}
 export function createPeople(G) -> {update(dt), list, nearest(pos,maxDist)->npc|null, talk(npc)->{id,name,text,npc}, spawn(castId,x,z,{behaviour:'idle'|'wander'|'sit'|'chase'}) -> npc, remove(npc)} ; npc:{id,name,pos,human,behaviour,setBehaviour()}
## js/lines.js  export const LINES = {castId:[...strings]}, NAMES, CAST (looks)
## js/audio.js
 export function createAudio(G) -> {unlock(), update(dt), engine(kind|null, speed01, throttle), step(surface), horn(), crash(), pickup(), ui(), missionPass(), missionFail(), quizAlarm(), thunder(), say(castId,text), stopSay(), radio(next) -> stationName, setMuted(b), muted}
 All synthesized with WebAudio. Ambience: birds/insects by day, crickets by night, rain loop when G.state.rain. `say` first tries voices/manifest.json ({"castId":["file.mp3"] or {"exact text":"file.mp3"}}) else speechSynthesis with an en-IN voice and per-character pitch/rate.
## js/ui.js  export function createUI(G) -> {update(dt), title(onPlay), prompt(text|null), subtitle(name,text,secs), toast(text,kind), mission(titleOrNull, objective), timer(secsOrNull), banner(kind:'pass'|'fail'|'wasted'|'info', title, sub), quiz({title,questions:[{q,options,answer,burn}],secs}) -> Promise<score 0..1>, choice(title,options)->Promise<index>, phone(), bigMap(open), setWaypoint(x,z,label)|clear, touch:{move:{x,y},look:{dx,dy},held:Set}, setLoading(p,text)}
 Builds all its DOM inside #ui. Loads css/style.css (already linked).
## js/missions.js  export function createMissions(G) -> {update(dt), start(id), current, list, save(), load()}
