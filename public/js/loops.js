/* For a machine that will not draw the place live. It gets it filmed: the same ring, the same man, the same river, all of it moving.
   There are loops, for where you stand, and takes, for what only happens once: the ring lighting, the walk through it, Elouise coming up.
   Every take ends on the first frame of the loop that follows it. */
window.Loops = (function () {
  const THEN = { open: 'ring', walk: 'valley', rise: 'elouise' }, INTO = { valley: 'walk', elouise: 'rise' }, BEFORE = { valley: ['ring', 'open'], elouise: ['valley', 'walk'] };
  const ORDER = ['open', 'ring', 'walk', 'valley', 'rise', 'elouise', 'under', 'end', 'inside'];
  let fine = !!document.createElement('video').canPlayType('video/mp4; codecs="av01.0.05M.10"');   // ten bits hold a dark wall together; eight leave it blotched
  let box = null, shape = 'wide', items = {}, now = '', z = 0, seen = false, stuck = false, since = 0, turn = 0, wait = 0;

  const play = (it) => { if (!it.ok || !it.v.paused || it.v.ended) return; const p = it.v.play(); if (p) p.catch((e) => { if (e && e.name === 'NotAllowedError') stuck = true; }); };
  const need = (key) => {
    if (items[key]) return items[key];
    const d = document.createElement('div'), v = document.createElement('video'), take = !!THEN[key], it = items[key] = { d, v, ok: false, bad: false }; d.className = 'lp'; d.append(v); box.append(d);
    v.muted = v.playsInline = true; v.loop = !take; v.preload = 'auto'; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    it.still = () => { d.style.background = `#020507 url(img/still-${shape}-${key}.jpg) 50% 50%/cover no-repeat`; }; if (!take) it.still();
    // fetched whole and handed over whole: some browsers will only play a file that can be asked for in pieces
    const get = () => fetch(`loops/${shape}-${key}${fine ? '' : '-h264'}.mp4`).then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => new Promise((ok, no) => { if (it.bad) return ok(); v.onloadedmetadata = () => { it.ok = true; if (now === key) play(it); ok(); }; v.onerror = () => { if (it.ok) { it.ok = false; it.bad = true; } else no(); }; v.src = URL.createObjectURL(b); v.load(); setTimeout(no, 4000); }));     // some say they can play it, and then say nothing at all
    it.got = get().catch(() => { if (!fine) throw 0; fine = false; return get(); }).catch(() => { it.ok = false; it.bad = true; }); return it;
  };
  // one after the other, in the order they are walked through, starting from here
  const fill = () => { const at = Math.max(0, ORDER.indexOf(now)), k = ORDER.slice(at).concat(ORDER.slice(0, at)).find((n) => !items[n] && !(n === 'open' && seen)); if (k && box && !box.hidden) { const me = items; need(k).got.then(() => { if (me === items) fill(); }); } };
  const swap = (key, secs) => {
    const it = need(key), old = items[now]; now = key; since = performance.now(); clearTimeout(it.rest); it.v.playbackRate = 1; if (it.ok && it.v.currentTime) it.v.currentTime = 0; play(it);
    const s = it.d.style; s.zIndex = ++z; s.transition = 'none'; if (secs) { s.opacity = 0; void it.d.offsetWidth; s.transition = `opacity ${secs}s`; } s.opacity = 1;
    if (old && old !== it) old.rest = setTimeout(() => { old.d.style.transition = 'none'; old.d.style.opacity = 0; old.v.pause(); }, secs * 1000 + 160);   // what was there stays whole underneath until it is covered
  };
  ['pointerdown', 'touchend', 'keydown'].forEach((k) => addEventListener(k, () => { if (box && items[now]) { stuck = false; play(items[now]); } }, { passive: true }));

  return {
    get now() { return now; }, get kind() { return (fine ? 'AV1' : 'H.264') + (stuck ? ', waiting for a tap' : '') + ': ' + Object.keys(items).map((k) => k + (items[k].ok ? '' : items[k].bad ? ' missing' : ' coming')).join(', '); },
    on(s, half) { turn++; shape = s; box = document.getElementById('loops'); box.style.transition = 'none'; box.style.opacity = 1; box.replaceChildren(); items = {}; now = ''; z = 0; seen = half; box.hidden = false; since = performance.now(); if (!half) need('open'); },
    // the live one comes up underneath, and then this goes
    off() { items = {}; now = ''; if (!box) return; const b = box, me = ++turn; box = null; b.style.transition = 'opacity .7s .5s'; b.style.opacity = 0; setTimeout(() => { if (me === turn) { b.hidden = true; b.replaceChildren(); } }, 1400); },
    // the opening can start: its film is here, or it is not going to be
    ready() { const o = items.open; return seen || !o || o.ok || o.bad || performance.now() - since > 7000; },
    // how far the camera has got, while the film is doing the walking
    reach(goal) {
      if (now !== 'walk' && now !== 'valley' && !calm.matches && BEFORE.valley.concat('').includes(now)) { const w = box && (goal > 0.2 || (items.ring && items.ring.ok)) ? need('walk') : null; if (goal > 0.46) { wait = wait || performance.now(); if (w && !w.ok && !w.bad && performance.now() - wait < 5000) return 0.44; } else wait = 0; }   // a moment more at the ring, if the walk is still on its way
      if (now !== 'walk') return 99; const k = Math.min(1, items.walk.v.currentTime / 3.3); return Math.max(0.5, 0.46 + 1.2 * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2)); },
    show(key, clock, goal) {
      if (!box || (!now && key === 'ring' && !seen && !this.ready())) return; const it = items[now], live = (k) => items[k] && items[k].ok && !stuck, over = it && THEN[now] && (it.v.ended || it.bad || stuck || (it.ok && performance.now() - since > ((it.v.duration || 12) + 5) * 1000));
      if (now === 'open' && over && (it.v.ended || clock > 6)) seen = true;
      let want = key;
      if (key === 'ring' && !seen) { want = 'open'; const o = need('open'); if (!o.ok || stuck) { if (!o.bad || !o.shown) { o.bad = o.shown = true; o.still(); o.v.hidden = true; } } }        // no film of it: its picture, then his
      else if (INTO[key] && now === INTO[key]) want = over ? key : now;
      else if (INTO[key] && BEFORE[key].includes(now) && live(INTO[key]) && !(INTO[key] === 'walk' && calm.matches)) want = INTO[key];
      if (want !== now) { const first = !now; swap(want, THEN[now] === want && over ? 0 : INTO[THEN[want]] === want && !first ? 0.45 : first ? 0.3 : 1.2); if (first) (items.open ? items.open.got : Promise.resolve()).then(fill); }
      if (now === 'open' && items.open.ok) { const v = items.open.v, k = goal > 0.03 ? 2.4 : 1; if (v.playbackRate !== k) v.playbackRate = k; }
      if (now === 'walk') items.walk.v.playbackRate = 1 + Math.min(1, Math.max(0, goal - 1.4));
      if (items[now].ok && items[now].v.paused) play(items[now]);
    }
  };
})();
