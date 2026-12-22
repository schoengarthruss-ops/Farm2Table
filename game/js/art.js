'use strict';
// All artwork is drawn here with canvas shapes and emoji; there are no image files.
const Art = (() => {
  const T = TILE;
  const seeded = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
  function rect(c, x, y, w, h, fill, r = 0, stroke = null, lw = 2) {
    c.beginPath(); if (r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  function oval(c, x, y, rx, ry, fill, stroke = null, lw = 2) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  function emoji(c, ch, x, y, size) {
    c.font = `${size}px "Segoe UI Emoji","Noto Color Emoji",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(ch, x, y);
  }
  function label(c, text, x, y, size = 13) {
    c.font = `600 ${size}px "Segoe UI",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(text).width + 12;
    rect(c, x - w / 2, y - size / 2 - 4, w, size + 8, 'rgba(59,42,26,.82)', 6);
    c.fillStyle = '#fff'; c.fillText(text, x, y + 1);
  }
  function bar(c, x, y, w, p, color) { rect(c, x, y, w, 6, 'rgba(0,0,0,.45)', 3); if (p > 0) rect(c, x + 1, y + 1, (w - 2) * clamp(p, 0, 1), 4, color, 2); }

  function person(c, w, shirt, opts = {}) {
    const x = w.x * T, y = w.y * T, moving = w.path && w.path.length, bob = moving ? Math.abs(Math.sin(w.step * 11)) * 3 : 0;
    oval(c, x, y + 10, 13, 5, 'rgba(0,0,0,.22)');
    const leg = moving ? Math.sin(w.step * 11) * 4 : 0;
    rect(c, x - 8 + leg, y + 2 - bob, 6, 10, '#3b3b4a', 2); rect(c, x + 2 - leg, y + 2 - bob, 6, 10, '#3b3b4a', 2);
    rect(c, x - 11, y - 16 - bob, 22, 21, shirt, 7, 'rgba(0,0,0,.35)', 1.5);
    if (opts.apron) rect(c, x - 7, y - 10 - bob, 14, 15, '#fff', 3);
    oval(c, x, y - 24 - bob, 10, 10, opts.skin || '#f0c29a', 'rgba(0,0,0,.3)', 1.5);
    oval(c, x + w.face * 3 - 2, y - 25 - bob, 1.4, 1.8, '#222'); oval(c, x + w.face * 3 + 4, y - 25 - bob, 1.4, 1.8, '#222');
    if (opts.hat === 'chef') { rect(c, x - 8, y - 38 - bob, 16, 8, '#fff', 2, '#bbb', 1); oval(c, x - 6, y - 39 - bob, 6, 6, '#fff'); oval(c, x + 6, y - 39 - bob, 6, 6, '#fff'); oval(c, x, y - 42 - bob, 7, 7, '#fff'); }
    else if (opts.hat) { rect(c, x - 13, y - 33 - bob, 26, 4, opts.hat, 2); rect(c, x - 8, y - 39 - bob, 16, 8, opts.hat, 4); }
    else rect(c, x - 10, y - 35 - bob, 20, 8, opts.hair || '#5a3a22', 6);
  }
  function chicken(c, x, y, grown, flip, t) {
    const s = grown ? 1 : 0.6, peck = Math.sin(t * 5 + x) > 0.7 ? 4 : 0;
    c.save(); c.translate(x, y); c.scale(flip * s, s);
    oval(c, 0, 9, 12, 4, 'rgba(0,0,0,.2)');
    oval(c, -2, 0, 13, 10, grown ? '#fbfbf6' : '#ffe36b', '#a99', 1.5);
    oval(c, 10, -9 + peck, 7, 7, grown ? '#fbfbf6' : '#ffe36b', '#a99', 1.5);
    if (grown) { oval(c, 10, -16 + peck, 4, 3, '#d8412f'); oval(c, -13, -4, 6, 7, '#fbfbf6'); }
    c.beginPath(); c.moveTo(16, -10 + peck); c.lineTo(22, -8 + peck); c.lineTo(16, -6 + peck); c.fillStyle = '#eda12f'; c.fill();
    oval(c, 12, -10 + peck, 1.4, 1.4, '#111');
    rect(c, -5, 8, 2, 6, '#eda12f'); rect(c, 3, 8, 2, 6, '#eda12f');
    c.restore();
  }
  function cow(c, x, y, grown, flip) {
    const s = grown ? 1 : 0.65;
    c.save(); c.translate(x, y); c.scale(flip * s, s);
    oval(c, 0, 20, 30, 7, 'rgba(0,0,0,.2)');
    for (const lx of [-20, -9, 9, 19]) rect(c, lx, 6, 6, 16, '#eee', 2, '#776', 1);
    rect(c, -27, -17, 50, 30, '#fff', 15, '#776', 1.5);
    oval(c, -10, -7, 10, 7, '#3a3230'); oval(c, 8, 4, 8, 6, '#3a3230');
    rect(c, 15, -26, 22, 22, '#fff', 8, '#776', 1.5);
    rect(c, 18, -12, 19, 10, '#f3b7b0', 5);
    oval(c, 22, -19, 2, 2.4, '#111'); oval(c, 31, -19, 2, 2.4, '#111');
    oval(c, 16, -26, 5, 3, '#3a3230'); oval(c, 36, -26, 5, 3, '#3a3230');
    c.restore();
  }

  let ground = null;   // the parts that never move are drawn once
  function paintGround() {
    ground = document.createElement('canvas'); ground.width = MW * T; ground.height = MH * T;
    const c = ground.getContext('2d');
    for (let x = 0; x < MW; x++) for (let y = 0; y < MH; y++) {
      const r = seeded(x, y);
      rect(c, x * T, y * T, T, T, r < 0.33 ? '#6aa84f' : r < 0.66 ? '#70ae54' : '#67a34d');
      if (r > 0.8) { c.strokeStyle = '#4f8a3b'; c.lineWidth = 2; const px = x * T + r * 30, py = y * T + seeded(y, x) * 30 + 8; c.beginPath(); c.moveTo(px, py); c.lineTo(px - 3, py - 7); c.moveTo(px + 3, py); c.lineTo(px + 5, py - 8); c.stroke(); }
      if (seeded(x + 5, y + 9) > 0.95) oval(c, x * T + 20, y * T + 22, 3, 3, r > 0.5 ? '#fff3a3' : '#f7c6e0');
    }
    const path = (x, y, w, h) => rect(c, x * T, y * T, w * T, h * T, '#c9a873', 16);
    path(1, 11, 32, 2); path(20, 10, 2, 3); path(11, 3, 1.5, 9); path(11, 12, 1.5, 15); path(12, 19.5, 1, 2); path(30, 12, 2, 15); path(26, 27, 2, 1);
    // border trees
    for (let x = 0; x < MW; x++) { emoji(c, '🌳', x * T + 24, 20, 40); emoji(c, '🌲', x * T + 24, MH * T - 22, 40); }
    for (let y = 1; y < MH - 1; y++) { emoji(c, '🌲', 22, y * T + 24, 40); emoji(c, '🌳', MW * T - 22, y * T + 24, 40); }
    // pond, dock
    rect(c, POND.x * T - 8, POND.y * T - 8, POND.w * T + 16, POND.h * T + 16, '#d9c58f', 40);
    rect(c, POND.x * T, POND.y * T, POND.w * T, POND.h * T, '#4a9bd1', 34);
    for (let i = 0; i < DOCK.w * 4; i++) rect(c, DOCK.x * T + i * T / 4, DOCK.y * T + 3, T / 4 - 2, DOCK.h * T - 6, i % 2 ? '#9c6b3f' : '#a97848', 2);
    // fenced yards
    for (const r of [COOP, PASTURE]) {
      rect(c, r.x * T, r.y * T, r.w * T, r.h * T, r === COOP ? '#cfae72' : '#86b85c', 8);
      c.strokeStyle = '#8a5a33'; c.lineWidth = 5; c.strokeRect(r.x * T + 20, r.y * T + 20, r.w * T - 40, r.h * T - 40);
      c.lineWidth = 2; c.strokeRect(r.x * T + 20, r.y * T + 32, r.w * T - 40, r.h * T - 40 - 12);
      for (let x = r.x; x < r.x + r.w; x++) { rect(c, x * T + 18, r.y * T + 10, 9, 24, '#9c6b3f', 3); rect(c, x * T + 18, (r.y + r.h - 1) * T + 14, 9, 24, '#9c6b3f', 3); }
    }
    emoji(c, '🏠', (COOP.x + 1.2) * T, (COOP.y + 1.2) * T, 54);
    emoji(c, '🛖', (PASTURE.x + 1.3) * T, (PASTURE.y + 1.3) * T, 60);
    // restaurant floors: tiles in the kitchen, planks in the dining room
    for (let x = HOUSE.x; x < HOUSE.x + HOUSE.w; x++) for (let y = HOUSE.y; y < HOUSE.y + HOUSE.h; y++) {
      if (x <= 21) rect(c, x * T, y * T, T, T, (x + y) % 2 ? '#e9e2d0' : '#d8cfb8');
      else { rect(c, x * T, y * T, T, T, '#b8834f'); rect(c, x * T, y * T + 23, T, 2, '#9d6c3d'); rect(c, x * T + (y % 2 ? 12 : 34), y * T, 2, 23, '#9d6c3d'); }
    }
    for (let x = HOUSE.x; x < HOUSE.x + HOUSE.w; x++) for (let y = HOUSE.y; y < HOUSE.y + HOUSE.h; y++) {
      const edge = x === HOUSE.x || y === HOUSE.y || x === HOUSE.x + HOUSE.w - 1 || y === HOUSE.y + HOUSE.h - 1;
      if (edge && !DOORS.some(d => d[0] === x && d[1] === y)) { rect(c, x * T, y * T, T, T, '#7d4a34'); rect(c, x * T + 2, y * T + 2, T - 4, 20, '#96604a', 3); rect(c, x * T + 2, y * T + 26, T - 4, 20, '#8b553f', 3); }
    }
    label(c, 'KITCHEN', 17.5 * T, 13.5 * T, 15); label(c, 'DINING ROOM', 25.5 * T, 13.5 * T, 15);
    label(c, 'FARM', 5 * T, 1.7 * T, 15); label(c, 'COOP', 15.5 * T, 2.5 * T, 15); label(c, 'PASTURE', 24.5 * T, 1.5 * T, 15);
    label(c, 'FOREST', 5 * T, 14 * T, 15); label(c, 'QUARRY', 35 * T, 19.8 * T, 15); label(c, 'POND', 35.5 * T, 3.3 * T, 15);
  }

  const counterTop = (c, s, top = '#c9ccd2') => { rect(c, s.x * T + 2, s.y * T + 2, s.w * T - 4, s.h * T - 4, '#7a5236', 8); rect(c, s.x * T + 5, s.y * T + 5, s.w * T - 10, s.h * T - 14, top, 6); };
  function stations(c, t) {
    const S_ = STATIONS;
    let s = S_.fridge; rect(c, s.x * T + 5, s.y * T - 14, T - 10, T + 10, '#e8eef2', 8, '#7b8a94'); rect(c, s.x * T + 9, s.y * T + 8, T - 18, 2, '#7b8a94'); rect(c, s.x * T + 33, s.y * T - 6, 3, 10, '#7b8a94');
    s = S_.chop; counterTop(c, s); rect(c, s.x * T + 16, s.y * T + 9, 56, 25, '#d9a867', 5, '#8a5a33'); emoji(c, '🔪', s.x * T + 58, s.y * T + 20, 22); emoji(c, '🥬', s.x * T + 32, s.y * T + 20, 20);
    s = S_.fish; counterTop(c, s, '#b9d4e2'); emoji(c, '🐟', s.x * T + 24, s.y * T + 28, 28); emoji(c, '🧽', s.x * T + 24, s.y * T + 64, 18);
    s = S_.butcher; counterTop(c, s, '#d9a867'); emoji(c, '🥩', s.x * T + 24, s.y * T + 26, 26); emoji(c, '🔪', s.x * T + 24, s.y * T + 62, 24);
    s = S_.stove; rect(c, s.x * T + 2, s.y * T + 2, s.w * T - 4, T - 4, '#3d4148', 8);
    for (let i = 0; i < 4; i++) {
      const bx = s.x * T + 22 + i * 34, by = s.y * T + 22, b = S.burners[i], has = i < burnerCount();
      oval(c, bx, by, 13, 13, has ? '#1c1e22' : '#555', '#888', 2);
      if (b) { oval(c, bx, by, 9 + Math.sin(t * 14 + i), 9, b.p > 1.35 ? '#555' : '#ff8a1f'); emoji(c, b.i, bx, by, 17); bar(c, bx - 15, by - 26, 30, b.p, b.p > 1.3 ? '#e0432c' : b.p >= 0.9 ? '#7ddc5a' : '#ffd23f'); }
    }
    s = S_.counter; counterTop(c, s, '#e4d9c2'); emoji(c, '🥣', s.x * T + 30, s.y * T + 34, 24); emoji(c, '🍽️', s.x * T + 66, s.y * T + 58, 24);
    s = S_.pass; counterTop(c, s, '#e7c9a0'); emoji(c, '🛎️', s.x * T + 24, s.y * T + 20, 22);
    S.pass.slice(0, 5).forEach((p, i) => { oval(c, s.x * T + 24, s.y * T + 54 + i * 36, 17, 17, '#fff', '#bbb'); emoji(c, p.i, s.x * T + 24, s.y * T + 55 + i * 36, 22); });
    s = S_.market; rect(c, s.x * T + 4, s.y * T + 12, s.w * T - 8, T - 14, '#a9774a', 6, '#6b4526');
    for (let i = 0; i < 6; i++) rect(c, s.x * T + 2 + i * 15.5, s.y * T - 18, 15.5, 22, i % 2 ? '#fff' : '#c4492f', 3);
    emoji(c, '🪙', s.x * T + 28, s.y * T + 28, 20); emoji(c, '🐣', s.x * T + 66, s.y * T + 28, 20); label(c, 'MARKET', (s.x + 1) * T, s.y * T - 30);
    for (const [k, icon] of [['harvester', '🚜'], ['sawmill', '🪚'], ['crusher', '⚙️']]) {
      s = S_[k]; const lv = S.up[k], cx = (s.x + s.w / 2) * T, cy = (s.y + s.h / 2) * T;
      rect(c, s.x * T + 3, s.y * T + 3, s.w * T - 6, s.h * T - 6, lv ? '#b7bcc4' : 'rgba(0,0,0,.14)', 10, lv ? '#666' : '#8a5a33');
      emoji(c, lv ? icon : '🔒', cx, cy + (lv ? Math.sin(t * 6) * 2 : 0), lv ? (s.w > 1 ? 52 : 34) : 24);
      if (lv) label(c, 'Lv ' + lv, cx, s.y * T + s.h * T - 8, 11);
    }
    s = S_.coop; emoji(c, '🚪', (s.x + 0.5) * T, (s.y + 0.4) * T, 34);
    s = S_.pasture; emoji(c, '🚪', (s.x + 0.5) * T, (s.y - 0.6) * T, 34);
    s = S_.dock; emoji(c, '🎣', (s.x + 0.5) * T, (s.y + 1) * T, 34);
  }

  function plots(c, t) {
    for (let i = 0; i < 24; i++) {
      const p = plotPos(i), x = p.x * T, y = p.y * T, d = S.plots[i];
      if (i >= plotCount()) { rect(c, x + 6, y + 6, T - 12, T - 12, 'rgba(90,60,30,.18)', 6); continue; }
      rect(c, x + 3, y + 3, T - 6, T - 6, d.water ? '#6d472a' : '#93653c', 8, '#553520');
      for (let k = 0; k < 3; k++) rect(c, x + 7, y + 11 + k * 11, T - 14, 3, 'rgba(0,0,0,.18)', 2);
      if (!d.crop) continue;
      if (d.g >= 1) { emoji(c, ITEMS[d.crop].i, x + 24, y + 22 + Math.sin(t * 3 + i) * 2, 29); oval(c, x + 40, y + 8, 5, 5, '#ffe14d', '#a77'); }
      else { emoji(c, d.g < 0.45 ? '🌱' : '🌿', x + 24, y + 24, 16 + d.g * 16); bar(c, x + 8, y + 37, 32, d.g, '#8be05f'); if (!d.water) emoji(c, '💧', x + 39, y + 10, 14); }
    }
  }

  function nature(c, t, game) {
    TREE_POS.forEach(([x, y], i) => {
      const down = game.nodes.tree[i] > S.t;
      if (down) { oval(c, x * T + 24, y * T + 32, 11, 7, '#b98a54', '#7a522c'); }
      else { oval(c, x * T + 24, y * T + 40, 20, 7, 'rgba(0,0,0,.22)'); emoji(c, i % 3 ? '🌳' : '🌲', x * T + 24, y * T + 14, 62); }
    });
    ROCK_POS.forEach(([x, y], i) => {
      const down = game.nodes.rock[i] > S.t;
      if (down) { oval(c, x * T + 24, y * T + 34, 10, 5, '#8d8f96'); }
      else { oval(c, x * T + 24, y * T + 38, 20, 7, 'rgba(0,0,0,.22)'); emoji(c, '🪨', x * T + 24, y * T + 24, 44); }
    });
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const x = (POND.x + 0.4 + seeded(i, 1) * (POND.w - 1)) * T, y = (POND.y + 0.5 + seeded(i, 2) * (POND.h - 1)) * T, off = Math.sin(t * 1.4 + i) * 6;
      if (inRect(x / T, y / T, DOCK)) continue;
      c.beginPath(); c.moveTo(x + off - 8, y); c.quadraticCurveTo(x + off, y - 4, x + off + 8, y); c.stroke();
    }
  }

  function tables(c, game) {
    TABLE_POS.forEach(([x, y], i) => {
      const px = x * T + 24, py = y * T + 24;
      if (i >= tableCount()) { oval(c, px, py, 18, 14, 'rgba(0,0,0,.12)'); return; }
      oval(c, px, py + 14, 24, 8, 'rgba(0,0,0,.22)');
      oval(c, px, py, 23, 19, S.up.decor > 1 ? '#f7f2e8' : '#a46a3d', '#6b4526');
      if (S.up.decor > 0) emoji(c, S.up.decor > 2 ? '💐' : '🌼', px - 10, py - 6, 15);
      const g = game.guests.find(g => g.table === i);
      if (g && g.state === 'eating') emoji(c, RECIPES[g.order].i, px, py, 24);
    });
    const wall = ['🖼️', '🪴', '🕯️', '🎶'];
    for (let i = 0; i < S.up.decor; i++) emoji(c, wall[i], (23 + i * 1.6) * T, 14.45 * T, 30);
  }

  return { rect, oval, emoji, label, bar, person, chicken, cow, paintGround, stations, plots, nature, tables, seeded, get ground() { return ground; } };
})();
