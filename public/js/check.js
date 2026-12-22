/* unsolicited.world/?check  What this machine is actually getting. Shows nothing to anybody who does not ask. */
(function () {
  if (!/[?&]check/.test(location.search)) return;
  const box = document.createElement('pre'); box.style.cssText = 'position:fixed;z-index:9;left:12px;bottom:12px;margin:0;padding:12px 14px;max-width:calc(100vw - 24px);white-space:pre-wrap;background:rgba(0,0,0,.82);color:#ffc089;font:13px/1.45 ui-monospace,Menlo,Consolas,monospace;border-radius:6px;pointer-events:none'; document.body.append(box);
  let card = 'none: this browser is not giving the page any 3D graphics'; try { const g = document.createElement('canvas').getContext('webgl2'), x = g && g.getExtension('WEBGL_debug_renderer_info'); if (g) card = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER); if (g) { const l = g.getExtension('WEBGL_lose_context'); l && l.loseContext(); } } catch (e) { card = String(e); }
  let n = 0, worst = 0, last = 0, lost = 0; const f = (t) => { if (last) worst = Math.max(worst, t - last); last = t; n++; requestAnimationFrame(f); }; requestAnimationFrame(f);
  document.querySelectorAll('canvas').forEach((c) => c.addEventListener('webglcontextlost', () => lost++));
  const errs = []; addEventListener('error', (e) => errs.push(e.message)); const w = console.warn; console.warn = (...a) => { errs.push(a.join(' ').slice(0, 160)); w.apply(console, a); };
  setInterval(() => { const s = place.state, r = (k) => k[1] ? 'off' : k[0] ? 'live at ' + Math.round(k[2] * 100) + '%' : 'loading';
    box.textContent = ['showing    ' + (document.documentElement.classList.contains('flat') ? 'STILLS' : 'live'), 'graphics   ' + card, 'motion     ' + (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'REDUCED by this computer' : 'normal'), 'frames     ' + n + ' a second, slowest ' + Math.round(worst) + ' ms', 'ring       ' + r(s.portal), 'valley     ' + r(s.valley), 'window     ' + innerWidth + ' x ' + innerHeight + ' at ' + devicePixelRatio, 'graphics taken away  ' + lost, 'scroll ' + s.y.toFixed(2) + '  opening ' + s.clock.toFixed(1) + '  man ' + s.man.toFixed(2)].concat(errs.slice(-3)).join('\n'); n = 0; worst = 0; }, 1000);
})();
