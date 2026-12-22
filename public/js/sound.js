/* The valley breathing, and the wind inside Elouise. Made on the spot from noise; nothing is recorded, and nothing plays until asked. */
window.Air = (function () {
  let c, out, fire, wind, rev, noise, timer, on = false, inside = false;
  const build = () => {
    c = new (window.AudioContext || window.webkitAudioContext)(); const sr = c.sampleRate;
    out = c.createGain(); out.gain.value = 0; const lim = c.createDynamicsCompressor(); out.connect(lim); lim.connect(c.destination);
    fire = c.createGain(); wind = c.createGain(); wind.gain.value = 0; fire.connect(out); wind.connect(out);
    noise = c.createBuffer(1, sr * 7, sr); const d = noise.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { b = (b + (Math.random() * 2 - 1) * 0.02) / 1.02; d[i] = b * 3.4; }
    const bed = (to, type, f, q, g, rate, wob, sweep) => {
      const s = c.createBufferSource(), l = c.createBiquadFilter(), a = c.createGain(); s.buffer = noise; s.loop = true;
      l.type = type; l.frequency.value = f; l.Q.value = q; a.gain.value = g; s.connect(l); l.connect(a); a.connect(to); s.start(0, Math.random() * 6);
      const o = c.createOscillator(), og = c.createGain(); o.frequency.value = rate; og.gain.value = g * wob; o.connect(og); og.connect(a.gain); o.start();
      if (sweep) { const w = c.createOscillator(), wg = c.createGain(); w.frequency.value = rate * 0.63; wg.gain.value = sweep; w.connect(wg); wg.connect(l.frequency); w.start(); }
    };
    // one long breath every eleven seconds, eight of them to the eighty-eight
    bed(fire, 'lowpass', 58, 0.9, 1.55, 1 / 11, 0.62); bed(fire, 'bandpass', 150, 0.5, 0.42, 1 / 22, 0.5, 40); bed(fire, 'bandpass', 520, 0.35, 0.10, 1 / 17, 0.6, 120);
    bed(wind, 'bandpass', 430, 1.6, 1.5, 0.083, 0.6, 190); bed(wind, 'bandpass', 980, 5, 1.3, 0.117, 0.8, 330); bed(wind, 'lowpass', 160, 0.4, 0.55, 0.05, 0.4);
    [[36.7, 0.11, 1 / 11], [55, 0.040, 1 / 22], [73.6, 0.014, 1 / 29]].forEach((h) => { const o = c.createOscillator(), a = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.frequency.value = h[0]; a.gain.value = h[1]; l.frequency.value = h[2]; lg.gain.value = h[1] * 0.6; l.connect(lg); lg.connect(a.gain); l.start(); o.connect(a); a.connect(fire); o.start(); });
    const ir = c.createBuffer(2, sr * 5, sr); for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); let y = 0; for (let i = 0; i < x.length; i++) { y += ((Math.random() * 2 - 1) - y) * 0.16; x[i] = y * Math.pow(1 - i / x.length, 3); } }
    rev = c.createConvolver(); rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 1.1; rev.connect(rg); rg.connect(fire);
  };
  // skin cooling and cracking, somewhere off in the dark. Not often
  const crack = () => {
    const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(), n = 0.02 + Math.random() * 0.06;
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = 700 + Math.random() * 2200; f.Q.value = 1.4; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.4 + Math.random() * 0.9, t + 0.004); a.gain.exponentialRampToValueAtTime(0.0001, t + n);
    s.connect(f); f.connect(a); a.connect(rev); s.start(t, Math.random() * 6, n + 0.05);
    if (Math.random() < 0.12) heave(0.22);
    timer = setTimeout(crack, 500 + Math.random() * 5200);
  };
  const heave = (g) => {
    if (!c || !on) return; const t = c.currentTime, o = c.createOscillator(), a = c.createGain(); o.frequency.setValueAtTime(62, t); o.frequency.exponentialRampToValueAtTime(27, t + 0.7);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.05); a.gain.exponentialRampToValueAtTime(0.0001, t + 1.5); o.connect(a); a.connect(fire); a.connect(rev); o.start(t); o.stop(t + 1.6);
  };
  const mix = () => { if (!c) return; const t = c.currentTime; fire.gain.setTargetAtTime(inside ? 0.04 : 1, t, 0.6); wind.gain.setTargetAtTime(inside ? 1 : 0, t, 0.6); };
  return {
    toggle() { on = !on; if (on && !c) build(); clearTimeout(timer); if (on) { c.resume(); crack(); } mix(); out.gain.setTargetAtTime(on ? 0.8 : 0, c.currentTime, on ? 0.9 : 0.15); return on; },
    inside(x) { inside = x; mix(); }, heave, get level() { return out; }, get ctx() { return c; }
  };
})();
