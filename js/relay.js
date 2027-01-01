// For the networks that refuse a direct link (many mobile ones): a very small MQTT 3.1.1 client over secure WebSocket to free public brokers.
// Messages are sealed with AES-GCM under a key made from the room code, the topic does not show the code, and nothing is retained.
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'], MAXB = 3600, te = new TextEncoder(), td = new TextDecoder();
const str = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; }, hex = a => [...a].map(b => b.toString(16).padStart(2, '0')).join('');
function packet(type, ...parts) {
  const n = parts.reduce((s, p) => s + p.length, 0), len = []; let x = n; do { const d = x % 128; x = x / 128 | 0; len.push(x ? d | 128 : d); } while (x);
  const out = new Uint8Array(1 + len.length + n); out[0] = type; out.set(len, 1); let o = 1 + len.length; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}
// one broker: connect, subscribe, publish (QoS 0), ping, and come back after a drop
function broker(url, topic, onData, onState, WS) {
  let ws = null, buf = new Uint8Array(0), open = false, dead = false, wait = 1000, timer = 0, born = 0, heard = 0, asked = 0;
  const set = v => { if (open !== v) { open = v; onState(); } };
  function retry() { if (dead || timer) return; set(false); const old = ws; ws = null; if (old) { old.onopen = old.onmessage = old.onclose = old.onerror = null; try { old.close(); } catch { } } timer = setTimeout(() => { timer = 0; connect(); }, wait); wait = Math.min(8000, wait * 2); }
  function connect() {
    if (dead) return; born = heard = performance.now(); asked = 0; buf = new Uint8Array(0);
    try { ws = new WS(url, 'mqtt'); } catch { return retry(); }
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => ws.send(packet(0x10, str('MQTT'), [4, 2, 0, 30], str('mm' + hex(crypto.getRandomValues(new Uint8Array(9))))));
    ws.onmessage = e => { heard = performance.now(); asked = 0; feed(new Uint8Array(e.data)); };
    ws.onclose = ws.onerror = () => retry();
  }
  function feed(chunk) {
    const all = new Uint8Array(buf.length + chunk.length); all.set(buf); all.set(chunk, buf.length); buf = all;
    for (;;) {
      if (buf.length < 2) return; let n = 0, m = 1, i = 1, d;
      do { if (i >= buf.length) return; d = buf[i++]; n += (d & 127) * m; m *= 128; } while (d & 128 && i < 5);
      if (n > 65536) return retry(); if (buf.length < i + n) return;
      const head = buf[0], body = buf.slice(i, i + n); buf = buf.slice(i + n); handle(head >> 4, head & 15, body); if (!ws) return;
    }
  }
  function handle(type, flags, body) {
    if (type === 2) { if (body[1] !== 0) return retry(); ws.send(packet(0x82, [0, 1], str(topic), [0])); }
    else if (type === 9) { if (body[2] === 128) return retry(); wait = 1000; set(true); }
    else if (type === 3) { if (flags & 1) return; const tl = body[0] << 8 | body[1]; if (td.decode(body.subarray(2, 2 + tl)) !== topic) return; onData(body.subarray(2 + tl + ((flags >> 1 & 3) ? 2 : 0))); } // a retained message is never believed
  }
  const beat = setInterval(() => {
    if (dead || !ws) return; const now = performance.now();
    if (!open) { if (now - born > 7000) retry(); return; }
    if (asked && now - asked > 6000 && now - heard > 6000) return retry();
    if (now - heard > 9000 && !asked) { asked = now; try { ws.send(new Uint8Array([0xC0, 0])); } catch { retry(); } }
  }, 2000);
  connect();
  return {
    get open() { return open; },
    publish(bytes) { if (!open) return false; try { ws.send(packet(0x30, str(topic), bytes)); return true; } catch { retry(); return false; } },
    // the phone came back from another app: a socket that looks open may be long dead
    check() { if (dead) return; if (!ws || ws.readyState > 1) { clearTimeout(timer); timer = 0; wait = 1000; connect(); } else if (open) { asked = performance.now() - 3000; heard = Math.min(heard, asked); try { ws.send(new Uint8Array([0xC0, 0])); } catch { retry(); } } },
    close() { dead = true; clearInterval(beat); clearTimeout(timer); if (ws) { try { if (open) ws.send(new Uint8Array([0xE0, 0])); ws.close(); } catch { } } open = false; },
  };
}

export async function createRelay(code, { app, id, onMsg, onState, WS = WebSocket }) {
  const base = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode(app + ' relay v1'), iterations: 80000 }, base, 384));
  const key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), topic = 'mm1/' + hex(bits.slice(32));
  const from = new Map(), stats = { out: 0, in: 0, dropped: 0 }; let seq = Date.now(), chainOut = Promise.resolve(), chainIn = Promise.resolve(), closed = false;
  const links = BROKERS.map((url, i) => broker(url, topic, b => { if (b.length > MAXB + 64 || b.length < 29) return void stats.dropped++; const copy = b.slice(); chainIn = chainIn.then(() => take(copy, i)); }, () => onState?.(), WS));
  // stale, repeated, oversized, too frequent and malformed messages all end here
  async function take(b, via) {
    let m; try { m = JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12)))); } catch { return void stats.dropped++; }
    if (closed || !m || typeof m.u !== 'string' || !/^[0-9a-f]{16}$/.test(m.u) || m.u === id || !Number.isSafeInteger(m.s) || !Number.isFinite(m.t) || typeof m.k !== 'string') return;
    const now = performance.now(); let p = from.get(m.u); if (!p) { if (from.size > 24) return; from.set(m.u, p = { max: 0, seen: new Set(), skew: Infinity, tokens: 80, at: now, via: [0, 0] }); }
    p.via[via] = now;
    if (m.s <= p.max - 200 || p.seen.has(m.s)) return void stats.dropped++; // the same message through the second broker
    const skew = Date.now() - m.t; p.skew = Math.min(p.skew, skew); if (skew - p.skew > 12000) return void stats.dropped++;
    p.tokens = Math.min(80, p.tokens + (now - p.at) * .05); p.at = now; if (p.tokens < 1) return void stats.dropped++; p.tokens--;
    p.seen.add(m.s); if (m.s > p.max) p.max = m.s; if (p.seen.size > 300) for (const s of p.seen) if (s <= p.max - 200) p.seen.delete(s);
    if (Array.isArray(m.to) && !m.to.includes(id)) return;
    stats.in++; onMsg(m.u, m.k, m.d);
  }
  return {
    stats, brokers: BROKERS, get open() { return links.some(l => l.open); },
    // to: list of player ids, or null for everybody in the room
    send(k, d, to = null) {
      if (closed || !links.some(l => l.open)) return false;
      const body = te.encode(JSON.stringify({ u: id, s: ++seq, t: Date.now(), k, to, d })); if (body.length > MAXB) return false;
      const now = performance.now(); let use = null;
      if (to) { use = new Set(); for (const u of to) { const p = from.get(u), i = p ? links.findIndex((l, j) => l.open && now - p.via[j] < 15000 && p.via[j]) : -1; if (i < 0) { use = null; break; } use.add(i); } }
      stats.out++;
      chainOut = chainOut.then(async () => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, body)), out = new Uint8Array(12 + c.length); out.set(iv); out.set(c, 12); links.forEach((l, i) => { if (!use || use.has(i)) l.publish(out); }); }).catch(() => { });
      return true;
    },
    check() { for (const l of links) l.check(); },
    close() { closed = true; chainOut.then(() => { for (const l of links) l.close(); }); },
  };
}
