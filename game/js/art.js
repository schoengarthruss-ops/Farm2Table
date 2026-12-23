'use strict';
// The world is original pixel art made in code (people and animals are in people.js, close-up food in food.js).
// One art pixel is 2 world pixels, so a 48px tile is a 24x24 drawing.
const Art = (() => {
  const T = TILE, A = 2, N = 24, TAU = Math.PI * 2;
  const { canvas, make, kit, ramp, mix, dark, light: lit, noise: seeded, cloud } = Pix;
  const snap = v => Math.round(v / A) * A;

  // ---- smooth helpers (mini-games, labels, bubbles and meters) -------------
  function rect(c, x, y, w, h, fill, r = 0, stroke = null, lw = 2) {
    c.beginPath(); if (r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  function oval(c, x, y, rx, ry, fill, stroke = null, lw = 2) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  function emoji(c, ch, x, y, size) {
    c.font = `${size}px "Segoe UI Emoji","Noto Color Emoji",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(ch, x, y);
  }
  // a little hanging name board
  function label(c, text, x, y, size = 13) {
    c.font = `700 ${size}px "Arial Rounded MT Bold","Segoe UI",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(text).width + 14, h = size + 9;
    rect(c, x - w / 2, y - h / 2 + 2, w, h, 'rgba(30,12,4,.3)', 6);
    rect(c, x - w / 2, y - h / 2, w, h, '#ffe2a8', 6, '#5b2c0f', 2);
    rect(c, x - w / 2 + 3, y - h / 2 + 2, w - 6, 3, 'rgba(255,255,255,.55)', 2);
    c.fillStyle = '#4a230b'; c.fillText(text, x, y + 1);
  }
  function bar(c, x, y, w, p, color) {
    rect(c, x, y, w, 8, '#3b2010', 4);
    if (p > 0) { rect(c, x + 2, y + 2, Math.max(2, (w - 4) * clamp(p, 0, 1)), 4, color, 2); rect(c, x + 3, y + 2, Math.max(1, (w - 6) * clamp(p, 0, 1)), 1.5, 'rgba(255,255,255,.55)'); }
  }

  // Mini-game pictures are painted at the screen's full resolution, in w x h units.
  function layered(view, w, h) {
    const main = view.getContext('2d');
    let k = 1;
    const begin = () => {
      const wide = Math.round(view.clientWidth * devicePixelRatio) || w;
      if (view.width !== wide) { view.width = wide; view.height = Math.round(wide * h / w); }
      k = view.width / w;
      main.setTransform(k, 0, 0, k, 0, 0); main.imageSmoothingEnabled = true;
      return main;
    };
    return { begin, end: () => main };
  }

  // draw a sprite in world space: (x, y) is its top-left
  const put = (c, img, x, y, flip) => {
    x = snap(x); y = snap(y);
    if (!flip) c.drawImage(img, x, y, img.width * A, img.height * A);
    else { c.save(); c.translate(x + img.width * A, y); c.scale(-1, 1); c.drawImage(img, 0, 0, img.width * A, img.height * A); c.restore(); }
  };
  // a soft round shadow on the ground
  const shadow = (c, x, y, w) => { oval(c, x, y, w / 2, w / 6.5, 'rgba(20,34,12,.2)'); oval(c, x, y, w / 2.7, w / 9, 'rgba(20,34,12,.14)'); };

  // ---- small dishes and goods (plates, pans, the pass) ----------------------
  function item(c, key, x, y, size = 14) {
    const img = Dish.pixel(key, Math.round(size * 1.5));
    put(c, img, x - img.width * A / 2, y - img.height * A / 2);
  }
  function plateAt(c, x, y) {
    oval(c, x, y + 3, 19, 9, 'rgba(30,12,4,.28)');
    oval(c, x, y, 19, 10, '#eef2f6', '#4a3a42', 2); oval(c, x, y - 1, 13, 6.5, '#ffffff', '#c6cfdb', 1.5);
  }

  // ---- trees, rocks and bushes -----------------------------------------------
  // small dabs of light and shade that read as leaves
  function foliage(k, clumps, base, seed, rough = 0.32) {
    const r = ramp(base);
    for (const [x, y, rad] of clumps) k.ball(x, y, rad, rad * 0.92, base, rough, seed + x);
    clumps.forEach(([x, y, rad], n) => {
      for (let i = 0; i < rad * rad * 0.34; i++) {
        const a = seeded(i, seed + n) * TAU, d = Math.sqrt(seeded(seed + n, i)) * (rad - 1.5);
        const px = Math.round(x + Math.cos(a) * d), py = Math.round(y + Math.sin(a) * d * 0.9);
        const up = -(Math.cos(a) * 0.55 + Math.sin(a) * 0.75) * (d / rad);
        const col = up > 0.28 ? r[4] : up > -0.05 ? r[3] : up > -0.4 ? r[1] : r[0];
        k.p(px, py, 2, 1, col); k.dot(px + 1, py + 1, col);
      }
    });
  }
  function trunk(k, x, top, w, bottom) {
    k.p(x, top, w, bottom - top, '#8a5428');
    k.p(x, top, 3, bottom - top, '#b47c42'); k.p(x + w - 3, top, 3, bottom - top, '#613817');
    for (let y = top + 2; y < bottom - 3; y += 5) { k.p(x + 3 + (y % 3), y, 1, 4, '#613817'); k.p(x + w - 5 - (y % 2), y + 2, 1, 3, '#a86a34'); }
    k.poly([[x - 4, bottom], [x, bottom - 6], [x + 3, bottom]], '#8a5428');
    k.poly([[x + w + 4, bottom], [x + w, bottom - 6], [x + w - 3, bottom]], '#613817');
    k.p(x - 1, bottom - 1, w + 2, 1, '#8a5428');
  }
  const OAK_TRUNK = make(56, 72, k => trunk(k, 23, 40, 10, 69));
  const oakTop = (base, seed, apples) => make(56, 72, k => {
    foliage(k, [[15, 34, 12], [41, 34, 12], [28, 40, 12], [28, 19, 17], [12, 23, 9], [44, 23, 9], [28, 30, 14]], base, seed);
    if (apples) for (const [x, y] of [[14, 30], [38, 20], [40, 38], [22, 14], [27, 41]]) { k.ball(x, y, 2.5, 2.5, '#e0402c', 0); k.dot(x - 1, y - 1, '#ffd0b0'); }
  });
  const OAKS = [oakTop('#4f9c38', 3), oakTop('#5aa53a', 11, true), oakTop('#3f8c3c', 17)];
  const PINE = make(56, 72, k => {
    trunk(k, 25, 54, 7, 69);
    const tiers = [[26, 25, 34], [14, 21, 30], [3, 16, 27]];
    tiers.forEach(([top, half, h], n) => {
      for (let y = 0; y < h; y++) {
        const w = Math.max(1, Math.round(half * (y + 3) / (h + 2)) + (y % 5 === 4 ? 2 : y % 5 === 0 && y ? -1 : 0)), x = 28 - w;
        if (top + y > 62) break;
        k.p(x, top + y, w * 2, 1, '#2f7a47');
        k.p(x, top + y, Math.ceil(w * 0.55), 1, '#449350'); k.p(28 + Math.floor(w * 0.4), top + y, Math.ceil(w * 0.6), 1, '#1f5a3c');
        if (y === h - 1) for (let i = 0; i < w * 2; i += 1) k.p(x + i, top + y + 1, 1, (i % 5 < 3 ? 2 : 0), '#1a4a34');
      }
      for (let i = 0; i < 26; i++) {
        const y = 4 + Math.floor(seeded(i, n) * (h - 6)), w = half * (y + 3) / (h + 2), x = 28 - w + 2 + seeded(n, i) * (w * 2 - 4);
        if (top + y > 60) continue;
        const col = x < 26 ? '#66ad5a' : x > 33 ? '#173f30' : '#3f8a4a';
        k.p(x, top + y, 1, 2, col); k.dot(x + 1, top + y + 2, col);
      }
    });
  });
  const oak = make(56, 72, k => { k.g.drawImage(OAK_TRUNK, 0, 0); k.g.drawImage(OAKS[0], 0, 0); }, false);
  const stump = make(26, 24, k => {
    k.p(5, 11, 16, 10, '#8a5428'); k.p(5, 11, 3, 10, '#a86a34'); k.p(18, 11, 3, 10, '#613817');
    k.poly([[2, 22], [6, 17], [8, 22]], '#8a5428'); k.poly([[24, 22], [20, 17], [18, 22]], '#613817');
    k.oval(13, 11, 8, 4.5, '#e3bb80'); k.oval(13, 11, 5.5, 3, '#c99a5c'); k.oval(13, 11, 3.5, 2, '#e3bb80'); k.oval(13, 11, 1.5, 1, '#a86a34');
    k.p(11, 15, 1, 4, '#613817');
  });
  const STONE = '#8f8da0';
  function boulder(k, pts, seed) {
    k.poly(pts, ramp(STONE)[2]);
    const [cx, cy] = pts.reduce((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length], [0, 0]);
    pts.forEach((q, i) => {
      const r = pts[(i + 1) % pts.length], mx = (q[0] + r[0]) / 2 - cx, my = (q[1] + r[1]) / 2 - cy, d = Math.hypot(mx, my) || 1;
      const up = -(mx * 0.55 + my * 0.8) / d;
      k.poly([q, r, [cx - 1, cy - 2]], ramp(STONE)[up > 0.55 ? 4 : up > 0.1 ? 3 : up > -0.5 ? 1 : 0]);
    });
    k.oval(cx - 1, cy - 2, (pts[2][0] - pts[0][0]) * 0.16 + 1, 2.4, ramp(STONE)[3]);
    for (let i = 0; i < 9; i++) k.dot(cx - 6 + seeded(i, seed) * 12, cy - 4 + seeded(seed, i) * 8, ramp(STONE)[i % 2 ? 1 : 4]);
  }
  const rock = make(30, 26, k => {
    boulder(k, [[3, 16], [7, 6], [16, 3], [23, 8], [26, 18], [21, 23], [7, 23]], 4);
    boulder(k, [[19, 21], [21, 15], [26, 14], [28, 20], [26, 24], [21, 24]], 8);
    k.line(13, 9, 16, 13, '#5a586c'); k.line(16, 13, 15, 17, '#5a586c');
    for (const [x, y] of [[6, 20], [8, 21], [7, 19], [23, 22]]) k.p(x, y, 2, 1, '#6aa63f');
  });
  const rubble = make(26, 24, k => {
    for (const [x, y, r] of [[7, 17, 4], [17, 18, 3.5], [13, 14, 3], [21, 14, 2], [4, 12, 1.6], [11, 20, 2.4]]) k.ball(x, y, r, r * 0.8, STONE, 0.3);
  });
  const bush = make(24, 19, k => { foliage(k, [[7, 11, 6], [16, 11, 6.5], [12, 8, 7]], '#4f9c38', 5); for (const [x, y] of [[8, 9], [16, 13], [15, 6]]) { k.p(x, y, 2, 2, '#e85a8a'); k.dot(x, y, '#ffc0d8'); } });

  // ---- crops: a sprite for each crop at each of four ages --------------------
  const soil = wet => make(24, 24, k => {
    const [edge, base, ridge, low] = wet ? ['#3a2012', '#6b4128', '#85553a', '#4d2c18'] : ['#7a5030', '#ad7542', '#c99158', '#8f5c32'];
    k.p(1, 2, 22, 21, edge); k.p(2, 1, 20, 23, edge); k.p(2, 2, 20, 20, base);
    for (let y = 4; y < 21; y += 6) { k.p(3, y, 18, 2, ridge); k.p(3, y + 3, 18, 2, low); for (let x = 3; x < 21; x += 3) if (seeded(x, y) < 0.4) k.dot(x, y + 2, ridge); }
    for (let i = 0; i < 16; i++) { const x = 3 + Math.floor(seeded(i, 2) * 17), y = 3 + Math.floor(seeded(i, 7) * 17); k.p(x, y, 2, 1, i % 2 ? ridge : low); }
    if (wet) for (const [x, y] of [[5, 5], [15, 11], [9, 17], [18, 5]]) k.p(x, y, 2, 1, '#9fc4dc');
  }, false);
  const DRY = soil(false), WET = soil(true);
  const LEAFG = '#56a838';
  const blade = (k, x, y, tx, ty, col) => { k.line(x, y, tx, ty, col); k.line(x + 1, y, tx, ty + 1, ramp(col)[1]); };
  const leafAt = (k, x, y, rx, ry, col = LEAFG) => { k.ball(x, y, rx, ry, col, 0.3, x * 3); k.p(x - rx * 0.4, y, rx * 0.9, 1, ramp(col)[4]); };
  const CROP_ART = {
    tomato(k, s) {
      if (s === 1) { leafAt(k, 9, 23, 3.5, 2.5); leafAt(k, 15, 23, 3.5, 2.5); leafAt(k, 12, 20, 3.5, 3); return; }
      k.p(11, 6, 2, 20, '#a0723c'); k.p(11, 6, 1, 20, '#c89a5c');
      foliage(k, [[7, 20, 5.5], [17, 20, 5.5], [12, 16, 6.5], [12, 23, 5.5]], '#4a9a34', 4);
      const col = s === 3 ? '#e8402c' : '#9ac44a';
      for (const [x, y] of s === 3 ? [[6, 19], [16, 16], [17, 23], [9, 24], [12, 12]] : [[7, 20], [16, 18], [12, 23]]) { k.ball(x, y, 2.8, 2.8, col, 0); k.dot(x - 1, y - 1, '#ffd2c0'); k.p(x - 1, y - 3, 2, 1, '#2f6a22'); }
    },
    lettuce(k, s) {
      const n = s === 1 ? 4 : 7, r = s === 1 ? 3.2 : s === 2 ? 4.4 : 5.4;
      for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.3; leafAt(k, 12 + Math.cos(a) * r * 1.05, 20 + Math.sin(a) * r * 0.66, r, r * 0.76, i % 2 ? '#6fb83f' : '#86ca4b'); }
      if (s > 1) { k.ball(12, 18, r * 0.95, r * 0.8, '#aede6a', 0.25); k.line(12, 21, 9, 16, '#e4f7c0'); k.line(12, 21, 15, 15, '#e4f7c0'); }
    },
    onion(k, s) {
      const h = s === 1 ? 8 : 14;
      for (const [dx, dy, tx] of [[-2, 1, -7], [-1, 0, -3], [0, -1, 1], [1, 0, 5], [2, 1, 8]]) blade(k, 12 + dx, 23 + dy, 12 + tx, 23 - h + Math.abs(tx) * 0.6, '#5aa83c');
      if (s > 1) { const r = s === 3 ? 6 : 3.5; k.ball(12, 23, r, r * 0.82, '#b4689e', 0.15); k.p(10, 21, 1, 4, '#e6b4d8'); if (s === 3) { k.p(14, 21, 1, 5, '#8b4d77'); k.p(11, 28, 1, 1, '#e8d8b0'); k.p(13, 28, 1, 1, '#e8d8b0'); } }
    },
    carrot(k, s) {
      const h = s === 1 ? 7 : 13;
      for (const [tx, ty] of [[-8, 0.6], [-4, 0.9], [0, 1], [4, 0.9], [8, 0.6]]) {
        blade(k, 12, 22, 12 + tx, 22 - h * ty, '#4a9a34');
        for (let t = 0.45; t < 1; t += 0.22) { const x = 12 + tx * t, y = 22 - h * ty * t; k.p(x - 2, y - 1, 2, 1, '#7cc444'); k.p(x + 1, y - 1, 2, 1, '#66b23e'); }
      }
      if (s === 2) k.ball(12, 24, 3, 2.4, '#f08a24', 0);
      if (s === 3) { k.poly([[7, 21], [17, 21], [14, 29], [11, 29]], '#f58a22'); k.p(8, 21, 3, 4, '#ffb05a'); k.p(15, 21, 1, 3, '#c35f0c'); k.oval(12, 21, 5, 2.2, '#ffa040'); for (const y of [23, 25]) k.p(10, y, 4, 1, '#c35f0c'); }
    },
    potato(k, s) {
      const big = s > 1;
      foliage(k, big ? [[7, 17, 5], [17, 17, 5], [12, 13, 5.5], [12, 19, 5]] : [[9, 22, 3.5], [15, 22, 3.5], [12, 19, 3.5]], '#468f34', 11);
      if (s === 2) for (const [x, y] of [[8, 13], [15, 11], [16, 18]]) { k.p(x - 1, y, 3, 1, '#ffffff'); k.p(x, y - 1, 1, 3, '#ffffff'); k.dot(x, y, '#ffd23f'); }
      if (s === 3) for (const [x, y, r] of [[7, 24, 4], [15, 25, 4.4], [19, 22, 2.8]]) { k.ball(x, y, r, r * 0.78, '#c89654', 0.2); k.dot(x - 1, y, '#8d6a34'); k.dot(x + 1, y + 1, '#8d6a34'); }
    },
    strawberry(k, s) {
      foliage(k, s === 1 ? [[9, 23, 3.4], [15, 23, 3.4], [12, 20, 3.4]] : [[6, 20, 5], [18, 20, 5], [12, 16, 5.5], [12, 22, 5.5]], '#4a9a34', 17);
      if (s === 2) for (const [x, y] of [[7, 17], [15, 14], [17, 21], [10, 23]]) { k.p(x - 1, y, 3, 1, '#ffffff'); k.p(x, y - 1, 1, 3, '#ffffff'); k.dot(x, y, '#ffd23f'); }
      if (s === 3) for (const [x, y] of [[5, 21], [12, 18], [18, 20], [9, 25], [16, 26]]) { k.p(x - 2, y - 1, 5, 3, '#e6283c'); k.p(x - 1, y + 2, 3, 1, '#c41c30'); k.p(x, y + 3, 1, 1, '#a01426'); k.p(x - 2, y - 1, 2, 1, '#ff8a92'); k.dot(x + 1, y + 1, '#ffe08a'); k.dot(x - 1, y + 1, '#ffe08a'); k.p(x - 1, y - 2, 3, 1, '#2f6a22'); }
    },
    wheat(k, s) {
      const gold = s === 3, h = s === 1 ? 9 : s === 2 ? 17 : 20;
      for (const [x, dy] of [[4, 2], [7, 0], [10, 3], [13, -1], [16, 2], [19, 1], [8, 5], [15, 5]]) {
        const top = 27 - h + dy;
        blade(k, x, 28, x + (x - 12) * 0.12, top, gold ? '#c99a30' : '#6aa83a');
        if (s < 2) continue;
        const col = gold ? '#f0c651' : '#9ac44a';
        for (let i = 0; i < 4; i++) { k.p(x - 1, top + i * 2, 1, 2, ramp(col)[3]); k.p(x + 1, top + i * 2 + 1, 1, 2, ramp(col)[1]); k.dot(x, top + i * 2, col); }
        k.p(x, top - 2, 1, 2, ramp(col)[4]);
      }
    },
    corn(k, s) {
      const h = s === 1 ? 10 : s === 2 ? 18 : 22;
      for (const x of s === 1 ? [12] : [8, 16]) {
        k.p(x - 1, 28 - h, 2, h, '#5a9a30'); k.p(x - 1, 28 - h, 1, h, '#8cc850');
        for (const [dy, d] of [[0.75, -1], [0.55, 1], [0.32, -1]]) { const y = 28 - h * dy; blade(k, x, y + 3, x + d * 6, y - 1, '#4f9e36'); k.line(x + d * 6, y - 1, x + d * 7, y + 2, '#6fb83f'); }
        if (s > 1) for (const [dx, dy] of [[0, 0], [-2, -3], [2, -2]]) k.line(x, 28 - h, x + dx, 27 - h + dy, '#d8c060');
        if (s === 3) { const y = 28 - h * 0.45, cx = x + (x < 12 ? -3 : 3); k.ball(cx, y, 2.6, 5, '#ffd23f', 0.1); for (let j = -3; j <= 3; j += 2) k.dot(cx, y + j, '#c98a10'); k.line(cx - 2, y + 4, cx - 1, y - 1, '#7cc444'); k.line(cx + 2, y + 4, cx + 2, y, '#5a9a30'); k.p(cx, y - 7, 1, 2, '#a8602a'); }
      }
    },
    pumpkin(k, s) {
      foliage(k, s === 1 ? [[9, 23, 3.4], [15, 23, 3.4]] : [[5, 21, 4.6], [19, 20, 4.6], [12, 16, 4.8]], '#3f8a30', 23);
      for (const [x, y] of [[4, 27], [7, 28], [19, 27]]) k.p(x, y, 2, 1, '#5a9a30');
      if (s === 2) { k.ball(12, 23, 4, 3.4, '#9ac44a', 0.1); for (const [x, y] of [[7, 17], [17, 15]]) { k.p(x - 1, y, 3, 1, '#ffd23f'); k.p(x, y - 1, 1, 3, '#ffd23f'); } }
      if (s === 3) { for (const [x, rx] of [[7, 4.4], [17, 4.4], [12, 6]]) k.ball(x, 23, rx, 6, '#f08418', 0.05, x); for (const x of [8, 12, 16]) k.p(x, 19, 1, 9, '#c4600c'); k.p(11, 15, 2, 3, '#5a7a24'); k.p(12, 14, 2, 2, '#7a9a34'); k.p(8, 20, 2, 3, '#ffb050'); }
    },
    pepper(k, s) {
      foliage(k, s === 1 ? [[9, 22, 3.4], [15, 22, 3.4], [12, 19, 3.4]] : [[7, 17, 5], [17, 17, 5], [12, 12, 5.5], [12, 20, 5]], '#3f8f34', 29);
      k.p(11, 22, 2, 6, '#3f7a24');
      if (s === 2) for (const [x, y] of [[7, 19], [16, 17]]) k.ball(x, y, 2, 2.6, '#7cc444', 0);
      if (s === 3) for (const [x, y, col] of [[6, 20, '#e8382c'], [17, 17, '#f0b020'], [11, 24, '#e8382c'], [18, 25, '#4f9e36']]) { k.ball(x - 1, y, 2.4, 3.2, col, 0); k.ball(x + 1.6, y, 2.4, 3.2, col, 0); k.p(x, y - 4, 1, 2, '#2f6a22'); k.p(x - 2, y - 2, 1, 2, '#ffd8c0'); }
    },
    garlic(k, s) {
      const h = s === 1 ? 8 : 15;
      for (const [dx, tx] of [[-2, -6], [-1, -2], [1, 3], [2, 7]]) blade(k, 12 + dx, 23, 12 + tx, 23 - h + Math.abs(tx) * 0.7, '#7cb070');
      if (s === 2) k.ball(12, 24, 3.4, 2.8, '#e8e0d0', 0.1);
      if (s === 3) { k.ball(12, 23, 6, 5, '#f4ecdc', 0.1); for (const x of [9, 12, 15]) k.line(12, 17, x, 27, '#c4a8c0'); k.p(8, 21, 2, 3, '#ffffff'); for (const x of [10, 12, 14]) k.p(x, 28, 1, 2, '#c8a878'); }
    },
    cucumber(k, s) {
      if (s > 1) for (const x of [6, 18]) { k.p(x, 6, 1, 22, '#8a5a2a'); } if (s > 1) for (const y of [9, 17]) k.p(5, y, 15, 1, '#a87840');
      foliage(k, s === 1 ? [[9, 23, 3.4], [15, 23, 3.4], [12, 20, 3]] : [[8, 14, 4.6], [16, 12, 4.6], [12, 20, 5], [7, 23, 4], [17, 23, 4]], '#4a9a34', 31);
      if (s === 2) for (const [x, y] of [[8, 11], [16, 18], [11, 23]]) { k.p(x - 1, y, 3, 1, '#ffd23f'); k.p(x, y - 1, 1, 3, '#ffd23f'); k.dot(x, y, '#c98a10'); }
      if (s === 3) for (const [x, y] of [[8, 17], [16, 14], [12, 23]]) { k.ball(x, y + 2, 2.2, 5, '#2f8a34', 0.15); k.p(x - 1, y, 1, 5, '#9ad870'); k.dot(x + 1, y + 1, '#c8f0a0'); k.dot(x, y + 4, '#c8f0a0'); }
    },
    grape(k, s) {
      if (s > 1) { k.p(11, 6, 2, 22, '#8a5a2a'); k.p(4, 9, 16, 2, '#a87840'); }
      foliage(k, s === 1 ? [[9, 23, 3.4], [15, 23, 3.4], [12, 20, 3]] : [[6, 11, 4.6], [18, 10, 4.6], [12, 8, 4.8], [7, 20, 4], [17, 21, 4]], '#57a034', 37);
      if (s === 2) for (const [x, y] of [[6, 15], [17, 15]]) for (const [dx, dy] of [[0, 0], [2, 1], [1, 3]]) k.p(x + dx - 1, y + dy, 2, 2, '#b4d860');
      if (s === 3) for (const [x, y] of [[6, 14], [18, 13], [11, 19]]) { k.p(x, y - 2, 1, 2, '#6a4a1c'); for (const [dx, dy] of [[-2, 0], [2, 0], [0, 0], [-1, 3], [1, 3], [0, 6]]) { k.ball(x + dx, y + dy + 1, 1.9, 1.9, '#8a4ab4', 0); k.dot(x + dx - 1, y + dy, '#d8b0f0'); } }
    },
    herbs(k, s) {
      foliage(k, s === 1 ? [[9, 23, 3], [15, 23, 3]] : s === 2 ? [[8, 21, 4], [16, 21, 4], [12, 17, 4]] : [[6, 21, 4.6], [18, 21, 4.6], [12, 16, 5], [12, 23, 4.6]], '#6aac3c', 41);
      if (s > 1) for (const [x, y] of [[6, 17], [10, 12], [15, 13], [18, 17]]) { k.p(x, y, 1, 5, '#3f7a24'); k.p(x - 1, y, 1, 2, '#a6de62'); k.p(x + 1, y + 2, 1, 2, '#86ca4b'); }
      if (s === 3) for (const [x, y] of [[10, 11], [15, 12], [6, 16]]) { k.p(x - 1, y, 3, 1, '#d8b8f4'); k.p(x, y - 1, 1, 3, '#d8b8f4'); k.dot(x, y, '#ffffff'); }
    },
    rice(k, s) {
      const gold = s === 3, h = s === 1 ? 8 : s === 2 ? 15 : 18;
      k.oval(12, 27, 10, 3, '#4a7a9a'); k.p(5, 26, 5, 1, '#9fd0e8'); k.p(15, 28, 4, 1, '#9fd0e8');
      for (const [x, lean] of [[5, -3], [8, -1], [11, 1], [14, -2], [17, 2], [19, 4]]) {
        const top = 27 - h;
        blade(k, x, 27, x + lean * 0.5, top, gold ? '#b8a840' : '#5aa83a');
        if (s < 2) continue;
        const col = gold ? '#f4e2a0' : '#a8d060';
        for (let i = 0; i < 5; i++) { const gx = x + lean * 0.5 + (gold ? i * (lean > 0 ? 1 : -1) * 0.7 : 0), gy = top + (gold ? i * 1.6 : i * 1.2) - 1; k.p(gx, gy, 2, 2, col); k.dot(gx, gy, ramp(col)[4]); }
      }
    }
  };
  const seedling = make(24, 30, k => { k.p(11, 22, 2, 4, '#3f8a2c'); leafAt(k, 8.5, 21, 3, 1.8, '#7cc444'); leafAt(k, 15.5, 20, 3, 1.8, '#8fd24e'); });
  const CROP_SPRITES = Object.fromEntries(Object.entries(CROP_ART).map(([id, draw]) => [id, [seedling, ...[1, 2, 3].map(s => make(24, 30, k => draw(k, s)))]]));

  // ---- furniture and buildings ----------------------------------------------
  const plankFace = (k, x, y, w, h, base = '#b9743c') => {
    k.box(x, y, w, h, base);
    for (let j = 5; j < h - 1; j += 6) { k.p(x + 1, y + j, w - 2, 1, ramp(base)[0]); k.p(x + 1, y + j + 1, w - 2, 1, ramp(base)[3]); }
    for (let i = 0; i < w * h / 40; i++) k.p(x + 2 + seeded(i, w) * (w - 7), y + 2 + seeded(h, i) * (h - 4), 3, 1, ramp(base)[1]);
  };
  // a work counter `w` x `h` tiles, seen from above with its wooden front
  const counter = (w, h, top, extra) => make(w * N + 2, h * N + 8, k => {
    const W = w * N, H = h * N;
    plankFace(k, 1, H - 6, W, 13);
    for (const x of [4, W - 6]) k.p(x, H + 1, 3, 2, '#f0c860');
    k.box(1, 1, W, H - 5, top);
    k.p(2, 2, W - 2, 1, ramp(top)[4]); k.p(1, H - 5, W, 2, ramp(top)[0]);
    extra(k, W, H);
  });
  const knifeAt = (k, x, y) => { k.p(x, y, 9, 3, '#e6ebf2'); k.p(x, y + 2, 9, 1, '#9aa4b2'); k.p(x + 9, y, 5, 3, '#5a3418'); k.p(x + 10, y + 1, 1, 1, '#f0c860'); };
  const furniture = {
    fridge: make(22, 48, k => {
      k.box(1, 3, 20, 43, '#dde8f0'); k.p(2, 4, 4, 41, '#f8fcff'); k.p(16, 4, 4, 41, '#b4c6d4');
      k.p(3, 1, 16, 3, '#b4c6d4'); k.p(1, 17, 20, 2, '#8a9cac'); k.p(2, 19, 18, 1, '#ffffff');
      for (const [y, h] of [[8, 7], [22, 12]]) { k.p(16, y, 2, h, '#6a7a8c'); k.p(16, y, 1, h, '#a6b8c8'); }
      k.box(5, 7, 6, 6, '#ffd23f'); k.p(7, 9, 2, 2, '#e8432c'); k.box(5, 24, 8, 9, '#fff6e0'); k.p(6, 26, 6, 1, '#7a8a9a'); k.p(6, 29, 5, 1, '#7a8a9a'); k.p(8, 23, 2, 2, '#e8432c');
      k.p(3, 46, 3, 1, '#4a4a55'); k.p(16, 46, 3, 1, '#4a4a55');
    }),
    chop: counter(2, 1, '#c8ced8', k => {
      k.box(5, 4, 28, 12, '#e6b573'); for (const y of [7, 11]) k.p(7, y, 22, 1, '#c8925a');
      knifeAt(k, 24, 5);
      k.ball(10, 9, 3.5, 3.5, '#e8432c', 0); k.p(9, 5, 3, 2, '#3f8a2f'); k.ball(16, 11, 3, 2.6, '#7cc444', 0.4);
      k.oval(20, 13, 2, 1.4, '#f5846a'); k.box(37, 3, 10, 14, '#aab4c0'); k.p(39, 5, 6, 10, '#7fb4cf'); k.p(40, 6, 2, 3, '#d6f0fc');
    }),
    fish: counter(1, 2, '#a9c8da', k => {
      k.box(3, 5, 20, 25, '#d9ecf5'); for (let i = 0; i < 16; i++) k.p(4 + seeded(i, 3) * 16, 6 + seeded(i, 5) * 21, 2, 2, '#ffffff');
      k.oval(12, 17, 5, 9, '#7f97ab'); k.oval(11, 17, 3, 7.5, '#b9ccda'); k.poly([[9, 24], [12, 27], [16, 28], [13, 23]], '#7f97ab'); k.dot(11, 11, '#1c2430'); k.p(10, 14, 4, 1, '#5a7086');
      k.box(5, 33, 15, 8, '#e8c158'); k.p(7, 35, 11, 1, '#fbe58c'); knifeAt(k, 6, 38);
    }),
    butcher: counter(1, 2, '#dfa96a', k => {
      for (let y = 4; y < 40; y += 4) k.p(2, y, 24, 1, '#c6904f');
      k.oval(13, 15, 9, 7, '#b83c38'); k.oval(12, 14, 7, 5, '#d25a4c'); for (const [x, y, w] of [[8, 11, 6], [10, 16, 8], [15, 13, 4]]) k.p(x, y, w, 1, '#f8dcc8'); k.oval(20, 13, 2.6, 2.6, '#f4e8ce'); k.dot(20, 13, '#c8a878');
      k.box(5, 27, 14, 10, '#d9dde6'); k.p(6, 28, 12, 2, '#f8fafc'); k.p(18, 30, 6, 3, '#5a3418'); k.dot(8, 30, '#6a7280');
    }),
    counter: counter(2, 2, '#e8dcc0', k => {
      k.box(4, 5, 20, 15, '#5b86b8'); k.oval(14, 12, 7, 4.5, '#8fb4dc'); k.oval(14, 12, 4, 2.6, '#cfe2f4');
      k.box(27, 18, 18, 17, '#f8f4ea'); k.oval(36, 26, 6, 5, '#ffffff'); k.oval(36, 26, 3.5, 3, '#e4e8ee');
      k.box(29, 4, 5, 11, '#c8955a'); k.p(30, 2, 3, 3, '#e6b573'); k.box(37, 3, 7, 12, '#d9dde6'); for (const x of [38, 40, 42]) k.p(x, 1, 1, 5, '#8a94a4');
      k.ball(9, 28, 4, 4, '#e8432c', 0.1); k.ball(17, 29, 3.6, 3.6, '#c07aa8', 0.1); k.ball(13, 35, 4, 3, '#7cc444', 0.4);
    }),
    pass: counter(1, 5, '#e7c38a', k => {
      for (let y = 7; y < 112; y += 7) k.p(2, y, 24, 1, '#cfa668');
      k.p(3, 2, 20, 110, '#f0d4a0'); k.p(5, 2, 1, 110, '#fff0c8');
      k.oval(13, 9, 7, 5, '#e8b429'); k.oval(12, 8, 4, 3, '#ffe36b'); k.p(12, 2, 3, 3, '#a77b18'); k.p(6, 13, 15, 2, '#a77b18');
    }),
    takeaway: counter(1, 1, '#e7c38a', k => { k.box(3, 5, 12, 12, '#c8955a'); k.p(3, 9, 12, 2, '#c4492f'); k.poly([[5, 5], [9, 2], [13, 5]], '#a87440'); k.box(14, 3, 9, 9, '#d9a867'); k.p(17, 3, 2, 9, '#c4492f'); }),
    stove: make(74, 36, k => {
      k.box(1, 16, 72, 19, '#565a68'); k.box(1, 1, 72, 18, '#33363f'); k.p(2, 2, 70, 1, '#7a7f8e');
      for (let i = 0; i < 4; i++) { const cx = 10 + i * 18; k.oval(cx, 9.5, 8, 6.5, '#181a20'); k.oval(cx, 9.5, 6.5, 5, '#3a3d48'); k.oval(cx, 9.5, 4, 3, '#14151a'); k.p(cx - 7, 9, 14, 1, '#6a6e7c'); k.p(cx, 4, 1, 11, '#6a6e7c'); }
      for (let i = 0; i < 6; i++) { k.ball(8 + i * 11.6, 23, 2.6, 2.6, '#e89a3a', 0); k.dot(8 + i * 11.6, 21.5, '#4a2410'); }
      k.box(6, 27, 62, 6, '#3f434f'); k.p(12, 28, 50, 1, '#c9ced8');
    }),
    bank: make(74, 62, k => {
      for (let i = 0; i < 17; i++) { k.p(35 - i * 2, 4 + i, 4 + i * 4, 1, i % 4 === 3 ? '#9aa2b2' : '#c9d0dc'); k.p(35 - i * 2, 4 + i, 2, 1, '#eef2f8'); }
      k.box(6, 25, 62, 30, '#ece6d4'); k.box(2, 21, 70, 5, '#c0c6d4'); k.p(3, 25, 68, 1, '#8a90a0');
      for (const x of [9, 20, 47, 58]) { k.box(x - 1, 26, 9, 3, '#d8d2c0'); k.p(x, 29, 7, 24, '#fbf8ef'); k.p(x + 1, 29, 1, 24, '#ffffff'); k.p(x + 3, 29, 1, 24, '#d8d2c0'); k.p(x + 5, 29, 2, 24, '#bdb6a2'); k.box(x - 1, 52, 9, 3, '#d8d2c0'); }
      k.box(30, 33, 15, 22, '#8a5428'); k.oval(37.5, 34, 7.5, 6, '#8a5428'); k.p(37, 30, 1, 25, '#5a3418'); k.p(32, 37, 4, 8, '#9ed4ea'); k.p(39, 37, 4, 8, '#9ed4ea'); k.p(32, 37, 2, 3, '#e8f8ff'); k.dot(36, 47, '#ffd23f'); k.dot(39, 47, '#ffd23f');
      k.ball(37.5, 14.5, 6, 6, '#f0c02c', 0); k.p(37, 11, 1, 8, '#8a5c10'); k.p(35, 12, 4, 1, '#8a5c10'); k.p(36, 17, 4, 1, '#8a5c10'); k.p(36, 14, 3, 1, '#8a5c10');
      k.box(2, 54, 70, 4, '#c6c9d4'); k.box(1, 57, 72, 4, '#a9adba');
    }),
    market: make(52, 50, k => {
      plankFace(k, 3, 31, 46, 18);
      for (const x of [5, 43]) { k.p(x, 10, 4, 24, '#8a5428'); k.p(x, 10, 1, 24, '#b47c42'); }
      for (let i = 0; i < 8; i++) {
        const col = i % 2 ? '#fbf3e2' : '#d8483a', x = 2 + i * 6;
        k.p(x, 3, 6, 12, col); k.p(x, 3, 6, 2, ramp(col)[3]); k.p(x + 5, 3, 1, 12, ramp(col)[1]); k.oval(x + 3, 15, 3, 2.6, col);
      }
      k.p(1, 1, 50, 2, '#6a2a18');
      for (const [x, col] of [[7, '#e8432c'], [21, '#7cc444'], [35, '#f08a24']]) {
        plankFace(k, x, 27, 11, 8, '#a86a34');
        for (const [dx, dy] of [[2, 0], [6, 0], [9, 0], [4, -3], [8, -3]]) k.ball(x + dx, 26 + dy, 2.5, 2.5, col, 0.2);
      }
      k.box(19, 39, 14, 7, '#ffe9a0'); k.p(22, 42, 8, 1, '#6a3a18');
    }),
    coopHouse: make(62, 56, k => {
      plankFace(k, 8, 24, 46, 30);
      for (let y = 0; y < 24; y++) { const w = 10 + y * 2.3 | 0, x = 31 - (w >> 1); k.p(x, y + 2, w, 1, y % 4 === 3 ? '#8e2e1c' : '#cc4a34'); k.p(x, y + 2, 2, 1, '#e8705a'); if (y % 4 === 1) for (let i = x + (y % 8 ? 2 : 5); i < x + w - 2; i += 6) k.p(i, y + 2, 1, 2, '#8e2e1c'); }
      k.p(4, 25, 54, 2, '#6a2a18'); k.oval(31, 41, 9, 9, '#3b2010'); k.p(22, 41, 18, 13, '#3b2010'); k.oval(31, 42, 6.5, 7, '#1e0e06');
      for (const x of [12, 44]) { k.box(x, 31, 8, 9, '#fff4cc'); k.p(x + 4, 32, 1, 7, '#8a5428'); k.p(x + 1, 35, 6, 1, '#8a5428'); }
      k.poly([[24, 55], [27, 51], [36, 51], [39, 55]], '#c89a5b'); for (const y of [52, 54]) k.p(26, y, 11, 1, '#8a6434');
      k.ball(31, 15, 4, 4, '#fff0c0', 0);
    }),
    barn: make(76, 64, k => {
      k.box(6, 27, 64, 35, '#c0493a'); for (let x = 13; x < 68; x += 7) { k.p(x, 28, 1, 33, '#8e2e1c'); k.p(x + 1, 28, 1, 33, '#d66a54'); }
      for (let y = 0; y < 27; y++) { const w = y < 13 ? 26 + y * 3.2 : 67 + (y - 13) * 0.6, x = 38 - Math.round(w / 2); k.p(x, y + 2, Math.round(w), 1, y % 4 === 3 ? '#5b3416' : '#8a5428'); k.p(x, y + 2, 3, 1, '#b47c42'); if (y % 4 === 1) for (let i = x + (y % 8 ? 3 : 7); i < x + w - 3; i += 8) k.p(i, y + 2, 1, 2, '#5b3416'); }
      k.p(3, 28, 70, 2, '#f6ecd8');
      k.box(26, 37, 24, 25, '#fbf3e2'); k.box(28, 39, 20, 23, '#8a2a1c'); k.p(37, 39, 2, 23, '#fbf3e2');
      for (const x of [28, 39]) for (let i = 0; i < 9; i++) { k.p(x + i, 40 + i * 2.4, 2, 2, '#fbf3e2'); k.p(x + 8 - i, 40 + i * 2.4, 2, 2, '#fbf3e2'); }
      k.box(32, 11, 12, 11, '#fbf3e2'); k.box(34, 13, 8, 7, '#f0c651'); for (let i = 0; i < 8; i++) k.p(34 + i, 13 + seeded(i, 1) * 3, 1, 4, '#d9a83a');
      for (const x of [10, 58]) { k.box(x, 40, 8, 9, '#fff4cc'); k.p(x + 4, 41, 1, 7, '#8a2a1c'); }
    }),
    harvester: make(52, 42, k => {
      k.box(6, 16, 36, 16, '#d8483a'); k.p(7, 17, 34, 2, '#f07860'); k.p(7, 28, 34, 3, '#9a2e24');
      k.box(23, 2, 18, 17, '#bfe4f4'); k.p(25, 4, 6, 12, '#e8f8ff'); k.p(31, 2, 2, 17, '#8e2e1c'); k.box(21, 0, 22, 4, '#a8362a'); k.p(33, 9, 5, 7, '#4a6a9a'); k.ball(35.5, 7.5, 2.5, 2.5, '#f2c196', 0);
      k.p(9, 6, 3, 11, '#565a68'); k.p(8, 5, 5, 2, '#33363f');
      k.box(42, 22, 8, 12, '#f0c02c'); for (let y = 23; y < 34; y += 3) k.p(44, y, 6, 1, '#8a6a10');
      k.box(12, 20, 8, 6, '#2b2e38'); for (let y = 21; y < 25; y += 2) k.p(13, y, 6, 1, '#8a90a0');
    }),
    sawmill: make(52, 42, k => {
      plankFace(k, 2, 24, 48, 12);
      for (const x of [5, 41]) { k.p(x, 35, 5, 6, '#6b3d22'); k.p(x, 35, 2, 6, '#8a5428'); }
      k.ball(9, 20, 6, 5.5, '#a86a34', 0.2); k.oval(9, 20, 3.4, 3.2, '#e3bb80'); k.oval(9, 20, 1.4, 1.4, '#a86a34'); k.p(9, 15, 14, 9, '#a86a34'); k.p(9, 16, 14, 2, '#c8844a');
      plankFace(k, 40, 14, 10, 10, '#d9a867');
    }),
    crusher: make(26, 48, k => {
      k.box(3, 14, 20, 32, '#8f8da0'); k.p(4, 15, 4, 30, '#b4b2c4'); k.p(18, 15, 4, 30, '#6a6880');
      k.poly([[1, 3], [25, 3], [21, 15], [5, 15]], '#6a6880'); k.p(1, 2, 24, 3, '#9a98ac'); k.p(5, 5, 16, 2, '#2e2c3a');
      for (const [x, y, r] of [[8, 4, 3], [14, 3, 3.5], [19, 5, 2.4]]) k.ball(x, y, r, r * 0.8, '#8f8da0', 0.4);
      k.box(6, 22, 14, 12, '#3a3846'); k.box(8, 36, 10, 6, '#2e2c3a'); k.ball(11, 40, 2, 1.6, '#8f8da0', 0.3); k.ball(15, 41, 1.8, 1.4, '#8f8da0', 0.3);
      for (const [x, y] of [[5, 18], [20, 18], [5, 44], [20, 44]]) k.dot(x, y, '#e8e6f4');
    }),
    lot: make(48, 48, k => {
      for (let i = 2; i < 46; i += 6) for (const [x, y, w, h] of [[i, 2, 3, 1], [i, 45, 3, 1], [2, i, 1, 3], [45, i, 1, 3]]) k.p(x, y, w, h, '#7a5030');
      k.box(16, 24, 16, 11, '#c99a3a'); k.oval(24, 21, 5, 5, '#5a4a20'); k.oval(24, 22, 3, 3.5, '#c99a3a'); k.p(21, 22, 6, 2, '#5a4a20'); k.p(23, 27, 2, 4, '#3b2010');
    }, false),
    door: make(26, 24, k => { plankFace(k, 3, 3, 20, 18, '#a86a34'); for (const x of [2, 22]) { k.box(x, 1, 3, 22, '#8a5428'); } k.line(4, 19, 21, 5, '#e0a564', 2); k.box(17, 10, 4, 3, '#f0c860'); }),
    sign: make(26, 30, k => {
      k.p(11, 13, 4, 16, '#8a5428'); k.p(11, 13, 1, 16, '#b47c42');
      plankFace(k, 2, 2, 22, 14, '#e0a564');
      k.oval(11, 9, 6, 3.6, '#3b82b8'); k.poly([[16, 9], [21, 5], [21, 13]], '#3b82b8'); k.dot(8, 8, '#ffffff'); k.p(9, 7, 4, 1, '#7fc4e8');
    })
  };
  const tableSprite = fancy => make(44, 34, k => {
    for (const [x, back] of [[1, 1], [35, 40]]) {   // a chair either side, backs outward
      k.box(back, 3, 3, 20, '#9a5c2c'); k.p(back + 1, 6, 1, 14, '#5b3416'); k.p(back, 2, 3, 2, '#c8844a');
      k.box(x, 18, 8, 4, '#c8844a'); k.p(x + 1, 19, 6, 1, '#e0a564'); for (const dx of [1, 5]) k.p(x + dx, 22, 2, 8, '#6b3d22');
    }
    for (const x of [13, 28]) { k.p(x, 22, 3, 9, '#6b3d22'); k.p(x, 22, 1, 9, '#a86a34'); }
    // the table top with its corners knocked off, and the edge facing us
    const slab = (y, h, col) => { k.p(12, y, 20, h, col); k.p(11, y + 1, 22, h - 2, col); k.p(10, y + 2, 24, h - 4, col); };
    if (fancy) {
      slab(8, 17, '#d8d0bc'); slab(6, 14, '#fdfaf2');
      for (let x = 12; x < 32; x += 4) for (let y = 8; y < 18; y += 4) k.p(x, y, 2, 2, '#e8786a');
      for (let x = 14; x < 30; x += 4) for (let y = 10; y < 18; y += 4) k.p(x, y, 2, 2, '#f4b8ac');
      for (let x = 12; x < 32; x += 4) { k.p(x, 20, 2, 3, '#e8786a'); k.p(x + 2, 24, 2, 1, '#fdfaf2'); }
    } else {
      slab(8, 15, '#8a5428'); slab(6, 14, '#d8985c'); k.p(12, 7, 20, 1, '#f0bc80');
      for (const y of [10, 14, 17]) k.p(11, y, 22, 1, '#b97a3c'); k.p(18, 6, 1, 14, '#b97a3c'); k.p(27, 6, 1, 14, '#b97a3c');
      k.oval(17, 13, 4, 2.6, '#eef2f6'); k.oval(27, 13, 4, 2.6, '#eef2f6'); k.oval(17, 13, 2, 1.2, '#c6cfdb'); k.oval(27, 13, 2, 1.2, '#c6cfdb');
    }
  });
  const TABLES = [tableSprite(false), tableSprite(true)];
  const flower = make(14, 18, k => {
    k.p(6, 7, 1, 6, '#357a2b'); k.p(9, 8, 1, 5, '#357a2b'); leafAt(k, 4, 10, 2.5, 1.5);
    for (const [x, y, col] of [[6, 5, '#f58ac0'], [10, 7, '#ffd23f']]) { for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) k.ball(x + dx, y + dy, 1.8, 1.8, col, 0); k.dot(x, y, '#d9741a'); }
    k.poly([[3, 12], [12, 12], [10, 17], [5, 17]], '#c4603a'); k.p(3, 12, 9, 1, '#e88a5a');
  });
  const decor = [
    make(28, 22, k => { k.box(1, 1, 26, 20, '#e8c158'); k.box(3, 3, 22, 16, '#a87c20'); k.p(4, 4, 20, 14, '#9ed4ea'); k.ball(19, 7, 2.5, 2.5, '#fff2a0', 0); k.poly([[4, 14], [10, 8], [17, 14]], '#7a9ac0'); k.oval(9, 18, 9, 4.5, '#5f9e3c'); k.oval(19, 18, 8, 3.5, '#72b446'); }),
    make(24, 32, k => { foliage(k, [[7, 14, 6], [17, 14, 6], [12, 8, 7], [12, 17, 5.5]], '#3f8c3c', 6); k.poly([[5, 21], [19, 21], [17, 30], [7, 30]], '#c4603a'); k.p(4, 20, 16, 3, '#e88a5a'); k.p(7, 24, 2, 5, '#e88a5a'); }),
    make(14, 28, k => { k.box(2, 23, 10, 4, '#e8c158'); k.p(5, 20, 4, 3, '#c99a3a'); k.box(3, 9, 8, 13, '#f4efe2'); k.p(4, 10, 2, 11, '#ffffff'); k.p(3, 9, 3, 4, '#e4dcc8'); k.p(6, 7, 1, 2, '#3b2010'); }),
    make(28, 34, k => {
      k.box(2, 8, 24, 25, '#8a3b5a'); k.oval(14, 10, 12, 9, '#8a3b5a'); k.oval(14, 10, 9, 7, '#ffd23f'); k.oval(14, 10, 6, 4.5, '#ff8a3d');
      k.box(6, 14, 16, 9, '#202229'); for (let x = 8; x < 20; x += 3) k.p(x, 16 + (x % 2) * 2, 2, 6 - (x % 2) * 2, '#7cc444');
      for (let x = 7; x < 21; x += 3) k.p(x, 25, 1, 6, '#e8c158'); k.p(4, 32, 20, 1, '#3b2010');
    })
  ];

  // ---- floors, walls and rugs (the styles are listed in DECOR) --------------
  const styleOf = (slot, id) => (DECOR[slot].items[id] || Object.values(DECOR[slot].items)[0])[2];

  function floorTile(k, X, Y, x, y, st) {
    const p = k.p;
    if (st.kind === 'planks') {
      for (let n = 0; n < 4; n++) {
        const row = y * 4 + n, py = Y + n * 6, base = seeded(row, x >> 1) < 0.34 ? st.b : st.a;
        p(X, py, N, 6, base); p(X, py, N, 1, st.hi); p(X, py + 5, N, 1, st.line);
        for (let i = 0; i < 3; i++) { const gx = seeded(row + i * 7, x) * 18 | 0; p(X + gx, py + 2 + (i % 2) * 2, 3 + (i * 2), 1, mix(base, st.line, 0.3)); }
        const joint = (row * 13 + 5) % 40;
        if (joint >= (x * N) % 40 && joint < (x * N) % 40 + N) { const jx = X + joint - (x * N) % 40; p(jx, py, 1, 5, st.line); p(jx + 1, py + 1, 1, 4, st.hi); p(jx - 3, py + 2, 1, 1, st.line); p(jx + 3, py + 2, 1, 1, st.line); }
        if (seeded(row, x * 3) < 0.07) { p(X + 8, py + 2, 4, 2, st.line); p(X + 9, py + 2, 2, 1, st.b); }
      }
    } else if (st.kind === 'check') {
      for (const [a, b, col] of [[0, 0, st.a], [12, 12, st.a], [12, 0, st.b], [0, 12, st.b]]) {
        p(X + a, Y + b, 12, 12, col);
        p(X + a, Y + b, 12, 1, lit(col, 0.3)); p(X + a, Y + b, 1, 12, lit(col, 0.3));
        p(X + a, Y + b + 11, 12, 1, mix(col, st.line, 0.55)); p(X + a + 11, Y + b, 1, 12, mix(col, st.line, 0.55));
        for (let i = 0; i < 4; i++) p(X + a + 2 + seeded(x * 2 + a + i, y) * 8 | 0, Y + b + 2 + seeded(y * 2 + b, x + i) * 8 | 0, 1, 1, mix(col, st.line, 0.3));
      }
    } else if (st.kind === 'parquet') {
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const X0 = X + i * 12, Y0 = Y + j * 12, flat = (i + j) % 2;
        p(X0, Y0, 12, 12, st.line);
        for (let n = 0; n < 3; n++) {
          const col = (n + i) % 2 ? st.b : st.a;
          if (flat) { p(X0, Y0 + n * 4, 11, 3, col); p(X0, Y0 + n * 4, 11, 1, lit(col, 0.25)); }
          else { p(X0 + n * 4, Y0, 3, 11, col); p(X0 + n * 4, Y0, 1, 11, lit(col, 0.25)); }
        }
      }
    } else if (st.kind === 'carpet') {
      p(X, Y, N, N, st.a);
      for (let j = 0; j < N; j += 2) for (let i = (j % 4) / 2; i < N; i += 2) p(X + i, Y + j, 1, 1, dark(st.a, 0.12));
      for (let n = 0; n < 6; n++) { p(X + 12 - n - 1, Y + 6 + n, (n + 1) * 2, 1, st.b); p(X + 12 - n - 1, Y + 17 - n, (n + 1) * 2, 1, st.b); }
      p(X + 10, Y + 10, 4, 4, st.hi); p(X + 11, Y + 11, 2, 2, st.a);
      for (const [a, b] of [[0, 0], [22, 0], [0, 22], [22, 22]]) p(X + a, Y + b, 2, 2, st.hi);
    } else {   // polished slabs with veins
      p(X, Y, N, N, st.a);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = cloud(x * N + i, y * N + j, 11); if (v > 0.62) p(X + i, Y + j, 1, 1, mix(st.a, st.b, (v - 0.62) * 1.6)); }
      for (let v = 0; v < 2; v++) { let a = seeded(x + v * 9, y) * 16, b = seeded(x, y + v * 7) * 14; for (let n = 0; n < 12; n++, a += 1) { b += seeded(n + x, v + y) - 0.35; p(X + (a % 23), Y + clamp(b, 1, 21), 2, 1, st.b); } }
      p(X + 3, Y + 3, 5, 1, '#ffffffaa'); p(X + 3, Y + 4, 1, 3, '#ffffffaa'); p(X, Y, N, 1, st.line); p(X, Y, 1, N, st.line);
    }
  }
  // the wall face you can see
  function wallFace(k, X, Y, x, st) {
    const p = k.p;
    p(X, Y, N, N, st.mortar);
    p(X, Y, N, 7, st.cap); p(X, Y, N, 1, lit(st.cap, 0.3)); p(X, Y + 2, N, 1, dark(st.cap, 0.2)); p(X, Y + 3, N, 1, lit(st.cap, 0.18)); p(X, Y + 6, N, 1, st.capLine); p(X, Y + 7, N, 1, dark(st.face, 0.35));
    if (st.kind === 'stripes') {
      p(X, Y + 8, N, 16, st.face);
      for (let i = 2; i < N; i += 6) { p(X + i, Y + 8, 3, 9, st.hi); p(X + i + 1, Y + 10, 1, 1, st.seam); }
      p(X, Y + 17, N, 2, lit(st.cap, 0.15)); p(X, Y + 19, N, 1, st.capLine); p(X, Y + 20, N, 4, st.seam); for (let i = 1; i < N; i += 6) p(X + i, Y + 20, 1, 3, lit(st.seam, 0.2));
    } else if (st.kind === 'panel') {
      p(X, Y + 8, N, 16, st.face); p(X, Y + 10, N, 1, st.hi); p(X, Y + 12, N, 1, st.seam);
      for (const i of [2, 14]) { p(X + i, Y + 14, 8, 8, st.seam); p(X + i + 1, Y + 15, 7, 7, st.hi); p(X + i + 1, Y + 15, 6, 6, st.face); }
      p(X, Y + 22, N, 2, st.seam);
    } else {
      for (let row = 0; row < 3; row++) {
        const py = Y + 8 + row * 5, off = (x * N + (row % 2) * 6) % 12;
        p(X, py, N, 4, st.face); p(X, py, N, 1, st.hi); p(X, py + 3, N, 1, mix(st.face, st.seam, 0.45));
        for (let i = 12 - off; i < N; i += 12) p(X + i - 1, py, 1, 4, st.mortar);
        p(X + (seeded(x, row) * 18 | 0), py + 2, 3, 1, mix(st.face, st.seam, 0.3));
      }
      p(X, Y + 23, N, 1, st.seam);
    }
  }
  // the top of a wall running up and down
  function wallSide(k, X, Y, left, right, st) {
    const p = k.p;
    p(X, Y, N, N, '#3b2010');
    p(X + (left ? 0 : 2), Y, N - 4 + (left ? 2 : 0) + (right ? 2 : 0), N, st.side);
    p(X + 4, Y, 1, N, st.sideDark); p(X + 19, Y, 1, N, st.sideDark); p(X + 5, Y, 3, N, st.sideHi); p(X + 12, Y, 1, N, st.sideDark);
    for (let j = 3; j < N; j += 8) { p(X + 9, Y + j, 2, 1, st.sideDark); p(X + 15, Y + j + 4, 2, 1, st.sideHi); }
  }
  function window_(k, X, Y) {
    const p = k.p;
    p(X, Y + 7, 22, 15, '#4a2a14'); p(X + 1, Y + 8, 20, 13, '#8a5428');
    p(X + 2, Y + 9, 18, 11, '#8fd0f0'); p(X + 2, Y + 9, 18, 4, '#b8e4fa'); p(X + 2, Y + 17, 18, 3, '#7cc444'); p(X + 12, Y + 15, 6, 3, '#5f9e3c');
    p(X + 10, Y + 9, 2, 11, '#8a5428'); p(X + 2, Y + 14, 18, 1, '#8a5428'); p(X + 4, Y + 10, 1, 3, '#ffffff'); p(X + 14, Y + 10, 1, 3, '#ffffff');
    for (const [x, s] of [[2, 1], [20, -1]]) for (let j = 0; j < 11; j++) { const w = j < 5 ? 5 - (j >> 1) : j < 7 ? 2 : 4; p(X + (s > 0 ? x : x - w), Y + 9 + j, w, 1, j === 5 || j === 6 ? '#f0c02c' : '#d8483a'); p(X + (s > 0 ? x : x - 1), Y + 9 + j, 1, 1, '#f07860'); }
    p(X, Y + 7, 22, 2, '#e0a564'); p(X - 1, Y + 21, 24, 2, '#e0a564'); p(X - 1, Y + 22, 24, 1, '#8a5428');
  }
  function rug(k, x, y, w, h, st) {
    if (!st) return;
    const p = k.p;
    p(x + 2, y + 3, w, h, 'rgba(40,10,0,.18)');
    p(x, y, w, h, st.edge); p(x + 4, y + 4, w - 8, h - 8, st.trim); p(x + 7, y + 7, w - 14, h - 14, st.body);
    for (let j = 0; j < h; j += 3) for (let i = (j % 2); i < w; i += 3) p(x + i, y + j, 1, 1, 'rgba(0,0,0,.08)');
    for (let i = 6; i < w - 7; i += 6) { p(x + i, y + 2, 2, 1, st.trim); p(x + i, y + h - 3, 2, 1, st.trim); }
    for (let j = 6; j < h - 7; j += 6) { p(x + 2, y + j, 1, 2, st.trim); p(x + w - 3, y + j, 1, 2, st.trim); }
    if (st.check) { for (let j = 7; j < h - 7; j += 6) for (let i = 7; i < w - 7; i += 6) if ((i + j) % 12 === 2) p(x + i, y + j, Math.min(6, w - 7 - i), Math.min(6, h - 7 - j), st.check); }
    else for (let j = 20; j < h - 18; j += 22) {
      for (let n = 0; n < 6; n++) { p(x + w / 2 - n - 1, y + j - 6 + n, (n + 1) * 2, 1, st.trim); p(x + w / 2 - n - 1, y + j + 5 - n, (n + 1) * 2, 1, st.trim); }
      p(x + w / 2 - 2, y + j - 2, 4, 4, st.edge);
    }
    for (let i = 1; i < w; i += 4) { p(x + i, y - 3, 1, 3, st.trim); p(x + i, y + h, 1, 3, st.trim); }
  }
  // a little cut-away of the restaurant, for the style shop: kitchen on the left, dining room on the right
  function room(look) {
    const W = 8, H = 5, cv = canvas(W * N, H * N), g = cv.getContext('2d'), k = kit(g);
    const kitchen = styleOf('kitchen', look.kitchen), dining = styleOf('floor', look.floor), wall = styleOf('wall', look.wall);
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) floorTile(k, x * N, y * N, x, y, x < 3 ? kitchen : dining);
    rug(k, 3 * N + 12, N + 10, 2 * N - 2, 2 * N + 4, styleOf('rug', look.rug));
    g.drawImage(TABLES[0], 5 * N + 2, 2 * N - 6);
    k.p(0, N, W * N, 5, 'rgba(50,20,0,.22)');
    for (let y = 1; y < H; y++) { wallSide(k, 0, y * N, false, false, wall); wallSide(k, (W - 1) * N, y * N, false, false, wall); }
    for (let x = 0; x < W; x++) wallFace(k, x * N, 0, x, wall);
    window_(k, N + 1, 0);
    return cv;
  }

  // ---- the city (after prestige): paving, streets and buildings instead of grass and woods ----
  const BUSHES = [[10, 2], [19, 1], [30, 2], [31, 3], [1, 13], [9, 26], [29, 11], [38, 20], [32, 2], [2, 10], [11, 33], [40, 30], [39, 35], [23, 35], [1, 28]];
  const tree = (x, n) => n % 3 === 1 ? PINE : n % 3 === 2 ? x : oak;
  const alt = make(56, 72, k => { k.g.drawImage(OAK_TRUNK, 0, 0); k.g.drawImage(OAKS[2], 0, 0); }, false);
  // a wooden deck on posts, running east over the water
  function planks(k, deck) {
    const p = k.p, dx = deck.x * N, dy = deck.y * N, dw = deck.w * N, dh = deck.h * N;
    p(dx + 24, dy + dh, dw - 24, 6, 'rgba(10,30,60,.32)');
    for (let i = 0; i < dw; i += 9) {
      const col = i % 18 ? '#b9743c' : '#aa6a34', w = Math.min(9, dw - i);
      p(dx + i, dy + 1, w, dh - 2, '#3b2010'); p(dx + i, dy + 2, w - 1, dh - 4, col); p(dx + i, dy + 2, w - 1, 1, '#e0a564'); p(dx + i, dy + 2, 1, dh - 4, '#d08c4c');
      p(dx + i + 4, dy + 8 + (i % 4) * 5, 1, 9, '#8a5428'); p(dx + i + 3, dy + 5, 2, 2, '#5b2c0f'); p(dx + i + 3, dy + dh - 8, 2, 2, '#5b2c0f');
    }
    for (const i of [28, dw - 10]) for (const j of [-5, dh - 5]) { k.oval(dx + i + 4, dy + j + 11, 6, 2.4, 'rgba(10,30,60,.35)'); p(dx + i, dy + j, 8, 11, '#3b2010'); p(dx + i + 1, dy + j + 1, 6, 9, '#8a5428'); p(dx + i + 1, dy + j + 1, 2, 9, '#b47c42'); k.oval(dx + i + 4, dy + j + 1.5, 3.5, 2, '#e0a564'); p(dx + i, dy + j + 4, 8, 2, '#e8d6a8'); }
  }
  // stony ground where the rocks are
  function quarry(k) {
    const x0 = 31.6 * N | 0, y0 = 20.9 * N | 0, w = 8 * N | 0, h = 6 * N | 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = x0 + x, Y = y0 + y, e = Math.min(x, y, w - 1 - x) + (cloud(X, Y, 15) - 0.5) * 30, v = seeded(X, Y);
      if (e < 7) continue;
      k.p(X, Y, 1, 1, e < 8.5 ? '#7c7a58' : v < 0.05 ? '#857f78' : v > 0.96 ? '#d8d2c6' : cloud(X, Y, 18) > 0.56 ? '#bcb4a6' : cloud(X, Y, 18) < 0.4 ? '#a39b8e' : '#b0a89a');
    }
    for (let i = 0; i < 40; i++) { const x = x0 + 16 + seeded(i, 71) * (w - 34), y = y0 + 16 + seeded(i, 72) * (h - 26); k.ball(x, y, 1.5 + seeded(i, 73) * 2.4, 1.2 + seeded(i, 74) * 1.6, '#8f8da0', 0.3, i); }
  }

  // ---- the parts that never move --------------------------------------------
  let ground = null, shore = [];
  const packed = new Map();
  function rgb32(hex) {
    let v = packed.get(hex);
    if (v === undefined) { const n = parseInt(hex.slice(1), 16); packed.set(hex, v = (0xff000000 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0); }
    return v;
  }
  function paintGround() {
    ground = canvas(MW * N, MH * N);
    const g = ground.getContext('2d', { willReadFrequently: true }), k = kit(g), p = k.p;
    const W = MW * N, H = MH * N, city = inCity(), peak = inMountain(), farm = !city && !peak;
    const r = (x, y, n = 0) => seeded(x + n * 17, y - n * 31);
    const img = g.createImageData(W, H), d = new Uint32Array(img.data.buffer);
    const set = (x, y, col) => { d[y * W + x] = rgb32(col); };

    // the ground itself: grass in soft patches, or whatever the city has laid there
    const GRASS = ['#5da23c', '#66ac41', '#6fb546', '#79bd4a', '#84c550'];
    if (farm) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const v = cloud(x, y, 40) * 0.62 + cloud(x + 900, y, 13) * 0.3 + seeded(x, y) * 0.14;
        set(x, y, GRASS[v > 0.68 ? 4 : v > 0.58 ? 3 : v > 0.42 ? 2 : v > 0.32 ? 1 : 0]);
      }
    } else (city ? City : Mountain).ground(set);

    // dirt paths (or tarmac) with soft ragged edges
    const rects = (city ? City.ROADS : peak ? Mountain.PATHS : [[1, 11, 32, 2], [20, 10, 2, 3], [11, 3, 1.5, 9], [11, 12, 1.5, 17], [2, 28, 38, 1.15], [17, 28.6, 2, 0.6], [12, 19.5, 1, 2], [30, 12, 2, 15], [26, 27, 2, 1], [31, 19.4, 11.6, 1.2], [39.2, 4.2, 1.2, 15.6], [41.4, 15.2, 1.2, 5.4], [41.4, 15.2, 4, 1.6]]).map(q => q.map(v => v * N));
    const mask = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const wx = x + (city ? 0 : (cloud(x, y, 10) - 0.5) * 8), wy = y + (city ? 0 : (cloud(x + 500, y + 300, 10) - 0.5) * 8);
      for (const [rx, ry, rw, rh] of rects) if (wx >= rx && wx < rx + rw && wy >= ry && wy < ry + rh) { mask[y * W + x] = 1; break; }
    }
    const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && mask[y * W + x];
    const near = (x, y, n) => !on(x - n, y) || !on(x + n, y) || !on(x, y - n) || !on(x, y + n);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!on(x, y)) {
        if (!city && (on(x, y + 1) || on(x, y + 2))) set(x, y, on(x, y + 1) ? '#4f8f33' : '#5da23c');   // the grass hangs over the edge
        continue;
      }
      const v = seeded(x, y);
      if (city) { set(x, y, near(x, y, 1) ? '#7d828c' : near(x, y, 3) ? '#dfe2e7' : near(x, y, 4) ? '#454852' : v < 0.05 ? '#6e727c' : v < 0.1 ? '#50535c' : '#5b5e68'); continue; }
      const soft = cloud(x, y, 18) + (v - 0.5) * 0.25;
      set(x, y, !on(x, y - 2) ? '#9a6c38' : !on(x, y - 4) ? '#bb8a4c' : near(x, y, 1) ? '#c4914f' : near(x, y, 3) ? '#d0a05e' : v < 0.02 ? '#b58447' : v > 0.975 ? '#f2d399' : soft > 0.62 ? '#e2b673' : soft < 0.36 ? '#d2a260' : '#dbad6a');
    }
    g.putImageData(img, 0, 0);

    if (farm) {
      // tufts, clover, flowers, pebbles and the odd mushroom
      for (let i = 0; i < 2400; i++) {
        const x = r(i, 1) * W | 0, y = r(i, 2) * H | 0;
        if (on(x, y) || on(x + 5, y) || on(x, y + 3)) continue;
        const kind = r(i, 3);
        if (kind < 0.55) { p(x, y - 2, 1, 4, '#44852c'); p(x + 2, y - 4, 1, 6, '#44852c'); p(x + 4, y - 1, 1, 3, '#44852c'); p(x + 1, y - 3, 1, 3, '#a2da60'); p(x + 3, y - 2, 1, 3, '#94d056'); }
        else if (kind < 0.8) { p(x, y, 2, 2, '#8fd05a'); p(x + 3, y, 2, 2, '#8fd05a'); p(x + 1, y - 2, 2, 2, '#a6dc6a'); p(x + 2, y + 1, 1, 2, '#3f7e28'); }
        else if (kind < 0.9) { const col = ['#fff3a3', '#f7b6da', '#ffffff', '#b9a4ff', '#ff9a7a'][i % 5]; p(x + 2, y + 3, 1, 3, '#3f7e28'); p(x + 1, y, 3, 5, col); p(x, y + 1, 5, 3, col); p(x + 1, y + 1, 3, 3, mix(col, '#ffffff', 0.35)); p(x + 2, y + 2, 1, 1, '#d9741a'); }
        else if (kind < 0.985) { p(x, y, 4, 3, '#8d8f86'); p(x, y, 3, 1, '#c6c8bc'); p(x + 1, y + 3, 3, 1, '#4f8a34'); }
        else { p(x + 2, y + 2, 2, 4, '#f4e8ce'); k.oval(x + 3, y + 2, 4, 2.6, '#d8483a'); p(x + 1, y + 1, 1, 1, '#ffffff'); p(x + 4, y + 2, 1, 1, '#ffffff'); }
      }
      for (let i = 0; i < 420; i++) { const x = r(i, 11) * W | 0, y = r(i, 12) * H | 0; if (on(x, y) && on(x + 5, y + 4) && on(x - 3, y - 3)) { p(x, y + 1, 4, 2, '#a5743c'); p(x, y, 3, 2, i % 3 ? '#ecca90' : '#c9b49a'); } }
    } else if (city) City.marks(k); else Mountain.marks(k);

    // the pond (a boating lake in town): sandy bank, then water that deepens away from the edge
    const px = POND.x * N, py = POND.y * N, pw = POND.w * N, ph = POND.h * N, cx = px + pw / 2, cy = py + ph / 2, rad = 34;
    const depth = (x, y) => {
      const qx = Math.abs(x - cx) - pw / 2 + rad, qy = Math.abs(y - cy) - ph / 2 + rad;
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rad + (cloud(x, y, 14) - 0.5) * 7;
    };
    const bank = g.getImageData(px - 14, py - 14, pw + 28, ph + 28), bd = new Uint32Array(bank.data.buffer);
    shore = [];
    for (let j = 0; j < bank.height; j++) for (let i = 0; i < bank.width; i++) {
      const x = px - 14 + i, y = py - 14 + j, s = depth(x, y), v = seeded(x, y);
      if (s > 10) continue;
      let col;
      if (s > 7) col = v < 0.5 ? '#a8763e' : null;
      else if (s > 3) col = v < 0.06 ? '#c9a26a' : '#e6c88e';
      else if (s > 0) col = v < 0.06 ? '#a88450' : '#c49c62';
      else if (s > -2) col = '#2a6390';
      else if (s > -4) col = '#8fd0e4';
      else {
        const t = -s + (v - 0.5) * 9 + (cloud(x, y * 2.4, 22) - 0.5) * 16;
        col = t < 13 ? '#5cb4da' : t < 28 ? '#47a0d0' : t < 50 ? '#3b90c6' : '#3382ba';
      }
      if (col) bd[j * bank.width + i] = rgb32(col);
      if (s <= -2 && s > -3 && v < 0.12) shore.push([x, y]);
    }
    g.putImageData(bank, px - 14, py - 14);
    for (let i = 0; i < 200; i++) { const x = px + 8 + r(i, 13) * (pw - 20) | 0, y = py + 8 + r(i, 14) * (ph - 16) | 0; if (depth(x, y) < -8) p(x, y, 3 + i % 3, 1, i % 2 ? '#69bce0' : '#2f79ae'); }
    {
      for (const [dx, dy, flowered] of [[0.2, 0.09, 1], [0.77, 0.2, 0], [0.68, 0.83, 1], [0.24, 0.91, 0], [0.84, 0.55, 0], [0.73, 0.88, 0], [0.28, 0.14, 0]]) {
        const x = px + dx * pw | 0, y = py + dy * ph | 0;
        k.oval(x + 1, y + 3, 7, 4.5, 'rgba(20,60,90,.45)'); k.oval(x, y, 7, 4.5, '#3f8a2f'); k.oval(x - 1, y - 0.5, 5, 3, '#5cac3c'); p(x, y - 1, 7, 2, '#3b90c6'); p(x - 4, y - 1, 3, 1, '#9bd460');
        if (flowered) { k.oval(x - 2, y - 3, 4, 2.6, '#f7a8d0'); p(x - 3, y - 6, 2, 4, '#ffd0e8'); p(x - 5, y - 4, 2, 2, '#ffd0e8'); p(x - 1, y - 5, 2, 3, '#ffd0e8'); p(x - 3, y - 4, 2, 2, '#ffd23f'); }
      }
      // reeds and stones round the bank
      for (let i = 0; i < 46; i++) {
        const left = r(i, 41) < 0.5, x = (left ? px + 1 + r(i, 42) * 7 : px + pw - 9 + r(i, 42) * 7) | 0, y = py + 16 + r(i, 43) * (ph - 32) | 0;
        if (left === DOCK.x < POND.x && y > (DOCK.y - 0.4) * N && y < (DOCK.y + DOCK.h + 0.6) * N) continue;   // not across the dock
        if (i % 4 === 0) { k.ball(x + (left ? -4 : 8), y, 5, 3.8, '#8f8da0', 0.3); continue; }
        for (const [a, h] of [[0, 12], [3, 9], [-3, 8]]) { p(x + a, y - h, 1, h, '#3f7e28'); p(x + a + 1, y - h + 2, 1, h - 2, '#6aab40'); }
        if (i % 3 === 0) { p(x - 1, y - 15, 3, 6, '#8a5428'); p(x - 1, y - 15, 1, 5, '#b47c42'); p(x, y - 17, 1, 2, '#3f7e28'); }
      }
    }
    shore.push(...Shore.paint(g, k, rgb32, (x, y, n) => { g.drawImage(tree(alt, n), x - 28 | 0, y - 60 | 0); }));
    if (farm) quarry(k);
    for (const q of [DOCK, JETTY, PIER]) if (q.w) planks(k, q);

    // flowers in the bee meadow
    for (let i = 0; i < (city ? 90 : 260); i++) {
      const x = (HIVE_POS[0][0] - 1.6 + r(i, 81) * 7.4) * N | 0, y = (HIVE_POS[0][1] - 1.2 + r(i, 82) * 5.6) * N | 0, col = ['#fff3a3', '#f7b6da', '#ffffff', '#b9a4ff', '#ffc23f'][i % 5];
      p(x + 2, y + 3, 1, 3, '#3f7e28'); p(x + 1, y, 3, 5, col); p(x, y + 1, 5, 3, col); p(x + 2, y + 2, 1, 1, '#d9741a');
    }

    // yards: straw for the coop, meadow for the cows, mud for the pigs, post-and-rail fences
    for (const yard of [COOP, PASTURE, STY, ...(GOATS.w ? [GOATS] : [])]) {
      const x = yard.x * N, y = yard.y * N, w = yard.w * N, h = yard.h * N;
      if (yard === STY) {
        for (let j = 8; j < h - 8; j++) for (let i = 8; i < w - 8; i++) { const e = Math.min(i - 8, j - 8, w - 9 - i, h - 9 - j) + (cloud(x + i, y + j, 9) - 0.5) * 16, wet = cloud(x + i + 300, y + j, 17); if (e > 0) p(x + i, y + j, 1, 1, e < 2 ? '#8a5c38' : wet > 0.66 ? '#6e4830' : seeded(x + i, y + j) < 0.05 ? '#7c5234' : wet < 0.36 ? '#b07c50' : '#976642'); }
        for (let i = 0; i < 9; i++) { const sx = x + 24 + r(i, 83) * (w - 60), sy = y + 30 + r(i, 84) * (h - 56); k.oval(sx, sy, 8 + r(i, 85) * 7, 4 + r(i, 86) * 3, '#5c3b28'); p(sx - 4, sy - 1, 5, 1, '#8fb0c0'); }
      }
      if (yard === COOP) {
        for (let j = 8; j < h - 8; j++) for (let i = 8; i < w - 8; i++) { const e = Math.min(i - 8, j - 8, w - 9 - i, h - 9 - j) + (cloud(x + i, y + j, 7) - 0.5) * 12; if (e > 0) p(x + i, y + j, 1, 1, e < 2 ? '#c4914f' : seeded(x + i, y + j) < 0.04 ? '#c08c50' : '#dcae6c'); }
        for (let i = 0; i < 240; i++) { const sx = x + 14 + r(i, 16) * (w - 34), sy = y + 14 + r(i, 17) * (h - 28); k.line(sx | 0, sy | 0, (sx + r(i, 18) * 6 - 3) | 0, (sy + 2) | 0, i % 2 ? '#f0d48a' : '#c99a4a'); }
      }
      const [dk, mid, hi] = ['#3b2010', '#b9743c', '#e8b878'];
      const l = x + 12, rr = x + w - 13, t = y + 15, b = y + h - 12;
      const post = (px_, py_) => { k.oval(px_ + 1, py_ + 6, 6, 2.2, 'rgba(30,40,10,.3)'); p(px_ - 3, py_ - 11, 7, 17, dk); p(px_ - 2, py_ - 10, 5, 15, mid); p(px_ - 2, py_ - 10, 2, 15, hi); p(px_ - 2, py_ - 10, 5, 2, hi); p(px_ + 1, py_ - 6, 1, 5, dk); };
      const rails = (ax, ay, bw) => { for (const o of [-7, 0]) { p(ax, ay + o, bw, 5, dk); p(ax, ay + o + 1, bw, 3, mid); p(ax, ay + o + 1, bw, 1, hi); } };
      rails(l, t, rr - l);
      for (const cx_ of [l, rr]) { p(cx_ - 2, t, 5, b - t, dk); p(cx_ - 1, t, 3, b - t, mid); p(cx_ - 1, t, 1, b - t, hi); }
      for (let cx_ = l; cx_ <= rr + 1; cx_ += (rr - l) / yard.w) post(cx_ | 0, t);
      for (let cy_ = t + (b - t) / yard.h; cy_ < b - 2; cy_ += (b - t) / yard.h) { post(l, cy_ | 0); post(rr, cy_ | 0); }
      rails(l, b, rr - l);
      for (let cx_ = l; cx_ <= rr + 1; cx_ += (rr - l) / yard.w) post(cx_ | 0, b);
    }
    // hay, troughs and a water pail where only the animals go
    const bale = (x, y) => { k.oval(x + 14, y + 17, 16, 4, 'rgba(30,20,0,.25)'); p(x, y, 28, 17, '#8a6420'); p(x + 1, y + 1, 26, 15, '#e3b84a'); p(x + 1, y + 1, 26, 4, '#f4d06a'); for (let i = 0; i < 30; i++) p(x + 2 + r(i, x) * 23, y + 2 + r(i, y) * 12, 3, 1, i % 2 ? '#c99a30' : '#ffe59a'); for (const bx of [7, 19]) p(x + bx, y + 1, 2, 15, '#a85a24'); };
    bale((COOP.x + 0.8) * N, (COOP.y + 3.9) * N);
    bale((PASTURE.x + 6.7) * N, (PASTURE.y + 1.2) * N);
    for (const [tx, ty] of [[PASTURE.x + 0.8, PASTURE.y + 6.6], [COOP.x + 3, COOP.y + 1.4], [STY.x + 5.6, STY.y + 1.3]]) {
      const x = tx * N | 0, y = ty * N | 0;
      p(x, y, 40, 13, '#3b2010'); p(x + 1, y + 1, 38, 11, '#a86a34'); p(x + 1, y + 1, 38, 2, '#d08c4c'); p(x + 4, y + 3, 32, 6, ty > PASTURE.y + 3 ? '#54a2d6' : '#e3b84a');
      for (let i = 0; i < 10; i++) p(x + 6 + r(i, 51) * 27, y + 4 + r(i, 52) * 4, 2, 1, ty > PASTURE.y + 3 ? '#b8e4fa' : '#fff0b0');
      for (const lx of [3, 33]) p(x + lx, y + 13, 4, 3, '#3b2010');
    }

    // restaurant floors, rug and walls, in whatever style has been chosen
    const kitchen = styleOf('kitchen', S.room.kitchen), dining = styleOf('floor', S.room.floor), wall = styleOf('wall', S.room.wall);
    for (let x = HOUSE.x; x < HOUSE.x + HOUSE.w; x++) for (let y = HOUSE.y; y < HOUSE.y + HOUSE.h; y++) floorTile(k, x * N, y * N, x, y, x <= HOUSE.x + 8 ? kitchen : dining);
    p((HOUSE.x + 9) * N - 2, (HOUSE.y + 1) * N, 4, (HOUSE.h - 2) * N, '#8a5428'); p((HOUSE.x + 9) * N - 1, (HOUSE.y + 1) * N, 1, (HOUSE.h - 2) * N, '#d08c4c');
    rug(k, (HOUSE.x + 11) * N + 6, (HOUSE.y + 3) * N + 12, 2 * N + 8, 9 * N, styleOf('rug', S.room.rug));
    const isWall = (x, y) => inRect(x, y, HOUSE) && (x === HOUSE.x || y === HOUSE.y || x === HOUSE.x + HOUSE.w - 1 || y === HOUSE.y + HOUSE.h - 1) && !DOORS.some(q => q[0] === x && q[1] === y);
    for (let x = HOUSE.x; x < HOUSE.x + HOUSE.w; x++) for (let y = HOUSE.y; y < HOUSE.y + HOUSE.h; y++) {
      if (!isWall(x, y)) continue;
      const X = x * N, Y = y * N;
      if (!isWall(x, y + 1)) wallFace(k, X, Y, x, wall); else wallSide(k, X, Y, isWall(x - 1, y), isWall(x + 1, y), wall);
      if (!isWall(x, y + 1) && inRect(x, y + 1, HOUSE)) { p(X, Y + N, N, 3, 'rgba(50,20,0,.26)'); p(X, Y + N + 3, N, 3, 'rgba(50,20,0,.12)'); }
      if (x === HOUSE.x && y > HOUSE.y && y < HOUSE.y + HOUSE.h - 1) p(X + N, Y, 5, N, 'rgba(50,20,0,.16)');
    }
    for (const x of [HOUSE.x + 2, HOUSE.x + 5.6]) window_(k, x * N | 0, HOUSE.y * N);
    // your cottage, open-topped like the restaurant, in its own floor and walls
    {
      const floor = styleOf('floor', S.home.floor), side = styleOf('wall', S.home.wall), C = COTTAGE;
      const edge = (x, y) => inRect(x, y, C) && (x === C.x || y === C.y || x === C.x + C.w - 1 || y === C.y + C.h - 1) && !DOORS.some(q => q[0] === x && q[1] === y);
      for (let x = C.x; x < C.x + C.w; x++) for (let y = C.y; y < C.y + C.h; y++) floorTile(k, x * N, y * N, x, y, floor);
      for (let x = C.x; x < C.x + C.w; x++) for (let y = C.y; y < C.y + C.h; y++) {
        if (!edge(x, y)) continue;
        const X = x * N, Y = y * N;
        if (!edge(x, y + 1)) wallFace(k, X, Y, x, side); else wallSide(k, X, Y, edge(x - 1, y), edge(x + 1, y), side);
        if (!edge(x, y + 1) && inRect(x, y + 1, C)) { p(X, Y + N, N, 3, 'rgba(50,20,0,.26)'); p(X, Y + N + 3, N, 3, 'rgba(50,20,0,.12)'); }
        if (x === C.x && y > C.y && y < C.y + C.h - 1) p(X + N, Y, 5, N, 'rgba(50,20,0,.16)');
      }
      for (const x of [C.x + 4, C.x + 5]) { const X = x * N, Y = C.y * N; p(X, Y + 3, N, 18, '#8a5428'); p(X, Y + 5, N, 14, '#c8844a'); p(X, Y + 5, N, 2, '#e0a564'); for (let i = 5; i < N; i += 7) p(X + i, Y + 7, 1, 12, '#a86a34'); }
      // a woven mat on the step
      const mx = (C.x + 4) * N + 8, my = C.y * N - 11, mw = 2 * N - 16; p(mx + 1, my + 9, mw, 2, 'rgba(50,20,0,.22)'); p(mx, my, mw, 9, '#8a6a34'); p(mx + 1, my + 1, mw - 2, 7, '#c9a864'); for (let i = 3; i < mw - 3; i += 2) p(mx + i, my + 2 + (i % 4 ? 1 : 0), 1, 4, '#b08c4a'); for (let j = 1; j < 9; j += 2) { p(mx - 2, my + j, 2, 1, '#c9a864'); p(mx + mw, my + j, 2, 1, '#c9a864'); }
    }
    for (const [x, y] of DOORS) {
      const X = x * N, Y = y * N;
      p(X, Y + 3, N, 18, '#8a5428'); p(X, Y + 5, N, 14, '#c8844a'); p(X, Y + 5, N, 2, '#e0a564'); for (let i = 5; i < N; i += 7) p(X + i, Y + 7, 1, 12, '#a86a34');
    }
    for (const [x, y] of [[HOUSE.x + 7, HOUSE.y + 1.02], [HOUSE.x + 13, HOUSE.y + 12.1]]) { const X = x * N + 5, Y = y * N | 0; p(X, Y, 2 * N - 10, 12, '#6a2a18'); p(X + 2, Y + 2, 2 * N - 14, 8, '#c4603a'); for (let i = 5; i < 2 * N - 16; i += 6) p(X + i, Y + 4, 3, 4, '#e8a05a'); }

    if (city) return City.edge(g, k);
    const wood = (img_, x, y, dim) => { g.drawImage(img_, x, y); if (dim) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(14,40,30,.3)'; g.fillRect(x, y, img_.width, img_.height); g.globalCompositeOperation = 'source-over'; } };
    if (peak) {   // crags along the top, pines down the west side and along the bottom
      Mountain.ridge(k);
      for (let y = 2; y < MH - 1; y++) wood(PINE, -30, y * N - 44, false);
      for (let x = 0; x < 47; x++) { wood(PINE, x * N - 28, H - 40, false); wood(PINE, x * N - 14, H - 26, false); }
      return;
    }
    // woods around the edge of the farm, two deep, and a few bushes; the river and the sea are left open
    const open = x => x > 40.6 && x < 44.4, EAST = 45;
    for (let x = 0; x <= MW; x++) if (!open(x)) wood(tree(alt, x + 1), x * N - 28, -52, false);
    for (let x = 0; x < MW; x++) if (!open(x + 0.5)) wood(tree(alt, x), x * N - 16, -40, false);
    for (let y = 1; y < MH - 1; y++) { wood(tree(alt, y), -30, y * N - 44, false); }
    for (let x = 0; x <= EAST; x++) wood(tree(alt, x + 2), x * N - 28, H - 40, false);
    for (let x = 0; x < EAST; x++) wood(tree(alt, x), x * N - 14, H - 26, false);
    for (const [x, y] of BUSHES) g.drawImage(bush, x * N, y * N + 4);
  }

  // ---- everything that is drawn fresh each frame ------------------------------
  function water(c, t) {
    // lapping foam along the bank
    for (let i = 0; i < shore.length; i++) {
      const [x, y] = shore[i], a = Math.sin(t * 2.2 + (x + y) * 0.07 + i);
      if (a < 0.2) continue;
      c.fillStyle = `rgba(232,250,255,${a * 0.75})`; c.fillRect(x * A, y * A, 6, 2);
    }
    // glints and widening rings
    for (let i = 0; i < 26; i++) {
      const phase = (t * 0.4 + seeded(i, 3)) % 1;
      const x = (POND.x + 0.5 + seeded(i, 1) * (POND.w - 1.2)) * T, y = (POND.y + 0.6 + seeded(i, 2) * (POND.h - 1.4)) * T;
      if (inRect(x / T, y / T, DOCK)) continue;
      const a = Math.sin(phase * Math.PI);
      c.fillStyle = `rgba(214,244,255,${a * 0.8})`;
      c.fillRect(snap(x + phase * 14), snap(y), 10, 2); c.fillRect(snap(x + phase * 14 + 3), snap(y - 3), 4, 2);
    }
    // fish shadows cruising, one of them leaping now and then
    for (let i = 0; i < 3; i++) {
      const a = t * (0.22 + i * 0.05) + i * 2.2;
      const x = (POND.x + POND.w / 2 + Math.cos(a) * 1.9) * T, y = (POND.y + 3 + i * (POND.h > 12 ? 4.3 : (POND.h - 5) / 2) + Math.sin(a * 2) * 0.8) * T;
      if (inRect(x / T, y / T, DOCK)) continue;
      const face = -Math.sin(a) > 0 ? 1 : -1;
      oval(c, x, y, 11, 4.5, 'rgba(14,50,86,.34)');
      c.fillStyle = 'rgba(14,50,86,.34)'; c.beginPath(); c.moveTo(x - face * 9, y); c.lineTo(x - face * 17, y - 5 + Math.sin(t * 9 + i) * 2); c.lineTo(x - face * 17, y + 5 + Math.sin(t * 9 + i) * 2); c.fill();
    }
    const cycle = (t % 6.5) / 0.9, n = Math.floor(t / 6.5);
    const jx = (POND.x + 1.5 + seeded(n, 5) * (POND.w - 3)) * T, jy = (POND.y + (POND.h > 12 ? 9 + seeded(n, 6) * 4.5 : 2 + seeded(n, 6) * (POND.h - 4))) * T;
    if (cycle < 1) {
      const up = Math.sin(cycle * Math.PI) * 30, turn = (cycle - 0.5) * 2.4;
      c.save(); c.translate(jx + (cycle - 0.5) * 36, jy - up); c.rotate(turn);
      oval(c, 0, 0, 10, 4.5, '#a8c4d8', '#1f3f5c', 2); c.fillStyle = '#7a9ab4'; c.beginPath(); c.moveTo(-9, 0); c.lineTo(-17, -6); c.lineTo(-17, 6); c.fill(); oval(c, 5, -1, 1.3, 1.3, '#12202e');
      c.restore();
    }
    if (cycle < 2) for (const [dx, at] of [[-18, 0], [18, 1]]) { const age = cycle - at; if (age >= 0 && age < 1) { c.strokeStyle = `rgba(230,250,255,${1 - age})`; c.lineWidth = 2; c.beginPath(); c.ellipse(jx + dx, jy, 6 + age * 20, 2.5 + age * 8, 0, 0, TAU); c.stroke(); } }
  }

  function plots(c, t) {
    for (let i = 0; i < MAX_PLOTS; i++) {
      const pos = plotPos(i), x = pos.x * T, y = pos.y * T, d = S.plots[i];
      if (i >= plotCount()) {   // ground not yet dug
        rect(c, x + 6, y + 6, T - 12, T - 12, 'rgba(90,60,20,.16)', 8, 'rgba(70,50,20,.32)', 2);
        continue;
      }
      put(c, d.water ? WET : DRY, x, y);
      if (!d.crop) continue;
      const stage = d.g >= 1 ? 3 : d.g < 0.2 ? 0 : d.g < 0.6 ? 1 : 2, img = CROP_SPRITES[d.crop][stage];
      const sway = Math.sin(t * 1.8 + i * 1.3 + x * 0.01) * (stage > 1 ? 2.4 : 1.2);
      // the roots stay put while the top leans with the breeze
      c.save(); c.translate(x, y - 14 + img.height * A); c.transform(1, 0, -sway / (img.height * A), 1, 0, 0); c.drawImage(img, 0, -img.height * A, img.width * A, img.height * A); c.restore();
      if (d.g >= 1) {   // a twinkle marks what is ready
        const k = (t * 0.9 + i * 0.37) % 1;
        if (k < 0.55) twinkle(c, x + 36 - (i % 3) * 10, y - 2 + (i % 2) * 8, Math.sin(k / 0.55 * Math.PI) * 8);
      } else {
        bar(c, x + 8, y + 40, 32, d.g, '#8be05f');
        if (!d.water) drop(c, x + 37, y + 2 + Math.sin(t * 4 + i) * 2.5);
      }
    }
  }
  function twinkle(c, x, y, r, col = '#fff6a8') {
    c.fillStyle = col; c.beginPath();
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, d = i % 2 ? r * 0.28 : r; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
    c.fill(); oval(c, x, y, r * 0.2, r * 0.2, '#ffffff');
  }
  function drop(c, x, y) {
    c.beginPath(); c.moveTo(x, y - 9); c.bezierCurveTo(x + 3, y - 4, x + 7, y, x + 6, y + 3); c.arc(x, y + 3, 6, 0, Math.PI); c.bezierCurveTo(x - 7, y, x - 3, y - 4, x, y - 9);
    c.fillStyle = '#6fc3f5'; c.fill(); c.strokeStyle = '#1f5a8c'; c.lineWidth = 2; c.stroke(); oval(c, x - 2.5, y + 1, 1.5, 2.5, '#e8f8ff');
  }

  // flat things on the floor, drawn before anything that stands up
  function stations(c, t) {
    const s = STATIONS;
    water(c, t);
    put(c, furniture.coopHouse, (COOP.x + 0.55) * T, (COOP.y + 0.25) * T);
    put(c, furniture.barn, (PASTURE.x + 0.45) * T, (PASTURE.y + 0.15) * T);
    put(c, furniture.door, s.coop.x * T - 2, s.coop.y * T - 6);
    put(c, furniture.door, s.pasture.x * T - 2, (s.pasture.y - 1) * T + 6);
    if (standing(s.goats)) put(c, furniture.door, s.goats.x * T - 2, (s.goats.y + 1) * T - 6);
    Shore.animate(c, t);
    for (const k of ['dock', 'river', 'pier']) if (standing(s[k])) put(c, furniture.sign, s[k].x * T - 2, (s[k].y + 0.4) * T);
    for (let i = 0; i < S.up.decor; i++) {
      const x = (HOUSE.x + 10 + i * 1.7) * T, y = (HOUSE.y + 0.4) * T;
      put(c, decor[i], x, y);
      if (i === 2) {   // the candle flickers
        const h = 9 + Math.sin(t * 13) * 2 + Math.sin(t * 7) * 1.5;
        oval(c, x + 14, y + 12 - h / 2, 11, 12, 'rgba(255,200,80,.18)'); oval(c, x + 14, y + 13 - h / 2, 3.5, h / 2 + 2, '#f08a24'); oval(c, x + 14, y + 15 - h / 2, 1.8, h / 3, '#ffe36b');
      }
      if (i === 3) for (let n = 0; n < 2; n++) {   // and the jukebox plays
        const k = (t * 0.45 + n * 0.5) % 1;
        c.globalAlpha = 1 - k; emoji(c, n ? '♫' : '♪', x + 8 + n * 36 + Math.sin(t * 3 + n) * 4, y + 6 - k * 34, 16); c.globalAlpha = 1;
      }
    }
  }

  // things with height: returned as [baseline, draw] so people can walk behind them
  function scenery(c, t, game) {
    const list = [...Shore.scenery(c, t), ...(inCity() ? City.scenery(c, t) : inMountain() ? Mountain.scenery(c, t) : [])], s = STATIONS;
    TREE_POS.forEach(([x, y], i) => list.push([(y + 0.9) * T, () => {
      if (game.nodes.tree[i] > S.t) { put(c, stump, x * T - 2, y * T); return; }
      const X = x * T - 32, Y = y * T - 94, sway = snap(Math.sin(t * 1.1 + i * 1.7) * 2.2);
      shadow(c, x * T + 24, y * T + 42, 78);
      if (i % 3 && !inMountain()) { put(c, OAK_TRUNK, X, Y); put(c, OAKS[i % OAKS.length], X + sway, Y + Math.abs(sway) / 2); }
      else put(c, PINE, X, Y);
    }]));
    ROCK_POS.forEach(([x, y], i) => list.push([(y + 0.8) * T, () => {
      if (game.nodes.rock[i] > S.t) { put(c, rubble, x * T - 2, y * T); return; }
      shadow(c, x * T + 24, y * T + 42, 56); put(c, rock, x * T - 6, y * T - 4);
      const k = (t * 0.5 + i * 0.29) % 1;
      if (k < 0.2) twinkle(c, x * T + 18 + (i % 3) * 6, y * T + 10, Math.sin(k * 5 * Math.PI) * 6, '#e8f4ff');
    }]));
    // centred on its footprint, with its bottom edge on the far side of it
    const stand = (key, img, lift = 0, extra) => list.push([(s[key].y + s[key].h - 0.2) * T, () => {
      const st = s[key];
      put(c, img, st.x * T + (st.w * T - img.width * A) / 2, (st.y + st.h) * T - img.height * A - lift); extra?.(st);
    }]);
    stand('fridge', furniture.fridge, 3);
    stand('chop', furniture.chop);
    stand('fish', furniture.fish);
    stand('butcher', furniture.butcher);
    stand('counter', furniture.counter);
    stand('pass', furniture.pass, 0, st => S.pass.slice(0, 5).forEach((plate, i) => { const x = st.x * T + 24, y = st.y * T + 54 + i * 36; plateAt(c, x, y); item(c, 'd:' + plate.id, x, y - 7, 11); }));
    stand('stove', furniture.stove, 0, st => cooktop(c, t, st));
    if (S.prestige) stand('takeaway', furniture.takeaway, 0, st => label(c, 'TAKEAWAY', (st.x + 0.5) * T, (st.y + 1) * T + 6, 9));
    stand('bank', furniture.bank, 0, st => {
      const x = (st.x + st.w / 2) * T, y = (st.y + st.h) * T - 122;
      rect(c, x - 2, y - 24, 4, 32, '#4a2f1d');
      c.beginPath(); c.moveTo(x + 2, y - 23);
      for (let i = 0; i <= 26; i += 2) c.lineTo(x + 2 + i, y - 23 + Math.sin(t * 6 - i * 0.28) * i * 0.11);
      for (let i = 26; i >= 0; i -= 2) c.lineTo(x + 2 + i, y - 9 + Math.sin(t * 6 - i * 0.28) * i * 0.11);
      c.closePath(); c.fillStyle = '#4d9a3a'; c.fill(); c.strokeStyle = '#1f4a18'; c.lineWidth = 2; c.stroke(); oval(c, x + 14, y - 16 + Math.sin(t * 6 - 3.4) * 1.3, 4, 4, '#ffd23f');
      label(c, 'BANK', x, (st.y + st.h) * T + 12, 11);
    });
    stand('market', furniture.market, 0, st => label(c, 'MARKET', (st.x + 1) * T, st.y * T + 66, 11));
    for (const key of ['harvester', 'sawmill', 'crusher']) {
      const st = s[key], lv = S.up[key];
      if (!lv) { list.push([st.y * T, () => put(c, furniture.lot, st.x * T + (st.w * T - 96) / 2, st.y * T + (st.h * T - 96) / 2)]); continue; }
      const shake = key === 'sawmill' ? 0 : ((t * 8 | 0) % 2) * A;
      stand(key, furniture[key], 3 + shake, () => { machine(c, t, key, st, lv); label(c, 'Lv ' + lv, (st.x + st.w / 2) * T, (st.y + st.h) * T - 4, 10); });
    }
    TABLE_POS.forEach(([x, y], i) => {
      const px = x * T + 24, py = y * T + 24;
      if (i >= tableCount()) return;
      list.push([(y + 0.75) * T, () => {
        shadow(c, px, py + 28, 84);
        put(c, TABLES[S.up.decor > 1 ? 1 : 0], px - 44, py - 34);
        if (S.up.decor > 0) put(c, flower, px - 14, py - 42);
        const g = game.guests.find(g => g.table === i);
        if (g && g.state === 'eating') { plateAt(c, px + 3, py - 6); item(c, 'd:' + g.order, px + 3, py - 13, 11); puffs(c, t, px + 3, py - 22, i, '255,255,255', 0.5); }
      }]);
    });
    return list;
  }
  // wisps rising from anything hot
  function puffs(c, t, x, y, seed, colour = '255,255,255', strength = 0.6) {
    for (let n = 0; n < 3; n++) {
      const k = (t * 0.55 + n / 3 + seed * 0.21) % 1;
      oval(c, x + Math.sin(k * 7 + n * 2 + seed) * 5, y - k * 30, 3 + k * 6, 3 + k * 6, `rgba(${colour},${(1 - k) * strength * Math.min(1, k * 5)})`);
    }
  }
  function cooktop(c, t, st) {
    const left = st.x * T + (st.w * T - furniture.stove.width * A) / 2, top = (st.y + st.h) * T - furniture.stove.height * A;
    for (let i = 0; i < 4; i++) {
      const x = left + (10 + i * 18) * A, y = top + 19, b = S.burners[i];
      if (i >= burnerCount()) { oval(c, x, y, 16, 13, 'rgba(120,124,136,.9)', '#4a4d58', 2); rect(c, x - 9, y - 1.5, 18, 3, '#6a6e7c', 1.5); continue; }
      if (!b) continue;
      const burnt = b.p > 1.35;
      for (let n = 0; n < 7; n++) {   // a ring of flame under the pan
        const a = n / 7 * TAU + 0.4, h = 6 + Math.sin(t * 17 + n * 2.3 + i) * 2.5, fx = x + Math.cos(a) * 14, fy = y + Math.sin(a) * 9 + 2;
        oval(c, fx, fy - h / 2, 3.2, h, '#3f8ad8'); oval(c, fx, fy - h / 2 + 2, 1.6, h * 0.55, '#bfe4ff');
      }
      rect(c, x + 12, y - 5, 15, 5, '#2b2e38', 2);
      oval(c, x, y - 1, 16, 10, '#4a4e5c', '#181a20', 2); oval(c, x, y - 3, 13, 7, burnt ? '#1c1410' : '#2b2e38');
      item(c, (b.prep ? '' : 'd:') + b.id, x, y - 7, 11);
      puffs(c, t, x, y - 14, i, burnt ? '40,34,30' : '255,255,255', burnt ? 0.8 : b.p >= 0.9 ? 0.7 : 0.4);
      bar(c, x - 16, y - 34, 32, b.p, b.p > 1.3 ? '#e0432c' : b.p >= 0.9 ? '#7ddc5a' : '#ffd23f');
    }
  }
  function machine(c, t, key, st, lv) {
    const x = st.x * T + st.w * T / 2, y = (st.y + st.h) * T;
    const wheel = (wx, wy, r, speed) => {
      oval(c, wx, wy, r, r, '#2b2e38', '#14151a', 2); oval(c, wx, wy, r * 0.55, r * 0.55, '#8a90a0'); oval(c, wx, wy, r * 0.22, r * 0.22, '#f0c02c');
      for (let n = 0; n < 4; n++) { const a = t * speed + n * TAU / 4; rect(c, wx + Math.cos(a) * r * 0.78 - 1.5, wy + Math.sin(a) * r * 0.78 - 1.5, 3, 3, '#6f747f'); c.strokeStyle = '#2b2e38'; c.lineWidth = 2; c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx + Math.cos(a) * r * 0.5, wy + Math.sin(a) * r * 0.5); c.stroke(); }
    };
    if (key === 'harvester') { wheel(x - 24, y - 18, 13, 3 * lv); wheel(x + 12, y - 22, 17, 2.3 * lv); puffs(c, t, x - 30, y - 80, 1, '90,94,104', 0.55); }
    else if (key === 'sawmill') {
      const bx = x + 8, by = y - 44, spin = t * 9 * lv;
      c.beginPath();
      for (let n = 0; n < 28; n++) { const a = spin + n / 28 * TAU, r = n % 2 ? 17 : 22; c.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r); }
      c.closePath(); c.fillStyle = '#d4dae4'; c.fill(); c.strokeStyle = '#4a4e5c'; c.lineWidth = 2; c.stroke();
      oval(c, bx, by, 11, 11, '#aab2c0'); oval(c, bx, by, 4, 4, '#565a68');
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2.5; c.beginPath(); c.arc(bx, by, 14, -2.6, -1.4); c.stroke();
      for (let n = 0; n < 5; n++) { const k = (t * 1.8 + n / 5) % 1; rect(c, bx - 20 - k * 16 + n, by + 4 + k * k * 30, 3, 3, `rgba(240,200,130,${1 - k})`); }
    } else {
      const pound = Math.abs(Math.sin(t * 2.6 * lv)) * 10;
      rect(c, x - 3, y - 60, 6, 8 + pound, '#c9ced8', 1, '#4a4e5c', 1.5); rect(c, x - 11, y - 52 + pound, 22, 9, '#f0c02c', 2, '#6a5010', 2);
      if (pound < 2.5) puffs(c, t * 3, x, y - 34, 3, '200,198,214', 0.6);
    }
  }

  // little gold stars twinkling round someone special
  function sparkle(c, x, y, t) {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + t * 0.9, k = (t * 1.4 + i * 0.37) % 1;
      if (k > 0.7) continue;
      twinkle(c, x + Math.cos(a) * 32, y - 26 + Math.sin(a) * 34, Math.sin(k / 0.7 * Math.PI) * 8, '#ffd21f');
    }
  }

  // a speech bubble holding a dish or a sign of what is wanted
  function bubble(c, x, y, key, p, paper = '#fff3d6') {
    y += Math.sin(performance.now() / 320 + x * 0.05) * 2;
    rect(c, x - 24, y - 41, 48, 46, 'rgba(30,12,4,.25)', 15);
    c.beginPath(); c.roundRect(x - 25, y - 46, 50, 46, 15); c.fillStyle = paper; c.fill(); c.strokeStyle = '#4a2410'; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.moveTo(x - 7, y - 1); c.lineTo(x, y + 8); c.lineTo(x + 7, y - 1); c.fill(); c.stroke();
    rect(c, x - 6, y - 4, 12, 4, paper);
    rect(c, x - 18, y - 42, 30, 5, 'rgba(255,255,255,.65)', 3);
    Dish.draw(c, key, x, y - 23, 36);
    if (p != null) bar(c, x - 22, y + 11, 44, p, p > 0.55 ? '#5cbf4a' : p > 0.28 ? '#e9a825' : '#e0432c');
  }

  // ---- the light through the day, with lamps coming on in the evening --------
  const dim = canvas(1, 1);
  const shade = (() => {   // the shadow of one passing cloud
    const cv = canvas(128, 80), g = cv.getContext('2d');
    for (const [x, y, r] of [[40, 44, 30], [68, 34, 32], [94, 46, 26], [60, 52, 26]]) {
      const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, 'rgba(10,30,60,.55)'); f.addColorStop(1, 'rgba(10,30,60,0)');
      g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return cv;
  })();
  function light(c, width, height, tod, view) {
    const now = performance.now() / 1000;
    const screen = (x, y) => [(x * T - view.camX) * view.zoom, (y * T - view.camY) * view.zoom];
    const sun = clamp((0.7 - tod) / 0.1, 0, 1);
    if (sun) {
      c.globalAlpha = 0.2 * sun;
      for (let i = 0; i < 4; i++) {
        const wx = (seeded(i, 8) * MW + now * (0.28 + i * 0.03)) % (MW + 22) - 14, wy = seeded(i, 9) * (MH - 6), [sx, sy] = screen(wx, wy);
        c.drawImage(shade, sx, sy, 11 * T * view.zoom, 7 * T * view.zoom);
      }
      c.globalAlpha = 1;
    }
    const mix_ = (a, b, k) => a.map((v, i) => v + (b[i] - v) * clamp(k, 0, 1));
    const morning = [255, 190, 140, 0.14], noon = [255, 240, 200, 0], dusk = [255, 130, 60, 0.22], night = [22, 28, 100, 0.56];
    const col = tod < 0.15 ? mix_(morning, noon, tod / 0.15) : tod < 0.55 ? noon : tod < 0.75 ? mix_(noon, dusk, (tod - 0.55) / 0.2) : tod < 0.9 ? mix_(dusk, night, (tod - 0.75) / 0.15) : night;
    if (col[3] <= 0.005) return;
    const lamp = clamp((tod - 0.68) / 0.15, 0, 1);
    const outdoor = inMountain() ? Mountain.lamps
      : [[STATIONS.market.x + 0.8, STATIONS.market.y, 2.4], [48.5, 15.3, 2.4], [40.5, 4.3, 2.2], ...(inCity() ? City.lamps : []), [18.5, 10.4, 2.6], [15.5, 7, 2.4], [34.5, 10.5, 2.4], [24.5, 5, 2.4]];
    const lamps = !lamp ? [] : [...outdoor, ...[[4, 4, 4.2], [4, 10, 4.2], [12.5, 4, 4.2], [12.5, 10, 4.2], [2.6, 0.6, 2], [6.2, 0.6, 2]].map(([x, y, r]) => [HOUSE.x + x, HOUSE.y + y, r]), [16, 32, 3.4], [20, 32, 3.4]];
    // darkness on a small sheet of its own, with holes cut for every lamp
    const w = Math.ceil(width / 2), h = Math.ceil(height / 2);
    if (dim.width !== w || dim.height !== h) { dim.width = w; dim.height = h; }
    const d = dim.getContext('2d');
    d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, w, h);
    d.fillStyle = `rgba(${col[0] | 0},${col[1] | 0},${col[2] | 0},${col[3]})`; d.fillRect(0, 0, w, h);
    d.globalCompositeOperation = 'destination-out';
    for (const [x, y, r] of lamps) {
      const [sx, sy] = screen(x, y), sr = r * T * view.zoom / 2;
      const g = d.createRadialGradient(sx / 2, sy / 2, 0, sx / 2, sy / 2, sr);
      g.addColorStop(0, `rgba(0,0,0,${0.85 * lamp})`); g.addColorStop(0.5, `rgba(0,0,0,${0.5 * lamp})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = g; d.fillRect(sx / 2 - sr, sy / 2 - sr, sr * 2, sr * 2);
    }
    c.drawImage(dim, 0, 0, w * 2, h * 2);
    if (!lamp) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    lamps.forEach(([x, y, r], i) => {
      const [sx, sy] = screen(x, y), sr = r * T * view.zoom * (0.75 + Math.sin(now * 5 + i * 2.4) * 0.015);
      const g = c.createRadialGradient(sx, sy, 0, sx, sy, sr); g.addColorStop(0, `rgba(255,176,70,${0.17 * lamp})`); g.addColorStop(1, 'rgba(255,170,70,0)');
      c.fillStyle = g; c.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    });
    c.restore();
  }

  return {
    layered, rect, oval, emoji, label, bar, room, bubble, sparkle, twinkle, shadow, paintGround, stations, scenery, plots, light, item,
    seeded, person: People.person, chef: People.chef, chicken: People.chicken, cow: People.cow, pig: People.pig, goat: People.goat,
    get ground() { return ground; }
  };
})();
