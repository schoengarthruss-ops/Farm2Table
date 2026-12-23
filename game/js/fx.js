'use strict';
// Little moving things: dust, sparks, splashes, coins and hearts, plus the butterflies, leaves and fireflies.
const FX = (() => {
  const TAU = Math.PI * 2, bits = [];
  const R = (a, b) => a + Math.random() * (b - a);
  const add = p => { if (bits.length < 260) bits.push({ t: 0, vx: 0, vy: 0, g: 0, drag: 0, spin: R(0, TAU), turn: R(-5, 5), ...p }); };

  const KINDS = {
    dust: (x, y) => { for (let i = 0; i < 2; i++) add({ kind: 'puff', x: x + R(-6, 6), y: y + R(-2, 2), vx: R(-14, 14), vy: R(-16, -4), life: 0.45, size: R(3, 5), col: '196,160,112' }); },
    twinkle: (x, y) => { add({ kind: 'star', x: x + R(-22, 22), y: y + R(-34, 34), vx: R(-6, 6), vy: R(-22, -6), life: R(0.6, 1), size: R(2.5, 5), col: ['#fff6a8', '#8fe8ff', '#ffb8f0', '#ffffff'][Math.random() * 4 | 0] }); },
    spark: (x, y) => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + R(-0.3, 0.3), v = R(40, 95); add({ kind: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g: 110, life: R(0.45, 0.8), size: R(3, 6), col: ['#fff6a8', '#ffd23f', '#ffffff'][i % 3] }); } },
    splash: (x, y) => { for (let i = 0; i < 12; i++) add({ kind: 'drop', x: x + R(-8, 8), y: y + R(-4, 4), vx: R(-55, 55), vy: R(-110, -40), g: 320, life: R(0.35, 0.6), size: R(2, 3.4), col: i % 3 ? '#6fc3f5' : '#d6f0ff' }); },
    soil: (x, y) => { for (let i = 0; i < 10; i++) add({ kind: 'chip', x: x + R(-10, 10), y: y + R(0, 8), vx: R(-45, 45), vy: R(-95, -35), g: 330, life: R(0.35, 0.6), size: R(3, 5), col: i % 2 ? '#8f5c32' : '#c99158' }); },
    stones: (x, y) => { for (let i = 0; i < 16; i++) add({ kind: 'chip', x: x + R(-14, 14), y: y + R(-8, 8), vx: R(-90, 90), vy: R(-170, -50), g: 380, life: R(0.45, 0.8), size: R(3, 7), col: ['#8f8da0', '#b4b2c4', '#6a6880'][i % 3] }); },
    leaves: (x, y, n = 10) => { for (let i = 0; i < n; i++) add({ kind: 'leaf', x: x + R(-30, 30), y: y + R(-30, 12), vx: R(-30, 30), vy: R(-30, 10), g: 40, drag: 1.2, life: R(1.4, 2.6), size: R(4, 6), col: ['#7cc444', '#4f9e36', '#c8d850'][i % 3] }); },
    coins: (x, y) => { for (let i = 0; i < 7; i++) add({ kind: 'coin', x: x + R(-8, 8), y, vx: R(-45, 45), vy: R(-150, -90), g: 300, life: R(0.6, 0.95), size: R(5, 7) }); },
    hearts: (x, y, n = 3) => { for (let i = 0; i < n; i++) add({ kind: 'heart', x: x + R(-14, 14), y: y + R(-8, 6), vx: R(-10, 10), vy: R(-50, -30), life: R(0.9, 1.5), size: R(5, 7.5) }); },
    grumble: (x, y) => { for (let i = 0; i < 5; i++) add({ kind: 'puff', x: x + R(-12, 12), y: y + R(-6, 6), vx: R(-20, 20), vy: R(-45, -20), life: 0.9, size: R(4, 7), col: '80,80,96' }); },
    confetti: (x, y) => { for (let i = 0; i < 60; i++) add({ kind: 'chip', x: x + R(-20, 20), y, vx: R(-190, 190), vy: R(-320, -100), g: 300, drag: 1.4, life: R(1.2, 2.2), size: R(4, 7), col: ['#ff5a4c', '#ffd23f', '#5fd4ff', '#8be05f', '#ff6fe8'][i % 5] }); }
  };
  const burst = (kind, x, y, n) => KINDS[kind]?.(x, y, n);
  const dust = (x, y) => KINDS.dust(x, y);

  function shape(c, p, a) {
    c.globalAlpha = a;
    if (p.kind === 'puff') { c.fillStyle = `rgba(${p.col},.6)`; c.beginPath(); c.arc(p.x, p.y, p.size * (0.6 + p.t / p.life), 0, TAU); c.fill(); }
    else if (p.kind === 'star') Art.twinkle(c, p.x, p.y, p.size * 1.3, p.col);
    else if (p.kind === 'drop') { c.fillStyle = p.col; c.beginPath(); c.ellipse(p.x, p.y, p.size * 0.7, p.size * 1.2, Math.atan2(p.vx, -p.vy), 0, TAU); c.fill(); }
    else if (p.kind === 'chip') { c.save(); c.translate(p.x, p.y); c.rotate(p.spin); c.fillStyle = p.col; c.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66); c.restore(); }
    else if (p.kind === 'leaf') { c.save(); c.translate(p.x + Math.sin(p.spin) * 6, p.y); c.rotate(p.spin); c.fillStyle = p.col; c.beginPath(); c.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(30,60,10,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-p.size, 0); c.lineTo(p.size, 0); c.stroke(); c.restore(); }
    else if (p.kind === 'coin') { const w = Math.abs(Math.cos(p.spin * 2)) * p.size + 1; c.fillStyle = '#ffd23f'; c.strokeStyle = '#8a5c10'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(p.x, p.y, w, p.size, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#fff2a8'; c.fillRect(p.x - w * 0.3, p.y - p.size * 0.6, Math.max(1, w * 0.3), p.size * 1.2); }
    else if (p.kind === 'heart') { const s = p.size; c.fillStyle = '#ff5a78'; c.strokeStyle = '#8a1430'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(p.x, p.y + s); c.bezierCurveTo(p.x - s * 1.7, p.y - s * 0.2, p.x - s * 0.7, p.y - s * 1.3, p.x, p.y - s * 0.3); c.bezierCurveTo(p.x + s * 0.7, p.y - s * 1.3, p.x + s * 1.7, p.y - s * 0.2, p.x, p.y + s); c.fill(); c.stroke(); }
    c.globalAlpha = 1;
  }

  // ---- the life around the farm ---------------------------------------------
  let drip = 0;
  function ambient(c, t, tod) {
    const day = tod < 0.68, night = tod > 0.74;
    if (inCity()) {   // pigeons on the pavement
      for (let i = 0; i < 5; i++) {
        const spot = [[4, 10.7], [15.4, 10.9], [43, 11.6], [5.4, 22.6], [31, 13.5]][i], hop = (t * 0.6 + i * 1.7) % 6;
        const x = (spot[0] + Math.sin(t * 0.21 + i * 3) * 0.7) * TILE, y = spot[1] * TILE - (hop < 0.3 ? Math.sin(hop / 0.3 * Math.PI) * 8 : 0);
        const face = Math.cos(t * 0.21 + i * 3) > 0 ? 1 : -1, peck = Math.sin(t * 5 + i * 2) > 0.6 ? 3 : 0;
        Art.shadow(c, x, spot[1] * TILE + 6, 18);
        c.save(); c.translate(x, y); c.scale(face, 1);
        Art.oval(c, 0, 0, 8, 6, '#8a90a4', '#2b2e38', 1.5); Art.oval(c, -2, -1, 5, 3, '#6a7084'); c.fillStyle = '#4a4f60'; c.beginPath(); c.moveTo(-7, -2); c.lineTo(-14, -1); c.lineTo(-7, 3); c.fill();
        Art.oval(c, 7, -6 + peck, 4, 4, '#9aa0b4', '#2b2e38', 1.5); c.fillStyle = '#f0a81f'; c.fillRect(10, -6 + peck, 4, 2); c.fillStyle = '#ff5a30'; c.fillRect(8, -7 + peck, 1.6, 1.6); c.fillStyle = '#d8605c'; c.fillRect(-1, 5, 2, 4); c.fillRect(3, 5, 2, 4);
        c.restore();
      }
    }
    if (day) for (let i = 0; i < 7; i++) {   // butterflies
      const home = (inMountain() ? [[5, 15], [12, 22], [27, 22], [36, 32], [9, 34], [34, 10], [14, 5]] : [[6, 8], [11, 17], [19, 11], [31, 20], [3, 25], [30, 9], [12, 7]])[i];
      const x = (home[0] + Math.sin(t * 0.33 + i * 2) * 2.2 + Math.sin(t * 1.3 + i) * 0.35) * TILE, y = (home[1] + Math.cos(t * 0.27 + i) * 1.5 + Math.sin(t * 2.1 + i * 3) * 0.2) * TILE;
      const flap = Math.abs(Math.sin(t * 14 + i)) * 0.85 + 0.15, col = ['#ffd23f', '#ff8ac8', '#7fc4ff', '#ffffff', '#ffa04a'][i % 5];
      Art.shadow(c, x, y + 26, 9);
      for (const s of [-1, 1]) { Art.oval(c, x + s * 5 * flap, y - 2, 5 * flap, 6, col, '#4a2410', 1.4); Art.oval(c, x + s * 3.6 * flap, y + 4, 3.4 * flap, 3.6, col, '#4a2410', 1.2); }
      c.fillStyle = '#3b2010'; c.fillRect(x - 1, y - 6, 2, 12);
    }
    if (night) for (let i = 0; i < 26; i++) {   // fireflies
      const x = (Pix.noise(i, 1) * (MW - 4) + 2 + Math.sin(t * 0.5 + i) * 0.9) * TILE, y = (Pix.noise(i, 2) * (MH - 4) + 2 + Math.cos(t * 0.4 + i * 2) * 0.7) * TILE;
      const glow = Math.max(0, Math.sin(t * 2.4 + i * 1.9));
      Art.oval(c, x, y, 9, 9, `rgba(210,255,110,${glow * 0.2})`); Art.oval(c, x, y, 2.4, 2.4, `rgba(240,255,160,${glow})`);
    }
  }

  function draw(c, dt, t, tod) {
    ambient(c, t, tod);
    // a leaf drifting off one of the trees now and then
    if (S.area === 'farm' && (drip -= dt) <= 0) {
      drip = R(0.5, 1.4);
      const [x, y] = TREE_POS[Math.random() * TREE_POS.length | 0];
      if (!(Farm.nodes.tree[TREE_POS.findIndex(q => q[0] === x && q[1] === y)] > S.t)) add({ kind: 'leaf', x: (x + 0.5 + R(-0.8, 0.8)) * TILE, y: (y - 0.9) * TILE, vx: R(4, 22), vy: R(18, 30), life: R(2.4, 3.4), size: R(4, 5.5), col: Math.random() < 0.5 ? '#7cc444' : '#c8d850' });
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const p = bits[i];
      p.t += dt;
      if (p.t >= p.life) { bits.splice(i, 1); continue; }
      if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.spin += p.turn * dt;
      shape(c, p, Math.min(1, (p.life - p.t) / p.life * 2.2));
    }
  }

  return { burst, dust, draw, clear: () => { bits.length = 0; } };
})();
