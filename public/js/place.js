/* Where you are. First the ring, its name, and the man. Then through it, out over the river, and at the end up to the sky. */
(function () {
  const $ = (s) => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
  const IMG = 'img/', hero = RIVER.hero, doc = document.documentElement;
  // the valley as it was modelled: eye height, distances, the size of the slab and the picture sunk in it
  const CZ = 9, D0 = 18, SD = 34, SW = 18.258, SH = 15.65, SB = 0.275, PIC = [0.0591, 0.10486, 0.9409, 0.8802];
  // him: where his feet are on the rock, and how the cut-out sits round them
  const MAN = { x: -2.05, y: 12.9, z: 1.60, tall: 1.86 }, MX = MAN.x * D0 / MAN.y, MZ = CZ - (CZ - MAN.z) * D0 / MAN.y, UR = MAN.tall * D0 / MAN.y / 3.372; // UR: metres on the plane for one ring radius
  const CUT = [-0.6449, -0.5594, 0.6543, 2.8972], FEET = [0.0087, 2.860];
  const manBox = [MX + (CUT[0] - FEET[0]) * UR, MZ - (CUT[3] - FEET[1]) * UR, MX + (CUT[2] - FEET[0]) * UR, MZ - (CUT[1] - FEET[1]) * UR];
  const days = Math.max(0, (Date.now() - Date.parse(RIVER.since)) / 864e5);
  const under = RIVER.under.map((u) => [u.at[0], u.at[1], u.w, Math.min(u.most, u.risen + RIVER.creep * days)]), U = new Float32Array(under.flat());

  let vh = 1, vw = 1, y = 0, title = 1; const top = {}; // title: how far down the screen the film's name sits
  const measure = () => { vh = $('#stage').offsetHeight || innerHeight; vw = innerWidth; ['valley', 'elouise', 'under', 'sky'].forEach((k) => { top[k] = document.getElementById(k).offsetTop / vh; }); title = $('.film h2').offsetTop / vh; };
  measure(); addEventListener('resize', measure); addEventListener('load', measure);
  document.querySelectorAll('[data-hero]').forEach((n) => { n.textContent = hero[n.dataset.hero]; }); document.querySelectorAll('[data-line]').forEach((n) => { n.textContent = hero.line[+n.dataset.line]; });

  const cam = { x: 0, y: 0, w: 10 }, tall = () => vw / vh < 0.7;
  let lit = 0, word = 0, man = 0, go = 0, clock = 0, away = false, changed = 0, rise = 0, cool = 0, world = 0, opening = 0, turn = 0, stirs = [0, 0, 0, 0];
  const touches = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];

  // the ring's own framing: close while it is only a ring, easing back as he appears so he fits, head to boots
  const ringHalf = () => { const a = vw / vh; return a < 1 ? mix(1.16, Math.max(1.43, 3.1 * a), man) : mix(1.62 * a, 2.9 * a, man); };
  const ringAt = () => { const a = vw / vh; return a < 1 ? mix(0.445, 0.415, man) : mix(0.465, 0.40, man); };
  const homeRing = () => { const a = vw / vh, w = a < 1 ? Math.max(1.43, 3.1 * a) : 2.9 * a, c = a < 1 ? 0.415 : 0.40; return [w, c]; };

  // where the camera is for a given scroll position
  const look = () => {
    const a = vw / vh, h = (w) => w / a, wide = Math.min(14.2, Math.max(6.1, 13.3 * a)), low = a < 0.7 ? -9.5 : -6, side = a < 0.7 ? 7.6 : 15.5, [rw, rc] = homeRing();
    // start exactly where the picture of him leaves off, so he does not move while everything round him does
    const w0 = rw * UR, x0 = MX - FEET[0] * UR, z0 = MZ + FEET[1] * UR + (rc - 0.5) * 2 * h(w0), k = Math.pow(go, 1.7), home = a < 1 ? 5.3 : 6.0;
    let w = Math.exp(mix(Math.log(w0), Math.log(wide), smooth(0, 1, Math.pow(go, 1.25)))), q = (w - w0) / Math.max(1e-4, wide - w0), x = mix(x0, a < 1 ? -0.35 : -1.2, q), z = mix(z0, home, q);
    const e = smooth(top.elouise - 0.6, top.elouise + 1.2, y); w = mix(w, wide * (a < 1 ? 0.985 : 0.93), e); z = mix(z, a < 1 ? clamp((title - 0.018 - 0.5) * 2 * h(w) + MZ, 1.7, 3.75) : 5.45, e); x = mix(x, a < 1 ? -0.2 : -2.3, e);
    const d = smooth(top.under - 0.95, top.under + 0.15, y); w = mix(w, wide * (a < 1 ? 0.72 : 0.60), d); z = mix(z, a < 1 ? 2.5 : 1.9, d); x = mix(x, a < 1 ? mix(-2.4, 1.6, smooth(top.under - 0.2, top.under + 0.8, y)) : -2.6, d);
    const u = smooth(top.sky - 0.95, top.sky - 0.05, y); w = mix(w, wide, u); x = mix(x, 0, u); z = mix(z, a < 1 ? 19.2 : 16.2, u * u * (3 - 2 * u));
    if (go > 0.35) { x = clamp(x, -side + w, side - w); if (w >= side) x = 0; z = Math.max(z, low + h(w) - (a < 1 ? 2.05 * e * (1 - d) : 0)); }
    cam.w = w; cam.x = x; cam.y = z;
  };
  const toScreen = (X, Z) => [((X - cam.x) / (2 * cam.w) + 0.5) * vw, (0.5 - (Z - cam.y) * (vw / vh) / (2 * cam.w)) * vh];
  const toLava = (px, py) => { const X = cam.x + (px / vw - 0.5) * 2 * cam.w, Z = cam.y + (0.5 - py / vh) * 2 * cam.w / (vw / vh); if (Z > CZ - 0.9) return null; const d = D0 * CZ / (CZ - Z); return [X * d / D0, d]; };
  const picRect = () => { const s = (1 - rise) * (SH + SB + 0.6), k = D0 / SD, X = (u) => (u - 0.5) * SW * k, Z = (q) => CZ + (SB + (1 - q) * SH - s - CZ) * k; const a = toScreen(X(PIC[0]), Z(PIC[1])), b = toScreen(X(PIC[2]), Z(PIC[3])); return [a[0] / vw, a[1] / vh, b[0] / vw, b[1] / vh]; };

  /* ---- scenes ---- */
  const noise = [IMG + 'lava.jpg', 'tile'], cut = () => (tall() ? 'tall' : 'wide'), rock = (s) => ({ R1: IMG + s + '-lava.jpg', R2: IMG + s + '-night.jpg', R3: IMG + s + '-form.jpg' }), BOX = { tall: [-7.6, 7.6, -9.5, 20], wide: [-15.5, 15.5, -6, 16] };
  let shape = cut();
  const portal = scene($('#c-portal'), { alpha: true, frag: SCENES.portal, cap: 1900, density: 2, pics: { L: noise, A: IMG + 'ring-blank.jpg', B: IMG + 'ring-word.jpg', C: [IMG + 'ring-man.jpg', 'mirror'], N: IMG + 'name.png', M: IMG + 'man.webp' }, frame(set) {
    const hw = ringHalf(), cy = ringAt(), a = vw / vh, sx = (p) => 0.5 + p / (2 * hw), sy = (p) => cy + p * a / (2 * hw);
    set('hw', hw); set('cy', cy); set('zoom', Math.exp(Math.pow(go, 1.35) * 2.1)); set('lightup', lit); set('word', word); set('man', man); set('go', go); set('fade', smooth(0.86, 1, go));
    // once the wall starts to go, he is carried by the valley's camera instead: same place, same size, then smaller
    let r = [sx(CUT[0]), sy(CUT[1]), sx(CUT[2]), sy(CUT[3])]; if (go > 0) { const p = toScreen(manBox[0], manBox[3]), q = toScreen(manBox[2], manBox[1]); r = [p[0] / vw, p[1] / vh, q[0] / vw, q[1] / vh]; } set('mr', r[0], r[1], r[2], r[3]);
  } });
  const valley = scene($('#c-valley'), { glow: true, frag: SCENES.valley, cap: 1600, density: 1.6,
    pics: Object.assign({ L: noise, S: IMG + 'slab.jpg', E: IMG + 'elouise.jpg', M: IMG + 'man.webp', K: IMG + 'volcano.jpg', X4: IMG + 'shards.jpg' }, rock(shape)), layers: { T: [0, 1, 2, 3, 4].map((i) => IMG + 'skin-' + i + '.jpg') }, stacks: { Y: [IMG + 'stir.png', 64] }, fields: { W: FLOW.field(), Q: FLOW.heat() }, frame(set) {
      const a = vw / vh, b = BOX[shape], s = smooth(top.sky - 0.75, top.sky - 0.15, y), back = changed * (1 - smooth(top.elouise - 0.9, top.elouise - 0.5, y)) * 0.8, z = ((performance.now() / 1000) % 64) / 64;
      set('cam', cam.x, cam.y, cam.w); set('box', b[0], b[1], b[2], b[3]); set('mp', manBox[0], manBox[1], manBox[2], manBox[3]); set('ex', smooth(0.26, 1, go)); set('hush', 0); set('rise', rise); set('cool', cool); set('film', 1 - smooth(top.sky - 0.8, top.sky - 0.35, y));
      set('U', U); set('stir', stirs[0], stirs[1], stirs[2], stirs[3]); set('touch', new Float32Array(touches.flat()));
      const ox = mix(cam.w * 0.75, -cam.w * 0.8, calm.matches ? 0.55 : z); if (s > 0) set('omen', cam.x + ox, cam.y + cam.w / a * (a < 1 ? 0.22 : 0.18) + ox * (a < 1 ? 0.40 : 0.16), s, a < 1 ? cam.w * 0.85 : 8.5); else set('omen', a < 1 ? -0.6 : 2.4, a < 1 ? 14.6 : 11.3, back, a < 1 ? 5.4 : 8);
    } });

  // Elouise's own world is only built when someone goes near it
  let cold = null, from = [0, 0, 1, 1], pan = 0.3, panTo = 0.3, inside = 0;
  const buildCold = () => cold || (cold = scene($('#c-world'), { alpha: true, frag: SCENES.elouise, cap: 1800, density: 1.8, pics: { L: noise, E: IMG + 'elouise.jpg' }, frame(set, dt) {
    const a = vw / vh, k = calm.matches ? (opening ? 1 : 0) : world, e = 1 - Math.pow(1 - clamp(k), 3), push = 1.03 + 0.03 * Math.sin(performance.now() / 23000); inside = opening ? inside + dt : 0;
    const hf = Math.max(0.68, a / 1.3269) * push, wf = 1.3269 * hf / a, y1 = a < 1 ? 1.005 : Math.min(1 + (hf - 1) * 0.80, hf), y0 = y1 - hf; pan += (panTo - pan) * Math.min(1, dt * 3);
    if (!drag && !calm.matches) panTo = clamp(panTo + dt * 0.0035 * dir); if (panTo >= 1) dir = -1; if (panTo <= 0) dir = 1;
    const x0 = -(wf - 1) * pan, to = [x0, y0, x0 + wf, y1]; set('rc', mix(from[0], to[0], e), mix(from[1], to[1], e), mix(from[2], to[2], e), mix(from[3], to[3], e)); set('open', smooth(0.25, 1, k) >= 0.999 ? 1 : smooth(0.35, 1, k)); set('edge', opening ? Math.pow(Math.sin(Math.PI * clamp(k)), 2) * 0.3 : 0); set('view', pan * (wf - 1), 0, wf, 0);
    set('rage', calm.matches ? 1.15 : 0.85 + 0.45 * smooth(3.4, 7.5, inside)); // it burns harder as the second half of the line lands
  } }));

  // no live drawing on this device, or not just now: the stills stand in
  let flat = false; const stills = () => { const no = valley.dead || valley.lost || portal.dead || portal.lost || (cold && (cold.dead || cold.lost)) || false; if (no !== flat) { flat = no; doc.classList.toggle('flat', no); if (no) ['', '-valley', '-elouise', '-sky', '-inside'].forEach((k) => { new Image().src = IMG + 'still-' + cut() + k + '.jpg'; }); } const at = y < 1.2 ? 'ring' : y < top.elouise - 0.4 ? 'valley' : y < top.sky - 0.55 ? 'elouise' : 'sky'; if (doc.dataset.at !== at) doc.dataset.at = at; };

  /* ---- the clock ---- */
  let last = 0; const forms = [...document.querySelectorAll('.under-it')];
  const tick = (now) => {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016; last = now; const still = calm.matches; y = scrollY / vh; stills();
    if (tall() !== (shape === 'tall') && valley.ready) { shape = cut(); valley.swap(rock(shape)); }
    // the opening: an empty ring, then its name, then him. Scrolling hurries it; nothing skips it
    if (portal.ready || portal.dead || portal.lost) clock += dt; if (y > 1.6) away = true; if (away && y < 0.02) { away = false; clock = 2.4; }
    const s = y / 0.42, want1 = Math.max(smooth(3.6, 6.2, clock), smooth(0.02, 0.40, s)), want2 = Math.max(smooth(9.6, 13.2, clock), smooth(0.45, 1, s)), ease = (v, w, r) => v + (w - v) * (1 - Math.exp(-dt * r));
    lit = still ? 1 : clamp(clock / 3.6); word = still ? 1 : ease(word, want1, 5); man = still ? smooth(0.1, 0.4, s) : ease(man, want2, 5); if (man > 0.999) man = 1; if (word > 0.999) word = 1;
    go = clamp((y - 0.46) / 1.18); if (!valley.ready && !valley.dead && !valley.lost) go = Math.min(go, 0.3); look(); // nobody goes through until there is somewhere to go
    const want = hero.risen * smooth(top.elouise - 0.85, top.elouise - 0.05, y); rise = still ? want : rise + (want - rise) * (1 - Math.exp(-dt * 1.15));
    const full = rise > hero.risen * 0.80 && want > hero.risen * 0.7; cool = still ? (full ? 1 : 0) : clamp(cool + dt * (full ? 0.24 : -0.5));
    stirs = stirs.map((q) => q * Math.exp(-dt * 0.36)); touches.forEach((z) => { if (z[3] > 0.002) { z[2] += dt; z[3] *= Math.exp(-dt * 0.7); } else z[3] = 0; });
    if (opening) world = Math.min(1, world + dt / 1.5); else if (world > 0) { world = Math.max(0, world - dt / 1.05); if (still) world = 0; if (world === 0) { $('#world').hidden = true; cold && cold.run(false); } }
    const covered = opening && world >= 1, gone = go >= 1;
    portal.run(!covered && !gone); $('#c-portal').style.visibility = gone ? 'hidden' : 'visible'; valley.run(!covered && (go > 0 || (clock > 4 && !valley.shown)));
    if (still) { portal.once(); valley.once(); cold && cold.once(); }
    $('.enter').style.opacity = (still ? 1 : smooth(5.4, 7, clock + (y > 0.02 ? 9 : 0))) * (1 - smooth(0.30, 0.60, y)); $('.opening').style.opacity = smooth(1.38, 1.72, y) * (1 - smooth(top.elouise - 1.0, top.elouise - 0.66, y)); $('.film').style.opacity = 1 - smooth(top.under - 1.0, top.under - 0.72, y);
    doc.classList.toggle('past', y > 1.25); doc.classList.toggle('low', y > top.elouise - 0.55 && y < top.under - 0.5);
    const near = y > top.under - 0.7 && y < top.sky - 0.6, slabAt = picRect();
    forms.forEach((b, i) => { const u = under[i], p = toScreen(u[0] * D0 / u[1], CZ - (CZ - 0.35 - u[3] * u[2] * 0.2) * D0 / u[1]), hid = u[1] > SD && rise > 0.05 && p[0] / vw > slabAt[0] - 0.05 && p[0] / vw < slabAt[2] + 0.05 && p[1] / vh > slabAt[1] - 0.1 && p[1] / vh < slabAt[3] + 0.05, vis = near && !hid && p[0] > 10 && p[0] < vw - 10 && p[1] > 60 && p[1] < vh - 30; b.hidden = !vis; if (vis) b.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-50%)`; });
    if (y > top.valley && !cold) buildCold();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  /* ---- hands ---- */
  const press = (px, py) => { const w = toLava(px, py); if (!w || y > top.sky - 0.6 || y < 1.2) return; touches[turn++ % 3] = [w[0], w[1], 0, 1]; under.forEach((u, i) => { if (Math.hypot(w[0] - u[0], (w[1] - u[1]) * 0.6) < u[2] * 0.9) stirs[i] = 1; }); Air.heave(0.5); };
  addEventListener('pointerdown', (e) => { if (opening || e.target.closest('a,button')) return; press(e.clientX, e.clientY); });
  const say = $('#word'); let hush;
  forms.forEach((b, i) => b.addEventListener('click', () => { stirs[i] = 1; const u = under[i]; touches[turn++ % 3] = [u[0], u[1], 0, 0.8]; Air.heave(0.8); const r = b.getBoundingClientRect(); say.textContent = 'Not yet.'; say.style.left = clamp(r.left + r.width / 2, 60, vw - 60) + 'px'; say.style.top = r.top - 4 + 'px'; say.classList.add('up'); clearTimeout(hush); hush = setTimeout(() => say.classList.remove('up'), 2600); }));

  /* ---- into the film, and back ---- */
  const W = $('#world'), door = $('#door'), back = $('#back'); let drag = null, dir = 1;
  const enter = () => { if (opening) return; buildCold(); from = picRect(); if (from[2] - from[0] < 0.05 || from[1] > 1 || from[3] < 0) from = [0.1, 0.3, 0.9, 0.6]; opening = 1; world = 0; inside = 0; changed = 1; panTo = pan = vw < vh ? 0.27 : 0.5; W.hidden = false; W.classList.remove('in'); cold.run(true); setTimeout(() => opening && W.classList.add('in'), calm.matches ? 0 : 1150); doc.classList.add('inside'); $('main').inert = $('header').inert = true; back.focus({ preventScroll: true }); Air.inside(true); };
  const leave = () => { if (!opening) return; opening = 0; from = picRect(); W.classList.remove('in'); doc.classList.remove('inside'); $('main').inert = $('header').inert = false; door.focus({ preventScroll: true }); Air.inside(false); };
  door.addEventListener('click', enter); back.addEventListener('click', leave); addEventListener('keydown', (e) => { if (e.key === 'Escape') leave(); if (opening && e.key === 'ArrowRight') panTo = clamp(panTo + 0.12); if (opening && e.key === 'ArrowLeft') panTo = clamp(panTo - 0.12); });
  W.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = [e.clientX, panTo]; W.setPointerCapture(e.pointerId); });
  W.addEventListener('pointermove', (e) => { if (drag) panTo = clamp(drag[1] - (e.clientX - drag[0]) / vw * 1.1); }); ['pointerup', 'pointercancel'].forEach((k) => W.addEventListener(k, () => { drag = null; }));
  document.querySelectorAll('[data-sound]').forEach((b) => b.addEventListener('click', () => { const on = Air.toggle(); document.querySelectorAll('[data-sound]').forEach((x) => { x.setAttribute('aria-pressed', on); x.textContent = on ? 'Sound on' : 'Sound off'; }); }));
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const t = document.getElementById(a.getAttribute('href').slice(1)); if (!t) return; e.preventDefault(); const to = t.offsetTop + (t.id === 'valley' ? vh * 0.6 : 0); if (calm.matches) return scrollTo(0, to); const y0 = scrollY, t0 = performance.now(), T = Math.min(8200, 1800 + Math.abs(to - y0) * 3.4); let live = true; const stop = () => { live = false; }; ['wheel', 'touchstart', 'keydown'].forEach((k) => addEventListener(k, stop, { once: true, passive: true })); const step = (n) => { if (!live) return; const k = clamp((n - t0) / T); scrollTo(0, y0 + (to - y0) * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2)); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }));
  window.place = { get state() { return { y, clock, lit, word, man, go, rise, cool, world, cam: { ...cam }, valley: [valley.ready, valley.dead, valley.scale], portal: [portal.ready, portal.dead, portal.scale], top }; } };
})();
