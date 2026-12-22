/* One canvas for the whole place. The ring, the valley and Elouise's world are drawn on it in turn.
   Nothing here ever makes the page wait: shaders are compiled off to the side, pictures go to the card one a frame,
   and the size of the picture follows what the machine can keep up with. */
(function () {
  // a computer can ask for less movement: then everything runs slower, and the way through the ring is a dissolve. ?live shows it in full whatever the computer asks
  window.calm = /[?&]live\b/.test(location.search) ? { matches: false } : matchMedia('(prefers-reduced-motion: reduce)'); { const c = () => document.documentElement.classList.toggle('calm', calm.matches); c(); if (calm.addEventListener) calm.addEventListener('change', c); }
  // the whole place breathes once every 88 seconds, and more shallowly eight times inside that, for everybody at the same moment
  window.breath = (s) => 0.5 - 0.5 * Math.cos((Date.now() / 1000 % s) / s * Math.PI * 2);

  // Shared by every scene. L is a tiling noise: r = distance to a crack, g = crust, b = slow drift.
  const COMMON = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;
in vec2 v;out vec4 O;        // v: 0..1, y down
uniform float t,asp,br,bh;   // seconds, width over height, the 88 second breath and the 11 second one inside it (0..1)
uniform sampler2D L;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float dec(float s){return pow(max(s,0.),2.2);}
vec3 dec3(vec3 s){return pow(max(s,vec3(0.)),vec3(2.2));}
vec3 s2l(vec3 s){return mix(s/12.92,pow((s+.055)/1.055,vec3(2.4)),step(vec3(.04045),s));}
vec3 l2s(vec3 c){return mix(12.92*c,1.055*pow(max(c,vec3(.000001)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
vec3 fire(float h){h=max(h,0.);return vec3(h,h*(.030+.50*h/(h+1.15)),h*(.002+.20*h*h/(h*h+9.)));}
vec3 lit(float i){i=max(i,0.);return vec3(i,i*(.050+.26*i/(i+.22)),i*(.022+.03*i/(i+.6)));}
const vec3 ICE=vec3(.52,.74,1.),NIGHT=vec3(.19,.49,1.);
vec3 show(vec3 c){float m=max(max(c.r,c.g),max(c.b,.00001));float y=(m*(2.51*m+.03))/(m*(2.43*m+.59)+.14);return l2s(c*min(y,1.)/m);}
vec3 unshow(vec3 s){vec3 d=s2l(s);float y=min(max(max(d.r,d.g),max(d.b,.000001)),.995),b=.03-.59*y,a=2.51-2.43*y;return d*((-b+sqrt(b*b+.56*a*y))/(2.*a))/y;}
float grain(){return (h1(v*917.3+fract(t*.37)*11.)-.5)*.022;}
// head at h, tail running along d. x: core, y: tail, z: the glow around it
vec3 comet(vec2 p,vec2 h,vec2 d){vec2 q=p-h;float a=dot(q,d),b=dot(q,vec2(-d.y,d.x)),r=length(q);
  float w=.0055+.034*max(a,0.)+.012*a*a;float k=b/w;
  float n=textureLod(L,vec2(k*.050+.31,a*.21-t*.52),0.).g,m=textureLod(L,vec2(k*.017+.77,a*.09-t*.23),0.).b;
  float on=smoothstep(-.012,.03,a);float body=exp(-k*k*.55)*(.30+1.5*n*n+.5*m)+.9*exp(-k*k*5.)*exp(-a*1.5);
  float tail=on*body*exp(-a*.62)*(.85+.25*sin(t*7.3+a*9.)*n);
  float sp=0.;for(int i=0;i<2;i++){float f=float(i);vec2 c=vec2(a*(16.+f*9.)-t*(5.+f*3.),b*(46.+f*20.));vec2 id=floor(c),g=fract(c)-.5;float e=h1(id+f*7.);
    sp+=step(.86,e)*smoothstep(.22,.0,length(g*vec2(.35,1.)))*exp(-k*k*.18)*on*exp(-a*.8);}
  float head=.00034/(r*r+.00006)+.010/(r+.012)*exp(-r*2.6)*(.85+.15*sin(t*11.)*sin(t*5.1));
  return vec3(head,tail+sp*1.1,exp(-r*3.2)*.10+on*exp(-abs(b)*7.)*exp(-a*.7)*.11);}
`;
  const VERT = `#version 300 es
in vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
  // spread what is hot, one direction at a time
  const BLUR = `#version 300 es
precision highp float;in vec2 v;out vec4 O;uniform sampler2D I;uniform vec2 d;
void main(){vec2 u=vec2(v.x,1.-v.y);vec3 c=texture(I,u).rgb;c*=c*.1964;
vec3 a;a=texture(I,u+d*1.411).rgb;c+=a*a*.2969;a=texture(I,u-d*1.411).rgb;c+=a*a*.2969;a=texture(I,u+d*3.294).rgb;c+=a*a*.0945;a=texture(I,u-d*3.294).rgb;c+=a*a*.0945;a=texture(I,u+d*5.176).rgb;c+=a*a*.0104;a=texture(I,u-d*5.176).rgb;c+=a*a*.0104;O=vec4(sqrt(c),1.);}`;

  /* ---- fetching: what is needed first is asked for first ---- */
  const kept = {};
  const picture = (url, first) => kept[url] || (kept[url] = fetch(url, { priority: first ? 'high' : 'low' }).then((r) => { if (!r.ok) throw new Error(r.status + ' ' + url); return r.blob(); })
    .then((b) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).catch(() => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error(url)); im.src = URL.createObjectURL(b); }))));
  const again = (url, first) => picture(url, first).catch((e) => { delete kept[url]; return new Promise((ok) => setTimeout(ok, 1200)).then(() => picture(url, first)); }); // one bad request should not cost anybody the valley
  const letGo = (url) => { const p = kept[url]; delete kept[url]; if (p) p.then((s) => s.close && s.close()).catch(() => {}); };

  /* size of the drawing: css size x density (never more than `most` across), x how much of that this machine can manage */
  window.engine = function (cv) {
    const G = { dead: '', slow: false, lost: false, losses: 0, card: '', gpu: 0, held: 0, mode: 'ring', scale: { ring: 1, valley: 1, film: 1 }, top: { ring: 1, valley: 1, film: 1 }, w: 0, h: 0 };
    const force = /[?&]live\b/.test(location.search) || window.__live;
    let gl = null; try { gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
    if (!gl) { G.dead = 'this browser gives the page no 3D graphics'; return G; }
    { const x = /firefox/i.test(navigator.userAgent) ? null : gl.getExtension('WEBGL_debug_renderer_info'); G.card = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); }
    if (!force && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(G.card)) { G.dead = 'the 3D graphics here are only being imitated'; const l = gl.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); return G; }

    const T2 = gl.TEXTURE_2D, TA = gl.TEXTURE_2D_ARRAY, P = {}, X = {}, wants = [], asked = {};
    let par, ani, most, tq, asking = null, small = null, uploads = [], unit = 0, life = 0; const SPARE = 20;
    const bind = (i, k, tex) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(k, tex); };
    const params = (k, s) => { const p = (a, b) => gl.texParameteri(k, a, b); p(gl.TEXTURE_MIN_FILTER, s.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); p(gl.TEXTURE_MAG_FILTER, gl.LINEAR); const w = s.wrap === 'tile' ? gl.REPEAT : s.wrap === 'mirror' ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE; p(gl.TEXTURE_WRAP_S, w); p(gl.TEXTURE_WRAP_T, w); if (s.sharp && ani) gl.texParameterf(k, ani.TEXTURE_MAX_ANISOTROPY_EXT, most); };

    /* ---- shaders: started, then looked at now and again until they are done ---- */
    const begin = (frag) => { const make = (k, src) => { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); return s; }, p = gl.createProgram(), a = make(gl.VERTEX_SHADER, VERT), b = make(gl.FRAGMENT_SHADER, frag); gl.attachShader(p, a); gl.attachShader(p, b); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return { p, a, b, u: {}, done: false, since: performance.now() }; };
    const at = (q, n) => (n in q.u ? q.u[n] : (q.u[n] = gl.getUniformLocation(q.p, n)));
    const settled = (q) => {
      if (q.done) return true; const waited = performance.now() - q.since;
      if (par) { if (!gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR)) { if (waited > 60000 && !gl.isContextLost()) G.dead = 'the shaders never finished building'; return false; } } else if (waited < 60) return false;      // asking for the answer before it is ready would stop the whole page
      if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) { if (!gl.isContextLost()) { console.warn('shader: ' + (gl.getShaderInfoLog(q.b) || gl.getProgramInfoLog(q.p))); G.dead = 'a shader would not build on this card'; } return false; }
      gl.useProgram(q.p); Object.keys(X).forEach((n) => { const u = at(q, n); if (u) gl.uniform1i(u, X[n].i); }); q.done = true; q.took = Math.round(waited); return true;
    };
    G.shader = (name, frag, glow) => { asked[name] = [frag, glow]; if (!G.lost) { P[name] = begin(COMMON + frag); if (glow) { P[name + '*'] = begin(COMMON + '#define GLOW\n' + frag); if (!P.blur) P.blur = begin(BLUR); } } };

    /* ---- pictures ----
       flat: {url, wrap, sharp}    layers: {urls}    stack: {url, h}, one tall picture cut into sheets    field: {w, h, data} numbers */
    const seat = (n) => Object.values(P).forEach((q) => { if (!q.done) return; const u = at(q, n); if (u) { gl.useProgram(q.p); gl.uniform1i(u, X[n].i); } });      // a picture that is asked for after a shader is ready still has to be pointed at
    const place = (n, s) => { const isNew = !X[n], x = X[n] || (X[n] = { i: unit++ }); if (isNew) seat(n); x.s = s; x.ready = false; x.k = s.urls || s.h && s.url ? TA : T2; if (x.tex) gl.deleteTexture(x.tex); x.tex = gl.createTexture(); bind(x.i, x.k, x.tex); if (x.k === T2) gl.texImage2D(T2, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return x; };
    const load = (n, s) => {
      const x = place(n, s), me = life, up = (f) => uploads.push(() => { if (me !== life || X[n] !== x || x.s !== s) return; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); f(); }), bad = (e) => { if (me === life) { console.warn(String(e && e.message || e)); G.dead = 'a picture did not arrive'; } };
      if (s.later) return;                                                          // its place is kept; it is on its way
      if (s.data) up(() => { bind(x.i, T2, x.tex); gl.texImage2D(T2, 0, gl.RGBA16F, s.w, s.h2, 0, gl.RGBA, gl.FLOAT, s.data); params(T2, s); x.ready = true; });
      else if (s.urls) { let got = 0; s.urls.forEach((u, k) => again(u, s.first).then((im) => up(() => { const lv = Math.floor(Math.log2(Math.max(im.width, im.height))) + 1; bind(x.i, TA, x.tex); if (!x.room) { gl.texStorage3D(TA, lv, gl.RGBA8, im.width, im.height, s.urls.length); x.room = true; } gl.texSubImage3D(TA, 0, 0, 0, k, im.width, im.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, im); letGo(u); if (++got === s.urls.length) uploads.push(() => { if (me !== life) return; bind(x.i, TA, x.tex); gl.generateMipmap(TA); params(TA, s); x.ready = true; }); })).catch(bad)); }
      else if (s.h) again(s.url, s.first).then((im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }); g.drawImage(im, 0, 0); const d = new Uint8Array(g.getImageData(0, 0, c.width, c.height).data.buffer); letGo(s.url); up(() => { bind(x.i, TA, x.tex); gl.texImage3D(TA, 0, gl.RGBA8, c.width, s.h, c.height / s.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); params(TA, s); x.ready = true; }); }).catch(bad);
      else again(s.url, s.first).then((im) => up(() => { bind(x.i, T2, x.tex); gl.texImage2D(T2, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(T2); params(T2, s); letGo(s.url); x.ready = true; })).catch(bad);
    };
    G.picture = (n, s) => { s = Object.assign({ mip: true }, s); const i = wants.findIndex((q) => q[0] === n); if (i >= 0) wants[i] = [n, s]; else wants.push([n, s]); if (!G.lost) load(n, s); };
    G.swap = (list, done) => { const me = life; Promise.all(list.map(([n, s]) => again(s.url, true))).then((ims) => uploads.push(() => { if (me !== life) return; list.forEach(([n, s], k) => { s = Object.assign({ mip: true }, s); const x = X[n], old = x.tex; x.tex = gl.createTexture(); x.s = s; bind(x.i, T2, x.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(T2, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ims[k]); gl.generateMipmap(T2); params(T2, s); gl.deleteTexture(old); letGo(s.url); x.ready = true; const i = wants.findIndex((q) => q[0] === n); wants[i] = [n, s]; }); done(); })).catch(() => {}); };
    // is everything these need on the card?
    G.has = (shaders, pictures) => !G.dead && !G.lost && shaders.every((n) => P[n] && settled(P[n]) && (!P[n + '*'] || (settled(P[n + '*']) && settled(P.blur)))) && pictures.every((n) => X[n] && X[n].ready);
    G.took = () => Object.keys(P).map((n) => n + ' ' + (P[n].took === undefined ? '...' : P[n].took)).join('  ');

    const start = () => {
      par = gl.getExtension('KHR_parallel_shader_compile'); G.quiet = !!par; ani = gl.getExtension('EXT_texture_filter_anisotropic'); most = ani ? Math.min(8, gl.getParameter(ani.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1; tq = gl.getExtension('EXT_disjoint_timer_query_webgl2'); asking = null; small = null;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 1);
    };
    start(); X.G1 = { i: unit++, ready: true }; X.G2 = { i: unit++, ready: true };

    /* ---- the small, spread copies of what is hot ---- */
    const target = (w, h) => { const tex = gl.createTexture(), fb = gl.createFramebuffer(); bind(SPARE, T2, tex); gl.texImage2D(T2, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); params(T2, {}); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, tex, 0); return { tex, fb, w, h }; };
    const makeSmall = () => { if (small) small.forEach((q) => { gl.deleteTexture(q.tex); gl.deleteFramebuffer(q.fb); }); const w = Math.max(8, Math.ceil(cv.width / 4)), h = Math.max(8, Math.ceil(cv.height / 4)), w2 = Math.max(4, Math.ceil(w / 4)), h2 = Math.max(4, Math.ceil(h / 4)); small = [target(w, h), target(w, h), target(w2, h2), target(w2, h2)]; small.w = cv.width; small.h = cv.height; };
    const pass = (from, to, dx, dy) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb); gl.viewport(0, 0, to.w, to.h); bind(SPARE, T2, from.tex); gl.uniform2f(at(P.blur, 'd'), dx, dy); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const spread = (hot) => {
      if (!small || small.w !== cv.width || small.h !== cv.height) makeSmall(); const [a, b, c, d] = small;
      gl.useProgram(hot.p); gl.bindFramebuffer(gl.FRAMEBUFFER, a.fb); gl.viewport(0, 0, a.w, a.h); bind(X.G1.i, T2, null); bind(X.G2.i, T2, null); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(P.blur.p); gl.uniform1i(at(P.blur, 'I'), SPARE); pass(a, b, 1 / a.w, 0); pass(b, a, 0, 1 / a.h); pass(a, c, 1.5 / a.w, 0); pass(c, d, 0, 1.6 / c.h); pass(d, c, 1.6 / c.w, 0); pass(c, d, 0, 2.6 / c.h); pass(d, c, 2.6 / c.w, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); bind(X.G1.i, T2, a.tex); bind(X.G2.i, T2, c.tex);
    };

    /* ---- a frame ---- */
    let cw = 1, ch = 1; const fit = () => { cw = cv.clientWidth || innerWidth; ch = cv.clientHeight || innerHeight; }; fit(); if (window.ResizeObserver) new ResizeObserver(fit).observe(cv); addEventListener('resize', fit);
    const DENSE = { ring: [2, 1900], valley: [1.6, 1600], film: [1.8, 1800] }, FLOOR = 0.5;      // any softer than that and the filmed version looks better
    let now = 0; const T0 = performance.now();
    G.open = (mode, t) => { // start one: choose its size, wipe it
      now = t; if (G.mode !== mode) { G.mode = mode; gaps.length = 0; hush = 6; }
      const [d, m] = DENSE[mode], k = Math.min(window.devicePixelRatio || 1, d, m / Math.max(1, cw, ch)) * G.scale[mode], w = Math.max(2, Math.round(cw * k)), h = Math.max(2, Math.round(ch * k));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } G.w = w; G.h = h;
      if (tq && !asking) { asking = gl.createQuery(); gl.beginQuery(tq.TIME_ELAPSED_EXT, asking); asking.on = true; }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    };
    const secs = () => (now - T0) / 1000 * (calm.matches ? 0.6 : 1) + 40;
    G.draw = (name, over, fill, part) => { // over: laid on top of what is already there. part: only this much of the screen, x y w h, y up
      const main = P[name], hot = P[name + '*'], both = hot ? [main, hot] : [main];
      const set = (n, a, b, c, d) => { for (const q of both) { const u = at(q, n); if (!u) continue; gl.useProgram(q.p); if (a.length) gl.uniform4fv(u, a); else if (d !== undefined) gl.uniform4f(u, a, b, c, d); else if (c !== undefined) gl.uniform3f(u, a, b, c); else if (b !== undefined) gl.uniform2f(u, a, b); else gl.uniform1f(u, a); } };
      set('t', secs()); set('asp', cw / ch); set('br', breath(88)); set('bh', breath(11)); fill(set);
      if (hot) spread(hot); gl.useProgram(main.p); gl.viewport(0, 0, cv.width, cv.height); if (over) gl.enable(gl.BLEND);
      if (part) { const f = (v, m) => Math.max(0, Math.min(m, v)), x0 = Math.floor(f(part[0], 1) * cv.width), y0 = Math.floor(f(part[1], 1) * cv.height); gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, y0, Math.ceil(f(part[0] + part[2], 1) * cv.width) - x0, Math.ceil(f(part[1] + part[3], 1) * cv.height) - y0); }
      gl.drawArrays(gl.TRIANGLES, 0, 3); if (part) gl.disable(gl.SCISSOR_TEST); if (over) gl.disable(gl.BLEND);
    };
    G.wipe = () => gl.clear(gl.COLOR_BUFFER_BIT);
    G.close = () => { if (asking && asking.on) { gl.endQuery(tq.TIME_ELAPSED_EXT); asking.on = false; } };
    // the first time a scene is drawn the driver does a lot of work. Do that early, on a postage stamp, not when somebody walks in
    G.warm = (name, fill) => {
      const t = target(32, 18); if (P[name + '*'] && !small) { makeSmall(); bind(X.G1.i, T2, small[0].tex); bind(X.G2.i, T2, small[2].tex); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, 32, 18);
      [P[name], P[name + '*']].forEach((q) => { if (!q) return; gl.useProgram(q.p); fill((n, ...a) => { const u = at(q, n); if (u) a[0].length ? gl.uniform4fv(u, a[0]) : gl['uniform' + a.length + 'f'](u, ...a); }); gl.uniform1f(at(q, 'asp'), 16 / 9); gl.drawArrays(gl.TRIANGLES, 0, 3); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(t.fb); gl.deleteTexture(t.tex);
    };
    // before anybody gets there: time a quarter of a frame of the heavy scene, and choose its size from that. A card that has been idling reads slow, so this leans hopeful
    let gauge = null; G.gauge = (name, fill, want) => {
      if (!tq || gauge || !P[name].done) return; const [d, m] = DENSE.valley, k = Math.min(window.devicePixelRatio || 1, d, m / Math.max(1, cw, ch)), w = Math.max(16, Math.round(cw * k / 2)), h = Math.max(16, Math.round(ch * k / 2)), t = target(w, h), q = P[name];
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, w, h); gl.useProgram(q.p); gl.uniform1f(at(q, 'asp'), cw / ch); fill((n, ...a) => { const u = at(q, n); if (u) a[0].length ? gl.uniform4fv(u, a[0]) : gl['uniform' + a.length + 'f'](u, ...a); });
      const o = gl.createQuery(); gl.beginQuery(tq.TIME_ELAPSED_EXT, o); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.endQuery(tq.TIME_ELAPSED_EXT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gauge = { o, t, want, tries: 0 };
    };
    const readGauge = () => { if (!gauge || !tq || !gl.getQueryParameter(gauge.o, gl.QUERY_RESULT_AVAILABLE)) return; const off = gl.getParameter(tq.GPU_DISJOINT_EXT), ms = gl.getQueryParameter(gauge.o, gl.QUERY_RESULT) / 1e6 / 2 * 4 * 1.12; gl.deleteQuery(gauge.o); gl.deleteFramebuffer(gauge.t.fb); gl.deleteTexture(gauge.t.tex); if (!off && ms > 0.2 && ms < 4000) { G.guess = ms; if (ms * FLOOR * FLOOR > gauge.want * 2.5 && !force) G.slow = true; G.scale.valley = Math.round(Math.max(FLOOR, Math.min(1, Math.sqrt(gauge.want * 0.9 / ms))) * 32) / 32; } gauge = null; };
    // pictures waiting to go to the card: one a frame, or two if they are quick
    G.pump = () => { readGauge(); const t = performance.now(); do { const f = uploads.shift(); if (!f) return; f(); hush = Math.max(hush, 3); } while (performance.now() - t < 3); };

    /* ---- keeping up. Smooth comes before sharp ---- */
    // held: some browsers hold a page to 30 frames a second to save the battery. That is not the card struggling, and fewer pixels would not buy a thing
    const gaps = []; let hush = 20, crawl = 0, still = 0, doubt = 0, was = null, drift = 0, stall = 0; const trims = { ring: 0, valley: 0, film: 0 };
    G.pace = (gap, want) => {
      want = Math.max(want, G.held);
      if (tq && asking && !asking.on) { if (gl.getQueryParameter(asking, gl.QUERY_RESULT_AVAILABLE)) { const ms = gl.getParameter(tq.GPU_DISJOINT_EXT) ? 0 : gl.getQueryParameter(asking, gl.QUERY_RESULT) / 1e6; if (ms > 0.05 && ms < 2000) G.gpu = G.gpu ? G.gpu * 0.7 + ms * 0.3 : ms; gl.deleteQuery(asking); asking = null; } }
      if (gap > 900) { gaps.length = 0; hush = 6; if (++stall > 3 && !force) G.slow = true; return; } stall = 0; if (hush > 0) { hush--; if (gap < want * 7) return; }
      gaps.push(gap); const n = gaps.length; if (n < 10 && !(n > 2 && gaps.reduce((a, b) => a + b) > want * 25)) return;        // ten frames, or three that took an age
      const s = gaps.slice().sort((a, b) => a - b), late = s.filter((g) => g > want * 1.5).length, mid = late > 2 ? s.reduce((a, b) => a + b) / n : s[n >> 1], m = G.mode, k = G.scale[m], even = n === 10 && s[8] - s[1] < 7 && mid > 26 && mid < 45; G.mid = mid; gaps.length = 0; drift = drift * 0.75 + late;
      if (G.held && mid < G.held * 0.72) { G.held = 0; return; }
      const change = (x) => { G.scale[m] = Math.round(Math.max(FLOOR, Math.min(G.top[m], x)) * 32) / 32; if (G.scale[m] !== k) { hush = 5; still = 0; G.gpu = 0; drift = 0; } };
      if (mid > want * 1.28 || late > 2) {
        if (even && !G.held && (G.gpu ? G.gpu < mid * 0.45 : was && was.m === m && k <= was.k * 0.6 && mid > was.mid * 0.9)) { G.held = mid; if (was && was.m === m) { G.top[m] = 1; change(was.k); } was = null; return; }
        if (!was || was.m !== m) was = { m, k, mid };
        if (k <= FLOOR) { if (G.gpu && G.gpu < want * 0.6) return; crawl += mid * n; if (!force && mid > want * 1.6 && crawl > 2000) G.slow = true; return; }
        if (G.gpu && G.gpu < want * 0.6) { if (++doubt < 4) return; tq = null; G.gpu = 0; }   // something else is holding it up and fewer pixels would not help. If that goes on, the clock on the card is not to be trusted
        if (still > 0) G.top[m] = Math.min(G.top[m], Math.max(FLOOR, k * 0.94)); change(k * Math.max(mid > want * 6 ? 0.1 : 0.55, Math.min(0.92, Math.sqrt(want * 0.92 / (G.gpu > want ? G.gpu : mid)))));
      } else if (drift > 2 && trims[m] < 4 && k > FLOOR && !(G.gpu && G.gpu < want * 0.5)) { trims[m]++; G.top[m] = Math.min(G.top[m], k * 0.97); change(k * 0.93);   // nearly keeping up is not keeping up: one late frame in ten is a stutter
      } else { crawl = 0; doubt = 0; was = null; if (late === 0) still++; const room = G.gpu ? G.gpu < want * 0.42 : still > 45; if (k < G.top[m] && still > (G.gpu ? 5 : 12) && room) { change(k * (G.gpu ? 1.2 : 1.12)); still = 1; } }
    };

    /* ---- a phone or a laptop can take the graphics back at any time. Give way, then build it all again ---- */
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); G.lost = true; G.losses++; life++; uploads = []; asking = null; gauge = null; small = null; Object.keys(P).forEach((n) => delete P[n]); Object.values(X).forEach((x) => { x.ready = false; x.room = false; x.tex = null; }); X.G1.ready = X.G2.ready = true; if (G.onlost) G.onlost(); });
    cv.addEventListener('webglcontextrestored', () => { G.lost = false; if (G.losses > 4) { G.dead = 'the graphics keep being taken away'; return; } start(); Object.keys(asked).forEach((n) => G.shader(n, ...asked[n])); wants.forEach(([n, s]) => load(n, s)); });
    return G;
  };
})();
