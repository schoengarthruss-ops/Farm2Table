'use strict';
// The game loop, the chef you control, the camera and the screen furniture.
const Game = (() => {
  const canvas = $('world'), c = canvas.getContext('2d');
  const chef = walker(...CHEF_SPAWN, 4.6);
  Guide.follow(chef);
  const keys = new Set(), floats = [];
  let zoom = 1, camX = 0, camY = 0, hover = null, hudAt = 0, saveAt = 0, syncAt = 30, clock = 0, drawn = 0;
  const me = {};   // the chef as drawn, kept between frames so footsteps are counted once

  const float = (pos, text) => floats.push({ x: pos.x + 0.5, y: pos.y, text, t: 1.8 });

  // ---- things you can use ------------------------------------------------
  const USE = {
    fridge: () => Kitchen.pantry(), chop: () => Kitchen.chopBoard(), fish: () => Kitchen.fishTable(), butcher: () => Kitchen.butcherBlock(),
    stove: () => Kitchen.stove(), spring: () => Home.soak(), counter: () => Kitchen.counter(), pass: () => Restaurant.pickUp(),
    coop: () => Farm.yard('chicken'), pasture: () => Farm.yard('cow'), dock: () => Farm.fish('pond'), river: () => Farm.fish('river'), pier: () => Farm.fish('sea'), market: () => Farm.market(),
    harvester: () => upgrades(), sawmill: () => upgrades(), crusher: () => upgrades(), takeaway: () => Delivery.counter(), bank: () => Bank.panel(),
    sty: () => Farm.yard('pig'), apiary: () => upgrades(), goats: () => Farm.yard('goat'),
    cabletop: () => (inMountain() && Delivery.carrying ? Delivery.hand() : Mountain.ride('cabletop')), cablebase: () => Mountain.ride('cablebase')
  };
  function targets() {
    if (visiting) return [];   // just looking: you can walk round, but not touch
    const list = [];
    for (const k in STATIONS) if (standing(STATIONS[k])) list.push({ ...STATIONS[k], name: STATIONS[k].n, use: USE[k] });
    list.push(...Delivery.targets(), ...Home.targets());
    for (let i = 0; i < plotCount(); i++) {
      const p = S.plots[i], pos = plotPos(i);
      list.push({ x: pos.x, y: pos.y, w: 1, h: 1, stand: true, use: () => Farm.usePlot(i),
        name: !p.crop ? 'Plant a seed' : p.g >= 1 ? `Harvest ${ITEMS[p.crop].n.toLowerCase()}` : !p.water ? `Water the ${ITEMS[p.crop].n.toLowerCase()}` : `${ITEMS[p.crop].n} · growing` });
    }
    TREE_POS.forEach(([x, y], i) => list.push({ x, y, w: 1, h: 1, tall: true, name: 'Chop tree', use: () => Farm.useNode('tree', i) }));
    ROCK_POS.forEach(([x, y], i) => list.push({ x, y, w: 1, h: 1, name: 'Mine rock', use: () => Farm.useNode('rock', i) }));
    if (inMountain()) Mountain.MUSHROOMS.forEach(([x, y], i) => list.push({ x: Math.floor(x), y: Math.floor(y), w: 1, h: 1, stand: true, name: Farm.shroomReady(i) ? 'Pick mushrooms' : 'Mushrooms · growing', use: () => Farm.pickMushroom(i) }));
    TABLE_POS.slice(0, tableCount()).forEach(([x, y], i) => {
      const g = Restaurant.guests.find(g => g.table === i && g.state === 'waiting');
      list.push({ x, y, w: 1, h: 1, name: g ? `Serve ${g.name}: ${RECIPES[g.order].n}` : `Table ${i + 1}`, use: () => {
        if (!g) return;
        if (!Restaurant.serve(i)) UI.toast(`${g.name} wants ${RECIPES[g.order].i} ${RECIPES[g.order].n}.`);
      } });
    });
    return list;
  }
  const targetAt = (tx, ty) => targets().find(t => tx >= t.x && tx < t.x + t.w && ty >= (t.tall ? t.y - 0.8 : t.y) && ty < t.y + t.h);
  function nearest() {
    let best = null, bd = 1.35;
    for (const t of targets()) {
      if (t.now) continue;
      const dx = Math.max(t.x - chef.x, 0, chef.x - (t.x + t.w)), dy = Math.max(t.y - chef.y, 0, chef.y - (t.y + t.h));
      // standing on a plot beats being next to one
      const d = Math.hypot(dx, dy) + Math.hypot(t.x + t.w / 2 - chef.x, t.y + t.h / 2 - chef.y) * 0.05;
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }
  function goUse(t) {
    if (t.now) { t.use(); return; }
    const goals = t.stand ? [[t.x, t.y]] : around(t);
    // prefer the side you are already on
    goals.sort((a, b) => Math.hypot(a[0] + 0.5 - chef.x, a[1] + 0.5 - chef.y) - Math.hypot(b[0] + 0.5 - chef.x, b[1] + 0.5 - chef.y));
    sendTo(chef, goals, () => {
      const dx = t.x + t.w / 2 - chef.x, dy = t.y + t.h / 2 - chef.y;
      chef.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      use(t);
    });
  }
  // a quick reach for the things done on the spot
  function use(t) { if (t.stand) chef.busyUntil = clock + 0.55; t.use(); }

  // ---- input -------------------------------------------------------------
  const world = e => [(e.clientX / zoom + camX) / TILE, (e.clientY / zoom + camY) / TILE];
  canvas.addEventListener('pointerdown', e => {
    if (UI.current || e.button !== 0) return;
    const [x, y] = world(e), t = targetAt(x, y);
    if (t) goUse(t);
    else if (walkable(Math.floor(x), Math.floor(y))) sendTo(chef, [[Math.floor(x), Math.floor(y)]]);
  });
  canvas.addEventListener('pointermove', e => { const [x, y] = world(e); hover = targetAt(x, y) || null; });
  canvas.addEventListener('pointerleave', () => { hover = null; });
  const PANELS = { book: () => Journal.open(), map: () => TownMap.panel(), wardrobe: () => Wardrobe.panel(), house: () => Home.panel(), pantry: () => Kitchen.pantry(), menu: () => Restaurant.menu(), upgrades: () => upgrades(), staff: () => Workers.panel(), leaders: () => Net.panel(), help: () => help() };
  const SHORT = { KeyB: 'book', KeyM: 'map', KeyI: 'pantry', KeyR: 'menu', KeyU: 'upgrades', KeyH: 'staff', KeyL: 'leaders', KeyC: 'wardrobe', KeyV: 'house' };
  // only the map and the help open while you are visiting
  const panel = id => (visiting && id !== 'map' && id !== 'help' ? UI.toast('You are only visiting. Head back to do that.', '', true) : PANELS[id]());
  const MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') { if (e.code === 'Escape') UI.close(); return; }
    if (e.code === 'Escape') { if (UI.current) UI.close(); else if (visiting) Visit.leave(); else if (Title.open) Title.play(); else { keys.clear(); Title.show(); } return; }
    if (Title.open) return;
    if (Mini.key(e, true)) return;
    if (UI.current) return;
    if (MOVE[e.code]) { keys.add(e.code); e.preventDefault(); }
    else if (e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); const t = nearest(); if (t) use(t); }
    else if (e.code === 'KeyO') { if (!visiting) Restaurant.toggle(); }
    else if (SHORT[e.code]) panel(SHORT[e.code]);
  });
  addEventListener('keyup', e => { keys.delete(e.code); Mini.key(e, false); });
  addEventListener('blur', () => keys.clear());
  document.querySelectorAll('[data-panel]').forEach(b => b.addEventListener('click', () => { b.blur(); panel(b.dataset.panel); }));
  $('h-sign').addEventListener('click', e => { e.currentTarget.blur(); Restaurant.toggle(); });
  $('h-settings').addEventListener('click', e => { e.currentTarget.blur(); Title.settings(); });
  $('box-close').addEventListener('click', () => UI.close());
  $('modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal' && !Mini.live) UI.close(); });

  function keyMove(dt) {
    let dx = 0, dy = 0;
    for (const k of keys) { dx += MOVE[k][0]; dy += MOVE[k][1]; }
    if (!dx && !dy) return false;
    const len = Math.hypot(dx, dy), step = chef.speed * dt / len, R = 0.26;
    const free = (x, y) => [[-R, -R], [R, -R], [-R, R], [R, R]].every(([ox, oy]) => walkable(Math.floor(x + ox), Math.floor(y + oy)));
    chef.path = []; chef.then = null;
    if (free(chef.x + dx * step, chef.y)) chef.x += dx * step;
    if (free(chef.x, chef.y + dy * step)) chef.y += dy * step;
    if (dx) chef.face = Math.sign(dx);
    chef.dir = dx ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    chef.step += dt;
    return true;
  }

  // ---- panels ------------------------------------------------------------
  function upgrades() {
    UI.open('Upgrades', body => {
      body.append(el('p', {}, `You have ${Math.floor(S.coins)}🪙 · ${count('wood')}🪵 · ${count('stone')}🪨${inMountain() ? ` · ${count('crystal')}💎` : ''}. ${{ farm: 'Wood comes from the forest and stone from the quarry.', city: 'Wood comes from the park and stone from the building site.', mountain: 'Wood comes from the pine grove and stone from the cave.' }[S.area]}${AREA_PRICE[S.area] > 1 ? ` Coin prices here are ${Math.round((AREA_PRICE[S.area] - 1) * 100)}% above the farm’s.` : ''}`), Prestige.card());
      const groups = {};
      for (const [id, u] of Object.entries(UPGRADES)) if (available(u)) (groups[u.group] ||= []).push([id, u]);
      for (const [name, list] of Object.entries(groups)) {
        body.append(el('h3', { class: 'sec' }, name), el('div', { class: 'grid' }, list.map(([id, u]) => {
          const lv = S.up[id], cost = upgradeCost(id);
          return el('div', { class: 'card' },
            el('h3', {}, `${u.i} ${u.n}`),
            el('div', { class: 'sub' }, (inMountain() && u.peak) || u.d),
            el('div', { class: 'sub' }, `Level ${lv} of ${u.costs.length}`),
            el('div', { class: 'row' }, cost ? el('button', { class: 'go', 'data-guide': 'up:' + id, disabled: !affords(cost), onclick: () => buy(id) }, `${cost[0]}🪙${cost[1] ? ' ' + cost[1] + '🪵' : ''}${cost[2] ? ' ' + cost[2] + '🪨' : ''}${cost[3] ? ' ' + cost[3] + '💎' : ''}`) : el('b', {}, '✓ Maxed')));
        })));
      }
    }, { pause: true });
  }
  const affords = cost => S.coins >= cost[0] && count('wood') >= cost[1] && count('stone') >= cost[2] && count('crystal') >= (cost[3] || 0);
  function buy(id) {
    const cost = upgradeCost(id);
    if (!cost || !affords(cost)) return;
    spend(cost[0]); take('wood', cost[1]); take('stone', cost[2]); take('crystal', cost[3] || 0);
    S.up[id]++;
    if (id === 'sprinkler') Farm.waterAll();
    Sound.play('good'); UI.toast(`${UPGRADES[id].i} ${UPGRADES[id].n} upgraded!`, 'good'); UI.refresh(); save();
    FX.burst('spark', chef.x * TILE, chef.y * TILE - 40);
  }
  function help() {
    UI.open('How to play', body => {
      const part = (t, x) => [el('h3', { class: 'sec' }, t), el('p', {}, x)];
      body.append(...[
        part('Moving', 'Click where you want to go, or use W A S D / arrow keys. Click a thing (or press E next to it) to use it. Lost? Open the Map (M) and click a place to walk there.'),
        part('The book', 'Press B. Requests are three open jobs with no time limit. Regulars are people who come back: fill their hearts for presents, a family recipe and a keepsake, and add any extra they ask for at the table. The collection shows everything you have cooked, caught and grown.'),
        part('Each day', 'At the end of a day a summary shows your best seller, why anyone left, and what is running low. You can switch it off on that page and open it again from the book.'),
        part('Gather', 'Harvest and water plots, collect eggs and milk from your animals, chop trees (for wood and apples) and break rocks.'),
        part('New land', 'South of the restaurant: the pig pen (piglets are sold at the market; pigs give bacon, sausages and chops), beehives for honey, and a second field once you have more than 24 plots.'),
        part('Specials and mastery', 'One dish each day is the special and pays half as much again. Serve a dish often to earn up to five mastery stars, each adding 8% to its price.'),
        part('Home and pet', 'Walk into your house or use the mailbox outside it (or press V) to buy furniture and arrange it. A comfy home raises tips, and resting on the bed makes you walk faster until tomorrow. Adopt a pet at the market, and click it once a day for a surprise.'),
        part('Fishing', 'There are three places to fish, each with its own catch. Pond: sardine, trout and carp. River (north-east): trout, perch and salmon. Sea pier (far east): mackerel, crab, sea bass and tuna. Better rods find the rarer ones.'),
        part('Prepare', 'Chop produce on the board, scale and fillet fish or crack crabs at the fish table, and break down whole chickens and sides of beef at the butcher block.'),
        part('Cook and serve', 'Cold dishes are plated at the prep counter, hot ones on the stove: flip in the yellow band, take off in the green. Pick plates up at the pass and click the guest’s table.'),
        part('Rating', 'Good ingredients, clean cuts, well-timed cooking, fast service and nicer décor all earn more stars. A better rating brings more guests and bigger tips.'),
        part('Milestones', 'Serving dishes earns bonus coins, wood and stone at set marks. Click the dish counter at the top to see them.'),
        part('Rare guests', 'Now and then someone special walks in, sparkling, with a gold order. Each one has their own reward; the Menu page lists them.'),
        part('Grow', 'Spend coins, wood and stone on upgrades and harvester machines, then hire workers to run things with you.'),
        part('Keys', 'O open/close · B book · M map · I pantry · R menu · U upgrades · H staff · L leaderboard · C style shop · V decorate house · Esc close, or main menu'),
        part('Bank', 'The bank by the road keeps savings that earn interest each day and covers wages if your pocket is short. Its stock market changes price once a day: buy low, sell high.'),
        part('Premium', 'Supporters can enter a code under Settings for bonus coins and harvests, double sawmill and crusher output, patient guests, quicker feet and exclusive style items.'),
        part('Prestige', 'Max every upgrade and hire every worker, then move on from the Upgrades page: first to a city restaurant, then to a lodge in the mountains. You start again: dishes pay more, and upgrades and workers cost more. The places you leave stay open and pay you each day (not counted on the leaderboard), more for a better star rating. Visit them from the Map: nothing you see there is saved, and your own restaurant is paused until you head back.'),
        part('The city', 'City restaurants can serve pizza, noodles, cheesecake and sushi (sushi rice is at the market). They can also hire a stock keeper, who buys, raises and sends off your livestock; with a butcher too, meat looks after itself. While you are open, delivery orders come in: cook the dish, box it at the takeaway counter and run it to the door before the timer ends. A waiter leaves that dish on the pass for you.'),
        part('The mountain', 'Your lodge sits on the top terrace, the fields and pens on the middle one and your house below. Take the stairs, or click a cable car station to ride. Stone comes from the cave and wood from the pine grove. Up here you can grow grapes and herbs, keep goats for goat cheese, pick mushrooms in the cave, and find crystals in its rocks. The waterfall pool has trout, char and crayfish, the stream perch, salmon and eel, and the village stall at the market sells apples and sea fish. Ten new dishes are waiting on your Menu page. Orders are boxed at the takeaway counter and sent down the cable car. A forager can be hired to work the cave, crystals buy three upgrades of the lodge’s own, and savings earn interest on up to 50,000.'),
      ].flat(), el('button', { onclick: () => { Guide.toggle(); UI.refresh(); } }, Guide.on() ? 'Hide the guide arrows' : 'Show the guide arrows'));
    }, { pause: true });
  }

  // ---- update ------------------------------------------------------------
  function step(dt) {
    const ui = UI.current, paused = ui?.pause || Title.open;
    clock += dt;
    if (!paused) {
      const before = Math.floor(S.t / DAY_SECONDS);
      S.t += dt;
      chef.speed = walkSpeed();
      if (!ui) {
        // legs keep pace with the faster shoes
        const before = chef.step;
        if (!keyMove(dt)) walk(chef, dt);
        chef.step += (chef.step - before) * (chef.speed / 4.6 - 1);
      }
      Farm.tick(dt);
      Home.follow(dt);
      Kitchen.tickBurners(dt);
      Restaurant.tick(dt, ui?.slow ? dt * 0.35 : dt);
      Workers.tick(dt);
      if (!visiting) Delivery.tick(ui?.slow ? dt * 0.35 : dt);
      City.tick(dt, [chef, ...Object.values(Workers.bodies), ...Restaurant.guests]);
      if (!visiting && Math.floor(S.t / DAY_SECONDS) !== before) endDay();
    }
    for (const f of floats) { f.t -= dt; f.y -= dt * 0.5; }
    while (floats.length && floats[0].t <= 0) floats.shift();
    if ((saveAt += dt) > 5) { saveAt = 0; save(); }
    if ((syncAt += dt) > 60) { syncAt = 0; Net.sync(); }
  }
  function endDay() {
    const old = Prestige.collect();   // before wages, so it can help pay them
    const ended = S.today, day = S.today.day, { paid, missed, fromBank } = Workers.payWages();
    if (old) UI.toast(`🏘️ Your old restaurant${S.branches.length > 1 ? 's' : ''} sent ${old}🪙.`, 'good');
    UI.toast(`🌙 Day ${day} done: ${S.today.dishes} dishes, ${Math.floor(S.today.earned)}🪙 earned${paid ? `, ${paid}🪙 wages paid` : ''}${fromBank ? ` (${fromBank}🪙 from the bank)` : ''}.`, 'good');
    if (missed) UI.toast(`⚠️ Not enough coins to pay ${missed} worker${missed > 1 ? 's' : ''}. Open Staff to pay them.`, 'bad');
    S.today = { day: day + 1, dishes: 0, earned: 0, special: S.today.special };
    Extras.newDay();
    const bank = Bank.newDay();
    if (bank.paid) UI.toast(`🏦 Your savings earned ${bank.paid}🪙 interest.`, 'good');
    if (bank.news) UI.toast('📰 ' + bank.news, 'vip');
    DayEnd.record(ended, { paid, missed, interest: bank.paid || 0, branches: old });
    save(); Net.sync();
  }

  // ---- draw --------------------------------------------------------------
  function resize() {
    const dpr = devicePixelRatio || 1;
    canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
    const fit = clamp(Math.min(innerWidth / 1150, innerHeight / 700), 0.75, 1.5);
    zoom = Math.max(2, Math.round(fit * 2 * dpr)) / (2 * dpr);
  }
  addEventListener('resize', resize);

  const bubble = (x, y, text, p, paper) => Art.bubble(c, x, y, text, p, paper);
  // guests come dressed all sorts of ways
  const OUTFITS = ['jacket', 'shirt', 'dress', 'sweater', 'overalls', 'jacket'], CUTS = ['short', 'short', 'long', 'ponytail', 'spiky', 'short'];
  const VIP_LOOK = { critic: { outfit: 'jacket', inner: '#f4efe2', extra: 'glasses', style: 'short' }, royal: { outfit: 'dress', inner: '#f0c02c', style: 'long' }, blogger: { outfit: 'dress', inner: '#ffffff', style: 'ponytail' }, gardener: { outfit: 'overalls', pants: '#3a5a9a', extra: 'moustache', style: 'short' } };
  const guestLook = g => {
    const v = VIPS[g.vip], known = Regulars.PEOPLE[g.regular];
    if (known) return { ...known.look };
    if (v) return { skin: g.skin, hair: v.look.hair, hat: v.look.hat, ...VIP_LOOK[g.vip] };
    const outfit = OUTFITS[g.id % OUTFITS.length];
    return { skin: g.skin, outfit, style: outfit === 'dress' ? (g.id % 2 ? 'long' : 'ponytail') : CUTS[(g.id * 5 + 1) % CUTS.length], extra: g.id % 7 === 3 ? 'glasses' : g.id % 11 === 6 ? 'moustache' : null };
  };
  const STAFF_LOOK = { farmer: { outfit: 'overalls', hat: 'straw', pants: '#3a5a9a' }, rancher: { outfit: 'jacket', hat: 'cowboy', inner: '#f4efe2' }, fisher: { outfit: 'sweater', hat: 'cap', inner: '#f4efe2' },
    prep: { outfit: 'chefcoat', apron: true }, butcher: { outfit: 'shirt', apron: true }, waiter: { outfit: 'jacket', inner: '#f4efe2', pants: '#2c2e3c' }, chef: { outfit: 'chefcoat', hat: 'chef' }, forager: { outfit: 'jacket', hat: 'beret', inner: '#f4efe2', pants: '#5a4a3a' }, stock: { outfit: 'overalls', hat: 'cowboy', inner: '#c4492f', pants: '#4a5a70' } };
  let nextSpark = 0;   // the Premium sparkle trail
  function draw() {
    const dpr = devicePixelRatio || 1, vw = innerWidth / zoom, vh = innerHeight / zoom, px = v => Math.round(v * zoom * dpr) / (zoom * dpr);
    camX = px(vw >= MW * TILE ? (MW * TILE - vw) / 2 : clamp(chef.x * TILE - vw / 2, 0, MW * TILE - vw));
    camY = px(vh >= MH * TILE ? (MH * TILE - vh) / 2 : clamp(chef.y * TILE - vh / 2, -50, MH * TILE - vh));
    const dt = clamp(clock - drawn, 0, 0.1), tod = (S.t % DAY_SECONDS) / DAY_SECONDS; drawn = clock;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = { farm: '#3f7a2e', city: '#3f424c', mountain: '#2f5c3c' }[S.area]; c.fillRect(0, 0, canvas.width, canvas.height);
    c.setTransform(dpr * zoom, 0, 0, dpr * zoom, -camX * zoom * dpr, -camY * zoom * dpr);
    c.imageSmoothingEnabled = false;
    c.drawImage(Art.ground, 0, 0, MW * TILE, MH * TILE);
    Art.stations(c, clock);
    Art.plots(c, clock);

    // everything with height, people and animals, back to front
    const things = Art.scenery(c, clock, { nodes: Farm.nodes, guests: Restaurant.guests });
    Farm.herd('chicken').forEach((a, i) => {
      const x = (COOP.x + 2.4 + Math.sin(clock * 0.3 + i * 2.1) * 1.3 + (i % 3) * 0.2) * TILE, y = (COOP.y + 2.6 + (i % 4) * 0.7 + Math.cos(clock * 0.23 + i) * 0.25) * TILE;
      things.push([y + 16, () => { Art.chicken(c, x, y, a.age >= 1, Math.cos(clock * 0.3 + i * 2.1) >= 0 ? 1 : -1, clock + i); if (a.ready) bubble(x, y - 40, 'egg'); else if (a.fed <= 0) bubble(x, y - 40, 'feed'); }]);
    });
    Farm.herd('cow').forEach((a, i) => {
      const x = (PASTURE.x + 2.5 + (i % 2) * 4 + Math.sin(clock * 0.15 + i * 3) * 0.8) * TILE, y = (PASTURE.y + 3.6 + Math.floor(i / 2) * 2.6 + Math.cos(clock * 0.1 + i) * 0.3) * TILE;
      things.push([y + 24, () => { Art.cow(c, x, y, a.age >= 1, Math.cos(clock * 0.15 + i * 3) >= 0 ? 1 : -1, clock + i * 2.3); if (a.ready) bubble(x, y - 56, 'milk'); else if (a.fed <= 0) bubble(x, y - 56, 'feed'); }]);
    });
    if (GOATS.w) Farm.herd('goat').forEach((a, i) => {
      const x = (GOATS.x + 1.7 + (i % 2) * 2.6 + Math.sin(clock * 0.21 + i * 2.2) * 0.7) * TILE, y = (GOATS.y + 2.4 + Math.floor(i / 2) * 2 + Math.cos(clock * 0.16 + i) * 0.3) * TILE;
      things.push([y + 20, () => { Art.goat(c, x, y, a.age >= 1, Math.cos(clock * 0.21 + i * 2.2) >= 0 ? 1 : -1, clock + i * 1.7); if (a.fed <= 0) bubble(x, y - 46, 'feed'); else if (a.ready) bubble(x, y - 46, 'goat_milk'); }]);
    });
    Farm.herd('pig').forEach((a, i) => {
      const x = (STY.x + 1.9 + (i % 3) * 2 + Math.sin(clock * 0.19 + i * 2.6) * 0.6) * TILE, y = (STY.y + 2.6 + Math.floor(i / 3) * 1.9 + Math.cos(clock * 0.14 + i) * 0.3) * TILE;
      things.push([y + 20, () => { Art.pig(c, x, y, a.age >= 1, Math.cos(clock * 0.19 + i * 2.6) >= 0 ? 1 : -1, clock + i * 1.9); if (a.fed <= 0) bubble(x, y - 44, 'feed'); }]);
    });
    things.push(...Home.scenery(c, clock));
    for (const g of Restaurant.guests) things.push([g.y * TILE, () => {
      const v = VIPS[g.vip];
      Art.person(c, g, g.shirt, { ...guestLook(g), eat: g.state === 'eating' });
      if (v) { Art.sparkle(c, g.x * TILE, g.y * TILE, clock); Art.label(c, v.n, g.x * TILE, g.y * TILE + 26, 10); }
      if (g.regular) Art.label(c, `${g.name} ${'♥'.repeat(Regulars.hearts(g.regular))}${g.twist && g.state === 'waiting' ? ` +${ITEMS[g.twist].n.toLowerCase()}` : ''}`, g.x * TILE, g.y * TILE + 26, 10);
      if (g.state === 'waiting') bubble(g.x * TILE, g.y * TILE - (v || g.regular ? 104 : 90), 'd:' + g.order, g.patience / g.max, v ? '#ffd443' : g.regular && '#ffd6e4');   // higher, so their hat shows
    }]);
    for (const role in Workers.bodies) {
      if (!S.staff[role]) continue;
      const w = Workers.bodies[role], s = STAFF[role];
      things.push([w.y * TILE, () => {
        Art.person(c, w, s.color, { ...STAFF_LOOK[role], work: w.busy > 0 && !w.path.length, carry: !!w.holding });
        if (S.staff[role].unpaid) bubble(w.x * TILE, w.y * TILE - 92, '💸');
        else if (w.busy > 0 && w.job) bubble(w.x * TILE, w.y * TILE - 92, w.job.say);
        else if (w.holding) bubble(w.x * TILE, w.y * TILE - 92, 'd:' + w.holding.id);
        Art.label(c, s.n, w.x * TILE, w.y * TILE + 26, 10);
      }]);
    }
    things.push([chef.y * TILE + 1, () => {
      Object.assign(me, { x: chef.x, y: chef.y, dir: chef.dir, step: chef.step, path: chef.path.length || (keys.size && !UI.current) ? [1] : [] });
      Art.chef(c, me, S.look, { carry: !!(Restaurant.carry.length || Delivery.carrying), work: clock < chef.busyUntil });
      if (S.look.extra === 'sparkle' && Premium.on && clock > nextSpark) { nextSpark = clock + 0.16; FX.burst('twinkle', chef.x * TILE, chef.y * TILE - 34); }
      Restaurant.carry.forEach((p, i) => bubble(chef.x * TILE + (i - (Restaurant.carry.length - 1) / 2) * 56, chef.y * TILE - 102, 'd:' + p.id));
    }]);
    things.sort((a, b) => a[0] - b[0]).forEach(t => t[1]());
    if (inMountain()) Mountain.overhead(c, clock);
    FX.draw(c, dt, clock, tod);

    const step = visiting ? null : Guide.current();
    const near = hover || (UI.current ? null : nearest());
    if (near) { Art.rect(c, near.x * TILE + 1, near.y * TILE + 1, near.w * TILE - 2, near.h * TILE - 2, null, 9, 'rgba(255,240,150,.95)', 3); }
    $('hint').textContent = near && !UI.current ? (hover ? near.name : `E · ${near.name}`) : '';
    for (const f of floats) { c.globalAlpha = clamp(f.t, 0, 1); Art.label(c, f.text, f.x * TILE, f.y * TILE, 14); c.globalAlpha = 1; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    Art.light(c, innerWidth, innerHeight, tod, { camX, camY, zoom });
    Extras.weather(c, clock, innerWidth, innerHeight);
    c.setTransform(dpr * zoom, 0, 0, dpr * zoom, -camX * zoom * dpr, -camY * zoom * dpr);
    Delivery.drawWorld(c, clock);
    Guide.drawWorld(c, clock, step, { camX, camY, zoom });
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    Guide.drawEdge(c, clock, step, { camX, camY, zoom, width: innerWidth, height: innerHeight });
    Delivery.drawEdge(c, clock, { camX, camY, zoom, width: innerWidth, height: innerHeight });
    Mountain.overlay(c, dt, innerWidth, innerHeight);
    Guide.paintButtons(step);
  }

  let lastOrders = '', lastGoal = '', lastIndex = -1;
  function hud() {
    if (visiting) return;
    Extras.hud(chef);
    if (!S.seen.branchNews && S.branches.length && !Title.open && !UI.current) { S.seen.branchNews = true; UI.toast(`🏘️ Your old restaurant${S.branches.length > 1 ? 's' : ''} now pay${S.branches.length > 1 ? '' : 's'} you ${Prestige.daily()}🪙 a day. Visit from the Map.`, 'vip'); }
    if (!S.seen.homeNews && S.stats.dishes > 0 && !Title.open && !UI.current) { S.seen.homeNews = true; UI.toast('🏡 New south of the restaurant: your house (walk in and decorate), a pig pen, beehives and more fields.', 'vip'); UI.toast('🍎 Chopping trees now shakes apples loose, and there are new seeds and dishes to try (add them to your menu from Menu).', 'vip'); }
    if (!S.seen.bankNews && S.stats.dishes > 0 && !Title.open && !UI.current) { S.seen.bankNews = true; UI.toast('🏦 The bank is open, by the road between the chickens and the cows. Save for interest or buy shares.', 'vip'); }
    else if (!S.seen.shoreNews && S.stats.cleaned > 0 && !Title.open && !UI.current) { S.seen.shoreNews = true; UI.toast('🎣 There is more to catch: walk east past the pond for the river jetty and the sea pier.', 'vip'); if (S.stats.dishes >= 20) UI.toast('📖 There are new dishes to cook. Add them on your Menu page, and find strawberry seeds when you plant.', 'vip'); }
    $('h-rating').textContent = S.rating.toFixed(1);
    $('h-stars').textContent = UI.stars(S.rating);
    $('h-day').textContent = 'Day ' + S.today.day;
    $('h-daybar').style.width = (S.t % DAY_SECONDS) / DAY_SECONDS * 100 + '%';
    $('h-dishes').textContent = `${S.stats.dishes} / ${milestone(S.milestones)[0]}`;
    const sign = $('h-sign'); sign.textContent = S.open ? 'OPEN' : 'CLOSED'; sign.className = 'sign ' + (S.open ? 'open' : 'closed');

    const waiting = Restaurant.guests.filter(g => g.state === 'waiting');
    const html = waiting.map(g => { const p = g.patience / g.max; return `<div class="order ${p > 0.55 ? '' : p > 0.28 ? 'mid' : 'low'}${g.vip ? ' vip' : ''}">${Dish.html('d:' + g.order, 'ico')}<div><div>T${g.table + 1} · ${RECIPES[g.order].n}</div>${g.vip ? `<b>${VIPS[g.vip].i} ${g.name}</b>` : g.regular ? `<b>💗 ${g.name}${g.twist ? ` · ${Regulars.wants(g)}` : ''}</b>` : ''}<div class="bar"><i style="width:${Math.max(0, p) * 100 | 0}%"></i></div></div></div>`; }).join('') + Delivery.card();
    if (html !== lastOrders) { lastOrders = html; $('orders').innerHTML = html ? '<h4>Orders</h4>' + html : ''; }

    if (!S.seen.cityReady && Prestige.ready()) { S.seen.cityReady = true; UI.toast(S.area === 'farm' ? '🏙️ You have it all! Open Upgrades to move to a city restaurant.' : '⛰️ You have it all! Open Upgrades to move to a mountain lodge.', 'vip'); Sound.play('fanfare'); }
    const n = Guide.goalIndex(), step = Guide.current();
    if (lastIndex >= 0 && (n > lastIndex || n < 0)) { UI.toast('✅ Goal complete!', 'good'); Sound.play('good'); }
    lastIndex = n;
    // once the lessons are done the request board takes their place; the last goal is the long game, so it sits underneath
    const board = Requests.ensure(), long = n === GOALS.length - 1, jobs = n < 0 || long ? board : [];
    const text = jobs.length ? `jobs|${n}|${Guide.on()}|${!!S.boardHidden}|${jobs.map(j => Requests.text(j) + j.have).join('|')}` : n >= 0 ? `${n}|${Guide.on()}|${step.text}` : '';
    if (text !== lastGoal) {
      lastGoal = text;
      $('goal').replaceChildren(...(!text ? [] : !jobs.length ? [el('h4', {}, `Goal ${n + 1} of ${GOALS.length}`), el('div', {}, GOALS[n].t),
        Guide.on() && el('div', { class: 'next' }, '👉 ' + step.text),
        el('button', { class: 'small', onclick: () => { Guide.toggle(); hud(); } }, Guide.on() ? 'Hide arrows' : 'Show arrows')].filter(Boolean)
        : [el('h4', {}, 'Requests'), ...(S.boardHidden ? [] : jobs.map(j => el('div', { class: 'job' }, el('b', {}, Requests.text(j)), el('small', {}, `${j.have} of ${j.need} · ${Requests.rewardText(j)}`), el('div', { class: 'bar' }, el('i', { style: `width:${j.have / j.need * 100}%` }))))),
          long && el('div', { class: 'job' }, `🏆 Goal ${n + 1}: ${GOALS[n].t}`),
          el('div', { class: 'row' }, el('button', { class: 'small', id: 'jobs-open', onclick: e => { e.currentTarget.blur(); Journal.open('requests'); } }, 'Open'),
            el('button', { class: 'small', id: 'jobs-hide', onclick: () => { S.boardHidden = !S.boardHidden; save(); hud(); } }, S.boardHidden ? 'Show' : 'Hide'),
            long && el('button', { class: 'small', id: 'jobs-arrows', onclick: () => { Guide.toggle(); hud(); } }, Guide.on() ? 'Arrows off' : 'Arrows on'))].filter(Boolean)));
    }
    const holding = [...Restaurant.carry.map(p => `${p.i} ${RECIPES[p.id].n}`), Delivery.carrying].filter(Boolean);
    $('carry').textContent = holding.length ? 'Carrying: ' + holding.join(', ') : '';
    DayEnd.offer();
  }

  // the coin total counts up or down to where it should be, with a little hop when you earn
  let shownCoins = S.coins, coinText = '';
  function coins(dt) {
    if (S.coins > shownCoins + 0.5 && !$('h-coins').classList.contains('bump')) { $('h-coins').classList.add('bump'); setTimeout(() => $('h-coins').classList.remove('bump'), 450); }
    shownCoins += (S.coins - shownCoins) * Math.min(1, dt * 9);
    if (Math.abs(S.coins - shownCoins) < 1) shownCoins = S.coins;
    const text = Math.floor(shownCoins).toLocaleString();
    if (text !== coinText) $('h-coins').textContent = coinText = text;
  }

  let last = performance.now();
  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, 0.1); last = now;   // the first frame can be stamped a moment before the page finished loading
    step(dt); draw(); coins(dt); Kitchen.liveStove();
    if ((hudAt += dt) > 0.2) { hudAt = 0; hud(); }
    requestAnimationFrame(frame);
  }

  // back to the kitchen, as at the very start (used when moving restaurant)
  function home() { Object.assign(chef, walker(...CHEF_SPAWN, 4.6), { dir: 'down' }); keys.clear(); floats.length = 0; lastIndex = -1; lastGoal = null; }

  Premium.tidy(); buildMap(); Art.paintGround(); resize(); hud();
  Premium.check();
  Music.start();
  $('h-served').addEventListener('click', () => Restaurant.milestones());
  requestAnimationFrame(frame);
  addEventListener('beforeunload', () => { Visit.leave(); UI.close(); Delivery.stash(); S.pass.push(...Restaurant.carry.splice(0)); save(); });

  // fast(seconds) runs the clock forward; used by tests
  return { help, home, float, chef, step, hud, draw, upgrades, targets, fast(sec) { for (let t = 0; t < sec; t += 0.1) step(0.1); hud(); draw(); } };
})();
Title.show();
