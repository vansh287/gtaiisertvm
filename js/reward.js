// Money and CGPA count to their new value while the change flies up from the counter.
export function createReward(G, hud, moneyEl, cgpaEl) {
  const have = { money: null, cgpa: null }, shown = {};
  function fly(at, text, bad) {
    const r = at.getBoundingClientRect(), e = document.createElement('div'); e.className = 'fly' + (bad ? ' bad' : ''); e.textContent = text;
    e.style.right = Math.max(4, innerWidth - r.right) + 'px'; e.style.top = r.bottom - 4 + 'px'; hud.appendChild(e); setTimeout(() => e.remove(), 1300);
  }
  const out = [0, 0];
  return (money, cgpa, dt) => {
    for (const [k, v, at, min] of [['money', money, moneyEl, .5], ['cgpa', cgpa, cgpaEl, .005]]) {
      if (have[k] === null) have[k] = shown[k] = v;
      const d = v - have[k];
      if (Math.abs(d) >= min) { have[k] = v; fly(at, (d > 0 ? '+' : '-') + (k === 'money' ? '₹' + Math.round(Math.abs(d)) : Math.abs(d).toFixed(2)), d < 0); }
      shown[k] += (v - shown[k]) * Math.min(1, dt * 7); if (Math.abs(v - shown[k]) < min) shown[k] = v;
    }
    out[0] = shown.money; out[1] = shown.cgpa; return out;
  };
}
