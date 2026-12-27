// Things to show friends: one shared trial a day, a result to send, and a photo mode.
const URL_ = 'https://vansh287.github.io/gtaiisertvm/', LOOKS = [['Natural', 'none'], ['Golden', 'sepia(.35) saturate(1.45) contrast(1.05)'], ['Noir', 'grayscale(1) contrast(1.35)'], ['Vice', 'hue-rotate(-18deg) saturate(1.6) contrast(1.1)']];
export function createShare(G) {
  const make = (t, c, p, s) => { const e = document.createElement(t); e.className = c; if (s) e.textContent = s; p?.append(e); return e; };
  const clock = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
  // the same trial for everybody, changing at midnight in India
  const day = () => Math.floor((Date.now() + 19800000) / 864e5), today = () => G.trials.list[(day() * 7 + 3) % G.trials.list.length], date = () => new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
  let res = null, daily = false;
  G.on('trial-finish', r => { res = r; daily = r.id === today().id; if (daily) G.ui.toast(`Today's trial done in ${clock(r.time)}. Share it and start an argument.`); });
  async function send() {
    if (!res) return; const n = G.trials.list.find(t => t.id === res.id)?.name || 'a trial', text = `GTA IISER TVM, ${daily ? "today's trial (" + date() + ')' : 'time trial'}: ${n} in ${clock(res.time)}${res.medal ? ', ' + res.medal + ' medal' : ''}. Beat that: ${URL_}`;
    try { if (G.isTouch && navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); G.ui.toast('Result copied. Paste it to your friends.'); } } catch (e) { if (e.name !== 'AbortError') G.ui.toast('This browser did not allow sharing.'); }
  }
  const row = document.querySelector('.tr-end .tr-row'); if (row) { const b = make('button', 'tr-btn', row, 'Share'); b.type = 'button'; b.onclick = send; }

  // ---- photo mode: the world stops, drag to turn, buttons to zoom
  let box = null, yaw = 0, tilt = .2, dist = 4, look = 0, hud, onKey;
  function close() { if (!box) return; box.remove(); box = null; G.debug.eye = null; G.state.paused = false; hud.style.visibility = ''; G.renderer.domElement.style.filter = ''; removeEventListener('keydown', onKey, true); }
  function snap() {
    G.step(0); const src = G.renderer.domElement, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = src.width; c.height = src.height;
    g.filter = LOOKS[look][1]; g.drawImage(src, 0, 0); g.filter = 'none'; const s = Math.round(Math.min(c.width, c.height) / 16); g.font = `900 ${s}px Impact,Arial`; g.textAlign = 'right'; g.lineWidth = s / 7; g.strokeStyle = '#0e1b22'; g.fillStyle = '#f2a93b'; g.strokeText('GTA IISER TVM', c.width - s * .6, c.height - s * .6); g.fillText('GTA IISER TVM', c.width - s * .6, c.height - s * .6);
    return new Promise(ok => c.toBlob(async b => {
      const f = new File([b], 'gta-iiser-tvm.jpg', { type: 'image/jpeg' });
      try { if (G.isTouch && navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else { const a = make('a', '', document.body), u = window.URL.createObjectURL(b); a.href = u; a.download = f.name; a.click(); a.remove(); setTimeout(() => window.URL.revokeObjectURL(u), 5000); G.ui.toast('Photo saved.'); } } catch (e) { if (e.name !== 'AbortError') G.ui.toast('This browser did not allow sharing.'); }
      ok(b.size);
    }, 'image/jpeg', .92));
  }
  function photo() {
    if (box || !G.ui.playing) return; hud = document.querySelector('.hud'); hud.style.visibility = 'hidden'; G.state.paused = true; setTimeout(() => document.exitPointerLock?.(), 80);
    yaw = G.player.heading + .5; tilt = .15; dist = 3.4; look = 0; box = make('div', 'photo', document.body); const bar = make('div', 'photobar', box), add = (t, f) => { const b = make('button', 'tr-btn', bar, t); b.type = 'button'; b.onclick = f; return b; };
    add('Take photo', snap); const lb = add('Look: Natural', () => { look = (look + 1) % LOOKS.length; lb.textContent = 'Look: ' + LOOKS[look][0]; G.renderer.domElement.style.filter = LOOKS[look][1]; }); add('+', () => dist = Math.max(1.6, dist * .8)).ariaLabel = 'Closer'; add('-', () => dist = Math.min(14, dist * 1.25)).ariaLabel = 'Further'; add('Close', close);
    box.onpointerdown = e => { if (e.target === box) box.setPointerCapture(e.pointerId); }; box.onpointermove = e => { if (!box.hasPointerCapture(e.pointerId)) return; yaw -= e.movementX * .006; tilt = Math.max(-.25, Math.min(1.2, tilt + e.movementY * .005)); }; box.onwheel = e => { dist = Math.max(1.6, Math.min(14, dist * (e.deltaY > 0 ? 1.1 : .9))); };
    addEventListener('keydown', onKey = e => { e.stopImmediatePropagation(); if (e.code === 'Escape') close(); }, true);
    G.debug.eye = c => { const p = G.player.pos, x = p.x + Math.sin(yaw) * Math.cos(tilt) * dist, z = p.z + Math.cos(yaw) * Math.cos(tilt) * dist; let k = 1; if (G.physics.ray) k = Math.min(1, G.physics.ray(p.x, p.z, x, z) * .92); const qx = p.x + (x - p.x) * k, qz = p.z + (z - p.z) * k, floor = G.player.inside ? p.y + .3 : G.heightAt(qx, qz) + .3; c.position.set(qx, Math.max(floor, p.y + 1.35 + Math.sin(tilt) * dist * k), qz); c.lookAt(p.x, p.y + 1.25, p.z); };
  }
  return { photo, close, snap, send, today, daily() { if (G.missions.current) return G.ui.toast('Finish the mission first.'); const t = today(); if (G.trials.start(t.id)) G.ui.toast(`Trial of ${date()}: ${t.name}. Everybody gets the same one today.`); } };
}
