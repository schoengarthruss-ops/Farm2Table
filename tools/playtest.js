// Plays the game through its real pointer handlers. In the test browser: add this file to the page as a <script>,
// then await window.playtest. Anything starting with FAIL needs fixing.
window.playtest = (async () => {
  const log = [], ok = (name, cond, extra = '') => log.push(`${cond ? 'ok  ' : 'FAIL'} ${name}${extra ? ' · ' + extra : ''}`);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const canvas = () => document.querySelector('#box-body canvas.mini');
  const fire = (type, x, y) => { const c = canvas(); if (!c) return; const r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, clientX: r.left + c.clientLeft + x * c.clientWidth / 720, clientY: r.top + c.clientTop + y * c.clientHeight / 440 })); };
  HTMLCanvasElement.prototype.setPointerCapture = function () { };
  const tap = (x, y) => { fire('pointermove', x, y); fire('pointerdown', x, y); fire('pointerup', x, y); };
  async function trace(line) {
    fire('pointermove', ...line[0]); fire('pointerdown', ...line[0]);
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 8);
      for (let k = 1; k <= n; k++) fire('pointermove', ax + (bx - ax) * k / n, ay + (by - ay) * k / n);
    }
    fire('pointerup', ...line[line.length - 1]);
  }
  const closed = async () => { for (let i = 0; i < 80 && Mini.live; i++) await sleep(50); await sleep(50); };
  const open = id => { UI.close(); Game.targets().find(t => t.x === STATIONS[id].x && t.y === STATIONS[id].y).use(); };
  const click = text => { const b = [...document.querySelectorAll('#box-body button')].find(b => !b.disabled && b.textContent.includes(text)); if (b) b.click(); return !!b; };

  UI.close(); S = freshState(); S.seen.intro = true; S.dayPage = false; Workers.reset(); Restaurant.guests.length = 0; Restaurant.carry.length = 0;
  S.animals[2].age = 1; S.animals[2].ready = true;

  // farm
  Farm.usePlot(0); ok('harvest lettuce', count('lettuce') === 2, count('lettuce'));
  Farm.usePlot(2); ok('harvest tomato', count('tomato') === 3);
  Farm.usePlot(0); ok('seed menu opens', UI.current && $('box-title').textContent === 'Plant a seed'); ok('plant button', click('Plant here') && S.plots[0].crop === 'tomato');
  Farm.usePlot(0); ok('water', S.plots[0].water);
  Game.fast(60); ok('crop grows', S.plots[0].g >= 1, S.plots[0].g.toFixed(2));

  // chopping
  async function chopIt(id) {
    Mini.chop(id, () => { }); UI.close();
    open('chop'); const card = [...document.querySelectorAll('#box-body .card')].find(c => c.querySelector('h3').textContent.includes(ITEMS[id].n));
    ok(`board lists ${id}`, !!card); card.querySelector('button').click();
    for (let i = 0; i < CHOPS[id].cuts; i++) tap(190 + 340 * (i + 0.5) / CHOPS[id].cuts, 240);
    await closed(); UI.close();
  }
  await chopIt('tomato'); await chopIt('lettuce');
  ok('chopped both', count('chopped_tomato') >= 2 && count('chopped_lettuce') >= 2, JSON.stringify(Object.keys(S.inv)));

  // plate, open, serve
  open('counter'); click('Plate it'); await cookByHand(); ok('plate salad', S.pass.length === 1, `quality ${S.pass[0]?.q.toFixed(2)}`); UI.close();
  S.menu = { salad: true }; Restaurant.toggle(); Game.fast(20);
  const g = Restaurant.guests[0]; ok('guest seated and waiting', g && g.state === 'waiting', g && g.state);
  Restaurant.pickUp(); ok('pick up plate', Restaurant.carry.length === 1);
  const coins = S.coins; ok('serve', g && Restaurant.serve(g.table) && S.stats.dishes === 1 && S.coins > coins, `${coins} -> ${S.coins}, review ${S.reviews[0]?.s}`);
  Restaurant.toggle();

  // butcher a hen and the cow
  open('coop'); ok('send hen', click('Send to butcher') && count('chicken_whole') === 1);
  open('butcher'); ok('butcher button', click('Butcher'));
  for (const l of [[[282, 130], [262, 168], [262, 222]], [[438, 130], [458, 168], [458, 222]], [[240, 288], [290, 292], [334, 322], [342, 378]], [[480, 288], [430, 292], [386, 322], [378, 378]], [[360, 120], [360, 200], [360, 282]]]) await trace(l);
  await sleep(1400); ok('chicken cut up', count('chicken_wings') >= 2 && count('drumsticks') >= 2 && count('chicken_breast') === 2, `${count('chicken_wings')}/${count('drumsticks')}/${count('chicken_breast')}`);
  open('pasture'); ok('milk button', click('Milk'));
  for (let i = 0; i < 14; i++) tap(i % 2 ? 200 : 520, 240);
  await closed(); ok('milked', count('milk') === 3);
  open('pasture'); ok('send cow', click('Send to butcher') && count('beef_side') === 1);
  open('butcher'); click('Butcher');
  for (const l of [[[232, 112], [222, 190], [240, 260], [232, 338]], [[490, 112], [504, 200], [484, 270], [495, 338]], [[362, 108], [354, 170], [366, 224]], [[236, 228], [310, 218], [392, 228], [488, 220]]]) await trace(l);
  await sleep(1400); ok('beef cut up', count('steak') >= 4 && count('ribs') >= 3 && count('ground_beef') >= 4, `${count('steak')}/${count('ribs')}/${count('ground_beef')}`);

  // fish: scale by scraping right to left, then fillet
  give('trout', 1, 0.8); open('fish'); ok('fish button', click('Scale'));
  for (let y = 150; y <= 315; y += 14) { fire('pointermove', 530, y); fire('pointerdown', 530, y); for (let x = 530; x >= 220; x -= 9) fire('pointermove', x, y); fire('pointerup', 220, y); }
  await sleep(1100); ok('moves to filleting', $('box-title').textContent.startsWith('Filleting'), $('box-title').textContent);
  for (const l of [[[244, 150], [262, 230], [244, 312]], [[268, 226], [340, 214], [420, 220], [505, 232]], [[505, 182], [492, 230], [505, 280]]]) await trace(l);
  await sleep(1400); ok('fillets', count('fish_fillet') >= 2, count('fish_fillet'));

  // a crab: crack every marked part, then lift the meat into the bowl
  give('crab', 1, 0.8); open('fish'); ok('crab button', click('Crack open'));
  await cookByHand(); await closed(); ok('crab meat', count('crab_meat') >= 2 && count('crab') === 0, count('crab_meat')); UI.close();

  // fishing in each water: cast, strike on the bite, then hold whenever the fish is above the middle of the green zone
  S.up.rod = 1;
  for (const [water, w] of Object.entries(WATERS)) {
  const caught = S.stats.caught, had = Object.fromEntries(Object.keys(FISH).map(k => [k, count(k)]));
  for (let go = 0; go < 4 && S.stats.caught === caught; go++) {
    open(w.station); tap(300, 200); let held = false;
    for (let i = 0; i < 900 && Mini.live; i++) {
      await sleep(25); if (!Mini.live) break;
      const p = Mini.live.game.peek();
      if (p.phase === 'bite') { fire('pointerdown', 300, 200); held = true; }
      else if (p.phase === 'reel') { const want = p.fish > p.bar + p.zone / 2; if (want !== held) { fire(want ? 'pointerdown' : 'pointerup', 300, 200); held = want; } }
    }
    await sleep(200);
  }
  const got = Object.keys(FISH).find(k => count(k) > had[k]);
  ok(`catch something in the ${water}`, S.stats.caught > caught && !!got && FISH[got].at.includes(water), got); UI.close();
  }
  S.up.rod = 0;
  // gathering
  const spots = async () => { for (let i = 0; i < 40 && Mini.live; i++) { const s = Mini.live.game.peek().spot; if (s) tap(s.x, s.y); await sleep(30); } await closed(); };
  open('dock'); UI.close(); Farm.useNode('tree', 0); await spots(); ok('wood from hitting every spot', count('wood') >= 6, count('wood'));
  Farm.useNode('rock', 0); await spots(); ok('stone from hitting every spot', count('stone') >= 6, count('stone'));
  Farm.useNode('tree', 2); const first = Mini.live.game.peek().spot; await sleep(3000); const still = Mini.live?.game.peek().spot;
  ok('a spot waits for you', !!still && still.x === first.x && still.y === first.y); UI.close();
  Farm.useNode('tree', 1); tap(20, 420); ok('a miss gives nothing away', !!Mini.live && Mini.live.game.peek().spot !== null); UI.close();

  // stove: cook eggs, flip, take off
  give('egg', 4, 0.8); open('stove'); click('Cook'); await cookByHand(); ok('cook eggs by hand', !!S.burners[0] && S.burners[0].skill > 0.3, `skill ${S.burners[0]?.skill?.toFixed(2)}`);
  const b = S.burners[0]; Game.fast(b.dur * 0.5); swipeStove(0, 'up'); ok('swipe up flips', S.burners[0].flipped === 1); Game.fast(b.dur * 0.5); const before = S.pass.length; swipeStove(0, 'down');
  ok('dish on pass', S.pass.length === before + 1 && !S.burners[0], `quality ${S.pass.at(-1)?.q.toFixed(2)}`);
  UI.close(); give('egg', 2, 0.8); Kitchen.startCooking('eggs'); Game.fast(40); Kitchen.takeOff(0); ok('burnt food is binned', !S.burners[0] && S.pass.length === before + 1);

  // every dish and ingredient, start to finish, by hand
  S.up.burners = 0;
  for (const [id, r, isPrep] of [...Object.entries(RECIPES).map(e => [...e, false]), ...Object.entries(PREPS).map(e => [...e, true])]) {
    UI.close(); S.burners = []; S.pass.length = 0;
    for (const [k, n] of Object.entries(r.need)) { delete S.inv[k]; give(k, n, 0.8); }
    Kitchen.handsOn(id, isPrep);
    const actions = await cookByHand();
    const made = r.cook ? S.burners[0]?.id === id : S.pass.some(p => p.id === id);
    ok(`make ${id}`, made && !Mini.live && Object.keys(r.need).every(k => count(k) === 0), `${actions.join('+')} → ${(r.cook ? S.burners[0]?.skill : S.pass[0]?.q)?.toFixed(2)}`);
  }
  // closing half-way hands the ingredients back and frees the burner
  UI.close(); S.burners = []; delete S.inv.egg; give('egg', 2, 0.8); Kitchen.handsOn('eggs'); const held = count('egg'); UI.close();
  ok('closing early refunds', held === 0 && count('egg') === 2 && Kitchen.freeBurners() === 1, `egg ${count('egg')}`);

  // an upgrade that costs no stone, bought while holding none
  UI.close(); delete S.inv.stone; S.coins = 1000; S.inv.wood = { n: 50, q: 1 }; S.up.tray = 0; Game.upgrades();
  [...document.querySelectorAll('#box-body .card')].find(c => c.querySelector('h3').textContent.endsWith(UPGRADES.tray.n)).querySelector('button').click();
  ok('upgrade with no stone to spend', S.up.tray === 1 && S.coins === 1000 - UPGRADES.tray.costs[0][0], `tray ${S.up.tray}, coins ${S.coins}`); S.up.tray = 0; UI.close();

  // upgrades and every panel
  S.coins = 100000; S.inv.wood = { n: 999, q: 1 }; S.inv.stone = { n: 999, q: 1 };
  for (const k in UPGRADES) { if (!available(UPGRADES[k])) continue; let n = 0; while (S.up[k] < UPGRADES[k].costs.length && n++ < 20) { S.inv.wood.n = 999; S.inv.stone.n = 999; Game.upgrades(); const card = [...document.querySelectorAll('#box-body .card')].find(c => c.querySelector('h3').textContent.endsWith(UPGRADES[k].n)); card.querySelector('button').click(); } }
  ok('all upgrades buyable', Object.entries(UPGRADES).every(([k, u]) => !available(u) || S.up[k] === u.costs.length), JSON.stringify(S.up)); UI.close();
  for (const p of ['pantry', 'menu', 'staff', 'help']) { document.querySelector(`[data-panel=${p}]`).click(); ok(`${p} panel`, !!UI.current && $('box-body').children.length > 0); UI.close(); }

  // staff run the whole place
  S.stats.dishes = 70; for (const r in STAFF) if (available(STAFF[r])) S.staff[r] = { level: 3, unpaid: false };
  S.menu = Object.fromEntries(Object.keys(RECIPES).map(k => [k, true])); S.open = true;
  const d0 = S.stats.dishes, t0 = S.t;
  for (let i = 0; i < 5; i++) Farm.herd('chicken').length < 8 && S.animals.push({ kind: 'chicken', age: 1, fed: 240, timer: 0, ready: false });
  give('feed', 100, 1);
  Game.fast(900); Game.fast(900);
  ok('staff serve guests on their own', S.stats.dishes - d0 >= 10, `${S.stats.dishes - d0} served, ${S.stats.lost} lost in ${Math.round(S.t - t0)}s, rating ${S.rating}, coins ${Math.floor(S.coins)}`);
  ok('days roll over', S.today.day >= 1 + Math.floor((S.t - t0) / DAY_SECONDS), S.today.day);
  ok('inventory never negative', Object.values(S.inv).every(v => v.n >= 0 && v.q >= 0 && v.q <= 1.0001));
  // in the city, the stock keeper and the butcher keep meat coming with nobody else's help
  UI.close(); S.prestige = 1; S.area = 'city'; S.open = false; S.staff = { stock: { level: 1, unpaid: false }, butcher: { level: 1, unpaid: false } }; S.animals = []; S.coins = 5000; buildMap(); Workers.reset();
  for (const k of ['feed', 'wheat', 'beef_side', 'chicken_whole', 'steak', 'ribs', 'ground_beef', 'chicken_breast', 'chicken_wings', 'drumsticks', ...Object.keys(FISH)]) delete S.inv[k];
  Game.fast(300); ok('stock keeper buys chicks, calves and feed', Farm.herd('chicken').length > 0 && Farm.herd('cow').length > 0, `${Farm.herd('chicken').length} chickens, ${Farm.herd('cow').length} cows, feed ${count('feed')}`);
  for (let i = 0; i < 4; i++) { S.coins = Math.max(S.coins, 2000); Game.fast(900); }
  ok('meat runs itself', count('steak') > 0 && count('chicken_breast') > 0, `steak ${count('steak')}, breast ${count('chicken_breast')}`);
  ok('some animals are always kept', Farm.herd('chicken').length >= 2 && Farm.herd('cow').length >= 1, `${Farm.herd('chicken').length} chickens, ${Farm.herd('cow').length} cows`);
  S.prestige = 0; S.area = 'farm'; S.staff = {}; buildMap(); Workers.reset(); Art.paintGround();
  // the newer things: apples, pigs, beehives, specials, mastery, the house and a pet
  UI.close(); S.open = false; S.staff = {}; S.animals = []; Workers.reset(); Restaurant.guests.length = 0; S.coins = 100000; S.up.sty = 0; S.up.hives = 0; buildMap();
  for (const k in S.inv) if (!ITEMS[k].mat) delete S.inv[k];
  S.up.fridge = 3;
  ok('every ingredient and dish has a drawing', Object.keys(ITEMS).every(k => Dish.has(k)) && Object.keys(RECIPES).every(k => Dish.has('d:' + k)), [...Object.keys(ITEMS).filter(k => !Dish.has(k)), ...Object.keys(RECIPES).filter(k => !Dish.has('d:' + k))].join());
  Farm.nodes.tree.length = 0; Farm.useNode('tree', 0); await spots(); ok('trees shake apples loose', count('apple') >= 1, count('apple'));
  for (const id of Object.keys(CROPS)) { S.plots[0] = { crop: id, g: 1, water: true, last: id }; delete S.inv[id]; Farm.harvest(0, 1); if (count(id) < CROPS[id].yield) ok('harvest ' + id, false); }
  ok('every crop harvests', Object.keys(CROPS).every(id => count(id) > 0));
  give('feed', 40, 1); Farm.buyAnimal('pig'); Farm.buyAnimal('pig'); ok('pig pen holds two', Farm.herd('pig').length === 2 && !Farm.buyAnimal('pig'));
  for (let i = 0; i < 3; i++) { Farm.herd('pig').forEach(a => Farm.feed(a)); Game.fast(100); }
  ok('piglets grow up', Farm.herd('pig').every(a => a.age >= 1 && !a.ready), Farm.herd('pig').map(a => a.age.toFixed(2)).join());
  open('sty'); ok('send a pig', click('Send to butcher') && count('pork_side') === 1); UI.close();
  open('butcher'); click('Butcher');
  for (const l of [[[232, 112], [222, 190], [240, 260], [232, 338]], [[490, 112], [504, 200], [484, 270], [495, 338]], [[236, 224], [310, 214], [392, 224], [488, 216]]]) await trace(l);
  await sleep(1400); ok('butcher a side of pork by hand', count('bacon') >= 4 && count('sausage') >= 4 && count('pork_chop') >= 3, `bacon ${count('bacon')}, sausage ${count('sausage')}, chops ${count('pork_chop')}`);
  S.up.hives = 4; S.hives = []; buildMap(); Game.fast(Farm.HONEY + 1); Farm.useHive(0); ok('hives make honey', count('honey') >= 2 && !Farm.hiveReady(0) && Farm.hiveReady(1), count('honey'));
  S.mastery = {}; S.today.special = 'salad'; ok('special pays half as much again', Extras.bonus('salad') === 1.5 && Extras.bonus('eggs') === 1);
  for (let i = 0; i < 5; i++) Extras.record('eggs'); ok('five dishes earn a star', Extras.stars('eggs') === 1 && Math.abs(Extras.bonus('eggs') - 1.08) < 1e-9);
  const was = S.today.special; Extras.newDay(); ok('a new special each day', S.today.special !== was && !!RECIPES[S.today.special], S.today.special); S.rain = false;
  UI.close(); Home.panel(); ok('decorate window', !!document.querySelector('#box-body canvas.floorplan')); UI.close();
  const wood0 = count('wood'); ok('buy furniture', Home.buy('sofa') && S.home.stored.sofa === 1 && count('wood') === wood0 - Home.FURN.sofa.cost[1]);
  ok('cannot block the door', !Home.fits('sofa', 17, 30)); ok('cannot stack furniture', !Home.fits('sofa', 14, 30)); ok('wall things stay on the wall', !Home.fits('clock', 15, 32) && Home.fits('clock', 15, 29));
  const comfy = Home.comfort(); ok('place furniture', Home.place('sofa', 15, 34) && Home.comfort() === comfy + 5 && !walkable(15, 34));
  ok('pick it back up', Home.pickUp(16, 34) === 'sofa' && S.home.stored.sofa === 1 && walkable(15, 34));
  Home.place('sofa', 15, 34); S.home.stored.chair = 1; ok('a corner cannot be walled off', !Home.fits('chair', 14, 33) && Home.fits('chair', 20, 33)); Home.pickUp(15, 34);
  const reach = () => Game.targets().filter(t => !t.now).filter(t => !findPath(19, 16, t.stand ? [[t.x, t.y]] : around(t)) && !(t.stand && t.x === 19 && t.y === 16)).map(t => t.name);
  ok('everything can be walked to', reach().length === 0, reach().join());
  S.prestige = 1; S.area = 'city'; buildMap(); ok('everything can be walked to in the city', reach().length === 0, reach().join()); Art.paintGround(); S.prestige = 0; S.area = 'farm'; buildMap(); Art.paintGround();
  ok('adopt a pet', Home.adopt('dog', 'Biscuit') && S.pet.name === 'Biscuit' && !Home.adopt('cat'));
  Object.assign(Game.chef, walker(19, 16, 4.6)); Game.fast(1); sendTo(Game.chef, [[24, 28]]); Game.fast(12); const gap = Math.hypot(Home.pet.x - Game.chef.x, Home.pet.y - Game.chef.y); ok('pet follows you', gap < 2, gap.toFixed(2));
  S.petDay = 0; Home.cuddle(); Home.cuddle(); ok('one surprise a day', S.pet.hearts === 1);
  Game.draw(); ok('new things draw', true);
  S.pet && (S.pet.kind = 'cat'); Game.fast(1); S.pet.kind = 'bunny'; Game.fast(1);
  save(); const again = loadState(JSON.parse(localStorage.getItem(SAVE_KEY))); ok('house, pet and mastery reload', again.pet.name === 'Biscuit' && again.home.placed.length === S.home.placed.length && again.mastery.eggs === 5 && again.plots.length === MAX_PLOTS);
  Object.assign(Game.chef, walker(19, 16, 4.6));

  // areas and the town map
  ok('older saves know which area they are in', loadState({ v: 1, prestige: 2 }).area === 'city' && loadState({ v: 1, prestige: 0 }).area === 'farm' && loadState({ v: 1, prestige: 1, area: 'city' }).area === 'city');
  for (const area of ['farm', 'city']) {
    UI.close(); S.prestige = area === 'city' ? 1 : 0; S.area = area; buildMap(); Art.paintGround();
    const lost = [];
    for (const from of [[19, 16], [2, 34], [44, 34]]) for (const [name, , goals] of TownMap.places()) {
      Object.assign(Game.chef, walker(...from, 4.6));
      if (!TownMap.walkTo(goals())) lost.push(name + ' from ' + from);
    }
    ok(`the map can walk you anywhere (${area})`, !lost.length, lost.join());
    Object.assign(Game.chef, walker(19, 16, 4.6)); document.querySelector('[data-panel="map"]').click();
    const pin = [...document.querySelectorAll('#box-body .townmap button')].find(b => b.textContent === 'Market'); pin.click(); Game.fast(12);
    ok(`clicking the map walks there (${area})`, !UI.current && Math.hypot(Game.chef.x - STATIONS.market.x - 1, Game.chef.y - STATIONS.market.y - 0.5) < 2.5, Game.chef.x.toFixed(1) + ',' + Game.chef.y.toFixed(1));
  }
  S.prestige = 0; S.area = 'farm'; buildMap(); Art.paintGround(); Object.assign(Game.chef, walker(19, 16, 4.6));

  save(); const reload = loadState(JSON.parse(localStorage.getItem(SAVE_KEY))); ok('save reloads', reload.stats.dishes === S.stats.dishes && reload.up.tables === 3);
  return log;
})();
