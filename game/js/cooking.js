'use strict';
// Hands-on cooking. Every dish is a short run of gestures (crack, whisk, pour, season, knead, glaze, toss...),
// then hot food goes onto the stovetop, where you flip it and serve it by swiping the pan.
const Cook = (() => {
  const inEll = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

  // ---- food, smooth and shaded (see food.js) ------------------------------
  const food = (c, id, x, y, s = 1) => Food.item(c, id, x, y, s);

  // ---- bowls, pots and pans seen from above-ish ----------------------------
  function vessel(c, kind, x, y, rx, ry, inside) {
    const o = Art.oval;
    if (kind === 'pan') { Art.rect(c, x + rx - 14, y - 15, 120, 30, '#4a2f1d', 12, '#2a1a10', 4); o(c, x, y + 10, rx + 16, ry + 14, '#2e3138'); o(c, x, y, rx + 12, ry + 10, '#555b66', '#22252b', 6); o(c, x, y, rx, ry, inside || '#3a3e46'); }
    else if (kind === 'pot') { Art.rect(c, x - rx - 36, y + 4, 40, 26, '#59606c', 10); Art.rect(c, x + rx - 4, y + 4, 40, 26, '#59606c', 10); Art.rect(c, x - rx - 8, y, rx * 2 + 16, ry + 46, '#7d8795', 30, '#444b55', 5); o(c, x, y, rx + 8, ry + 6, '#aab4c0', '#444b55', 5); o(c, x, y, rx - 6, ry - 8, inside || '#5d6470'); }
    else if (kind === 'fryer') { Art.rect(c, x - rx - 14, y - ry - 14, rx * 2 + 28, ry * 2 + 46, '#8b939e', 16, '#4a515b', 6); Art.rect(c, x - rx, y - ry, rx * 2, ry * 2, inside || '#e2a51f', 10, '#a86f10', 4); }
    else if (kind === 'tray') { Art.rect(c, x - rx - 14, y - ry - 10, rx * 2 + 28, ry * 2 + 30, '#8b939e', 18, '#4a515b', 6); Art.rect(c, x - rx, y - ry, rx * 2, ry * 2, inside || '#c3cad2', 10); }
    else if (kind === 'plate') { o(c, x, y + 12, rx + 14, ry + 12, 'rgba(0,0,0,.18)'); o(c, x, y, rx + 12, ry + 10, '#fbf8f0', '#a99c86', 5); o(c, x, y, rx - 16, ry - 14, inside || '#fffdf8', '#d8cfba', 4); }
    else if (kind === 'pizza') { Art.rect(c, x - rx - 14, y - ry - 12, rx * 2 + 28, ry * 2 + 30, '#c8955a', 22, '#8a5a33', 6); o(c, x, y, rx + 4, ry + 4, '#e8b766', '#a8742f', 6); o(c, x, y, rx - 18, ry - 14, '#c8371f', '#93240f', 4); }
    else if (kind === 'mat') { Art.rect(c, x - rx - 10, y - ry - 8, rx * 2 + 20, ry * 2 + 16, '#cfb670', 10, '#8a7436', 5); for (let k = -rx; k < rx; k += 22) Art.rect(c, x + k, y - ry - 4, 4, ry * 2 + 8, '#b59a52'); Art.rect(c, x - rx + 26, y - ry + 12, rx * 2 - 52, ry * 2 - 24, '#22392a', 8, '#10201a', 4); }
    else { o(c, x, y + 26, rx + 6, ry + 14, '#c9bfa8', '#8b8069', 5); o(c, x, y, rx + 12, ry + 10, '#f1ecdf', '#8b8069', 5); o(c, x, y, rx - 4, ry - 4, inside || '#ddd5c2'); }
  }

  // ---- the gestures ---------------------------------------------------------
  // Each step has: title, par seconds, down/move/up/update/draw, peek() for tests, and `result` (0..1) once done.

  // drag ingredients into the pot, pan, bowl or plate
  function add(kind, ids, title) {
    const vx = 480, vy = 270, rx = 160, ry = 90;
    const rows = { 1: [270], 2: [200, 340], 3: [165, 265, 365] }[ids.length];
    const items = ids.map((id, i) => ({ id, x: 110, y: rows[i], hx: 110, hy: rows[i], in: false }));
    let drag = null, misses = 0;
    const s = {
      title, par: 4 + ids.length, result: null,
      down(x, y) { drag = items.find(it => !it.in && dist(x, y, it.x, it.y) < 58) || null; },
      move(x, y) { if (drag) { drag.x = x; drag.y = y; } },
      up(x, y) {
        if (!drag) return;
        if (inEll(x, y, vx, vy, rx + 20, ry + 30)) {
          const k = items.filter(it => it.in).length, spot = [[-70, -10], [55, 12], [-5, -38]][k % 3];
          drag.in = true; drag.x = vx + spot[0]; drag.y = vy + spot[1]; Sound.play(kind === 'fryer' || kind === 'pan' ? 'sizzle' : 'thunk');
          if (items.every(it => it.in)) s.result = clamp(1 - misses * 0.15, 0.4, 1);
        } else { drag.x = drag.hx; drag.y = drag.hy; misses++; Sound.play('thunk'); }
        drag = null;
      },
      peek() { const it = items.find(i => !i.in); return it && { type: 'add', from: [it.x, it.y], to: [vx, vy] }; },
      draw(c, t) {
        for (const it of items) if (!it.in) Art.oval(c, it.hx, it.hy + 14, 58, 26, '#fbf8f0', '#a99c86', 4);
        vessel(c, kind, vx, vy, rx, ry);
        Food.sharp(c, h => { for (const it of items) food(h, it.id, it.x, it.y, it === drag ? 1.55 : 1.35); });
        const next = items.find(i => !i.in);
        if (next && s.result == null) { if (drag) Mini.tip(vx, vy - 66, Math.PI / 2, 'Drop it here'); else Mini.tip(next.x + 66, next.y, Math.PI, 'Drag me'); }
      }
    };
    return s;
  }

  // hold to pour, let go on the line
  function pour(color, target, title, what) {
    let level = 0, held = false;
    const x = 330, w = 180, top = 160, bottom = 396;
    const s = {
      title, par: 7, result: null,
      down() { held = true; },
      up() {
        held = false;
        if (s.result == null && level >= target - 0.08) s.result = clamp(1 - Math.max(0, Math.abs(level - target) - 0.02) * 4, 0.35, 1);
      },
      update(dt) {
        if (!held || s.result != null) return;
        level = Math.min(1, level + dt * (0.24 + level * 0.22));
        if (level >= 1) { s.result = 0.35; Sound.play('bad'); }
        else if (Math.random() < dt * 8) Sound.play('splash');
      },
      peek: () => ({ type: 'pour', level, target }),
      draw(c) {
        const h = bottom - top, ly = bottom - level * h, ty = bottom - target * h;
        Art.rect(c, x, top, w, h, 'rgba(255,255,255,.35)', 14, '#6b7c88', 5);
        if (level > 0) Art.rect(c, x + 5, ly, w - 10, bottom - ly - 4, color, 8);
        c.setLineDash([12, 8]); c.lineWidth = 5; c.strokeStyle = '#d0362a'; c.beginPath(); c.moveTo(x - 16, ty); c.lineTo(x + w + 16, ty); c.stroke(); c.setLineDash([]);
        Mini.say(`${what} to here`, x + w + 100, ty, 15);
        c.save(); c.translate(250, 130); c.rotate(held ? 0.75 : 0);
        Art.rect(c, -50, -52, 90, 100, '#e9eef2', 16, '#56646f', 5); Art.rect(c, -42, -20, 74, 60, color, 10);
        Art.rect(c, -74, -34, 30, 56, null, 14, '#56646f', 9); Art.rect(c, 30, -50, 34, 16, '#e9eef2', 4, '#56646f', 4);
        c.restore();
        if (held && level < 1) Art.rect(c, 318, 150, 14, Math.max(0, ly - 150), color, 7);
        if (s.result == null) { if (!held) Mini.tip(x + w + 12, 300, Math.PI, level > 0 ? 'Keep going' : 'Hold to pour'); else if (level >= target - 0.04) Mini.tip(x - 26, ty, 0, 'LET GO'); }
      }
    };
    return s;
  }

  // stir in circles until it comes together
  function stir(from, to, turns, title, bits = []) {
    const cx = 360, cy = 268, rx = 170, ry = 118;
    let held = false, last = null, angle = -0.6, turned = 0, since = 0, splashes = 0, cool = 0;
    const need = turns * Math.PI * 2;
    const ang = (x, y) => Math.atan2((y - cy) / ry, (x - cx) / rx);
    const s = {
      title, par: 6, result: null,
      down(x, y) { held = true; last = ang(x, y); angle = last; },
      up() { held = false; last = null; },
      move(x, y) {
        if (!held || s.result != null || dist(x, y, cx, cy) < 22) return;
        const a = ang(x, y); let d = a - last;
        if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
        last = a; angle = a; turned += Math.abs(d); since += Math.abs(d);
        if (turned >= need) s.result = clamp(1 - splashes * 0.1, 0.45, 1);
      },
      update(dt) {
        cool -= dt;
        if (since / Math.max(dt, 0.008) > 24 && cool <= 0) { splashes++; cool = 0.6; Sound.play('splash'); }
        else if (since > 0.05 && cool <= -0.35) { cool = 0; Sound.play('scrape'); }
        since = 0;
      },
      peek: () => ({ type: 'stir', cx, cy, rx: 100, ry: 72 }),
      draw(c) {
        const p = clamp(turned / need, 0, 1);
        vessel(c, 'bowl', cx, cy, rx, ry, from);
        Food.sharp(c, h => {
          Art.oval(h, cx, cy, rx - 4, ry - 4, Food.shade(h, cx, cy, rx, ry, from));
          h.globalAlpha = p; Art.oval(h, cx, cy, rx - 4, ry - 4, Food.shade(h, cx, cy, rx, ry, to)); h.globalAlpha = 1;
          bits.forEach((id, i) => { const a = i * 2.3 + turned * 0.55; food(h, id, cx + Math.cos(a) * (60 + i * 18), cy + Math.sin(a) * (40 + i * 11), 1.1 - p * 0.45); });
          h.strokeStyle = 'rgba(255,255,255,.55)'; h.lineWidth = 4; h.lineCap = 'round';
          for (let i = 0; i < 3; i++) { h.beginPath(); h.ellipse(cx, cy, 40 + i * 38, 26 + i * 27, 0, turned * 0.8 + i * 2, turned * 0.8 + i * 2 + 1.6 * Math.min(1, p * 2)); h.stroke(); }
        });
        const sx = cx + Math.cos(angle) * 100, sy = cy + Math.sin(angle) * 72;
        c.strokeStyle = '#8a5428'; c.lineWidth = 18; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + 66, sy - 130); c.stroke(); Art.oval(c, sx, sy, 24, 17, '#b07a42', '#5b2c0f', 4);
        Art.rect(c, 230, 410, 260, 16, '#fff', 8, '#5b2c0f', 3); if (p > 0.02) Art.rect(c, 232, 412, 256 * p, 12, '#6cae3c', 6);
        if (s.result == null && turned < need * 0.3) { c.setLineDash([10, 10]); c.lineWidth = 5; c.strokeStyle = '#ffd21f'; c.beginPath(); c.ellipse(cx, cy, 100, 72, 0, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); Mini.tip(cx + 100, cy + 4, Math.PI / 2, held ? '' : 'Drag in circles'); }
      }
    };
    return s;
  }

  // drag each egg down onto the rim, then pull the shell apart
  function crack(n, title) {
    const bx = 360, by = 320, rim = 262, homeY = 132;
    let i = 0, phase = 'whole', x = 360, y = homeY, grab = false, press = 0, open = 0, rough = 0, lastY = homeY, dt0 = 1 / 60;
    const s = {
      title, par: 4 + n * 2.5, result: null,
      down(px, py) { if (phase !== 'open' && dist(px, py, x, y) < 70) { grab = true; press = px; lastY = y; } },
      move(px, py) {
        if (!grab || s.result != null) return;
        if (phase === 'whole') {
          x = px; y = Math.min(py, rim - 14);
          if (py >= rim - 18 && Math.abs(px - bx) < 165) {
            if ((py - lastY) / dt0 > 2600) { rough++; Sound.play('bad'); } else Sound.play('chop');
            phase = 'cracked'; grab = false; y = rim - 14;
          }
        } else if (phase === 'cracked' && Math.abs(px - press) > 55) { phase = 'open'; grab = false; open = 0; Sound.play('splash'); }
      },
      up() { if (phase === 'whole' && grab) { x = bx; y = homeY; } grab = false; },
      update(dt) {
        dt0 = dt; lastY = y;
        if (phase === 'open' && s.result == null) {
          open += dt;
          if (open > 0.55) { i++; if (i >= n) s.result = clamp(1 - rough * 0.22, 0.4, 1); else { phase = 'whole'; x = bx; y = homeY; } }
        }
      },
      peek: () => phase === 'open' ? null : ({ type: 'crack', phase, egg: [x, y], rim }),
      draw(c) {
        vessel(c, 'bowl', bx, by, 165, 74);
        Food.sharp(c, h => {
          for (let k = 0; k < i; k++) { const ex = bx - 60 + k * 95; Art.oval(h, ex, by + 6, 48, 30, 'rgba(255,253,242,.92)', 'rgba(170,190,200,.6)', 1.5); Food.yolk(h, ex, by + 4, 18, 14); }
          if (s.result != null) return;
          const half = (dx, dir) => {
            h.save(); h.translate(x + dx, y); h.rotate(dir * Math.min(1, open * 3) * 0.7);
            h.beginPath(); h.ellipse(0, 0, 36, 46, 0, dir < 0 ? Math.PI / 2 : -Math.PI / 2, dir < 0 ? Math.PI * 1.5 : Math.PI / 2); h.closePath();
            h.fillStyle = Food.shade(h, 0, 0, 36, 46, '#f3dcb8'); h.fill(); h.strokeStyle = '#a5825a'; h.lineWidth = 3; h.stroke(); h.restore();
          };
          if (phase === 'whole') Food.egg(h, x, y, 36, 46);
          else if (phase === 'cracked') { half(0, -1); half(0, 1); h.strokeStyle = '#8a6a3a'; h.lineWidth = 3; h.beginPath(); h.moveTo(x, y - 46); for (let k = 1; k <= 6; k++) h.lineTo(x + (k % 2 ? 9 : -9), y - 46 + k * 15.3); h.stroke(); }
          else { half(-open * 150, -1); half(open * 150, 1); Food.yolk(h, x, y + 30 + open * 130, 18, 16); }
        });
        if (s.result == null) {
          if (phase === 'whole') Mini.tip(x + 56, y + 26, Math.PI / 2, grab ? '' : 'Drag me down');
          if (phase === 'cracked') { Mini.tip(x + 130, y, 0, 'Pull apart'); }
        }
        Mini.say(`Egg ${Math.min(n, i + 1)} of ${n}`, 110, 410, 17);
      }
    };
    return s;
  }

  // sprinkle seasoning over the whole thing
  function season(id, title) {
    const cy = 300, spots = [236, 298, 360, 422, 484].map(x => ({ x, done: false }));
    let held = false, mx = 560, my = 150, shake = 0, wasted = 0, lastX = 0;
    const grains = [];
    const sprinkle = (x, y) => {
      shake = 0.18; lastX = x; Sound.play('scrape');
      let fresh = false;
      for (const p of spots) if (!p.done && Math.abs(p.x - x) < 46 && Math.abs(y - cy) < 120) { p.done = true; fresh = true; }
      if (!fresh) wasted++;
      for (let k = 0; k < 14; k++) grains.push({ x: x + rnd(-26, 26), y: cy - 110 + rnd(-20, 10), land: cy + rnd(-34, 34), dark: k % 3 === 0 });
      if (spots.every(p => p.done)) s.result = clamp(1 - Math.max(0, wasted - 1) * 0.08, 0.45, 1);
    };
    const s = {
      title, par: 5, result: null,
      down(x, y) { held = true; mx = x; my = y; if (s.result == null) sprinkle(x, y); },
      move(x, y) { mx = x; my = y; if (held && s.result == null && Math.abs(x - lastX) > 52) sprinkle(x, y); },
      up() { held = false; },
      update(dt) { shake -= dt; for (const g of grains) g.y = Math.min(g.land, g.y + 420 * dt); },
      peek() { const p = spots.find(q => !q.done); return p && { type: 'season', at: [p.x, cy] }; },
      draw(c) {
        Art.rect(c, 160, 220, 400, 170, '#d9a867', 22, '#8a5a33', 6);
        Food.sharp(c, h => { food(h, id, 360, cy, 3.6); for (const g of grains) Art.oval(h, g.x + 3, g.y + 3, 3, 2.6, g.dark ? '#3a2a1a' : '#fffdf4'); });
        const tilt = shake > 0 ? Math.sin(shake * 70) * 0.35 : 0;
        c.save(); c.translate(clamp(mx, 190, 530), 150); c.rotate(Math.PI + tilt);
        Art.rect(c, -26, -44, 52, 80, '#eef2f5', 12, '#56646f', 4); Art.rect(c, -28, 30, 56, 22, '#c4532f', 6, '#6e2410', 4);
        c.restore();
        const p = spots.find(q => !q.done);
        if (p && s.result == null) Mini.tip(p.x, cy - 62, Math.PI / 2, 'Click');
        for (const q of spots) Art.oval(c, q.x, 408, 9, 9, q.done ? '#6cae3c' : '#fff', '#5b2c0f', 3);
      }
    };
    return s;
  }

  // drag up and down to toss, coat or blend
  function shake(ids, color, title, strokes = 8) {
    let held = false, y = 250, turn = 250, dir = 0, count = 0, offset = 0;
    const s = {
      title, par: 5, result: null,
      down(x, py) { held = true; turn = py; offset = y - py; dir = 0; },
      move(x, py) {
        if (!held || s.result != null) return;
        y = clamp(py + offset, 180, 320);
        const d = py - turn;
        if (dir >= 0 && d < -55) { dir = -1; turn = py; count++; Sound.play('thunk'); }
        else if (dir <= 0 && d > 55) { dir = 1; turn = py; count++; Sound.play('thunk'); }
        else if ((dir < 0 && py < turn) || (dir > 0 && py > turn)) turn = py;
        if (count >= strokes) s.result = 1;
      },
      up() { held = false; },
      peek: () => ({ type: 'shake' }),
      draw(c, t) {
        Art.oval(c, 360, 404, 110, 18, 'rgba(0,0,0,.2)');
        Art.rect(c, 270, y - 100, 180, 210, 'rgba(225,240,248,.75)', 36, '#56646f', 6);
        Art.rect(c, 290, y - 128, 140, 34, '#c4532f', 10, '#6e2410', 5);
        if (color) Art.rect(c, 280, y + 10, 160, 90, color, 24);
        Food.sharp(c, h => {
          for (let k = 0; k < 9; k++) {
            const jump = held && s.result == null ? Math.sin(t * 22 + k * 1.7) * 26 : 0;
            food(h, ids[k % ids.length], 310 + (k % 3) * 50, y - 25 + Math.floor(k / 3) * 42 + jump, 0.8);
          }
        });
        Art.rect(c, 230, 420, 260, 14, '#fff', 7, '#5b2c0f', 3); if (count) Art.rect(c, 232, 422, 256 * Math.min(1, count / strokes), 10, '#6cae3c', 5);
        if (s.result == null && count < 3) { Mini.tip(520, 190, -Math.PI / 2, held ? '' : 'Drag up'); Mini.tip(520, 330, Math.PI / 2, held ? '' : '& down'); }
      }
    };
    return s;
  }

  // brush sauce or batter over every bit
  function brush(id, color, title) {
    const cx = 360, cy = 290, cells = [];
    for (let y = -60; y <= 60; y += 30) for (let x = -130; x <= 130; x += 32) if ((x / 142) ** 2 + (y / 72) ** 2 <= 1) cells.push({ x: cx + x, y: cy + y, on: false });
    let held = false, mx = 580, my = 190, sound = 0, plain = null, coated = null;
    const picture = () => { const p = document.createElement('canvas'); p.width = 1440; p.height = 880; return p; };
    // the food on its own, so the coating can be clipped to its shape
    const prepare = () => {
      plain = picture(); coated = picture();
      const g = plain.getContext('2d'); g.scale(2, 2); Food.item(g, id, cx, cy, 4);
      for (let i = cells.length - 1; i >= 0; i--) if (g.getImageData(cells[i].x * 2, cells[i].y * 2, 1, 1).data[3] < 128) cells.splice(i, 1);
    };
    const paint = () => {
      if (s.result != null) return;
      let fresh = false;
      for (const k of cells) if (!k.on && dist(mx, my, k.x, k.y) < 36) k.on = fresh = true;
      if (fresh && sound <= 0) { sound = 0.14; Sound.play('splash'); }
      if (cells.filter(k => k.on).length >= cells.length * 0.9) s.result = 1;
    };
    const s = {
      title, par: 5, result: null,
      down(x, y) { held = true; mx = x; my = y; paint(); },
      move(x, y) { mx = x; my = y; if (held) paint(); },
      up() { held = false; },
      update(dt) { sound -= dt; },
      peek: () => ({ type: 'brush', cells: cells.filter(k => !k.on).map(k => [k.x, k.y]) }),
      draw(c) {
        Art.rect(c, 160, 190, 400, 200, '#c3cad2', 22, '#4a515b', 6);
        if (!plain) prepare();
        const g = coated.getContext('2d');
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 1440, 880); g.drawImage(plain, 0, 0);
        g.setTransform(2, 0, 0, 2, 0, 0); g.globalCompositeOperation = 'source-atop';
        g.globalAlpha = 0.74; for (const k of cells) if (k.on) Art.oval(g, k.x, k.y, 27, 24, color);
        g.globalAlpha = 1; for (const k of cells) if (k.on) Food.gloss(g, k.x - 8, k.y - 8, 6, 3, 0.4);
        Food.sharp(c, h => h.drawImage(coated, 0, 0, 720, 440));
        c.strokeStyle = '#8a5428'; c.lineWidth = 16; c.beginPath(); c.moveTo(mx + 18, my - 18); c.lineTo(mx + 96, my - 96); c.stroke();
        c.save(); c.translate(mx, my); c.rotate(-Math.PI / 4); Art.rect(c, -20, -22, 40, 44, color, 8, '#3b2010', 4); c.restore();
        const done = cells.filter(k => k.on).length / cells.length;
        Art.rect(c, 230, 410, 260, 16, '#fff', 8, '#5b2c0f', 3); if (done > 0) Art.rect(c, 232, 412, 256 * Math.min(1, done / 0.9), 12, '#6cae3c', 6);
        if (s.result == null && done < 0.3) Mini.tip(cells[0].x - 40, cells[0].y, 0, held ? '' : 'Drag to coat');
      }
    };
    return s;
  }

  // smack down each bump: tenderising, patties and dough
  function pound(id, title, hand) {
    const bumps = [[300, 270], [420, 305], [355, 250], [270, 315], [445, 260], [360, 325]].map(([x, y]) => ({ x, y, flat: false }));
    let i = 0, mx = 560, my = 170, swing = 0, misses = 0;
    const s = {
      title, par: 6, result: null,
      down(x, y) {
        mx = x; my = y; swing = 0.16;
        if (s.result != null) return;
        if (dist(x, y, bumps[i].x, bumps[i].y) < 52) { bumps[i].flat = true; i++; Sound.play('chop'); if (i >= bumps.length) s.result = clamp(1 - misses * 0.09, 0.45, 1); }
        else { misses++; Sound.play('thunk'); }
      },
      move(x, y) { mx = x; my = y; },
      update(dt) { swing -= dt; },
      peek: () => i < bumps.length ? { type: 'pound', at: [bumps[i].x, bumps[i].y] } : null,
      draw(c, t) {
        Art.rect(c, 150, 190, 420, 210, '#d9a867', 22, '#8a5a33', 6);
        const squash = i / bumps.length;
        Food.sharp(c, h => {
          if (id !== 'flour') return food(h, id, 360, 292, 4 + squash * 1.2);
          Food.ball(h, 360, 292, 120 + squash * 60, 82 - squash * 8, '#f0dcae', '#a8874e', 3.5);
          Food.specks(h, 70, 93, 360, 292, 105 + squash * 50, 66, 'rgba(255,252,240,.8)', 2.2); Food.gloss(h, 318, 258, 34, 15, 0.4);
        });
        if (s.result == null) { const b = bumps[i], p = 1 + Math.sin(t * 8) * 0.08; Art.oval(c, b.x, b.y, 38 * p, 30 * p, 'rgba(255,230,60,.5)', '#ffd21f', 5); Mini.tip(b.x, b.y - 46, Math.PI / 2, i ? '' : 'Click'); }
        Food.sharp(c, h => { for (const b of bumps) if (b.flat) Art.oval(h, b.x, b.y, 26, 12, 'rgba(60,20,0,.14)'); });
        c.save(); c.translate(mx + 24, my - 24); c.rotate(swing > 0 ? -0.9 : 0.1);
        if (hand) Art.emoji(c, '✊', 0, 0, 84);
        else { Art.rect(c, -6, -10, 16, 100, '#8a5428', 6, '#5b2c0f', 3); Art.rect(c, -38, -46, 80, 48, '#b9c0c9', 10, '#565f6a', 5); }
        c.restore();
      }
    };
    return s;
  }

  // swipe up to spin the dough into the air; it stretches as it flies
  function toss(n, title) {
    const cx = 360, rest = 306, AIR = 0.55;
    let i = 0, air = -1, grab = null, weak = 0, spin = 0;
    const throwIt = power => { if (air >= 0 || i >= n) return; if (power < 90) weak++; air = 0; grab = null; Sound.play('splash'); };
    const s = {
      title, par: 5, result: null,
      down(x, y) { if (air < 0 && s.result == null) grab = y; },
      move(x, y) { if (grab != null && grab - y > 100) throwIt(grab - y); },
      up(x, y) { if (grab != null && grab - y > 40) throwIt(grab - y); grab = null; },
      update(dt) {
        if (air < 0) return;
        air += dt; spin += dt * 15;
        if (air >= AIR) { air = -1; i++; Sound.play('thunk'); if (i >= n) s.result = clamp(1 - weak * 0.15, 0.45, 1); }
      },
      peek: () => air < 0 && i < n ? { type: 'toss', from: [cx, rest], to: [cx, rest - 170] } : null,
      draw(c) {
        const up = air >= 0 ? Math.sin(air / AIR * Math.PI) : 0, grown = Math.min(n, i + (air >= 0 ? air / AIR : 0)), r = 72 + grown * 27, y = rest - up * 170;
        Art.oval(c, cx, rest + 62, r * (1.15 - up * 0.3), 24 - up * 8, 'rgba(90,45,10,.3)');
        Food.sharp(c, h => {
          Food.specks(h, 80, 99, cx, rest + 40, 210, 60, 'rgba(255,252,240,.75)', 2.4);
          const sx = air >= 0 ? 0.86 + 0.14 * Math.cos(spin) : 1;
          Food.ball(h, cx, y, r * sx, r * (0.5 - up * 0.12), '#f0d59c', '#a8823f', 4);
          Food.ball(h, cx, y, r * sx * 0.8, r * (0.38 - up * 0.09), '#f6e3b4', '#d9b978', 1.5);
          for (let k = 0; k < 7; k++) { const a = spin + k * 0.9; Food.ball(h, cx + Math.cos(a) * r * sx * 0.6, y + Math.sin(a) * r * 0.26 * (1 - up * 0.2), 5, 3, '#fff6dc', '#d9b978', 1); }
          Food.gloss(h, cx - r * 0.35, y - r * 0.18, r * 0.2, r * 0.07, 0.45);
        });
        for (let k = 0; k < n; k++) Art.oval(c, 330 + k * 30, 414, 10, 10, k < i ? '#6cae3c' : '#fff', '#5b2c0f', 3);
        if (s.result == null && air < 0) Mini.tip(cx + r + 34, rest - 20, -Math.PI / 2, i ? '' : 'Swipe up');
      }
    };
    return s;
  }

  // drag the mat up to roll, then click each line to slice the roll
  function roll(title) {
    const cuts = [284, 334, 386, 436].map(x => ({ x, done: false }));
    let phase = 'roll', k = 0, from = null, off = 0;
    const next = () => cuts.find(q => !q.done);
    const s = {
      title, par: 7, result: null,
      down(x, y) {
        if (s.result != null) return;
        if (phase === 'roll') { from = { y, k }; return; }
        const q = cuts.filter(q => !q.done).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
        q.done = true; off += Math.min(1, Math.max(0, Math.abs(q.x - x) - 4) / 36); Sound.play('chop');
        if (!next()) s.result = clamp(1 - off / cuts.length * 0.8, 0.45, 1);
      },
      move(x, y) {
        if (phase !== 'roll' || !from) return;
        k = clamp(from.k + (from.y - y) / 160, 0, 1);
        if (k >= 1) { phase = 'slice'; from = null; Sound.play('thunk'); }
      },
      up() { from = null; },
      peek: () => phase === 'roll' ? { type: 'roll', from: [360, 362], to: [360, 180] } : next() ? { type: 'slice', at: [next().x, 280] } : null,
      draw(c) {
        Art.rect(c, 190, 160, 340, 240, '#cfb670', 10, '#8a7436', 5);
        for (let x = 206; x < 520; x += 22) Art.rect(c, x, 164, 4, 232, '#b59a52');
        if (phase === 'roll') {
          const edge = 374 - k * 160, h = 24 + k * 46;
          Art.rect(c, 224, 188, 272, Math.max(0, edge - 188), '#22392a', 6, '#10201a', 4);
          if (edge > 214) {
            Art.rect(c, 234, 198, 252, edge - 204, '#f7f4ea', 8);
            Food.sharp(c, h2 => { if (edge > 300) for (let x = 262; x <= 458; x += 49) { food(h2, 'fish_fillet', x, 262, 0.55); food(h2, 'chopped_carrot', x + 22, 292, 0.45); } });
          }
          Art.rect(c, 220, edge - h / 2, 280, h, '#2c4a36', h / 2, '#10201a', 4);
          Art.rect(c, 214, edge + h / 2 - 6, 292, 14, '#cfb670', 6, '#8a7436', 3);
          if (s.result == null && k < 0.3) Mini.tip(522, edge - 40, -Math.PI / 2, from ? '' : 'Drag up');
        } else {
          const y = 280;
          Art.rect(c, 232, y - 36, 256, 72, '#2c4a36', 26, '#10201a', 5);
          Art.rect(c, 244, y - 28, 232, 12, 'rgba(255,255,255,.14)', 6);
          for (const x of [236, 484]) { Art.oval(c, x, y, 17, 35, '#f8f6ee', '#10201a', 6); Art.oval(c, x, y, 8, 14, '#f4a989'); Art.oval(c, x + 1, y + 16, 5, 7, '#f5912a'); }
          for (const q of cuts) {
            if (q.done) { Art.rect(c, q.x - 7, y - 40, 14, 80, '#e6d6ae'); Art.oval(c, q.x - 6, y, 6, 32, '#f8f6ee', '#10201a', 3); Art.oval(c, q.x + 6, y, 6, 32, '#f8f6ee', '#10201a', 3); }
            else { c.setLineDash([9, 7]); c.lineWidth = 4; c.strokeStyle = '#ffd21f'; c.beginPath(); c.moveTo(q.x, y - 50); c.lineTo(q.x, y + 50); c.stroke(); c.setLineDash([]); }
          }
          const q = next();
          if (q && s.result == null) Mini.tip(q.x, y - 56, Math.PI / 2, 'Click');
        }
      }
    };
    return s;
  }

  // ---- what each dish asks you to do ----------------------------------------
  const STEPS = {
    salad: () => [add('bowl', ['chopped_lettuce', 'chopped_tomato'], 'Drag the greens into the bowl'), pour('#d9b53a', 0.45, 'Add the dressing', 'Dressing'), shake(['chopped_lettuce', 'chopped_tomato'], null, 'Toss the salad!')],
    eggs: () => [crack(2, 'Crack the eggs'), stir('#fff1c2', '#ffd23a', 4, 'Whisk them up', ['yolk', 'yolk'])],
    soup: () => [add('pot', ['chopped_tomato', 'chopped_tomato', 'chopped_onion'], 'Into the pot'), pour('#e8a23a', 0.7, 'Pour in the stock', 'Stock'), stir('#e8a23a', '#d8402c', 4, 'Stir the soup', ['chopped_tomato', 'chopped_onion', 'chopped_tomato'])],
    grilled_fish: () => [season('fish_fillet', 'Season the fish'), add('pan', ['fish_fillet', 'chopped_lettuce'], 'Lay it in the pan')],
    shake: () => [pour('#fbf7ea', 0.6, 'Pour the milk', 'Milk'), shake(['milk'], '#fbf7ea', 'Blend it!', 10), pour('#fff3d6', 0.85, 'Fill the glass', 'Fill')],
    chips: () => [brush('fish_fillet', '#f1d27a', 'Coat the fish in batter'), add('fryer', ['fish_fillet', 'chopped_potato', 'chopped_potato'], 'Lower them into the oil')],
    wings: () => [shake(['chicken_wings', 'flour'], null, 'Shake the wings in flour'), add('fryer', ['chicken_wings'], 'Into the fryer')],
    drums: () => [brush('drumsticks', '#b2521c', 'Brush on the glaze'), add('pan', ['drumsticks', 'chopped_onion'], 'Into the pan')],
    roast: () => [season('chicken_breast', 'Season the chicken'), add('tray', ['chicken_breast', 'chopped_carrot', 'chopped_potato'], 'Arrange the roasting tray')],
    steak: () => [pound('steak', 'Tenderise the steak'), season('steak', 'Season it well'), add('pan', ['steak', 'chopped_potato'], 'Sizzle time')],
    burger: () => [pound('ground_beef', 'Shape the patty', true), add('pan', ['ground_beef', 'bun'], 'Grill the patty, toast the bun'), add('plate', ['chopped_lettuce', 'chopped_tomato'], 'Set out the toppings')],
    ribs: () => [season('ribs', 'Rub in the spices'), brush('ribs', '#8c2b14', 'Mop on the BBQ sauce'), add('pan', ['ribs', 'chopped_onion'], 'On the grill')],
    salmon: () => [season('salmon_fillet', 'Season the salmon'), add('pan', ['salmon_fillet', 'chopped_carrot'], 'Skin side down')],
    cheeseburger: () => [pound('ground_beef', 'Shape the patty', true), add('pan', ['ground_beef', 'bun'], 'Grill the patty, toast the bun'), add('plate', ['cheese', 'chopped_tomato'], 'Set out the toppings')],
    surf: () => [pound('steak', 'Tenderise the steak'), season('tuna_steak', 'Season the tuna'), add('pan', ['steak', 'tuna_steak', 'chopped_carrot'], 'Surf, meet turf')],
    pizza: () => [toss(3, 'Spin the dough'), brush('pizza_base', '#c8371f', 'Spread the sauce'), add('pizza', ['cheese', 'chopped_tomato'], 'Add the toppings')],
    sushi: () => [add('mat', ['rice', 'fish_fillet', 'chopped_carrot'], 'Lay out the fillings'), roll('Roll it, then slice')],
    bun: () => [add('bowl', ['flour', 'egg'], 'Flour and egg into the bowl'), pour('#fbf7ea', 0.35, 'Add a splash of water', 'Water'), pound('flour', 'Knead the dough', true)],
    cheese: () => [pour('#fbf7ea', 0.75, 'Pour the milk', 'Milk'), stir('#fbf7ea', '#f6cf55', 5, 'Stir until it curdles')]
  };

  function kitchen(c) {
    Art.rect(c, 0, 0, 720, 440, '#f3e3bd');
    c.strokeStyle = '#e2cb99'; c.lineWidth = 3;
    for (let x = 0; x <= 720; x += 48) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 144); c.stroke(); }
    for (let y = 48; y <= 144; y += 48) { c.beginPath(); c.moveTo(0, y); c.lineTo(720, y); c.stroke(); }
    Art.rect(c, 0, 144, 720, 296, '#b9783f'); Art.rect(c, 0, 144, 720, 14, '#8a5228');
    c.strokeStyle = 'rgba(90,45,10,.25)'; for (let y = 196; y < 440; y += 56) { c.beginPath(); c.moveTo(0, y); c.lineTo(720, y); c.stroke(); }
  }
  function headChef(c, mood, t) {   // that is you, at work
    c.save(); c.translate(652, 112 - (mood > 0 ? Math.abs(Math.sin(t * 9)) * 10 : 0)); c.scale(1.7, 1.7);
    Art.chef(c, { x: 0, y: 0, dir: 'down', step: 0 });
    c.restore();
    if (mood > 0) for (let i = 0; i < 3; i++) Art.emoji(c, '💛', 596 + i * 56, 40 + Math.sin(t * 6 + i * 2) * 10, 24);
    if (mood < 0) Art.emoji(c, '💧', 694, 52 + Math.sin(t * 6) * 4, 30);
  }

  // play the dish from first gesture to last; `done(skill)` when finished, `cancel()` if the window is closed early
  function run(id, isPrep, done, cancel) {
    const r = isPrep ? PREPS[id] : RECIPES[id];
    const list = STEPS[id](), scores = [];
    let step = list[0], t = 0, pause = 0, final = null;
    const live = () => !g.over() && pause <= 0;
    const g = {
      cancel, cooking: true,
      down(x, y) { if (live()) step.down?.(x, y); }, move(x, y) { if (live()) step.move?.(x, y); }, up(x, y) { if (live()) step.up?.(x, y); },
      peek: () => (live() && step.result == null ? step.peek() : null),
      update(dt) {
        if (g.over()) return;
        if (pause > 0) {
          if ((pause -= dt) > 0) return;
          if (scores.length < list.length) { step = list[scores.length]; t = 0; }
          else { final = scores.reduce((a, b) => a + b, 0) / scores.length; Sound.play('bell'); g.finish(() => done(final), 1200); }
          return;
        }
        t += dt; step.update?.(dt);
        if (step.result != null) {
          const q = clamp(step.result - Math.max(0, t - step.par) * 0.035, 0.3, 1);
          scores.push(q); pause = 0.9; Sound.play(q >= 0.55 ? 'good' : 'thunk');
        }
      },
      draw(c, time) {
        kitchen(c);
        const last = scores[scores.length - 1];
        headChef(c, pause > 0 || final != null ? (last >= 0.75 ? 1 : last < 0.55 ? -1 : 0) : 0, time);
        step.draw(c, time);
        for (let i = 0; i < list.length; i++) { if (i < scores.length) Art.emoji(c, '⭐', 30 + i * 34, 28, 26); else Art.oval(c, 30 + i * 34, 28, 10, 10, '#fff6dc', '#7a3f14', 4); }
        if (final != null) {
          Art.rect(c, 168, 158, 384, 158, '#4c1d0c', 20); Art.rect(c, 176, 164, 368, 144, '#d9773b', 14); Art.rect(c, 196, 182, 328, 108, '#74251d', 8, '#b9c5d4', 7);
          for (const [x, y, sx, sy] of [[168, 158, 1, 1], [552, 158, -1, 1], [168, 316, 1, -1], [552, 316, -1, -1]]) { c.beginPath(); [[0, 0], [46, 2], [42, 16], [16, 16], [15, 42], [2, 46]].forEach(([px, py], i) => i ? c.lineTo(x + px * sx, y + py * sy) : c.moveTo(x, y)); c.closePath(); c.fillStyle = '#a9b6c6'; c.fill(); c.strokeStyle = '#2c3240'; c.lineWidth = 4; c.stroke(); }
          Mini.say(final >= 0.9 ? 'DELICIOUS!' : final >= 0.7 ? 'TASTY!' : final >= 0.5 ? 'NOT BAD' : 'IT’LL DO', 360, 213, 40, '#ffe066');
          const stars = final >= 0.85 ? 3 : final >= 0.6 ? 2 : 1;
          for (let i = 0; i < 3; i++) Art.emoji(c, i < stars ? '⭐' : '▫️', 300 + i * 60, 266, 44);
        } else {
          Mini.banner(c, step.title, 52);
          if (pause > 0) Mini.say(`${UI.grade(last).toUpperCase()}!`, 360, 122, 44, last >= 0.55 ? '#ffe066' : '#ffb4a0');
        }
      }
    };
    Mini.run(isPrep ? r.n : `Making ${r.n}`, 'Do what the sign says. Neat, quick moves earn more stars.', g);
  }

  // ---- the stovetop: swipe up on a pan to flip it, down to serve it ----------
  const W = 720, H = 270, SLOT = 180, flips = new WeakMap();
  const offset = () => (W - burnerCount() * SLOT) / 2;
  const layers = new WeakMap();
  function stovetop() {
    const cv = el('canvas', { class: 'stovetop', width: W, height: H });
    let press = null;
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - cv.clientLeft) * W / cv.clientWidth, (e.clientY - r.top - cv.clientTop) * H / cv.clientHeight]; };
    cv.addEventListener('pointerdown', e => {
      const [x, y] = at(e), i = Math.floor((x - offset()) / SLOT);
      press = S.burners[i] && i < burnerCount() ? { i, y, used: false } : null;
      if (press) cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', e => {
      if (!press || press.used) return;
      const dy = at(e)[1] - press.y, b = S.burners[press.i];
      if (!b) return;
      if (dy < -35) { press.used = true; if (b.flipped == null) { flips.set(b, performance.now()); Kitchen.flip(press.i); } }
      else if (dy > 45) { press.used = true; Kitchen.takeOff(press.i); }
    });
    cv.addEventListener('pointerup', () => { if (press && !press.used) UI.toast('Swipe up on the pan to flip, down to serve.'); press = null; });
    drawStove(cv);
    return cv;
  }
  function drawStove(cv) {
    if (!layers.has(cv)) layers.set(cv, Art.layered(cv, W, H));
    const view = layers.get(cv), s = view.begin(), now = performance.now(), t = now / 1000;
    const words = [], arrows = [], left = offset(), burnAt = Kitchen.burnAt();
    Art.rect(s, 0, 0, W, H, '#3f434c'); Art.rect(s, 0, 0, W, 10, '#8b939e');
    for (let i = 0; i < burnerCount(); i++) {
      const cx = left + SLOT * i + SLOT / 2, b = S.burners[i];
      Art.oval(s, cx, 108, 64, 42, '#23262d', '#6b727e', 6);
      if (!b) { words.push(['Free burner', cx, 108, 15, '#cfd5dc']); continue; }
      const burnt = b.p >= burnAt, ready = b.p >= 0.9;
      for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; Art.oval(s, cx + Math.cos(a) * 66, 110 + Math.sin(a) * 42 - Math.abs(Math.sin(t * 9 + k)) * 6, 6, 9, k % 2 ? '#ff9a2e' : '#ffd23f'); }
      Art.rect(s, cx + 40, 118, 46, 18, '#4a2f1d', 8); Art.oval(s, cx, 100, 66, 40, '#565d69', '#1c1f25', 6); Art.oval(s, cx, 98, 54, 31, '#2f333b');
      const k = clamp((now - (flips.get(b) || -1e9)) / 500, 0, 1), lift = Math.sin(k * Math.PI) * 70;
      const ids = Object.keys((b.prep ? PREPS : RECIPES)[b.id].need);
      s.save(); s.translate(cx, 98 - lift); s.scale(1, k < 1 ? Math.cos(k * Math.PI * 2) || 0.1 : 1);
      Food.sharp(s, h => {
        if (b.id === 'eggs') for (const [a, d, r] of [[-22, -4, 17], [0, -10, 19], [21, -2, 16], [-8, 8, 18], [13, 9, 14]]) Food.ball(h, a, d, r, r * 0.65, '#ffd23f', '#d99a10', 1.8);
        else if (b.id === 'soup' || b.id === 'cheese') {
          const soup = b.id === 'soup'; Food.ball(h, 0, 0, 50, 27, soup ? '#d8402c' : '#f4dc7e', soup ? '#8e1f14' : '#c9a63a', 2);
          for (let n = 0; n < 5; n++) { const a = n * 1.9 + t * 1.3; Food.ball(h, Math.cos(a) * 26, Math.sin(a) * 13, 6, 4, soup ? '#f08a66' : '#fff6d8', soup ? '#a8321f' : '#d9bd55', 1); }
          Food.gloss(h, -20, -10, 15, 5, 0.35, -0.2);
        } else if (b.id === 'pizza') { food(h, 'pizza', 0, 0, 1.45);
        } else if (b.id === 'bun') { food(h, 'bun', -24, 0, 0.9); food(h, 'bun', 24, 2, 0.9); }
        else ids.slice(0, 3).forEach((id, n) => food(h, id, (n - (Math.min(3, ids.length) - 1) / 2) * 30, (n % 2) * 6 - 3, 0.95));
      });
      s.restore();
      // browning, then charring
      s.globalAlpha = burnt ? 0.82 : clamp(b.p - 0.35, 0, 0.9) * 0.42; Food.sharp(s, h => Art.oval(h, cx, 98 - lift, 46, 24, burnt ? '#17100c' : '#8a4a12')); s.globalAlpha = 1;
      for (let n = 0; n < 4; n++) { const rise = (t * 34 + n * 19) % 52; s.globalAlpha = (1 - rise / 52) * (burnt ? 0.9 : 0.55); Art.oval(s, cx - 30 + n * 20 + Math.sin(t * 3 + n) * 6, 74 - rise, burnt ? 11 : 7, burnt ? 11 : 7, burnt ? '#1b1b1b' : '#fff'); }
      s.globalAlpha = 1;
      const bx = cx - 76, scale = v => bx + clamp(v / 1.8, 0, 1) * 152;
      Art.rect(s, bx, 164, 152, 18, '#fff', 6, '#111', 3);
      Art.rect(s, scale(0.4), 166, scale(0.65) - scale(0.4), 14, '#ffd23f'); Art.rect(s, scale(0.9), 166, scale(1.12) - scale(0.9), 14, '#6cc84a');
      Art.rect(s, scale(b.p) - 3, 158, 7, 30, '#c4321f', 2);
      Art.oval(s, cx, 226, 60, 22, '#fbf8f0', '#a99c86', 4);
      words.push([(b.prep ? PREPS[b.id].n.replace(/^\w+ /, '') : RECIPES[b.id].n).replace(/^./, m => m.toUpperCase()), cx, 27, 15, '#fff']);
      words.push([burnt ? 'Burnt! Swipe ↓' : ready ? 'Swipe ↓ to serve' : b.flipped != null ? 'Flipped ✓' : b.p >= 0.4 && b.p <= 0.65 ? (b.id === 'pizza' ? 'Swipe ↑ TURN!' : 'Swipe ↑ FLIP!') : 'Cooking…', cx, 256, 15, burnt ? '#ff9c86' : ready ? '#a6f07e' : '#ffe066']);
      if (Guide.on() && Guide.current()) {
        const bounce = Math.abs(Math.sin(t * 5)) * 10;
        if (ready) arrows.push([cx + 62, 205 + bounce, Math.PI / 2]);
        else if (b.flipped == null && b.p >= 0.4 && b.p <= 0.65) arrows.push([cx + 62, 72 - bounce, -Math.PI / 2]);
      }
    }
    const c = view.end();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const [text, x, y, size, color] of words) { c.font = `700 ${size}px "Segoe UI"`; c.lineWidth = 4; c.strokeStyle = 'rgba(30,15,5,.9)'; c.strokeText(text, x, y); c.fillStyle = color; c.fillText(text, x, y); }
    for (const [x, y, a] of arrows) Guide.arrow(c, x, y, a, 1.1);
  }

  return { run, stovetop, drawStove, food, has: id => !!STEPS[id] };
})();
