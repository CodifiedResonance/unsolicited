/* For a machine that will not draw the place live. Every part of it is filmed by itself, still running: the ring, the river, the slab, her world.
   This lays them over one another and moves them. Nothing plays through: it is all where the page is scrolled to, and it stays there. */
window.Loops = (function () {
  // what the camera saw. ring: half width and centre height of the picture, in ring radii. plate: the valley, in metres, left right bottom top
  const RING = { wide: { blank: [3.24, .465], word: [3.24, .465], ring: [5.24, .348], near: [2.70, .5] }, tall: { blank: [1.16, .445], word: [1.16, .445], ring: [1.4333, .415], near: [1.35, .5] } };
  const PLATE = { wide: [-15.4, 15.4, -6, 18.33], tall: [-7.5, 7.5, -9.5, 25.05] }, SLAB = [-5.7, 12.5, 11.4], WATER = 4.36, FULL = 0.9, LIFT = 8.748;   // SLAB: left, top, width. LIFT: metres on the plate from under to clear
  // The Footballer, filmed once for both shapes. BOTH: the part of the valley it was filmed in. FOOT: where the river meets it, how much of it is out, metres from under to clear
  const BOTH = [-4.8, 2.1, 1.2, 7.0], FOOT = 2.25, OUT = 0.66, UP = 6.726, both = (key) => (key === 'guards' || key === 'burning' ? 'both' : shape); let cutter = null, cu = null, outline = null, rocks = null;
  const ORDER = ['blank', 'ring', 'word', 'hot', 'near', 'slab', 'cold', 'guards', 'burning', 'inside'], IMG = 'img/', smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
  let fine = !!document.createElement('video').canPlayType('video/mp4; codecs="av01.0.05M.10"');   // ten bits hold a dark wall together; eight leave it blotched
  let box = null, cv, g, shape = 'wide', items = {}, him = null, stuck = false, turn = 0, since = 0, w = 1, h = 1, sharp = 1, busy = 0, count = 0, was = '', used = {}, veil = null;

  const play = (it) => { if (!it.ok || !it.v.paused) return; const p = it.v.play(); if (p) p.catch((e) => { if (e && e.name === 'NotAllowedError') stuck = true; }); };
  const need = (key) => {
    if (items[key]) return items[key]; const v = document.createElement('video'), im = new Image(), it = items[key] = { v, im, ok: false, bad: false }; im.src = `${IMG}part-${both(key)}-${key}.jpg`;
    v.muted = v.playsInline = v.loop = true; v.preload = 'auto'; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    // fetched whole and handed over whole: some browsers will only play a file that can be asked for in pieces
    const get = () => fetch(`parts/${both(key)}-${key}${fine ? '' : '-h264'}.mp4`).then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => new Promise((ok, no) => { v.onloadedmetadata = () => { it.ok = true; ok(); }; v.onerror = () => { if (it.ok) { it.ok = false; it.bad = true; } else no(); }; v.src = URL.createObjectURL(b); v.load(); setTimeout(no, 4000); }));     // some say they can play it, and then say nothing at all
    it.got = get().catch(() => { if (!fine) throw 0; fine = false; return get(); }).catch(() => { it.ok = false; it.bad = true; }); return it;
  };
  const fill = () => { const k = ORDER.find((n) => !items[n]); if (k && box) { const me = items; need(k).got.then(() => { if (me === items) fill(); }); } };
  // the film if it is running, its first frame if not
  const pic = (key) => { const it = need(key); used[key] = 1; if (it.ok) { play(it); if (it.v.readyState > 1) return [it.v, it.v.videoWidth, it.v.videoHeight]; } return it.im.complete && it.im.naturalWidth ? [it.im, it.im.naturalWidth, it.im.naturalHeight] : null; };
  // part of a picture onto part of the screen, never asking for more than there is
  const lay = (p, sx, sy, sw, sh, dx, dy, dw, dh) => { if (!p || sw <= 0 || sh <= 0) return; const kx = dw / sw, ky = dh / sh, x0 = Math.max(0, sx, sx - dx / kx), y0 = Math.max(0, sy, sy - dy / ky), x1 = Math.min(p[1], sx + sw, sx + (w - dx) / kx), y1 = Math.min(p[2], sy + sh, sy + (h - dy) / ky); if (x1 - x0 < .5 || y1 - y0 < .5) return; g.drawImage(p[0], x0, y0, x1 - x0, y1 - y0, dx + (x0 - sx) * kx, dy + (y0 - sy) * ky, (x1 - x0) * kx, (y1 - y0) * ky); };
  const alpha = (a) => { g.globalAlpha = Math.min(1, Math.max(0, a)); return a > .003; }, blend = (m) => { g.globalCompositeOperation = m || 'source-over'; };

  ['pointerdown', 'touchend', 'keydown'].forEach((k) => addEventListener(k, () => { if (box) stuck = false; }, { passive: true }));

  return {
    get shape() { return shape; }, get plate() { return PLATE[shape]; }, get now() { return box ? Object.keys(used).join('+') : ''; }, get kind() { return (fine ? 'AV1' : 'H.264') + (stuck ? ', waiting for a tap' : '') + ', ' + Math.round(sharp * 100) + '% ' + busy.toFixed(1) + ' ms: ' + Object.keys(items).map((k) => k + (items[k].ok ? '' : items[k].bad ? ' missing' : ' coming')).join(', '); },
    on(s) { turn++; shape = s; box = document.getElementById('loops'); box.style.transition = 'none'; box.style.opacity = 1; items = {}; was = ''; sharp = 1; busy = 0; count = 0; veil = null; since = performance.now(); cv = document.createElement('canvas'); g = cv.getContext('2d', { alpha: false }); box.replaceChildren(cv); box.hidden = false; him = new Image(); him.src = IMG + 'man.webp'; cutter = document.createElement('canvas'); cu = cutter.getContext('2d'); outline = new Image(); outline.src = IMG + 'part-both-outline.webp'; rocks = new Image(); rocks.src = IMG + `part-${shape}-rocks.webp`; need('blank').got.then(fill); need('ring'); },
    // the live one comes up underneath, and then this goes
    off() { Object.values(items).forEach((i) => i.v.pause()); items = {}; if (!box) return; const b = box, me = ++turn; box = null; b.style.transition = 'opacity .7s .5s'; b.style.opacity = 0; setTimeout(() => { if (me === turn) { b.hidden = true; b.replaceChildren(); } }, 1400); },
    // there is something to show
    ready() { const o = items.blank; return !!o && ((o.ok && o.v.readyState > 1) || o.bad || (performance.now() - since > 3000 && o.im.complete)); },
    /* s: lit word man go zoom hw cy solid fade cam rise cool world from him(where he stands) calm */
    draw(s) {
      if (!box) return; const cw = box.clientWidth, ch = box.clientHeight, k = Math.min(1.25, window.devicePixelRatio || 1, 1600 / Math.max(cw, ch)) * sharp, W = Math.max(2, Math.round(cw * k)), H = Math.max(2, Math.round(ch * k));
      // only when something has changed: another frame of film, or a hand on the page
      let sig = [W, H, s.lit, s.word, s.man, s.go, s.cam.x, s.cam.y, s.cam.w, s.rise, s.cool, s.up2, s.cool2, s.up2 > .004 ? s.stir : 0, s.world].map((x) => (+x).toFixed(4)).join(); Object.keys(used).forEach((n) => { const i = items[n]; if (i) sig += '|' + (i.ok && i.v.readyState > 1 ? Math.floor(i.v.currentTime * 24.001) : i.im.complete); }); if (sig === was) return; was = sig;
      const t0 = performance.now(); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; veil = null; } w = W; h = H; used = {}; const a = w / h; g.imageSmoothingQuality = 'low'; blend(); alpha(1); g.fillStyle = '#020507'; g.fillRect(0, 0, w, h);

      /* the valley, wherever its camera is */
      const B = PLATE[shape], c = s.cam, X = (x) => ((x - c.x) / (2 * c.w) + .5) * w, Z = (z) => (.5 - (z - c.y) * a / (2 * c.w)) * h, plate = (key) => { const p = pic(key); if (p) lay(p, 0, 0, p[1], p[2], X(B[0]), Z(B[3]), X(B[1]) - X(B[0]), Z(B[2]) - Z(B[3])); };
      // the second one: its picture slides up from under, cut to its own outline, to the river, and to the rocks that stand in front of it
      const guards = (al) => {
        const p = pic('guards'), hot = Math.min(1, 1 - s.cool2 + s.stir), q = hot > .003 ? pic('burning') : null; if (!p || !outline.naturalWidth) return;
        const x0 = X(BOTH[0]), y0 = Z(BOTH[3]), dw = X(BOTH[1]) - x0, dh = Z(BOTH[2]) - y0, k = Math.min(1, p[1] / dw), cw = Math.ceil(dw * k), ch = Math.ceil(dh * k), m = ch / (BOTH[3] - BOTH[2]), down = (OUT - s.up2) * UP * m, wl = (BOTH[3] - FOOT) * m, r = s.up2 / OUT;
        if (cutter.width !== cw || cutter.height !== ch) { cutter.width = cw; cutter.height = ch; } const op = (o, a) => { cu.globalCompositeOperation = o; cu.globalAlpha = a; }, behind = () => { if (rocks.naturalWidth) { op('destination-out', 1); cu.drawImage(rocks, 0, 0, cw, ch); } };
        op('source-over', 1); cu.clearRect(0, 0, cw, ch); cu.drawImage(p[0], 0, down, cw, ch); if (q) { op('source-over', hot); cu.drawImage(q[0], 0, down, cw, ch); }
        op('destination-in', 1); cu.drawImage(outline, 0, down, cw, ch); behind(); { const f = cu.createLinearGradient(0, wl - .16 * m, 0, wl + .05 * m); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000'); cu.fillStyle = f; cu.fillRect(0, wl - .16 * m, cw, ch); }
        alpha(al); g.drawImage(cutter, x0, y0, dw, dh);
        // and the lava round its foot
        op('source-over', 1); cu.clearRect(0, 0, cw, ch); const ky = p[2] / ch, y1 = Math.floor(wl - .10 * m); cu.drawImage(p[0], 0, y1 * ky, p[1], p[2] - y1 * ky, 0, y1, cw, ch - y1); if (q) { op('source-over', hot); cu.drawImage(q[0], 0, y1 * ky, q[1], q[2] - y1 * ky, 0, y1, cw, ch - y1); } behind(); { op('destination-out', 1); const f = cu.createLinearGradient(0, y1, 0, y1 + .16 * m); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); cu.fillStyle = f; cu.fillRect(0, y1, cw, .16 * m); }
        blend('lighten'); alpha(al * smooth(0, .2, r)); g.drawImage(cutter, x0, y0, dw, dh);
        if (hot > .003) { const R = 6 * w / (2 * c.w), gx = X(-1.35), gy = Z(FOOT), f = g.createRadialGradient(gx, gy, 0, gx, gy, R); f.addColorStop(0, 'rgba(255,92,14,.16)'); f.addColorStop(.4, 'rgba(210,58,8,.05)'); f.addColorStop(1, 'rgba(160,30,0,0)'); blend('lighter'); alpha(al * smooth(0, .4, r) * hot); g.fillStyle = f; g.fillRect(gx - R, gy - R * .8, 2 * R, R * 1.6); } blend();
      };
      const valley = (al) => {
        const cold = smooth(.0, 1, s.cool); if (cold < 1 && alpha(al)) plate('hot');
        const r = s.rise / FULL; if (r > .004 && cold < 1) {
          const p = pic('slab'), down = (1 - r) * LIFT, zt = 11.8 - down; if (zt > WATER) {
            // what is behind it goes dark, then it burns in front
            alpha(al * .92); g.fillStyle = '#050201'; g.fillRect(X(-4.72), Z(zt - .25), X(4.72) - X(-4.72), Z(WATER) - Z(zt - .25));
            if (p) { const m = p[1] / SLAB[2], top = SLAB[1] - down, cut = (top - WATER) * m; blend('lighten'); alpha(al); lay(p, 0, 0, p[1], cut, X(SLAB[0]), Z(top), X(SLAB[0] + SLAB[2]) - X(SLAB[0]), Z(WATER) - Z(top));
              const y0 = (SLAB[1] - WATER - .06) * m; alpha(al * smooth(0, .10, r)); lay(p, 0, y0, p[1], p[2] - y0, X(SLAB[0]), Z(WATER + .06), X(SLAB[0] + SLAB[2]) - X(SLAB[0]), (p[2] - y0) / m * a / (2 * c.w) * h); blend(); }
          }
          // the light it throws
          const R = 9 * w / (2 * c.w), gx = X(0), gy = Z(WATER), q = g.createRadialGradient(gx, gy, 0, gx, gy, R); q.addColorStop(0, 'rgba(255,92,14,.20)'); q.addColorStop(.35, 'rgba(210,58,8,.075)'); q.addColorStop(1, 'rgba(160,30,0,0)'); blend('lighter'); alpha(al * smooth(0, .5, r) * (1 - cold)); g.fillStyle = q; g.fillRect(gx - R, gy - R * .8, 2 * R, R * 1.6); blend();
        }
        if (cold > 0 && alpha(al * cold)) plate('cold');
        if (s.up2 > .004) guards(al);
      };

      /* the ring, and what is in it */
      const S = w / (2 * s.hw) * s.zoom, cx = w / 2, cy = s.cy * h, ring = (key, al, mode) => { if (!alpha(al)) return; const [hw, my] = RING[shape][key], p = pic(key); if (!p) return; blend(mode); const pw = 2 * hw * S, ph = pw * p[2] / p[1]; const x0 = cx - pw / 2, y0 = cy - my * ph; lay(p, 0, 0, p[1], p[2], x0, y0, pw, ph); if (y0 > .5 && !mode) lay(p, 0, 0, p[1], 3, x0, 0, pw, y0 + 1); if (x0 > .5 && !mode) { g.drawImage(p[0], 0, 0, 3, p[2], 0, y0, x0 + 1, ph); g.drawImage(p[0], p[1] - 3, 0, 3, p[2], w - x0 - 1, y0, x0 + 1, ph); } blend(); };     // a screen wider than the film: its edge carries on
      if (s.world < 1) {
        if (s.go >= 1) valley(1);
        else if (s.calm) { ring('ring', s.lit); if (s.go > 0) valley(smooth(.15, .85, s.go)); }
        else {
          const close = smooth(1.5, 2.1, s.zoom), wall = 1 - smooth(s.solid, .95, s.go), fire = 1 - smooth(.55, 1, s.go), walls = (al, mode) => { if (close < 1) ring('ring', al, mode); if (close > 0) ring('near', al * close, mode); };
          if (s.man < 1) { if (s.word < 1) ring('blank', s.lit); ring('word', s.word * s.lit); if (s.man > 0) ring('ring', smooth(0, .75, s.man)); }
          else if (wall > .003) walls(1);
          if (s.man < 1 && s.lit < 1) { const q = g.createLinearGradient(0, cy + S * 1.3, 0, cy - S * 1.3), e = s.lit; q.addColorStop(Math.max(0, e - .25), 'rgba(2,5,7,0)'); q.addColorStop(Math.min(1, e + .12), 'rgba(2,5,7,1)'); alpha(1 - smooth(.8, 1, e)); g.fillStyle = q; g.fillRect(0, 0, w, h); }
          if (s.go > .02) {
            if (wall < 1) valley(1 - wall);
            const open = smooth(.02, .55, s.go) * mix(.12, 1, smooth(.24, .62, s.go)), r = S * .985; if (wall > .003) { g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); valley(open); g.restore(); }
            walls(fire, 'lighten');     // the fire stays in front
          }
        }
        if (s.man > 0 && s.go < 1 && him.complete && him.naturalWidth && alpha(smooth(0, .6, s.man) * (1 - smooth(.86, 1, s.go)))) { const q = s.him; g.drawImage(him, q[0] * w, q[1] * h, (q[2] - q[0]) * w, (q[3] - q[1]) * h); }
        if (s.go > .3) { if (!veil) { veil = g.createRadialGradient(w / 2, h * .48, 0, w / 2, h * .48, Math.hypot(w / 2 * Math.min(a, 1) * 1.1 / Math.min(a, 1), h / 2) * 1.05); veil.addColorStop(.35, 'rgba(1,3,5,0)'); veil.addColorStop(1, 'rgba(1,3,5,.5)'); } alpha(smooth(.3, 1, s.go)); g.fillStyle = veil; g.fillRect(0, 0, w, h); }
      }

      /* her world opens out of the frame it is in */
      if (s.world > 0) { const e = 1 - Math.pow(1 - s.world, 3), f = s.from, x0 = mix(f[0], 0, e) * w, y0 = mix(f[1], 0, e) * h, x1 = mix(f[2], 1, e) * w, y1 = mix(f[3], 1, e) * h, p = pic('inside'); if (p && alpha(smooth(0, .35, s.world))) { const dw = x1 - x0, dh = y1 - y0, q = Math.max(dw / p[1], dh / p[2]), sw = dw / q, sh = dh / q; g.drawImage(p[0], (p[1] - sw) / 2, p[2] - sh, sw, sh, x0, y0, dw, dh); } }
      Object.keys(items).forEach((n) => { if (!used[n] && !items[n].v.paused) items[n].v.pause(); }); alpha(1);

      // smooth comes before sharp here too
      const ms = performance.now() - t0; busy = count++ ? busy * .92 + ms * .08 : ms; if (count > 24 && busy > 19 && sharp > .65) { sharp = Math.max(.6, sharp * .87); count = 0; }
    }
  };
})();
