'use strict';
// The east side of the map: the river, the sea and the beach on the farm; a canal and the harbour in the city.
// On the mountain the water is all Mountain's, and the calls here are handed on to it.
const Shore = (() => {
  const N = 24, A = 2, TAU = Math.PI * 2, INKY = '#2b2e38';
  const { make, noise, cloud } = Pix;
  const W = MW * N, H = MH * N, X0 = 40.4 * N | 0;   // nothing here reaches further west than this
  const COURSE = [[42.6, -1.5], [42.35, 2.6], [42.6, 5.2], [44.3, 7.3], [54, 7.5]];

  // how far (in art pixels) a point is from the water's edge; negative is out in the water
  function river(x, y) {
    let d = 1e9;
    for (let i = 0; i + 1 < COURSE.length; i++) {
      const [ax, ay] = COURSE[i], [bx, by] = COURSE[i + 1], dx = bx - ax, dy = by - ay, px = x / N - ax, py = y / N - ay, t = clamp((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1);
      d = Math.min(d, Math.hypot(px - dx * t, py - dy * t) * N);
    }
    return d - 29 + (cloud(x, y, 13) - 0.5) * 9;
  }
  const sea = (x, y) => Math.max(46.3 * N + (cloud(y, 40, 60) - 0.5) * 26 + (cloud(x, y, 12) - 0.5) * 8 - x, 7.4 * N - y);
  const inBox = (x, y, a, b, c, d) => Math.max(a * N - x, x - c * N, b * N - y, y - d * N);
  const canal = (x, y) => Math.min(inBox(x, y, 41.1, -4, 43.95, 9), inBox(x, y, 41.1, 6.1, 60, 9), inBox(x, y, 46.05, 6.1, 60, 40));
  const depth = (x, y) => inCity() ? canal(x, y) : Math.min(river(x, y), sea(x, y));

  // ---- the parts that never move ------------------------------------------------
  function paint(g, k, rgb32, woods) {
    if (inMountain()) return Mountain.stream(g, k, rgb32);
    const city = inCity(), w = W - X0, img = g.getImageData(X0, 0, w, H), d = new Uint32Array(img.data.buffer), foam = [];
    for (let y = 0; y < H; y++) for (let x = X0; x < W; x++) {
      const s = depth(x, y), v = noise(x, y), salt = !city && noise(y, x) < clamp((x - 44.8 * N) / (2.6 * N), 0, 1) * clamp((y + (cloud(x, y, 20) - 0.5) * 40 - 6.4 * N) / (2.6 * N), 0, 1);   // river water turning to sea
      let col = null;
      if (!city && y > 9.1 * N + (cloud(x, 70, 14) - 0.5) * 46 && x > 43.1 * N + (cloud(x + 30, y, 26) - 0.5) * 44 && s > 0) {
        const damp = s < 11, tone = cloud(x, y, 20);
        col = s < 2 ? '#c9a86c' : damp ? '#d9bb80' : v < 0.03 ? '#cda66a' : v > 0.975 ? '#fff6d8' : tone > 0.58 ? '#f6e2ae' : tone < 0.4 ? '#e9cd92' : '#efd8a0';
      } else if (s > 10) continue;
      else if (s > 7) col = city ? '#4c4f58' : v < 0.5 ? '#8a7a4e' : null;
      else if (s > 3) col = city ? '#d4d8de' : v < 0.08 ? '#c9a26a' : '#dcbd84';
      else if (s > 0) col = city ? '#8d929d' : v < 0.06 ? '#a88450' : '#b9925c';
      if (s <= 0) {
        const t = -s + (v - 0.5) * 7 + (cloud(x, y * 2.4, 22) - 0.5) * 16;
        if (s > -2) col = salt ? '#e4f8fa' : '#2a6390';
        else if (s > -4) col = salt ? '#c4ecee' : '#8fd0e4';
        else if (salt) col = t < 14 ? '#8fdcdc' : t < 32 ? '#62c2d4' : t < 60 ? '#45a8cc' : '#3390bc';
        else if (city) col = t < 12 ? '#4c94b4' : t < 30 ? '#3f84a8' : t < 60 ? '#37769c' : '#306a90';
        else col = t < 11 ? '#6cc2e0' : t < 22 ? '#54b0d8' : '#45a0cc';
        // light glancing off the ripples
        if (s < -5 && noise(x >> 2, y) > 0.982) col = salt ? '#c8f0f2' : '#9cd6ec';
        if (s > -3 && v < 0.12) foam.push([x, y]);
      }
      if (col) d[y * w + (x - X0)] = rgb32(col);
    }
    g.putImageData(img, X0, 0);
    if (city) harbour(k); else beach(k, woods);
    return foam;
  }
  function beach(k, woods) {
    const p = k.p, r = (i, n) => noise(i * 1.7, n * 9.1);
    // the river comes down over a rocky step out of the woods
    for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, x = (42.45 + side * (1.28 + r(i, 1) * 0.2)) * N, y = 8 + i * 5.6; k.ball(x, y, 4 + r(i, 2) * 3, 3 + r(i, 3) * 2, '#8f8da0', 0.3, i); }
    for (const [x, y] of [[41.6, 1.6], [43.2, 1.75], [42.1, 1.9], [42.8, 1.5]]) k.ball(x * N, y * N, 6, 5, '#7d7b90', 0.3, x);
    for (let i = 0; i < 9; i++) { const x = (44.4 + r(i, 5) * (i % 2 ? 1.4 : 7)) * N, y = (6.15 + (i % 2) * 2.7) * N; k.ball(x, y, 4 + r(i, 6) * 2, 3, '#8f8da0', 0.3, i); }
    for (let i = 0; i < 16; i++) { const x = (41.15 + (i % 2) * 2.75 + r(i, 7) * 0.12) * N, y = (2.4 + r(i, 8) * 2.8) * N; if (i % 2 === 0 && y > 3.6 * N) continue; for (const [a, h] of [[0, 12], [3, 9], [-3, 8]]) { p(x + a, y - h, 1, h, '#3f7e28'); p(x + a + 1, y - h + 2, 1, h - 2, '#6aab40'); } if (i % 3 === 0) p(x - 1, y - 15, 3, 6, '#8a5428'); }
    // shells, starfish, dune grass and driftwood on the sand
    for (let i = 0; i < 70; i++) {
      const x = (43.7 + r(i, 11) * 2.3) * N | 0, y = (9.8 + r(i, 12) * 16.6) * N | 0;
      if (depth(x, y) < 14) continue;
      if (i % 7 === 0) { k.oval(x, y, 3, 2.4, '#f7b6a0'); p(x - 1, y - 1, 1, 3, '#fff0e4'); p(x + 1, y - 1, 1, 3, '#d98a72'); }
      else if (i % 11 === 0) { p(x - 3, y, 7, 2, '#e8743a'); p(x - 1, y - 3, 2, 8, '#e8743a'); p(x, y, 1, 1, '#ffc890'); }
      else if (i % 3 === 0 && x < 44.4 * N) for (const [a, h] of [[0, 9], [3, 11], [-3, 7], [6, 6]]) { p(x + a, y - h, 1, h, '#8a9a4a'); p(x + a + 1, y - h + 3, 1, h - 3, '#b8c468'); }
      else p(x, y, 2, 1, i % 2 ? '#fff8e0' : '#c9a26a');
    }
    p(43.9 * N, 24.8 * N, 30, 5, '#a08a70'); p(43.9 * N, 24.8 * N, 30, 1, '#d0bca0'); p(43.9 * N, 24.8 * N + 4, 30, 1, '#7a6650'); k.oval(43.9 * N + 30, 24.8 * N + 2, 2, 2.6, '#e0ccb0');
    // a thick wood on the far bank
    for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) woods((44.3 + i * 0.95 + (row % 2) * 0.45) * N, (row * 1.25 + 0.4) * N, i + row * 2);
  }
  function harbour(k) {
    const p = k.p;
    for (let y = 9.6 * N | 0; y < H; y += 30) { p(46.05 * N, y, 3, 12, '#3f434c'); p(46.05 * N, y, 1, 12, '#8d929d'); }                 // ladders and tyres on the quay wall
    for (const y of [11, 18.2, 23.4]) { k.oval(46.25 * N, y * N, 4, 5, '#22242c'); k.oval(46.25 * N, y * N, 2, 2.6, '#3f84a8'); }
    for (const [x, w] of [[41.1 * N, 3], [43.75 * N, 3]]) for (let y = 4; y < 6 * N; y += 26) { p(x, y, w, 10, '#3f434c'); }
    // iron railing along the canal
    for (let y = 2.2 * N | 0; y < 9 * N; y += 12) { if (y > 3.6 * N && y < 6.3 * N) continue; p(40.7 * N, y, 2, 12, '#3f434f'); p(40.7 * N - 1, y, 4, 3, '#7d828c'); }
  }

  // ---- things afloat --------------------------------------------------------------
  const rowboat = make(56, 30, k => {
    k.poly([[2, 9], [54, 9], [47, 26], [10, 26]], '#8a5428'); k.poly([[4, 10], [52, 10], [49, 17], [7, 17]], '#c8844a'); k.p(3, 8, 51, 3, '#e8c158'); k.p(8, 18, 41, 1, '#5b3416'); k.p(9, 22, 38, 1, '#5b3416');
    k.p(15, 5, 6, 6, '#a86a34'); k.p(33, 5, 6, 6, '#a86a34'); k.p(15, 5, 6, 1, '#e0a564'); k.p(33, 5, 6, 1, '#e0a564'); k.line(26, 3, 49, 13, '#d9a867', 2);
  });
  const sail = make(64, 82, k => {
    k.poly([[6, 62], [60, 62], [50, 77], [14, 77]], '#f4efe2'); k.p(6, 61, 54, 3, '#c4492f'); k.p(13, 72, 40, 2, '#3b6ea8'); k.p(32, 4, 3, 58, '#8a5428');
    k.poly([[36, 6], [36, 56], [59, 56]], '#fffdf4'); k.poly([[30, 12], [30, 56], [9, 56]], '#f0e4cc'); k.poly([[36, 38], [36, 46], [54, 46], [50, 38]], '#e8743a'); k.p(33, 2, 9, 4, '#d8483a');
  });
  const trawler = make(118, 82, k => {
    k.poly([[3, 44], [115, 40], [106, 72], [14, 72]], '#2f6a8a'); k.poly([[3, 44], [115, 40], [114, 46], [5, 50]], '#f4efe2'); k.poly([[12, 64], [108, 63], [106, 73], [14, 73]], '#a8362a'); for (const x of [30, 52, 74]) { k.oval(x, 56, 3, 3, '#f4efe2'); k.oval(x, 56, 1.8, 1.8, '#22343f'); }
    k.box(24, 20, 34, 25, '#fbf6ea'); k.p(22, 17, 38, 4, '#c4492f'); for (const x of [28, 39, 50]) { k.p(x, 25, 7, 8, INKY); k.p(x + 1, 26, 5, 6, '#a9d8ec'); } k.box(34, 4, 9, 14, '#e8a020'); k.p(34, 6, 9, 3, INKY);
    k.p(74, 4, 3, 40, '#8a5428'); k.line(76, 6, 106, 38, '#565a68'); k.line(74, 8, 60, 30, '#565a68'); k.box(84, 34, 16, 9, '#c8955a'); k.ball(66, 40, 5, 4, '#5c927e', 0.6);
  });
  const parasol = make(58, 60, k => {
    k.p(6, 48, 44, 10, '#3f9ab8'); for (let x = 6; x < 50; x += 11) k.p(x, 48, 5, 10, '#fbf6ea'); k.p(28, 18, 2, 34, '#f4efe2');
    for (let i = 0; i < 6; i++) k.poly([[29, 4], [4 + i * 8.4, 24], [12.4 + i * 8.4, 24]], i % 2 ? '#fbf6ea' : '#e8432c'); k.oval(29, 23, 25, 4, '#c43a26'); for (let i = 0; i < 6; i++) k.oval(8.2 + i * 8.4, 23, 4.2, 3, i % 2 ? '#fbf6ea' : '#e8432c'); k.p(28, 2, 3, 4, '#e8c158');
  });
  const put = (c, img, x, y, flip) => { x = Math.round(x / A) * A; y = Math.round(y / A) * A; c.save(); if (flip) { c.translate(x + img.width * A, y); c.scale(-1, 1); x = y = 0; } c.drawImage(img, x, y, img.width * A, img.height * A); c.restore(); };

  // waves, boats and the waterfall: drawn fresh each frame
  function animate(c, t) {
    if (inMountain()) return Mountain.animate(c, t);
    const city = inCity();
    for (let i = 0; i < 34; i++) {   // glints on the open water
      const phase = (t * 0.4 + noise(i, 3)) % 1, x = (46.9 + noise(i, 1) * 4.6) * TILE, y = (9.3 + noise(i, 2) * 18) * TILE, a = Math.sin(phase * Math.PI);
      c.fillStyle = `rgba(226,250,255,${a * 0.75})`; c.fillRect(Math.round((x + phase * 12) / 2) * 2, Math.round(y / 2) * 2, 12, 2); c.fillRect(Math.round((x + phase * 12 + 4) / 2) * 2, Math.round((y - 3) / 2) * 2, 5, 2);
    }
    if (city) { put(c, rowboat, 41.85 * TILE, 1.6 * TILE + Math.sin(t * 1.3) * 2); put(c, trawler, 47.1 * TILE, (18.2 + Math.sin(t * 0.9) * 0.03) * TILE); put(c, sail, 48.4 * TILE + Math.sin(t * 0.13) * 40, 9.6 * TILE + Math.sin(t) * 2); return; }
    // breakers rolling up the beach
    for (let n = 0; n < 3; n++) {
      const k = (t * 0.16 + n / 3) % 1, off = 46 - k * 58, a = Math.sin(k * Math.PI);
      c.fillStyle = `rgba(240,253,255,${a * 0.8})`;
      for (let y = 9.6 * TILE; y < MH * TILE; y += 6) {
        const sx = (46.3 * N + (cloud(y / 2, 40, 60) - 0.5) * 26) * A + off + Math.sin(y * 0.035 + n * 2 + t * 0.6) * 9;
        if (noise(y, n) > 0.16) c.fillRect(Math.round(sx / 2) * 2, y, 4, 6);
      }
    }
    for (let i = 0; i < 26; i++) {   // the falls at the top of the river, and the current below them
      const k = (t * 1.6 + noise(i, 4)) % 1, x = (41.55 + noise(i, 5) * 1.7) * TILE;
      c.fillStyle = `rgba(240,253,255,${0.85 - k * 0.3})`; c.fillRect(Math.round(x / 2) * 2, k * 66, 4, 16);
    }
    for (let i = 0; i < 9; i++) { const k = (t * 1.4 + i / 9) % 1; Art.oval(c, (41.5 + noise(i, 6) * 1.8) * TILE, 78 + noise(6, i) * 8, 5 + k * 12, 3 + k * 5, `rgba(245,254,255,${(1 - k) * 0.7})`); }
    for (let i = 0; i < 16; i++) { const k = (t * 0.32 + noise(i, 7)) % 1, y = (2 + k * 3.6) * TILE; c.fillStyle = `rgba(214,244,255,${Math.sin(k * Math.PI) * 0.7})`; c.fillRect(Math.round((41.7 + noise(i, 8) * 1.4) * TILE / 2) * 2, Math.round(y / 2) * 2, 2, 12); }
    put(c, sail, (48.1 + Math.sin(t * 0.05) * 1.6) * TILE, 9.2 * TILE + Math.sin(t) * 2, Math.cos(t * 0.05) < 0);
    put(c, rowboat, 46.9 * TILE, (17.6 + Math.sin(t * 1.2) * 0.04) * TILE);
    // a crab with somewhere to be
    const s = t * 0.35, cx = (44.6 + Math.sin(s) * 0.8) * TILE, cy = 19.4 * TILE, step = Math.sin(t * 16) * 2;
    Art.shadow(c, cx, cy + 7, 18); c.strokeStyle = '#8e2414'; c.lineWidth = 2; c.beginPath(); for (const d of [-1, 1]) for (const o of [0, 4]) { c.moveTo(cx + d * 5, cy + o); c.lineTo(cx + d * 11, cy + 4 + o + step * d); } c.stroke();
    Art.oval(c, cx, cy, 8, 6, '#e8502c', '#8e2414', 1.6); for (const d of [-1, 1]) { Art.oval(c, cx + d * 9, cy - 5, 3.6, 3, '#f07048', '#8e2414', 1.4); Art.oval(c, cx + d * 3, cy - 7, 1.6, 2, '#1c1418'); }
  }
  function scenery(c) {
    if (S.area !== 'farm') return [];
    return [[23.7 * TILE, () => { Art.shadow(c, 44.6 * TILE, 23.6 * TILE, 90); put(c, parasol, 43.4 * TILE, 21.3 * TILE); }]];
  }
  const solids = () => S.area === 'farm' ? [[44, 23]] : [];
  // people can walk everywhere but the water and the far bank
  const wet = (x, y) => inMountain() ? Mountain.wet(x) : (x >= 41 && x <= 43 && y <= 8) || (x >= 41 && y >= 6 && y <= 8) || x >= 46 || (x >= 44 && y <= 8);

  return { paint, animate, scenery, solids, wet, depth };
})();
