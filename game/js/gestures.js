'use strict';
// More hands-on cooking moves, used by cooking.js: grating, juicing, rolling out, piping, scooping, crimping and pulling noodles.
// Each has the same shape as the ones there: title, par seconds, down/move/up/update/draw, peek() for tests and `result` (0..1) once done.
const Gesture = (() => {
  const TAU = Math.PI * 2, CREAM = '#ffb9cb';
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const meter = (c, k) => { Art.rect(c, 230, 414, 260, 14, '#fff', 7, '#5b2c0f', 3); if (k > 0.02) Art.rect(c, 232, 416, 256 * Math.min(1, k), 10, '#6cae3c', 5); };
  // counts strokes: each time the pointer turns round after travelling far enough
  function strokes(far, onStroke) {
    let turn = 0, dir = 0;
    return {
      start(v) { turn = v; dir = 0; },
      to(v) {
        const d = v - turn;
        if (dir >= 0 && d < -far) { dir = -1; turn = v; onStroke(); }
        else if (dir <= 0 && d > far) { dir = 1; turn = v; onStroke(); }
        else if ((dir < 0 && v < turn) || (dir > 0 && v > turn)) turn = v;
      }
    };
  }
  const zigzag = (n, a, b, at) => Array.from({ length: n }, (_, i) => at(i % 2 ? b : a));

  // rub the block up and down the grater
  function grate(id, title, onto, n = 8) {
    const x = 360, top = 128, low = 262;
    let held = false, y = 190, offset = 0, count = 0;
    const shreds = [];
    const rub = strokes(48, () => { count++; Sound.play('scrape'); for (let i = 0; i < 9; i++) shreds.push({ x: x + rnd(-66, 66), y: 300, land: 352 + rnd(-13, 13), a: rnd(0, 3), l: rnd(9, 17) }); if (count >= n) s.result = 1; });
    const s = {
      title, par: 5, result: null,
      down(px, py) { held = true; offset = y - py; rub.start(py); },
      move(px, py) { if (!held || s.result != null) return; y = clamp(py + offset, top, low); rub.to(py); },
      up() { held = false; },
      update(dt) { for (const q of shreds) q.y = Math.min(q.land, q.y + 380 * dt); },
      peek: () => ({ type: 'grate', path: [[x, 200], ...zigzag(n + 3, 130, 260, v => [x, v])] }),
      draw(c) {
        Tools.vessel(c, 'plate', x, 356, 150, 44);
        Food.sharp(c, h => {
          Food.item(h, onto, x, 350, 1.9);
          for (const q of shreds) { h.save(); h.translate(q.x, q.y); h.rotate(q.a); h.beginPath(); h.roundRect(-q.l / 2, -2.4, q.l, 4.8, 2.4); h.fillStyle = '#ffd95c'; h.fill(); h.strokeStyle = '#c4901c'; h.lineWidth = 1; h.stroke(); h.restore(); }
        });
        Tools.grater(c, x, 82, 176, 224);
        Food.sharp(c, h => Food.item(h, id, x, y, 1.75 - 0.75 * count / n));
        meter(c, count / n);
        if (s.result == null && count < 3) { Mini.tip(x + 150, 138, -Math.PI / 2, held ? '' : 'Rub up and down'); Mini.tip(x + 150, 292, Math.PI / 2); }
      }
    };
    return s;
  }

  // pull the lever right down, three times
  function press(id, color, title, n = 3) {
    const hx = 540, up0 = 128, down0 = 300;
    let k = 0, grab = false, armed = true, count = 0, drip = 0;
    const s = {
      title, par: 5, result: null,
      down(x, y) { if (dist(x, y, hx, up0 + (down0 - up0) * k) < 80) grab = true; },
      move(x, y) {
        if (!grab || s.result != null) return;
        k = clamp((y - up0) / (down0 - up0), 0, 1);
        if (k > 0.94 && armed) { armed = false; count++; drip = 0.7; Sound.play('splash'); Mini.juice(300, 268, [color, '#ffd29a'], 16, { spread: 130, lift: 180, size: 4 }); if (count >= n) s.result = 1; }
        if (k < 0.35) armed = true;
      },
      up() { grab = false; },
      update(dt) { drip -= dt; if (!grab) { k = Math.max(0, k - dt * 3.4); if (k < 0.35) armed = true; } },
      peek: () => (k < 0.1 ? { type: 'press', from: [hx, up0], to: [hx, down0 + 10] } : null),
      draw(c) {
        const fill = Math.min(1, (count - (drip > 0 ? drip : 0) * 0.6) / n);
        Tools.juicer(c, 300, k, hx, up0 + (down0 - up0) * k, color, Math.max(0, fill), drip > 0);
        Food.sharp(c, h => { if (count < n) for (const [dx, a] of [[-26, -0.4], [4, 0.2], [30, 0.5]]) { h.save(); h.translate(300 + dx, 204 + k * 18); h.scale(1, 1 - k * 0.45); h.rotate(a); Food.item(h, id, 0, 0, 1.05); h.restore(); } });
        for (let i = 0; i < n; i++) Art.oval(c, 330 + i * 30, 420, 10, 10, i < count ? '#6cae3c' : '#fff', '#5b2c0f', 3);
        if (s.result == null) Mini.tip(hx + 52, up0 + (down0 - up0) * k + 20, Math.PI / 2, grab ? '' : count ? 'Again' : 'Pull down');
      }
    };
    return s;
  }

  // roll the pin back and forth until the dough is thin
  function rollOut(title, color = '#f0dcae', n = 7) {
    const cx = 360, cy = 276;
    let held = false, y = 210, offset = 0, count = 0, spin = 0, last = 0;
    const roll = strokes(58, () => { count++; Sound.play('thunk'); if (count >= n) s.result = 1; });
    const s = {
      title, par: 5, result: null,
      down(px, py) { held = true; offset = y - py; last = py; roll.start(py); },
      move(px, py) { if (!held || s.result != null) return; spin += (py - last) * 0.05; last = py; y = clamp(py + offset, 182, 366); roll.to(py); },
      up() { held = false; },
      peek: () => ({ type: 'rollout', path: [[cx, 270], ...zigzag(n + 3, 190, 356, v => [cx, v])] }),
      draw(c) {
        const k = count / n, rx = 92 + k * 104, ry = 66 + k * 40;
        Art.rect(c, 120, 158, 480, 238, '#d9a867', 22, '#8a5a33', 6);
        Food.sharp(c, h => {
          Food.specks(h, 110, 77, cx, cy, 210, 96, 'rgba(255,252,240,.8)', 2.4);
          Art.oval(h, cx + 5, cy + 9, rx, ry, 'rgba(90,45,10,.25)');
          Food.ball(h, cx, cy, rx, ry, color, Food.tone(color, -0.35), 3.5);
          Food.gloss(h, cx - rx * 0.4, cy - ry * 0.45, rx * 0.22, ry * 0.12, 0.4);
        });
        Tools.pin(c, cx, y, spin);
        meter(c, k);
        if (s.result == null && count < 3) { Mini.tip(636, 214, -Math.PI / 2, held ? '' : 'Roll up and down'); Mini.tip(636, 376, Math.PI / 2); }
      }
    };
    return s;
  }

  // piped cream round the top of a cake centred on (cx, cy)
  const ringSpots = (cx, cy, on = 0) => Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU - Math.PI / 2; return { x: cx + Math.cos(a) * 124, y: cy + Math.sin(a) * 62, on }; });
  function swirls(h, cx, cy, spots = ringSpots(cx, cy, 1), color = CREAM) {
    for (const p of [...spots].sort((a, b) => a.y - b.y)) {
      if (!p.on) { h.setLineDash([5, 5]); Art.oval(h, p.x, p.y, 17, 13, 'rgba(255,230,60,.3)', '#d99a10', 2.5); h.setLineDash([]); continue; }
      for (let i = 0; i < 4; i++) Food.ball(h, p.x, p.y + 4 - i * 6 * p.on, (19 - i * 4.6) * p.on, (13 - i * 3) * p.on, color, '#c4607c', 1.6);
    }
  }
  // the glass with its scoops in
  const sundae = (c, x, y, n) => Tools.coupe(c, x, y, h => { for (let i = 0; i < n; i++) { const [dx, dy] = [[-30, -14], [30, -14], [0, -48]][i % 3]; Tools.ice(h, x + dx, y + dy, 38, i === 1 ? '#ffc2d2' : '#fff3dc'); } });

  // squeeze a swirl of cream onto every spot round the cake
  function pipe(title, color = CREAM) {
    const cx = 360, cy = 276, spots = ringSpots(cx, cy);
    let held = false, mx = 560, my = 150, sound = 0;
    const put = () => {
      if (s.result != null) return;
      for (const p of spots) if (!p.on && dist(mx, my, p.x, p.y) < 32) { p.on = 0.01; if (sound <= 0) { sound = 0.12; Sound.play('splash'); } }
      if (spots.every(p => p.on)) s.result = 1;
    };
    const s = {
      title, par: 6, result: null,
      down(x, y) { held = true; mx = x; my = y; put(); },
      move(x, y) { mx = x; my = y; if (held) put(); },
      up() { held = false; },
      update(dt) { sound -= dt; for (const p of spots) if (p.on) p.on = Math.min(1, p.on + dt * 5); },
      peek: () => ({ type: 'pipe', path: spots.filter(p => !p.on).map(p => [p.x, p.y]) }),
      draw(c, t) {
        Tools.vessel(c, 'cake', cx, cy, 168, 88);
        Food.sharp(c, h => swirls(h, cx, cy, spots, color));
        Tools.bag(c, mx, my, color, held);
        const p = spots.find(q => !q.on);
        if (p && s.result == null && spots.filter(q => q.on).length < 3) Mini.tip(p.x - 26, p.y, 0, held ? '' : 'Drag round the ring');
      }
    };
    return s;
  }

  // scoops from the tub into the glass
  function scoop(n, title, color = '#fff3dc') {
    const tub = [196, 292], glass = [520, 270];
    let count = 0, load = false, mx = 300, my = 190, dropped = 0;
    const s = {
      title, par: 3 + n * 1.5, result: null,
      down(x, y) { mx = x; my = y; if (s.result == null && dist(x, (y - tub[1]) * 1.4, tub[0], 0) < 130) { load = true; Sound.play('scrape'); } },
      move(x, y) { mx = x; my = y; },
      up(x, y) {
        if (!load) return; load = false;
        if (Math.abs(x - glass[0]) < 110 && y < 390) { count++; Sound.play('thunk'); Mini.shake(0.1); if (count >= n) s.result = clamp(1 - dropped * 0.15, 0.45, 1); } else { dropped++; Sound.play('thunk'); }
      },
      peek: () => ({ type: 'scoop', from: tub, to: [glass[0], 220] }),
      draw(c) {
        Tools.tub(c, tub[0], tub[1], color, count / n);
        sundae(c, glass[0], glass[1], count);
        Tools.scoop(c, mx, my, load ? color : null);
        if (s.result == null) { if (load) Mini.tip(glass[0], glass[1] - 104, Math.PI / 2, 'Drop it here'); else Mini.tip(tub[0], tub[1] - 66, Math.PI / 2, count ? '' : 'Press and drag'); }
      }
    };
    return s;
  }

  // press the pastry together all the way round
  function crimp(title, n = 9) {
    const cx = 360, cy = 280, spots = Array.from({ length: n }, (_, i) => { const a = i / n * TAU - Math.PI / 2; return { x: cx + Math.cos(a) * 172, y: cy + Math.sin(a) * 96, a, on: false }; });
    let mx = 560, my = 150, push = 0, misses = 0;
    const next = () => spots.find(p => !p.on);
    const s = {
      title, par: 6, result: null,
      down(x, y) {
        mx = x; my = y; push = 1; if (s.result != null) return;
        const p = spots.filter(q => !q.on).sort((a, b) => dist(x, y, a.x, a.y) - dist(x, y, b.x, b.y))[0];
        if (p && dist(x, y, p.x, p.y) < 42) { p.on = true; Sound.play('thunk'); if (!next()) s.result = clamp(1 - misses * 0.08, 0.45, 1); } else { misses++; Sound.play('scrape'); }
      },
      move(x, y) { mx = x; my = y; },
      update(dt) { push = Math.max(0, push - dt * 6); },
      peek: () => next() && { type: 'crimp', at: [next().x, next().y] },
      draw(c, t) {
        Tools.vessel(c, 'tin', cx, cy, 160, 88);
        Food.sharp(c, h => {
          Food.ball(h, cx, cy - 4, 178, 102, '#eec47c', '#a26a26', 4);
          Food.specks(h, 60, 41, cx, cy, 140, 74, 'rgba(180,120,50,.35)', 2);
          for (const a of [-0.5, 0, 0.5]) Food.stroke(h, '#9c5a22', 6, () => { h.moveTo(cx + a * 90 - 14, cy - 34); h.quadraticCurveTo(cx + a * 90 + 12, cy, cx + a * 90 - 4, cy + 30); });
          for (const p of spots) if (p.on) for (const d of [-0.09, 0, 0.09]) Food.stroke(h, '#a26a26', 5, () => { h.moveTo(cx + Math.cos(p.a + d) * 152, cy + Math.sin(p.a + d) * 82); h.lineTo(cx + Math.cos(p.a + d) * 178, cy + Math.sin(p.a + d) * 100); });
        });
        for (const p of spots) if (!p.on) { const r = 17 + Math.sin(t * 6) * 2; Art.oval(c, p.x, p.y, r, r, p === next() ? 'rgba(255,230,60,.75)' : 'rgba(255,255,255,.4)', '#5b2c0f', 3); }
        Tools.fork(c, mx, my, push);
        const p = next(); if (p && s.result == null) Mini.tip(p.x, p.y - 30, Math.PI / 2, spots.some(q => q.on) ? '' : 'Click');
      }
    };
    return s;
  }

  // pull the dough apart, fold it, and pull again: twice as many strands each time
  function stretch(title, n = 4) {
    const cx = 360, cy = 262;
    let pull = 0, grab = null, count = 0, rest = 0;
    const s = {
      title, par: 5, result: null,
      down(x, y) { if (rest <= 0 && s.result == null) grab = x; },
      move(x, y) {
        if (grab == null || s.result != null) return;
        const dir = grab >= cx ? 1 : -1;
        pull = clamp((x - grab) * dir / 170, 0, 1);
        if (pull >= 1) { count++; grab = null; rest = 0.3; Sound.play('splash'); if (count >= n) s.result = 1; }
      },
      up() { grab = null; },
      update(dt) { if (rest > 0) rest -= dt; else if (grab == null && s.result == null) pull = Math.max(0, pull - dt * 5); },
      peek: () => (rest <= 0 && pull < 0.05 ? { type: 'stretch', from: [cx + 70, cy], to: [cx + 260, cy] } : null),
      draw(c, t) {
        const reach = 70 + pull * 170, lines = Math.min(26, 2 ** (count + 1)), thick = Math.max(3.4, 46 / lines ** 0.8 * (1 - pull * 0.35)), spread = 16 + Math.min(62, lines * 3.6);
        Art.rect(c, 90, 170, 540, 214, '#d9a867', 22, '#8a5a33', 6);
        Food.sharp(c, h => {
          Food.specks(h, 90, 78, cx, cy + 40, 240, 80, 'rgba(255,252,240,.75)', 2.2);
          for (let i = 0; i < lines; i++) for (const [dy, w, col] of [[7, 1, 'rgba(90,45,10,.14)'], [0, 3, '#a87a30'], [0, 0, '#f9e9bc']]) {
            const o = (i / (lines - 1) - 0.5) * 2 * spread, sag = 26 * (1 - pull) + Math.sin(t * 5 + i) * 2;
            Food.stroke(h, col, thick + w, () => { h.moveTo(cx - reach, cy + o * 0.35 + dy); h.quadraticCurveTo(cx, cy + o * 1.6 + sag + dy, cx + reach, cy + o * 0.35 + dy); });
          }
          for (const d of [-1, 1]) Food.ball(h, cx + d * reach, cy, 26, 30, '#f3dca4', '#b98d44', 3);
        });
        Tools.fist(c, cx + reach + 16, cy, 0); c.save(); c.translate(2 * cx, 0); c.scale(-1, 1); Tools.fist(c, cx + reach + 16, cy, 0); c.restore();
        for (let i = 0; i < n; i++) Art.oval(c, 315 + i * 30, 414, 10, 10, i < count ? '#6cae3c' : '#fff', '#5b2c0f', 3);
        if (s.result == null && grab == null) Mini.tip(cx + reach + 116, cy - 52, 0, count ? '' : 'Drag to pull');
      }
    };
    return s;
  }

  return { grate, press, rollOut, pipe, scoop, crimp, stretch, swirls, sundae };
})();
