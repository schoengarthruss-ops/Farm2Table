'use strict';
// The hands-on jobs: chopping, butchering, scaling, filleting, fishing, milking and gathering.
// Each runs on a 720x440 canvas inside the pop-up and reports a quality from 0 to 1.
const Mini = (() => {
  const W = 720, H = 440;
  let live = null, words = [], tips = [];
  const PIX = 3;
  // queued while the scene draws, painted sharp afterwards
  const say = (text, x, y, size = 15, color = '#fff') => words.push({ text, x, y, size, color });
  const tip = (x, y, angle = Math.PI / 2, text = '') => { if (Guide.on()) tips.push({ x, y, angle, text }); };
  function overlay(c, time) {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const w of words) { c.font = `700 ${w.size}px "Segoe UI"`; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = 'rgba(59,32,16,.9)'; c.strokeText(w.text, w.x, w.y); c.fillStyle = w.color; c.fillText(w.text, w.x, w.y); }
    for (const a of tips) {
      const push = Math.abs(Math.sin(time * 5)) * 10, x = a.x - Math.cos(a.angle) * push, y = a.y - Math.sin(a.angle) * push;
      Guide.arrow(c, x, y, a.angle, 1.1);
      if (a.text) Art.label(c, a.text, x - Math.cos(a.angle) * 74, y - Math.sin(a.angle) * 62, 15);
    }
  }

  function run(title, help, game) {
    let canvas;
    UI.open(title, body => {
      canvas = el('canvas', { class: 'mini', width: W, height: H });
      body.append(el('p', { class: 'mini-help' }, help), canvas);
    }, { slow: true, onClose: () => {
      live = null;
      if (me.pending) { const fn = me.pending; me.pending = null; fn(); }   // finished: hand over the result
      else if (!me.over) { me.over = true; game.cancel?.(); }               // closed early
    } });
    const c = canvas.getContext('2d');
    const small = document.createElement('canvas'); small.width = W / PIX; small.height = Math.ceil(H / PIX);
    const sc = small.getContext('2d');
    const at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    const me = live = { game, c, time: 0 };
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); game.held = true; game.down?.(...at(e)); });
    canvas.addEventListener('pointermove', e => game.move?.(...at(e)));
    canvas.addEventListener('pointerup', e => { game.held = false; game.up?.(...at(e)); });
    canvas.addEventListener('pointercancel', () => { game.held = false; });
    game.finish = (fn, delay = 650) => { if (me.over) return; me.over = true; me.pending = fn; setTimeout(() => { if (live === me) UI.close(); }, delay); };
    game.over = () => !!me.over;
    let last = performance.now();
    const frame = now => {
      if (live !== me) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now; me.time += dt;
      game.update?.(dt, me.time);
      words = []; tips = [];
      sc.setTransform(1 / PIX, 0, 0, 1 / PIX, 0, 0); game.draw(sc, me.time);
      c.imageSmoothingEnabled = false; c.drawImage(small, 0, 0, small.width * PIX, small.height * PIX);
      overlay(c, me.time);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return me;
  }
  const key = (e, down) => { if (!live) return false; if (e.code === 'Space') { live.game.held = down; if (down && !e.repeat) live.game.space?.(); e.preventDefault(); return true; } return false; };

  function board(c, color = '#d9a867') {
    Art.rect(c, 0, 0, W, H, '#8d939c');
    Art.rect(c, 34, 30, W - 68, H - 60, color, 26, '#8a5a33', 6);
    c.strokeStyle = 'rgba(120,75,35,.25)'; c.lineWidth = 3;
    for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(50, 62 + i * 40); c.bezierCurveTo(240, 50 + i * 40, 470, 78 + i * 40, 670, 60 + i * 40); c.stroke(); }
  }
  function banner(c, text, y = 56) { c.font = '700 22px "Segoe UI"'; const w = c.measureText(text).width * 1 + 36; Art.rect(c, 360 - w / 2, y - 21, w, 42, '#8a4a1c'); Art.rect(c, 360 - w / 2 + 6, y - 15, w - 12, 30, '#5b2c0f'); say(text, 360, y + 1, 21, '#ffe9b0'); }
  function knife(c, x, y, tilt = 0) {
    c.save(); c.translate(x, y); c.rotate(tilt);
    c.beginPath(); c.moveTo(0, 40); c.lineTo(0, -80); c.lineTo(22, -80); c.quadraticCurveTo(26, 0, 0, 40); c.fillStyle = '#e6e9ee'; c.fill(); c.strokeStyle = '#777'; c.lineWidth = 2; c.stroke();
    Art.rect(c, -1, -140, 24, 60, '#4a2f1d', 8);
    c.restore();
  }

  // ---- chopping board ----------------------------------------------------
  function drawVeg(c, shape) {
    const o = Art.oval;
    if (shape === 'tomato') { o(c, 360, 240, 140, 118, '#dd3b2a', '#8e1f14', 5); o(c, 310, 190, 36, 22, 'rgba(255,255,255,.35)'); for (let a = 0; a < 6; a++) { c.save(); c.translate(360, 128); c.rotate(a); o(c, 22, 0, 26, 8, '#3f8a2f'); c.restore(); } }
    else if (shape === 'lettuce') { for (let a = 0; a < 14; a++) o(c, 360 + Math.cos(a * 0.45) * 100, 240 + Math.sin(a * 0.45) * 72, 62, 52, a % 2 ? '#7cc04b' : '#93d05c', '#4d8a2f', 3); o(c, 360, 240, 105, 82, '#b4e27c', '#6aa63f', 3); c.strokeStyle = '#e9f8d2'; c.lineWidth = 4; c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(360, 300); c.quadraticCurveTo(360 + i * 20, 240, 360 + i * 48, 190); } c.stroke(); }
    else if (shape === 'onion') { o(c, 360, 240, 128, 118, '#d9a0c4', '#8b4d77', 5); c.strokeStyle = '#a5648f'; c.lineWidth = 3; for (const k of [0.35, 0.65, 0.9]) { c.beginPath(); c.ellipse(360, 240, 128 * k, 118 * k, 0, 0, 7); c.stroke(); } }
    else if (shape === 'carrot') { c.beginPath(); c.moveTo(130, 232); c.quadraticCurveTo(330, 165, 545, 200); c.quadraticCurveTo(580, 240, 545, 280); c.quadraticCurveTo(330, 300, 130, 244); c.closePath(); c.fillStyle = '#f08a24'; c.fill(); c.strokeStyle = '#a5540d'; c.lineWidth = 4; c.stroke(); for (let i = 0; i < 4; i++) o(c, 588 + i * 5, 205 + i * 25, 40, 11, '#4f9c36'); }
    else if (shape === 'potato') { o(c, 360, 240, 180, 104, '#c89a5b', '#7d5b2c', 5); for (let i = 0; i < 14; i++) o(c, 230 + Art.seeded(i, 3) * 260, 185 + Art.seeded(i, 4) * 110, 4, 3, '#8d6a34'); }
    else { for (let i = 0; i < 11; i++) { const x = 190 + i * 34; c.strokeStyle = '#b98a22'; c.lineWidth = 6; c.beginPath(); c.moveTo(x, 340); c.lineTo(x + 8, 170); c.stroke(); for (let k = 0; k < 6; k++) { o(c, x + 8 - 9, 165 + k * 16, 8, 12, '#e8bd4a', '#a77b18', 1.5); o(c, x + 8 + 9, 172 + k * 16, 8, 12, '#e8bd4a', '#a77b18', 1.5); } } }
  }
  function chop(id, done) {
    const spec = CHOPS[id], n = spec.cuts, tol = 16 + S.up.knives * 5;
    const veg = document.createElement('canvas'); veg.width = W; veg.height = H; drawVeg(veg.getContext('2d'), spec.shape);
    const left = 190, span = 340, guides = Array.from({ length: n }, (_, i) => ({ x: left + span * (i + 0.5) / n, cut: null }));
    let mx = 100, swing = 0;
    const score = () => guides.reduce((s, g) => s + clamp(1 - Math.max(0, Math.abs(g.cut - g.x) - 3) / (tol * 1.6), 0, 1), 0) / n;
    const g = {
      move: x => { mx = x; },
      down(x) {
        if (g.over()) return;
        mx = x; swing = 1;
        const next = guides.filter(q => q.cut == null).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
        if (!next || Math.abs(next.x - x) > tol * 2.2) { Sound.play('thunk'); return; }
        next.cut = x; Sound.play('chop');
        if (guides.every(q => q.cut != null)) { const q = score(); Sound.play('good'); g.finish(() => done(q)); }
      },
      update(dt) { swing = Math.max(0, swing - dt * 7); },
      draw(c) {
        board(c);
        const cuts = guides.filter(q => q.cut != null).map(q => q.cut).sort((a, b) => a - b), edges = [0, ...cuts, W];
        // each slice between two cuts slides apart a little
        for (let i = 0; i < edges.length - 1; i++) {
          const a = edges[i], b = edges[i + 1], shift = (i - (edges.length - 2) / 2) * 9;
          if (b - a > 0.5) c.drawImage(veg, a, 0, b - a, H, a + shift, 0, b - a, H);
        }
        c.setLineDash([9, 8]); c.lineWidth = 3; c.strokeStyle = '#fff';
        for (const q of guides) if (q.cut == null) { c.beginPath(); c.moveTo(q.x, 105); c.lineTo(q.x, 375); c.stroke(); }
        c.setLineDash([]);
        knife(c, mx, 190 + swing * 110);
        const next = guides.find(q => q.cut == null);
        if (next) tip(next.x, 104, Math.PI / 2);
        const left_ = guides.filter(q => q.cut == null).length;
        banner(c, left_ ? `Chop on the dashed lines · ${left_} left` : `${UI.grade(score())} cuts!`);
      }
    };
    run(`Chopping ${ITEMS[id].n.toLowerCase()}`, 'Line the knife up over a dashed line and click to chop. Closer to the line means better quality.', g);
  }

  // ---- following a dashed cut line (butchering and filleting) ------------
  function along(line, x, y) {   // nearest distance along a polyline and how far off it we are
    let best = { d: 1e9, s: 0 }, acc = 0;
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / (L * L), 0, 1), d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
      if (d < best.d) best = { d, s: acc + L * t };
      acc += L;
    }
    return { ...best, len: acc };
  }
  function cutter(cuts, drawUnder, done) {
    const tol = 22 + S.up.knives * 6, scores = [];
    let i = 0, progress = 0, errSum = 0, errN = 0, cutting = false, mx = 60, my = 390, slips = 0, trail = [];
    const g = {
      down(x, y) { mx = x; my = y; if (g.over()) return; const a = along(cuts[i].line, x, y); if (a.d < tol * 1.4 && Math.abs(a.s - progress) < 45) cutting = true; else Sound.play('thunk'); },
      up() { cutting = false; },
      move(x, y) {
        mx = x; my = y;
        if (!cutting || g.over()) return;
        const a = along(cuts[i].line, x, y);
        if (a.d > tol * 2.4) { cutting = false; slips++; Sound.play('bad'); return; }
        if (a.s > progress && a.s < progress + 60) {
          errSum += Math.max(0, a.d - 4); errN++; trail.push([x, y]);
          if (Math.floor(a.s / 26) !== Math.floor(progress / 26)) Sound.play('cut');
          progress = a.s;
        }
        if (progress >= a.len - 14) {
          const q = clamp(1 - (errSum / Math.max(1, errN)) / tol - slips * 0.12, 0.1, 1);
          scores.push(q); cuts[i].cut = true; cuts[i].trail = trail; trail = []; i++; progress = 0; errSum = 0; errN = 0; slips = 0; cutting = false;
          Sound.play('chop');
          if (i >= cuts.length) { const avg = scores.reduce((a, b) => a + b, 0) / scores.length; Sound.play('good'); g.finish(() => done(avg), 1100); }
        }
      },
      draw(c, t) {
        drawUnder(c, cuts, i);
        for (const k of cuts) if (k.cut) { c.strokeStyle = '#5b1d14'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); k.trail.forEach(([x, y], n) => n ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
        if (i < cuts.length) {
          const line = cuts[i].line;
          c.setLineDash([11, 9]); c.lineDashOffset = -t * 30; c.lineWidth = 5; c.strokeStyle = '#fff'; c.beginPath(); line.forEach(([x, y], n) => n ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.setLineDash([]);
          if (trail.length) { c.strokeStyle = '#5b1d14'; c.lineWidth = 6; c.beginPath(); trail.forEach(([x, y], n) => n ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
          if (!progress) Art.oval(c, line[0][0], line[0][1], 13 + Math.sin(t * 6) * 2, 13 + Math.sin(t * 6) * 2, '#ffd23f', '#7a5200', 3);
          // the arrow sits where the knife should go next, pointing the way to drag
          let want = progress ? progress + 45 : 0, k = 1, acc = 0;
          for (; k < line.length - 1; k++) { const L = Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]); if (acc + L >= want) break; acc += L; }
          const [ax, ay] = line[k - 1], [bx, by] = line[k], f = clamp((want - acc) / Math.hypot(bx - ax, by - ay), 0, 1), x = ax + (bx - ax) * f, y = ay + (by - ay) * f, a = Math.atan2(by - ay, bx - ax);
          if (!progress) tip(x - 18, y, 0, 'Press and drag');
          else tip(x, y, a);
          banner(c, `${cuts[i].name} · cut ${i + 1} of ${cuts.length}`);
        } else banner(c, `${UI.grade(scores.reduce((a, b) => a + b, 0) / scores.length)} butchery!`);
        knife(c, mx, my - 30, 0.5);
      }
    };
    return g;
  }

  function butcher(kind, done) {
    let cuts, under;
    if (kind === 'beef_side') {
      cuts = [
        { name: 'Take off the chuck (shoulder)', line: [[232, 112], [222, 190], [240, 260], [232, 338]] },
        { name: 'Take off the round (rump)', line: [[490, 112], [504, 200], [484, 270], [495, 338]] },
        { name: 'Split loin from ribs', line: [[362, 108], [354, 170], [366, 224]] },
        { name: 'Trim the ribs from the flank', line: [[236, 228], [310, 218], [392, 228], [488, 220]] }
      ];
      under = (c, list, i) => {
        board(c);
        const pieces = [
          [[[120, 150], [150, 118], [232, 112], [222, 190], [240, 260], [232, 338], [150, 318], [105, 250]], '#c65349', 'CHUCK', 172, 225, list[0].cut ? -16 : 0, 0],
          [[[232, 112], [362, 108], [354, 170], [366, 224], [310, 218], [236, 228], [222, 190]], '#b9433d', 'RIB', 290, 165, 0, list[2].cut ? -10 : 0],
          [[[362, 108], [490, 112], [504, 200], [488, 220], [392, 228], [366, 224], [354, 170]], '#c24b42', 'LOIN', 430, 165, list[2].cut ? 10 : 0, list[2].cut ? -10 : 0],
          [[[236, 228], [310, 218], [366, 224], [392, 228], [488, 220], [484, 270], [495, 338], [360, 350], [232, 338], [240, 260]], '#d0655a', 'FLANK', 360, 288, 0, list[3].cut ? 18 : 0],
          [[[490, 112], [570, 130], [620, 190], [612, 280], [565, 332], [495, 338], [484, 270], [504, 200]], '#bd463e', 'ROUND', 552, 228, list[1].cut ? 16 : 0, 0]
        ];
        for (const [pts, color, name, lx, ly, dx, dy] of pieces) {
          c.save(); c.translate(dx, dy);
          c.beginPath(); pts.forEach(([x, y], n) => n ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
          c.fillStyle = color; c.fill(); c.strokeStyle = '#f6e3cf'; c.lineWidth = 8; c.lineJoin = 'round'; c.stroke();
          c.strokeStyle = 'rgba(255,236,220,.5)'; c.lineWidth = 2;
          for (let k = 0; k < 5; k++) { const x = lx - 40 + Art.seeded(k, lx) * 70, y = ly - 25 + Art.seeded(k, ly) * 45; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 12, y - 8, x + 26, y + 3); c.stroke(); }
          if (name === 'RIB') for (let k = 0; k < 4; k++) Art.rect(c, 250 + k * 26, 188, 10, 30, '#f1e2c8', 5);
          say(name, lx + dx, ly + dy, 15);
          c.restore();
        }
        Art.rect(c, 86, 192, 40, 24, '#f1e2c8', 10); Art.rect(c, 610, 224, 44, 22, '#f1e2c8', 10);
      };
    } else {
      cuts = [
        { name: 'Remove the left wing', line: [[282, 130], [262, 168], [262, 222]] },
        { name: 'Remove the right wing', line: [[438, 130], [458, 168], [458, 222]] },
        { name: 'Remove the left leg', line: [[240, 288], [290, 292], [334, 322], [342, 378]] },
        { name: 'Remove the right leg', line: [[480, 288], [430, 292], [386, 322], [378, 378]] },
        { name: 'Split the breast', line: [[360, 120], [360, 200], [360, 282]] }
      ];
      under = (c, list) => {
        board(c);
        const skin = '#f4cba0', edge = '#c98f5f';
        const off = (k, dx, dy, f) => { c.save(); if (list[k].cut) c.translate(dx, dy); f(); c.restore(); };
        off(0, -48, -6, () => { Art.oval(c, 222, 178, 46, 26, skin, edge, 4); Art.oval(c, 188, 206, 30, 16, skin, edge, 4); });
        off(1, 48, -6, () => { Art.oval(c, 498, 178, 46, 26, skin, edge, 4); Art.oval(c, 532, 206, 30, 16, skin, edge, 4); });
        off(2, -46, 14, () => { Art.oval(c, 298, 345, 40, 36, skin, edge, 4); Art.rect(c, 232, 366, 60, 17, '#f3e6cf', 8, edge); Art.oval(c, 230, 374, 12, 14, '#f3e6cf', edge); });
        off(3, 46, 14, () => { Art.oval(c, 422, 345, 40, 36, skin, edge, 4); Art.rect(c, 428, 366, 60, 17, '#f3e6cf', 8, edge); Art.oval(c, 490, 374, 12, 14, '#f3e6cf', edge); });
        const half = (dir) => {
          c.save(); if (list[4].cut) c.translate(dir * 14, 0);
          c.beginPath(); c.moveTo(360, 112); c.bezierCurveTo(360 + dir * 130, 112, 360 + dir * 128, 320, 360, 322); c.closePath();
          c.fillStyle = skin; c.fill(); c.strokeStyle = edge; c.lineWidth = 4; c.stroke();
          Art.oval(c, 360 + dir * 44, 185, 28, 44, 'rgba(255,255,255,.28)');
          c.restore();
        };
        half(-1); half(1);
      };
    }
    const g = cutter(cuts, under, done);
    run(kind === 'beef_side' ? 'Butchering a side of beef' : 'Butchering a chicken', 'Press on the yellow dot, hold, and drag along the dashed line. Stay close to the line for better cuts.', g);
  }

  // ---- cleaning a fish: scale it, then fillet it -------------------------
  function fishShape(c, color) {
    c.beginPath(); c.moveTo(130, 230); c.quadraticCurveTo(290, 95, 500, 190); c.lineTo(622, 135); c.quadraticCurveTo(590, 230, 622, 325); c.lineTo(500, 270); c.quadraticCurveTo(290, 365, 130, 230); c.closePath();
    c.fillStyle = color; c.fill(); c.strokeStyle = '#3d4f5c'; c.lineWidth = 4; c.stroke();
  }
  function fishHead(c) { Art.oval(c, 190, 208, 15, 15, '#fff', '#333'); Art.oval(c, 187, 208, 7, 7, '#111'); c.strokeStyle = '#3d4f5c'; c.lineWidth = 4; c.beginPath(); c.moveTo(232, 162); c.quadraticCurveTo(262, 230, 232, 296); c.stroke(); c.beginPath(); c.moveTo(130, 232); c.lineTo(168, 244); c.stroke(); }
  function clean(kind, done) {
    const spec = FISH[kind], scales = [];
    for (let row = 0; row < 9; row++) for (let col = 0; col < 14; col++) {
      const x = 262 + col * 18 + (row % 2) * 9, y = 158 + row * 18, dx = (x - 362) / 140, dy = (y - 230) / 82;
      if (dx * dx + dy * dy < 1) scales.push({ x, y, on: true, fx: 0, fy: 0, a: 0 });
    }
    let mx = 560, px = 560, py = 380, my = 380, wrong = 0, moved = 0, scaleTime = 0, sound = 0;
    const g = {
      down(x, y) { px = mx = x; py = my = y; },
      move(x, y) {
        px = mx; py = my; mx = x; my = y;
        if (!g.held || g.over()) return;
        const dx = mx - px;   // the head is on the left, so scrape from the tail (right) toward it
        moved += Math.abs(dx);
        if (dx > 0.5) { wrong += dx; return; }
        if (dx > -0.5) return;
        const reach = 24 + S.up.knives * 4;
        for (const s of scales) if (s.on && Math.hypot(s.x - mx, s.y - my) < reach) { s.on = false; s.fx = rnd(-160, 40); s.fy = rnd(-190, -40); s.a = 1; if (sound <= 0) { Sound.play('scrape'); sound = 0.06; } }
      },
      update(dt) {
        sound -= dt; scaleTime += dt;
        for (const s of scales) if (!s.on && s.a > 0) { s.x += s.fx * dt; s.y += s.fy * dt; s.fy += 520 * dt; s.a -= dt * 1.4; }
        const left = scales.filter(s => s.on).length;
        if (!g.over() && left <= Math.floor(scales.length * 0.05)) {
          const q = clamp(1 - (wrong / Math.max(1, moved)) * 0.6 - Math.max(0, scaleTime - 12) * 0.02, 0.2, 1);
          Sound.play('good'); g.finish(() => fillet(kind, q, done));
        }
      },
      draw(c) {
        board(c, '#c9dbe6');
        fishShape(c, spec.color);
        for (const s of scales) if (s.on || s.a > 0) {
          c.globalAlpha = s.on ? 1 : Math.max(0, s.a);
          c.beginPath(); c.arc(s.x, s.y, 11, -Math.PI / 2, Math.PI / 2); c.fillStyle = 'rgba(255,255,255,.45)'; c.fill(); c.strokeStyle = '#38505e'; c.lineWidth = 2; c.stroke();
          c.globalAlpha = 1;
        }
        fishHead(c);
        const left = scales.filter(s => s.on).length;
        banner(c, `Scrape ◀ tail to head · ${Math.round(100 - left / scales.length * 100)}% scaled`);
        Art.rect(c, mx - 9, my - 30, 18, 60, '#cfd5dc', 4, '#667'); Art.rect(c, mx + 8, my - 9, 62, 18, '#4a2f1d', 8);
        if (left) tip(230, 376, Math.PI, g.held ? '' : 'Hold and drag this way');
      }
    };
    run(`Scaling a ${ITEMS[kind].n.toLowerCase()}`, 'Hold the mouse button and scrape from the tail toward the head (right to left). Scraping the wrong way lowers quality.', g);
  }
  function fillet(kind, scaleQ, done) {
    const spec = FISH[kind];
    const cuts = [
      { name: 'Take off the head', line: [[244, 150], [262, 230], [244, 312]] },
      { name: 'Fillet along the backbone', line: [[268, 226], [340, 214], [420, 220], [505, 232]] },
      { name: 'Trim the tail', line: [[505, 182], [492, 230], [505, 280]] }
    ];
    const under = (c, list) => {
      board(c, '#c9dbe6');
      c.save(); fishShape(c, spec.color);
      if (list[1].cut) { c.clip(); Art.rect(c, 250, 150, 255, 160, '#f7b79a'); c.strokeStyle = '#fff1e6'; c.lineWidth = 3; for (let x = 270; x < 500; x += 26) { c.beginPath(); c.moveTo(x, 165); c.quadraticCurveTo(x + 22, 230, x, 295); c.stroke(); } }
      c.restore();
      fishHead(c);
      if (list[0].cut) { c.strokeStyle = '#c9dbe6'; c.lineWidth = 12; c.beginPath(); c.moveTo(232, 140); c.quadraticCurveTo(262, 230, 232, 322); c.stroke(); }
    };
    const g = cutter(cuts, under, q => done((q + scaleQ) / 2));
    run(`Filleting the ${ITEMS[kind].n.toLowerCase()}`, 'Press on the yellow dot, hold, and drag along each dashed line.', g);
  }

  // ---- fishing -----------------------------------------------------------
  function fishing(done) {
    const rod = S.up.rod, pool = Object.entries(FISH).filter(([, f]) => f.rod <= rod);
    let roll = Math.random() * pool.reduce((s, [, f]) => s + f.weight, 0), kind = pool[0][0];
    for (const [k, f] of pool) { roll -= f.weight; if (roll <= 0) { kind = k; break; } }
    const spec = FISH[kind], zone = 92 + rod * 22;
    let phase = 'cast', power = 0, timer = 0, bar = 40, vel = 0, fish = 200, goal = 200, progress = 0.3, slack = 0, total = 0;
    const act = () => {
      if (g.over()) return;
      if (phase === 'cast') { phase = 'wait'; timer = rnd(1.5, 4.5) - power; Sound.play('splash'); }
      else if (phase === 'wait') { phase = 'wait'; timer = rnd(1.8, 4); Sound.play('thunk'); }   // too early: the fish gets wary
      else if (phase === 'bite') { phase = 'reel'; g.held = true; }
    };
    const g = {
      down: act, space: act,
      peek: () => ({ phase, bar, fish, zone }),
      update(dt, t) {
        if (phase === 'cast') power = (Math.sin(t * 3) + 1) / 2;
        else if (phase === 'wait') { timer -= dt; if (timer <= 0) { phase = 'bite'; timer = 1.1 + rod * 0.2; Sound.play('bite'); } }
        else if (phase === 'bite') { timer -= dt; if (timer <= 0) { phase = 'wait'; timer = rnd(2, 4); } }
        else if (phase === 'reel' && !g.over()) {
          vel += (g.held ? 620 : -520) * dt; vel *= 0.94; bar = clamp(bar + vel * dt, 0, 320 - zone);
          if (bar === 0 || bar === 320 - zone) vel = 0;
          if (Math.abs(fish - goal) < 8 || Math.random() < dt * 0.6 * spec.speed) goal = rnd(20, 300);
          fish += clamp(goal - fish, -1, 1) * 95 * spec.speed * dt;
          const on = fish >= bar && fish <= bar + zone;
          progress = clamp(progress + (on ? 0.24 : -0.17) * dt, 0, 1); total += dt; if (!on) slack += dt;
          if (progress >= 1) { Sound.play('good'); phase = 'won'; const q = clamp(1 - slack / Math.max(1, total), 0.3, 1); g.finish(() => done(kind, q), 900); }
          else if (progress <= 0) { Sound.play('bad'); phase = 'lost'; g.finish(() => done(null, 0), 900); }
        }
      },
      draw(c, t) {
        Art.rect(c, 0, 0, W, 170, '#a9d8f0'); Art.rect(c, 0, 170, W, H - 170, '#3f8cc4');
        Art.emoji(c, '☀️', 620, 62, 56); Art.emoji(c, '🌳', 40, 140, 70); Art.emoji(c, '🌲', 110, 148, 54);
        c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 3;
        for (let i = 0; i < 16; i++) { const x = (i * 97 + t * 18) % W, y = 195 + Art.seeded(i, 7) * 220; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y - 7, x + 28, y); c.stroke(); }
        Art.rect(c, 0, 360, 190, 24, '#9c6b3f', 4); Art.emoji(c, '🧑‍🍳', 110, 322, 68);
        const bx = 380, by = 265 + Math.sin(t * 2.4) * 4 + (phase === 'bite' ? Math.sin(t * 34) * 10 : 0);
        c.strokeStyle = '#4a2f1d'; c.lineWidth = 6; c.beginPath(); c.moveTo(135, 320); c.lineTo(225, 190); c.stroke();
        if (phase !== 'cast') {
          c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(225, 190); c.quadraticCurveTo(300, 200, bx, by); c.stroke();
          Art.oval(c, bx, by, 11, 11, '#e0432c', '#fff', 3);
        }
        if (phase === 'cast') { Art.rect(c, 250, 392, 220, 20, '#fff', 10); Art.rect(c, 253, 395, 214 * power, 14, '#e9a825', 7); banner(c, 'Click to cast · stronger casts bite sooner'); tip(360, 372, Math.PI / 2, 'Click!'); }
        else if (phase === 'wait') banner(c, 'Wait for a bite…');
        else if (phase === 'bite') { Art.emoji(c, '❗', bx, by - 50, 52); banner(c, 'BITE! Click now!'); tip(bx - 30, by, 0, 'NOW!'); }
        else {
          const x = 560, y = 60;
          Art.rect(c, x, y, 54, 340, '#17405c', 12, '#fff', 3);
          Art.rect(c, x + 6, y + 334 - bar - zone - 4, 42, zone + 8, 'rgba(125,220,90,.85)', 8);
          Art.emoji(c, '🐟', x + 27, y + 330 - fish, 32);
          Art.rect(c, x + 68, y, 20, 340, '#fff', 8); Art.rect(c, x + 71, y + 337 - 334 * progress, 14, 334 * progress, progress > 0.6 ? '#4d8f3a' : '#e9a825', 6);
          if (phase === 'reel') { const up = fish > bar + zone / 2; tip(x - 16, y + 334 - bar - zone / 2 + (up ? -40 : 40), up ? -Math.PI / 2 : Math.PI / 2, up ? 'HOLD' : 'LET GO'); }
          banner(c, phase === 'won' ? `You caught a ${ITEMS[kind].n.toLowerCase()}!` : phase === 'lost' ? 'It got away…' : 'Hold to raise the green zone, keep the fish inside');
        }
      }
    };
    run('Fishing', 'Click (or press Space) to cast, click when it bites, then hold and release to keep the fish in the green zone.', g);
  }

  // ---- milking: squeeze left and right in turn ---------------------------
  function milk(done) {
    let fill = 0, side = 0, t0 = 0, spray = 0, miss = 0;
    const g = {
      down(x) { const s = x < 360 ? -1 : 1; if (g.over()) return; if (s === side) { miss++; Sound.play('thunk'); return; } side = s; fill = Math.min(1, fill + 0.085); spray = 0.18; Sound.play('splash'); if (fill >= 1) { Sound.play('good'); g.finish(() => done(clamp(1 - miss * 0.08 - Math.max(0, t0 - 6) * 0.05, 0.3, 1))); } },
      update(dt) { t0 += dt; spray -= dt; },
      draw(c) {
        Art.rect(c, 0, 0, W, H, '#d9c08e'); Art.oval(c, 360, 20, 330, 120, '#fff', '#776', 4); Art.oval(c, 250, 40, 60, 40, '#3a3230'); Art.oval(c, 360, 150, 130, 80, '#f3b7b0', '#c9857d', 4);
        for (const s of [-1, 1]) { Art.rect(c, 360 + s * 60 - 18, 195, 36, 66, '#eda49c', 18, '#c9857d', 3); if (spray > 0 && side === s) Art.rect(c, 360 + s * 60 - 4, 262, 8, 70, '#fff', 4); }
        Art.rect(c, 260, 320, 200, 100, '#b9c0c9', 14, '#666', 4); Art.rect(c, 268, 414 - 88 * fill, 184, 88 * fill, '#fffdf2', 8);
        banner(c, side <= 0 ? 'Click the RIGHT side ▶' : '◀ Click the LEFT side', 400);
        tip(side <= 0 ? 560 : 160, 228, side <= 0 ? Math.PI : 0, 'Click');
      }
    };
    run('Milking', 'Click the left and right sides of the screen in turn until the pail is full.', g);
  }

  // ---- chopping trees and breaking rocks: stop the marker in the zone ----
  function gather(kind, done) {
    let pos = 0, dir = 1, hits = 0, good = 0, shake = 0, zone = rnd(0.25, 0.65);
    const width = 0.2;
    const strike = () => {
      if (g.over()) return;
      const hit = pos >= zone && pos <= zone + width;
      hits++; if (hit) good++; shake = 0.25; Sound.play(hit ? 'chop' : 'thunk'); zone = rnd(0.1, 0.7);
      if (hits >= 4) { Sound.play('good'); g.finish(() => done(good)); }
    };
    const g = {
      down: strike, space: strike,
      update(dt) { pos += dir * dt * 0.95; if (pos > 1) { pos = 1; dir = -1; } if (pos < 0) { pos = 0; dir = 1; } shake = Math.max(0, shake - dt); },
      draw(c) {
        Art.rect(c, 0, 0, W, H, kind === 'tree' ? '#7fb765' : '#a7a9ae');
        Art.oval(c, 360, 300, 150, 30, 'rgba(0,0,0,.2)');
        Art.emoji(c, kind === 'tree' ? '🌳' : '🪨', 360 + Math.sin(shake * 90) * 10, 195, 210);
        Art.emoji(c, kind === 'tree' ? '🪓' : '⛏️', 520 - shake * 300, 250, 90);
        Art.rect(c, 110, 350, 500, 36, '#fff', 14, '#6b4526', 3);
        Art.rect(c, 114 + zone * 492, 354, width * 492, 28, '#7ddc5a', 8);
        Art.rect(c, 112 + pos * 490, 344, 7, 48, '#3b2a1a', 3);
        banner(c, `Swing ${Math.min(4, hits + 1)} of 4 · hits ${good}`);
        tip(114 + (zone + width / 2) * 492, 340, Math.PI / 2, pos >= zone && pos <= zone + width ? 'CLICK!' : 'Wait…');
      }
    };
    run(kind === 'tree' ? 'Chopping a tree' : 'Breaking a rock', 'Click (or press Space) while the marker is in the green zone.', g);
  }

  return { chop, butcher, clean, fishing, milk, gather, key, run, say, tip, banner, get live() { return live; } };
})();
