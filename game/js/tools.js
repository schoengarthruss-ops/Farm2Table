'use strict';
// Kitchen tools and cookware for the close-up stage: curved shapes, lit from the upper left, with soft shadows.
const Tools = (() => {
  const TAU = Math.PI * 2;
  // a path from a string: "M x y", "L x y", "Q cx cy x y", "C ax ay bx by x y", "Z"
  const paths = new Map();
  const P = d => { let p = paths.get(d); if (!p) paths.set(d, p = new Path2D(d)); return p; };
  const across = (c, x0, x1, stops) => { const g = c.createLinearGradient(x0, 0, x1, 0); stops.forEach((col, i) => g.addColorStop(i / (stops.length - 1), col)); return g; };
  const down = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((col, i) => g.addColorStop(i / (stops.length - 1), col)); return g; };
  const paint = (c, path, fill, edge, lw = 3) => { if (fill) { c.fillStyle = fill; c.fill(path); } if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.lineJoin = c.lineCap = 'round'; c.stroke(path); } };
  const line = (c, d, col, lw) => paint(c, P(d), null, col, lw);
  const oval = (c, x, y, rx, ry, fill, edge, lw = 3, tilt = 0) => { const p = new Path2D(); p.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), tilt, 0, TAU); paint(c, p, fill, edge, lw); };
  const rr = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
  // the soft shadow a thing throws on the counter below and to the right
  const shade = (c, path, dx = 9, dy = 11) => { c.save(); c.translate(dx, dy); c.fillStyle = 'rgba(40,16,4,.2)'; c.fill(path); c.restore(); };
  const STEEL = ['#ffffff', '#dfe5ee', '#aeb8c9', '#8590a5'], WOOD = ['#e9b478', '#c98a4c', '#9a5e2e'], WALNUT = ['#8c5634', '#63391f', '#432412'], INK = '#3a2418', IRON = '#454b5c';

  // ---- blades -----------------------------------------------------------------
  // a chef's knife pointing down, its tip at (0, 40)
  const BLADE = 'M 0 40 C -10 22 -13 -8 -11 -40 L -10 -76 L 17 -76 L 17 -22 C 17 6 11 25 0 40 Z';
  const HANDLE = 'M -4 -88 C -6 -108 1 -124 -5 -146 C -8 -160 2 -164 9 -163 C 20 -162 22 -154 19 -142 C 15 -122 18 -108 17 -88 Z';
  function knife(c, x, y, tilt = 0) {
    c.save(); c.translate(x, y); c.rotate(tilt);
    shade(c, P(BLADE), 11, 9); shade(c, P(HANDLE), 11, 9);
    paint(c, P(BLADE), across(c, -12, 17, ['#ffffff', '#e8edf5', '#b9c3d3', '#97a2b8']), IRON, 2.5);
    line(c, 'M -5 -70 C -7 -28 -6 8 1 30', 'rgba(255,255,255,.95)', 3);
    line(c, 'M 9 -68 C 10 -34 9 -4 4 18', 'rgba(90,104,130,.35)', 2);
    paint(c, rr(-7, -90, 27, 15, 5), down(c, -90, -75, ['#f4f7fc', '#98a3b8']), IRON, 2.5);
    paint(c, P(HANDLE), across(c, -6, 20, WALNUT), '#2a1408', 3);
    line(c, 'M 0 -96 C -1 -112 4 -126 0 -146', 'rgba(255,200,150,.45)', 3.5);
    for (const ry of [-140, -112]) { oval(c, 7.5, ry, 4.6, 4.6, down(c, ry - 4, ry + 4, ['#ffe9a8', '#b98a2c']), '#4a2a08', 1.5); }
    c.restore();
  }
  // a fish scaler with a toothed head, head centred on (0, 0) and handle running right
  function scaler(c, x, y, stroke = 0) {
    c.save(); c.translate(x, y); c.rotate(stroke * 0.12); c.scale(1.35, 1.35);
    const head = P('M -13 -30 L 4 -30 Q 12 -30 12 -22 L 12 22 Q 12 30 4 30 L -13 30 L -5 24 L -13 18 L -5 12 L -13 6 L -5 0 L -13 -6 L -5 -12 L -13 -18 L -5 -24 Z');
    const grip = P('M 18 -9 C 34 -13 52 -8 76 -12 C 90 -13 90 13 76 12 C 52 8 34 13 18 9 Z');
    shade(c, head); shade(c, grip);
    paint(c, rr(8, -7, 16, 14, 4), down(c, -7, 7, ['#eef2f8', '#8f9ab0']), IRON, 2.5);
    paint(c, head, across(c, -13, 12, ['#8b96ab', '#f4f7fd', '#c3ccda']), IRON, 2.5);
    for (const gy of [-18, 0, 18]) oval(c, 4, gy, 2.6, 4, 'rgba(60,70,95,.4)');
    paint(c, grip, down(c, -12, 12, WOOD), INK, 3);
    line(c, 'M 24 -5 C 40 -8 60 -4 78 -7', 'rgba(255,230,190,.7)', 3);
    oval(c, 76, 0, 3.6, 3.6, '#4a2a14');
    c.restore();
  }

  // ---- stirring ---------------------------------------------------------------
  // a wooden spoon whose bowl sits at (x, y); `lean` tips the handle
  function spoon(c, x, y, lean, soup) {
    c.save(); c.translate(x, y); c.rotate(0.46 + lean);
    const stem = P('M -6 -20 C -5 -60 -9 -108 -11 -148 C -12 -170 12 -170 11 -148 C 9 -108 5 -60 6 -20 Z');
    const cup = P('M 0 -30 C 19 -30 27 -12 26 3 C 25 23 13 34 0 34 C -13 34 -25 23 -26 3 C -27 -12 -19 -30 0 -30 Z');
    shade(c, stem, 12, 10);
    paint(c, stem, across(c, -11, 11, WOOD), INK, 3);
    line(c, 'M -5 -146 C -5 -110 -2 -64 -2 -30', 'rgba(255,232,195,.8)', 3);
    oval(c, 0, -150, 4, 5.5, '#5a3418');
    paint(c, cup, across(c, -26, 26, WOOD), INK, 3);
    oval(c, 0, 3, 18, 23, down(c, -20, 26, ['#8e5428', '#c58644', '#e2a664']));
    line(c, 'M -12 -12 C -18 0 -17 14 -9 22', 'rgba(255,232,195,.55)', 3);
    // the liquid closing over the bowl of the spoon
    if (soup) { c.globalAlpha = 0.6; oval(c, 0, 24, 31, 15, soup, null, 0, -0.46 - lean); c.globalAlpha = 1; const ripple = new Path2D(); ripple.ellipse(0, 21, 33, 14, -0.46 - lean, 0.1 * Math.PI, 0.9 * Math.PI); paint(c, ripple, null, 'rgba(255,255,255,.45)', 2.5); }
    c.restore();
  }
  // a balloon whisk, its wires reaching down to (x, y + 22)
  function whisk(c, x, y, lean, wet) {
    c.save(); c.translate(x, y); c.rotate(0.46 + lean);
    const grip = P('M -9 -74 C -11 -104 -14 -130 -13 -150 C -12 -168 12 -168 13 -150 C 14 -130 11 -104 9 -74 Z');
    shade(c, grip, 12, 10);
    for (const w of [30, -30, 18, -18, 6]) {
      const wire = new Path2D(); wire.moveTo(0, -60); wire.bezierCurveTo(w * 0.5, -46, w * 1.25, -14, w * 0.8, 10); wire.bezierCurveTo(w * 0.55, 30, -w * 0.1, 30, 0, 22);
      paint(c, wire, null, '#4c566c', 5); paint(c, wire, null, '#e6ecf6', 2.5);
    }
    paint(c, rr(-10, -76, 20, 20, 6), across(c, -10, 10, STEEL), IRON, 2.5);
    for (const ry of [-70, -64]) line(c, `M -9 ${ry} L 9 ${ry}`, 'rgba(70,82,110,.55)', 2);
    paint(c, grip, across(c, -13, 13, ['#ff8a6a', '#dc4630', '#9c2414']), '#5a160a', 3);
    line(c, 'M -6 -146 C -7 -124 -5 -100 -4 -84', 'rgba(255,215,200,.75)', 4);
    if (wet) { oval(c, 14, 12, 5, 7, wet); oval(c, -18, 2, 3.5, 5, wet); }
    c.restore();
  }

  // ---- pouring ----------------------------------------------------------------
  const JUG = 'M -44 -48 L 42 -48 Q 50 -58 66 -58 Q 54 -48 48 -40 C 44 -8 44 24 38 40 Q 33 54 18 54 L -24 54 Q -39 54 -42 40 C -50 8 -48 -24 -44 -48 Z';
  const spout = (x, y, tilt) => [x + 62 * Math.cos(tilt) + 56 * Math.sin(tilt), y + 62 * Math.sin(tilt) - 56 * Math.cos(tilt)];
  // a glass jug of something, tipped by `tilt`
  function jug(c, x, y, tilt, liquid) {
    c.save(); c.translate(x, y); c.rotate(tilt);
    shade(c, P(JUG), 8, 10);
    line(c, 'M -44 -32 C -88 -34 -88 34 -43 34', '#6d8596', 17); line(c, 'M -44 -32 C -88 -34 -88 34 -43 34', '#d8ecf6', 10);
    paint(c, P(JUG), 'rgba(226,244,252,.55)');
    c.save(); c.clip(P(JUG)); c.rotate(-tilt);   // the drink stays level
    c.fillStyle = liquid; c.fillRect(-110, -4, 220, 130); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-110, -4, 220, 5);
    c.restore();
    paint(c, P(JUG), null, '#56707f', 3.5);
    line(c, 'M -32 -36 C -36 -6 -35 22 -28 40', 'rgba(255,255,255,.85)', 7);
    line(c, 'M 33 -34 L 31 22', 'rgba(255,255,255,.5)', 3);
    for (const my of [-18, 0, 18, 36]) line(c, `M 16 ${my} L ${my % 36 ? 28 : 34} ${my}`, 'rgba(70,95,115,.6)', 2.5);
    oval(c, -1, -48, 43, 6, null, '#56707f', 3);
    c.restore();
  }
  // the running stream from the jug to where it lands
  function stream(c, x0, y0, x1, y1, col, t) {
    if (y1 <= y0) return;
    const p = new Path2D(); p.moveTo(x0, y0); p.quadraticCurveTo(x1 - 2, y0 + 2, x1 + Math.sin(t * 22) * 1.5, y1);
    paint(c, p, null, col, 13); paint(c, p, null, 'rgba(255,255,255,.35)', 4);
    for (let i = 0; i < 6; i++) { const k = (t * 3 + i / 6) % 1, dir = i % 2 ? 1 : -1; oval(c, x1 + dir * (6 + k * 24), y1 - Math.sin(k * Math.PI) * 18, 4.5 * (1 - k) + 1, 4.5 * (1 - k) + 1, col); }
  }

  // ---- hitting and kneading ---------------------------------------------------
  // a meat mallet; `k` runs 1 (landed) to 0 (raised again)
  function mallet(c, x, y, k) {
    c.save(); c.translate(x, y); c.rotate(0.3 - 1.2 * k * k);
    const stem = P('M -8 -4 C -6 26 -7 56 -11 80 C -17 104 -12 112 1 112 C 14 112 19 104 13 80 C 9 56 8 26 10 -4 Z');
    const head = rr(-44, -52, 90, 52, 13);
    shade(c, stem, 12, 11); shade(c, head, 12, 11);
    paint(c, stem, across(c, -14, 15, WOOD), INK, 3);
    line(c, 'M -3 6 C -2 34 -3 60 -6 86', 'rgba(255,232,195,.75)', 3.5);
    for (const ry of [82, 90]) line(c, `M -10 ${ry} Q 1 ${ry + 5} 13 ${ry}`, '#7a4620', 3);
    paint(c, head, down(c, -52, 0, STEEL), IRON, 3.5);
    for (const sx of [-44, 30]) paint(c, rr(sx, -54, 16, 56, 6), down(c, -54, 2, ['#eef2f9', '#9ca7bc', '#6f7a90']), IRON, 3);
    for (let i = 0; i < 4; i++) { const p = new Path2D(); const tx = -24 + i * 16; p.moveTo(tx, 0); p.lineTo(tx + 8, 11); p.lineTo(tx + 16, 0); p.closePath(); paint(c, p, down(c, 0, 11, ['#c3ccdb', '#77829a']), IRON, 2); }
    line(c, 'M -24 -42 L 24 -42', 'rgba(255,255,255,.9)', 6);
    paint(c, rr(-9, -8, 20, 12, 4), '#98a3b8', IRON, 2.5);
    c.restore();
  }
  // a floury fist with a rolled white sleeve
  function fist(c, x, y, k) {
    c.save(); c.translate(x - 8 * k, y + 10 * k); c.rotate(0.12 - 0.35 * k);
    const skin = '#f6c094', dark = '#c27c56';
    const palm = P('M -30 -12 C -26 -34 8 -38 24 -26 C 40 -14 38 14 22 24 C 6 34 -24 30 -32 14 C -38 4 -36 -4 -30 -12 Z');
    const sleeve = P('M 8 -40 L 46 -76 Q 56 -84 66 -74 L 82 -56 Q 90 -46 80 -38 L 38 -8 Z');
    shade(c, palm, 11, 12); shade(c, sleeve, 11, 12);
    paint(c, P('M 4 -22 L 28 -46 L 50 -24 L 28 -2 Z'), skin, dark, 3);
    paint(c, sleeve, across(c, 8, 86, ['#ffffff', '#eceaf4', '#c4c0d8']), '#6a6486', 3);
    line(c, 'M 14 -40 L 40 -12', '#6a6486', 9); line(c, 'M 14 -40 L 40 -12', '#ffffff', 4);
    paint(c, palm, across(c, -36, 36, ['#ffd9b4', skin, '#e29a70']), dark, 3.5);
    // curled fingers along the bottom, then the thumb folded over them
    for (let i = 0; i < 4; i++) { const fx = -28 + i * 14; paint(c, rr(fx, 2 + Math.abs(i - 1.5) * 2, 15, 28 - Math.abs(i - 1.5) * 3, 7), down(c, 2, 30, ['#ffd4ac', '#e8a478']), dark, 2.5); oval(c, fx + 7, 9, 4, 3, 'rgba(255,240,220,.6)'); }
    paint(c, P('M -32 -8 C -20 -18 0 -10 10 2 C 16 10 6 18 -2 12 C -12 4 -24 6 -32 4 Z'), down(c, -16, 16, ['#ffdcb8', '#efb084']), dark, 3);
    oval(c, 5, 8, 4, 3, '#ffe4d4', dark, 1.5, 0.6);
    for (const [fx, fy, r] of [[-20, -20, 4], [8, -24, 3], [20, 10, 3.5]]) oval(c, fx, fy, r, r * 0.7, 'rgba(255,252,240,.85)');
    c.restore();
  }

  // ---- brushing and seasoning ---------------------------------------------------
  // a pastry brush, bristle tips around (x, y), carrying `sauce`
  function brush(c, x, y, sauce, swipe) {
    c.save(); c.translate(x, y); c.rotate(0.8 + swipe);
    const stem = P('M -8 -40 C -7 -66 -10 -96 -11 -118 C -13 -140 13 -140 11 -118 C 10 -96 7 -66 8 -40 Z');
    const tuft = P('M -18 -22 L 18 -22 C 23 -4 24 10 28 20 Q 14 30 0 26 Q -14 30 -28 20 C -24 10 -23 -4 -18 -22 Z');
    shade(c, stem, 12, 10); shade(c, tuft, 12, 10);
    paint(c, stem, across(c, -11, 11, WOOD), INK, 3);
    line(c, 'M -5 -116 C -5 -94 -3 -68 -3 -48', 'rgba(255,232,195,.8)', 3);
    oval(c, 0, -122, 3.8, 5, '#5a3418');
    paint(c, tuft, down(c, -22, 26, ['#fff0c4', '#e8c47c']), '#8a6424', 2.5);
    c.save(); c.clip(tuft); c.fillStyle = sauce; c.fillRect(-32, 2, 64, 32); c.restore();
    for (let i = -3; i <= 3; i++) line(c, `M ${i * 4.6} -20 Q ${i * 6} 2 ${i * 7.6} 22`, 'rgba(120,80,30,.45)', 1.6);
    line(c, 'M -10 -12 Q -13 2 -16 14', 'rgba(255,255,255,.7)', 2.5);
    paint(c, rr(-20, -42, 40, 22, 5), across(c, -20, 20, STEEL), IRON, 2.5);
    for (const rx of [-10, 0, 10]) oval(c, rx, -31, 2.4, 2.4, '#6f7a90');
    oval(c, 2, 34, 4, 6, sauce);
    c.restore();
  }
  // a glass shaker held upside down, its holes at the bottom
  function shaker(c, x, y, tilt) {
    c.save(); c.translate(x, y); c.rotate(tilt);
    const glass = P('M -22 -46 Q 0 -54 22 -46 Q 30 -40 28 -14 L 26 26 L -26 26 L -28 -14 Q -30 -40 -22 -46 Z');
    const cap = P('M -28 26 L 28 26 L 28 40 C 26 56 -26 56 -28 40 Z');
    shade(c, glass, 12, 12); shade(c, cap, 12, 12);
    paint(c, glass, 'rgba(228,244,252,.6)', '#56707f', 3);
    c.save(); c.clip(glass); c.fillStyle = '#f4ead2'; c.fillRect(-30, -12, 60, 40);
    for (let i = 0; i < 46; i++) oval(c, -24 + Pix.noise(i, 3) * 48, -9 + Pix.noise(3, i) * 34, 1.8, 1.8, i % 3 ? '#8a6a3a' : '#3a2a1a');
    c.restore();
    line(c, 'M -18 -40 Q -22 -10 -19 20', 'rgba(255,255,255,.9)', 6);
    paint(c, cap, across(c, -28, 28, STEEL), IRON, 3);
    line(c, 'M -28 32 L 28 32', 'rgba(70,82,110,.6)', 2);
    for (const [hx, hy] of [[-11, 43], [0, 45], [11, 43], [-5, 37], [6, 37]]) oval(c, hx, hy, 2.6, 2, '#4a5266');
    c.restore();
  }
  // a preserving jar with a screw lid, for tossing and blending
  function jar(c, y, fill) {
    const body = P('M 296 -104 L 424 -104 Q 424 -90 444 -76 Q 454 -66 452 -46 L 448 84 Q 446 110 418 110 L 302 110 Q 274 110 272 84 L 268 -46 Q 266 -66 276 -76 Q 296 -90 296 -104 Z');
    c.save(); c.translate(0, y);
    shade(c, body, 10, 12);
    paint(c, body, 'rgba(226,244,252,.62)', '#56707f', 4);
    if (fill) { c.save(); c.clip(body); c.fillStyle = fill; c.beginPath(); c.moveTo(260, 14); c.bezierCurveTo(310, -6, 370, 34, 460, 6); c.lineTo(460, 120); c.lineTo(260, 120); c.fill(); c.restore(); }
    c.restore();
  }
  // drawn over whatever is inside the jar
  function jarFront(c, y) {
    c.save(); c.translate(0, y);
    line(c, 'M 286 -50 C 282 0 284 50 290 82', 'rgba(255,255,255,.8)', 9);
    line(c, 'M 432 -40 L 430 40', 'rgba(255,255,255,.55)', 5);
    paint(c, rr(284, -134, 152, 34, 9), down(c, -134, -100, ['#ff8a68', '#d24a30', '#962612']), '#5a160a', 4);
    for (let x = 298; x < 430; x += 12) line(c, `M ${x} -128 L ${x} -106`, 'rgba(90,20,8,.35)', 3);
    line(c, 'M 294 -127 L 424 -127', 'rgba(255,220,205,.8)', 3);
    c.restore();
  }

  // ---- cookware -----------------------------------------------------------------
  // a frying pan seen from above-ish, handle out to the right
  function pan(c, x, y, rx, ry, inside, grip = 1) {
    const stem = rr(x + rx + 4, y - 14 * grip, 112 * grip, 28 * grip, 14 * grip);
    shade(c, stem, 8, 14); oval(c, x + 8, y + 22, rx + 14, ry + 10, 'rgba(40,16,4,.22)');
    paint(c, rr(x + rx - 8, y - 9 * grip, 40 * grip, 18 * grip, 5), '#8f99ae', '#2c3242', 3);
    paint(c, stem, down(c, y - 14 * grip, y + 14 * grip, WALNUT), '#2a1408', 3);
    for (const k of [0.3, 0.72]) oval(c, x + rx + 4 + 112 * grip * k, y, 4 * grip, 4 * grip, '#d8b060', '#4a2a08', 1.5);
    line(c, `M ${x + rx + 24 * grip} ${y - 7 * grip} L ${x + rx + 96 * grip} ${y - 7 * grip}`, 'rgba(255,200,150,.45)', 3.5);
    oval(c, x, y + 11 * grip, rx + 13, ry + 12, across(c, x - rx, x + rx, ['#8a93a8', '#4c5366', '#2c3140']), '#1e222c', 3);
    oval(c, x, y, rx + 13, ry + 11, across(c, x - rx, x + rx, STEEL), '#3a4052', 3);
    oval(c, x, y, rx + 1, ry + 1, inside || down(c, y - ry, y + ry, ['#262a34', '#4a505f']), '#22262f', 3);
    const glint = new Path2D(); glint.ellipse(x, y, rx - 8, ry - 7, 0, Math.PI * 0.95, Math.PI * 1.4); paint(c, glint, null, 'rgba(255,255,255,.3)', 5);
  }
  function vessel(c, kind, x, y, rx, ry, inside) {
    if (kind === 'pan') return pan(c, x, y, rx, ry, inside);
    if (kind === 'pot') {
      oval(c, x + 8, y + ry + 46, rx + 6, 22, 'rgba(40,16,4,.22)');
      for (const s of [-1, 1]) { line(c, `M ${x + s * (rx + 2)} ${y + 10} q ${s * 44} -2 ${s * 34} 20 q ${-s * 8} 10 ${-s * 34} 6`, '#3a4052', 17); line(c, `M ${x + s * (rx + 2)} ${y + 10} q ${s * 44} -2 ${s * 34} 20 q ${-s * 8} 10 ${-s * 34} 6`, '#b9c2d3', 10); }
      const wall = new Path2D(); wall.moveTo(x - rx - 8, y); wall.lineTo(x - rx - 2, y + ry + 16); wall.quadraticCurveTo(x, y + ry + 82, x + rx + 2, y + ry + 16); wall.lineTo(x + rx + 8, y); wall.closePath();
      paint(c, wall, across(c, x - rx, x + rx, ['#aab4c8', '#eef2f9', '#9aa4ba', '#69738a']), '#3a4052', 4);
      line(c, `M ${x - rx + 22} ${y + ry * 0.7} L ${x - rx + 28} ${y + ry + 22}`, 'rgba(255,255,255,.75)', 9);
      oval(c, x, y, rx + 9, ry + 7, across(c, x - rx, x + rx, STEEL), '#3a4052', 3.5);
      oval(c, x, y, rx - 6, ry - 8, inside || down(c, y - ry, y + ry, ['#4c5468', '#7a849a']), '#4a5266', 3);
      return;
    }
    if (kind === 'fryer') {
      shade(c, rr(x - rx - 14, y - ry - 14, rx * 2 + 28, ry * 2 + 46, 18), 8, 12);
      paint(c, rr(x - rx - 14, y - ry - 14, rx * 2 + 28, ry * 2 + 46, 18), down(c, y - ry, y + ry + 30, ['#eef2f9', '#aab4c8', '#717b91']), '#3a4052', 4);
      const vat = rr(x - rx, y - ry, rx * 2, ry * 2, 12);
      paint(c, vat, inside || down(c, y - ry, y + ry, ['#c98612', '#f0b628', '#ffd24c']), '#8a5c0c', 4);
      const t = performance.now() / 1000;
      c.save(); c.clip(vat);
      for (let i = 0; i < 34; i++) { const k = (t * (0.5 + Pix.noise(i, 2) * 0.8) + Pix.noise(2, i)) % 1; oval(c, x - rx + Pix.noise(i, 5) * rx * 2, y - ry + Pix.noise(5, i) * ry * 2, 2 + k * 7, (2 + k * 7) * 0.7, null, `rgba(255,244,200,${0.8 * (1 - k)})`, 2); }
      c.restore();
      for (let i = 0; i < 3; i++) oval(c, x - 36 + i * 36, y + ry + 24, 8, 8, down(c, y + ry + 16, y + ry + 32, ['#ff7a58', '#a82410']), '#3a4052', 2);
      return;
    }
    if (kind === 'tray') {
      shade(c, rr(x - rx - 14, y - ry - 10, rx * 2 + 28, ry * 2 + 30, 20), 8, 12);
      paint(c, rr(x - rx - 14, y - ry - 10, rx * 2 + 28, ry * 2 + 30, 20), down(c, y - ry, y + ry + 20, ['#eef2f9', '#a8b2c6', '#737d93']), '#3a4052', 4);
      paint(c, rr(x - rx, y - ry, rx * 2, ry * 2, 12), inside || down(c, y - ry, y + ry, ['#8f99ae', '#c9d1df']), '#5a6276', 3);
      line(c, `M ${x - rx + 14} ${y + ry - 8} L ${x + rx - 14} ${y + ry - 8}`, 'rgba(255,255,255,.6)', 3);
      return;
    }
    if (kind === 'plate') {
      oval(c, x + 6, y + 16, rx + 14, ry + 12, 'rgba(40,16,4,.2)');
      oval(c, x, y + 7, rx + 12, ry + 10, '#cfc8b6', '#8c8470', 3);
      oval(c, x, y, rx + 12, ry + 10, across(c, x - rx, x + rx, ['#ffffff', '#fdfaf2', '#e2dccb']), '#8c8470', 3.5);
      oval(c, x, y, rx + 2, ry + 1, null, '#5a8fd0', 4);
      oval(c, x, y, rx - 16, ry - 14, inside || down(c, y - ry, y + ry, ['#e8e2d2', '#ffffff']), '#d2cab4', 3);
      return;
    }
    if (kind === 'pizza') {
      paint(c, rr(x + rx - 6, y - 16, 110, 32, 14), down(c, y - 16, y + 16, WOOD), INK, 3.5);
      shade(c, rr(x - rx - 14, y - ry - 12, rx * 2 + 28, ry * 2 + 30, 26), 8, 12);
      paint(c, rr(x - rx - 14, y - ry - 12, rx * 2 + 28, ry * 2 + 30, 26), down(c, y - ry, y + ry, ['#ecbc80', '#c8904e']), '#7a4a22', 4);
      for (let i = -2; i <= 2; i++) line(c, `M ${x - rx} ${y + i * 30} q ${rx} -8 ${rx * 2} 2`, 'rgba(125,75,32,.3)', 2);
      oval(c, x, y, rx + 6, ry + 5, down(c, y - ry, y + ry, ['#fbe0a0', '#d9a04c']), '#9a6424', 4);
      oval(c, x, y, rx - 18, ry - 14, down(c, y - ry, y + ry, ['#d8442a', '#b02c16']), '#8a200c', 3);
      for (let i = 0; i < 26; i++) oval(c, x + (Pix.noise(i, 1) - 0.5) * (rx - 30) * 1.7, y + (Pix.noise(1, i) - 0.5) * (ry - 26) * 1.6, 3, 2, i % 2 ? '#e86848' : '#9c2410');
      return;
    }
    if (kind === 'mat') {
      shade(c, rr(x - rx - 10, y - ry - 8, rx * 2 + 20, ry * 2 + 16, 10), 7, 10);
      paint(c, rr(x - rx - 10, y - ry - 8, rx * 2 + 20, ry * 2 + 16, 10), '#cfb670', '#8a7436', 4);
      for (let k = -rx; k < rx; k += 22) paint(c, rr(x + k, y - ry - 4, 15, ry * 2 + 8, 5), across(c, x + k, x + k + 15, ['#ecd898', '#c2a558']));
      for (const s of [-0.6, 0.6]) line(c, `M ${x - rx - 4} ${y + ry * s} L ${x + rx + 4} ${y + ry * s}`, '#8a6a2c', 3);
      paint(c, rr(x - rx + 26, y - ry + 12, rx * 2 - 52, ry * 2 - 24, 8), down(c, y - ry, y + ry, ['#1a2c20', '#34503c']), '#10201a', 4);
      return;
    }
    // a mixing bowl
    oval(c, x + 8, y + ry + 34, rx - 8, 22, 'rgba(40,16,4,.22)');
    const wall = new Path2D(); wall.moveTo(x - rx - 12, y); wall.bezierCurveTo(x - rx - 2, y + ry + 46, x - rx * 0.4, y + ry + 46, x, y + ry + 46); wall.bezierCurveTo(x + rx * 0.4, y + ry + 46, x + rx + 2, y + ry + 46, x + rx + 12, y); wall.closePath();
    paint(c, wall, across(c, x - rx, x + rx, ['#7cc8d8', '#c8eef2', '#5aa8c0', '#2f7a98']), '#1f5468', 4);
    const band = new Path2D(); band.ellipse(x, y + 18, rx - 2, ry + 6, 0, 0.12, Math.PI - 0.12); paint(c, band, null, 'rgba(255,255,255,.7)', 6);
    oval(c, x, y, rx + 12, ry + 10, across(c, x - rx, x + rx, ['#ffffff', '#f4f0e4', '#d4cebc']), '#1f5468', 3.5);
    oval(c, x, y, rx - 4, ry - 4, inside || down(c, y - ry, y + ry, ['#c4bda8', '#f0ebdc']), '#a89f88', 3);
  }

  // the tall glass you pour into, filled up to `ly`
  function glass(c, liquid, ly) {
    const body = P('M 328 160 L 512 160 L 500 370 Q 498 398 468 398 L 372 398 Q 342 398 340 370 Z');
    oval(c, 428, 400, 100, 16, 'rgba(40,16,4,.22)');
    paint(c, body, 'rgba(226,244,252,.4)');
    if (ly < 392) {
      c.save(); c.clip(body);
      c.fillStyle = liquid; c.fillRect(300, ly, 240, 410 - ly);
      c.fillStyle = 'rgba(60,20,0,.14)'; c.fillRect(468, ly, 60, 410 - ly);
      oval(c, 420, ly, 96, 7, liquid); oval(c, 420, ly, 96, 7, 'rgba(255,255,255,.4)');
      c.restore();
    }
    paint(c, body, null, '#56707f', 4);
    oval(c, 420, 160, 92, 10, null, '#56707f', 4);
    line(c, 'M 344 176 L 354 368 Q 356 382 368 384', 'rgba(255,255,255,.85)', 10);
    line(c, 'M 490 180 L 483 300', 'rgba(255,255,255,.55)', 5);
  }

  // what hangs on the rail over the counter: a copper pan, a whisk and a spoon
  function rack(c) {
    paint(c, rr(512, 36, 9, 40, 4), across(c, 512, 521, WALNUT), '#2a1408', 2);
    const copper = ['#ffd0a4', '#e08c54', '#a85428'];
    oval(c, 520, 98, 22, 22, 'rgba(90,45,10,.2)');
    oval(c, 516, 93, 22, 22, across(c, 494, 538, copper), '#6a2e12', 2.5);
    oval(c, 516, 93, 14, 14, down(c, 79, 107, ['#b8622e', '#f0a870']), '#8a4420', 2);
    line(c, 'M 501 88 Q 505 77 516 75', 'rgba(255,240,225,.9)', 3);
    c.save(); c.translate(554, 108); c.scale(0.44, 0.44); whisk(c, 0, 0, -0.46); c.restore();
    c.save(); c.translate(592, 108); c.scale(0.44, 0.44); spoon(c, 0, 0, -0.46); c.restore();
  }

  return { glass, rack, knife, scaler, spoon, whisk, jug, spout, stream, mallet, fist, brush, shaker, jar, jarFront, pan, vessel };
})();
