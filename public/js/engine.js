/* One canvas, one fragment shader, the pictures it reads, and a real glow: what is hot is drawn small first, spread, and laid back over the scene. */
(function () {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const T0 = performance.now();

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
// head at h, tail running along d. s = size. x: core, y: tail, z: the glow around it
vec3 comet(vec2 p,vec2 h,vec2 d,float s){vec2 q=(p-h)/s;float a=dot(q,d),b=dot(q,vec2(-d.y,d.x)),r=length(q);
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

  const cache = {};
  const picture = (url) => cache[url] || (cache[url] = fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.blob(); })
    .then((b) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }))
    .catch(() => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = url; })));
  // big pictures that only one scene reads are let go once they are on the card
  const drop = (url, src) => { if (/(tall|wide|skin|ring)-/.test(url)) { delete cache[url]; if (src.close) src.close(); } };
  window.fetchAhead = (list) => list.forEach((u) => picture(u).catch(() => {}));

  /* options
     frag, pics {name: url or [url, 'tile' | 'mirror']}, layers {name: [urls]}, stacks {name: [url, height of one]},
     fields {name: {w, h, data: Float32Array (rgba), smooth}}, frame(set, dt), alpha, glow, cap, density */
  window.scene = function (cv, o) {
    const S = { cv, ready: false, dead: false, on: false, raf: 0, last: 0, scale: 1 };
    let gl = null;
    try { gl = cv.getContext('webgl2', { antialias: false, alpha: !!o.alpha, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
    if (!gl) { S.dead = true; S.run = S.once = S.swap = function () {}; S.loaded = Promise.resolve(false); return S; }
    const TT = gl.TEXTURE_2D, TA = gl.TEXTURE_2D_ARRAY;
    const build = () => {

    const program = (frag) => {
      const make = (kind, src) => { const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn(gl.getShaderInfoLog(s)); return s; };
      const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, frag)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
      const u = {}; return { p, at: (n) => (n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n))), ok: () => gl.getProgramParameter(p, gl.LINK_STATUS) };
    };
    const main = program(COMMON + o.frag), hot = o.glow ? program(COMMON + '#define GLOW\n' + o.frag) : null, blur = o.glow ? program(BLUR) : null;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const both = hot ? [main, hot] : [main];
    const set = (n, a, b, c, d) => both.forEach((q) => { const u = q.at(n); if (!u) return; gl.useProgram(q.p); if (a.length) gl.uniform4fv(u, a); else if (d !== undefined) gl.uniform4f(u, a, b, c, d); else if (c !== undefined) gl.uniform3f(u, a, b, c); else if (b !== undefined) gl.uniform2f(u, a, b); else gl.uniform1f(u, a); });
    const unit = (n, i) => both.forEach((q) => { const u = q.at(n); if (u) { gl.useProgram(q.p); gl.uniform1i(u, i); } });
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic'), most = aniso ? Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1;
    const params = (tt, wrap, mip, near, sharp) => { const P = (k, x) => gl.texParameteri(tt, k, x); P(gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); P(gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR); P(gl.TEXTURE_WRAP_S, wrap); P(gl.TEXTURE_WRAP_T, wrap); if (sharp && aniso) gl.texParameterf(tt, aniso.TEXTURE_MAX_ANISOTROPY_EXT, most); };

    let next = 0; const slot = {}, jobs = [];
    const bind = (i, tt, tex) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(tt, tex); };
    const flat = (n, spec) => {
      spec = [].concat(spec); const s = slot[n] || (slot[n] = { i: next++, tex: gl.createTexture() }); unit(n, s.i);
      return picture(spec[0]).then((src) => { bind(s.i, TT, s.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(TT, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(TT); drop(spec[0], src); params(TT, spec[1] === 'tile' ? gl.REPEAT : spec[1] === 'mirror' ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE, true, false, spec[1] === 'tile'); });
    };
    Object.keys(o.pics || {}).forEach((n) => { const s = [].concat(o.pics[n]); slot[n] = { i: next++, tex: gl.createTexture() }; bind(slot[n].i, TT, slot[n].tex); gl.texImage2D(TT, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); jobs.push(flat(n, s)); });
    Object.keys(o.layers || {}).forEach((n) => { const list = o.layers[n], i = next++, tex = gl.createTexture(); unit(n, i);
      jobs.push(Promise.all(list.map(picture)).then((srcs) => { const w = srcs[0].width, h = srcs[0].height, lv = Math.floor(Math.log2(Math.max(w, h))) + 1; bind(i, TA, tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texStorage3D(TA, lv, gl.RGBA8, w, h, list.length); srcs.forEach((s, k) => gl.texSubImage3D(TA, 0, 0, 0, k, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, s)); gl.generateMipmap(TA); srcs.forEach((s, k) => drop(list[k], s)); params(TA, gl.REPEAT, true, false, true); })); });
    Object.keys(o.stacks || {}).forEach((n) => { const i = next++, tex = gl.createTexture(), [url, sh] = o.stacks[n]; unit(n, i);
      jobs.push(picture(url).then((s) => { const c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const x = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }); x.drawImage(s, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; bind(i, TA, tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(TA, 0, gl.RGBA8, c.width, sh, c.height / sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(d.buffer)); params(TA, gl.REPEAT, false, false, false); })); });
    Object.keys(o.fields || {}).forEach((n) => { const f = o.fields[n], i = next++, tex = gl.createTexture(); unit(n, i); bind(i, TT, tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(TT, 0, f.smooth ? gl.RGBA16F : gl.RGBA32F, f.w, f.h, 0, gl.RGBA, gl.FLOAT, f.data); params(TT, gl.CLAMP_TO_EDGE, false, !f.smooth, false); });
    S.swap = (pics) => { Object.assign(o.pics, pics); return Promise.all(Object.keys(pics).map((n) => flat(n, pics[n]))); };

    // the small, spread copies of what is hot
    let small = null; const GU = next; if (o.glow) { next += 3; unit('G1', GU); unit('G2', GU + 1); }
    const target = (w, h) => { const tex = gl.createTexture(), fb = gl.createFramebuffer(); bind(GU + 2, TT, tex); gl.texImage2D(TT, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); params(TT, gl.CLAMP_TO_EDGE, false, false, false); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, TT, tex, 0); return { tex, fb, w, h }; };
    const makeSmall = () => { if (small) small.forEach((q) => { gl.deleteTexture(q.tex); gl.deleteFramebuffer(q.fb); }); const w = Math.max(8, Math.ceil(cv.width / 4)), h = Math.max(8, Math.ceil(cv.height / 4)), w2 = Math.max(4, Math.ceil(w / 4)), h2 = Math.max(4, Math.ceil(h / 4)); small = [target(w, h), target(w, h), target(w2, h2), target(w2, h2)]; small.w = cv.width; small.h = cv.height; };
    const pass = (from, to, dx, dy) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb); gl.viewport(0, 0, to.w, to.h); bind(GU + 2, TT, from.tex); gl.uniform2f(blur.at('d'), dx, dy); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const spread = () => {
      if (!small || small.w !== cv.width || small.h !== cv.height) makeSmall(); const [a, b, c, d] = small;
      gl.useProgram(hot.p); gl.bindFramebuffer(gl.FRAMEBUFFER, a.fb); gl.viewport(0, 0, a.w, a.h); bind(GU, TT, null); bind(GU + 1, TT, null); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(blur.p); gl.uniform1i(blur.at('I'), GU + 2); pass(a, b, 1 / a.w, 0); pass(b, a, 0, 1 / a.h); pass(a, c, 1.5 / a.w, 0); pass(c, d, 0, 1.6 / c.h); pass(d, c, 1.6 / c.w, 0); pass(c, d, 0, 2.6 / c.h); pass(d, c, 2.6 / c.w, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); bind(GU, TT, a.tex); bind(GU + 1, TT, c.tex);
    };

    S.loaded = Promise.all(jobs).then(() => { if (S.lost) return false; if (!main.ok() || (hot && !hot.ok()) || (blur && !blur.ok())) throw new Error('link'); S.ready = true; kick(); return true; }).catch((e) => { if (S.lost) return false; console.warn(String(e && e.message || e)); S.dead = true; return false; });

    const size = () => { const w = cv.offsetWidth, h = cv.offsetHeight, k = Math.min(window.devicePixelRatio || 1, o.density || 1.6, (o.cap || 1700) / Math.max(1, w, h)) * S.scale; const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } };
    let slow = 0, seen = 0, ups = 0;
    const draw = (now) => {
      S.raf = 0; if (S.dead || !S.ready || !S.on) return;
      const gap = now - S.last;
      if (gap >= 15) {
        const dt = S.last ? Math.min(0.1, gap / 1000) : 0.016; S.last = now; size();
        // a slower phone gets fewer pixels before it gets fewer frames
        S.gap = gap; if (++seen > 4 && gap < 700) { slow = seen < 7 ? gap : slow * 0.8 + gap * 0.2; if (seen > 11 && slow > 23 && S.scale > 0.4) { S.scale = Math.max(0.4, S.scale * Math.max(0.6, Math.min(0.92, Math.sqrt(17 / slow)))); seen = 0; } else if (slow < 17.6 && seen > 400 && S.scale < 1 && ups < 2) { S.scale = Math.min(1, S.scale * 1.12); ups++; seen = 0; } }
        set('t', (now - T0) / 1000 * (calm.matches ? 0.6 : 1) + 40); set('asp', cv.width / cv.height); set('br', breath(88)); set('bh', breath(11));
        o.frame(set, dt); if (o.glow) spread(); gl.useProgram(main.p); gl.viewport(0, 0, cv.width, cv.height); gl.drawArrays(gl.TRIANGLES, 0, 3); if (!S.shown) { S.shown = true; cv.classList.add('live'); }
      }
      kick();
    };
    const kick = () => { if (!S.raf && S.on && S.ready && !S.dead) S.raf = requestAnimationFrame(draw); };
    S.run = (on) => { if (on === S.on) return; S.on = on; S.last = 0; if (on) kick(); };
    S.once = () => { if (calm.matches) { S.last = 0; kick(); } };
    };
    build();
    // a phone can take the graphics back while you are in another app. The stills hold the place until it gives them back
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(S.raf); S.raf = 0; S.ready = S.shown = false; S.lost = true; cv.classList.remove('live'); });
    cv.addEventListener('webglcontextrestored', () => { S.lost = false; build(); });
    return S;
  };
  // the whole place breathes once every 88 seconds, and more shallowly eight times inside that, for everybody at the same moment
  window.breath = (s) => (0.5 - 0.5 * Math.cos((Date.now() / 1000 % s) / s * Math.PI * 2));
  window.calm = calm;
})();
