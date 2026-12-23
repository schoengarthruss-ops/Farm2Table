'use strict';
// The hands-on jobs: chopping, butchering, scaling, filleting, fishing, milking and gathering.
// Each runs on a 720x440 canvas inside the pop-up and reports a quality from 0 to 1.
const Mini = (() => {
  const W = 720, H = 440;
  let live = null, words = [], tips = [];
  // queued while the scene draws, painted sharp afterwards
  const say = (text, x, y, size = 15, color = '#fff') => words.push({ text, x, y, size, color });
  const tip = (x, y, angle = Math.PI / 2, text = '') => { if (Guide.on()) tips.push({ x, y, angle, text }); };
  function overlay(c, time) {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const w of words) { c.font = `700 ${w.size}px "Arial Rounded MT Bold","Segoe UI"`; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = 'rgba(59,32,16,.9)'; c.strokeText(w.text, w.x, w.y); c.fillStyle = w.color; c.fillText(w.text, w.x, w.y); }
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
    const layers = Art.layered(canvas, W, H);
    // measured inside the frame around the canvas
    const at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left - canvas.clientLeft) * W / canvas.clientWidth, (e.clientY - r.top - canvas.clientTop) * H / canvas.clientHeight]; };
    const me = live = { game, time: 0 };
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
      game.draw(layers.begin(), me.time);
      overlay(layers.end(), me.time);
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
  // a blue ribbon with notched ends
  function banner(c, text, y = 56) {
    c.font = '700 22px "Arial Rounded MT Bold","Segoe UI"';
    const w = c.measureText(text).width + 56, x = 360 - w / 2;
    const ribbon = (dx, dy, fill) => { c.beginPath(); [[x + dx, y - 22 + dy], [x + w - dx, y - 24 + dy], [x + w - 14 - dx, y], [x + w - dx, y + 23 - dy], [x + dx, y + 20 - dy], [x + 14 + dx, y]].forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); c.closePath(); c.fillStyle = fill; c.fill(); };
    ribbon(0, -5, 'rgba(40,10,0,.35)'); ribbon(0, 0, '#0b3f74'); ribbon(5, 4, '#1f8fe2');
    Art.rect(c, x + 18, y - 18, w - 36, 12, '#5fd4ff');
    say(text, 360, y + 1, 21);
  }
  function knife(c, x, y, tilt = 0) {
    c.save(); c.translate(x, y); c.rotate(tilt);
    c.beginPath(); c.moveTo(0, 40); c.lineTo(0, -80); c.lineTo(22, -80); c.quadraticCurveTo(26, 0, 0, 40); c.fillStyle = '#e6e9ee'; c.fill(); c.strokeStyle = '#777'; c.lineWidth = 2; c.stroke();
    Art.rect(c, -1, -140, 24, 60, '#4a2f1d', 8);
    c.restore();
  }

  // ---- chopping board ----------------------------------------------------
  function chop(id, done) {
    const spec = CHOPS[id], n = spec.cuts, tol = 16 + S.up.knives * 5;
    const K = 3, veg = document.createElement('canvas'); veg.width = W * K; veg.height = H * K;
    const vg = veg.getContext('2d'); vg.scale(K, K); Food.veg(vg, spec.shape);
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
          if (b - a > 0.5) Food.sharp(c, h => h.drawImage(veg, a * K, 0, (b - a) * K, H * K, a + shift, 0, b - a, H));
        }
        Food.sharp(c, h => {
          h.setLineDash([9, 8]); h.lineCap = 'butt';
          for (const q of guides) if (q.cut == null) for (const [lw, color] of [[5, 'rgba(60,20,0,.35)'], [2.5, '#fff']]) { h.lineWidth = lw; h.strokeStyle = color; h.beginPath(); h.moveTo(q.x, 105); h.lineTo(q.x, 375); h.stroke(); }
        });
        knife(c, mx, 190 + swing * 110);
        const next = guides.find(q => q.cut == null);
        if (next) tip(next.x, 136, Math.PI / 2);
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
        const path = (h, pts) => { h.beginPath(); pts.forEach(([x, y], n) => n ? h.lineTo(x, y) : h.moveTo(x, y)); h.stroke(); };
        Food.sharp(c, h => {
          h.lineCap = 'round'; h.lineJoin = 'round';
          for (const k of cuts) if (k.cut) { h.strokeStyle = '#5b1d14'; h.lineWidth = 6; path(h, k.trail); h.strokeStyle = 'rgba(255,190,170,.6)'; h.lineWidth = 1.5; path(h, k.trail); }
          if (i >= cuts.length) return;
          h.setLineDash([11, 9]); h.lineDashOffset = -t * 30;
          h.strokeStyle = 'rgba(60,20,0,.4)'; h.lineWidth = 7; path(h, cuts[i].line);
          h.strokeStyle = '#fff'; h.lineWidth = 4; path(h, cuts[i].line);
          h.setLineDash([]);
          if (trail.length) { h.strokeStyle = '#5b1d14'; h.lineWidth = 6; path(h, trail); }
        });
        if (i < cuts.length) {
          const line = cuts[i].line;
          if (!progress) Food.sharp(c, h => Food.ball(h, line[0][0], line[0][1], 13 + Math.sin(t * 6) * 2, 13 + Math.sin(t * 6) * 2, '#ffd23f', '#7a5200', 3));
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
        Food.sharp(c, h => {
        const pieces = [
          [[[120, 150], [150, 118], [232, 112], [222, 190], [240, 260], [232, 338], [150, 318], [105, 250]], '#c65349', 'CHUCK', 172, 225, list[0].cut ? -16 : 0, 0],
          [[[232, 112], [362, 108], [354, 170], [366, 224], [310, 218], [236, 228], [222, 190]], '#b9433d', 'RIB', 290, 165, 0, list[2].cut ? -10 : 0],
          [[[362, 108], [490, 112], [504, 200], [488, 220], [392, 228], [366, 224], [354, 170]], '#c24b42', 'LOIN', 430, 165, list[2].cut ? 10 : 0, list[2].cut ? -10 : 0],
          [[[236, 228], [310, 218], [366, 224], [392, 228], [488, 220], [484, 270], [495, 338], [360, 350], [232, 338], [240, 260]], '#d0655a', 'FLANK', 360, 288, 0, list[3].cut ? 18 : 0],
          [[[490, 112], [570, 130], [620, 190], [612, 280], [565, 332], [495, 338], [484, 270], [504, 200]], '#bd463e', 'ROUND', 552, 228, list[1].cut ? 16 : 0, 0]
        ];
        const bone = (x, y, w, ht) => { h.beginPath(); h.roundRect(x, y, w, ht, Math.min(w, ht) / 2); h.fillStyle = Food.shade(h, x + w / 2, y + ht / 2, w / 2, ht / 2, '#efe2c6'); h.fill(); h.strokeStyle = '#a48a64'; h.lineWidth = 2; h.stroke(); };
        bone(86, 192, 46, 24); bone(606, 224, 48, 22);
        for (const [pts, color, name, lx, ly, dx, dy] of pieces) {
          h.save(); h.translate(dx, dy); h.lineJoin = 'round';
          const outline = () => { h.beginPath(); pts.forEach(([x, y], n) => n ? h.lineTo(x, y) : h.moveTo(x, y)); h.closePath(); };
          const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), mx0 = (Math.min(...xs) + Math.max(...xs)) / 2, my0 = (Math.min(...ys) + Math.max(...ys)) / 2;
          outline(); h.fillStyle = Food.shade(h, mx0, my0, (Math.max(...xs) - Math.min(...xs)) / 2, (Math.max(...ys) - Math.min(...ys)) / 2, color); h.fill();
          h.save(); outline(); h.clip();
          // marbling and grain
          for (let k = 0; k < 26; k++) { const x = Math.min(...xs) + Art.seeded(k, lx) * (Math.max(...xs) - Math.min(...xs)), y = Math.min(...ys) + Art.seeded(k, ly) * (Math.max(...ys) - Math.min(...ys)); Food.stroke(h, `rgba(255,232,214,${0.25 + Art.seeded(k, 7) * 0.4})`, 0.8 + Art.seeded(k, 9) * 2.4, () => { h.moveTo(x, y); h.bezierCurveTo(x + 6, y - 7, x + 12, y + 5, x + 19 + Art.seeded(k, 11) * 9, y - 1); }); }
          Food.specks(h, 90, lx, mx0, my0, 80, 80, 'rgba(110,20,15,.22)', 1.4);
          h.restore();
          outline(); h.strokeStyle = '#f7e3cb'; h.lineWidth = 8; h.stroke();
          outline(); h.strokeStyle = '#c89a78'; h.lineWidth = 1.5; h.stroke();
          if (name === 'RIB') for (let k = 0; k < 4; k++) bone(250 + k * 26, 188, 10, 30);
          say(name, lx + dx, ly + dy, 15);
          h.restore();
        }
        });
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
        const skin = '#efbb83', edge = '#a5683a';
        Food.sharp(c, h => {
          const meat = (cx, cy, rx, ry, seed) => {   // fill and finish the shape that was just traced
            h.fillStyle = Food.shade(h, cx, cy, rx, ry, skin); h.fill(); h.strokeStyle = edge; h.lineWidth = 3.5; h.lineJoin = 'round'; h.stroke();
            Food.specks(h, 34, seed, cx, cy, rx * 0.66, ry * 0.66, 'rgba(160,85,40,.35)', 1.6);
          };
          const bone = (x, y, dir) => {
            for (const [lw, col] of [[18, edge], [13, '#f6ead2']]) Food.stroke(h, col, lw, () => { h.moveTo(x, y); h.lineTo(x + dir * 40, y + 16); });
            Food.ball(h, x + dir * 45, y + 11, 9, 9, '#f6ead2', edge, 2.5); Food.ball(h, x + dir * 41, y + 24, 9, 9, '#f6ead2', edge, 2.5);
          };
          const off = (k, dx, dy, f) => { h.save(); if (list[k].cut) h.translate(dx, dy); f(); h.restore(); };
          for (const dir of [-1, 1]) {
            const X = v => 360 + dir * v;
            off(dir < 0 ? 0 : 1, dir * 48, -6, () => {   // wing: upper joint and tip
              Food.smooth(h, [[X(150), 188], [X(192), 196], [X(188), 224], [X(152), 236], [X(160), 216]]); meat(X(172), 212, 26, 22, 3 + dir);
              Food.smooth(h, [[X(78), 146], [X(112), 140], [X(176), 176], [X(182), 204], [X(150), 208], [X(92), 190]]); meat(X(130), 172, 54, 34, 9 + dir);
              Food.gloss(h, X(122), 164, 24, 8, 0.45, dir * 0.5);
            });
            off(dir < 0 ? 2 : 3, dir * 46, 14, () => {   // leg: plump thigh tapering to the bone
              bone(X(100), 362, dir);
              Food.smooth(h, [[X(10), 316], [X(56), 298], [X(104), 318], [X(116), 356], [X(100), 374], [X(72), 374], [X(30), 364], [X(8), 344]]); meat(X(60), 336, 56, 40, 15 + dir);
              Food.gloss(h, X(48), 318, 22, 9, 0.45, dir * 0.4);
            });
          }
          const half = dir => {
            h.save(); if (list[4].cut) h.translate(dir * 14, 0);
            const body = () => { h.beginPath(); h.moveTo(360, 112); h.bezierCurveTo(360 + dir * 62, 100, 360 + dir * 122, 150, 360 + dir * 108, 226); h.bezierCurveTo(360 + dir * 100, 296, 360 + dir * 52, 326, 360, 318); h.closePath(); };
            body(); meat(360 + dir * 48, 214, 70, 108, 40 + dir);
            h.save(); body(); h.clip(); Food.stroke(h, 'rgba(176,100,55,.45)', 5, () => { h.moveTo(360 + dir * 112, 150); h.quadraticCurveTo(360 + dir * 48, 242, 360 + dir * 62, 332); }); h.restore();
            Food.gloss(h, 360 + dir * 40, 164, 17, 36, 0.34, dir * -0.35);
            h.restore();
          };
          half(-1); half(1);
        });
      };
    }
    const g = cutter(cuts, under, done);
    run(kind === 'beef_side' ? 'Butchering a side of beef' : 'Butchering a chicken', 'Press on the yellow dot, hold, and drag along the dashed line. Stay close to the line for better cuts.', g);
  }

  // ---- cleaning a fish: scale it, then fillet it -------------------------
  function fishShape(c, color) {
    const body = () => { c.beginPath(); c.moveTo(130, 230); c.quadraticCurveTo(290, 95, 500, 190); c.lineTo(622, 135); c.quadraticCurveTo(590, 230, 622, 325); c.lineTo(500, 270); c.quadraticCurveTo(290, 365, 130, 230); c.closePath(); };
    // fins behind the body, then a dark back fading to a pale belly
    for (const [sx, sy, ax, ay, ex, ey] of [[280, 155, 340, 82, 430, 164], [300, 308, 350, 366, 410, 302]]) {
      c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(ax, ay, ex, ey); c.closePath(); c.fillStyle = Food.tone(color, -0.18); c.fill(); c.strokeStyle = '#3d4f5c'; c.lineWidth = 2.5; c.stroke();
      for (let k = 1; k < 7; k++) {
        const t = k / 7, u = 1 - t, rim = (a, b, d) => u * u * a + 2 * u * t * b + t * t * d, bx = sx + (ex - sx) * t, by = sy + (ey - sy) * t;
        Food.stroke(c, 'rgba(30,50,65,.45)', 1.5, () => { c.moveTo(bx, by); c.lineTo(bx + (rim(sx, ax, ex) - bx) * 0.85, by + (rim(sy, ay, ey) - by) * 0.85); });
      }
    }
    const g = c.createLinearGradient(0, 130, 0, 335); g.addColorStop(0, Food.tone(color, -0.32)); g.addColorStop(0.4, color); g.addColorStop(1, Food.tone(color, 0.62));
    body(); c.fillStyle = g; c.fill(); c.strokeStyle = '#3d4f5c'; c.lineWidth = 3.5; c.lineJoin = 'round'; c.stroke();
    for (let k = -4; k <= 4; k++) Food.stroke(c, 'rgba(30,50,65,.35)', 2, () => { c.moveTo(508, 230 + k * 7); c.lineTo(604, 230 + k * 20); });
    Food.stroke(c, 'rgba(255,255,255,.45)', 3, () => { c.moveTo(250, 236); c.quadraticCurveTo(370, 214, 496, 230); });
    Food.gloss(c, 330, 172, 58, 13, 0.3, -0.12);
  }
  function fishHead(c) {
    Food.ball(c, 190, 208, 16, 16, '#f4f1e6', '#2b3a45', 2.5); Food.ball(c, 187, 208, 8, 8, '#2a3138', '#111', 1); Food.gloss(c, 184, 204, 3, 3, 0.95);
    Food.stroke(c, '#3d4f5c', 3.5, () => { c.moveTo(232, 162); c.quadraticCurveTo(262, 230, 232, 296); });
    Food.stroke(c, 'rgba(255,255,255,.4)', 2, () => { c.moveTo(238, 166); c.quadraticCurveTo(268, 230, 238, 292); });
    Food.stroke(c, '#3d4f5c', 3.5, () => { c.moveTo(130, 232); c.quadraticCurveTo(150, 242, 170, 243); });
    c.beginPath(); c.moveTo(252, 250); c.quadraticCurveTo(300, 258, 304, 292); c.quadraticCurveTo(266, 288, 252, 250); c.fillStyle = 'rgba(40,65,80,.35)'; c.fill();
  }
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
        Food.sharp(c, h => {
          fishShape(h, spec.color);
          for (const s of scales) if (s.on || s.a > 0) {
            h.globalAlpha = s.on ? 1 : Math.max(0, s.a);
            h.beginPath(); h.arc(s.x, s.y, 11, -Math.PI / 2, Math.PI / 2); h.fillStyle = 'rgba(255,255,255,.3)'; h.fill(); h.strokeStyle = 'rgba(35,62,78,.75)'; h.lineWidth = 1.6; h.stroke();
            h.beginPath(); h.arc(s.x, s.y, 7.5, -1, 0.3); h.strokeStyle = 'rgba(255,255,255,.85)'; h.lineWidth = 1.6; h.stroke();
            h.globalAlpha = 1;
          }
          fishHead(h);
        });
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
      Food.sharp(c, h => {
        h.save(); fishShape(h, spec.color);
        if (list[1].cut) {
          h.clip(); h.fillStyle = Food.shade(h, 377, 230, 128, 85, '#f49a7c'); h.fillRect(250, 150, 255, 160);
          for (let x = 270; x < 500; x += 26) Food.stroke(h, 'rgba(255,241,230,.95)', 3.5, () => { h.moveTo(x, 165); h.quadraticCurveTo(x + 24, 230, x, 295); });
          Food.stroke(h, '#c9684e', 2.5, () => { h.moveTo(255, 228); h.quadraticCurveTo(375, 214, 505, 232); });
        }
        h.restore();
        fishHead(h);
        if (list[0].cut) Food.stroke(h, '#c9dbe6', 12, () => { h.moveTo(232, 140); h.quadraticCurveTo(262, 230, 232, 322); });
      });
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
        Art.rect(c, 0, 360, 190, 24, '#9c6b3f', 4);
        c.save(); c.translate(112, 344); c.scale(1.5, 1.5); Art.chef(c, { x: 0, y: 0, dir: 'right', step: 0 }); c.restore();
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
          Food.sharp(c, h => Art.emoji(h, '🐟', x + 27, y + 330 - fish, 32));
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

  // ---- chopping trees and breaking rocks: hit the marked spots -----------
  function gather(kind, done) {
    // a tree is felled like a real one: every swing lands in one notch at the base, from above then from below
    const tree = kind === 'tree', SPOTS = 6, R = tree ? 26 : 36, CUT = 322;
    const depth = () => (marks.length ? 14 + 70 * marks.length / SPOTS : 0);
    const chips = [], marks = [];
    let spot = null, shown = 0, hits = 0, gold = 0, shake = 0, swing = 0, fall = 0, struck = [0, 0];

    function next() {
      if (shown >= SPOTS) {
        spot = null; Sound.play('good');
        return g.finish(() => done(Math.round(hits * 4 / SPOTS), gold), 650);
      }
      let x, y;
      if (tree) { x = 398 - depth() * 0.6 + rnd(-7, 7); y = CUT + (shown % 2 ? 31 : -31) + rnd(-2, 2); }
      else do { x = rnd(255, 465); y = rnd(195, 335); }
      while (spot && Math.hypot(x - spot.x, y - spot.y) < 70);
      const rare = Math.random() < 0.15, life = !shown ? 1.4 : rare ? 0.7 : 0.95;
      spot = { x, y, gold: rare, life, left: life };
      shown++;
    }
    function strike(x, y) {
      if (g.over() || !spot) return;
      swing = 1; struck = [x, y];
      if (Math.hypot(x - spot.x, y - spot.y) > R + (tree ? 2 : 8)) { spot.left -= 0.15; Sound.play('thunk'); return; }   // a miss costs a little time
      hits++; if (spot.gold) gold++;
      shake = 0.25; Sound.play(spot.gold ? 'coin' : 'chop');
      marks.push({ x: spot.x, y: spot.y, tilt: rnd(-0.5, 0.5) });
      for (let i = 0; i < 12; i++) chips.push({ x: spot.x, y: spot.y, vx: tree ? rnd(-60, 320) : rnd(-240, 240), vy: rnd(-330, -60), size: rnd(5, 12), color: spot.gold ? '#ffd21f' : tree ? (i % 2 ? '#e8c68c' : '#a86a34') : (i % 2 ? '#d3d7df' : '#7d838f') });
      next();
    }

    const shape = (c, points, fill, stroke, lw = 5) => {
      c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
      c.fillStyle = fill; c.fill();
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
    };
    function drawTree(c) {
      shape(c, [[282, 396], [312, 360], [316, 90], [404, 90], [408, 360], [438, 396], [390, 388], [360, 398], [330, 388]], '#8a5428', '#3b2010');
      shape(c, [[380, 92], [404, 92], [408, 360], [430, 390], [388, 382]], '#6b3d22');
      c.strokeStyle = '#5b2c0f'; c.lineWidth = 4; c.lineCap = 'round';
      for (const [x, y, h] of [[332, 130, 50], [352, 210, 70], [338, 300, 40], [378, 150, 40], [372, 280, 66], [392, 225, 34]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 6, y + h / 2, x, y + h); c.stroke(); }
      if (marks.length) {   // the notch, deeper with every swing
        const d = depth(), h = 14 + 24 * marks.length / SPOTS;
        shape(c, [[411, CUT - h], [408 - d, CUT], [411, CUT + h]], '#f0d4a4', '#3b2010', 4);
        c.strokeStyle = '#c8955a'; c.lineWidth = 3;
        for (const k of [0.3, 0.6]) { c.beginPath(); c.moveTo(408 - d * k, CUT - h * (1 - k) * 0.8); c.lineTo(408 - d * k, CUT + h * (1 - k) * 0.8); c.stroke(); }
      }
      for (const [x, y, r, col] of [[268, 74, 62, '#2f6b26'], [452, 74, 62, '#2f6b26'], [360, 30, 92, '#357a2b'], [312, 74, 56, '#3f8a30'], [410, 72, 56, '#3f8a30']]) Art.oval(c, x, y, r, r * 0.8, col, '#23461d', 4);
      for (const [x, y] of [[300, 40], [384, 16], [430, 64], [262, 76], [352, 74]]) Art.oval(c, x, y, 20, 13, '#63b044');
    }
    function drawRock(c) {
      shape(c, [[196, 388], [184, 292], [222, 204], [296, 152], [404, 140], [486, 184], [536, 278], [522, 388]], '#9aa0aa', '#3f434c', 6);
      shape(c, [[222, 204], [296, 152], [404, 140], [360, 196], [268, 226]], '#c3c8d2');
      shape(c, [[486, 184], [536, 278], [522, 388], [440, 388], [462, 260]], '#7d838f');
      c.strokeStyle = 'rgba(63,67,76,.55)'; c.lineWidth = 3;
      for (const line of [[[268, 226], [250, 300], [272, 352]], [[360, 196], [420, 232], [462, 260]], [[300, 372], [360, 350], [396, 388]]]) { c.beginPath(); line.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
      c.strokeStyle = '#2b2e36'; c.lineWidth = 5; c.lineCap = 'round';
      for (const m of marks) {   // a jagged split through each blow, with one short branch
        const a = m.tilt * 3 + m.x, at = (along, off) => [m.x + Math.cos(a) * along - Math.sin(a) * off, m.y + Math.sin(a) * along + Math.cos(a) * off];
        for (const line of [[[-34, 3], [-20, -5], [-8, 4], [5, -3], [17, 6], [33, -2]], [[5, -3], [9, -15], [19, -21]]]) { c.beginPath(); line.forEach((q, i) => i ? c.lineTo(...at(...q)) : c.moveTo(...at(...q))); c.stroke(); }
        Art.oval(c, m.x, m.y, 6, 5, '#565b66');
      }
    }

    const g = {
      down: strike,
      peek: () => ({ spot: spot && { x: spot.x, y: spot.y } }),
      update(dt) {
        if (spot) { spot.left -= dt; if (spot.left <= 0) next(); }
        if (g.over()) fall += dt;
        shake = Math.max(0, shake - dt); swing = Math.max(0, swing - dt * 5);
        for (const p of chips) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; }
        while (chips.length && chips[0].y > H + 20) chips.shift();
      },
      draw(c) {
        Art.rect(c, 0, 0, W, H, tree ? '#a9d8f0' : '#c9d3dd');
        Art.rect(c, 0, 340, W, H - 340, tree ? '#7fb765' : '#a99a82');
        for (let i = 0; i < 26; i++) { const x = Art.seeded(i, 3) * W, y = 350 + Art.seeded(i, 8) * 84; Art.rect(c, x, y, tree ? 4 : 10, tree ? 12 : 6, tree ? '#5c9c37' : '#8b7d68', 3); }
        Art.oval(c, 360, 392, 190, 24, 'rgba(0,0,0,.22)');
        const wobble = Math.sin(shake * 90) * 8;
        if (tree && fall && hits) {
          const hinge = 408 - depth(), part = (top, height) => { c.beginPath(); c.rect(-W, top, W * 3, height); c.clip(); drawTree(c); };
          c.save(); c.translate(hinge, CUT); c.rotate(Math.min(1.75, fall * fall * 7)); c.translate(-hinge, -CUT); part(-H, H + CUT); c.restore();
          c.save(); part(CUT, H - CUT); c.restore();
          Art.oval(c, 360, CUT, 48, 11, '#f0d4a4', '#3b2010', 4); Art.oval(c, 360, CUT, 26, 5, null, '#c8955a', 3);
        } else if (tree) {
          c.save(); c.translate(wobble, 0); drawTree(c); c.restore();
        } else if (!fall) { c.save(); c.translate(wobble, 0); drawRock(c); c.restore(); }
        else for (const s of [-1, 1]) {   // split down the middle
          c.save(); c.translate(360 + s * Math.min(70, fall * 320), 388); c.rotate(s * Math.min(0.3, fall * 1.4)); c.translate(-360, -388);
          c.beginPath(); c.rect(s < 0 ? 0 : 360, 0, 360, H); c.clip(); drawRock(c); c.restore();
        }
        for (const p of chips) Art.rect(c, p.x - p.size / 2, p.y - p.size / 2, p.size, p.size, p.color, 2);
        if (swing > 0) { c.save(); c.translate(struck[0] + 40, struck[1] + 26); c.rotate(-swing * 1.1); Art.emoji(c, tree ? '🪓' : '⛏️', -10, -26, 70); c.restore(); }
        if (spot) {
          const { x, y } = spot, col = spot.gold ? '#ffd21f' : '#fff', k = Math.max(0, spot.left / spot.life);
          Art.oval(c, x, y, R, R, spot.gold ? 'rgba(255,210,31,.45)' : 'rgba(255,255,255,.28)', '#3b2010', 7);
          Art.oval(c, x, y, R, R, null, col, 3);
          Art.oval(c, x, y, R + 30 * k, R + 30 * k, null, col, 3);   // the ring closes as time runs out
          Art.oval(c, x, y, 11, 11, spot.gold ? '#ffd21f' : '#ff5a3c', '#3b2010', 3);
          if (spot.gold) Art.emoji(c, '✨', x + 28, y - 30, 30);
          if (shown <= 2) { if (tree) tip(x + R + 26, y, Math.PI, 'Click!'); else tip(x - R - 26, y, 0, 'Click!'); }
        }
        banner(c, g.over() ? (!tree ? 'Cracked it!' : hits ? 'Timber!' : 'Too slow!') : `Hit the spots · ${shown} of ${SPOTS}`);
        say(`Hits ${hits}${gold ? ` · gold ${gold}` : ''}`, 640, 410, 20);
      }
    };
    run(tree ? 'Chopping a tree' : 'Breaking a rock', tree ? 'Cut the notch at the base: click each mark before its ring closes. Gold marks give extra.' : 'Click each marked spot before its ring closes. Gold spots give extra.', g);
    next();
  }

  return { chop, butcher, clean, fishing, milk, gather, key, run, say, tip, banner, get live() { return live; } };
})();
