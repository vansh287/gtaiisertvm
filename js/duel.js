// Two friends, one match: invites, the shared clock, messages that arrive once and in order, chat, and what happens when somebody drops.
// A sport gets a `duel` object: { me: 'a'|'b', first, variant, seed, name, foe: { name, look }, send, fast, on, rtt(), now(), rng(key), leave, buttons() }.
export const PROTO = 2; // raise this when the messages change: an older cached page is then told to reload
export const num = (v, a, b, d = null) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d, int = (v, a, b, d = null) => Number.isInteger(v) && v >= a && v <= b ? v : d;
export const CHAT = [['Namaste bhai log!', 'Hello!'], ['Good shot!', 'Good shot!'], ['Arre yaar!', 'Oh, come on!'], ['Jaldi karo!', 'Hurry up!'], ['Ek aur match?', 'One more match?'], ['Network slow hai', 'My network is slow'], ['👍'], ['😂'], ['😮'], ['😭'], ['🔥'], ['👏']];
const SIDES = { cricket: ['I bat first', 'I bowl first'], penalty: ['I shoot first', 'I keep goal first'], carrom: ['I break', 'Friend breaks'], tt: ['I serve first', 'Friend serves first'], badminton: ['I serve first', 'Friend serves first'], kabaddi: ['I raid first', 'I defend first'] };
// what the invited friend reads: [if they start, if the other one starts]
const YOU = { cricket: ['You bat first', 'You bowl first'], penalty: ['You shoot first', 'You keep goal first'], carrom: ['You break', 'They break'], tt: ['You serve first', 'They serve first'], badminton: ['You serve first', 'They serve first'], kabaddi: ['You raid first', 'You defend first'] };
const CSS = `.du-card{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:#0e1b2299;pointer-events:auto;padding:10px}.du-card>div{background:#f6e7c8;color:#1b2a30;border-radius:12px;padding:14px 18px;width:min(430px,94vw);max-height:94vh;overflow:auto;text-align:center;box-sizing:border-box;font-family:system-ui,sans-serif}.du-card h2{margin:0 0 6px;font-size:20px}.du-card p{margin:0 0 10px;font-size:14px;line-height:1.4}.du-card .du-row{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:0 0 8px}
.du-b{font:700 14px system-ui,sans-serif;color:#f6e7c8;background:#16382c;border:2px solid #16382c;border-radius:8px;padding:9px 13px;min-height:40px;cursor:pointer;touch-action:manipulation}.du-b[aria-pressed="false"]{background:transparent;color:#16382c}.du-b.go{background:#c8541d;border-color:#c8541d}.du-b.soft{background:transparent;color:#1b2a30;border-color:#1b2a3066}
.du-wait{position:fixed;left:50%;transform:translateX(-50%);top:calc(64px + var(--sat));z-index:45;display:flex;align-items:center;gap:8px;background:#b8382cf0;color:#fff;border-radius:10px;padding:5px 8px 5px 12px;font:700 13px system-ui,sans-serif;white-space:nowrap;pointer-events:auto}.du-wait .du-b{min-height:32px;padding:4px 9px;font-size:12px}
.du-emo{position:fixed;left:50%;top:38%;z-index:46;transform:translate(-50%,-50%);pointer-events:none;font:800 20px system-ui,sans-serif;color:#fff;text-align:center;text-shadow:0 2px 6px #000;animation:duemo 2s ease-out forwards}.du-emo b{display:block;font-size:56px;line-height:1.1}@keyframes duemo{0%{opacity:0;transform:translate(-50%,-30%) scale(.6)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.15)}30%{transform:translate(-50%,-55%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-90%)}}
.du-chat{position:fixed;left:50%;top:calc(58px + var(--sat));transform:translateX(-50%);z-index:47;display:flex;flex-wrap:wrap;gap:5px;justify-content:center;width:min(380px,92vw);background:#0e1b22f2;border:1px solid #f2a93b88;border-radius:10px;padding:8px;pointer-events:auto;box-sizing:border-box}.du-chat button{font:700 13px system-ui,sans-serif;color:#f6e7c8;background:#24414d;border:1px solid #f2a93b66;border-radius:16px;padding:7px 11px;min-height:36px;cursor:pointer}.du-chat button.e{font-size:20px;min-width:42px;padding:4px 8px}
@media (orientation:portrait){.du-wait{top:calc(108px + var(--sat))}.du-chat{top:calc(108px + var(--sat))}}`;

export function createDuel(G, net) {
  let M = null, pend = null, asked = null, card = null, wait = null, chatBox = null, timer = null, saidAt = 0, heardAt = 0; const done = new Map(); // answered invites
  const stats = { sent: 0, got: 0, resent: 0, fast: 0 };
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));
  const el = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; parent?.appendChild(n); return n; };
  const btn = (p, text, fn, cls = '') => { const b = el('button', 'du-b ' + cls, p, text); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); G.audio?.ui?.(); b.blur(); fn(); }); return b; };
  const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
  const games = () => (G.fun?.list || []).filter(g => g.online), game = id => games().find(g => g.id === id);
  const closeCard = () => { card?.remove(); card = null; }, noWait = () => { wait?.remove(); wait = null; }, noChat = () => { chatBox?.remove(); chatBox = null; };
  function show(title, text, build) { closeCard(); if (document.pointerLockElement) document.exitPointerLock(); card = el('div', 'du-card', document.body); const c = el('div', '', card); el('h2', '', c, title); if (text) el('p', '', c, text); build?.(c); card.addEventListener('pointerdown', e => e.stopPropagation()); return c; }
  const note = (title, text) => show(title, text, c => btn(c, 'OK', closeCard));
  const peerName = id => net.peers.get(id)?.name || M?.foe.name || 'your friend';
  const toFriend = (uid, m) => net.sendTo(uid, ['d', m]);

  /* ---------- choosing a game ---------- */
  function pick(uid) {
    const list = [...net.peers.values()]; if (!list.length) return note('No friend here yet', 'Send them the room code or link first.');
    const p = net.peers.get(uid) || (list.length === 1 ? list[0] : null);
    if (!p) return show('Play with whom?', null, c => { const r = el('div', 'du-row', c); for (const q of list) btn(r, q.name, () => pick(q.id)); btn(c, 'Back', closeCard, 'soft'); });
    show('Play with ' + p.name, 'Pick a game. ' + p.name + ' gets a card to accept.', c => { const r = el('div', 'du-row', c); for (const g of games()) btn(r, g.name, () => setup(g.id, p.id)); btn(c, 'Back', closeCard, 'soft'); });
  }
  function setup(sport, uid) {
    const g = game(sport), p = net.peers.get(uid); if (!g || !p) return pick(); let variant = g.online[0][0], mine = true;
    show(g.name + ' with ' + p.name, null, c => {
      const opts = (list, on, set) => { const r = el('div', 'du-row', c), bs = list.map(([k, n]) => btn(r, n, () => { set(k); bs.forEach((b, i) => b.setAttribute('aria-pressed', list[i][0] === k)); })); bs.forEach((b, i) => b.setAttribute('aria-pressed', list[i][0] === on)); };
      if (g.online.length > 1) opts(g.online.map(([k, n]) => [k, n]), variant, k => variant = k);
      opts([[true, SIDES[sport]?.[0] || 'I start'], [false, SIDES[sport]?.[1] || 'Friend starts']], mine, k => mine = k);
      if (g.online[0][2]) el('p', '', c, g.online[0][2]);
      const r = el('div', 'du-row', c); btn(r, 'Send invite', () => invite(uid, sport, variant, mine ? 'a' : 'b'), 'go'); btn(r, 'Back', () => pick(uid), 'soft');
    });
  }

  /* ---------- invites ---------- */
  function invite(uid, sport, variant, first, resume = null) {
    const p = net.peers.get(uid), g = game(sport); if (!p || !g) return note('Friend not here', 'They have left the room.'); G.audio?.unlock?.();
    if (p.ver !== PROTO) return note(p.name + ' needs to reload', 'Their game is a different version from yours. Ask your friend to reload the page (and reload yours too).');
    cancel(); const id = hex(6); pend = { id, uid, sport, variant, first, resume, t0: performance.now(), msg: { c: 'inv', i: id, sport, v: variant, f: first, s: crypto.getRandomValues(new Uint32Array(1))[0], ver: PROTO, r: resume } };
    toFriend(uid, pend.msg); if (!resume) show('Asking ' + p.name + '…', g.name + ': waiting for them to accept.', c => btn(c, 'Cancel', () => { cancel(); closeCard(); if (M?.over) G.fun.end(true); }, 'soft'));
  }
  function cancel() { if (pend) { toFriend(pend.uid, { c: 'can', i: pend.id }); pend = null; } }
  const answer = (uid, id, why) => { done.set(id, why || 'acc'); if (done.size > 60) done.delete(done.keys().next().value); toFriend(uid, why ? { c: 'dec', i: id, w: why } : { c: 'acc', i: id }); };
  function onInvite(p, m) {
    if (done.has(m.i)) { const w = done.get(m.i); return void toFriend(p.id, w === 'acc' ? { c: 'acc', i: m.i } : { c: 'dec', i: m.i, w }); }
    if (m.ver !== PROTO) { answer(p.id, m.i, 'ver'); return note(p.name + ' has another version', 'Ask your friend to reload the page (and reload yours too).'); }
    const g = game(m.sport); if (!g || !g.online.some(([k]) => k === m.v) || !['a', 'b'].includes(m.f) || int(m.s, 0, 2 ** 32 - 1) === null) return;
    if (asked?.m.i === m.i) return; const resume = m.r && typeof m.r === 'object' && JSON.stringify(m.r).length < 1800 && ['a', 'b'].includes(m.r.side) && m.r.snap && typeof m.r.snap === 'object' ? m.r : null;
    const accept = () => { asked = null; closeCard(); if (!begin({ id: m.i, uid: p.id, sport: m.sport, variant: m.v, first: m.f, seed: m.s, resume }, 'b')) answer(p.id, m.i, 'busy'); else answer(p.id, m.i); };
    // both pressed at once: one invite wins on both phones, the one from the smaller id
    if (pend && pend.uid === p.id) { if (net.id < p.id) return; const same = pend.sport === m.sport; pend = null; closeCard(); if (same) return accept(); }
    asked = { m, uid: p.id }; G.audio?.chime?.(2); G.audio?.meme?.('ding');
    const variant = g.online.find(([k]) => k === m.v)[1], side = YOU[m.sport]?.[m.f === 'b' ? 0 : 1] || '';
    show(resume ? 'Carry on with ' + p.name + '?' : p.name + ' wants to play', `${g.name}${g.online.length > 1 ? ', ' + variant : ''}.` + (resume ? ' Your match is waiting where it stopped.' : ` ${side}.`), c => {
      const r = el('div', 'du-row', c); btn(r, resume ? 'Carry on' : 'Accept', accept, 'go'); btn(r, 'Not now', () => { asked = null; closeCard(); answer(p.id, m.i, 'no'); }, 'soft');
    });
  }

  /* ---------- a match ---------- */
  function begin(o, side) {
    const p = net.peers.get(o.uid); if (!p) return false;
    if (G.missions?.current) { G.ui.toast('Finish your mission first, then ask again.', 'bad'); return false; }
    M = null; noWait(); noChat(); closeCard();
    if (!G.ui.playing) G.ui.enterGame?.(); else G.ui.closeAll?.(); if (G.fun.active) G.fun.end(true); G.trials?.active && G.trials.stop?.();
    const now = performance.now(), m = M = { id: o.id, sport: o.sport, side, foe: { id: p.id, name: p.name, look: p.look }, variant: o.variant, first: o.first, nOut: 0, out: [], nIn: 1, hold: new Map(), uN: 0, uIn: {}, on: {}, queue: [], seen: now, born: now, off: 0, best: 1e9, rtt: 0, pings: 0, lost: false, over: false };
    const D = m.duel = {
      me: side, id: o.id, sport: o.sport, variant: o.variant, first: o.first, seed: o.seed, resume: o.resume, name: net.name, look: net.look, foe: m.foe,
      get alive() { return M === m; }, get via() { const q = net.peers.get(m.foe.id); return q ? net.via(q) : 'none'; },
      // the other phone's choices are the only things that travel; each sport checks every number it gets
      send(t, d = {}) { if (M !== m) return; const it = { n: ++m.nOut, t, d, last: 0 }; m.out.push(it); stats.sent++; transmit(m, it); if (m.out.length > 250) m.out.shift(); },
      // quickly out of date (positions, aim): lost ones stay lost, and at most five a second through the server
      fast(t, d) { if (M !== m) return; const now = performance.now(); if (D.via !== 'direct') { if (now - (m.uAt?.[t] || 0) < 200) return; (m.uAt ||= {})[t] = now; } stats.fast++; toFriend(m.foe.id, { c: 'u', i: m.id, n: ++m.uN, t, d }); },
      on(t, fn) { m.on[t] = fn; m.queue = m.queue.filter(q => q.t !== t || (fn(q.d), false)); },
      rtt: () => Math.min(2, (m.rtt || net.peers.get(m.foe.id)?.rtt || 150) / 1000), now: () => performance.now() / 1000 + m.off,
      rng(key = '') { let h = (o.seed ^ 0x811c9dc5) >>> 0; for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0; return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
      // in a resumed match: was the side written as `letter` in the old one mine?
      was: letter => (letter === o.resume.side) === (side === 'a'),
      leave: why => ended(o.sport, why), over() { m.over = true; },
      buttons: () => { m.over = true; return [['Rematch', () => again(false)], ['Swap sides', () => again(true)], ['Done', () => G.fun.end(true)]]; },
    };
    const again = swap => { if (!net.peers.has(m.foe.id)) { G.ui.toast(m.foe.name + ' has left.'); return G.fun.end(true); } const mine = (m.first === 'a') === (side === 'a'); invite(m.foe.id, m.sport, m.variant, (swap ? !mine : mine) ? 'a' : 'b'); };
    if (!G.fun.start(o.sport, o.variant, D)) { M = null; return false; }
    for (let i = 0; i < 5; i++) setTimeout(() => ping(m), i * 180);
    return true;
  }
  const transmit = (m, it) => { it.last = performance.now(); toFriend(m.foe.id, { c: 'r', i: m.id, n: it.n, t: it.t, d: it.d, a: m.nIn - 1 }); };
  const ping = m => { if (M === m) toFriend(m.foe.id, { c: 'p', i: m.id, t0: performance.now() }); };
  const ackSoon = m => { if (m.ack) return; m.ack = setTimeout(() => { m.ack = 0; if (M === m) toFriend(m.foe.id, { c: 'k', i: m.id, a: m.nIn - 1 }); }, 25); };
  const acked = (m, a) => { if (Number.isSafeInteger(a)) m.out = m.out.filter(it => it.n > a); };
  function deliver(m, t, d) { stats.got++; if (m.on[t]) try { m.on[t](d); } catch (e) { console.warn('duel ' + t, e); } else { m.queue.push({ t, d }); if (m.queue.length > 60) m.queue.shift(); } }
  const plain = d => d && typeof d === 'object' && !Array.isArray(d) && JSON.stringify(d).length < 2600, TYPE = /^[a-z]{1,8}$/;

  function recv(p, x) {
    if (!x || typeof x !== 'object' || typeof x.c !== 'string' || typeof x.i !== 'string' || !/^[0-9a-f]{12}$/.test(x.i)) return;
    if (x.c === 'inv') return onInvite(p, x);
    if (x.c === 'acc') { if (pend && pend.id === x.i && pend.uid === p.id) { const o = pend; pend = null; if (!begin({ id: o.id, uid: p.id, sport: o.sport, variant: o.variant, first: o.first, seed: o.msg.s, resume: o.resume }, 'a')) { toFriend(p.id, { c: 'b', i: o.id, w: 'quit' }); } } return; }
    if (x.c === 'dec') { if (pend && pend.id === x.i) { const o = pend; pend = null; if (x.w === 'ver') note(p.name + ' needs to reload', 'Their game is a different version. Ask your friend to reload the page.'); else note(x.w === 'busy' ? p.name + ' is busy' : 'Not now', x.w === 'busy' ? 'They are in the middle of something. Ask again in a minute.' : p.name + ' said not now.'); if (M?.over) G.fun.end(true); if (o.resume && M) M.resumed = false; } return; }
    if (x.c === 'can') { if (asked?.m.i === x.i) { asked = null; closeCard(); G.ui.toast(p.name + ' took the invite back.'); } return; }
    const m = M; if (!m || x.i !== m.id || p.id !== m.foe.id) { // a match this page does not know: it was reloaded, or it is over
      if ((x.c === 'r' || x.c === 'p') && pend?.id !== x.i && done.get(x.i) !== 'no' && performance.now() - (p.goneAt || 0) > 3000) { p.goneAt = performance.now(); toFriend(p.id, { c: 'b', i: x.i, w: 'gone' }); } return; }
    back(m);
    if (x.c === 'r') {
      acked(m, x.a); if (!Number.isSafeInteger(x.n) || !TYPE.test(x.t) || !plain(x.d)) return; ackSoon(m);
      if (x.n < m.nIn || x.n > m.nIn + 200) return; m.hold.set(x.n, x); while (M === m && m.hold.has(m.nIn)) { const q = m.hold.get(m.nIn); m.hold.delete(m.nIn++); deliver(m, q.t, q.d); }
    } else if (x.c === 'u') { if (Number.isSafeInteger(x.n) && TYPE.test(x.t) && plain(x.d) && x.n > (m.uIn[x.t] || 0)) { m.uIn[x.t] = x.n; if (m.on[x.t]) deliver(m, x.t, x.d); } }
    else if (x.c === 'k') acked(m, x.a);
    else if (x.c === 'p') { if (Number.isFinite(x.t0)) toFriend(p.id, { c: 'q', i: m.id, t0: x.t0, t1: performance.now() }); }
    else if (x.c === 'q') { const now = performance.now(), t = now - x.t0; if (Number.isFinite(t) && t >= 0 && t < 10000 && Number.isFinite(x.t1)) { m.rtt = m.rtt ? m.rtt * .75 + t * .25 : t; m.pings++; m.best *= 1.02; if (t <= m.best && m.side === 'b') { m.best = t; m.off = (x.t1 + t / 2 - now) / 1000; } } }
    else if (x.c === 'b') lostMatch(m, x.w === 'gone' ? 'gone' : 'quit');
    else if (x.c === 'c') { const n = int(x.n, 0, CHAT.length - 1); if (n !== null && performance.now() - heardAt > 900) { heardAt = performance.now(); bubble(m.foe.name, n); } }
  }

  /* ---------- when the line goes quiet ---------- */
  function back(m) { m.seen = performance.now(); if (!m.lost || m.left) return; m.lost = false; noWait(); if (m.card) { m.card = false; closeCard(); } G.ui.toast(m.foe.name + ' is back.', 'good'); for (const it of m.out) it.last = 0; }
  function lostMatch(m, why) {
    if (M !== m) return; if (m.over) { if (why !== 'quiet') { m.left = true; G.ui.toast(m.foe.name + ' has left the match.'); } return; }
    if (why === 'gone') { m.needResume = true; resume(); } if (why === 'quit') m.left = true; if (m.lost && why === 'quiet') return; m.lost = true; G.audio?.meme?.('aww');
    const title = why === 'quit' ? m.foe.name + ' left the match' : why === 'gone' ? m.foe.name + ' reloaded the page' : m.foe.name + ' is not answering';
    const text = why === 'quit' ? 'Finish it against the computer from here, or stop.' : 'Their phone may be asleep or their network dropped. Wait, or finish against the computer.';
    noWait(); m.card = true; show(title, text, c => { const r = el('div', 'du-row', c); if (why !== 'quit') btn(r, 'Wait', () => { m.card = false; closeCard(); banner(m); }, 'go'); btn(r, 'Play the computer', computer); btn(r, 'Stop', () => { closeCard(); G.fun.end(true); }, 'soft'); });
  }
  function banner(m) { noWait(); wait = el('div', 'du-wait', document.body); el('span', '', wait, 'Waiting for ' + m.foe.name + '…'); btn(wait, 'Play computer', computer); }
  function computer() { const m = M; if (!m) return; closeCard(); noWait(); noChat(); toFriend(m.foe.id, { c: 'b', i: m.id, w: 'quit' }); M = null; game(m.sport)?.toComputer?.(); G.ui.toast('The computer takes over from ' + m.foe.name + '.'); }
  // the friend's page forgot the match: offer it again from where it stands
  function resume() {
    const m = M; if (!m || m.resumed || !m.needResume || m.over) return; const q = net.peers.get(m.foe.id) || [...net.peers.values()].find(q => q.name === m.foe.name), snap = game(m.sport)?.snapshot?.(); if (!q || !snap || q.ver !== PROTO) return;
    m.resumed = true; setTimeout(() => { if (M === m) invite(q.id, m.sport, m.variant, m.first, { side: m.side, snap }); }, 300);
  }
  function ended(sport, why) {
    const m = M; if (!m || m.sport !== sport) return; M = null; noWait(); noChat(); closeCard(); toFriend(m.foe.id, { c: 'b', i: m.id, w: 'quit' }); if (pend?.uid === m.foe.id) cancel();
  }

  /* ---------- chat ---------- */
  function bubble(who, n) { const [text, en] = CHAT[n], b = el('div', 'du-emo', document.body); if (en) el('span', '', b, `${who}: ${text}`); else { el('b', '', b, text); el('span', '', b, who); } setTimeout(() => b.remove(), 2100); G.audio?.meme?.(n === 7 ? 'laugh' : n === 11 ? 'applause' : n === 8 ? 'wow' : n === 9 ? 'sad' : 'pop'); }
  function chat() {
    if (chatBox) return noChat(); const m = M; if (!m) return; chatBox = el('div', 'du-chat', document.body); chatBox.addEventListener('pointerdown', e => e.stopPropagation());
    CHAT.forEach(([text, en], n) => { const b = el('button', en ? '' : 'e', chatBox, text); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); noChat(); if (performance.now() - saidAt < 1000 || M !== m) return; saidAt = performance.now(); toFriend(m.foe.id, { c: 'c', i: m.id, n }); bubble('You', n); }); });
    setTimeout(noChat, 6000);
  }

  setInterval(() => {
    const now = performance.now();
    if (pend) { if (now - pend.t0 > 40000) { const o = pend; cancel(); if (!o.resume) note('No answer', peerName(o.uid) + ' did not answer. Check that they have the game open.'); } else if (now - (pend.last || pend.t0) > 1400) { pend.last = now; toFriend(pend.uid, pend.msg); } }
    const m = M; if (!m) return;
    for (const it of m.out.slice(0, 12)) if (now - it.last > Math.max(550, m.rtt * 1.8 + 250)) { if (it.last) stats.resent++; transmit(m, it); }
    if (now - (m.pinged || 0) > 1500) { m.pinged = now; ping(m); }
    if (!m.lost && !document.hidden && !m.over && now - m.seen > 8000) lostMatch(m, 'quiet');
    // while it is quiet, keep testing our own sockets: one that looks open may be dead after a change of network
    if (m.lost && !m.left && now - (m.checked || 0) > 4000) { m.checked = now; net.relay?.check(); ping(m); }
  }, 250);

  return {
    PROTO, stats, pick, setup, invite, recv, chat, computer,
    get active() { return !!M; }, get match() { return M; },
    hides: () => !!M && G.fun?.active, // friends' walking figures stay off the field during a match
    // the same name back under a new identity is a reopened page; the same identity answers our pings with 'gone' if it forgot
    seen(p) { const m = M; if (!m || !m.lost || m.left || m.over || p.name !== m.foe.name) return; if (p.id !== m.foe.id) m.needResume = true; resume(); },
    lost(p, why) { if (pend?.uid === p.id) { pend = null; closeCard(); } if (asked?.uid === p.id) { asked = null; closeCard(); } if (M && M.foe.id === p.id && why === 'quit') lostMatch(M, 'quit'); else if (M && M.foe.id === p.id) lostMatch(M, 'quiet'); },
    woke() { if (M) { M.seen = performance.now(); for (const it of M.out) it.last = 0; ping(M); } },
    closed() { M && G.fun.end(true); pend = asked = M = null; closeCard(); noWait(); noChat(); },
  };
}
