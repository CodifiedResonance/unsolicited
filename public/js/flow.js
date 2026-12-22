/* The course of the river and the colour of heat. The same line that cut the rock steers the lava. */
window.FLOW = (function () {
  // left/right, distance, half width: from the hills down to your feet
  const PTS = [[30, 250, 3.0], [12, 182, 3.0], [-15, 136, 2.9], [-14, 103, 3.0], [3, 83, 3.1], [12.6, 68, 3.4], [10.6, 56, 4.0], [5.4, 46.5, 6.0], [0.5, 35.6, 10.2], [-1.9, 29.0, 7.0], [-3.7, 24.4, 3.6], [-3.75, 20.7, 2.75], [-2.5, 18.4, 2.45], [0.1, 16.9, 1.7], [2.3, 15.4, 1.22], [3.45, 13.1, 1.05], [3.5, 10.7, 1.12], [5.4, 8.3, 1.4], [11, 6.2, 1.8], [18, 4.6, 2.0]];
  const per = 24, X = [], Y = [], H = [], G = [];
  const at = (i) => (i < 0 ? PTS[0].map((v, k) => 2 * v - PTS[1][k]) : i >= PTS.length ? PTS[PTS.length - 1].map((v, k) => 2 * v - PTS[PTS.length - 2][k]) : PTS[i]);
  for (let i = 0; i < PTS.length - 1; i++) for (let j = 0; j < per; j++) { const t = j / per, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], f = (k) => 0.5 * (2 * b[k] + (-a[k] + c[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t * t * t); X.push(f(0)); Y.push(f(1)); H.push(f(2)); }
  { const e = PTS[PTS.length - 1]; X.push(e[0]); Y.push(e[1]); H.push(e[2]); }
  // it runs faster where it is narrow, so the skin is stretched there
  G[0] = 0; for (let i = 1; i < X.length; i++) G[i] = G[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]) * Math.pow((H[i] + H[i - 1]) / 6.4, 0.28);
  // for every place on the screen plane: how far down the river, how far across, how wide. A few rows at a time, so nobody waits for it
  const field = (done) => {
    const w = 288, h = 208, o = new Float32Array(w * h * 4), n = X.length - 1; let j = 0;
    const rows = () => { const until = performance.now() + 4; for (; j < h && performance.now() < until; j++) { const Z = -11 + 19.46 * (j + 0.5) / h, d = 162 / Math.max(0.5, 9 - Z); let near = 0;
      for (let i = 0; i < w; i++) { const x = (-16.5 + 33 * (i + 0.5) / w) * d / 18; let best = 1e18, bi = 0, bt = 0;
        for (let k = 0; k <= n; k += 6) { const q = (x - X[k]) * (x - X[k]) + (d - Y[k]) * (d - Y[k]); if (q < best) { best = q; near = k; } }
        best = 1e18; for (let k = Math.max(0, near - 10); k < Math.min(n, near + 10); k++) { const ux = X[k + 1] - X[k], uy = Y[k + 1] - Y[k], t = Math.min(1, Math.max(0, ((x - X[k]) * ux + (d - Y[k]) * uy) / (ux * ux + uy * uy))), ex = x - X[k] - t * ux, ey = d - Y[k] - t * uy, q = ex * ex + ey * ey; if (q < best) { best = q; bi = k; bt = t; } }
        const ux = X[bi + 1] - X[bi], uy = Y[bi + 1] - Y[bi], l = Math.hypot(ux, uy), c = (j * w + i) * 4; const g = G[bi] + bt * (G[bi + 1] - G[bi]), s = Math.floor(g / 4); o[c] = s; o[c + 1] = g - s * 4; o[c + 2] = (ux * (d - Y[bi]) - uy * (x - X[bi])) / l; o[c + 3] = H[bi] + bt * (H[bi + 1] - H[bi]); } }
      if (j < h) setTimeout(rows, 0); else done({ data: o, w, h2: h, mip: false }); };
    rows();
  };
  // the colour of heat, dark skin to open lava, read out of the reference picture of the river
  const HEAT = [[0, 0, 0], [9, 0, 1], [23, 1, 3], [35, 2, 5], [47, 5, 6], [63, 8, 6], [88, 14, 7], [112, 22, 7], [140, 33, 8], [168, 48, 10], [197, 66, 11], [224, 92, 17], [245, 126, 24], [254, 166, 38], [255, 205, 84], [255, 232, 140]];
  const heat = () => { const n = 256, o = new Float32Array(n * 4), lin = (s) => (s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4));
    for (let i = 0; i < n; i++) { const f = i / (n - 1) * (HEAT.length - 1), a = Math.min(HEAT.length - 2, Math.floor(f)), k = f - a, c = [0, 1, 2].map((j) => lin((HEAT[a][j] * (1 - k) + HEAT[a + 1][j] * k) / 255)), y = Math.min(0.995, Math.max(...c, 1e-6)), b = 0.03 - 0.59 * y, q = 2.51 - 2.43 * y, m = (-b + Math.sqrt(b * b + 0.56 * q * y)) / (2 * q); c.forEach((v, j) => { o[i * 4 + j] = v * m / y; }); o[i * 4 + 3] = 1; }
    return { data: o, w: n, h2: 1, mip: false }; };
  return { field, heat };
})();
