'use strict';
// The mountain (the second move): terraces and cliffs, the cave mine, the waterfall pool and stream, the hot spring
// and the cable car. Art asks for each layer while it paints the ground, and for the moving things every frame.
const Mountain = (() => {
  const N = 24, A = 2, TAU = Math.PI * 2, INK = '#2b2e38';
  const { make, noise, cloud } = Pix;
  const W = MW * N, H = MH * N;
  const r = (x, n) => noise(x, n * 13.7);
  const snap = v => Math.round(v / A) * A;

  // ---- the plan, in tiles ----------------------------------------------------
  const CLIFFS = [16, 27], STAIRS = [8, 9, 29, 30, 42, 43];
  const CAVE = { x: 36, y: 2, w: 11, h: 13 }, MOUTH = [40, 41];   // the way in is through its south wall
  const SPRING = { x: 41, y: 30, w: 6, h: 5 };
  const BACKDROP = { x: 2, y: 1, w: 10, h: 2 };                   // the rock the waterfall comes over
  const CRYSTALS = [[37.5, 3.7], [45.4, 3.6], [37.4, 12.8], [43.6, 3.5], [39.4, 13.2]];
  const MUSHROOMS = [[37.6, 6.6], [45.3, 7.4], [38.7, 11.2]];
  const PATHS = [
    [1, 17.05, 46.4, 1.05], [1, 28.05, 43.4, 1.05],                                        // along the two lower terraces
    [8.2, 13.6, 1.6, 2.6], [8.05, 17.6, 0.95, 10], [8.2, 27.2, 1.6, 1.2],                  // down the west side
    [8.6, 13.4, 6.4, 1.2], [13.8, 7.3, 1.3, 7], [13.8, 8.9, 2.4, 1.1],                     // the pool to the lodge
    [33, 7, 3, 1.05], [33.1, 7.5, 1.1, 8.4], [33.1, 14.9, 10.8, 1.1], [40.2, 12.6, 1.6, 2.6],   // cable car to the cave
    [42.2, 15.2, 1.6, 2.6], [29.2, 15.6, 1.6, 2.4],                                        // stairs from the top terrace
    [31, 18, 1, 8.6], [29.2, 26, 2.8, 1.2], [29.2, 27, 1.6, 1.4], [43, 29, 2, 1.2]
  ];

  const cliff = (x, y) => CLIFFS.includes(y) && x >= 1 && x < 48 && !STAIRS.includes(x);
  const mouth = (x, y) => y === CAVE.y + CAVE.h - 1 && MOUTH.includes(x);
  const caveWall = (x, y) => inRect(x, y, CAVE) && (x === CAVE.x || x === CAVE.x + CAVE.w - 1 || y === CAVE.y || y === CAVE.y + CAVE.h - 1) && !mouth(x, y);
  const wet = x => x >= 48;
  function solids() {
    const out = [];
    for (let x = 1; x < MW - 1; x++) for (let y = 1; y < MH - 1; y++) if (cliff(x, y) || caveWall(x, y) || inRect(x, y, SPRING) || inRect(x, y, BACKDROP)) out.push([x, y]);
    return out;
  }

  // ---- the ground, one pixel at a time ----------------------------------------
  const HIGH = ['#4f8f57', '#599a5c', '#64a562', '#70b068', '#7dbb70'];
  const MID = ['#5a9c44', '#64a648', '#6eb04c', '#79bb50', '#85c556'];
  const LOW = ['#669c34', '#71a838', '#7db33e', '#89be44', '#96c84c'];
  const ROCKY = ['#7f8288', '#8d9096', '#9a9da2', '#a9abae', '#b8babb'];
  const floor = (x, y) => { const v = noise(x, y), s = cloud(x, y, 16) + (v - 0.5) * 0.25; return v < 0.04 ? '#57483c' : v > 0.975 ? '#bba994' : s > 0.62 ? '#8d7a68' : s < 0.38 ? '#6e5e50' : '#7e6c5c'; };
  function ground(set) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const tx = x / N | 0, ty = y / N | 0;
      if (inRect(tx, ty, CAVE)) { set(x, y, floor(x, y)); continue; }
      const v = cloud(x, y, 40) * 0.62 + cloud(x + 900, y, 13) * 0.3 + noise(x, y) * 0.14, i = v > 0.68 ? 4 : v > 0.58 ? 3 : v > 0.42 ? 2 : v > 0.32 ? 1 : 0;
      const scree = cloud(x + 300, y, 26) + (noise(x, y) - 0.5) * 0.08 > 0.72 + y / N * 0.012;   // bare rock shows through up high
      set(x, y, scree ? ROCKY[i] : (ty < CLIFFS[0] ? HIGH : ty < CLIFFS[1] ? MID : LOW)[i]);
    }
  }

  // ---- painted on the ground -----------------------------------------------------
  function greenery(k) {
    const p = k.p;
    const bare = (x, y) => {
      const tx = x / N | 0, ty = y / N | 0;
      return CLIFFS.includes(ty) || CLIFFS.includes((y + 8) / N | 0) || inRect(tx, ty, CAVE) || inRect(tx, ty, SPRING) || tx >= 47
        || PATHS.some(([px, py, pw, ph]) => x > px * N - 6 && x < (px + pw) * N + 2 && y > py * N - 6 && y < (py + ph) * N + 4);
    };
    for (let i = 0; i < 1900; i++) {
      const x = r(i, 1) * W | 0, y = r(i, 2) * H | 0;
      if (bare(x, y)) continue;
      const kind = r(i, 3);
      if (kind < 0.5) { p(x, y - 2, 1, 4, '#3f7a30'); p(x + 2, y - 4, 1, 6, '#3f7a30'); p(x + 4, y - 1, 1, 3, '#3f7a30'); p(x + 1, y - 3, 1, 3, '#9bd468'); }
      else if (kind < 0.64) { p(x + 1, y, 3, 5, '#f4f7fb'); p(x, y + 1, 5, 3, '#f4f7fb'); p(x + 2, y + 2, 1, 1, '#f0c02c'); p(x + 2, y + 5, 1, 3, '#3f7e28'); }   // edelweiss
      else if (kind < 0.78) { p(x + 1, y, 3, 3, '#3a5ad8'); p(x, y + 1, 5, 2, '#4f74f0'); p(x + 2, y + 1, 1, 1, '#fff6c0'); p(x + 2, y + 3, 1, 3, '#3f7e28'); }        // gentian
      else if (kind < 0.97) { p(x, y, 4, 3, '#8d8f86'); p(x, y, 3, 1, '#c6c8bc'); p(x + 1, y + 3, 3, 1, '#4f8a34'); }
      else k.ball(x, y, 5 + r(i, 4) * 3, 4 + r(i, 5) * 2, '#8f8da0', 0.3, i);
    }
  }
  function cliffs(k) {
    const p = k.p;
    for (const row of CLIFFS) {
      const Y = row * N;
      for (let tx = 1, from = 1; tx <= 48; tx++) {
        if (tx < 48 && !STAIRS.includes(tx)) continue;
        const X0 = from * N, X1 = tx * N; from = tx + 1;
        if (X1 <= X0) continue;
        p(X0, Y - 2, X1 - X0, 2, '#57913f'); p(X0, Y, X1 - X0, N, '#5e5868');
        for (let course = 0; course < 3; course++) for (let x = X0 - (course % 2) * 9, i = 0; x < X1; i++) {
          const w = 11 + (r(i + X0, row + course) * 12 | 0), y = Y + 1 + course * 7, a = Math.max(x, X0), b = Math.min(x + w, X1) - 1;
          if (b > a) { p(a, y, b - a, 6, ['#8a8494', '#958fa2', '#807a8c'][(i + course) % 3]); p(a, y, b - a, 1, '#b4b0c0'); p(a, y + 5, b - a, 1, '#5e5868'); }
          x += w;
        }
        for (let x = X0; x < X1; x += 3) p(x, Y - 1, Math.min(3, X1 - x), 1 + (r(x, row) * 4 | 0), '#4f8a36');
        p(X0, Y + N, X1 - X0, 3, 'rgba(20,10,40,.28)'); p(X0, Y + N + 3, X1 - X0, 3, 'rgba(20,10,40,.14)');
      }
      for (const tx of STAIRS) {
        const X = tx * N;
        p(X, Y - 2, N, N + 4, '#857b6a');
        for (let s = 0; s < 4; s++) { const y = Y - 2 + s * 7; p(X, y, N, 4, '#cfc4ae'); p(X, y, N, 1, '#e8e0cc'); p(X + 5 + (s % 2) * 9, y + 1, 1, 3, '#a89e8a'); }
        for (const [side, dx] of [[tx - 1, 0], [tx + 1, N - 3]]) if (!STAIRS.includes(side)) { p(X + dx, Y - 6, 3, N + 8, '#5b3416'); p(X + dx, Y - 6, 1, N + 8, '#a86a34'); p(X + dx - 1, Y - 8, 5, 3, '#c8955a'); }
      }
    }
  }
  function cave(k) {
    const p = k.p;
    // the cart track from the mouth to the crusher
    const track = [[[41, 15], [41, 10.6]], [[41, 10.6], [44.6, 10.6]]];
    for (const [[ax, ay], [bx, by]] of track) {
      const steps = Math.round(Math.hypot(bx - ax, by - ay) * N / 7), flat = ay === by;
      for (let i = 0; i <= steps; i++) { const x = (ax + (bx - ax) * i / steps) * N, y = (ay + (by - ay) * i / steps) * N; flat ? p(x - 1, y - 8, 3, 16, '#5b3416') : p(x - 8, y - 1, 16, 3, '#5b3416'); }
      for (const o of [-6, 5]) flat ? p(ax * N, ay * N + o, (bx - ax) * N, 2, '#8d929d') : p(ax * N + o, by * N, 2, (ay - by) * N, '#8d929d');
    }
    for (let x = CAVE.x; x < CAVE.x + CAVE.w; x++) for (let y = CAVE.y; y < CAVE.y + CAVE.h; y++) {
      if (!caveWall(x, y)) continue;
      const X = x * N, Y = y * N, seed = x * 31 + y;
      p(X, Y, N, N, '#4a4352');
      k.ball(X + 8, Y + 9, 10, 9, '#837c90', 0.25, seed); k.ball(X + 17, Y + 16, 8, 8, '#756e82', 0.25, seed + 3); k.ball(X + 18, Y + 6, 6, 5, '#8a8498', 0.25, seed + 7);
      if (y === CAVE.y) { k.oval(X + 10, Y + 2, 11, 3.6, '#eef4fa'); p(X + 4, Y + 4, 3, 2, '#d6e4f0'); }
      if (!caveWall(x, y + 1) && inRect(x, y + 1, CAVE)) { p(X, Y + N, N, 4, 'rgba(10,4,20,.35)'); p(X, Y + N + 4, N, 4, 'rgba(10,4,20,.18)'); }
    }
    // timber frame round the way in
    const L = MOUTH[0] * N, R = (MOUTH[MOUTH.length - 1] + 1) * N, Y = (CAVE.y + CAVE.h - 1) * N;
    for (const x of [L - 4, R - 2]) { p(x, Y - 6, 6, N + 6, '#5b3416'); p(x + 1, Y - 6, 2, N + 6, '#a86a34'); }
    p(L - 8, Y - 8, R - L + 16, 8, '#5b3416'); p(L - 7, Y - 7, R - L + 14, 3, '#c8955a');
    CRYSTALS.forEach(([x, y], i) => {
      const cx = x * N, cy = y * N, col = i % 2 ? ['#b98cf0', '#e2c8ff'] : ['#5cd4e8', '#c8f8ff'];
      k.oval(cx, cy + 3, 11, 4, 'rgba(120,220,255,.18)');
      for (const [dx, h, w] of [[-6, 9, 3], [0, 15, 4], [6, 11, 3]]) { k.poly([[cx + dx - w, cy + 3], [cx + dx, cy + 3 - h], [cx + dx + w, cy + 3]], col[0]); p(cx + dx - 1, cy + 5 - h, 1, h - 3, col[1]); }
    });
    // only the damp patch and the stumps: the mushrooms themselves are drawn when they have grown (see animate)
    MUSHROOMS.forEach(([x, y]) => {
      const cx = x * N, cy = y * N;
      k.oval(cx, cy + 4, 14, 6, 'rgba(160,255,190,.14)');
      for (const [dx, dy] of [[0, 3], [8, 6], [-7, 7]]) p(cx + dx - 1, cy + dy, 3, 2, '#d8ccb4');
    });
  }
  function spring(k) {
    const p = k.p, sx = SPRING.x * N, sy = SPRING.y * N, sw = SPRING.w * N, sh = SPRING.h * N, cx = sx + sw / 2, cy = sy + sh / 2;
    for (let y = sy; y < sy + sh; y++) for (let x = sx; x < sx + sw; x++) {
      const d = Math.hypot((x - cx) / (sw / 2 - 8), (y - cy) / (sh / 2 - 8)) + (cloud(x, y, 9) - 0.5) * 0.12;
      if (d < 0.88) p(x, y, 1, 1, noise(x, y) < 0.015 ? '#e4fbff' : cloud(x, y, 14) > 0.55 ? '#84e0d8' : d > 0.72 ? '#48b0b8' : '#62ccce');
      else if (d < 0.96) p(x, y, 1, 1, '#2f7a84');
    }
    for (let a = 0; a < 36; a++) { const an = a / 36 * TAU; k.ball(cx + Math.cos(an) * (sw / 2 - 8), cy + Math.sin(an) * (sh / 2 - 8), 6 + r(a, 9) * 3, 5 + r(a, 10) * 2, a % 3 ? '#9a94a4' : '#b0a8a0', 0.2, a); }
  }
  const marks = k => { greenery(k); cliffs(k); cave(k); spring(k); };

  // ---- water ------------------------------------------------------------------------
  const edge = y => 48 * N - 4 + (cloud(y, 70, 30) - 0.5) * 12;
  function backdrop(k) {
    const p = k.p, X0 = BACKDROP.x * N - 4, X1 = (BACKDROP.x + BACKDROP.w) * N, base = 3 * N + 2;
    // a craggy face: boulders of every size heaped up, biggest at the foot, with snow on the crest and moss in the cracks
    const STONE = ['#8a8494', '#958fa2', '#7c768a', '#9d98a8'];
    p(X0 + 6, 22, X1 - X0 - 12, base - 22, '#5e5868');
    for (let band = 0; band < 4; band++) for (let x = X0 + r(band, 30) * 9, i = 0; x < X1 - 8; i++) {
      const n = i + band * 40, rx = 6 + r(n, 31) * 9 + band, ry = 6 + r(n, 32) * 6 + band * 0.7, y = 17 + band * 16 + r(n, 33) * 8 - 4;
      k.ball(x + rx * 0.7, Math.min(y, base - ry), rx, ry, STONE[(n * 7) % 4], 0.45, n);
      if (band === 0 && r(n, 34) > 0.45) k.oval(x + rx * 0.7, y - ry + 2, rx * 0.7, 3, '#eef4fa');
      x += rx * 1.25;
    }
    for (let i = 0; i < 26; i++) { const x = X0 + 4 + r(i, 35) * (X1 - X0 - 14), y = 24 + r(i, 36) * (base - 36); p(x, y, 5, 2, '#4f8a36'); p(x + 1, y + 2, 3, 2, '#3f7a30'); }
    const fx = 6 * N, fw = 2 * N;
    p(fx, 6, fw, base - 4, '#9ed8ee');
    for (let x = fx + 2; x < fx + fw - 2; x += 5) p(x, 6, 2, base - 6, (x - fx) % 10 < 5 ? '#e8fbff' : '#6cc2e0');
    p(fx - 2, 6, 2, base - 4, '#3f7f9c'); p(fx + fw, 6, 2, base - 4, '#3f7f9c');
    for (let i = 0; i < 6; i++) k.oval(fx + 3 + i * 8.4, base + 1, 8, 5, '#eefcff');
  }
  // the stream down the east side, and the waterfall into the pool
  function stream(g, k, rgb32) {
    const X0 = 47 * N, w = W - X0, img = g.getImageData(X0, 0, w, H), d = new Uint32Array(img.data.buffer), foam = [];
    for (let y = 0; y < H; y++) for (let x = X0; x < W; x++) {
      const s = edge(y) - x, v = noise(x, y);   // below zero is water
      if (s > 10) continue;
      let col = null;
      if (s > 6) col = v < 0.5 ? '#7a7468' : null;
      else if (s > 2) col = v < 0.1 ? '#8d8a90' : '#a8a49c';
      else if (s > 0) col = '#6f6a62';
      else if (s > -2) col = '#2a6390';
      else if (s > -4) col = '#a8e4f0';
      else { const t = -s + (v - 0.5) * 8 + (cloud(x * 2.4, y, 22) - 0.5) * 16; col = t < 12 ? '#6cc8dc' : t < 28 ? '#4cb0d0' : '#3a98c4'; }
      if (col) d[y * w + (x - X0)] = rgb32(col);
      if (s <= -2 && s > -3 && v < 0.12) foam.push([x, y]);
    }
    g.putImageData(img, X0, 0);
    for (let i = 0; i < 40; i++) { const y = r(i, 21) * H, x = i % 3 ? edge(y) + r(i, 22) * 9 : W - 6 - r(i, 23) * 14; k.ball(x, y, 3 + r(i, 24) * 4, 3 + r(i, 25) * 2, '#8f8da0', 0.3, i); }
    // where it tumbles off each terrace
    for (const row of CLIFFS) {
      const y = row * N, a = edge(y) + 1;
      k.p(a, y - 2, W - a, N + 4, '#a8e0f2'); for (let x = a + 2; x < W; x += 5) k.p(x, y, 2, N, '#eafcff'); k.p(a, y - 3, W - a, 2, '#5b5768');
      for (let i = 0; i < 6; i++) k.oval(a + (W - a) * i / 5, y + N + 3, 8, 4, '#eefcff');
    }
    backdrop(k);
    return foam;
  }
  // snowy crags along the top of the map
  function ridge(k) {
    for (let x = -10, i = 0; x < 47 * N; i++) {
      const w = 26 + r(i, 41) * 30, h = 16 + r(i, 42) * 10;
      if (!(x + w > BACKDROP.x * N && x < (BACKDROP.x + BACKDROP.w) * N)) {
        k.poly([[x, N], [x + w / 2, N - h], [x + w, N]], i % 2 ? '#7d788a' : '#8a8598');
        k.poly([[x + w / 2, N - h], [x + w * 0.68, N - h * 0.55], [x + w * 0.54, N - h * 0.64], [x + w * 0.44, N - h * 0.48], [x + w * 0.34, N - h * 0.6]], '#f4f9ff');
      }
      x += w * 0.7;
    }
  }

  const clump = make(30, 22, k => {
    for (const [cx, cy, s] of [[24, 13, 4.2], [7, 14, 3.8], [15, 9, 6.4]]) { k.p(cx - 2, cy, 4, s + 2, '#f0e6d0'); k.p(cx + 1, cy, 1, s + 2, '#c4b498'); k.oval(cx, cy, s, s * 0.66, '#b06a34'); k.p(cx - s * 0.5, cy - s * 0.4, 2, 1, '#e8b070'); }
  });
  function animate(c, t) {
    const T = TILE;
    MUSHROOMS.forEach(([x, y], i) => { if (Farm.shroomReady(i)) put(c, clump, x * T - 30, y * T - 16); });
    for (let i = 0; i < 50; i++) {   // the stream running
      const k = (t * 0.09 + noise(i, 3)) % 1, x = (48.2 + noise(i, 1) * 2.4) * T;
      c.fillStyle = 'rgba(232,250,255,.55)'; c.fillRect(snap(x), snap(k * MH * T), 2, 10 + (i % 3) * 4);
    }
    for (const row of CLIFFS) for (let i = 0; i < 12; i++) {
      const k = (t * 1.7 + noise(i, row)) % 1;
      c.fillStyle = `rgba(250,255,255,${0.9 - k * 0.5})`; c.fillRect(snap((48.15 + noise(row, i) * 2.4) * T), snap(row * T + k * T), 3, 12);
    }
    for (let i = 0; i < 22; i++) {   // the waterfall
      const k = (t * 1.5 + noise(i, 4)) % 1;
      c.fillStyle = `rgba(240,253,255,${0.9 - k * 0.3})`; c.fillRect(snap((6.1 + noise(i, 5) * 1.75) * T), snap(12 + k * 2.8 * T), 4, 14);
    }
    for (let i = 0; i < 9; i++) { const k = (t * 1.4 + i / 9) % 1; Art.oval(c, (6 + noise(i, 6) * 2) * T, 3.1 * T + noise(6, i) * 8, 5 + k * 12, 3 + k * 5, `rgba(245,254,255,${(1 - k) * 0.7})`); }
    for (let i = 0; i < 12; i++) {   // bubbles in the hot spring
      const k = (t * 0.6 + noise(i, 9)) % 1, x = (SPRING.x + 1.2 + noise(i, 10) * (SPRING.w - 2.4)) * T, y = (SPRING.y + 1.1 + noise(10, i) * (SPRING.h - 2.2)) * T;
      c.strokeStyle = `rgba(232,255,255,${(1 - k) * 0.8})`; c.lineWidth = 2; c.beginPath(); c.arc(snap(x), snap(y), 2 + k * 6, 0, TAU); c.stroke();
    }
    CRYSTALS.forEach(([x, y], i) => { const k = (t * 0.6 + i * 0.31) % 1; if (k < 0.3) Art.twinkle(c, x * T, y * T - 14, Math.sin(k / 0.3 * Math.PI) * 7, '#d8f8ff'); });
  }

  // ---- the cable car ------------------------------------------------------------
  const station = h => make(74, h, k => {
    const top = h - 36;
    k.box(6, top, 62, 32, '#b9743c'); for (let y = top + 6; y < h - 6; y += 7) k.p(7, y, 60, 1, '#8a5428');
    k.p(2, h - 5, 70, 4, '#6f6878'); k.p(2, h - 5, 70, 1, '#b4b0c0');
    k.p(24, top + 6, 26, 26, '#2b1a12'); k.p(24, top + 6, 26, 2, '#5b3416');
    k.oval(37, top + 14, 8, 8, '#6f747f'); k.oval(37, top + 14, 5, 5, INK); k.oval(37, top + 14, 2, 2, '#f0c02c');
    for (const x of [10, 55]) { k.p(x, top + 8, 9, 11, INK); k.p(x + 1, top + 9, 7, 9, '#a9d8ec'); k.p(x + 4, top + 9, 1, 9, INK); k.p(x + 1, top + 10, 2, 2, '#eefaff'); }
    k.poly([[1, top + 2], [37, top - 22], [73, top + 2]], '#c4492f'); k.poly([[10, top - 1], [37, top - 19], [64, top - 1]], '#d8604a'); k.p(1, top + 1, 72, 3, '#8a2a1c');
    k.oval(37, top - 8, 6, 6, '#fbf6ea'); k.p(36, top - 12, 2, 5, INK); k.p(37, top - 8, 4, 2, INK);
    k.p(12, top - 7, 10, 3, '#f4f9ff'); k.p(50, top - 9, 9, 3, '#f4f9ff');
  });
  const STATION = { cabletop: station(80), cablebase: station(64) };
  const pylon = make(30, 70, k => {
    for (const [a, b] of [[6, 11], [24, 19]]) k.line(a, 68, b, 6, '#565a68', 2);
    for (let y = 16; y < 66; y += 11) { k.line(8, y + 9, 21, y, '#8d929d'); k.p(9, y + 9, 13, 2, '#565a68'); }
    k.p(3, 4, 24, 4, '#3f434f'); for (const x of [6, 21]) k.oval(x + 1, 8, 3, 3, '#f0c02c'); k.p(3, 66, 8, 3, INK); k.p(20, 66, 8, 3, INK);
  });
  const cabin = make(26, 30, k => {
    k.p(12, 0, 2, 9, '#3f434f'); k.p(8, 8, 10, 3, '#565a68');
    k.box(2, 10, 22, 18, '#d8483a'); k.p(2, 10, 22, 3, '#f4efe2'); for (const x of [5, 14]) { k.p(x, 15, 7, 7, INK); k.p(x + 1, 16, 5, 5, '#a9d8ec'); k.p(x + 1, 16, 2, 2, '#eefaff'); } k.p(2, 25, 22, 3, '#8a2a1c');
  });
  const PYLONS = [[35.6, 17], [37, 28]];
  const put = (c, img, x, y) => c.drawImage(img, snap(x), snap(y), img.width * A, img.height * A);
  const corner = st => [st.x * TILE + (st.w * TILE - 74 * A) / 2 + 37 * A, (st.y + st.h) * TILE - 44];
  const span = () => [corner(STATIONS.cabletop), ...PYLONS.map(([x, y]) => [x * TILE, y * TILE - 128]), corner(STATIONS.cablebase)];
  function along(points, u) {
    const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
    let left = u * lengths.reduce((a, b) => a + b, 0);
    for (let i = 0; i < lengths.length; i++) {
      if (left <= lengths[i] || i === lengths.length - 1) { const k = left / lengths[i]; return [points[i][0] + (points[i + 1][0] - points[i][0]) * k, points[i][1] + (points[i + 1][1] - points[i][1]) * k]; }
      left -= lengths[i];
    }
  }

  let dockAt = null, shift = 0, fade = 0;   // where the cabin should be after a ride, and the dip to black while you travel
  function ride(from) {
    const down = from === 'cabletop', [x, y] = down ? [37, 30] : [34, 7], chef = Game.chef;
    Object.assign(chef, { x: x + 0.5, y: y + 0.5, path: [], then: null, dir: 'down' });
    dockAt = down ? 1 : 0; fade = 1;
    Sound.play('bell'); UI.toast(down ? '🚡 Down to the lower terrace.' : '🚡 Up to the lodge.');
  }
  // the cables and the cabin, strung above everything
  function overhead(c, t) {
    const SLOW = 0.16, points = span();
    if (dockAt != null) { shift = t - dockAt * Math.PI / SLOW; dockAt = null; }
    c.lineWidth = 2; c.strokeStyle = '#2b2e38';
    for (const o of [-5, 5]) { c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x + o, y) : c.moveTo(x + o, y)); c.stroke(); }
    const [x, y] = along(points, (1 - Math.cos((t - shift) * SLOW)) / 2);
    put(c, cabin, x - cabin.width * A / 2, y - 2 + Math.sin(t * 2) * 1.5);
  }
  function overlay(c, dt, width, height) {
    if (fade <= 0) return;
    c.fillStyle = `rgba(22,16,40,${Math.min(1, fade * 1.3)})`; c.fillRect(0, 0, width, height);
    fade = Math.max(0, fade - dt * 1.8);
  }

  // boards out over the water, with a rail, a towel and a bucket
  const deck = make(72, 34, k => {
    k.p(2, 6, 68, 24, '#b9804a'); for (let x = 2; x < 70; x += 9) { k.p(x, 6, 1, 24, '#7a4a24'); k.p(x + 1, 6, 1, 24, '#d8a66c'); }
    k.p(2, 28, 68, 3, '#5b3416'); for (const x of [4, 34, 64]) k.p(x, 30, 4, 4, '#3b2010');
    for (const x of [1, 68]) { k.p(x, 0, 3, 30, '#5b3416'); k.p(x, 0, 1, 30, '#a86a34'); k.p(x - 1, 0, 5, 3, '#c8955a'); }
    k.p(8, 11, 16, 12, '#d8483a'); for (const y of [13, 19]) k.p(8, y, 16, 2, '#f4efe2');
    k.box(50, 10, 10, 11, '#a86a34'); k.p(50, 13, 10, 2, '#565a68'); k.oval(55, 10, 5, 2, '#9ed8ee');
  });
  // the goat pen: a lean-to to get under, a rack of hay, and a heap of rock to stand on
  const shed = make(52, 40, k => {
    for (const x of [4, 45]) { k.p(x, 14, 4, 24, '#5b3416'); k.p(x, 14, 1, 24, '#a86a34'); }
    k.p(8, 14, 37, 20, '#3b2416'); for (let x = 11; x < 44; x += 7) k.p(x, 14, 1, 20, '#2b1a10');
    k.p(8, 31, 37, 5, '#e8c25a'); for (let x = 9; x < 44; x += 3) k.p(x, 29 + (x % 2), 1, 3, '#f8e090');
    k.poly([[0, 17], [6, 4], [46, 4], [52, 17]], '#8a5428'); for (let y = 7; y < 16; y += 4) k.p(5, y, 42, 1, '#5b3416'); k.p(0, 16, 52, 3, '#5b3416');
    k.p(8, 3, 16, 3, '#f4f9ff'); k.p(32, 2, 12, 3, '#f4f9ff');
  });
  const rack = make(30, 24, k => {
    for (const x of [2, 25]) k.p(x, 4, 3, 19, '#5b3416');
    k.p(3, 9, 24, 9, '#e8c25a'); for (let x = 4; x < 27; x += 3) k.p(x, 6 + (x % 4), 1, 6, '#f8e090');
    for (let x = 4; x < 28; x += 5) k.p(x, 8, 2, 12, '#a86a34'); k.p(1, 8, 28, 2, '#a86a34'); k.p(1, 18, 28, 3, '#7a4a24');
  });
  const perch = make(38, 30, k => {
    // three flat-topped slabs, one up on the other two
    const slab = (pts, col, top) => { k.poly(pts.map(([x, y]) => [x, y]), '#4a465a'); k.poly(pts.map(([x, y], i) => [x + (x < pts[0][0] + 3 ? 1 : -1), y + (y > 20 ? -1 : 1)]), col); k.p(top[0], top[1], top[2], 3, '#c4c0d0'); };
    slab([[1, 28], [3, 18], [8, 16], [18, 17], [20, 28]], '#8a8698', [6, 17, 11]);
    slab([[17, 28], [18, 14], [24, 12], [34, 14], [37, 28]], '#96909f', [21, 13, 12]);
    slab([[9, 17], [12, 7], [17, 4], [25, 5], [28, 15]], '#a39dae', [14, 5, 10]);
    for (const [x, y, w] of [[7, 23, 5], [24, 21, 6], [17, 11, 4]]) k.p(x, y, w, 1, '#5e5a6e');
  });
  function scenery(c, t) {
    const list = Object.entries(STATION).map(([key, img]) => {
      const st = STATIONS[key], foot = (st.y + st.h) * TILE;
      return [foot - 10, () => { Art.shadow(c, (st.x + st.w / 2) * TILE, foot - 6, st.w * TILE); put(c, img, st.x * TILE + (st.w * TILE - img.width * A) / 2, foot - img.height * A); }];
    });
    for (const [img, x, y] of [[shed, 0.2, 2.15], [rack, 3.9, 1.3], [perch, 4, 5.2]]) { const foot = (GOATS.y + y) * TILE; list.push([foot, () => put(c, img, (GOATS.x + x) * TILE, foot - img.height * A)]); }
    if (S.up.hotspring) list.push([29.2 * TILE, () => put(c, deck, 42 * TILE, 29.7 * TILE)]);
    for (const [x, y] of PYLONS) list.push([y * TILE - 2, () => put(c, pylon, x * TILE - pylon.width, y * TILE - pylon.height * A)]);
    // steam rising off the hot spring
    list.push([(SPRING.y + SPRING.h) * TILE, () => {
      for (let i = 0; i < 16; i++) {
        const k = (t * 0.18 + noise(i, 12)) % 1, x = (SPRING.x + 0.9 + noise(i, 13) * (SPRING.w - 1.8) + Math.sin(t * 0.7 + i) * 0.2) * TILE, y = (SPRING.y + 1 + noise(13, i) * (SPRING.h - 2) - k * 1.6) * TILE;
        Art.oval(c, x, y, 7 + k * 14, 6 + k * 11, `rgba(255,255,255,${Math.sin(k * Math.PI) * 0.3})`);
      }
    }]);
    return list;
  }

  // lamps that come on in the evening: [tile x, tile y, how far the light reaches]
  const lamps = [[34.5, 7.6, 2.8], [37.5, 29.4, 2.8], [37.8, 4.6, 3], [44.6, 6.4, 3], [41, 13.2, 2.8], [44, 29.6, 2.4], [8.9, 13, 2.2], [30, 17.4, 2.4], [26, 29.2, 2.4], [29.5, 28.4, 2.6], [12, 7.6, 2.4], [48, 21.4, 2.2]];

  return { MUSHROOMS, PATHS, CAVE, SPRING, ground, marks, stream, ridge, animate, scenery, overhead, overlay, ride, solids, wet, lamps };
})();
