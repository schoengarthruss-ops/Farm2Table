'use strict';
// The close-up scenery for mini-games and cooking: painted backdrops, hand tools and little reward shapes.
// Everything is drawn on a 720x440 stage, smooth and at full resolution.
const Stage = (() => {
  const W = 720, H = 440, TAU = Math.PI * 2;
  const noise = (a, b) => Pix.noise(a, b);
  const cache = new Map();
  // paint something that never moves once, at double size, and reuse it
  function still(c, key, paint) {
    let cv = cache.get(key);
    if (!cv) { cv = Pix.canvas(W * 2, H * 2); const g = cv.getContext('2d'); g.scale(2, 2); paint(g); cache.set(key, cv); }
    const smooth = c.imageSmoothingEnabled; c.imageSmoothingEnabled = true; c.drawImage(cv, 0, 0, W, H); c.imageSmoothingEnabled = smooth;
  }
  const box = (c, x, y, w, h, fill, r = 0, edge, lw = 3) => {
    c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.stroke(); }
  };
  const oval = (c, x, y, rx, ry, fill, edge, lw = 3, tilt = 0) => {
    c.beginPath(); c.ellipse(x, y, rx, ry, tilt, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.stroke(); }
  };
  const grad = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((col, i) => g.addColorStop(i / (stops.length - 1), col)); return g; };
  const shape = (c, pts, fill, edge, lw = 4) => {
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); } if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
  };
  function grain(c, x, y, w, h, col, n, seed) {
    c.strokeStyle = col; c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const gy = y + 6 + noise(i, seed) * (h - 12), gx = x + noise(seed, i) * w * 0.7, len = 40 + noise(i, i + seed) * w * 0.3;
      c.lineWidth = 0.8 + noise(i + 3, seed) * 1.8;
      c.beginPath(); c.moveTo(gx, gy); c.bezierCurveTo(gx + len * 0.3, gy - 5, gx + len * 0.6, gy + 5, Math.min(x + w - 6, gx + len), gy); c.stroke();
    }
  }

  // ---- the chopping board, on a stone counter ------------------------------
  function board(c, wet) {
    still(c, wet ? 'slab' : 'board', g => {
      box(g, 0, 0, W, H, grad(g, 0, H, wet ? ['#6d8496', '#4d6274'] : ['#8b92a0', '#666c7c']));
      for (let i = 0; i < 700; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.13)' : 'rgba(20,20,40,.14)'; g.fillRect(noise(i, 1) * W, noise(1, i) * H, 2 + noise(i, i) * 3, 2); }
      // a checked tea towel peeking out underneath
      g.save(); g.translate(640, 372); g.rotate(-0.22);
      box(g, -60, -34, 150, 120, '#e8e0d0', 8);
      for (let i = 0; i < 6; i++) { box(g, -60 + i * 26, -34, 12, 120, 'rgba(200,60,50,.55)'); box(g, -60, -34 + i * 22, 150, 9, 'rgba(200,60,50,.45)'); }
      g.restore();
      box(g, 40, 40, W - 68, H - 60, 'rgba(20,10,20,.35)', 28);
      const [hi, mid, lo, edge] = wet ? ['#e9f2f6', '#c6dae4', '#a7c0cd', '#6f8a9a'] : ['#f0c184', '#dba364', '#c4874a', '#86532a'];
      box(g, 30, 26, W - 68, H - 60, lo, 28, edge, 5);
      box(g, 30, 26, W - 68, H - 70, grad(g, 26, H - 44, [hi, mid]), 28);
      if (!wet) {
        for (let i = 1; i < 5; i++) { g.fillStyle = 'rgba(120,70,30,.28)'; g.fillRect(36, 26 + i * 70, W - 80, 2); g.fillStyle = 'rgba(255,230,190,.45)'; g.fillRect(36, 28 + i * 70, W - 80, 1.5); }
        grain(g, 36, 32, W - 82, H - 80, 'rgba(125,75,32,.28)', 90, 5);
        for (let i = 0; i < 22; i++) { const x = 120 + noise(i, 9) * 480, y = 110 + noise(9, i) * 230; g.strokeStyle = 'rgba(110,65,28,.3)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + noise(i, 2) * 26, y - 5 + noise(2, i) * 10); g.stroke(); }
      } else grain(g, 36, 32, W - 82, H - 80, 'rgba(90,130,150,.22)', 40, 7);
      box(g, 52, 46, W - 112, H - 108, null, 20, 'rgba(90,50,20,.22)', 7);
      box(g, 52, 49, W - 112, H - 108, null, 20, 'rgba(255,240,215,.4)', 2);
      oval(g, 76, 72, 11, 11, edge); oval(g, 76, 74, 8, 8, wet ? '#4d6274' : '#666c7c');
    });
  }

  // ---- the kitchen behind the cooking steps --------------------------------
  function kitchen(c, t = 0) {
    still(c, 'kitchen', g => {
      box(g, 0, 0, W, 148, grad(g, 0, 148, ['#fdf0cf', '#f2dcae']));
      for (let y = 0; y < 144; y += 36) for (let x = -((y / 36) % 2) * 30; x < W; x += 60) { box(g, x + 2, y + 2, 56, 32, noise(x, y) > 0.8 ? 'rgba(214,140,90,.3)' : 'rgba(255,255,255,.34)', 5); g.fillStyle = 'rgba(160,120,70,.16)'; g.fillRect(x + 4, y + 32, 52, 2); }
      // a window onto the farm
      box(g, 262, 10, 196, 116, '#8c5226', 10, '#4c2a12', 4);
      box(g, 272, 20, 176, 96, grad(g, 20, 116, ['#8fd0f2', '#d8f2ff']), 4);
      g.save(); g.beginPath(); g.rect(272, 20, 176, 96); g.clip();
      oval(g, 320, 130, 90, 46, '#7cbf55'); oval(g, 430, 136, 100, 52, '#66ab46');
      for (const [x, y, r] of [[300, 92, 13], [318, 98, 10], [416, 90, 15]]) { box(g, x - 2, y, 4, 14, '#6b3d22'); oval(g, x, y - 4, r, r, '#3f8a30'); }
      g.restore();
      box(g, 357, 20, 6, 96, '#8c5226'); box(g, 272, 66, 176, 5, '#8c5226'); box(g, 254, 122, 212, 12, '#b2733c', 4, '#4c2a12', 3);
      // shelf of jars, and pans on a rail
      box(g, 34, 92, 180, 10, '#b2733c', 3, '#4c2a12', 2.5);
      [['#e8604c', 56], ['#f2c14e', 96], ['#7cbf55', 136], ['#b98adf', 176]].forEach(([col, x], i) => {
        box(g, x - 15, 56 - (i % 2) * 6, 30, 36 + (i % 2) * 6, 'rgba(225,242,250,.85)', 7, '#6c8290', 2);
        box(g, x - 12, 68, 24, 21, col, 5); box(g, x - 13, 50 - (i % 2) * 6, 26, 8, '#c4532f', 3, '#6e2410', 2);
        box(g, x - 9, 72, 5, 12, 'rgba(255,255,255,.45)', 2);
      });
      box(g, 494, 30, 118, 6, '#565f6a', 3);
      Tools.rack(g);
      // the counter
      box(g, 0, 144, W, 296, grad(g, 144, 440, ['#d2975a', '#a96c34']));
      for (let y = 196; y < 440; y += 62) { g.fillStyle = 'rgba(90,45,10,.3)'; g.fillRect(0, y, W, 2.5); g.fillStyle = 'rgba(255,220,170,.3)'; g.fillRect(0, y + 3, W, 1.5); }
      grain(g, 0, 160, W, 270, 'rgba(100,55,20,.24)', 90, 11);
      box(g, 0, 144, W, 16, '#f0c184'); box(g, 0, 160, W, 6, 'rgba(60,30,8,.35)');
    });
    // sun through the window
    c.save(); c.globalAlpha = 0.09 + Math.sin(t * 1.3) * 0.02;
    shape(c, [[272, 120], [448, 120], [560, 440], [300, 440]], '#fff4bc'); c.restore();
  }

  // ---- outdoors --------------------------------------------------------------
  function cloud(c, x, y, s) {
    c.fillStyle = 'rgba(255,255,255,.92)';
    for (const [dx, dy, r] of [[0, 0, 24], [28, -10, 30], [62, -2, 23], [34, 8, 26]]) { c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); c.fill(); }
  }
  function pine(c, x, y, s, col) {
    box(c, x - 3 * s, y - 8 * s, 6 * s, 14 * s, '#6b4226');
    for (let i = 0; i < 3; i++) shape(c, [[x - (22 - i * 5) * s, y - (4 + i * 15) * s], [x, y - (32 + i * 15) * s], [x + (22 - i * 5) * s, y - (4 + i * 15) * s]], col);
  }
  // sky, drifting clouds and two ranges of hills, with the ground starting at `ground`
  function outdoors(c, t, ground, quarry) {
    still(c, `sky${ground}${quarry ? 'q' : ''}`, g => {
      box(g, 0, 0, W, ground + 4, grad(g, 0, ground, ['#6fbdf0', '#bfe8fb', '#f6f3d2']));
      const sun = g.createRadialGradient(620, 64, 8, 620, 64, 74); sun.addColorStop(0, '#fffbe0'); sun.addColorStop(0.35, '#ffe57a'); sun.addColorStop(1, 'rgba(255,229,122,0)');
      oval(g, 620, 64, 74, 74, sun);
      const hills = (base, high, col, seed) => {
        g.beginPath(); g.moveTo(0, ground);
        for (let x = 0; x <= W; x += 20) g.lineTo(x, base - Math.sin(x / 110 + seed) * high - Math.sin(x / 47 + seed * 2) * high * 0.3);
        g.lineTo(W, ground + 4); g.lineTo(0, ground + 4); g.fillStyle = col; g.fill();
      };
      if (quarry) {
        shape(g, [[0, ground], [0, ground - 150], [70, ground - 176], [130, ground - 120], [215, ground - 190], [300, ground - 130], [380, ground - 100], [470, ground - 178], [560, ground - 140], [640, ground - 196], [W, ground - 150], [W, ground]], '#a8a4b8');
        for (let i = 0; i < 34; i++) { const x = noise(i, 4) * W, y = ground - 20 - noise(4, i) * 110; shape(g, [[x, y], [x + 34, y - 6], [x + 44, y + 16], [x + 8, y + 20]], i % 2 ? 'rgba(255,255,255,.18)' : 'rgba(50,40,80,.14)'); }
      } else {
        hills(ground - 62, 24, '#a8d8a0', 1); hills(ground - 26, 18, '#7cbf72', 4);
        for (let i = 0; i < 24; i++) pine(g, i * 31 + noise(i, 6) * 14, ground - 2 + noise(6, i) * 6, 0.55 + noise(i, i) * 0.45, i % 2 ? '#3f8a52' : '#35784a');
      }
    });
    for (let i = 0; i < 3; i++) cloud(c, (i * 290 + t * (9 + i * 3)) % (W + 160) - 110, 50 + i * 34, 0.75 - i * 0.12);
  }
  // ---- up the mountain ------------------------------------------------------------------
  // two ranges of peaks with snow on them, standing on `base`
  function peaks(g, base) {
    for (const [col, snow, high, step, off] of [['#9fb2d4', '#f4f9ff', 118, 150, 0], ['#7488ac', '#e4eefc', 76, 118, 62]]) {
      for (let x = -40 + off, i = 0; x < W + 60; x += step, i++) {
        const h = high * (0.7 + noise(i, off + 3) * 0.5), w = step * 0.82;
        shape(g, [[x - w, base], [x, base - h], [x + w, base]], col);
        shape(g, [[x, base - h], [x + w * 0.3, base - h * 0.7], [x + w * 0.12, base - h * 0.76], [x - w * 0.04, base - h * 0.64], [x - w * 0.16, base - h * 0.76], [x - w * 0.3, base - h * 0.7]], snow);
      }
    }
  }
  // the lip of a pool or stream high up: crags, a fall coming through them, and pines
  function highBank(g, water) {
    peaks(g, HORIZON - 6);
    const crag = (x, y, rx, ry, k) => { const pts = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * Math.PI * 2, d = 0.78 + noise(i, k) * 0.36; return [x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d]; }); shape(g, pts, ['#8a8494', '#958fa2', '#7c768a'][k % 3], '#55506a', 2); oval(g, x - rx * 0.25, y - ry * 0.4, rx * 0.4, ry * 0.22, 'rgba(255,255,255,.3)'); };
    for (let i = 0; i < 26; i++) { const x = (water === 'pond' ? 330 + noise(i, 31) * 330 : 420 + noise(i, 31) * 160), y = HORIZON - 14 - noise(31, i) * (water === 'pond' ? 66 : 44) * (1 - Math.abs(x - 497) / 260); crag(x, y, 26 + noise(i, 32) * 22, 18 + noise(32, i) * 14, i); }
    box(g, 472, HORIZON - 96, 50, 98, '#8a879a'); shape(g, [[480, HORIZON - 98], [514, HORIZON - 98], [524, HORIZON], [470, HORIZON]], '#dff4fc');
    for (let i = 0; i < 40; i++) { const x = i * 19 + noise(i, 6) * 10; if (x > (water === 'pond' ? 300 : 430) && x < (water === 'pond' ? 690 : 566)) continue; pine(g, x, HORIZON - 2 + noise(6, i) * 5, 0.7 + noise(i, i) * 0.8, ['#2f6450', '#3a7a5c', '#27523f'][i % 3]); }
    for (const [x, y, r] of [[456, 164, 17], [538, 162, 19], [434, 170, 11], [566, 170, 10], [360, 168, 14], [640, 166, 16]]) { oval(g, x, y, r, r * 0.7, '#8f8da0', '#5a586c', 2); oval(g, x - r * 0.2, y - r * 0.45, r * 0.6, r * 0.2, '#eef4fa'); }
  }
  // inside the cave: walls, props, crystals and a lamp, then a floor of grit
  function cave(c, t, ground) {
    still(c, `cave${ground}`, g => {
      box(g, 0, 0, W, ground + 4, grad(g, 0, ground, ['#221c30', '#3a3248', '#4c4258']));
      for (let i = 0; i < 70; i++) { const x = noise(i, 41) * W, y = noise(41, i) * ground, r = 18 + noise(i, 42) * 30; shape(g, [[x - r, y], [x - r * 0.3, y - r * 0.7], [x + r * 0.8, y - r * 0.4], [x + r, y + r * 0.3], [x, y + r * 0.6]], i % 2 ? 'rgba(150,136,180,.2)' : 'rgba(12,6,24,.26)'); }
      for (let x = 0; x < W + 40; x += 52) shape(g, [[x - 34, 0], [x + 30, 0], [x + noise(x, 3) * 14 - 6, 24 + noise(3, x) * 46]], '#2b2438');
      for (const x of [58, 634]) { box(g, x, 34, 28, ground - 30, '#6b4226', 3, '#2a1608', 3); box(g, x + 4, 38, 7, ground - 38, '#9a6a3a'); }
      box(g, 40, 26, W - 80, 24, '#7a4a24', 4, '#2a1608', 3); box(g, 44, 30, W - 88, 7, '#a8743c');
      for (const [x, y, s, col] of [[118, ground - 16, 1.3, '#5cd4e8'], [592, ground - 22, 1.1, '#b98cf0'], [176, 132, 0.6, '#b98cf0'], [560, 118, 0.7, '#5cd4e8']]) {
        oval(g, x, y, 46 * s, 20 * s, 'rgba(120,220,255,.14)');
        for (const [dx, h, w] of [[-16, 34, 9], [0, 58, 11], [17, 42, 9]]) { shape(g, [[x + (dx - w) * s, y + 8 * s], [x + (dx - w * 0.7) * s, y - (h - 14) * s], [x + dx * s, y - h * s], [x + (dx + w) * s, y + 8 * s]], col, '#2c5a70', 2); shape(g, [[x + (dx - 3) * s, y - (h - 12) * s], [x + dx * s, y - h * s], [x + dx * s, y]], 'rgba(255,255,255,.45)'); }
      }
      box(g, 0, ground, W, H - ground, grad(g, ground, H, ['#8a7866', '#4c4038']));
      for (let i = 0; i < 160; i++) { const x = noise(i, 3) * W, y = ground + 8 + noise(3, i) * (H - ground - 12); oval(g, x, y, 3 + noise(i, 8) * 7, 2 + noise(8, i) * 3, i % 2 ? '#a8947e' : '#58493c'); }
    });
    // the lamp's glow breathes a little, and the crystals wink
    const flame = 0.2 + Math.sin(t * 5.1) * 0.02, lamp = c.createRadialGradient(650, 112, 6, 650, 112, 190);
    lamp.addColorStop(0, `rgba(255,214,120,${flame + 0.28})`); lamp.addColorStop(1, 'rgba(255,214,120,0)'); oval(c, 650, 112, 190, 190, lamp);
    box(c, 640, 92, 18, 28, '#3f434f', 4, '#1c1a20', 2); box(c, 644, 98, 10, 17, '#ffe08a', 2);
    for (const [i, [x, y]] of [[118, ground - 88], [592, ground - 80], [176, 96], [560, 80]].entries()) { const k = (t * 0.5 + i * 0.29) % 1; if (k < 0.3) { const r = Math.sin(k / 0.3 * Math.PI) * 10; box(c, x - r, y - 1.5, r * 2, 3, '#eaffff', 1); box(c, x - 1.5, y - r, 3, r * 2, '#eaffff', 1); } }
  }
  // the sky over the pine grove
  function alps(c, t, ground) {
    still(c, `alps${ground}`, g => {
      box(g, 0, 0, W, ground + 4, grad(g, 0, ground, ['#5aa4e4', '#b4dcf6', '#eef6f8']));
      peaks(g, ground - 40);
      box(g, 0, ground - 44, W, 48, '#4f7e5c');
      for (let i = 0; i < 46; i++) pine(g, i * 16.6 + noise(i, 6) * 10, ground - 4 + noise(6, i) * 6, 0.6 + noise(i, i) * 0.7, ['#2f6450', '#3a7a5c', '#27523f'][i % 3]);
    });
    for (let i = 0; i < 3; i++) cloud(c, (i * 290 + t * (9 + i * 3)) % (W + 160) - 110, 40 + i * 30, 0.7 - i * 0.12);
  }

  // the view from each fishing spot, on the farm, in town or up high: a painted far bank, then moving water from y = 170 down
  const HORIZON = 170;
  function farBank(g, water, city, high) {
    const sky = city ? ['#7db4dc', '#c4e2f0', '#f8ecd0'] : high ? ['#5aa4e4', '#b4dcf6', '#eef6f8'] : ['#6fbdf0', '#bfe8fb', '#f6f3d2'];
    box(g, 0, 0, W, HORIZON + 4, grad(g, 0, HORIZON, sky));
    const sun = g.createRadialGradient(620, 58, 8, 620, 58, 70); sun.addColorStop(0, '#fffbe0'); sun.addColorStop(0.35, '#ffe57a'); sun.addColorStop(1, 'rgba(255,229,122,0)'); oval(g, 620, 58, 70, 70, sun);
    const towers = (base, col, lights, k) => { for (let x = -10, i = 0; x < W; i++) { const w = 34 + noise(i, k) * 40, h = 40 + noise(k, i) * 78; box(g, x, base - h, w, h + 6, col); if (lights) for (let a = 6; a < w - 8; a += 11) for (let b = 8; b < h - 6; b += 13) box(g, x + a, base - h + b, 5, 7, noise(a + i, b) > 0.55 ? '#ffe9a0' : 'rgba(255,255,255,.3)'); x += w + noise(i, i + k) * 14; } };
    if (high) { highBank(g, water); return; }
    if (city && water !== 'river') { towers(HORIZON - 6, 'rgba(150,176,204,.75)', false, 3); if (water === 'pond') towers(HORIZON, '#8a9cb8', true, 8); }
    if (water === 'pond' && city) {   // the park: round trees, a hedge and a path
      for (let i = 0; i < 13; i++) { const x = i * 60 + noise(i, 6) * 20; box(g, x - 4, HORIZON - 34, 8, 34, '#6b4226'); for (const [dx, dy, r] of [[-14, -40, 18], [14, -42, 18], [0, -56, 21]]) oval(g, x + dx, HORIZON + dy, r, r * 0.86, i % 2 ? '#4a9440' : '#5aa84a'); oval(g, x - 6, HORIZON - 62, 9, 6, 'rgba(255,255,220,.25)'); }
      box(g, 0, HORIZON - 14, W, 18, '#3f8636'); for (let i = 0; i < 90; i++) oval(g, noise(i, 1) * W, HORIZON - 12 + noise(1, i) * 8, 4, 3, i % 2 ? '#63ac48' : '#347a2e');
    } else if (water === 'river' && city) {   // tall brick houses along the canal
      for (let x = -8, i = 0; x < W; i++) {
        const w = 74 + noise(i, 5) * 34, h = 118 + noise(5, i) * 40, col = ['#a8583c', '#d8b078', '#7f8fa8', '#c47a58', '#8c5a6c'][i % 5], y = HORIZON - 14 - h;
        box(g, x, y, w - 2, h + 2, col, 0, '#4a3630', 2); shape(g, [[x - 2, y], [x + w / 2 - 14, y - 22], [x + w / 2 + 12, y - 22], [x + w, y]], '#5a4a4c', '#3a2c30', 2);
        for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const wx = x + 9 + a * (w - 20) / 3, wy = y + 12 + b * 36; box(g, wx, wy, 14, 21, noise(i + a, b) > 0.6 ? '#ffe49a' : '#a8d4e8', 1, '#f4eedd', 3); }
        x += w;
      }
      box(g, 0, HORIZON - 14, W, 20, '#8d8f98'); for (let x = 0; x < W; x += 34) { box(g, x, HORIZON - 14, 2, 18, '#6a6c76'); box(g, x + 12, HORIZON - 34, 3, 22, '#2f333e'); } box(g, 0, HORIZON - 34, W, 3, '#2f333e'); box(g, 0, HORIZON - 16, W, 4, '#c4c6cc');
    } else if (water === 'river') {   // steep pine woods, and a waterfall
      const hills = (base, high, col, k) => { g.beginPath(); g.moveTo(0, HORIZON); for (let x = 0; x <= W; x += 20) g.lineTo(x, base - Math.sin(x / 90 + k) * high - Math.sin(x / 41 + k * 2) * high * 0.4); g.lineTo(W, HORIZON); g.fillStyle = col; g.fill(); };
      hills(HORIZON - 92, 28, '#9ccaa8', 2); hills(HORIZON - 48, 24, '#6fae74', 5);
      box(g, 470, HORIZON - 92, 54, 94, '#8a879a'); shape(g, [[478, HORIZON - 96], [516, HORIZON - 96], [522, HORIZON], [470, HORIZON]], '#e4f6fc');
      for (let i = 0; i < 46; i++) { const x = i * 16.4 + noise(i, 6) * 10; if (x > 456 && x < 536) continue; pine(g, x, HORIZON - 2 + noise(6, i) * 5, 0.8 + noise(i, i) * 0.9, ['#2f7446', '#3f8a52', '#276238'][i % 3]); }
      for (const [x, y, r] of [[462, 162, 15], [532, 160, 17], [448, 169, 9], [548, 168, 9]]) oval(g, x, y, r, r * 0.8, '#8f8da0', '#5a586c', 2);
    } else if (water === 'sea') {   // open sea to the horizon
      box(g, 0, HORIZON - 28, W, 34, grad(g, HORIZON - 28, HORIZON + 6, ['#5aa6d0', '#3f90c4']));
      if (city) {
        for (const [x, h] of [[70, 108], [168, 92]]) { box(g, x, HORIZON - 28 - h, 7, h, '#c4562e'); box(g, x + 32, HORIZON - 28 - h, 7, h, '#c4562e'); box(g, x - 30, HORIZON - 30 - h, 118, 8, '#d8683a'); box(g, x + 10, HORIZON - 44 - h, 18, 16, '#e87a48'); for (const l of [x + 60, x + 74]) box(g, l, HORIZON - 22 - h, 2, 34, '#5a5e68'); }
        shape(g, [[210, HORIZON - 44], [500, HORIZON - 44], [478, HORIZON - 14], [232, HORIZON - 14]], '#7a2f2a'); for (let i = 0; i < 9; i++) for (let j = 0; j < 1 + (i * 7 % 3); j++) box(g, 236 + i * 25, HORIZON - 58 - j * 14, 24, 13, ['#c4562e', '#3a6ea0', '#4d8f5a', '#d9a83a'][(i + j * 2) % 4], 0, 'rgba(0,0,0,.25)', 1); box(g, 466, HORIZON - 82, 22, 38, '#f4efe2');
      } else {
        shape(g, [[60, HORIZON - 26], [96, HORIZON - 48], [140, HORIZON - 56], [190, HORIZON - 42], [226, HORIZON - 26]], '#7fae8a'); shape(g, [[126, HORIZON - 54], [140, HORIZON - 54], [137, HORIZON - 92], [129, HORIZON - 92]], '#ffffff', '#8a8a94', 2); box(g, 127, HORIZON - 80, 12, 9, '#d8483a'); box(g, 126, HORIZON - 102, 14, 11, '#ffe57a', 2, '#5a5e68', 2);
        shape(g, [[420, HORIZON - 34], [452, HORIZON - 34], [446, HORIZON - 25], [426, HORIZON - 25]], '#8a4a2a'); shape(g, [[436, HORIZON - 36], [436, HORIZON - 72], [454, HORIZON - 38]], '#fffdf4'); shape(g, [[433, HORIZON - 38], [433, HORIZON - 64], [420, HORIZON - 38]], '#f0dcc0');
      }
    }
  }
  function waterside(c, t, water, area) {
    const city = area === 'city', high = area === 'mountain';
    if (water === 'pond' && !city && !high) outdoors(c, t, HORIZON + 2);
    else { still(c, `bank-${water}-${area}`, g => farBank(g, water, city, high)); if (water !== 'river' || !city) for (let i = 0; i < 3; i++) cloud(c, (i * 290 + t * (9 + i * 3)) % (W + 160) - 110, 34 + i * 20, 0.62 - i * 0.12); }
    const deep = { pond: high ? ['#8ee0d8', '#3fa8b8', '#1f6c8c'] : ['#63bdda', '#2f7fb6', '#1c5188'], river: city ? ['#5a9ab0', '#3a6e92', '#23486c'] : ['#8ad4e4', '#3f9cc4', '#23689c'], sea: city ? ['#4f94b8', '#2f6e98', '#1c4870'] : ['#4fb8cc', '#2486b4', '#145a8e'] }[water];
    box(c, 0, HORIZON, W, H - HORIZON, grad(c, HORIZON, H, deep));
    if (water !== 'sea') for (let i = 0; i < 26; i++) { const x = i * 29 + Math.sin(t * 1.6 + i) * 3; shape(c, [[x - 13, HORIZON + 2], [x + 13, HORIZON + 2], [x, HORIZON + 28 + noise(i, 2) * 20]], city && water === 'river' ? 'rgba(120,70,50,.28)' : 'rgba(30,90,80,.3)'); }
    // still water glints, the river runs, and the sea rolls in
    const run = { pond: 10, river: city ? 26 : 95, sea: 18 }[water];
    for (let i = 0; i < 44; i++) { const x = (i * 97 + t * (run + i % 5 * run * 0.4)) % (W + 60) - 30, y = 188 + noise(i, 7) * 240, w = (10 + noise(i, 9) * 30) * (water === 'river' ? 1.6 : 1); box(c, x, y + Math.sin(t * 2 + i) * 2, w, 2.5, `rgba(230,250,255,${0.16 + 0.3 * Math.max(0, Math.sin(t * 2 + i * 1.7))})`, 1); }
    if (water === 'pond' && !high) for (const [x, y, r] of [[610, 390, 30], [665, 356, 20], [300, 418, 24]]) { const dy = Math.sin(t * 1.4 + x) * 2; c.beginPath(); c.moveTo(x, y + dy); c.ellipse(x, y + dy, r, r * 0.45, 0, -0.3, Math.PI * 2 - 0.9); c.closePath(); c.fillStyle = '#4c9a3c'; c.fill(); c.strokeStyle = '#2c6428'; c.lineWidth = 3; c.stroke(); if (r > 25) { oval(c, x + 6, y + dy - 7, 9, 6, '#ff9ac8', '#a83c6c', 2); oval(c, x + 6, y + dy - 10, 4, 3, '#ffe060'); } }
    if ((water === 'river' && !city) || (water === 'pond' && high)) {
      for (let i = 0; i < 12; i++) { const k = (t * 1.2 + noise(i, 3)) % 1; box(c, 480 + noise(i, 4) * 34, HORIZON - 94 + k * 90, 4, 18, 'rgba(255,255,255,.9)', 2); oval(c, 470 + noise(i, 5) * 56, HORIZON + 4, 6 + k * 14, 3 + k * 5, `rgba(255,255,255,${0.8 - k * 0.7})`); }
      if (water === 'river') for (const [x, y, r] of [[470, 226, 20], [268, 250, 15], [500, 398, 24]]) { oval(c, x + 6, y + r * 0.62, r * 1.7, r * 0.42, 'rgba(255,255,255,.75)'); oval(c, x, y, r, r * 0.72, '#8f8da0', '#55536a', 3); oval(c, x - r * 0.3, y - r * 0.26, r * 0.4, r * 0.2, 'rgba(255,255,255,.4)'); }
    }
    if (water === 'sea') for (let n = 0; n < 5; n++) {
      const y = 196 + n * 52 + Math.sin(t * 0.9 + n) * 5, high = 4 + n * 1.6;
      c.beginPath(); c.moveTo(-10, y); for (let x = -10; x <= W + 10; x += 16) c.lineTo(x, y - Math.abs(Math.sin(x / (58 + n * 9) + t * 0.8 + n * 2)) * high); c.strokeStyle = `rgba(240,253,255,${0.35 + n * 0.07})`; c.lineWidth = 2.5 + n * 0.5; c.stroke();
    }
    if (water === 'sea') for (let i = 0; i < 3; i++) { const x = (t * (22 + i * 7) + i * 260) % (W + 80) - 40, y = 40 + i * 24 + Math.sin(t + i) * 6, f = Math.sin(t * 6 + i) * 6; c.strokeStyle = '#4a5468'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 13, y - f); c.quadraticCurveTo(x - 6, y - 7, x, y); c.quadraticCurveTo(x + 6, y - 7, x + 13, y - f); c.stroke(); }
  }
  function meadow(c, ground, stony) {
    still(c, `ground${ground}${stony ? 's' : ''}`, g => {
      box(g, 0, ground, W, H - ground, grad(g, ground, H, stony ? ['#c2b49a', '#93846a'] : ['#8ecb5c', '#5a9a3c']));
      for (let i = 0; i < 150; i++) {
        const x = noise(i, 3) * W, y = ground + 8 + noise(3, i) * (H - ground - 12);
        if (stony) oval(g, x, y, 3 + noise(i, 8) * 7, 2 + noise(8, i) * 3, i % 2 ? '#d6cab2' : '#7d705a');
        else { g.strokeStyle = i % 3 ? '#4c8a32' : '#b4e07c'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4, y - 8); g.lineTo(x, y); g.lineTo(x + 4, y - 9); g.stroke(); }
      }
      if (!stony) for (let i = 0; i < 14; i++) { const x = noise(i, 21) * W, y = ground + 14 + noise(21, i) * (H - ground - 22); for (let k = 0; k < 5; k++) oval(g, x + Math.cos(k * 1.26) * 4, y + Math.sin(k * 1.26) * 3, 3, 2.4, i % 2 ? '#fff' : '#ffd8ec'); oval(g, x, y, 2.4, 2, '#f0b020'); }
    });
  }

  // ---- hand tools ------------------------------------------------------------
  // an axe or pickaxe mid-swing; `swing` runs 1 (just struck) to 0 (drawn back)
  function tool(c, kind, x, y, swing) {
    c.save(); c.translate(x + 62, y + 58); c.rotate(-0.25 - swing * 0.85);
    box(c, -9, -108, 17, 148, '#b2733c', 8, '#4c2a12', 4); box(c, -5, -100, 4, 128, '#dca064', 2);
    if (kind === 'axe') {
      shape(c, [[-6, -112], [-40, -128], [-58, -104], [-54, -78], [-32, -82], [-6, -88]], '#c7cfdc', '#3c4456', 4);
      shape(c, [[-42, -124], [-55, -104], [-52, -82], [-44, -84], [-46, -104]], '#f4f8ff');
      box(c, -12, -114, 24, 30, '#8a93a6', 5, '#3c4456', 3);
    } else {
      c.beginPath(); c.moveTo(-72, -72); c.quadraticCurveTo(-36, -124, 0, -122); c.quadraticCurveTo(36, -124, 62, -84); c.quadraticCurveTo(28, -102, 0, -102); c.quadraticCurveTo(-34, -102, -72, -72);
      c.fillStyle = '#c7cfdc'; c.fill(); c.strokeStyle = '#3c4456'; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke();
      box(c, -12, -124, 24, 28, '#8a93a6', 5, '#3c4456', 3);
    }
    c.restore();
  }

  // ---- reward shapes ---------------------------------------------------------
  function star(c, x, y, r, on = true) {
    c.save(); c.translate(x, y); c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * 0.48 : r; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); }
    c.closePath(); c.lineJoin = 'round';
    c.strokeStyle = '#5b2c0f'; c.lineWidth = Math.max(3, r * 0.28); c.stroke();
    c.fillStyle = on ? grad(c, -r, r, ['#fff27a', '#f7a614']) : '#e9dcc0'; c.fill();
    if (on) oval(c, -r * 0.22, -r * 0.28, r * 0.14, r * 0.22, 'rgba(255,255,255,.85)', null, 0, 0.6);
    c.restore();
  }
  function heart(c, x, y, r) {
    c.save(); c.translate(x, y); c.beginPath(); c.moveTo(0, r); c.bezierCurveTo(-r * 1.6, -r * 0.1, -r * 0.8, -r * 1.3, 0, -r * 0.4); c.bezierCurveTo(r * 0.8, -r * 1.3, r * 1.6, -r * 0.1, 0, r);
    c.strokeStyle = '#6a0c28'; c.lineWidth = 4; c.stroke(); c.fillStyle = '#ff5a78'; c.fill(); oval(c, -r * 0.45, -r * 0.4, r * 0.18, r * 0.24, 'rgba(255,255,255,.8)', null, 0, 0.6); c.restore();
  }
  function drop(c, x, y, r) {
    c.beginPath(); c.moveTo(x, y - r * 1.7); c.quadraticCurveTo(x + r * 1.3, y, x, y + r); c.quadraticCurveTo(x - r * 1.3, y, x, y - r * 1.7);
    c.strokeStyle = '#1c5a8c'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#7cd0ff'; c.fill(); oval(c, x - r * 0.3, y, r * 0.18, r * 0.3, 'rgba(255,255,255,.85)');
  }
  // slowly turning sunburst behind a finished dish
  function rays(c, x, y, r, t) {
    c.save(); c.translate(x, y); c.rotate(t * 0.5);
    const g = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r); g.addColorStop(0, 'rgba(255,240,150,.95)'); g.addColorStop(1, 'rgba(255,240,150,0)');
    c.fillStyle = g;
    for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, -0.13, 0.13); c.closePath(); c.fill(); }
    c.restore();
  }

  return { board, kitchen, outdoors, waterside, cave, alps, meadow, cloud, pine, tool, star, heart, drop, rays, box, oval, shape, grad };
})();
