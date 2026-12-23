'use strict';
// The food is drawn smooth and shaded at the screen's full resolution; the world, chef and tools stay pixel art.
const Food = (() => {
  const TAU = Math.PI * 2;
  const rand = (i, k) => Art.seeded(i, k);
  // blend a hex colour toward white (k > 0) or black (k < 0)
  function tone(hex, k) {
    const n = parseInt(hex.slice(1), 16), to = k > 0 ? 255 : 0, f = Math.abs(k);
    const ch = v => Math.round(v + (to - v) * f);
    return `rgb(${ch(n >> 16)},${ch(n >> 8 & 255)},${ch(n & 255)})`;
  }
  // light from the upper left
  function shade(c, x, y, rx, ry, color) {
    const r = Math.max(rx, ry), g = c.createRadialGradient(x - rx * 0.35, y - ry * 0.45, r * 0.08, x, y, r * 1.15);
    g.addColorStop(0, tone(color, 0.38)); g.addColorStop(0.5, color); g.addColorStop(1, tone(color, -0.28));
    return g;
  }
  function paint(c, fill, edge, lw = 2) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
  }
  function oval(c, x, y, rx, ry, fill, edge, lw, turn = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, TAU); paint(c, fill, edge, lw); }
  const ball = (c, x, y, rx, ry, color, edge = tone(color, -0.45), lw = 1.6, turn = 0) => oval(c, x, y, rx, ry, shade(c, x, y, rx, ry, color), edge, lw, turn);
  const gloss = (c, x, y, rx, ry, a = 0.5, turn = -0.5) => oval(c, x, y, rx, ry, `rgba(255,255,255,${a})`, null, 0, turn);
  // a closed smooth curve through the points
  function smooth(c, pts) {
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = pts.length;
    c.beginPath(); c.moveTo(...mid(pts[n - 1], pts[0]));
    for (let i = 0; i < n; i++) c.quadraticCurveTo(...pts[i], ...mid(pts[i], pts[(i + 1) % n]));
    c.closePath();
  }
  const stroke = (c, color, lw, draw) => { c.beginPath(); draw(); c.strokeStyle = color; c.lineWidth = lw; c.lineCap = 'round'; c.stroke(); };
  const specks = (c, n, seed, x, y, rx, ry, color, size) => { for (let i = 0; i < n; i++) { const a = rand(i, seed) * TAU, d = Math.sqrt(rand(i, seed + 1)); oval(c, x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, size, size * 0.8, color); } };

  function tomatoSlice(c, x, y, r) {
    oval(c, x, y + r * 0.14, r, r * 0.84, '#8e1f14');
    ball(c, x, y, r, r * 0.84, '#e2432d', '#8e1f14', 1.4);
    oval(c, x, y, r * 0.76, r * 0.62, '#f5846a');
    for (let k = 0; k < 4; k++) {
      const a = k / 4 * TAU + 0.6, px = x + Math.cos(a) * r * 0.42, py = y + Math.sin(a) * r * 0.34;
      oval(c, px, py, r * 0.23, r * 0.17, '#d63a26', null, 0, a);
      for (let j = -1; j <= 1; j += 2) oval(c, px + j * r * 0.07, py + j * r * 0.03, r * 0.055, r * 0.04, '#ffe08a');
    }
    oval(c, x, y, r * 0.14, r * 0.11, '#ffc1ab'); gloss(c, x - r * 0.45, y - r * 0.4, r * 0.22, r * 0.09);
  }
  // a ruffled leaf with its veins
  function leaf(c, x, y, rx, ry, color, turn, seed) {
    const pts = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU, k = 1 + (i % 2 ? 0.13 : -0.09) + (rand(i, seed) - 0.5) * 0.12; return [Math.cos(a) * rx * k, Math.sin(a) * ry * k]; });
    c.save(); c.translate(x, y); c.rotate(turn);
    smooth(c, pts); paint(c, shade(c, 0, 0, rx, ry, color), tone(color, -0.42), 1.4);
    stroke(c, 'rgba(238,252,208,.6)', Math.max(1, rx * 0.05), () => { c.moveTo(-rx * 0.8, ry * 0.1); c.quadraticCurveTo(0, -ry * 0.12, rx * 0.72, -ry * 0.02); });
    for (const k of [-0.4, 0, 0.35]) for (const s of [-1, 1]) stroke(c, 'rgba(238,252,208,.32)', Math.max(0.7, rx * 0.025), () => { c.moveTo(rx * k, -ry * 0.03); c.quadraticCurveTo(rx * (k + 0.14), s * ry * 0.3, rx * (k + 0.28), s * ry * 0.62); });
    c.restore();
  }
  // a strawberry cut lengthways
  function berrySlice(c, x, y, r, turn = 0) {
    const heart = k => { c.beginPath(); c.moveTo(0, r * 1.12 * k); c.bezierCurveTo(-r * 0.9 * k, r * 0.5 * k, -r * 1.15 * k, -r * 0.55 * k, -r * 0.5 * k, -r * 0.8 * k); c.quadraticCurveTo(0, -r * 0.95 * k, r * 0.5 * k, -r * 0.8 * k); c.bezierCurveTo(r * 1.15 * k, -r * 0.55 * k, r * 0.9 * k, r * 0.5 * k, 0, r * 1.12 * k); c.closePath(); };
    c.save(); c.translate(x, y); c.rotate(turn);
    heart(1); paint(c, shade(c, 0, 0, r, r, '#e6324a'), '#8a1428', 1.4); heart(0.74); paint(c, '#ff8a96'); heart(0.42); paint(c, '#ffe0e0');
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2; oval(c, Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.78, r * 0.055, r * 0.09, '#ffe08a', null, 0, a); }
    c.restore();
  }
  // a whole one, leaves and all
  function berry(c, x, y, r, turn = 0) {
    c.save(); c.translate(x, y); c.rotate(turn);
    c.beginPath(); c.moveTo(0, r * 1.2); c.bezierCurveTo(-r * 1.05, r * 0.62, -r * 1.3, -r * 0.6, -r * 0.55, -r * 0.82); c.quadraticCurveTo(0, -r, r * 0.55, -r * 0.82); c.bezierCurveTo(r * 1.3, -r * 0.6, r * 1.05, r * 0.62, 0, r * 1.2); c.closePath();
    paint(c, shade(c, 0, 0, r * 1.05, r * 1.1, '#e6283c'), '#7e1020', Math.max(1.4, r * 0.05));
    for (let j = 0; j < 5; j++) for (let i = -2; i <= 2; i++) { const px = (i + (j % 2) * 0.5) * r * (0.42 - j * 0.045), py = (-0.5 + j * 0.34) * r; if (Math.abs(px) > r * (0.86 - j * 0.15)) continue; oval(c, px, py, r * 0.045, r * 0.075, '#ffe08a', 'rgba(110,10,25,.55)', Math.max(0.6, r * 0.018)); }
    gloss(c, -r * 0.42, -r * 0.3, r * 0.14, r * 0.3, 0.4, 0.3);
    for (let i = 0; i < 6; i++) { const a = Math.PI + (i + 0.5) / 6 * Math.PI, d = i % 2 ? 0.62 : 0.78; c.beginPath(); c.moveTo(-r * 0.14, -r * 0.86); c.quadraticCurveTo(Math.cos(a) * r * d * 0.9, -r * 0.98 + Math.sin(a) * r * 0.05, Math.cos(a) * r * d, -r * 0.62 - Math.sin(a) * -r * 0.12); c.quadraticCurveTo(Math.cos(a) * r * 0.3, -r * 0.66, r * 0.14, -r * 0.86); c.closePath(); paint(c, i % 2 ? '#5cac3c' : '#3f8a2f', '#235018', Math.max(1, r * 0.028)); }
    stroke(c, '#3f8a2f', Math.max(2, r * 0.11), () => { c.moveTo(0, -r * 0.86); c.quadraticCurveTo(r * 0.02, -r * 1.1, r * 0.2, -r * 1.2); });
    c.restore();
  }
  function cube(c, x, y, s, top, edge) {
    const face = (pts, fill) => { c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(x + a * s, y + b * s) : c.moveTo(x + a * s, y + b * s)); c.closePath(); paint(c, fill, edge, 1.2); };
    face([[-6, -2], [0, -6], [7, -2], [1, 2]], tone(top, 0.35));
    face([[-6, -2], [1, 2], [1, 9], [-6, 5]], top);
    face([[1, 2], [7, -2], [7, 5], [1, 9]], tone(top, -0.18));
  }
  function carrotCoin(c, x, y, r) {
    oval(c, x, y + r * 0.34, r, r * 0.72, '#a5540d');
    ball(c, x, y, r, r * 0.72, '#f5912a', '#a5540d', 1.4);
    oval(c, x, y, r * 0.62, r * 0.43, null, 'rgba(255,208,140,.9)', 1.2);
    oval(c, x, y, r * 0.32, r * 0.23, '#ffbd5c');
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; stroke(c, 'rgba(255,214,150,.75)', 0.8, () => { c.moveTo(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.22); c.lineTo(x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.48); }); }
  }
  function fry(c, x, y, h, turn) {
    c.save(); c.translate(x, y); c.rotate(turn);
    c.beginPath(); c.roundRect(-4.5, -h / 2, 9, h, 2); paint(c, '#f2c84e', '#a4721a', 1.2);
    c.beginPath(); c.rect(1, -h / 2 + 1, 2.8, h - 2); paint(c, '#d9a52c');
    c.beginPath(); c.rect(-3, -h / 2 + 2, 2.2, h - 4); paint(c, '#ffe79a');
    oval(c, 0, -h / 2 + 2, 3.4, 1.8, '#fff1bd');
    c.restore();
  }
  function egg(c, x, y, rx, ry, turn = 0) {
    c.save(); c.translate(x, y); c.rotate(turn);
    c.beginPath(); c.moveTo(0, -ry);
    c.bezierCurveTo(rx * 0.72, -ry, rx * 1.04, -ry * 0.16, rx, ry * 0.2);
    c.bezierCurveTo(rx * 0.95, ry * 0.76, rx * 0.56, ry, 0, ry);
    c.bezierCurveTo(-rx * 0.56, ry, -rx * 0.95, ry * 0.76, -rx, ry * 0.2);
    c.bezierCurveTo(-rx * 1.04, -ry * 0.16, -rx * 0.72, -ry, 0, -ry);
    paint(c, shade(c, 0, 0, rx, ry, '#f3dcb8'), '#a5825a', Math.max(1.4, rx * 0.08));
    specks(c, 16, 21, 0, ry * 0.1, rx * 0.75, ry * 0.75, 'rgba(150,105,60,.35)', Math.max(0.7, rx * 0.035));
    gloss(c, -rx * 0.38, -ry * 0.42, rx * 0.17, ry * 0.25, 0.75, 0.55);
    c.restore();
  }
  function yolk(c, x, y, rx, ry) { ball(c, x, y, rx, ry, '#ffbb1c', '#d98a06', 1.6); gloss(c, x - rx * 0.35, y - ry * 0.4, rx * 0.26, ry * 0.18, 0.75); }

  // a crab seen from above, about 100 units across. `open` lists the parts whose shell is cracked, `bare` the ones with the meat gone.
  const CRAB = { clawL: [-36, -25], clawR: [36, -25], legsL: [-35, 17], legsR: [35, 17], shell: [0, 5] };
  function crab(c, open = {}, bare = {}) {
    const red = '#e8502c', edge = '#8e2414', flesh = (x, y, rx, ry, id) => { ball(c, x, y, rx, ry, bare[id] ? '#c98a72' : '#fff1e6', '#c9785c', 1); if (!bare[id]) { for (let i = -1; i < 2; i++) stroke(c, 'rgba(240,120,90,.6)', 1, () => { c.moveTo(x + i * rx * 0.45, y - ry * 0.6); c.quadraticCurveTo(x + i * rx * 0.45 + 2, y, x + i * rx * 0.45, y + ry * 0.6); }); } };
    for (const d of [-1, 1]) {
      const side = d < 0 ? 'L' : 'R';
      [[0, 8], [7, 17], [13, 27]].forEach(([dy, drop], i) => { for (const [lw, col] of [[7, edge], [4.6, tone(red, 0.05 - i * 0.06)]]) stroke(c, col, lw, () => { c.moveTo(d * 22, 6 + dy * 0.7); c.lineTo(d * (39 - i * 2), 2 + dy); c.lineTo(d * (46 - i * 5), 4 + drop); }); });
      if (open['legs' + side]) flesh(d * 34, 16, 9, 7, 'legs' + side);
      for (const [lw, col] of [[9, edge], [6.4, red]]) stroke(c, col, lw, () => { c.moveTo(d * 20, -6); c.quadraticCurveTo(d * 36, -4, d * 36, -16); });
      c.save(); c.translate(d * 36, -26); c.scale(d, 1);
      c.beginPath(); c.moveTo(-9, 10); c.bezierCurveTo(-18, -4, -10, -22, 4, -23); c.quadraticCurveTo(-3, -14, 2, -7); c.quadraticCurveTo(8, -12, 12, -20); c.bezierCurveTo(18, -6, 12, 12, 0, 13); c.closePath(); paint(c, shade(c, 0, -4, 15, 18, red), edge, 2.4);
      c.restore();
      if (open['claw' + side]) flesh(d * 36, -21, 8.5, 9, 'claw' + side); else gloss(c, d * 36 - 5, -27, 3, 6, 0.45, 0.3);
      stroke(c, edge, 2.6, () => { c.moveTo(d * 7, -13); c.lineTo(d * 8, -21); }); oval(c, d * 8, -22, 3.6, 3.8, '#241418'); oval(c, d * 8 - 1, -23.4, 1.2, 1.2, '#fff');
    }
    c.beginPath(); c.moveTo(-29, -2); c.bezierCurveTo(-26, -20, 26, -20, 29, -2); c.bezierCurveTo(28, 16, 14, 25, 0, 25); c.bezierCurveTo(-14, 25, -28, 16, -29, -2); c.closePath(); paint(c, shade(c, 0, 4, 30, 22, red), edge, 2.6);
    if (open.shell) flesh(0, 5, 20, 13, 'shell');
    else { gloss(c, -11, -6, 9, 3.6, 0.45, -0.3); specks(c, 16, 23, 0, 6, 20, 13, 'rgba(255,190,150,.7)', 1.3); stroke(c, edge, 1.8, () => { c.moveTo(-9, 15); c.quadraticCurveTo(0, 20, 9, 15); }); }
  }

  // a crayfish from above, about 100 units across: like the crab, but long, with a tail that fans out
  const CRAY = { clawL: [-24, -31], clawR: [24, -31], back: [0, -6], tail: [0, 16], fan: [0, 34] };
  function crayfish(c, open = {}, bare = {}, color = '#9a5434') {
    const edge = tone(color, -0.5), flesh = (x, y, rx, ry, id) => { ball(c, x, y, rx, ry, bare[id] ? '#c49a80' : '#fff0e4', '#c9785c', 1); if (!bare[id]) for (let i = -1; i < 2; i++) stroke(c, 'rgba(235,110,80,.65)', 1, () => { c.moveTo(x - rx * 0.6, y + i * ry * 0.45); c.quadraticCurveTo(x, y + i * ry * 0.45 + 2, x + rx * 0.6, y + i * ry * 0.45); }); };
    for (const d of [-1, 1]) {
      // feelers, walking legs, then an arm with its pincer
      stroke(c, edge, 1.2, () => { c.moveTo(d * 4, -24); c.quadraticCurveTo(d * 14, -52, d * 38, -46); });
      for (let i = 0; i < 4; i++) for (const [lw, col] of [[5, edge], [3, tone(color, 0.08)]]) stroke(c, col, lw, () => { c.moveTo(d * 9, -10 + i * 6); c.lineTo(d * (23 - i), -12 + i * 8); c.lineTo(d * (29 - i * 2), -4 + i * 9); });
      for (const [lw, col] of [[8, edge], [5.4, color]]) stroke(c, col, lw, () => { c.moveTo(d * 9, -15); c.quadraticCurveTo(d * 24, -14, d * 23, -26); });
      c.save(); c.translate(d * 24, -34); c.scale(d, 1);
      c.beginPath(); c.moveTo(-6, 10); c.bezierCurveTo(-11, -4, -7, -17, 1, -20); c.quadraticCurveTo(-1, -10, 2, -5); c.quadraticCurveTo(5, -11, 8, -17); c.bezierCurveTo(13, -5, 9, 10, 0, 12); c.closePath(); paint(c, shade(c, 0, -3, 11, 15, color), edge, 2.2);
      c.restore();
      const id = 'claw' + (d < 0 ? 'L' : 'R');
      if (open[id]) flesh(d * 24, -30, 6, 8, id); else gloss(c, d * 24 - 3, -36, 2.2, 5, 0.45, 0.3);
      oval(c, d * 6, -23, 2.8, 3, '#1c1014'); oval(c, d * 6 - 0.8, -24, 0.9, 0.9, '#fff');
    }
    // the tail: overlapping plates that narrow, then the fan
    for (const [a, len] of [[-0.75, 13], [-0.38, 15], [0, 16], [0.38, 15], [0.75, 13]]) ball(c, Math.sin(a) * 9, 34 + Math.cos(a) * 5, 5.4, len * 0.55, color, edge, 1.4, -a);
    for (let i = 4; i >= 0; i--) ball(c, 0, 6 + i * 6, 13 - i * 1.3, 5.6, tone(color, i % 2 ? 0.05 : -0.04), edge, 1.5);
    if (open.tail) flesh(0, 17, 7.5, 12, 'tail');
    if (open.fan) flesh(0, 34, 6, 6, 'fan');
    c.beginPath(); c.moveTo(0, -30); c.bezierCurveTo(13, -24, 15, -6, 12, 6); c.quadraticCurveTo(0, 12, -12, 6); c.bezierCurveTo(-15, -6, -13, -24, 0, -30); c.closePath(); paint(c, shade(c, 0, -8, 15, 20, color), edge, 2.2);
    if (open.back) flesh(0, -7, 8, 10, 'back');
    else { stroke(c, edge, 1.4, () => { c.moveTo(-10, -9); c.quadraticCurveTo(0, -3, 10, -9); }); gloss(c, -5, -18, 4, 7, 0.4, 0.4); specks(c, 10, 33, 0, -5, 9, 12, 'rgba(255,200,160,.55)', 1); }
  }

  // a porcini-like mushroom: fat cream stalk, brown cap
  function shroom(c, x, y, s, turn = 0) {
    c.save(); c.translate(x, y); c.rotate(turn); c.scale(s, s);
    smooth(c, [[-7, 2], [-10, 17], [0, 24], [10, 17], [7, 2]]); paint(c, shade(c, 0, 12, 11, 14, '#f2e6cc'), '#a48a64', 1.6);
    c.beginPath(); c.moveTo(-22, 4); c.bezierCurveTo(-20, -21, 20, -21, 22, 4); c.quadraticCurveTo(0, 12, -22, 4); c.closePath(); paint(c, shade(c, 0, -6, 23, 15, '#b06a34'), '#6a3a14', 1.8);
    gloss(c, -9, -8, 6, 3, 0.45);
    c.restore();
  }
  // and one cut lengthways
  function shroomSlice(c, x, y, s, turn) {
    c.save(); c.translate(x, y); c.rotate(turn); c.scale(s, s);
    c.beginPath(); c.moveTo(-15, 1); c.bezierCurveTo(-13, -16, 13, -16, 15, 1); c.quadraticCurveTo(10, 5, 5, 3); c.bezierCurveTo(5, 9, 8, 15, 4, 17); c.lineTo(-4, 17); c.bezierCurveTo(-8, 15, -5, 9, -5, 3); c.quadraticCurveTo(-10, 5, -15, 1); c.closePath();
    paint(c, '#f8eed8', '#8a5428', 2.4);
    for (let i = -3; i <= 3; i++) stroke(c, 'rgba(176,130,86,.7)', 0.9, () => { c.moveTo(i * 2.2, -1); c.lineTo(i * 3.6, 3); });
    c.restore();
  }
  // a little bunch of grapes, the stalk at the top
  function grapes(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    stroke(c, '#6a4a1c', 3.5, () => { c.moveTo(0, -14); c.quadraticCurveTo(1, -24, 7, -28); });
    leaf(c, 14, -19, 13, 9, '#5a9a30', -0.35, 4);
    for (const [gx, gy] of [[-14, -10], [-3, -13], [9, -12], [17, -6], [-19, -1], [-8, -2], [3, -3], [13, 4], [-12, 8], [-1, 7], [7, 13], [-5, 17], [2, 24]]) { ball(c, gx, gy, 7.6, 7.8, '#8a4ab4', '#3f1a5c', 1.3); oval(c, gx - 2.6, gy - 2.8, 2, 1.6, 'rgba(255,255,255,.6)'); }
    c.restore();
  }
  // a tied bunch of herbs
  function herbBunch(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    for (const [tx, ty] of [[-22, -20], [-9, -28], [7, -27], [21, -17]]) {
      stroke(c, '#3f7a24', 3, () => { c.moveTo(tx * -0.12, 24); c.quadraticCurveTo(tx * 0.25, 4, tx, ty); });
      for (let k = 0; k < 4; k++) { const t = 0.32 + k * 0.18, px = tx * t * 0.8, py = 24 + (ty - 24) * t; leaf(c, px - 6, py, 7, 4, '#5a9a30', -0.6, k + 3); leaf(c, px + 6, py - 3, 7, 4, '#74b444', 0.6, k + 9); }
      leaf(c, tx, ty, 8, 5, '#86c44c', tx * 0.03, 12);
    }
    c.beginPath(); c.roundRect(-9, 12, 18, 7, 2); paint(c, '#c8955a', '#6a3c14', 1.3);
    c.restore();
  }

  // ---- one helping of an ingredient, about 70 units across at s = 1 ---------
  const DRAW = {
    chopped_tomato(c) { for (const [x, y] of [[-14, -9], [13, -11], [-9, 10], [15, 8]]) tomatoSlice(c, x, y, 14); },
    chopped_lettuce(c) { [[-17, -6, -0.5], [8, -13, 0.4], [18, 6, 0.9], [-10, 12, 0.2], [3, 2, -0.2]].forEach(([x, y, a], i) => leaf(c, x, y, 18, 12, i % 2 ? '#7fc445' : '#97d457', a, i + 2)); },
    chopped_onion(c) { for (const [x, y] of [[-16, -9], [1, -14], [16, -6], [-7, 3], [9, 7], [-20, 9], [-2, 15]]) cube(c, x, y, 1.15, '#f3e2f0', '#9a5c87'); },
    chopped_carrot(c) { for (const [x, y] of [[-16, -9], [6, -14], [18, 3], [-6, 3], [-17, 13], [6, 14]]) carrotCoin(c, x, y, 10.5); },
    chopped_potato(c) { [[-20, 2, -0.5], [-11, -3, -0.18], [-2, 3, 0.12], [8, -2, -0.3], [17, 3, 0.32], [3, 1, 1.25], [-8, 6, -1.1]].forEach(([x, y, a]) => fry(c, x, y, 32, a)); },
    flour(c) {
      smooth(c, [[-32, 14], [-22, 2], [-10, -12], [2, -15], [13, -6], [23, 4], [33, 15], [16, 20], [-12, 21]]);
      paint(c, shade(c, 0, 4, 32, 20, '#f6ecd4'), '#b3a07c', 1.4);
      gloss(c, -8, -4, 9, 4, 0.7); specks(c, 40, 5, 0, 5, 27, 12, 'rgba(176,150,105,.4)', 0.9);
      specks(c, 7, 9, 0, 21, 36, 4, '#f6ecd4', 1.5);
    },
    egg(c) { egg(c, 0, 0, 15, 19); },
    fish_fillet(c, pale = '#f4dcc6', edge = '#a9785a', line = '#fff7ee') {
      smooth(c, [[-37, 2], [-28, -12], [-6, -17], [18, -11], [39, -3], [39, 3], [18, 12], [-10, 17], [-30, 12]]);
      paint(c, shade(c, 0, 0, 38, 18, pale), edge, 1.8);
      for (let i = 0; i < 6; i++) stroke(c, line, 1.8, () => { const x = -24 + i * 10, k = 1 - i * 0.11; c.moveTo(x, -12 * k); c.quadraticCurveTo(x + 9 * k, 0, x, 12 * k); });
      stroke(c, 'rgba(150,80,50,.45)', 1.2, () => { c.moveTo(-30, 1); c.quadraticCurveTo(0, -3, 34, 0); });
      gloss(c, -13, -9, 11, 3.2, 0.45, -0.1);
    },
    salmon_fillet(c) { DRAW.fish_fillet(c, '#f58a66', '#a5462e', 'rgba(255,226,214,.95)'); stroke(c, '#8c97a2', 3.5, () => { c.moveTo(-29, 13); c.quadraticCurveTo(0, 21, 30, 8); }); },
    bass_fillet(c) { DRAW.fish_fillet(c, '#fbf0e6', '#8c8f98', '#ffffff'); stroke(c, '#6a7886', 3.5, () => { c.moveTo(-29, 13); c.quadraticCurveTo(0, 21, 30, 8); }); for (let i = 0; i < 4; i++) stroke(c, 'rgba(120,132,146,.5)', 1.4, () => { c.moveTo(-20 + i * 12, 15 - i); c.lineTo(-18 + i * 12, 11 - i); }); },
    crab_meat(c) {
      for (const [x, y, a] of [[-13, 7, 0.4], [12, 8, -0.4], [-2, -8, 0.1], [-19, -5, -0.7], [17, -6, 0.6], [1, 7, -0.1]]) {
        c.save(); c.translate(x, y); c.rotate(a);
        smooth(c, [[-14, 0], [-8, -8], [8, -8], [15, -1], [8, 7], [-8, 8]]); paint(c, shade(c, 0, 0, 15, 8, '#fff2e8'), '#d08a70', 1.3);
        c.beginPath(); c.ellipse(0, -5, 10, 3.4, 0, 0, TAU); paint(c, '#f0785a'); for (let i = -2; i < 3; i++) stroke(c, 'rgba(230,150,125,.7)', 0.9, () => { c.moveTo(i * 4, -4); c.lineTo(i * 4 + 1.5, 6); });
        c.restore();
      }
    },
    tuna_steak(c) {
      smooth(c, [[-29, -4], [-16, -20], [10, -21], [29, -7], [26, 13], [6, 22], [-20, 18]]);
      paint(c, shade(c, 0, 0, 31, 22, '#b23645'), '#601520', 2);
      for (const k of [0.74, 0.5, 0.27]) oval(c, 2, 1, 28 * k, 20 * k, null, 'rgba(255,170,175,.38)', 1.4, -0.15);
      stroke(c, 'rgba(255,190,190,.45)', 1.2, () => { c.moveTo(2, 1); c.lineTo(-24, -8); c.moveTo(2, 1); c.lineTo(20, 14); });
      gloss(c, -11, -11, 10, 4, 0.35);
    },
    steak(c) {
      const cut = [[-37, -4], [-28, -20], [-4, -25], [20, -22], [36, -9], [34, 10], [16, 23], [-8, 18], [-28, 20]];
      smooth(c, cut.map(([x, y]) => [x * 1.05, y * 1.07 + 3])); paint(c, '#d9bd9d', '#8c6248', 1.4);
      smooth(c, cut); paint(c, '#f7e3cb', '#a9785a', 1.6);
      smooth(c, cut.map(([x, y]) => [x * 0.84, y * 0.8 + 1])); paint(c, shade(c, 0, 0, 33, 22, '#bd3f39'), '#8c2a26', 1);
      for (let i = 0; i < 9; i++) { const x = -22 + rand(i, 31) * 40, y = -12 + rand(i, 32) * 23; stroke(c, 'rgba(255,226,208,.75)', 1 + rand(i, 33), () => { c.moveTo(x, y); c.quadraticCurveTo(x + 5, y - 4, x + 9 + rand(i, 34) * 4, y + 2); }); }
      stroke(c, '#f7e3cb', 5, () => { c.moveTo(2, -18); c.quadraticCurveTo(9, -5, 26, -4); });
      ball(c, 12, -7, 5.5, 4.5, '#f4ead6', '#b89c7a'); gloss(c, -18, -10, 9, 3.5, 0.3);
    },
    ground_beef(c) {
      oval(c, 0, 4, 31, 21, '#6e2a20');
      ball(c, 0, 0, 30, 21, '#b04c3d', '#6e2a20', 1.6);
      for (let i = 0; i < 60; i++) { const a = rand(i, 41) * TAU, d = Math.sqrt(rand(i, 42)); ball(c, Math.cos(a) * 26 * d, Math.sin(a) * 17 * d, 3.4, 2.6, i % 5 ? (i % 2 ? '#b85445' : '#a84334') : '#e3ad98', 'rgba(110,30,20,.45)', 0.7); }
    },
    ribs(c) {
      for (let i = 0; i < 4; i++) { const x = -24 + i * 16; for (const y of [-15, 15]) { c.beginPath(); c.roundRect(x - 3.5, y - 7, 7, 14, 3); paint(c, shade(c, x, y, 5, 8, '#efe2c6'), '#a48a64', 1.2); oval(c, x, y + Math.sign(y) * 5, 4.4, 3, '#f7ecd4', '#a48a64', 1); } }
      smooth(c, [[-34, -11], [-18, -16], [0, -13], [19, -16], [34, -11], [35, 9], [20, 15], [0, 12], [-18, 15], [-34, 10]]);
      paint(c, shade(c, 0, 0, 36, 18, '#a04526'), '#52200f', 1.8);
      for (let i = 0; i < 3; i++) stroke(c, 'rgba(60,18,5,.55)', 2.4, () => { const x = -16 + i * 16; c.moveTo(x, -13); c.quadraticCurveTo(x + 4, 0, x, 12); });
      for (const [x, y] of [[-24, -7], [-8, -5], [9, -8], [25, -5]]) gloss(c, x, y, 6, 2.2, 0.45, -0.25);
    },
    chicken_breast(c) {
      smooth(c, [[-32, -2], [-22, -18], [0, -22], [21, -14], [35, 4], [26, 13], [4, 19], [-22, 17]]);
      paint(c, shade(c, 0, 0, 34, 22, '#f3c4a0'), '#b07b58', 1.8);
      for (let i = 0; i < 4; i++) stroke(c, 'rgba(176,110,75,.45)', 1.1, () => { c.moveTo(-22 + i * 5, -6 + i * 6); c.quadraticCurveTo(0, -13 + i * 8, 26 - i * 3, 3 + i * 3); });
      gloss(c, -12, -12, 11, 4.5, 0.6, -0.35);
    },
    chicken_wings(c) {
      const wing = (x, y, turn) => {
        c.save(); c.translate(x, y); c.rotate(turn);
        smooth(c, [[-19, -2], [-13, -12], [-1, -9], [9, -6], [20, -8], [22, 2], [11, 8], [-2, 12], [-15, 9]]);
        paint(c, shade(c, 0, 0, 22, 13, '#eeb27c'), '#9c6030', 1.6);
        specks(c, 14, 51, 0, 1, 15, 7, 'rgba(150,80,30,.4)', 1); gloss(c, -9, -5, 6, 2.6, 0.55);
        c.restore();
      };
      wing(-9, 7, -0.35); wing(11, -7, 0.55);
    },
    drumsticks(c) {
      stroke(c, '#a48a64', 10, () => { c.moveTo(8, 2); c.lineTo(31, 8); });
      stroke(c, '#f4e8ce', 7.5, () => { c.moveTo(8, 2); c.lineTo(31, 8); });
      ball(c, 33, 4.5, 5.2, 5, '#f4e8ce', '#a48a64', 1.3); ball(c, 30, 12.5, 5.2, 5, '#f4e8ce', '#a48a64', 1.3);
      smooth(c, [[-30, -6], [-20, -21], [0, -19], [12, -6], [17, 3], [10, 8], [-1, 13], [-18, 16], [-28, 8]]);
      paint(c, shade(c, -7, -3, 24, 18, '#dc8f4e'), '#80461c', 1.8);
      specks(c, 18, 61, -9, -2, 16, 12, 'rgba(120,55,10,.35)', 1.1); gloss(c, -17, -11, 8, 4.5, 0.55, -0.6);
    },
    bun(c) {
      c.beginPath(); c.ellipse(0, 6, 31, 13, 0, 0, TAU); paint(c, shade(c, 0, 6, 31, 13, '#d69243'), '#8c561a', 1.6);
      c.beginPath(); c.moveTo(-32, 5); c.bezierCurveTo(-33, -25, 33, -25, 32, 5); c.quadraticCurveTo(0, 14, -32, 5); c.closePath();
      paint(c, shade(c, 0, -5, 32, 20, '#e29c46'), '#8c561a', 1.8);
      [[-19, -4, -0.6], [-8, -12, 0.3], [5, -9, -0.2], [17, -7, 0.7], [-2, -2, 0.5], [11, -15, -0.8], [23, 0, 0.2], [-12, 2, -0.3]].forEach(([x, y, a]) => { oval(c, x, y + 0.8, 3.2, 1.8, 'rgba(120,70,10,.4)', null, 0, a); oval(c, x, y, 3.2, 1.8, '#fff0c4', null, 0, a); });
      gloss(c, -15, -10, 8, 3.5, 0.45);
    },
    cheese(c) {
      const face = (pts, fill) => { c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.closePath(); paint(c, fill, '#a87d10', 1.6); };
      face([[-29, -5], [14, -19], [30, -8]], '#ffe58a');
      face([[-29, -5], [30, -8], [30, 13], [-29, 17]], '#f7c63e');
      for (const [x, y, r] of [[-16, 4, 5.5], [1, 10, 3.5], [14, 0, 4.5], [23, 8, 2.6], [-6, -1, 2.2]]) { oval(c, x, y, r, r * 0.88, '#c8920f'); oval(c, x + r * 0.16, y + r * 0.2, r * 0.74, r * 0.66, '#e6ad22'); }
      oval(c, 8, -12, 4, 1.8, '#dfae2c'); stroke(c, 'rgba(255,255,255,.6)', 1.4, () => { c.moveTo(-26, -3); c.lineTo(28, -6); });
    },
    chopped_strawberry(c) { for (const [x, y, r, a] of [[-15, -8, 13, -0.3], [13, -11, 13, 0.4], [-7, 11, 13, 0.15], [17, 9, 12, -0.5]]) berrySlice(c, x, y, r, a); },
    corn(c) {
      for (const [x, y, a, col] of [[-19, 5, 2.5, '#6aaa3a'], [-21, -5, 3.4, '#8cc84a']]) leaf(c, x, y, 17, 7, col, a, 5);
      c.save(); c.rotate(-0.12); ball(c, 4, 0, 30, 15, '#ffca28', '#a8760a', 1.6);
      for (let j = -2; j <= 2; j++) for (let i = -5; i <= 5; i++) { const x = 4 + i * 5 + (j % 2) * 2.5, y = j * 5.4; if (((x - 4) / 28) ** 2 + (y / 13) ** 2 > 1) continue; oval(c, x, y, 2.3, 2.3, '#ffe169', 'rgba(150,90,0,.55)', 0.8); }
      gloss(c, -6, -8, 12, 3, 0.55, -0.05); c.restore();
      leaf(c, -18, 11, 15, 6, '#5a9a30', 0.35, 9);
    },
    chopped_corn(c) { for (let i = 0; i < 34; i++) { const a = i * 2.39, d = Math.sqrt(i / 34); ball(c, Math.cos(a) * 25 * d, Math.sin(a) * 16 * d + 2 - (1 - d) * 7, 4.6, 4, i % 3 ? '#ffd23f' : '#ffe77a', '#a8760a', 1); } },
    chopped_pumpkin(c) { for (const [x, y] of [[-17, 5], [2, 9], [18, 3], [-8, -4], [10, -6], [1, -13]]) cube(c, x, y, 1.45, '#ff9a2a', '#a8560a'); },
    chopped_pepper(c) { [[-16, -4, -0.7, '#e8382c'], [2, -10, 0.2, '#f0b020'], [15, 1, 0.9, '#e8382c'], [-8, 9, 0.3, '#4f9e36'], [9, 11, -0.4, '#f0b020'], [-1, 0, -1.2, '#e8382c']].forEach(([x, y, a, col]) => { stroke(c, tone(col, -0.45), 9, () => c.arc(x, y + 8, 13, -2.2 + a, -0.9 + a)); stroke(c, col, 6, () => c.arc(x, y + 8, 13, -2.2 + a, -0.9 + a)); }); },
    chopped_garlic(c) { for (let i = 0; i < 26; i++) { const a = i * 2.39, d = Math.sqrt(i / 26); cube(c, Math.cos(a) * 24 * d, Math.sin(a) * 14 * d + 3 - (1 - d) * 6, 0.62, '#fbf4e0', '#b8a47c'); } },
    chopped_cucumber(c) { for (const [x, y] of [[-17, -3], [3, -10], [18, 0], [-6, 8], [13, 12]]) { ball(c, x, y + 3, 14, 10, '#2f8a34', '#1a5420', 1.2); oval(c, x, y, 13, 9, '#d8f0b0', '#2f8a34', 2); oval(c, x, y, 7, 5, '#c4e492'); for (let k = 0; k < 6; k++) oval(c, x + Math.cos(k * 1.05) * 4.4, y + Math.sin(k * 1.05) * 3, 1.2, 1.6, '#f4fad8'); } },
    apple(c) { ball(c, 0, 3, 24, 23, '#e0342c', '#7e1414', 1.8); oval(c, -1, -17, 7, 3, '#a81e1a'); stroke(c, '#6a3c14', 3.4, () => { c.moveTo(0, -17); c.quadraticCurveTo(1, -27, 7, -30); }); leaf(c, 11, -24, 10, 5, '#5cac3c', -0.4, 3); gloss(c, -9, -7, 7, 9, 0.45, 0.4); },
    chopped_apple(c) { [[-15, -2, -0.6], [3, -9, 0.1], [17, 3, 0.7], [-6, 10, -0.2], [9, 13, 0.3]].forEach(([x, y, a]) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.arc(0, -5, 15, 0.35, Math.PI - 0.35); c.closePath(); paint(c, '#fdf0c8', '#c4342c', 3); oval(c, -3, 4, 1.4, 2.2, '#7a4a1c', null, 0, 0.5); oval(c, 3, 4, 1.4, 2.2, '#7a4a1c', null, 0, -0.5); c.restore(); }); },
    bacon(c) { for (const [y, a] of [[-12, -0.1], [1, 0.05], [14, -0.02]]) { c.save(); c.translate(0, y); c.rotate(a); const wave = k => { c.moveTo(-28, k); c.bezierCurveTo(-18, k - 7, -8, k + 6, 2, k); c.bezierCurveTo(12, k - 6, 20, k + 5, 28, k - 1); }; stroke(c, '#7a241c', 12, () => wave(0)); stroke(c, '#c4443a', 9, () => wave(0)); stroke(c, '#f6cdbc', 2.6, () => wave(-1.6)); stroke(c, '#f6cdbc', 1.6, () => wave(2.6)); c.restore(); } },
    sausage(c) { for (const [y, x] of [[-9, -3], [9, 4]]) { c.save(); c.translate(x, y); c.rotate(-0.18); stroke(c, '#6a2410', 17, () => { c.moveTo(-19, 0); c.quadraticCurveTo(0, 6, 19, 0); }); stroke(c, '#c0552c', 13.4, () => { c.moveTo(-19, 0); c.quadraticCurveTo(0, 6, 19, 0); }); stroke(c, 'rgba(255,190,150,.75)', 3, () => { c.moveTo(-15, -3); c.quadraticCurveTo(0, 1, 12, -3); }); for (const k of [-9, 3, 13]) stroke(c, 'rgba(60,14,0,.55)', 2.4, () => { c.moveTo(k, -3); c.lineTo(k - 4, 7); }); c.restore(); } },
    pork_chop(c) {
      smooth(c, [[-27, -6], [-12, -21], [13, -19], [29, -4], [22, 15], [2, 21], [-11, 9], [-25, 8]]); paint(c, shade(c, 0, 0, 30, 22, '#f09a9a'), '#9a4a50', 2);
      stroke(c, '#fbe6d8', 6, () => { c.moveTo(-23, -8); c.quadraticCurveTo(-6, -22, 17, -16); c.quadraticCurveTo(29, -6, 24, 8); });
      oval(c, -19, 3, 7, 6, '#f8ecd8', '#b89c7a', 2); stroke(c, 'rgba(255,230,226,.8)', 2, () => { c.moveTo(-6, 6); c.bezierCurveTo(0, -4, 8, 6, 17, -2); }); gloss(c, -2, -10, 9, 3, 0.4);
    },
    honey(c) {
      smooth(c, [[-22, -10], [-12, -17], [12, -17], [22, -10], [23, 18], [14, 27], [-14, 27], [-23, 18]]); paint(c, shade(c, 0, 4, 25, 24, '#f2a81c'), '#8a5a0a', 2.2);
      c.beginPath(); c.roundRect(-16, -28, 32, 12, 4); paint(c, '#c8955a', '#6a3c14', 2); stroke(c, '#8a5a2a', 2, () => { c.moveTo(-15, -22); c.lineTo(15, -22); });
      oval(c, 0, 7, 12, 10, '#fff3cf', '#a8760a', 1.6); oval(c, 0, 8, 6, 4.4, '#f0b429'); stroke(c, '#5a3a10', 1.6, () => { c.moveTo(-2, 4); c.lineTo(-2, 12); c.moveTo(2, 4); c.lineTo(2, 12); }); gloss(c, -14, -2, 3.4, 11, 0.55, 0.1);
    },
    apple_pie(c) { DRAW.pie(c, '#e8b24a', '#c8841c'); },
    pumpkin_pie(c) {
      ball(c, 0, 5, 36, 23, '#c98a3c', '#80501a', 1.8); ball(c, 0, 0, 35, 21, '#eec173', '#a9702a', 1.6); ball(c, 0, -1, 28, 16, '#e87a1c', '#a8500a', 1.4);
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; oval(c, Math.cos(a) * 31.5, Math.sin(a) * 18.5, 2.8, 2.2, '#f8d890', '#a9702a', 0.8); }
      ball(c, 0, -5, 8, 6, '#fffdf4', '#c9b8a0', 1); gloss(c, -12, -7, 9, 3, 0.4);
    },
    carrot_half(c) {
      c.beginPath(); c.moveTo(-17, -9); c.quadraticCurveTo(4, -15, 24, -3); c.quadraticCurveTo(29, 1, 24, 4); c.quadraticCurveTo(4, 14, -17, 10); c.closePath(); paint(c, shade(c, 0, 0, 24, 13, '#f58a22'), '#94480a', 2);
      oval(c, -17, 0, 5, 10, '#ffbd5c', '#94480a', 1.6); for (const x of [-4, 6, 14]) stroke(c, 'rgba(150,65,0,.5)', 1.6, () => { c.moveTo(x, -8 + x * 0.2); c.lineTo(x + 2, -3); }); gloss(c, 0, -7, 9, 2, 0.5, 0.1);
    },
    sponge(c) {
      c.beginPath(); c.moveTo(-32, -6); c.lineTo(-32, 11); c.bezierCurveTo(-32, 27, 32, 27, 32, 11); c.lineTo(32, -6); c.closePath(); paint(c, shade(c, 0, 8, 34, 20, '#f2cc7c'), '#a87430', 1.8);
      specks(c, 34, 15, 0, 13, 28, 8, 'rgba(170,112,40,.45)', 1.3); ball(c, 0, -6, 32, 14, '#dfa04c', '#9a5e22', 1.8); specks(c, 26, 16, 0, -6, 26, 10, 'rgba(120,64,14,.28)', 1.3); gloss(c, -12, -11, 11, 3, 0.45, -0.1);
    },
    pancake(c) { ball(c, 0, 4, 35, 22, '#c98a3c', '#80501a', 1.6); ball(c, 0, 0, 34, 21, '#eec173', '#a9702a', 1.4); oval(c, 0, 0, 27, 15.5, '#dd9c48'); specks(c, 24, 18, 0, 0, 24, 13, 'rgba(255,226,160,.6)', 1.8); specks(c, 14, 19, 0, 0, 24, 13, 'rgba(130,70,16,.35)', 1.6); gloss(c, -11, -7, 9, 3, 0.4); },
    omelette(c) {
      c.beginPath(); c.moveTo(-36, 6); c.bezierCurveTo(-34, -24, 34, -24, 36, 6); c.quadraticCurveTo(0, 22, -36, 6); c.closePath(); paint(c, shade(c, 0, -2, 36, 18, '#ffcf3f'), '#b98310', 2);
      stroke(c, '#fff0b0', 4, () => { c.moveTo(-32, 7); c.quadraticCurveTo(0, 21, 32, 7); }); specks(c, 16, 24, 0, -4, 26, 9, 'rgba(200,120,20,.4)', 1.9); specks(c, 9, 25, 0, 2, 25, 9, '#4f9e36', 1.5); gloss(c, -12, -10, 11, 3.4, 0.55, -0.15);
    },
    crab_cake(c) { ball(c, 0, 5, 29, 18, '#a8652a', '#6a3c14', 1.6); ball(c, 0, 0, 29, 18, '#dc9a4c', '#8a5220', 1.6); specks(c, 60, 26, 0, 0, 25, 15, '#f4c884', 1.7); specks(c, 14, 27, 0, 0, 23, 13, '#e8603c', 1.6); specks(c, 9, 28, 0, 0, 22, 12, '#4f9e36', 1.3); gloss(c, -9, -8, 7, 2.6, 0.35); },
    tortilla(c) { ball(c, 0, 2, 35, 23, '#caa05c', '#8c6428', 1.4); ball(c, 0, 0, 35, 22, '#f6e2b4', '#b98d4c', 1.4); specks(c, 15, 29, 0, 0, 28, 16, 'rgba(170,110,45,.45)', 2.6); gloss(c, -11, -9, 9, 3, 0.5); },
    noodles(c) {
      ball(c, 0, 3, 34, 20, '#d9ac54', '#94681c', 1.6);
      for (const [lw, col] of [[4.6, '#a9782a'], [3, '#f8dd94']]) for (let i = 0; i < 11; i++) stroke(c, col, lw, () => { const y = -13 + i * 2.8, w = 30 - Math.abs(i - 5) * 2.6; c.moveTo(-w, y + 2); c.bezierCurveTo(-w * 0.4, y - 9, w * 0.4, y + 10, w, y); });
    },
    pie(c, fill = '#d8304a', edge = '#8a1428') {
      ball(c, 0, 6, 38, 25, '#5a90c8', '#1c3c66', 1.8); ball(c, 0, 0, 38, 24, '#e2a24a', '#8c5a1c', 1.8);
      for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; ball(c, Math.cos(a) * 34, Math.sin(a) * 20.5, 4.4, 3.2, '#eebb6c', '#a26a26', 0.9); }
      oval(c, 0, 0, 29, 17, fill, edge, 1.2); specks(c, 24, 13, 0, 0, 25, 14, 'rgba(255,235,200,.55)', 1.8);
      c.save(); c.beginPath(); c.ellipse(0, 0, 30, 18, 0, 0, TAU); c.clip();
      for (const d of [-1, 1]) for (let i = -2; i <= 2; i++) for (const [lw, col] of [[7, '#a26a26'], [5, '#f2c67c']]) stroke(c, col, lw, () => { c.moveTo(i * 14 - 24, -22 * d); c.lineTo(i * 14 + 24, 22 * d); });
      c.restore(); gloss(c, -14, -12, 8, 2.6, 0.4);
    },
    cheesecake(c) {
      c.beginPath(); c.moveTo(-34, -4); c.lineTo(-34, 11); c.bezierCurveTo(-34, 28, 34, 28, 34, 11); c.lineTo(34, -4); c.closePath(); paint(c, shade(c, 0, 8, 35, 20, '#fbeab8'), '#a87c34', 1.8);
      c.save(); c.clip(); c.beginPath(); c.ellipse(0, 19, 38, 15, 0, 0, TAU); c.rect(-40, 19, 80, 20); paint(c, '#b9793a'); c.beginPath(); c.moveTo(-34, 9); c.bezierCurveTo(-34, 25, 34, 25, 34, 9); c.lineTo(34, -4); c.lineTo(-34, -4); paint(c, '#fbeab8'); c.restore();
      ball(c, 0, -5, 34, 16, '#fff1c4', '#c99a44', 1.8); oval(c, 0, -5, 30, 13, null, 'rgba(210,140,50,.45)', 3); berrySlice(c, -9, -7, 8, -0.4); berrySlice(c, 10, -6, 8, 0.5); berrySlice(c, 0, 1, 7, 0);
    },
    yolk(c) { yolk(c, 0, 0, 17, 14); },
    rice(c) {
      smooth(c, [[-31, 14], [-24, -4], [-9, -15], [10, -14], [26, -2], [32, 14], [11, 20], [-12, 20]]);
      paint(c, shade(c, 0, 2, 32, 19, '#f7f4ea'), '#b3ab97', 1.5);
      for (let i = 0; i < 46; i++) { const a = rand(i, 91) * TAU, d = Math.sqrt(rand(i, 92)); oval(c, Math.cos(a) * 25 * d, 3 + Math.sin(a) * 14 * d, 3, 1.7, '#ffffff', '#cdc6b2', 0.6, rand(i, 93) * 3); }
    },
    pizza_base(c) {
      ball(c, 0, 3, 36, 24, '#d9a45a', '#8c5c22', 1.4); ball(c, 0, 0, 35, 22, '#f2d9a2', '#b98536', 1.2);
      oval(c, 0, 0, 28, 17, '#f6e3b4'); specks(c, 30, 95, 0, 0, 30, 18, 'rgba(255,255,255,.8)', 0.9);
    },
    pizza(c) {
      ball(c, 0, 3, 39, 28, '#b9772e', '#74461a', 1.4); ball(c, 0, 0, 38, 26, '#e0a24c', '#8c561a', 1.4);
      oval(c, 0, 0, 31, 21, '#c8371f', '#93240f', 1);
      for (const [x, y, r] of [[-17, -6, 9], [3, -11, 8], [18, -2, 9], [-9, 8, 10], [11, 9, 8], [1, -1, 7]]) ball(c, x, y, r, r * 0.66, '#f8dc74', '#d0a33a', 0.8);
      for (const [x, y] of [[-20, 4], [-4, -8], [15, -10], [6, 6]]) tomatoSlice(c, x, y, 6);
      for (const [x, y, a] of [[-10, -2, 0.6], [11, -1, -0.5], [-1, 12, 0.1]]) leaf(c, x, y, 7, 4.5, '#4f9e36', a, 7);
      gloss(c, -14, -11, 9, 3.5, 0.35);
    },
    sushi(c) {
      for (const [x, y] of [[-21, -5], [21, -6], [0, 9]]) {
        oval(c, x, y + 7, 16, 11, '#14241a'); c.beginPath(); c.rect(x - 16, y - 2, 32, 9); paint(c, '#1f3628');
        ball(c, x, y - 2, 16, 11, '#2c4a36', '#10201a', 1.2);
        oval(c, x, y - 2, 13, 8.5, '#f8f6ee', '#cdc6b2', 0.8);
        specks(c, 14, 97, x, y - 2, 11, 7, '#ffffff', 1.3);
        oval(c, x - 2.5, y - 3, 5, 3.6, '#f4a989', '#b0603f', 0.8); oval(c, x + 4, y - 1, 3.4, 2.8, '#f5912a', '#a5540d', 0.8);
      }
    },
    herbs(c) { herbBunch(c, 0, 2, 1.1); },
    chopped_herbs(c) { for (let i = 0; i < 34; i++) { const a = i * 2.39, d = Math.sqrt(i / 34); leaf(c, Math.cos(a) * 25 * d, Math.sin(a) * 15 * d + 3 - (1 - d) * 6, 6.6, 4, i % 3 ? '#5a9a30' : '#86c44c', a * 1.7, i + 2); } },
    mushroom(c) { shroom(c, -13, -2, 1.05, -0.22); shroom(c, 16, 5, 0.82, 0.28); },
    chopped_mushroom(c) { for (const [x, y, a] of [[-17, -6, -0.6], [8, -11, 0.3], [18, 6, 0.9], [-9, 9, -0.15], [3, 1, 0.2]]) shroomSlice(c, x, y, 0.95, a); },
    grape(c) { grapes(c, 0, 2, 1.1); },
    goat_cheese(c) {
      c.beginPath(); c.roundRect(-34, -16, 40, 26, 12); paint(c, shade(c, -14, -3, 22, 14, '#fbf6ea'), '#b8a47c', 1.7);
      oval(c, 6, -3, 6.5, 13, '#fffdf6', '#b8a47c', 1.5);
      for (const [x, y] of [[14, 7], [23, 15]]) { ball(c, x, y + 3, 13, 8.5, '#e8dcc0'); oval(c, x, y, 13, 8.5, '#fffdf6', '#b8a47c', 1.6); }
      specks(c, 16, 41, -14, -4, 17, 9, '#5a9a30', 1.3); gloss(c, -22, -11, 9, 3, 0.7);
    },
    char_fillet(c) { DRAW.fish_fillet(c, '#f7a283', '#a9502e', '#ffe4d6'); stroke(c, '#48665a', 3.8, () => { c.moveTo(-29, 13); c.quadraticCurveTo(0, 21, 30, 8); }); specks(c, 10, 43, -2, 14, 24, 3, '#d8ecd8', 1.1); },
    eel_fillet(c) {
      for (const [y, a] of [[-10, -0.07], [10, 0.05]]) {
        c.save(); c.translate(0, y); c.rotate(a);
        smooth(c, [[-38, -2], [-26, -9], [10, -8], [38, -3], [38, 3], [10, 8], [-26, 9], [-38, 2]]); paint(c, shade(c, 0, 0, 39, 10, '#f4e4c8'), '#4c4c2c', 2.8);
        stroke(c, '#c49a70', 1.4, () => { c.moveTo(-31, 0); c.lineTo(32, 0); }); for (let i = 0; i < 6; i++) stroke(c, 'rgba(196,154,112,.75)', 1, () => { c.moveTo(-22 + i * 9, -5); c.lineTo(-18 + i * 9, 0); c.lineTo(-22 + i * 9, 5); });
        gloss(c, -13, -5, 12, 2, 0.55, 0);
        c.restore();
      }
    },
    crayfish_tail(c) {
      // two peeled tails, curled, with the fan left on
      const tail = (x, y, turn) => {
        c.save(); c.translate(x, y); c.rotate(turn);
        for (const [a, len] of [[-0.6, 8], [0, 10], [0.6, 8]]) ball(c, 12 + Math.sin(a) * 4, -1 + Math.cos(a) * 4, 3.6, len * 0.6, '#e8704c', '#a03c20', 1.2, -a);
        for (let i = 5; i >= 0; i--) { const a = 2.9 + i * 0.6, px = Math.cos(a) * 12, py = Math.sin(a) * 11, r = 10.5 - i * 0.7; ball(c, px, py, r, r * 0.86, '#ffdccb', '#c8603c', 1.3); stroke(c, '#e8603c', 2.2, () => c.arc(px, py, r * 0.62, a - 1.6, a + 0.2)); }
        c.restore();
      };
      tail(-14, -6, -0.2); tail(14, 7, 0.35);
    },
    goat_milk(c) {
      const drop = (x, y, r) => { c.beginPath(); c.moveTo(x, y - r * 1.8); c.bezierCurveTo(x + r * 0.5, y - r, x + r, y - r * 0.4, x + r, y + r * 0.15); c.arc(x, y + r * 0.15, r, 0, Math.PI); c.bezierCurveTo(x - r, y - r * 0.4, x - r * 0.5, y - r, x, y - r * 1.8); paint(c, shade(c, x, y, r, r, '#fbf0d4'), '#b8a470', 1.4); gloss(c, x - r * 0.35, y - r * 0.2, r * 0.22, r * 0.38, 0.9, 0.3); };
      drop(-13, 3, 9); drop(10, -5, 11); drop(8, 17, 6);
    },
    churro(c) {
      for (const [x, y, a] of [[-6, -9, 0.22], [6, 8, -0.12]]) {
        c.save(); c.translate(x, y); c.rotate(a);
        c.beginPath(); c.roundRect(-31, -6.5, 62, 13, 6.5); paint(c, shade(c, 0, 0, 32, 7, '#d8903a'), '#80501a', 1.6);
        for (let i = -3; i <= 3; i++) stroke(c, 'rgba(130,70,14,.6)', 1.5, () => { c.moveTo(i * 8.4, -5.5); c.lineTo(i * 8.4 + 3, 5.5); });
        specks(c, 18, 61 + y, 0, -1, 27, 4, '#fff6dc', 1.2); gloss(c, -18, -3, 9, 1.6, 0.6, 0);
        c.restore();
      }
    },
    crumble(c) {
      ball(c, 0, 8, 38, 23, '#c4603a', '#6e2a12', 1.8); oval(c, 0, 1, 34, 18, '#d98a1e', '#8a4a14', 1.4);
      for (const [x, y, a] of [[-27, 1, 0.5], [26, -3, -0.6], [18, 12, 0.2], [-15, 13, -0.3]]) oval(c, x, y, 7, 3.6, '#f8dc8a', '#b07820', 1, a);
      // rough crumbs of every size, piled higher in the middle
      for (let i = 0; i < 70; i++) {
        const a = i * 2.39, d = Math.sqrt(i / 70), x = Math.cos(a) * 26 * d, y = Math.sin(a) * 12 * d - (1 - d) * 5, r = 2.4 + (i * 7 % 5) * 0.8;
        c.beginPath();
        for (let k = 0; k < 6; k++) { const t = k + i, q = r * (0.65 + ((i * 3 + k * 5) % 7) / 12); c[k ? 'lineTo' : 'moveTo'](x + Math.cos(t * 1.05) * q, y + Math.sin(t * 1.05) * q * 0.8); }
        c.closePath(); c.fillStyle = ['#c8862e', '#e0a448', '#f0c068', '#b8721e'][i * 5 % 4]; c.fill();
        c.strokeStyle = 'rgba(122,70,14,.55)'; c.lineWidth = 0.7; c.stroke();
      }
      specks(c, 16, 79, 0, -3, 22, 9, '#fbe4a8', 1);
    },
    meatball(c) { for (const [x, y, r] of [[-19, 4, 13], [17, -3, 13.5], [1, 11, 14]]) { ball(c, x, y, r, r * 0.86, '#8a4426', '#451c0c', 1.6); specks(c, 9, 67 + x, x, y - 2, r * 0.7, r * 0.5, '#b86a40', 1.3); gloss(c, x - r * 0.35, y - r * 0.4, r * 0.3, r * 0.16, 0.5); } },
    shepherd(c) {
      ball(c, 0, 8, 39, 23, '#c8d4e4', '#5a6478', 1.8); oval(c, 0, 2, 34, 18, '#7a3a1c', '#451c0c', 1.4);
      ball(c, 0, -1, 31, 15, '#f6dc8e', '#b08830', 1.4);
      for (let i = -2; i <= 2; i++) stroke(c, 'rgba(196,140,40,.85)', 2, () => { c.moveTo(i * 11 - 7, -8); c.quadraticCurveTo(i * 11 + 2, 0, i * 11 - 3, 9); });
      specks(c, 14, 73, 0, -2, 25, 10, '#c8842a', 1.6); gloss(c, -14, -8, 9, 3, 0.5);
    },
    grape_tart(c) {
      ball(c, 0, 6, 37, 24, '#c98a3c', '#80501a', 1.8); ball(c, 0, 0, 37, 23, '#eec173', '#a9702a', 1.6); oval(c, 0, -1, 29, 17, '#f8e09a', '#c99a44', 1.2);
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; ball(c, Math.cos(a) * 33, Math.sin(a) * 20, 4.2, 3, '#eebb6c', '#a26a26', 0.9); }
      for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const x = -22 + i * 9 + (j % 2) * 4.5, y = -11 + j * 7; if ((x / 27) ** 2 + (y / 15) ** 2 > 1) continue; ball(c, x, y, 4.8, 4.4, '#8a4ab4', '#3f1a5c', 0.9); oval(c, x - 1.5, y - 1.5, 1.2, 1, 'rgba(255,255,255,.65)'); }
    },
    milk(c) {
      const drop = (x, y, r) => { c.beginPath(); c.moveTo(x, y - r * 1.8); c.bezierCurveTo(x + r * 0.5, y - r, x + r, y - r * 0.4, x + r, y + r * 0.15); c.arc(x, y + r * 0.15, r, 0, Math.PI); c.bezierCurveTo(x - r, y - r * 0.4, x - r * 0.5, y - r, x, y - r * 1.8); paint(c, shade(c, x, y, r, r, '#f4f2ea'), '#9fb3c4', 1.4); gloss(c, x - r * 0.35, y - r * 0.2, r * 0.22, r * 0.38, 0.9, 0.3); };
      drop(-13, 3, 9); drop(10, -5, 11); drop(8, 17, 6);
    }
  };
  // `c` may be the pixel layer: then the food goes on top of it at full resolution
  const sharp = (c, draw) => c.sharp ? c.sharp(draw) : draw(c);
  function item(c, id, x, y, s = 1) {
    sharp(c, h => {
      if (!DRAW[id]) return Art.emoji(h, ITEMS[id]?.i || '❓', x, y, 40 * s);
      h.save(); h.translate(x, y); h.scale(s, s); DRAW[id](h); h.restore();
    });
  }

  // ---- whole vegetables for the chopping board (720 x 440 picture) ----------
  const VEG = {
    corn(c) {
      for (const [x, y, a, rx] of [[190, 200, 0.35, 90], [186, 284, -0.3, 94], [216, 240, 0.02, 80]]) leaf(c, x, y, rx, 26, '#7cb83a', a, 7);
      c.save(); c.translate(372, 240);
      ball(c, 0, 0, 166, 66, '#ffc61e', '#a8760a', 4);
      for (let j = -5; j <= 5; j++) for (let i = -10; i <= 10; i++) { const x = i * 16 + (j % 2) * 8, y = j * 11.6; if ((x / 160) ** 2 + (y / 61) ** 2 > 1) continue; ball(c, x, y, 7.6, 5.8, '#ffdd4a', '#c08a08', 1); }
      gloss(c, -44, -38, 80, 10, 0.45, -0.04); c.restore();
      leaf(c, 224, 302, 96, 24, '#5a9a30', -0.12, 11);
    },
    pumpkin(c) {
      for (const [dx, rx] of [[-112, 62], [112, 62], [-64, 80], [64, 80], [0, 84]]) ball(c, 360 + dx, 252, rx, 112 - Math.abs(dx) * 0.22, '#f48a1c', '#a84c08', 3.5);
      for (const x of [318, 402]) stroke(c, 'rgba(140,60,0,.45)', 4, () => { c.moveTo(x, 162); c.quadraticCurveTo(x + (x - 360) * 0.5, 252, x, 344); });
      c.beginPath(); c.roundRect(344, 112, 32, 44, 9); paint(c, shade(c, 360, 134, 20, 26, '#6a8a2a'), '#35501a', 3);
      stroke(c, '#5a9a30', 7, () => { c.moveTo(372, 128); c.bezierCurveTo(420, 100, 440, 150, 468, 128); }); gloss(c, 300, 200, 26, 40, 0.35, 0.3);
    },
    pepper(c) {
      for (const [x, y, col] of [[262, 250, '#e8382c'], [458, 250, '#4f9e36'], [360, 236, '#f4b81e']]) {
        for (const [dx, rx] of [[-30, 44], [30, 44], [0, 46]]) ball(c, x + dx, y, rx, 82, col, tone(col, -0.5), 3);
        stroke(c, '#3f7a24', 17, () => { c.moveTo(x, y - 76); c.quadraticCurveTo(x + 2, y - 108, x + 20, y - 118); }); oval(c, x, y - 78, 30, 10, '#5a9a30', '#2f5a18', 3);
        gloss(c, x - 36, y - 34, 11, 34, 0.45, 0.18);
      }
    },
    garlic(c) {
      for (const [x, y, k] of [[250, 262, 0.82], [470, 262, 0.82], [360, 244, 1.05]]) {
        c.save(); c.translate(x, y); c.scale(k, k);
        for (let i = 0; i < 9; i++) stroke(c, '#c8a878', 4, () => { c.moveTo(-18 + i * 4.5, 66); c.lineTo(-24 + i * 6, 88 + (i % 3) * 5); });
        c.beginPath(); c.moveTo(0, -102); c.bezierCurveTo(12, -60, 86, -40, 82, 18); c.bezierCurveTo(76, 76, -76, 76, -82, 18); c.bezierCurveTo(-86, -40, -12, -60, 0, -102); c.closePath(); paint(c, shade(c, 0, 0, 86, 86, '#f4ecdc'), '#a8907c', 3);
        for (const d of [-46, -16, 18, 48]) stroke(c, 'rgba(170,120,160,.6)', 3.4, () => { c.moveTo(d * 0.12, -84); c.quadraticCurveTo(d * 1.4, -4, d * 0.6, 62); });
        gloss(c, -38, -8, 14, 34, 0.55, 0.35); c.restore();
      }
    },
    cucumber(c) {
      c.save(); c.translate(360, 244); c.rotate(-0.05);
      stroke(c, '#174a1c', 112, () => { c.moveTo(-128, 0); c.quadraticCurveTo(0, 16, 128, 0); });
      stroke(c, '#2f8a34', 104, () => { c.moveTo(-128, 0); c.quadraticCurveTo(0, 16, 128, 0); });
      stroke(c, '#4aa844', 56, () => { c.moveTo(-132, -10); c.quadraticCurveTo(0, 6, 132, -10); });
      for (let i = 0; i < 46; i++) oval(c, -156 + rand(i, 3) * 312, -30 + rand(i, 4) * 68, 3.6, 3, '#bfe89a');
      stroke(c, 'rgba(255,255,255,.4)', 10, () => { c.moveTo(-120, -30); c.quadraticCurveTo(0, -16, 120, -30); });
      oval(c, -178, 0, 9, 12, '#c8d880', '#4a6a20', 3); c.restore();
    },
    apple(c) { for (const [x, y, s] of [[258, 258, 3.1], [462, 258, 3.1], [360, 240, 3.7]]) { c.save(); c.translate(x, y); c.scale(s, s); DRAW.apple(c); c.restore(); } },
    tomato(c) {
      ball(c, 360, 240, 140, 118, '#e4402c', '#8e1f14', 4);
      for (const a of [-0.9, -0.35, 0.35, 0.9]) stroke(c, 'rgba(120,15,8,.22)', 5, () => { c.moveTo(360, 128); c.quadraticCurveTo(360 + a * 150, 160, 360 + a * 118, 322); });
      gloss(c, 300, 186, 38, 22, 0.42); gloss(c, 281, 177, 11, 7, 0.85);
      oval(c, 360, 134, 34, 13, 'rgba(90,20,5,.3)');
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU + 0.3, len = i % 2 ? 46 : 60;
        c.save(); c.translate(360, 130); c.scale(1, 0.55); c.rotate(a);
        c.beginPath(); c.moveTo(0, -9); c.quadraticCurveTo(len * 0.6, -15, len, 2); c.quadraticCurveTo(len * 0.55, 10, 0, 9); c.closePath(); paint(c, i % 2 ? '#4f9c36' : '#3f8a2f', '#235018', 2);
        stroke(c, '#8ccf5c', 1.6, () => { c.moveTo(6, 0); c.quadraticCurveTo(len * 0.5, -3, len - 8, 2); });
        c.restore();
      }
      stroke(c, '#2f6a22', 12, () => { c.moveTo(360, 130); c.quadraticCurveTo(362, 108, 376, 100); });
      stroke(c, '#66a83c', 5, () => { c.moveTo(359, 127); c.quadraticCurveTo(361, 108, 374, 101); });
    },
    lettuce(c) {
      for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; leaf(c, 360 + Math.cos(a) * 92, 240 + Math.sin(a) * 66, 72, 52, i % 2 ? '#6fb83f' : '#86ca4b', a, i + 3); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4; leaf(c, 360 + Math.cos(a) * 48, 240 + Math.sin(a) * 36, 66, 48, i % 2 ? '#9ed85c' : '#b2e272', a, i + 17); }
      ball(c, 360, 238, 58, 48, '#c4ea86', '#6aa63f', 2);
      for (const k of [-2, -1, 1, 2]) stroke(c, 'rgba(245,253,220,.9)', 3.5, () => { c.moveTo(360, 280); c.quadraticCurveTo(360 + k * 12, 236, 360 + k * 26, 206); });
    },
    onion(c) {
      smooth(c, [[232, 250], [246, 176], [312, 134], [348, 120], [360, 92], [372, 120], [408, 134], [474, 176], [488, 250], [448, 334], [360, 360], [272, 334]]);
      paint(c, shade(c, 360, 244, 130, 122, '#cf8fbd'), '#7d3f69', 4);
      for (const k of [-0.82, -0.5, -0.18, 0.18, 0.5, 0.82]) stroke(c, 'rgba(120,45,95,.45)', 3, () => { c.moveTo(360, 118); c.bezierCurveTo(360 + k * 110, 140, 360 + k * 170, 260, 360 + k * 40, 355); });
      for (const k of [-0.65, -0.3]) stroke(c, 'rgba(255,230,246,.5)', 5, () => { c.moveTo(354, 134); c.bezierCurveTo(360 + k * 105, 152, 360 + k * 150, 250, 360 + k * 56, 330); });
      for (const [x, y] of [[-14, 66], [0, 56], [15, 68]]) stroke(c, '#c99a5a', 4, () => { c.moveTo(360, 98); c.quadraticCurveTo(360 + x * 0.4, 84, 360 + x, y + 8); });
      for (let i = 0; i < 9; i++) stroke(c, '#d9bd8a', 2.5, () => { const x = 334 + i * 6.5; c.moveTo(x, 356); c.quadraticCurveTo(x + (i - 4) * 3, 370, x + (i - 4) * 5 + (rand(i, 71) - 0.5) * 8, 376); });
      gloss(c, 298, 188, 24, 40, 0.35, 0.6);
    },
    carrot(c) {
      for (let i = 0; i < 7; i++) {
        const a = -0.75 + i * 0.25, ex = 560 + Math.cos(a) * 82, ey = 240 + Math.sin(a) * 92;
        const green = i % 2 ? '#4f9c36' : '#66b443';
        stroke(c, '#3f8a2f', 5, () => { c.moveTo(545, 240); c.quadraticCurveTo(580, 240 + a * 40, ex, ey); });
        for (const t of [0.45, 0.62, 0.79, 0.94]) for (const s of [-1, 1]) {
          const x = 545 + (ex - 545) * t, y = 240 + (ey - 240) * t, turn = a + s * 0.75;
          oval(c, x + Math.cos(turn) * 9, y + Math.sin(turn) * 9, 12 - t * 3, 3.6, green, '#2c5f1f', 1, turn);
        }
        oval(c, ex + Math.cos(a) * 5, ey + Math.sin(a) * 5, 9, 3.6, green, '#2c5f1f', 1, a);
      }
      c.beginPath(); c.moveTo(130, 232); c.quadraticCurveTo(330, 165, 545, 200); c.quadraticCurveTo(580, 240, 545, 280); c.quadraticCurveTo(330, 300, 130, 244); c.quadraticCurveTo(122, 238, 130, 232); c.closePath();
      const g = c.createLinearGradient(0, 180, 0, 292); g.addColorStop(0, '#ffb45a'); g.addColorStop(0.45, '#f58a22'); g.addColorStop(1, '#c35f0c');
      paint(c, g, '#94480a', 4);
      for (let i = 0; i < 9; i++) { const x = 190 + i * 40, h = 10 + (x - 130) * 0.06; stroke(c, 'rgba(150,65,0,.55)', 3, () => { c.moveTo(x, 238 - h * (i % 2 ? 1.5 : -0.2)); c.quadraticCurveTo(x + 10, 238 - h * (i % 2 ? 0.9 : -0.9), x + 4, 238 - h * (i % 2 ? 0.2 : -1.6)); }); }
      stroke(c, 'rgba(255,226,180,.65)', 7, () => { c.moveTo(196, 226); c.quadraticCurveTo(350, 194, 520, 208); });
      oval(c, 547, 240, 13, 34, '#d9741a', '#94480a', 3);
    },
    potato(c) {
      smooth(c, [[182, 236], [212, 172], [292, 138], [392, 140], [482, 158], [540, 214], [536, 282], [470, 336], [352, 346], [252, 330], [192, 292]]);
      paint(c, shade(c, 360, 240, 180, 108, '#cb9c5c'), '#7a5628', 4);
      specks(c, 130, 81, 360, 240, 160, 90, 'rgba(120,85,40,.35)', 1.8);
      for (let i = 0; i < 11; i++) { const x = 230 + rand(i, 3) * 260, y = 185 + rand(i, 4) * 110; oval(c, x, y, 9, 5, '#8d6a34', null, 0, rand(i, 5) * 3); stroke(c, 'rgba(255,230,180,.7)', 2.5, () => { c.arc(x, y + 1, 9, 0.3, 2.8); }); }
      gloss(c, 280, 185, 44, 22, 0.28);
    },
    strawberry(c) { berry(c, 262, 262, 74, -0.25); berry(c, 458, 262, 74, 0.25); berry(c, 360, 230, 92, 0.04); },
    mushroom(c) { shroom(c, 250, 248, 4, -0.16); shroom(c, 474, 256, 3.7, 0.18); shroom(c, 364, 226, 4.6, 0.02); },
    herbs(c) {
      // sprigs laid across the board
      for (let i = 0; i < 9; i++) {
        const y = 168 + i * 18 + (rand(i, 61) - 0.5) * 16, x0 = 172 + rand(i, 62) * 40, x1 = 548 - rand(i, 63) * 40, bend = (rand(i, 64) - 0.5) * 60;
        stroke(c, '#3f7a24', 7, () => { c.moveTo(x0, y); c.quadraticCurveTo(360, y + bend, x1, y - bend * 0.3); });
        for (let k = 1; k < 9; k++) { const t = k / 9, u = 1 - t, px = u * u * x0 + 2 * u * t * 360 + t * t * x1, py = u * u * y + 2 * u * t * (y + bend) + t * t * (y - bend * 0.3); for (const s of [-1, 1]) leaf(c, px + 8, py + s * 14, 20, 10, (i + k) % 3 ? '#5a9a30' : '#86c44c', s * 0.7, i * 9 + k); }
      }
      c.beginPath(); c.roundRect(186, 176, 24, 138, 10); paint(c, shade(c, 198, 245, 14, 70, '#c8955a'), '#6a3c14', 3);
    },
    wheat(c) {
      for (let i = 0; i < 11; i++) {
        const x = 190 + i * 34;
        stroke(c, '#9c741a', 7, () => { c.moveTo(x, 344); c.quadraticCurveTo(x + 1, 260, x + 8, 170); });
        stroke(c, '#e3b84a', 3, () => { c.moveTo(x - 1, 342); c.quadraticCurveTo(x, 260, x + 7, 172); });
        for (let k = 0; k < 6; k++) for (const s of [-1, 1]) {
          const gx = x + 8 + s * 9, gy = 165 + k * 16 + (s > 0 ? 7 : 0);
          stroke(c, '#c99a30', 1.3, () => { c.moveTo(gx, gy - 6); c.lineTo(gx + s * 8, gy - 26); });
          ball(c, gx, gy, 7.5, 12.5, '#ecc152', '#9c741a', 1.3, s * 0.45);
        }
        ball(c, x + 8, 150, 7, 13, '#ecc152', '#9c741a', 1.3);
      }
      c.beginPath(); c.roundRect(182, 288, 372, 22, 9); paint(c, shade(c, 368, 299, 186, 20, '#b5532f'), '#6e2a14', 3);
    }
  };
  const veg = (c, shape) => VEG[shape in VEG ? shape : 'wheat'](c);

  return { berry, berrySlice, CRAB, crab, CRAY, crayfish, shroom, grapes, item, sharp, veg, egg, yolk, leaf, ball, gloss, smooth, shade, tone, specks, stroke };
})();
