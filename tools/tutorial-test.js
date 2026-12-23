// A player who only ever does what the guide says. Run in the game page (add as a <script>, or evaluate it through
// the app's debugging port). It resolves to a report; `stuck` must be null and `reached` must be 10.
window.tutorialTest = (async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  HTMLCanvasElement.prototype.setPointerCapture = function () { };
  const canvas = () => document.querySelector('#box-body canvas.mini');
  const fire = (type, x, y) => { const c = canvas(); if (!c) return; const r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, clientX: r.left + c.clientLeft + x * c.clientWidth / 720, clientY: r.top + c.clientTop + y * c.clientHeight / 440 })); };
  const tap = (x, y) => { fire('pointermove', x, y); fire('pointerdown', x, y); fire('pointerup', x, y); };
  const trace = line => {
    fire('pointerdown', ...line[0]);
    for (let i = 1; i < line.length; i++) { const [ax, ay] = line[i - 1], [bx, by] = line[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 8); for (let k = 1; k <= n; k++) fire('pointermove', ax + (bx - ax) * k / n, ay + (by - ay) * k / n); }
    fire('pointerup', ...line[line.length - 1]);
  };
  const LINES = {
    'Butchering a chicken': [[[282, 130], [262, 168], [262, 222]], [[438, 130], [458, 168], [458, 222]], [[240, 288], [290, 292], [334, 322], [342, 378]], [[480, 288], [430, 292], [386, 322], [378, 378]], [[360, 120], [360, 200], [360, 282]]],
    'Butchering a side of beef': [[[232, 112], [222, 190], [240, 260], [232, 338]], [[490, 112], [504, 200], [484, 270], [495, 338]], [[362, 108], [354, 170], [366, 224]], [[236, 228], [310, 218], [392, 228], [488, 220]]],
    Filleting: [[[244, 150], [262, 230], [244, 312]], [[268, 226], [340, 214], [420, 220], [505, 232]], [[505, 182], [492, 230], [505, 280]]]
  };
  async function solve(title) {
    if (Mini.live.game.cooking || title.startsWith('Opening ')) await cookByHand();
    else if (title.startsWith('Chopping ') && !title.includes('tree')) { const id = Object.keys(CHOPS).find(k => title.endsWith(ITEMS[k].n.toLowerCase())); for (let i = 0; i < CHOPS[id].cuts; i++) tap(190 + 340 * (i + 0.5) / CHOPS[id].cuts, 240); }
    else if (title.startsWith('Butchering')) LINES[title].forEach(trace);
    else if (title.startsWith('Filleting')) LINES.Filleting.forEach(trace);
    else if (title.startsWith('Scaling')) { for (let y = 150; y <= 315; y += 14) { fire('pointerdown', 530, y); for (let x = 530; x >= 220; x -= 9) fire('pointermove', x, y); fire('pointerup', 220, y); } }
    else if (title === 'Milking') for (let i = 0; i < 14; i++) tap(i % 2 ? 200 : 520, 240);
    else if (title.endsWith(' fishing')) {
      tap(300, 200); let held = false;
      for (let i = 0; i < 900 && Mini.live; i++) { await sleep(25); if (!Mini.live) break; const p = Mini.live.game.peek(); if (p.phase === 'bite') { fire('pointerdown', 300, 200); held = true; } else if (p.phase === 'reel') { const want = p.fish > p.bar + p.zone / 2; if (want !== held) { fire(want ? 'pointerdown' : 'pointerup', 300, 200); held = want; } } }
    } else for (let i = 0; i < 40 && Mini.live; i++) { const s = Mini.live.game.peek().spot; if (s) tap(s.x, s.y); await sleep(30); }   // tree or rock
    for (let i = 0; i < 60 && Mini.live; i++) await sleep(50);
  }

  UI.close(); S = freshState(); S.seen.intro = true; S.dayPage = false; Workers.reset(); Restaurant.guests.length = 0; Restaurant.carry.length = 0; Farm.nodes.tree.length = 0; Farm.nodes.rock.length = 0;
  const trail = [], report = { stuck: null, reached: 0, trail };
  let same = 0, last = '', goal = -1, unlit = 0;
  for (let turn = 0; turn < 2500; turn++) {
    const n = Guide.goalIndex();
    if (n !== goal) { goal = n; report.reached = n < 0 ? 10 : n + 1; trail.push(`goal ${report.reached}`); if (n < 0) break; }
    if (n === 9) { report.reached = 10; break; }   // the last goal is the long game itself
    if (Mini.live) { await solve($('box-title').textContent); Game.fast(0.3); continue; }
    const step = Guide.current();
    same = step.text === last ? same + 1 : 0; last = step.text;
    if (trail[trail.length - 1] !== step.text) trail.push(step.text);
    if (same > 250) { report.stuck = step.text; break; }
    Guide.paintButtons(step);
    if (UI.current?.id === 'stove' && step.in === 'stove' && !step.stay) {
      const burnAt = Kitchen.burnAt(), i = S.burners.findIndex(b => b && (b.p >= 0.9 || (b.flipped == null && b.p >= 0.4 && b.p <= 0.65)));
      if (i >= 0) swipeStove(i, S.burners[i].p >= 0.9 ? 'down' : 'up');
    } else if (UI.current) {
      const b = step.button && document.querySelector('#box-body ' + step.button);
      if (b && !b.disabled) { if (!b.classList.contains('guide-glow')) unlit++; b.click(); }
      else if (!step.stay || UI.current.pause) UI.close();
    } else if (step.hud) document.querySelector(step.hud).click();
    else if (step.world && !step.stay) {
      const t = Game.targets().find(t => t.x === step.world.x && t.y === step.world.y);
      if (!t) { report.stuck = 'nothing to use at the arrow: ' + step.text; break; }
      t.use();
    }
    Game.fast(step.stay ? 2 : 0.4);
  }
  report.buttonsNotHighlighted = unlit;
  report.served = S.stats.dishes; report.lost = S.stats.lost; report.minutes = Math.round(S.t / 60);
  UI.close();
  return report;
})();
window.tutorialTest
