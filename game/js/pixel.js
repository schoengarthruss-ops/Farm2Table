'use strict';
// Tools for painting pixel art in code: hue-shifted shading ramps, round shapes and a tinted outline.
const Pix = (() => {
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const hex = a => '#' + a.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * k)); };
  // shadows lean toward violet and lights toward warm yellow, which keeps colours lively
  const dark = (c, k = 0.25) => mix(c, '#2b1450', k), light = (c, k = 0.25) => mix(c, '#fff2b8', k);
  const ramps = new Map();
  function ramp(c) {
    let r = ramps.get(c);
    if (!r) ramps.set(c, r = [dark(c, 0.46), dark(c, 0.23), c, light(c, 0.24), light(c, 0.5)]);
    return r;
  }
  const noise = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
  // soft value noise, `s` pixels between points
  function cloud(x, y, s) {
    const gx = Math.floor(x / s), gy = Math.floor(y / s), fx = x / s - gx, fy = y / s - gy;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = noise(gx, gy), b = noise(gx + 1, gy), c = noise(gx, gy + 1), d = noise(gx + 1, gy + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  // painting helpers bound to one context
  function kit(g) {
    const p = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const dot = (x, y, col) => p(x, y, 1, 1, col);
    function oval(cx, cy, rx, ry, col) {
      g.fillStyle = col;
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
        const dy = (y + 0.5 - cy) / ry; if (Math.abs(dy) > 1) continue;
        const w = Math.sqrt(1 - dy * dy) * rx, x0 = Math.round(cx - w), x1 = Math.round(cx + w);
        if (x1 > x0) g.fillRect(x0, y, x1 - x0, 1);
      }
    }
    // a shaded lump lit from the upper left; `rough` breaks up the bands
    function ball(cx, cy, rx, ry, base, rough = 0.18, seed = 1) {
      const r = ramp(base);
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy > 1) continue;
        const lit = -dx * 0.55 - dy * 0.75 + (noise(x + seed, y - seed) - 0.5) * rough;
        dot(x, y, r[lit > 0.62 ? 4 : lit > 0.24 ? 3 : lit > -0.3 ? 2 : lit > -0.66 ? 1 : 0]);
      }
    }
    // a bevelled block
    function box(x, y, w, h, base) {
      const r = ramp(base);
      p(x, y, w, h, r[2]); p(x, y, w, 1, r[3]); p(x, y, 1, h, r[3]); p(x, y + h - 1, w, 1, r[1]); p(x + w - 1, y + 1, 1, h - 1, r[1]);
    }
    function poly(pts, col) {
      g.fillStyle = col;
      const ys = pts.map(q => q[1]);
      for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
        const xs = [], at = y + 0.5;
        for (let i = 0; i < pts.length; i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
          if ((ay <= at && by > at) || (by <= at && ay > at)) xs.push(ax + (at - ay) / (by - ay) * (bx - ax));
        }
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2) { const x0 = Math.round(xs[i]), x1 = Math.round(xs[i + 1]); if (x1 > x0) g.fillRect(x0, y, x1 - x0, 1); }
      }
    }
    function line(x0, y0, x1, y1, col, th = 1) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= n; i++) p(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), th, th, col);
    }
    return { g, p, dot, oval, ball, box, poly, line };
  }

  // one pixel of outline round everything, tinted by the colour it borders
  function outline(cv, strength = 0.66) {
    const g = cv.getContext('2d', { willReadFrequently: true }), w = cv.width, h = cv.height;
    const img = g.getImageData(0, 0, w, h), d = img.data, src = d.slice();
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 190;
    const ink = [34, 16, 30];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (src[(y * w + x) * 4 + 3] > 60) continue;
      const n = solid(x, y + 1) ? [x, y + 1] : solid(x - 1, y) ? [x - 1, y] : solid(x + 1, y) ? [x + 1, y] : solid(x, y - 1) ? [x, y - 1] : null;
      if (!n) continue;
      const i = (y * w + x) * 4, j = (n[1] * w + n[0]) * 4;
      for (let k = 0; k < 3; k++) d[i + k] = src[j + k] + (ink[k] - src[j + k]) * strength;
      d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return cv;
  }
  // a new sprite; leave one pixel of margin for the outline
  function make(w, h, draw, edge = true) {
    const cv = canvas(w, h), g = cv.getContext('2d', { willReadFrequently: true });
    draw(kit(g));
    if (edge) outline(cv);
    return cv;
  }

  return { canvas, make, kit, outline, ramp, mix, dark, light, noise, cloud };
})();
