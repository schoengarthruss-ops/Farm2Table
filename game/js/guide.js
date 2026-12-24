'use strict';
// The tutorial guide. It looks at what the player has and what is on screen, works out the single next thing to do
// for the current goal, then points at it: a trail and arrow in the world, a glow and arrow on buttons.
const Guide = (() => {
  let chef = { x: 0, y: 0 };   // handed over by the game once it exists
  const follow = who => { chef = who; };
  const on = () => !S.guideOff;
  const goalIndex = () => (S.prestige ? -1 : GOALS.findIndex(g => !g.done(S)));

  // ---- building blocks ----------------------------------------------------
  const btn = id => `[data-guide="${id}"]`;
  const at = (key, text, button, more) => ({ text, world: { ...STATIONS[key], label: STATIONS[key].n }, button: button && btn(button), ...more });
  const plotStep = (i, text, button, more) => { const p = plotPos(i); return { text, world: { x: p.x, y: p.y, w: 1, h: 1, stand: true, label: 'Farm' }, button: button && btn(button), ...more }; };
  const nearest = list => list.sort((a, b) => Math.hypot(a.x - chef.x, a.y - chef.y) - Math.hypot(b.x - chef.x, b.y - chef.y))[0];
  const plotsWhere = test => S.plots.slice(0, plotCount()).map((p, i) => ({ ...plotPos(i), i, p })).filter(o => test(o.p));
  const name = id => ITEMS[id].n.toLowerCase();

  function crop(id) {
    const ripe = nearest(plotsWhere(p => p.crop === id && p.g >= 1));
    if (ripe) return plotStep(ripe.i, `Click the ripe ${name(id)} to harvest it.`);
    const dry = nearest(plotsWhere(p => p.crop === id && !p.water));
    if (dry) return plotStep(dry.i, `Click the ${name(id)} plant to water it.`);
    const growing = nearest(plotsWhere(p => p.crop === id));
    if (growing) return plotStep(growing.i, `Your ${name(id)} is still growing. Wait a moment, then harvest it.`, null, { stay: true });
    const empty = nearest(plotsWhere(p => !p.crop));
    if (empty) return plotStep(empty.i, `Click the empty plot and plant ${name(id)}.`, 'plant:' + id);
    const other = nearest(plotsWhere(p => p.g >= 1));
    if (other) return plotStep(other.i, `Harvest this to make room for ${name(id)}.`);
    return { text: 'Every plot is busy. Wait for something to ripen.', stay: true };
  }

  function animal(kind, want) {
    const cow = kind === 'cow', goat = kind === 'goat', yard = { cow: 'pasture', chicken: 'coop', pig: 'sty', goat: 'goats' }[kind], herd = Farm.herd(kind), young = { cow: 'calf', chicken: 'chick', pig: 'piglet', goat: 'kid' }[kind], place = { cow: 'pasture', chicken: 'coop', pig: 'pig pen', goat: 'goat pen' }[kind];
    if (want === 'meat' && herd.some(a => a.age >= 1)) return at(yard, `Open the ${place} and press “Send to butcher”.`, 'butcher:' + kind);
    if (want === 'product' && goat && herd.some(a => a.ready)) return at(yard, 'Open the goat pen and press “Milk”.', 'milk:goat');
    if (want === 'product' && herd.some(a => a.ready)) return cow ? at(yard, 'Open the pasture and press “Milk”.', 'milk') : at(yard, 'Open the coop and press “Gather eggs”.', 'eggs');
    if (!herd.length) return at('market', `Buy a ${young} at the market stall.`, 'buy:' + kind);
    if (herd.some(a => a.fed <= 0)) return Farm.feedStock() ? at(yard, 'Your animals are hungry: press “Feed all”.', 'feedall') : at('market', 'Buy animal feed at the market.', 'buy:feed');
    return at(yard, `Give your ${{ cow: 'cows', chicken: 'chickens', pig: 'pigs', goat: 'goats' }[kind]} a little time.`, null, { stay: true });
  }

  // how to get one more of something
  function obtain(id) {
    if (CROPS[id]) return crop(id);
    if (id === 'apple' && inMountain()) return at('market', 'Buy apples at the village stall, at the market.', 'buy:apple');
    if (id === 'mushroom') {
      const k = Mountain.MUSHROOMS.findIndex((m, i) => Farm.shroomReady(i)), [x, y] = Mountain.MUSHROOMS[Math.max(0, k)];
      return { text: k < 0 ? 'Wait for more mushrooms to come up in the cave.' : 'Pick mushrooms in the cave.', world: { x: Math.floor(x), y: Math.floor(y), w: 1, h: 1, label: 'Mushrooms' }, stay: k < 0 };
    }
    if (id === 'goat_milk') return animal('goat', 'product');
    if (id === 'apple') {
      const tree = nearest(TREE_POS.map(([x, y], i) => ({ x, y, i })).filter(o => !(Farm.nodes.tree[o.i] > S.t)));
      return tree ? { text: 'Chop down a tree to shake some apples loose.', world: { x: tree.x, y: tree.y, w: 1, h: 1, tall: true, label: 'Chop a tree' } } : { text: 'Wait for a tree to grow back, then chop it for apples.', stay: true };
    }
    if (id === 'honey') {
      if (!S.up.hives) return { text: 'Put up a beehive: buy “Beehives” under Upgrades.', hud: '[data-panel=upgrades]', button: btn('up:hives') };
      const i = HIVE_POS.findIndex((h, k) => Farm.hiveReady(k)), [x, y] = HIVE_POS[Math.max(0, i)];
      return { text: i < 0 ? 'The bees are still filling the hives, south-east of the restaurant.' : 'Collect the honey from your beehive.', world: { x, y, w: 1, h: 1, tall: true, label: 'Beehive' }, stay: i < 0 };
    }
    if (id === 'egg') return animal('chicken', 'product');
    if (id === 'milk') return animal('cow', 'product');
    const raw = Object.keys(CHOPS).find(k => CHOPS[k].out === id);
    if (raw) return count(raw) ? at('chop', `At the chopping board, press “Chop” under ${name(raw)}.`, 'pick:' + raw) : crop(raw);
    const fishKinds = Object.keys(FISH).filter(k => FISH[k].out === id);
    if (fishKinds.length) {
      const have = fishKinds.find(k => count(k));
      if (have) return at('fish', `Clean the ${name(have)}: press “${Kitchen.cleanLabel(have)}”.`, 'pick:' + have);
      const swimming = fishKinds.filter(k => watersOf(k).length), pick = swimming.find(k => FISH[k].rod <= S.up.rod) || swimming[0];
      if (!pick) return at('market', `Buy a ${name(fishKinds[0])} at the village stall, at the market.`, 'buy:' + fishKinds[0]);
      const way = watersOf(pick)[0];
      return at(WATERS[way].station, `Catch a fish at ${waterText(way).at}.`);
    }
    for (const [carcass, kind, cuts] of [['chicken_whole', 'chicken', ['chicken_breast', 'chicken_wings', 'drumsticks']], ['beef_side', 'cow', ['steak', 'ribs', 'ground_beef']], ['pork_side', 'pig', ['bacon', 'sausage', 'pork_chop']]])
      if (cuts.includes(id)) return count(carcass) ? at('butcher', `At the butcher block, press “Butcher” under ${name(carcass)}.`, 'pick:' + carcass) : animal(kind, 'meat');
    if (PREPS[id]) {
      const i = S.burners.findIndex(b => b && b.prep && b.id === id);
      if (i >= 0) return stoveStep(i);
      const missing = firstMissing(PREPS[id].need);
      return missing ? obtain(missing) : at('stove', `At the stove, press “Cook” under ${PREPS[id].n.toLowerCase()}.`, 'make:' + id);
    }
    return { text: `You need more ${name(id)}.` };
  }
  const firstMissing = need => Object.keys(need).find(id => count(id) < need[id]);

  function stoveStep(i) {
    const b = S.burners[i], dish = b.prep ? PREPS[b.id].n.replace(/^\w+ /, '') : RECIPES[b.id].n.toLowerCase();
    const pan = (text, more) => at('stove', text, null, { in: 'stove', ...more });
    if (b.p >= Kitchen.burnAt()) return pan(`The ${dish} burnt. At the stove, swipe down on the pan to bin it.`);
    if (b.p >= 0.9) return pan(`Ready! At the stove, swipe down on the pan to serve the ${dish}.`);
    if (b.flipped == null && b.p >= 0.4 && b.p <= 0.65) return pan('Swipe up on the pan to flip, now!');
    return pan(`Cooking the ${dish}. Swipe up to flip in yellow, down to serve in green.`, { stay: true });
  }

  function dish(id) {
    const r = RECIPES[id];
    const i = S.burners.findIndex(b => b && !b.prep && b.id === id);
    if (i >= 0) return stoveStep(i);
    const missing = firstMissing(r.need);
    if (missing) return obtain(missing);
    if (!r.cook) return at('counter', `At the prep counter, press “Plate it” under ${r.n}.`, 'make:' + id);
    if (Array.from({ length: burnerCount() }, (_, k) => S.burners[k]).some(b => !b)) return at('stove', `At the stove, press “Cook” under ${r.n}.`, 'make:' + id);
    return stoveStep(0);
  }

  // the next move toward getting a meal in front of a guest
  function serve() {
    const waiting = Restaurant.guests.filter(g => g.state === 'waiting').sort((a, b) => a.patience - b.patience);
    for (const g of waiting) if (Restaurant.carry.some(p => p.id === g.order)) {
      const [x, y] = TABLE_POS[g.table];
      return { text: `Take the plate to ${g.name}: click table ${g.table + 1}.`, world: { x, y, w: 1, h: 1, label: g.name } };
    }
    const burnt = S.burners.findIndex(b => b && b.p >= Kitchen.burnAt());
    if (burnt >= 0) return stoveStep(burnt);
    for (const g of waiting) if (S.pass.some(p => p.id === g.order)) return at('pass', `Click the serving pass to pick up the ${RECIPES[g.order].n.toLowerCase()}.`);
    const guest = waiting[0] || Restaurant.guests.find(g => g.state === 'coming');
    if (guest) { const step = dish(guest.order); return { ...step, text: `${guest.name} wants ${RECIPES[guest.order].i} ${RECIPES[guest.order].n}. ${step.text}` }; }
    if (!S.open) return { text: 'Flip the sign to OPEN (the red button up top, or press O).', hud: '#h-sign' };
    return { text: 'Wait here for a guest to sit down.', world: { x: TABLE_POS[0][0], y: TABLE_POS[0][1], w: 1, h: 1, label: 'Dining room' }, stay: true };
  }
  const why = (lead, step) => ({ ...step, text: `${lead} ${step.text}` });

  function stepFor(n) {
    if (n === 0) {
      const ripe = nearest(plotsWhere(p => p.g >= 1 && p.crop));
      return ripe ? plotStep(ripe.i, 'Follow the arrows to the farm and click a ripe crop (yellow dot).') : crop('lettuce');
    }
    if (n === 1) return count('lettuce') ? at('chop', 'Take your lettuce to the chopping board and press “Chop” under it.', 'pick:lettuce') : crop('lettuce');
    if (n === 2) {
      const missing = firstMissing(RECIPES.salad.need);
      return missing ? obtain(missing) : at('counter', 'At the prep counter, press “Plate it” under Garden Salad.', 'make:salad');
    }
    if (n === 3) return { text: 'Press the red CLOSED sign at the top (or the O key) to open up.', hud: '#h-sign' };
    if (n === 4) return serve();
    if (n === 5) {
      const fish = Object.keys(FISH).find(k => count(k));
      return fish ? at('fish', `At the fish table, press “${Kitchen.cleanLabel(fish)}”.`, 'pick:' + fish) : at('dock', 'Click the dock and catch a fish.');
    }
    if (n === 6) {
      const carcass = ['chicken_whole', 'beef_side'].find(k => count(k));
      return carcass ? at('butcher', 'At the butcher block, press “Butcher”.', 'pick:' + carcass) : animal('chicken', 'meat');
    }
    if (n === 7) {
      const can = Object.entries(UPGRADES).find(([id, u]) => { const c = upgradeCost(id); return c && S.coins >= c[0] && count('wood') >= c[1] && count('stone') >= c[2] && count('crystal') >= (c[3] || 0); });
      if (can) return { text: `You can afford an upgrade: open Upgrades and buy “${can[1].n}”.`, hud: '[data-panel=upgrades]', button: btn('up:' + can[0]) };
      const [coins, wood, stone] = upgradeCost('knives', 0);
      for (const [kind, list, mat, need, verb] of [['tree', TREE_POS, 'wood', wood, 'Chop a tree'], ['rock', ROCK_POS, 'stone', stone, 'Mine a rock']]) {
        if (count(mat) >= need) continue;
        const node = nearest(list.map(([x, y], i) => ({ x, y, i })).filter(o => !(Farm.nodes[kind][o.i] > S.t)));
        return node ? { text: `${verb} for ${mat} (${count(mat)}/${need}).`, world: { x: node.x, y: node.y, w: 1, h: 1, tall: kind === 'tree', label: verb } } : { text: `Wait for more ${mat} to grow back.`, stay: true };
      }
      return why(`Earn ${coins} coins for an upgrade.`, serve());
    }
    if (n === 8) {
      if (S.stats.dishes < 8) return why(`Serve 8 dishes (${S.stats.dishes}/8).`, serve());
      if (S.coins < priced(STAFF.farmer.hire)) return why(`Save ${priced(STAFF.farmer.hire)} coins to hire.`, serve());
      return { text: 'Open Staff and hire a Farmer.', hud: '[data-panel=staff]', button: btn('hire:farmer') };
    }
    return serve();
  }

  const current = () => { const n = goalIndex(); return n < 0 ? null : stepFor(n); };

  // ---- pointing in the world ----------------------------------------------
  let path = [], pathKey = '', pathAt = 0;
  function arrow(c, x, y, angle, size = 1) {   // tip at (x, y), pointing along angle
    c.save(); c.translate(x, y); c.rotate(angle); c.scale(size, size);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(-20, -17); c.lineTo(-20, -7); c.lineTo(-40, -7); c.lineTo(-40, 7); c.lineTo(-20, 7); c.lineTo(-20, 17); c.closePath();
    c.fillStyle = '#ffd21f'; c.strokeStyle = '#6b3d00'; c.lineWidth = 3.5; c.lineJoin = 'round'; c.stroke(); c.fill();
    c.restore();
  }
  function chevron(c, x, y, angle, alpha) {
    c.save(); c.translate(x, y); c.rotate(angle); c.globalAlpha = alpha;
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [w, col] of [[8, '#6b3d00'], [4.5, '#ffe14d']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(-6, -9); c.lineTo(5, 0); c.lineTo(-6, 9); c.stroke(); }
    c.restore();
  }

  function drawWorld(c, t, step, view) {
    const w = step?.world; if (!on() || !w || UI.current) return;
    const key = `${w.x},${w.y},${Math.floor(chef.x)},${Math.floor(chef.y)}`;
    if (key !== pathKey || t - pathAt > 1) {
      pathKey = key; pathAt = t;
      path = findPath(Math.floor(chef.x), Math.floor(chef.y), w.stand ? [[w.x, w.y]] : around(w)) || [];
    }
    const points = [[chef.x, chef.y], ...path.map(([x, y]) => [x + 0.5, y + 0.5])];
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1], [bx, by] = points[i];
      const pulse = 0.55 + 0.45 * Math.max(0, Math.sin(t * 7 - i * 0.8));
      if (i > 1 || Math.hypot(bx - chef.x, by - chef.y) > 0.7) chevron(c, (ax + bx) / 2 * TILE, (ay + by) / 2 * TILE, Math.atan2(by - ay, bx - ax), pulse);
    }
    // glowing box round the target
    const glow = 4 + Math.sin(t * 6) * 3, top = w.tall ? w.y - 0.8 : w.y;
    c.save(); c.shadowColor = '#fff26b'; c.shadowBlur = 24;
    Art.rect(c, w.x * TILE - glow, top * TILE - glow, w.w * TILE + glow * 2, (w.y + w.h - top) * TILE + glow * 2, 'rgba(255,230,60,.22)', 12, '#ffd21f', 4);
    c.restore();
    const cx = (w.x + w.w / 2) * TILE, bounce = Math.abs(Math.sin(t * 4)) * 12;
    const sx = (cx - view.camX) * view.zoom, sy = (top * TILE - view.camY) * view.zoom;
    if (sy < 170 || (sx < 330 && sy < 340)) {   // point up from underneath
      const tip = (w.y + w.h) * TILE + 10 + bounce;
      arrow(c, cx, tip, -Math.PI / 2);
      Art.label(c, w.label, cx, tip + 54, 14);
    } else {
      const tip = top * TILE - 10 - bounce;
      arrow(c, cx, tip, Math.PI / 2);
      Art.label(c, w.label, cx, tip - 54, 14);
    }
  }

  // if the target is off screen, a big arrow at the edge of the window shows which way to go
  function drawEdge(c, t, step, view) {
    const w = step?.world; if (!on() || !w || UI.current) return;
    const sx = ((w.x + w.w / 2) * TILE - view.camX) * view.zoom, sy = ((w.y + w.h / 2) * TILE - view.camY) * view.zoom;
    if (sx > 0 && sx < view.width && sy > 0 && sy < view.height) return;
    let x = clamp(sx, 70, view.width - 70);
    const y = clamp(sy, 120, view.height - 90);
    if (x < 320 && y < 230) x = 320;   // keep clear of the goal box
    const a = Math.atan2(sy - y, sx - x), push = Math.abs(Math.sin(t * 4)) * 12;
    arrow(c, x + Math.cos(a) * push, y + Math.sin(a) * push, a, 1.5);
    Art.label(c, w.label, x - Math.cos(a) * 82, y - Math.sin(a) * 52, 14);
  }

  // ---- pointing at buttons ------------------------------------------------
  let lit = null, scrolled = null;
  function paintButtons(step) {
    const open = !!UI.current;
    let target = null, note = '';
    if (on() && step && !Mini.live) {
      if (open) {
        target = step.button ? document.querySelector('#box-body ' + step.button) : null;
        if (!target && !(step.in && step.in === UI.current.id) && (!step.stay || UI.current.pause)) target = $('box-close');
        note = target === $('box-close') ? 'Close this window, then follow the arrows.' : step.text;
      } else if (step.hud) target = document.querySelector(step.hud);
    }
    if (target?.disabled) target = null;
    if (lit !== target) { lit?.classList.remove('guide-glow'); lit = target; }
    lit?.classList.add('guide-glow');
    const line = $('box-guide');
    if (line.textContent !== note) line.textContent = note;

    const a = $('guide-arrow');
    if (!target) { a.hidden = true; return; }
    if (open && scrolled !== target) { scrolled = target; target.scrollIntoView({ block: 'nearest' }); }
    const r = target.getBoundingClientRect(), below = r.top < 90;
    a.hidden = false; a.textContent = below ? '⬆' : '⬇';
    a.style.left = r.left + r.width / 2 + 'px';
    a.style.top = (below ? r.bottom + 4 : r.top - 46) + 'px';
  }

  function toggle() { S.guideOff = !S.guideOff; save(); }

  return { follow, on, current, goalIndex, drawWorld, drawEdge, paintButtons, toggle, arrow };
})();
