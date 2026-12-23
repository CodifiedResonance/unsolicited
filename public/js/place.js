/* Where you are. First the ring, its name, and the man. Then through it, out over the river, and at the end back, under the sky. */
(function () {
  const $ = (s) => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
  const ramp = (a, b, x) => { const k = clamp((x - a) / (b - a)), e = 0.12; return k < e ? k * k / (2 * e * (1 - e)) : k > 1 - e ? 1 - (1 - k) * (1 - k) / (2 * e * (1 - e)) : (k - e / 2) / (1 - e); };        // straight, with the ends rounded off
  // the sound is put away for now: js/sound.js is still here, it is just not loaded
  const Air = window.Air || { heave() {}, inside() {} };
  const IMG = 'img/', hero = RIVER.hero, doc = document.documentElement;
  // the valley as it was modelled: eye height, distances, the size of the slab and the picture sunk in it
  const CZ = 9, D0 = 18, SD = 34, SW = 18.258, SH = 15.65, SB = 0.275, PIC = [0.0591, 0.10486, 0.9409, 0.8802];
  // him: where his feet are on the rock, and how the cut-out sits round them
  const MAN = { x: -2.05, y: 12.9, z: 1.60, tall: 1.86 }, MX = MAN.x * D0 / MAN.y, MZ = CZ - (CZ - MAN.z) * D0 / MAN.y, UR = MAN.tall * D0 / MAN.y / 3.372; // UR: metres on the plane for one ring radius
  const CUT = [-0.6449, -0.5594, 0.6543, 2.8972], FEET = [0.0087, 2.860];
  const manBox = [MX + (CUT[0] - FEET[0]) * UR, MZ - (CUT[3] - FEET[1]) * UR, MX + (CUT[2] - FEET[0]) * UR, MZ - (CUT[1] - FEET[1]) * UR];
  const days = Math.max(0, (Date.now() - Date.parse(RIVER.since)) / 864e5);
  const next = RIVER.next, under = [{ at: next.at, w: next.w, most: 0, risen: 0 }, ...RIVER.under].map((u) => [u.at[0], u.at[1], u.w, Math.min(u.most, u.risen + RIVER.creep * days)]), U = new Float32Array(under.flat());

  let vh = 1, vw = 1, title = 1; const top = {}; // title: how far down the screen the film's name sits
  const measure = () => { vh = $('#stage').offsetHeight || innerHeight; vw = doc.clientWidth || innerWidth; ['valley', 'elouise', 'under', 'sky'].forEach((k) => { top[k] = document.getElementById(k).offsetTop / vh; }); title = $('.film h2').offsetTop / vh; };
  measure(); addEventListener('resize', measure); addEventListener('load', measure); if (document.fonts) document.fonts.ready.then(measure);
  document.querySelectorAll('[data-next]').forEach((n) => { n.textContent = next[n.dataset.next]; });
  document.querySelectorAll('[data-hero]').forEach((n) => { n.textContent = hero[n.dataset.hero]; }); document.querySelectorAll('[data-line]').forEach((n) => { n.textContent = hero.line[+n.dataset.line]; });

  // goal: where the page is scrolled to. y: where the camera has got to. Both in screens
  let goal = 0, y = 0, first = true, clock = 0, lit = 0, word = 0, man = 0, go = 0, rise = 0, cool = 0, up2 = 0, cool2 = 0, world = 0, opening = 0, turn = 0, sink = 0, stirs = [0, 0, 0, 0];
  const cam = { x: 0, y: 0, w: 10, peak: 0 }, tall = () => vw / vh < 0.7, mark = $('#mark'), touches = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], finger = matchMedia('(pointer: coarse)');
  // everything on the page hangs off the hand that scrolls it. Nothing here runs ahead of it, lags behind it, or finishes by itself
  const HOLD = 0.44; let cap = HOLD; // as far as anybody gets before there is somewhere to go

  // the ring's own framing: close while it is only a ring, easing back as he appears so he fits, head to boots
  const homeRing = () => { const a = vw / vh; return a < 1 ? [Math.max(1.43, 3.1 * a), 0.415] : [2.62 * a, 0.348]; };
  const ringHalf = () => { const a = vw / vh; return mix(a < 1 ? 1.16 : 1.62 * a, homeRing()[0], man); }, ringAt = () => mix(vw < vh ? 0.445 : 0.465, homeRing()[1], man);

  // how far the ring has opened. It passes the corners of the screen at the same moment on a phone and on a wide one, and until then the wall round it stays solid
  const zoomAt = (g) => { const a = vw / vh, [rw, rc] = homeRing(), far = Math.hypot(0.5, Math.max(rc, 1 - rc) / a) * 2 * rw; return Math.exp(Math.pow(g, 1.35) * Math.max(2.1, Math.log(far) / 0.655)); }, solid = () => (shape === 'wide' ? 0.52 : 0.34);

  // where the camera is for a given place on the page
  const look = () => {
    // on a wide screen there is always rock under his boots, however short the window is
    const a = vw / vh, h = (w) => w / a, wide = Math.min(15.4, Math.max(Math.min(14.2, Math.max(6.1, 13.3 * a)), 7.98 * a)), near = Math.min(15.4, Math.max(wide * 0.93, 6.95 * a)), low = a < 0.7 ? -9.5 : -6, side = a < 0.7 ? 7.6 : 15.5, [rw, rc] = homeRing(), g = calm.matches ? 1 : go;
    // start exactly where the picture of him leaves off, so he does not move while everything round him does
    const w0 = rw * UR, x0 = MX - FEET[0] * UR, z0 = MZ + FEET[1] * UR + (rc - 0.5) * 2 * h(w0), home = a < 1 ? 5.3 : Math.min(6.0, h(wide) - 2.1);
    let w = Math.exp(mix(Math.log(w0), Math.log(wide), smooth(0, 1, Math.pow(g, 1.25)))), q = (w - w0) / Math.max(1e-4, wide - w0), x = mix(x0, a < 1 ? -0.35 : -1.2, q), z = mix(z0, home, q);
    const e = smooth(top.elouise - 0.6, top.elouise + 1.2, y); w = mix(w, a < 1 ? wide * 0.985 : near, e); z = mix(z, a < 1 ? clamp((title - 0.018 - 0.5) * 2 * h(w) + MZ, 1.7, 3.75) : Math.min(5.45, h(near) - 2.0), e); x = mix(x, a < 1 ? -0.2 : -2.3, e);
    // then down to the nearest bend, where the second one is
    const d = smooth(top.under - 0.15, top.under + 1.35, y), fw = a < 1 ? Math.min(wide * 0.63, 5.0) : Math.max(near * 0.62, 4.9 * a); w = mix(w, fw, d); z = mix(z, 2.75, d); x = mix(x, a < 1 ? next.at[0] * D0 / next.at[1] - 0.05 : next.at[0] * D0 / next.at[1] - fw * 0.30, d);
    const u = smooth(top.sky - 1.15, top.sky - 0.04, y); w = mix(w, wide, u); x = mix(x, 0, u); z = mix(z, a < 1 ? 12.4 : 10.6, u);
    if (g > 0.35) { x = clamp(x, -side + w, side - w); if (w >= side) x = 0; z = Math.max(z, low + h(w) - (a < 1 ? 2.05 * e * (1 - d) : 0)); }
    if (flat) { const p = Loops.plate; w = Math.min(w, (p[1] - p[0]) / 2, (p[3] - p[2]) / 2 * a); x = clamp(x, p[0] + w, p[1] - w); z = clamp(z, p[2] + h(w), p[3] - h(w)); }      // never past the edge of what was filmed
    cam.w = w; cam.x = x; cam.y = z;
    cam.peak = a < 1 ? 0 : clamp(12.75 - (home + 0.85 * h(wide)), 0, 1.6) * (1 - e);   // on a short window the mountain sits lower, so there is sky over it
  };
  const toScreen = (X, Z) => [((X - cam.x) / (2 * cam.w) + 0.5) * vw, (0.5 - (Z - cam.y) * (vw / vh) / (2 * cam.w)) * vh];
  const toLava = (px, py) => { const X = cam.x + (px / vw - 0.5) * 2 * cam.w, Z = cam.y + (0.5 - py / vh) * 2 * cam.w / (vw / vh); if (Z > CZ - 0.9) return null; const d = D0 * CZ / (CZ - Z); return [X * d / D0, d]; };
  const picRect = () => { const s = (1 - rise) * (SH + SB + 0.6), k = D0 / SD, X = (u) => (u - 0.5) * SW * k, Z = (q) => CZ + (SB + (1 - q) * SH - s - CZ) * k; const a = toScreen(X(PIC[0]), Z(PIC[1])), b = toScreen(X(PIC[2]), Z(PIC[3])); return [a[0] / vw, a[1] / vh, b[0] / vw, b[1] / vh]; };

  /* ---- what is drawn ---- */
  const G = engine($('#c')), cut = () => (tall() ? 'tall' : 'wide'), BOX = { tall: [-7.6, 7.6, -9.5, 20], wide: [-15.5, 15.5, -6, 16] };
  // the wall he stands in front of: his picture as it is on a phone, carried on to either side for a wide screen
  const WALL = { tall: [[513.8, 626.1, 254], [1024, 1536, 0]], wide: [[1098.94, 500.78, 203.2], [2195, 1229, 1]] }, wall = (s) => ['C', { url: IMG + (s === 'tall' ? 'ring-man.jpg' : 'ring-wide.jpg'), wrap: 'mirror' }];
  const rock = (s) => [['R1', { url: IMG + s + '-lava.jpg' }], ['R2', { url: IMG + s + '-night.jpg' }], ['R3', { url: IMG + s + '-form.jpg' }]];
  const NEED = { ring: [['portal'], ['L', 'A', 'C']], word: [['portal'], ['B', 'N']], man: [['portal'], ['M']], valley: [['valley'], ['L', 'M', 'S', 'E', 'K', 'X4', 'F', 'R1', 'R2', 'R3', 'T', 'Y', 'W', 'Q']], film: [['film'], ['L', 'E']] };
  if (!G.dead && !G.quiet) NEED.ring[0] = ['portal', 'valley', 'film'];        // a browser that stops the page while it builds: let it do all of that in the dark, before the ring is lit
  const has = (k) => !G.dead && G.has(...NEED[k]);
  let shape = cut(), turning = false, warmed = false, gauged = false, asked = 0;
  const pic = (n, f, o) => G.picture(n, Object.assign({ url: IMG + f }, o));
  // fetched in the order they are needed, and nothing else on the line until the ring is lit
  const ask = [() => {
    pic('A', 'ring-blank.jpg', { first: true }); pic('L', 'lava.jpg', { first: true, wrap: 'tile', sharp: true }); const [n, s] = wall(shape); G.picture(n, Object.assign({ first: true }, s));
    G.shader('portal', SCENES.portal); G.shader('valley', SCENES.valley, true); G.shader('film', SCENES.elouise);
  }, () => { pic('N', 'name.png', { first: true }); pic('B', 'ring-word.jpg', { first: true }); pic('M', 'man.webp', { first: true }); }, () => {
    rock(shape).forEach(([n, s]) => G.picture(n, s)); G.picture('T', { urls: [0, 1, 2, 3, 4].map((i) => IMG + 'skin-' + i + '.jpg'), wrap: 'tile', sharp: true }); G.picture('Y', { url: IMG + 'stir.png', h: 64, wrap: 'tile', mip: false });
    pic('S', 'slab.jpg'); pic('E', 'elouise.jpg'); pic('K', 'volcano.jpg'); pic('X4', 'shards.jpg'); pic('F', 'footballer.jpg'); G.picture('Q', FLOW.heat()); G.picture('W', { later: true }); FLOW.field((f) => G.picture('W', f));
  }];
  const more = () => { if (asked === 0 || (asked === 1 && has('ring')) || (asked === 2 && G.has([], ['N', 'B', 'M']))) ask[asked++](); };
  if (!G.dead) more();
  G.onlost = () => { warmed = false; };
  const standing = () => { if (go > 0 && !calm.matches) { const p = toScreen(manBox[0], manBox[3]), q = toScreen(manBox[2], manBox[1]); return [p[0] / vw, p[1] / vh, q[0] / vw, q[1] / vh]; } const hw = ringHalf(), cy = ringAt(), a = vw / vh, sx = (p) => 0.5 + p / (2 * hw), sy = (p) => cy + p * a / (2 * hw); return [sx(CUT[0]), sy(CUT[1]), sx(CUT[2]), sy(CUT[3])]; };
  const ring = (set) => {
    const [gc, cs] = WALL[shape]; set('gc', gc[0], gc[1], gc[2]); set('cs', cs[0], cs[1], cs[2]);
    const hw = ringHalf(), cy = ringAt();
    set('hw', hw); set('cy', cy); set('zoom', calm.matches ? 1 : zoomAt(go)); set('solid', solid() + 0.01); set('lightup', lit); set('word', word); set('man', man); set('go', go); set('fade', calm.matches ? smooth(0.15, 0.85, go) : smooth(0.86, 1, go));
    // once the wall starts to go, he is carried by the valley's camera instead: same place, same size, then smaller
    const r = standing(); set('mr', r[0], r[1], r[2], r[3]);
  };
  const valley = (set) => {
    const b = BOX[shape]; set('cam', cam.x, cam.y, cam.w); set('box', b[0], b[1], b[2], b[3]); set('mp', manBox[0], manBox[1], manBox[2], manBox[3]); set('ex', calm.matches ? 1 : smooth(0.26, 1, go)); set('rise', rise); set('cool', cool); set('film', 1); set('fb', next.at[0], next.at[1], next.w, up2); set('fc', cool2, stirs[0]); set('peak', cam.peak);
    set('U', U); set('stir', stirs[0], stirs[1], stirs[2], stirs[3]); set('touch', new Float32Array(touches.flat()));
  };
  let from = [0, 0, 1, 1], pan = 0.3, panTo = 0.3, inside = 0, drag = null, dir = 1, sway = 0;
  const film = (set) => {
    const a = vw / vh, e = 1 - Math.pow(1 - clamp(world), 3), push = 1.03 + 0.03 * Math.sin(sway / 23), hf = Math.max(0.68, a / 1.3269) * push, wf = 1.3269 * hf / a, y1 = a < 1 ? 1.005 : Math.min(1 + (hf - 1) * 0.80, hf), y0 = y1 - hf, x0 = -(wf - 1) * pan, to = [x0, y0, x0 + wf, y1];
    set('rc', mix(from[0], to[0], e), mix(from[1], to[1], e), mix(from[2], to[2], e), mix(from[3], to[3], e)); set('open', smooth(0.25, 1, world) >= 0.999 ? 1 : smooth(0.35, 1, world)); set('edge', opening ? Math.pow(Math.sin(Math.PI * clamp(world)), 2) * 0.3 : 0); set('view', pan * (wf - 1), 0, wf, 0);
    set('rage', 0.85 + 0.45 * smooth(3.4, 7.5, inside)); // it burns harder as the second half of the line lands
  };

  /* ---- the clock ---- */
  // draw on every beat of the screen, or every second one if it beats very fast. An uneven rhythm looks worse than a slower one
  let last = 0, beat = 0, tickAt = 0, every = 1, count = 0; const beats = [], idle = [];
  const rhythm = (now) => { const g = now - beat; beat = now; if (!shown && !flat && g > 3 && g < 60 && idle.length < 60) idle.push(g); if (g > 3 && g < 60) { beats.push(g); if (beats.length === 40) { const m = beats.slice().sort((a, b) => a - b)[8]; every = Math.max(1, Math.floor(16.7 / m + 0.25)); tickAt = Math.min(17, m * every); beats.length = 0; } } return ++count % every === 0; };
  const css = (() => { const was = {}; return (sel, k, v) => { const id = sel + k; if (was[id] !== v) { was[id] = v; $(sel).style[k] = v; } }; })();
  const forms = [...document.querySelectorAll('.under-it')]; let shown = false, flat = false, kept = 0, been = false;

  const tick = (now) => {
    requestAnimationFrame(tick); if (!rhythm(now)) return;
    const real = last ? (now - last) / 1000 : 0.016, dt = Math.min(0.1, real); if (last) G.pace && G.pace(now - last, tickAt || 16.7); last = now;
    if (!G.dead && !G.lost) { G.pump(); if (asked < 3) more(); }
    // if the graphics were taken away and given back, the filmed version stays until the live one is whole again
    // nobody is left standing at the ring: if the valley is still being built a moment after somebody wants to go in, they go in on film, and the live one takes over when it is whole
    kept = !flat && man >= 1 && scrollY / vh > 0.46 && !has('valley') ? kept + real : 0;
    const able = !G.dead && !G.lost && !G.slow && kept < 2.5, live = able && (!flat || (has('ring') && ((y < 0.46 && goal <= 0.46) || has('valley')))); if (live === flat) { flat = !live; doc.classList.toggle('flat', flat); if (flat) Loops.on(cut()); else Loops.off(); }

    /* the opening: an empty ring, then its name, then him. Scrolling hurries it; nothing skips it */
    goal = scrollY / vh; if (first && goal > 0.9) { first = false; been = true; clock = 99; }        // back again, half way down, or a link straight to her: he has already been
    if (flat ? Loops.ready() : has('ring')) clock += Math.min(0.5, real);
    if (!flat && !been) { if (!has('word')) clock = Math.min(clock, 2.7); if (!has('man')) clock = Math.min(clock, 6.0); }
    // left alone, it comes up in its own time. Scrolled, it comes up as fast or as slowly as the scrolling
    { const s = goal / 0.42, w1 = Math.max(smooth(2.7, 4.9, clock), flat || has('word') ? smooth(0.02, 0.45, s) : 0), m1 = Math.max(smooth(6.0, 8.7, clock), flat || has('man') ? smooth(0.42, 1, s) : 0), k = 1 - Math.exp(-dt * 7); lit = Math.max(clamp(clock / 2.5), smooth(0, 0.25, s)); word += (w1 - word) * k; man += (m1 - man) * k; if (w1 === 1 && word > 0.995) word = 1; if (m1 === 1 && man > 0.995) man = 1; if (been) word = man = 1; }
    if (!flat && !warmed && clock > 1 && has('valley')) { warmed = true; look(); G.warm('valley', valley); }
    if (!flat && warmed && !gauged && clock > 1.3 && goal < 0.05) { gauged = true; const k = [y, rise, cool]; y = top.elouise + 1; rise = 0.9; cool = 1; look(); G.gauge('valley', (set) => { valley(set); set('ex', 1); }, Math.max(tickAt || 16.7, G.held)); [y, rise, cool] = k; look(); }

    /* the camera is where the page is. Exactly, at every point, up or down */
    const ready = man > 0.6 && (flat || (has('valley') && warmed)); if (!ready && y <= HOLD) cap = HOLD; else if (cap < 90) { cap += dt * 1.1; if (cap >= goal) cap = 99; }
    y = Math.min(goal, cap);
    if (been) { y = goal; cap = 99; if (ready) been = false; }        // nothing to walk through: be there
    go = clamp((y - 0.10) / (top.valley + 0.14)) * man; look();

    // up out of the lava as far as the page is scrolled, and no further; and before the end, back down into it
    sink = ramp(top.under - 0.62, top.under + 0.62, y);
    const want = hero.risen * ramp(top.elouise - 0.95, top.elouise + 0.22, y) * (1 - sink); rise += (want - rise) * (1 - Math.exp(-dt * 9)); if (Math.abs(want - rise) < 0.0004) rise = want;
    const out = rise / hero.risen; cool = Math.min(clamp(cool + dt * (out > 0.9 ? 0.24 : -0.5)), smooth(0.42, 0.94, out));      // it only cools once it is clear, and takes the heat back as it goes under
    // the river has one at a time: she goes under, and then the second one comes up. It goes back the same way
    const end = ramp(top.sky - 1.45, top.sky - 0.30, y), w2 = next.risen * ramp(top.under + 0.35, top.under + 1.75, y) * (1 - end); up2 += (w2 - up2) * (1 - Math.exp(-dt * 9)); if (Math.abs(w2 - up2) < 0.0003) up2 = w2;
    const o2 = up2 / next.risen; cool2 = Math.min(clamp(cool2 + dt * (o2 > 0.9 ? 0.20 : -0.5)), smooth(0.5, 0.96, o2));
    for (let i = 1; i < under.length; i++) U[i * 4 + 3] = under[i][3] * (1 - end);
    stirs = stirs.map((q) => q * Math.exp(-dt * 0.36)); touches.forEach((z) => { if (z[3] > 0.002) { z[2] += dt; z[3] *= Math.exp(-dt * 0.7); } else z[3] = 0; });
    if (opening) { if (flat || has('film')) world = Math.min(1, world + dt / 1.5); } else if (world > 0) { world = Math.max(0, world - dt / 1.05); if (world === 0) $('#world').hidden = true; }
    if (opening || world > 0) { inside = opening ? inside + dt : 0; sway += dt; pan += (panTo - pan) * Math.min(1, dt * 3); if (!drag) panTo = clamp(panTo + dt * 0.0035 * dir * (calm.matches ? 0.5 : 1)); if (panTo >= 1) dir = -1; if (panTo <= 0) dir = 1; }

    /* draw it */
    if (!flat && has('ring') && (!been || has('valley'))) {
      const river = go > 0 && has('valley'), mode = world >= 1 ? 'film' : river ? 'valley' : 'ring';
      G.open(mode, now); if (world < 1) { if (river) { let part = null; if (go < solid() && !calm.matches) { G.wipe(); const z = zoomAt(go) * 1.12 / (2 * ringHalf()), a = vw / vh; part = [0.5 - z, 1 - ringAt() - z * a, 2 * z, 2 * z * a]; } G.draw('valley', false, valley, part); } if (go < 1) { if (!river) G.wipe(); G.draw('portal', river, ring); } } if (world > 0 && has('film')) G.draw('film', world < 1, film); G.close();
      if (!shown) { shown = true; $('#c').classList.add('live'); const q = idle.sort((a, b) => a - b)[1]; if (idle.length > 7 && q > 26) G.held = q; }   // slow before there was anything to draw: the browser is holding the page back
      if (tall() !== (shape === 'tall') && !turning && has('valley')) { turning = true; const s = cut(); G.swap([wall(s), ...rock(s)], () => { shape = s; turning = false; }); }
    } else if (shown && !flat) { shown = false; $('#c').classList.remove('live'); }
    if (flat) { if (Loops.shape !== cut()) Loops.on(cut()); shown = false; $('#c').classList.remove('live'); if (Loops.ready() || clock > 0) Loops.draw({ lit, word, man, go, zoom: calm.matches ? 1 : zoomAt(go), hw: ringHalf(), cy: ringAt(), solid: solid() + 0.01, cam, rise, cool, up2, cool2, stir: stirs[0], world, from, him: standing(), calm: calm.matches }); }

    /* the words, and what can be touched */
    const n3 = (x) => x.toFixed(3); css('.enter', 'opacity', n3(smooth(8.2, 9.6, clock) * (1 - smooth(0.01, 0.16, Math.max(y, Math.min(goal, 0.2)))))); css('.enter', 'visibility', y > 0.17 ? 'hidden' : 'visible'); css('.enter', 'pointerEvents', clock < 8.2 ? 'none' : 'auto');
    css('.opening', 'opacity', n3(smooth(1.38, 1.72, y) * (1 - smooth(top.elouise - 1.0, top.elouise - 0.66, y)))); css('#elouise .film', 'opacity', n3(smooth(top.elouise - 1.15, top.elouise - 0.35, y) * (1 - smooth(top.under - 1.0, top.under - 0.72, y))));
    { const o = smooth(top.under + 0.85, top.under + 1.5, y) * (1 - smooth(top.sky - 1.45, top.sky - 1.1, y)); css('.film.two', 'opacity', n3(o)); }
    if (!mark.hidden) { const o = smooth(top.sky - 0.34, top.sky - 0.06, y); css('.mark', 'opacity', n3(o)); css('.mark', 'visibility', o < 0.02 ? 'hidden' : 'visible'); }
    doc.classList.toggle('past', y > 1.25); doc.classList.toggle('low', y > top.elouise - 0.55 && y < top.sky - 1.2);
    const near = y > top.under - 0.7 && y < top.sky - 0.6 && !opening, slabAt = near && picRect();
    forms.forEach((b, i) => { let vis = false, p; if (near) { const u = under[i]; p = toScreen(u[0] * D0 / u[1], CZ - (CZ - 0.35 - (i ? u[3] * u[2] * 0.2 : up2 * u[2] * 0.55)) * D0 / u[1]); const hid = u[1] > SD && rise > 0.05 && p[0] / vw > slabAt[0] - 0.05 && p[0] / vw < slabAt[2] + 0.05 && p[1] / vh > slabAt[1] - 0.1 && p[1] / vh < slabAt[3] + 0.05; vis = !hid && (i > 0 || up2 > 0.25) && p[0] > 10 && p[0] < vw - 10 && p[1] > 60 && p[1] < vh - 30; } if (b.hidden === vis) b.hidden = !vis; if (vis) b.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-50%)`; });
  };
  requestAnimationFrame(tick);

  /* ---- hands ---- */
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((k) => addEventListener(k, () => { first = false; }, { passive: true, capture: true, once: true }));   // from here on, it is somebody moving
  const press = (px, py) => { const w = toLava(px, py); if (!w || y > top.sky - 0.6 || y < 1.2) return; touches[turn++ % 3] = [w[0], w[1], 0, 1]; under.forEach((u, i) => { if (Math.hypot(w[0] - u[0], (w[1] - u[1]) * 0.6) < u[2] * 0.9) stirs[i] = 1; }); Air.heave(0.5); };
  addEventListener('pointerdown', (e) => { if (opening || (e.target.closest && e.target.closest('a,button'))) return; press(e.clientX, e.clientY); });
  const say = $('#word'); let hush;
  forms.forEach((b, i) => b.addEventListener('click', () => { stirs[i] = 1; const u = under[i]; touches[turn++ % 3] = [u[0], u[1], 0, 0.8]; Air.heave(0.8); const r = b.getBoundingClientRect(); say.textContent = 'Not yet.'; say.style.left = clamp(r.left + r.width / 2, 60, vw - 60) + 'px'; say.style.top = r.top - 4 + 'px'; say.classList.add('up'); clearTimeout(hush); hush = setTimeout(() => say.classList.remove('up'), 2600); }));

  /* ---- the way back: leave a mark at the river, and hear when something rises ---- */
  { const lay = mark.querySelector('.lay'), leave = mark.querySelector('.leave'), who = $('#who'), said = mark.querySelector('.said'), KEY = 'unsolicited-mark', kept = (v) => { try { return v ? localStorage.setItem(KEY, v) : localStorage.getItem(KEY); } catch (e) { return null; } }; let sending = false;
    mark.hidden = !(RIVER.word || /[?&]mark\b/.test(location.search));
    const done = (t) => { leave.hidden = lay.hidden = true; said.textContent = t; };
    if (kept() && RIVER.word) done('Your mark is here.');
    leave.addEventListener('click', () => { leave.hidden = true; lay.hidden = false; leave.setAttribute('aria-expanded', 'true'); who.focus({ preventScroll: true }); });
    // it goes from the hand into the river, and the river takes it
    const drop = () => { const a = who.getBoundingClientRect(), u = [1.0, 37], p = toScreen(u[0] * D0 / u[1], CZ - CZ * D0 / u[1]), e = document.createElement('i'), x0 = a.left + 30, y0 = a.top + a.height / 2, land = () => { e.remove(); touches[turn++ % 3] = [u[0], u[1], 0, 1.6]; }; e.id = 'ember'; document.body.append(e);
      if (!e.animate) return land(); const mid = [(x0 + p[0]) / 2, Math.min(y0, p[1]) - vh * 0.09], f = []; for (let i = 0; i <= 24; i++) { const k = i / 24, q = 1 - k; f.push({ transform: `translate(${q * q * x0 + 2 * q * k * mid[0] + k * k * p[0]}px,${q * q * y0 + 2 * q * k * mid[1] + k * k * p[1]}px) scale(${1.1 - k * 0.45})`, opacity: k < 0.1 ? k * 10 : 1 }); }
      f.push({ transform: `translate(${p[0]}px,${p[1]}px) scale(7,2.4)`, opacity: 0 }); f.forEach((q, i) => { q.offset = i < 25 ? i / 24 * 0.62 : 1; }); e.animate(f, { duration: calm.matches ? 900 : 2600, easing: 'linear' }).finished.then(land, land); };
    who.addEventListener('input', () => { said.textContent = ''; });
    mark.addEventListener('submit', async (ev) => { ev.preventDefault(); if (sending) return; who.value = who.value.trim(); if (!who.value || !who.checkValidity()) { said.textContent = 'That address won\u2019t reach you.'; who.focus({ preventScroll: true }); return; }
      if (!RIVER.word) { who.blur(); drop(); return done('Marked. (Preview: nothing was sent.)'); }
      sending = true; mark.classList.add('gone'); said.textContent = '';
      try { const r = await fetch(RIVER.word, { method: 'POST', body: new FormData(mark), headers: { Accept: 'application/json' } }); if (!r.ok) throw 0; who.blur(); drop(); kept('1'); done('Marked. You\u2019ll get word.'); }
      catch (e) { said.textContent = 'It didn\u2019t take. Leave it again.'; } sending = false; mark.classList.remove('gone'); }); }

  /* ---- into the film, and back ---- */
  const W = $('#world'), door = $('#door'), back = $('#back');
  W.style.setProperty('--card', RIVER.hero.colour || '#ffffff');
  const enter = () => { if (opening) return; from = picRect(); if (from[2] - from[0] < 0.05 || from[1] > 1 || from[3] < 0) from = [0.1, 0.3, 0.9, 0.6]; opening = 1; inside = 0; panTo = pan = vw < vh ? 0.27 : 0.5; W.hidden = false; W.classList.remove('in'); setTimeout(() => opening && W.classList.add('in'), 1050); doc.classList.add('inside'); $('main').inert = $('header').inert = true; back.focus({ preventScroll: true }); Air.inside(true); };
  const leave = () => { if (!opening) return; opening = 0; from = picRect(); W.classList.remove('in'); doc.classList.remove('inside'); $('main').inert = $('header').inert = false; door.focus({ preventScroll: true }); Air.inside(false); };
  door.addEventListener('click', enter); back.addEventListener('click', leave); addEventListener('keydown', (e) => { if (e.key === 'Escape') leave(); if (opening && e.key === 'ArrowRight') panTo = clamp(panTo + 0.12); if (opening && e.key === 'ArrowLeft') panTo = clamp(panTo - 0.12); });
  W.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = [e.clientX, panTo]; W.setPointerCapture(e.pointerId); });
  W.addEventListener('pointermove', (e) => { if (drag) panTo = clamp(drag[1] - (e.clientX - drag[0]) / vw * 1.1); }); ['pointerup', 'pointercancel'].forEach((k) => W.addEventListener(k, () => { drag = null; }));
  // "Enter", and the name at the top: the page walks itself there. A hand on the page stops it
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const t = document.getElementById(a.getAttribute('href').slice(1)); if (!t) return; e.preventDefault(); const to = t.offsetTop + (t.id === 'valley' ? vh * 0.6 : 0), y0 = scrollY; if (calm.matches) return scrollTo(0, to);
    const t0 = performance.now(), T = Math.min(9000, 2000 + Math.abs(to - y0) / vh * 2900); let live = true; const stop = () => { live = false; }, kinds = ['wheel', 'touchstart', 'keydown', 'pointerdown']; kinds.forEach((k) => addEventListener(k, stop, { passive: true }));
    const step = (n) => { const k = clamp((n - t0) / T); if (live) scrollTo(0, y0 + (to - y0) * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2)); if (live && k < 1) requestAnimationFrame(step); else kinds.forEach((x) => removeEventListener(x, stop)); }; requestAnimationFrame(step);
  }));
  window.place = { G, get state() { return { y, goal, clock, lit, word, man, go, rise, cool, up2, cool2, world, cam: { ...cam }, flat, every, beat: tickAt, valley: [!flat && has('valley'), !!G.dead, G.scale ? G.scale.valley : 0], portal: [!flat && has('ring'), !!G.dead, G.scale ? G.scale.ring : 0], top }; } };
})();
