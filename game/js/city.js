'use strict';
// The city: streets, the garden lot, the farmyard, two parks, the building site and the quay, plus shop fronts,
// street furniture and traffic. Art asks for each layer while it paints the ground, and for the props every frame.
const City = (() => {
  const N = 24, A = 2, TAU = Math.PI * 2, INK = '#2b2e38';
  const { make, mix, dark, light: lit, noise, cloud } = Pix;
  const W = MW * N, H = MH * N;
  const r = (x, n) => noise(x, n * 13.7);

  // ---- the plan, in tiles ----------------------------------------------------
  const ROADS = [[-1, 11.05, 30.1, 1.35], [11.05, 11.5, 1.25, 27]];
  const LOTS = [
    { x: 1.15, y: 2.55, w: 7.5, h: 8, kind: 'lawn', r: 5 },                    // the garden lot, with raised beds
    { x: COOP.x + 0.1, y: COOP.y + 0.05, w: COOP.w - 0.15, h: COOP.h - 0.1, kind: 'lawn', r: 3 },
    { x: PASTURE.x + 0.1, y: PASTURE.y + 0.05, w: PASTURE.w - 0.15, h: PASTURE.h - 0.1, kind: 'lawn', r: 3 },
    { x: 0.9, y: 13.05, w: 9.95, h: 14.2, kind: 'lawn', r: 7 },                  // the park with the trees
    { x: 30.35, y: 2.45, w: 10.45, h: 18.1, kind: 'lawn', r: 12 },               // the boating lake
    { x: 30.7, y: 20.95, w: 9.2, h: 6.3, kind: 'site', r: 3 },                   // the building site
    { x: 40.85, y: 9.2, w: 12, h: 29, kind: 'quay', r: 0 },
    { x: STY.x + 0.1, y: STY.y + 0.05, w: STY.w - 0.15, h: STY.h - 0.1, kind: 'lawn', r: 3 },
    { x: 23.4, y: 29.6, w: 7.8, h: 6, kind: 'lawn', r: 6 },                     // the bee garden
    { x: 31.2, y: 29.2, w: 7.6, h: 6.6, kind: 'lawn', r: 5 }                    // the second garden lot
  ];
  const roadTile = (x, y) => (y === 11 && x < 29) || (x === 11 && y >= 11);
  // gravel walks in the park: from the north gate, round the fountain, out to the side street and off to the west
  const FOUNTAIN = { x: 8.45, y: 20.15 };
  const WALKS = [[[5.9, 13], [5.9, 15.2]], [[5.9, 15.2], [7.1, 18.4]], [[10.9, 20.2], [9.6, 20.2]], [[7, 21.2], [4.6, 22.4]], [[4.6, 22.4], [0.9, 21.4]], [[4.6, 22.4], [3.6, 26.9]]];

  // people in the city keep to the pavement when they can
  const solids = () => {
    const out = [];
    for (const q of PROPS) if (q.solid) for (let x = 0; x < (q.w || 1); x++) for (let y = 0; y < (q.h || 1); y++) out.push([q.x + x, q.y + y]);
    return out;
  };

  // ---- the ground, one pixel at a time ----------------------------------------
  const GRASS = ['#5da23c', '#66ac41', '#6fb546', '#79bd4a', '#84c550'];
  const grass = (x, y) => { const v = cloud(x, y, 40) * 0.62 + cloud(x + 900, y, 13) * 0.3 + noise(x, y) * 0.14; return GRASS[v > 0.68 ? 4 : v > 0.58 ? 3 : v > 0.42 ? 2 : v > 0.32 ? 1 : 0]; };
  function gravel(x, y) { const v = noise(x, y); return v < 0.08 ? '#b39a72' : v > 0.93 ? '#f0e2c0' : cloud(x, y, 9) > 0.55 ? '#dcc79c' : '#d3bd90'; }
  function dirt(x, y) { const v = noise(x, y), s = cloud(x, y, 22) + (v - 0.5) * 0.2; return v < 0.05 ? '#7f6244' : v > 0.96 ? '#d8c4a0' : s > 0.62 ? '#bf9a6c' : s < 0.38 ? '#9f7b54' : '#b08a5f'; }
  function block(x, y) {   // the quay: big pale blocks
    const row = y / 18 | 0, off = x + (row % 2) * 16, col = off / 32 | 0, v = noise(col, row);
    return y % 18 === 0 || off % 32 === 0 ? '#83888f' : y % 18 === 1 || off % 32 === 1 ? '#c3c7cd' : noise(x, y) < 0.04 ? '#9a9fa6' : v < 0.2 ? '#a6abb2' : v > 0.8 ? '#b9bdc4' : '#b0b4bb';
  }
  function slab(x, y) {   // the pavement
    const row = y / 12 | 0, off = x + (row % 2) * 9, col = off / 18 | 0, v = noise(col, row);
    return y % 12 === 0 || off % 18 === 0 ? '#a19c93' : y % 12 === 1 || off % 18 === 1 ? '#d6d1c8' : noise(x, y) < 0.03 ? '#aca79e' : v < 0.14 ? '#b8b3a9' : v > 0.86 ? '#cbc6bd' : '#c1bcb3';
  }
  function ground(set) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) set(x, y, slab(x, y));
    for (const q of LOTS) {
      const x0 = q.x * N | 0, y0 = q.y * N | 0, w = q.w * N | 0, h = q.h * N | 0;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const x = x0 + i, y = y0 + j;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        // how far in from the edge, with the corners rounded off
        const cx = Math.max(q.r - i, i - (w - 1 - q.r), 0), cy = Math.max(q.r - j, j - (h - 1 - q.r), 0);
        const e = cx && cy ? q.r - Math.hypot(cx, cy) : Math.min(i, j, w - 1 - i, h - 1 - j);
        if (e < 0) continue;
        if (q.kind === 'quay') { set(x, y, block(x, y)); continue; }
        if (e < 1) set(x, y, '#7d828c'); else if (e < 3) set(x, y, noise(x, y) < 0.1 ? '#cdd1d8' : '#dfe2e7'); else if (e < 4) set(x, y, q.kind === 'site' ? '#6a5136' : '#3f7a2e');
        else set(x, y, q.kind === 'site' ? dirt(x, y) : grass(x, y));
      }
    }
    // the park walks
    const near = (x, y) => {
      let d = Math.abs(Math.hypot((x - FOUNTAIN.x * N) / 1.28, y - FOUNTAIN.y * N) - 35) + 1;
      if (Math.hypot((x - FOUNTAIN.x * N) / 1.28, y - FOUNTAIN.y * N) < 35) d = 0;
      for (const [[ax, ay], [bx, by]] of WALKS) {
        const px = x / N - ax, py = y / N - ay, dx = bx - ax, dy = by - ay, t = clamp((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1);
        d = Math.min(d, Math.hypot(px - dx * t, py - dy * t) * N);
      }
      return d + (cloud(x, y, 6) - 0.5) * 2;
    };
    for (let y = 13.2 * N | 0; y < H; y++) for (let x = N; x < 10.8 * N; x++) { const d = near(x, y); if (d < 9) set(x, y, gravel(x, y)); else if (d < 10.5) set(x, y, '#8c7a54'); }
    // and the walk round the lake
    for (let y = 2.6 * N | 0; y < 20.5 * N; y++) for (let x = 30.5 * N | 0; x < 40.7 * N; x++) {
      const qx = Math.abs(x - (POND.x + POND.w / 2) * N) - POND.w * N / 2 + 34, qy = Math.abs(y - (POND.y + POND.h / 2) * N) - POND.h * N / 2 + 34;
      const s = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 34 + (cloud(x, y, 8) - 0.5) * 2;
      if (s > 13 && s < 30) set(x, y, gravel(x, y)); else if (s > 11.5 && s < 31.5) set(x, y, '#8c7a54');
    }
  }

  // ---- paint on the ground: road markings, flower beds, planters ----------------
  function marks(k) {
    const p = k.p, mid = 11.72 * N | 0;
    const arrow = (x, y, down) => { for (let i = 0; i < 6; i++) down ? p(x - 5 + i, y + i, 11 - i * 2, 1, '#e4e6ea') : p(x + i, y - 5 + i, 1, 11 - i * 2, '#e4e6ea'); down ? p(x - 1, y - 9, 3, 9, '#e4e6ea') : p(x - 10, y - 1, 10, 3, '#e4e6ea'); };
    for (const x of [3, 8, 16, 25]) arrow(x * N, mid, false);
    for (const y of [16.5, 24]) arrow(11.68 * N | 0, y * N, true);
    for (let i = 0; i < 5; i++) { p(20 * N + 3 + i * 9, 11.25 * N, 5, 23, '#eef0f2'); p(11.25 * N, 20 * N + 1 + i * 9 - 9, 21, 5, '#eef0f2'); }   // crossings by the kitchen doors
    for (const [x, y] of [[6, 11.72], [27.4, 11.72], [11.68, 14.6]]) { k.oval(x * N, y * N, 8, 5, '#3f424c'); k.oval(x * N, y * N, 6, 3.6, '#6a6e7a'); for (const j of [-2, 0, 2]) p(x * N - 4, y * N + j, 8, 1, '#4c4f58'); }
    for (const [x, y] of [[13.6, 11.2], [24, 11.2], [2, 12.2]]) { p(x * N, y * N, 12, 4, '#2b2e38'); for (let i = 1; i < 11; i += 2) p(x * N + i, y * N, 1, 4, '#8d929d'); }   // drains
    // the raised beds of the garden lot
    for (const [row, [bx, by]] of [[2, 3], [2, 5], [2, 7], [2, 9], [32, 30], [32, 32], [32, 34]].entries()) {
      const x = bx * N - 5, y = by * N - 4, w = 6 * N + 10, h = N + 6;
      k.oval(x + w / 2, y + h + 6, w / 2 + 2, 4, 'rgba(20,40,10,.28)');
      p(x - 1, y - 1, w + 2, h + 10, '#3b2010'); p(x, y, w, h, '#d39256'); p(x, y, w, 1, '#f0bc80'); p(x + 3, y + 3, w - 6, h - 5, '#5b3416'); p(x + 4, y + 4, w - 8, h - 7, '#7a4c2c');
      for (let i = 0; i < 60; i++) p(x + 5 + r(i, row + 3) * (w - 12), y + 5 + r(i, row + 9) * (h - 10), 2, 1, i % 2 ? '#8f5c32' : '#6b4128');
      p(x, y + h, w, 8, '#b9743c'); p(x, y + h, w, 1, '#e0a564'); p(x, y + h + 4, w, 1, '#8a5428'); p(x, y + h + 7, w, 1, '#8a5428');
      for (let i = 0; i <= 4; i++) { const px = x + (w - 4) * i / 4; p(px, y + h, 4, 8, '#a0622e'); p(px, y + h, 1, 8, '#c8844a'); p(px + 1, y + h + 2, 2, 1, '#5b3416'); }
    }
    // tufts and daisies on the lawns, clear of beds and walks
    for (let i = 0; i < 900; i++) {
      const q = LOTS[[0, 1, 2, 2, 3, 3, 3, 4, 4][i % 9]], x = (q.x + 0.4 + r(i, 1) * (q.w - 0.9)) * N | 0, y = (q.y + 0.4 + r(i, 2) * (q.h - 0.8)) * N | 0;
      const d = k.g.getImageData(x, y, 5, 5).data; let green = true; for (const o of [0, 16, 80, 96]) if (!(d[o + 1] > d[o] + 25 && d[o + 1] > d[o + 2] + 40)) green = false;
      if (!green) continue;
      if (i % 5) { p(x, y, 1, 4, '#44852c'); p(x + 2, y - 2, 1, 6, '#44852c'); p(x + 4, y + 1, 1, 3, '#44852c'); p(x + 3, y, 1, 3, '#94d056'); }
      else { const col = ['#fff3a3', '#ffffff', '#f7b6da'][i % 3]; p(x + 1, y, 3, 5, col); p(x, y + 1, 5, 3, col); p(x + 2, y + 2, 1, 1, '#d9741a'); }
    }
    // round flower beds
    for (const [bx, by, cols] of [[8.45, 24.6, ['#e8432c', '#ffd23f']], [2.6, 14.2, ['#e85a8a', '#ffffff']], [39.9, 2.95, ['#b98adf', '#ffd23f']], [31.1, 19.8, ['#e8432c', '#ffffff']]]) {
      const x = bx * N, y = by * N;
      k.oval(x, y + 1, 15, 9, '#8d929d'); k.oval(x, y, 14, 8, '#dfe2e7'); k.oval(x, y, 12, 6.5, '#5b3a20');
      for (let i = 0; i < 26; i++) { const a = r(i, 61) * TAU, d = Math.sqrt(r(i, 62)), fx = x + Math.cos(a) * d * 10, fy = y + Math.sin(a) * d * 5; p(fx - 1, fy + 1, 3, 2, '#4f9e36'); p(fx - 1, fy - 1, 3, 3, cols[i % 2]); p(fx, fy, 1, 1, '#fff6c0'); }
    }
    // the tractor's bay and the quay edge
    for (const [x, y, w, h] of [[8.95, 2.9, 2.15, 0.1], [8.95, 5.05, 2.15, 0.1], [8.95, 2.9, 0.1, 2.2], [11, 2.9, 0.1, 2.2]]) p(x * N, y * N, w * N, h * N, '#f0c02c');
    for (let y = 9.4 * N | 0; y < H; y += 12) p(45.4 * N, y, 3, 7, '#f0c02c');
    for (let x = 40.6 * N | 0; x < 45.2 * N; x += 12) p(x, 9.55 * N, 7, 3, '#f0c02c');
    // tyre tracks, planks and a sand heap on the building site
    for (const [sx, sy, dx] of [[31.2, 24.1, 6], [32.6, 23.2, 5]]) for (let i = 0; i < dx * N; i += 4) { const x = sx * N + i, y = sy * N + Math.sin(i / 26) * 7; p(x, y, 2, 4, '#8a6a48'); p(x, y + 11, 2, 4, '#8a6a48'); }
    for (let i = 0; i < 4; i++) { p(34.7 * N, 22.5 * N + i * 4, 34, 3, i % 2 ? '#d9a867' : '#c8955a'); p(34.7 * N, 22.5 * N + i * 4 + 3, 34, 1, '#7a4a24'); }
    for (let y = 0; y < 13; y++) { const w = 6 + y * 2.4; p(38.7 * N - w / 2, 23.6 * N + y, w, 1, y % 3 ? '#e6c88e' : '#d3b274'); p(38.7 * N - w / 2, 23.6 * N + y, w * 0.4, 1, '#f4dda8'); }
  }

  // ---- shop fronts along the top ------------------------------------------------
  const GLASS = '#a9d8ec';
  function house(k, x, w, wall, opts = {}) {
    const p = k.p, edge = dark(wall, 0.34), seam = mix(wall, edge, 0.35), h = 44;
    p(x, 0, w, h + 2, INK); p(x + 1, 0, w - 2, h, wall);
    if (opts.glass) { for (let j = 3; j < h - 10; j += 9) for (let i = 3; i < w - 6; i += 9) { p(x + i, j, 7, 7, r(i + x, j) < 0.3 ? '#ffe9a0' : '#7fb8d4'); p(x + i, j, 7, 1, '#d6f0fc'); p(x + i, j, 2, 4, '#c4e6f4'); } }
    else for (let j = 4; j < h; j += 4) for (let i = (j % 8 ? 2 : 6); i < w - 5; i += 9) p(x + i, j, 6, 1, seam);
    p(x + 1, 0, 2, h, lit(wall, 0.25)); p(x + w - 3, 0, 2, h, edge);
    if (!opts.glass) {
      p(x, 0, w, 3, lit(wall, 0.45)); p(x, 3, w, 1, edge);
      const n = Math.max(1, Math.floor((w - 8) / 17)), gap = w / n;
      for (let i = 0; i < n; i++) {
        const wx = Math.round(x + gap * (i + 0.5) - 5);
        p(wx - 2, 6, 14, 15, INK); p(wx - 1, 7, 12, 13, '#f4eedd'); p(wx, 8, 10, 11, r(wx, 33) < 0.3 ? '#ffe9a0' : GLASS); p(wx + 1, 9, 2, 4, '#eefaff'); p(wx + 4, 8, 2, 11, '#f4eedd'); p(wx, 13, 10, 1, '#f4eedd'); p(wx - 3, 20, 16, 2, lit(wall, 0.5));
        if (r(wx, 44) < 0.45) { p(wx - 1, 17, 12, 4, '#8a5428'); for (let q = 0; q < 6; q++) p(wx - 1 + q * 2, 15 + (q % 2), 2, 2, q % 3 === 0 ? '#e85a8a' : q % 3 === 1 ? '#6aa63f' : '#ffd23f'); }
      }
    }
    if (!opts.shop) {   // flats: a stone base and a front door
      if (!opts.glass) for (let wx = x + 5; wx < x + w - 14; wx += 21) if (Math.abs(wx - x - w / 2) > 14) { p(wx, 27, 13, 14, INK); p(wx + 1, 28, 11, 12, GLASS); p(wx + 6, 28, 1, 12, '#f4eedd'); p(wx + 1, 33, 11, 1, '#f4eedd'); }
      const dx = Math.round(x + w / 2 - 7);
      p(x + 1, 40, w - 2, 5, '#8d929d'); p(dx - 2, 23, 18, 22, INK); p(dx, 25, 14, 20, opts.glass ? '#7fb8d4' : dark(wall, 0.55)); p(dx + 2, 27, 10, 7, '#ffe9a0'); p(dx + 11, 36, 2, 2, '#f0c02c'); p(dx - 3, 44, 20, 3, '#c6c9d4'); p(dx - 2, 22, 18, 2, lit(wall, 0.5));
      return;
    }
    // a shop: name board, awning, window display, and the door people run to
    const { col, door, icon } = opts.shop, dx = door * N;
    p(x + 2, 23, w - 4, 8, INK); p(x + 3, 24, w - 6, 6, col); p(x + 3, 24, w - 6, 1, lit(col, 0.4));
    const side = [[x + 4, dx - 2 - (x + 4)], [dx + 26, x + w - 4 - (dx + 26)]].filter(q => q[1] > 9);
    for (const [wx, ww] of side) {
      p(wx, 31, ww, 13, INK); p(wx + 1, 32, ww - 2, 11, '#d6f0fc'); p(wx + 1, 32, ww - 2, 4, '#fff4cc');
      icon(k, wx + 2, 42, ww - 4);
      for (let i = 0; i < ww; i += 5) { const c = (i / 5) % 2 ? '#fbf6ea' : col, cw = Math.min(5, ww - i); p(wx + i, 29, cw, 5, c); p(wx + i, 34, cw, 1, dark(c, 0.3)); }
      p(wx, 43, ww, 2, '#8a5428');
    }
  }
  // what is in each window: x, the shelf line, and the room there is
  const GOODS = {
    flowers: (k, x, y, w) => { for (let i = 0; i + 6 <= w; i += 7) { k.p(x + i + 1, y - 4, 4, 4, '#c4603a'); k.p(x + i, y - 7, 3, 3, ['#e85a8a', '#ffd23f', '#b98adf'][i % 3]); k.p(x + i + 3, y - 8, 3, 3, ['#e8432c', '#ffffff', '#ff9ac8'][i % 3]); k.p(x + i + 2, y - 5, 2, 1, '#4f9e36'); } },
    books: (k, x, y, w) => { for (let i = 0; i + 2 <= w; i += 3) k.p(x + i, y - 6 - (i * 7 % 3), 2, 6 + (i * 7 % 3), ['#c4492f', '#3b82b8', '#4d8f3a', '#d9a83a', '#7a55a8'][i / 3 % 5]); },
    barber: (k, x, y, w) => { k.p(x + w / 2 - 3, y - 9, 6, 9, '#ffffff'); for (let i = 0; i < 9; i += 3) { k.p(x + w / 2 - 3, y - 9 + i, 3, 2, '#d8483a'); k.p(x + w / 2, y - 8 + i, 3, 2, '#3b6ea8'); } },
    toys: (k, x, y, w) => { for (let i = 0; i + 6 <= w; i += 8) { if (i % 16) { k.ball(x + i + 3, y - 3, 3, 3, '#e8432c', 0); k.p(x + i, y - 4, 6, 1, '#ffd23f'); } else { k.p(x + i, y - 5, 5, 5, '#3b82b8'); k.p(x + i + 1, y - 9, 4, 4, '#ffd23f'); k.p(x + i + 2, y - 4, 1, 3, '#fff'); } } },
    bread: (k, x, y, w) => { for (let i = 0; i + 7 <= w; i += 9) { k.oval(x + i + 3.5, y - 2, 4, 3, '#d69243'); k.p(x + i + 1, y - 4, 5, 1, '#f0c070'); k.oval(x + i + 3.5, y - 7, 3, 2, '#e8b866'); } },
    coffee: (k, x, y, w) => { for (let i = 0; i + 6 <= w; i += 9) { k.p(x + i, y - 5, 5, 5, '#ffffff'); k.p(x + i + 5, y - 4, 2, 3, '#ffffff'); k.p(x + i + 1, y - 5, 3, 1, '#6b3d22'); k.p(x + i + 2, y - 8, 1, 2, '#ffffff'); } },
    grocer: (k, x, y, w) => { for (let i = 0; i + 8 <= w; i += 9) { k.p(x + i, y - 3, 8, 3, '#a86a34'); for (let q = 0; q < 3; q++) k.ball(x + i + 1.5 + q * 2.6, y - 4, 1.6, 1.6, ['#e8432c', '#7cc444', '#f08a24'][i / 9 % 3], 0); } }
  };
  function edge(g, k) {
    const p = k.p, shop = (n, col, icon) => ({ shop: { door: ADDRESSES[n].x, col, icon: GOODS[icon] } });
    const plan = [[0, 2.2, '#c9875a'], [2.2, 3, '#efe3c2', shop(0, '#4d8f5a', 'flowers')], [5.2, 4, '#8aa2c0', shop(1, '#7a3b2e', 'books')], [9.2, 2.6, '#a8583c'],
      [11.8, 2.9, '#e2c890', { shop: { door: 12.6, col: '#8a5a34', icon: GOODS.coffee } }], [14.7, 2.3, '#7d8c94'], [17, 3.3, '#d7a58c', shop(2, '#3b5a94', 'barber')], [20.3, 3.2, '#b96a4a'],
      [23.5, 3.1, '#dcd6c6', { shop: { door: 24.4, col: '#4d8f3a', icon: GOODS.grocer } }], [26.6, 3.4, '#5f7f94', { glass: true }], [30, 3, '#e8c878', shop(3, '#c4492f', 'toys')], [33, 2.2, '#9c6a86'], [35.2, 3.1, '#f0dcc0', shop(4, '#b8763a', 'bread')], [38.3, 2.5, '#a8583c']];
    const doorway = x => { p(x + 1, 21, 22, 24, INK); p(x + 3, 22, 18, 22, '#8a5428'); p(x + 4, 23, 1, 20, '#b47c42'); p(x + 5, 24, 14, 11, GLASS); p(x + 6, 25, 3, 4, '#eefaff'); p(x + 12, 24, 1, 11, '#8a5428'); p(x + 17, 37, 2, 3, '#ffe36b'); p(x, 44, 24, 3, '#b9bdc6'); p(x + 1, 47, 22, 2, '#7d828c'); };
    for (const [x, w, wall, opts] of plan) { house(k, Math.round(x * N), Math.round(w * N), wall, opts); if (opts?.shop) doorway(Math.round(opts.shop.door * N)); }
    for (let x = 0; x < 40.8 * N; x++) if (x % 24 < 23) p(x, 47, 1, 1, 'rgba(40,40,60,.22)');

    // flat roofs seen from above down the left side and along the bottom, with gaps where the streets run out
    const paints = ['#b85a36', '#cfc3a0', '#6a8cb4', '#d0a054', '#7a9088', '#a8583c'];
    const roof = (x, y, w, h, i) => {
      const wall = paints[(i + S.prestige) % paints.length], top = mix(wall, '#8d8a86', 0.55);
      p(x, y, w, h, INK); p(x + 1, y + 1, w - 2, h - 2, wall); p(x + 1, y + 1, w - 2, 2, lit(wall, 0.35)); p(x + 4, y + 4, w - 8, h - 8, top); p(x + 4, y + 4, w - 8, 2, dark(top, 0.3)); p(x + 4, y + 4, 2, h - 8, dark(top, 0.2));
      for (let n = 0; n < w * h / 40; n++) p(x + 6 + r(n, i) * (w - 13), y + 7 + r(i, n) * Math.max(1, h - 13), 2, 1, n % 2 ? dark(top, 0.12) : lit(top, 0.14));
      if (w < 30 && h < 45) return;
      const ax = x + 6 + (r(i, 34) * Math.max(1, w - 22) | 0), ay = y + 7 + (r(i, 35) * Math.max(1, h - 20) | 0);
      if (i % 3 === 0) { k.ball(ax + 6, ay + 5, 6, 5, '#a86a34', 0.1); k.oval(ax + 6, ay + 3, 5, 2.4, '#c8955a'); }
      else if (i % 3 === 1) { p(ax, ay, 13, 10, INK); p(ax + 1, ay + 1, 11, 8, '#c9ced8'); k.oval(ax + 6.5, ay + 5, 3.5, 3.5, '#6f747f'); p(ax + 3, ay + 4, 7, 1, '#eef2f8'); }
      else { p(ax, ay, 12, 9, INK); p(ax + 1, ay + 1, 10, 7, '#7fc4e8'); p(ax + 1, ay + 4, 10, 1, INK); p(ax + 6, ay + 1, 1, 7, INK); p(ax + 2, ay + 2, 3, 1, '#e8f8ff'); }
    };
    for (const [from, to, seed] of [[47, 10.35 * N, 2], [13.1 * N, H - 24, 7]]) for (let y = from | 0, i = seed; y < to - 6; i++) { let h = 60 + (r(i, 36) * 4 | 0) * 12; if (to - y - h < 40) h = Math.round(to - y); roof(0, y, 20, h, i); y += h; }
    for (const [from, to, seed] of [[0, 10.6 * N, 1], [13 * N, 25.5 * N, 3], [28.5 * N, 45.3 * N, 5]]) for (let x = from | 0, i = seed; x < to - 6; i++) { let w = 72 + (r(i, 37) * 4 | 0) * 12; if (to - x - w < 40) w = Math.round(to - x); roof(x, H - 24, w, 24, i); x += w; }

    // the warehouses across the canal
    const x0 = 44.1 * N | 0;
    for (const [x, w, wall] of [[x0, 4 * N, '#a8583c'], [x0 + 4 * N, 4.2 * N, '#6f8794']]) {
      const e = dark(wall, 0.35);
      p(x, 0, w, 130, INK); p(x + 1, 0, w - 2, 46, mix(wall, '#7a7c84', 0.5)); for (let i = 5; i < w; i += 8) { p(x + i, 0, 1, 46, mix(wall, '#4c4f58', 0.6)); p(x + i + 1, 0, 1, 46, mix(wall, '#c9ced8', 0.5)); }
      p(x, 44, w, 4, lit(wall, 0.35)); p(x + 1, 48, w - 2, 80, wall);
      for (let j = 51; j < 126; j += 4) for (let i = (j % 8 ? 2 : 7); i < w - 6; i += 10) p(x + i, j, 7, 1, mix(wall, e, 0.4));
      for (let wx = x + 9; wx < x + w - 16; wx += 24) { p(wx, 56, 15, 13, INK); p(wx + 1, 57, 13, 11, GLASS); p(wx + 7, 57, 1, 11, INK); p(wx + 1, 62, 13, 1, INK); p(wx + 2, 58, 3, 3, '#eefaff'); }
      const dx = x + (w >> 1) - 22; p(dx, 78, 44, 50, INK); p(dx + 2, 80, 40, 48, '#c9ced8'); for (let j = 83; j < 127; j += 5) p(dx + 2, j, 40, 2, '#8d929d');
      p(x, 126, w, 4, '#8d929d');
    }
    for (let y = 130; y < 6.1 * N - 7; y++) for (let x = x0 - 2; x < W; x++) p(x, y, 1, 1, block(x, y));
  }

  // ---- street furniture ----------------------------------------------------------
  const leafy = (k, x, y, w, h, base = '#4f9440') => {
    const c = Pix.ramp(base);
    k.p(x, y, w, h, c[1]); k.p(x, y, w, h * 0.55 | 0, c[2]);
    for (let i = 0; i < w * h / 7; i++) { const u = noise(i, w), v = noise(h, i), py = y + v * (h - 1), up = v < 0.5; k.p(x + u * (w - 2), py, 2, 1, up ? c[u > 0.5 ? 4 : 3] : c[u > 0.5 ? 0 : 1]); }
    k.p(x, y + h - 1, w, 1, c[0]);
  };
  // a clipped hedge, rounded along the top, `w` by `h` tiles in one piece
  const hedge = (w, h) => make(w * N + 2, h * N + 8, k => {
    const W = w * N, H = h * N + 6, c = Pix.ramp('#4f9440'), face = 13;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ex = Math.min(x, W - 1 - x), corner = Math.max(0, 5 - ex) + Math.max(0, 5 - Math.min(y, H - 1 - y));
      if (corner > 5 + noise(x, y) * 1.4 || (y === 0 && noise(x >> 1, 3) < 0.4)) continue;
      const front = y > H - face, v = noise(x >> 1, y) * 0.6 + cloud(x, y, 5) * 0.6, dim = front ? 1 + (y - H + face) / face : 0;
      k.dot(x + 1, y + 1, front ? c[v > 0.9 - dim * 0.05 ? 2 : v > 0.42 + dim * 0.1 ? 1 : 0] : c[ex < 2 || y < 2 ? 4 : v > 0.78 ? 4 : v > 0.5 ? 3 : v > 0.26 ? 2 : 1]);
    }
    for (let i = 0; i < W * H / 260; i++) { const x = 5 + noise(i, w) * (W - 12), y = 4 + noise(h + 3, i) * (H - face - 5); k.p(x, y, 2, 2, i % 2 ? '#ffffff' : '#ffd8ec'); }
  });
  const SPRITE = {
    lamp: make(17, 62, k => {
      k.p(6, 55, 5, 6, INK); k.p(4, 58, 9, 3, INK); k.p(7, 16, 3, 40, '#3f434f'); k.p(7, 16, 1, 40, '#7d828c'); k.p(5, 48, 7, 2, '#3f434f');
      k.poly([[3, 15], [14, 15], [12, 4], [5, 4]], '#3f434f'); k.poly([[5, 13], [12, 13], [11, 5], [6, 5]], '#ffe36b'); k.p(6, 6, 2, 5, '#fffbe0'); k.p(4, 2, 9, 2, '#3f434f'); k.p(7, 0, 3, 2, '#3f434f');
    }),
    planter: make(26, 30, k => { k.box(2, 17, 22, 11, '#b9743c'); k.p(2, 21, 22, 1, '#8a5428'); k.p(2, 17, 22, 2, '#d99a58'); leafy(k, 3, 7, 20, 11); for (const [x, y, c] of [[5, 8, '#e85a8a'], [11, 6, '#ffd23f'], [17, 9, '#ffffff'], [8, 12, '#ffffff'], [20, 7, '#e85a8a'], [14, 12, '#e8432c']]) { k.p(x, y, 3, 3, c); k.p(x + 1, y + 1, 1, 1, '#fff6c0'); } }),
    bench: make(46, 26, k => { for (const y of [3, 8]) { k.p(3, y, 40, 4, '#b9743c'); k.p(3, y, 40, 1, '#e0a564'); k.p(3, y + 3, 40, 1, '#7a4a24'); } k.p(2, 13, 42, 5, '#c8844a'); k.p(2, 13, 42, 1, '#f0bc80'); k.p(2, 17, 42, 1, '#7a4a24'); for (const x of [5, 38]) { k.p(x, 2, 3, 22, '#3f434f'); k.p(x, 2, 1, 22, '#7d828c'); k.p(x - 2, 23, 7, 2, '#3f434f'); } }),
    bin: make(16, 24, k => { k.p(3, 6, 10, 16, '#3f7a56'); k.p(3, 6, 3, 16, '#6aa87e'); k.p(11, 6, 2, 16, '#24523a'); for (const y of [10, 15]) k.p(3, y, 10, 1, '#24523a'); k.oval(8, 5, 7, 3, '#565a68'); k.oval(8, 4, 5, 2, '#22242c'); }),
    hydrant: make(16, 24, k => { k.p(5, 8, 6, 13, '#d8402c'); k.p(5, 8, 2, 13, '#f07860'); k.p(10, 8, 1, 13, '#8e1f14'); k.oval(8, 7, 4.5, 3.5, '#d8402c'); k.p(7, 2, 2, 3, '#d8402c'); k.p(2, 11, 3, 4, '#d8402c'); k.p(11, 11, 3, 4, '#d8402c'); k.p(3, 20, 10, 3, '#8e1f14'); k.p(4, 9, 8, 1, '#8e1f14'); k.p(7, 12, 2, 2, '#ffd23f'); }),
    postbox: make(20, 38, k => { k.p(3, 8, 14, 28, '#c4302a'); k.p(3, 8, 3, 28, '#e8605a'); k.p(14, 8, 3, 28, '#7c1a18'); k.oval(10, 8, 8, 5, '#d8483f'); k.oval(9, 6, 5, 2.4, '#f08a80'); k.p(5, 14, 10, 2, '#22141a'); k.p(6, 19, 8, 7, '#fbf3e2'); k.p(7, 21, 6, 1, '#8a8a94'); k.p(7, 23, 5, 1, '#8a8a94'); k.p(2, 33, 16, 3, '#2b2e38'); }),
    bollard: make(12, 20, k => { k.p(3, 5, 6, 13, '#3f434f'); k.p(3, 5, 2, 13, '#7d828c'); k.oval(6, 5, 4, 3, '#565a68'); k.p(3, 9, 6, 2, '#f4efe2'); }),
    moor: make(20, 20, k => { k.oval(10, 16, 8, 3, '#22242c'); k.p(6, 7, 8, 9, '#3f434f'); k.p(6, 7, 3, 9, '#7d828c'); k.oval(10, 6, 7, 3.6, '#565a68'); k.oval(9, 5, 4, 1.8, '#8d929d'); k.p(5, 11, 11, 2, '#e8d6a8'); k.p(5, 12, 11, 1, '#a8906a'); }),
    cone: make(14, 18, k => { k.p(1, 14, 12, 3, '#c4521a'); k.poly([[7, 1], [11, 15], [3, 15]], '#f0742a'); k.p(5, 6, 4, 2, '#ffffff'); k.p(4, 10, 6, 2, '#ffffff'); k.p(5, 4, 1, 9, '#ffa860'); }),
    barrier: make(48, 28, k => { for (const x of [5, 39]) { k.p(x, 6, 4, 20, '#565a68'); k.p(x, 6, 1, 20, '#8d929d'); k.p(x - 3, 24, 10, 2, '#2b2e38'); } for (const y of [7, 15]) { k.p(2, y, 44, 6, '#fbf6ea'); for (let x = 2; x < 44; x += 11) k.poly([[x, y + 6], [x + 5, y], [x + 11, y], [x + 6, y + 6]], '#e8602a'); k.p(2, y + 5, 44, 1, '#a84a1c'); } for (const x of [7, 41]) { k.p(x - 1, 2, 4, 4, '#ffd23f'); k.p(x, 2, 1, 2, '#fff6c0'); } }),
    fountain: make(66, 64, k => {
      k.oval(33, 47, 31, 14, '#8d929d'); k.oval(33, 43, 31, 15, '#dfe2e7'); k.oval(33, 43, 27, 12, '#8d929d'); k.oval(33, 44, 26, 11, '#54a2d6'); k.oval(30, 47, 17, 5, '#3f8ac0'); k.oval(24, 40, 8, 2, '#a8dcf4');
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; k.p(33 + Math.cos(a) * 29, 43 + Math.sin(a) * 13.4, 1, 2, '#a4a9b4'); }
      k.p(29, 18, 8, 26, '#c9ced8'); k.p(29, 18, 2, 26, '#f4f7fb'); k.p(35, 18, 2, 26, '#8d929d'); k.oval(33, 27, 16, 5.5, '#c9ced8'); k.oval(33, 25, 16, 5, '#eef2f8'); k.oval(33, 25, 13, 3.6, '#54a2d6'); k.oval(33, 14, 8, 3.4, '#eef2f8'); k.oval(33, 13, 6, 2.2, '#54a2d6'); k.ball(33, 8, 4, 4, '#dfe2e7', 0);
    }),
    digger: make(66, 58, k => {
      for (const y of [46]) { k.p(4, y - 1, 44, 11, '#2b2e38'); k.oval(5, y + 4, 5, 5.5, '#2b2e38'); k.oval(48, y + 4, 5, 5.5, '#2b2e38'); for (let i = 0; i < 6; i++) { k.oval(7 + i * 7.6, y + 4.5, 2.8, 2.8, '#6f747f'); k.dot(7 + i * 7.6, y + 4, '#c9ced8'); } for (let i = 4; i < 50; i += 4) k.p(i, y + 9, 2, 1, '#6f747f'); }
      k.box(5, 30, 40, 15, '#f0b020'); k.p(6, 31, 38, 2, '#ffd868'); k.p(6, 41, 38, 3, '#b07a10'); k.box(6, 33, 11, 7, '#565a68'); for (const y of [35, 37]) k.p(8, y, 7, 1, '#2b2e38');
      k.box(23, 13, 19, 19, '#f0b020'); k.p(25, 15, 15, 13, '#a9d8ec'); k.p(26, 16, 4, 8, '#eefaff'); k.p(33, 15, 2, 13, '#b07a10'); k.p(22, 11, 21, 3, '#c98c14');
      k.line(43, 32, 52, 12, '#f0b020', 5); k.line(43, 32, 52, 12, '#ffd868', 1); k.line(52, 12, 61, 28, '#e0a018', 4); k.line(46, 30, 54, 18, '#c9ced8', 2); k.poly([[56, 27], [65, 27], [64, 38], [55, 36]], '#565a68'); for (const x of [56, 59, 62]) k.p(x, 37, 2, 3, '#c9ced8');
    }),
    red: make(74, 46, k => container(k, '#b8402c')), blue: make(74, 46, k => container(k, '#3a6ea0')),
    crates: make(28, 34, k => { for (const [x, y, w] of [[1, 17, 16], [14, 18, 13], [5, 3, 15]]) { k.box(x, y, w, 15, '#c8955a'); k.line(x + 2, y + 12, x + w - 3, y + 3, '#8a5428', 2); k.p(x + 1, y + 1, w - 2, 2, '#e0b478'); k.p(x + 1, y + 12, w - 2, 2, '#a87440'); } }),
    nets: make(30, 24, k => { k.ball(11, 15, 10, 7, '#4a7a6a', 0.7); k.ball(20, 16, 8, 6, '#5c927e', 0.7); for (const [x, y] of [[6, 10], [16, 9], [24, 13], [10, 18]]) { k.ball(x, y, 2.4, 2.4, '#e8602a', 0); k.dot(x - 1, y - 1, '#ffd0b0'); } })
  };
  function container(k, col) {
    k.p(1, 1, 72, 12, lit(col, 0.12)); k.p(1, 13, 72, 32, col); k.p(1, 1, 72, 1, lit(col, 0.4)); k.p(1, 12, 72, 2, dark(col, 0.4));
    for (let x = 3; x < 70; x += 5) { k.p(x, 15, 2, 28, dark(col, 0.2)); k.p(x + 2, 15, 1, 28, lit(col, 0.18)); k.p(x, 3, 2, 9, dark(col, 0.12)); }
    k.p(1, 43, 72, 2, dark(col, 0.45)); for (const x of [1, 70]) k.p(x, 13, 3, 32, dark(col, 0.3)); k.p(24, 20, 22, 10, '#f4efe2'); k.p(27, 23, 16, 1, dark(col, 0.3)); k.p(27, 26, 11, 1, dark(col, 0.3));
  }

  // Where it all stands: x, y is the tile it occupies (its foot is at the bottom of that tile); w, h if larger than one.
  const PROPS = [   // hedges are drawn to fit
    ...[[1, 10], [16, 10], [21, 10], [29, 10], [12, 15], [12, 24], [30, 16], [10, 2], [19, 2], [33, 2], [40, 10], [44, 18], [44, 26], [12, 29], [22, 28], [31, 29], [39, 29]].map(([x, y]) => ({ s: 'lamp', x, y, solid: true })),
    ...[[14, 12], [17, 12], [25, 12], [28, 12], [29, 2]].map(([x, y]) => ({ s: 'planter', x, y, solid: true })),
    { s: 'bench', x: 7, y: 23, w: 2, solid: true }, { s: 'bench', x: 2, y: 20, w: 2, solid: true }, { s: 'bench', x: 34, y: 20, w: 2, solid: true }, { s: 'bench', x: 26, y: 10, w: 2, solid: true },
    { s: 'bin', x: 12, y: 18, solid: true }, { s: 'bin', x: 28, y: 10, solid: true }, { s: 'hydrant', x: 6, y: 10, solid: true }, { s: 'postbox', x: 12, y: 13, solid: true },
    { s: 'fountain', x: 7, y: 20, w: 3, solid: true, fx: 'spray' },
    { s: 'hedge', x: 1, y: 13, w: 4, solid: true }, { s: 'hedge', x: 7, y: 13, w: 4, solid: true }, { s: 'hedge', x: 10, y: 22, h: 5, solid: true },
    { s: 'digger', x: 38, y: 21, w: 2, h: 2, solid: true }, { s: 'barrier', x: 35, y: 26, w: 2, solid: true }, ...[[35, 24], [32, 25], [40, 22]].map(([x, y]) => ({ s: 'cone', x, y })),
    { s: 'red', x: 41, y: 22, w: 3, h: 1, solid: true }, { s: 'blue', x: 41, y: 25, w: 3, h: 1, solid: true }, { s: 'crates', x: 44, y: 21, solid: true }, { s: 'crates', x: 42, y: 10, solid: true }, { s: 'nets', x: 44, y: 13, solid: true },
    ...[10, 12, 19, 22, 25, 29, 33].map(y => ({ s: 'moor', x: 45, y, solid: true })), { s: 'bollard', x: 29.5, y: 11.35 }, { s: 'bollard', x: 29.5, y: 11.95 }, { s: 'bollard', x: 29.5, y: 10.75 }
  ].map(q => ({ w: 1, h: 1, ...q })).map(q => ({ ...q, img: q.s === 'hedge' ? hedge(q.w, q.h) : SPRITE[q.s] }));
  const lamps = PROPS.filter(q => q.s === 'lamp').map(q => [q.x + 0.5, q.y - 1.1, 3.2]);

  const put = (c, img, x, y) => { x = Math.round(x / A) * A; y = Math.round(y / A) * A; c.drawImage(img, x, y, img.width * A, img.height * A); };
  function scenery(c, t) {
    const list = PROPS.map(q => {
      const img = q.img, foot = (q.y + q.h) * TILE - 4, x = (q.x + q.w / 2) * TILE - img.width * A / 2;
      return [foot - 6, () => {
        if (q.s !== 'hedge' && q.s !== 'red' && q.s !== 'blue') Art.shadow(c, (q.x + q.w / 2) * TILE, foot, Math.min(img.width * A * 0.9, q.w * TILE));
        put(c, img, x, foot - img.height * A + 2);
        if (q.fx === 'spray') spray(c, (q.x + q.w / 2) * TILE, foot - img.height * A, t);
      }];
    });
    for (const car of cars) list.push([car.y * TILE + 14, () => drive(c, car, t)]);
    return list;
  }
  function spray(c, x, y, t) {
    for (let i = 0; i < 18; i++) {
      const k = (t * 0.9 + i / 18) % 1, side = i % 2 ? 1 : -1, reach = 14 + (i % 3) * 8;
      c.fillStyle = `rgba(232,250,255,${0.9 - k * 0.5})`; c.fillRect(Math.round((x + side * k * reach) / 2) * 2, Math.round((y + 26 - Math.sin(k * 2.4) * 26 + k * 40) / 2) * 2, 2, 4);
    }
    for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; c.strokeStyle = `rgba(232,250,255,${(1 - k) * 0.7})`; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + 88, 10 + k * 34, 4 + k * 13, 0, 0, TAU); c.stroke(); }
  }

  // ---- traffic: in from the west, down the side street, stopping for anyone in the road ----
  const side = (col, kind) => make(kind === 'van' ? 54 : 48, 30, k => {
    const L = kind === 'van' ? 54 : 48, hi = lit(col, 0.35), lo = dark(col, 0.32);
    if (kind === 'van') { k.p(2, 4, 38, 20, col); k.p(2, 4, 38, 2, hi); k.poly([[40, 5], [46, 6], [51, 14], [51, 24], [40, 24]], col); k.poly([[42, 8], [45, 8], [48, 14], [42, 14]], GLASS); k.p(2, 20, 49, 4, lo); k.p(8, 9, 24, 7, '#fbf6ea'); k.p(11, 12, 18, 1, lo); }
    else { k.poly([[9, 12], [14, 3], [30, 3], [37, 12]], col); k.p(14, 3, 16, 1, hi); k.poly([[12, 11], [16, 5], [22, 5], [22, 11]], GLASS); k.poly([[24, 11], [24, 5], [29, 5], [34, 11]], GLASS); k.p(16, 6, 2, 3, '#eefaff'); k.p(26, 6, 2, 3, '#eefaff'); k.p(2, 11, 44, 12, col); k.p(3, 11, 42, 2, hi); k.p(2, 20, 44, 3, lo); k.p(23, 13, 1, 8, lo); k.p(26, 14, 4, 1, lo); if (kind === 'taxi') { k.p(19, 0, 8, 3, '#fff6c0'); for (let x = 5; x < 43; x += 4) k.p(x, 16, 2, 2, INK); } }
    k.p(L - 5, 14, 3, 4, '#fff2a0'); k.p(1, 14, 2, 4, '#d8302a'); k.p(L - 4, 20, 3, 2, '#8d929d');
    for (const x of [11, L - 13]) { k.oval(x, 24, 5, 5, '#22242c'); k.oval(x, 24, 2.6, 2.6, '#aab0ba'); k.dot(x - 1, 23, '#ffffff'); }
  });
  const down = (col, kind) => make(26, 46, k => {
    const hi = lit(col, 0.35), lo = dark(col, 0.32);
    for (const [x, y] of [[1, 9], [21, 9], [1, 31], [21, 31]]) k.p(x, y, 4, 8, '#22242c');
    k.p(4, 2, 18, 41, col); k.p(3, 5, 20, 34, col); k.p(4, 3, 2, 38, hi); k.p(20, 5, 2, 36, lo);
    k.p(6, 7, 14, 4, GLASS); k.p(6, 13, 14, 13, hi); k.p(7, 14, 12, 11, col); k.poly([[5, 33], [21, 33], [19, 27], [7, 27]], GLASS); k.p(8, 28, 4, 3, '#eefaff');
    if (kind === 'taxi') k.p(9, 18, 8, 4, '#fff6c0'); if (kind === 'van') { k.p(5, 4, 16, 22, lit(col, 0.2)); for (let y = 7; y < 25; y += 5) k.p(6, y, 14, 1, lo); }
    k.p(4, 39, 18, 4, lo); k.p(5, 40, 4, 3, '#fff2a0'); k.p(17, 40, 4, 3, '#fff2a0'); k.p(10, 40, 6, 2, '#8d929d');
  });
  const FLEET = [['#d8483a', 'car'], ['#f0c02c', 'taxi'], ['#3f7ab8', 'car'], ['#eef0f2', 'van'], ['#4d9a6a', 'car'], ['#6a5a9a', 'car']].map(([col, kind]) => ({ side: side(col, kind), down: down(col, kind) }));
  const cars = [], LANE = 11.76, TURN = 11.68;
  let nextCar = 3;
  function tick(dt, people) {
    if (!S.prestige) { cars.length = 0; return; }
    if ((nextCar -= dt) <= 0 && cars.length < 3) { nextCar = rnd(7, 16); cars.push({ x: -1.6, y: LANE, v: 0, look: FLEET[Math.random() * FLEET.length | 0] }); }
    for (const car of [...cars]) {
      const south = car.x >= TURN;
      const ahead = (x, y, gap) => (south ? Math.abs(x - car.x) < 0.62 && y > car.y - 0.2 && y - car.y < gap : Math.abs(y - car.y) < 0.62 && x > car.x - 0.2 && x - car.x < gap) || (!south && car.x > TURN - 1.6 && Math.abs(x - TURN) < 0.6 && y > car.y && y - car.y < 1.6);
      const wait = people.some(q => ahead(q.x, q.y, 2.1)) || cars.some(o => o !== car && ahead(o.x, o.y, 2.9));
      const want = wait ? 0 : car.x > TURN - 2.2 && !south ? 1.6 : 3.6;
      car.v += clamp(want - car.v, -9 * dt, 3 * dt);
      if (south) { car.x = TURN; car.y += car.v * dt; } else car.x += car.v * dt;
      if (car.y > MH + 1.5) cars.splice(cars.indexOf(car), 1);
    }
  }
  function drive(c, car, t) {
    const x = car.x * TILE, y = car.y * TILE, south = car.x >= TURN, img = south ? car.look.down : car.look.side, hum = car.v > 0.3 ? Math.round(Math.sin(t * 22)) * 0.5 : 0;
    Art.shadow(c, x, y + (south ? 42 : 16), south ? 48 : 96);
    put(c, img, x - img.width * A / 2, y + (south ? 46 : 20) - img.height * A + hum);
  }

  return { ROADS, ground, marks, edge, scenery, solids, roadTile, lamps, tick, cars, slab };
})();
