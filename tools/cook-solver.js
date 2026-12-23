// Cooks by hand through the real pointer handlers. Evaluate this in the game page before playtest.js or
// tutorial-test.js: it adds window.cookByHand() and window.swipeStove(burner, 'up' | 'down').
(() => {
  if (typeof Title !== 'undefined' && Title.open) Title.play();
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  HTMLCanvasElement.prototype.setPointerCapture = function () { };
  const send = (selector, w, h) => (type, x, y) => {
    const c = document.querySelector(selector); if (!c) return;
    const r = c.getBoundingClientRect();
    c.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, clientX: r.left + c.clientLeft + x * c.clientWidth / w, clientY: r.top + c.clientTop + y * c.clientHeight / h }));
  };
  const fire = send('#box-body canvas.mini', 720, 440), stove = send('#box-body canvas.stovetop', 720, 270);
  const drag = (...pts) => { fire('pointerdown', ...pts[0]); for (const p of pts.slice(1)) fire('pointermove', ...p); fire('pointerup', ...pts[pts.length - 1]); };

  window.cookByHand = async () => {
    const seen = new Set();
    for (let i = 0; i < 900 && Mini.live; i++) {
      const p = Mini.live.game.peek?.();
      if (p) {
        seen.add(p.type);
        if (p.type === 'add') drag(p.from, p.to);
        else if (p.type === 'pour') {
          fire('pointerdown', 600, 300);
          for (let k = 0; k < 300 && Mini.live?.game.peek()?.level < p.target - 0.02; k++) await sleep(16);
          fire('pointerup', 600, 300);
        } else if (p.type === 'stir') drag(...Array.from({ length: 150 }, (_, k) => [p.cx + Math.cos(k / 4) * p.rx, p.cy + Math.sin(k / 4) * p.ry]));
        else if (p.type === 'crack') drag(p.egg, p.phase === 'whole' ? [p.egg[0], p.rim] : [p.egg[0] + 90, p.egg[1]]);
        else if (p.type === 'season' || p.type === 'pound') drag(p.at);
        else if (p.type === 'shake') drag([360, 250], ...Array.from({ length: 16 }, (_, k) => [360, k % 2 ? 340 : 160]));
        else if (p.type === 'brush') drag(...p.cells);
        else if (p.type === 'toss' || p.type === 'roll') drag(p.from, p.to);
        else if (p.type === 'slice' || p.type === 'seal') drag(p.at);
        else if (p.path) drag(...p.path);
        else if (p.at) drag(p.at);
        else if (p.to) drag(p.from, p.to);
      }
      await sleep(60);
    }
    return [...seen];
  };

  window.swipeStove = (i, dir) => {
    const x = (720 - burnerCount() * 180) / 2 + i * 180 + 90;
    stove('pointerdown', x, 120); stove('pointermove', x, dir === 'up' ? 50 : 200); stove('pointerup', x, dir === 'up' ? 50 : 200);
  };
})();
true
