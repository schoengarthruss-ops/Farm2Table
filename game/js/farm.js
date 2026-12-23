'use strict';
// Outdoors: crops, animals, fishing, gathering, harvester machines and the market stall.
const Farm = (() => {
  const nodes = { tree: [], rock: [] };   // game time at which each one grows back
  const middle = i => { const p = plotPos(i); return [(p.x + 0.5) * TILE, (p.y + 0.5) * TILE]; };
  const growRate = p => (1 + S.up.fertilizer * 0.2) * (p.water || S.up.sprinkler ? 1 : 0.35);

  function plant(i, crop) {
    const c = CROPS[crop];
    const free = S.coins < c.seed;   // never leave a broke farmer stuck with empty plots
    if (!free) spend(c.seed);
    S.plots[i] = { crop, g: 0, water: !!S.up.sprinkler || S.rain, last: crop };
    FX.burst('soil', ...middle(i));
    if (free) UI.toast('The neighbours lent you a seed.', 'good');
  }
  function harvest(i, q = 0.8) {
    const p = S.plots[i];
    if (!p.crop || p.g < 1) return 0;
    const got = give(p.crop, CROPS[p.crop].yield + Premium.extra, p.water ? q : q - 0.2);
    if (!got) return 0;
    S.plots[i] = { crop: null, g: 0, water: false, last: p.crop };
    FX.burst('spark', ...middle(i)); FX.burst('leaves', ...middle(i), 5);
    S.seen.harvest = true;
    return got;
  }
  function usePlot(i) {
    const p = S.plots[i];
    if (!p.crop) return seedMenu(i);
    if (p.g >= 1) {
      const crop = p.crop, got = harvest(i);
      if (got) { Sound.play('good'); Game.float(plotPos(i), `+${got} ${ITEMS[crop].i}`); }
      else UI.toast(`The fridge is full of ${ITEMS[crop].n.toLowerCase()}.`, 'bad');
      return;
    }
    if (!p.water) { p.water = true; FX.burst('splash', ...middle(i)); Sound.play('splash'); Game.float(plotPos(i), '💧 watered'); return; }
    UI.toast(`${ITEMS[p.crop].n}: ${Math.floor(p.g * 100)}% grown.`);
  }
  function seedMenu(i) {
    UI.open('Plant a seed', body => {
      const empty = S.plots.slice(0, plotCount()).map((p, k) => p.crop ? -1 : k).filter(k => k >= 0);
      body.append(el('div', { class: 'grid' }, Object.entries(CROPS).map(([id, c]) => el('div', { class: 'card' },
        el('h3', {}, `${ITEMS[id].i} ${ITEMS[id].n}`),
        el('div', { class: 'sub' }, `${c.seed}🪙 a seed · ${c.grow}s · gives ${c.yield}`),
        el('div', { class: 'row' },
          el('button', { class: 'go', 'data-guide': 'plant:' + id, onclick: () => { plant(i, id); UI.close(); } }, 'Plant here'),
          el('button', { disabled: empty.length < 2 || S.coins < c.seed * empty.length, onclick: () => { empty.forEach(k => plant(k, id)); UI.close(); } }, `All ${empty.length} empty`))))));
    }, { pause: true });
  }
  function waterAll() {
    let n = 0; S.plots.slice(0, plotCount()).forEach((p, i) => { if (p.crop && !p.water && p.g < 1) { p.water = true; n++; FX.burst('splash', ...middle(i)); } });
    if (n) { Sound.play('splash'); UI.toast(`Watered ${n} plot${n > 1 ? 's' : ''}.`, 'good'); }
    return n;
  }

  // ---- animals -----------------------------------------------------------
  const herd = kind => S.animals.filter(a => a.kind === kind);
  function feed(a) {
    if (a.fed > 90 || !S.animals.includes(a)) return false;
    if (!take('feed') && !take('wheat') && !take('corn')) return false;
    a.fed = 240; return true;
  }
  function collect(a, q) {
    const spec = ANIMALS[a.kind];
    if (!spec.product || !a.ready || !S.animals.includes(a) || !give(spec.product, a.kind === 'cow' ? 3 : 1, q)) return false;
    a.ready = false; a.timer = 0; return true;
  }
  // livestock, one step at a time: used by the windows below and by the stock keeper. Each says whether it worked.
  const FEED = { n: 10, cost: 15 };
  function buyAnimal(kind) {
    if (herd(kind).length >= cap(kind) || !spend(ANIMALS[kind].cost)) return false;
    S.animals.push({ kind, age: 0, fed: 120, timer: 0, ready: false }); return true;
  }
  const buyFeed = () => count('feed') + FEED.n <= fridgeCap() && spend(FEED.cost) && give('feed', FEED.n, 1) > 0;
  function toButcher(a) {
    if (!S.animals.includes(a) || !give(ANIMALS[a.kind].meat, 1, 0.8)) return false;
    S.animals.splice(S.animals.indexOf(a), 1); return true;
  }
  function sendToButcher(a) {
    const spec = ANIMALS[a.kind];
    if (!toButcher(a)) { UI.toast('The fridge has no room for that.', 'bad'); return; }
    UI.toast(`${ITEMS[spec.meat].i} ${ITEMS[spec.meat].n} sent to the kitchen. Cut it up at the butcher block.`, 'good');
    UI.refresh();
  }
  const YARD = { chicken: ['Chicken coop', 'chickens', 'Hen', '🐔', '🐣'], cow: ['Cow pasture', 'cows', 'Cow', '🐄', '🐄'], pig: ['Pig pen', 'pigs', 'Pig', '🐖', '🐷'] };
  const feedStock = () => count('feed') + count('wheat') + count('corn');
  function yard(kind) {
    const spec = ANIMALS[kind], cow = kind === 'cow', [title, plural, grownName, icon] = YARD[kind];
    UI.open(title, body => {
      const list = herd(kind);
      body.append(el('div', { class: 'row' },
        el('span', {}, `${list.length}/${cap(kind)} ${plural} · 🥣 feed ${count('feed')} · 🌾 wheat ${count('wheat')} · 🌽 corn ${count('corn')}`),
        el('span', { class: 'grow' }),
        el('button', { class: 'go', 'data-guide': 'feedall', onclick: () => { let n = 0; list.forEach(a => { if (feed(a)) n++; }); UI.toast(n ? `Fed ${n}.` : 'Nobody is hungry, or you are out of feed (buy some at the market).', n ? 'good' : ''); UI.refresh(); } }, 'Feed all'),
        kind === 'chicken' && el('button', { 'data-guide': 'eggs', onclick: () => { let n = 0; list.forEach(a => { if (collect(a, 0.85)) n++; }); UI.toast(n ? `Gathered ${n} egg${n > 1 ? 's' : ''}.` : 'No eggs yet.', n ? 'good' : ''); UI.refresh(); } }, 'Gather eggs')));
      if (!list.length) body.append(el('p', {}, `Empty. Buy a ${spec.n.toLowerCase()} at the market stall.`));
      body.append(el('div', { class: 'grid', style: 'margin-top:10px' }, list.map(a => {
        const grown = a.age >= 1;
        return el('div', { class: 'card' },
          el('h3', {}, `${icon} ${grown ? grownName : spec.n}`),
          el('div', { class: 'sub' }, grown ? (!spec.product ? 'Fully grown' : a.ready ? `${ITEMS[spec.product].i} ready` : a.fed > 0 ? `Making ${spec.product}…` : 'Hungry') : `${Math.floor(a.age * 100)}% grown${a.fed > 0 ? '' : ' · hungry'}`),
          el('div', { class: 'row' },
            el('button', { disabled: a.fed > 90 || !feedStock(), onclick: () => { feed(a); UI.refresh(); } }, a.fed > 90 ? 'Full' : 'Feed'),
            grown && cow && el('button', { class: 'go', 'data-guide': a.ready && 'milk', disabled: !a.ready, onclick: () => Mini.milk(q => { collect(a, q); UI.toast(`${UI.grade(q)}! +3 milk`, 'good'); }) }, 'Milk'),
            grown && el('button', { class: 'warn', 'data-guide': 'butcher:' + kind, onclick: () => sendToButcher(a) }, 'Send to butcher')));
      })));
    }, { pause: true });
  }

  // ---- gathering ---------------------------------------------------------
  const HONEY = 90;   // seconds for a hive to fill
  const hiveReady = i => i < S.up.hives && (S.hives[i] || 0) >= HONEY;
  function takeHoney(i, q = 0.85) {
    if (!hiveReady(i)) return 0;
    const got = give('honey', 2 + Premium.extra, q);
    if (got) S.hives[i] = 0;
    return got;
  }
  function useHive(i) {
    if (!hiveReady(i)) { UI.toast(`The bees are busy. ${Math.floor((S.hives[i] || 0) / HONEY * 100)}% full.`); return; }
    const got = takeHoney(i, 0.95);
    if (got) { Sound.play('good'); Game.float({ x: HIVE_POS[i][0], y: HIVE_POS[i][1] }, `+${got} 🍯`); }
    else UI.toast('The fridge is full of honey.', 'bad');
  }

  function useNode(kind, i) {
    const mat = kind === 'tree' ? 'wood' : 'stone';
    if (nodes[kind][i] > S.t) { UI.toast(kind === 'tree' ? 'This tree is growing back.' : 'This rock is still rubble.'); return; }
    Mini.gather(kind, (good, gold) => {
      const n = 2 + good + gold + S.up.tools * (1 + Math.floor(good / 2)) + Premium.extra;
      give(mat, n, 1); nodes[kind][i] = S.t + 75;
      const apples = kind === 'tree' ? give('apple', 1 + Math.min(2, gold) + Premium.extra, 0.9) : 0;   // shaken loose as the tree comes down
      const [x, y] = (kind === 'tree' ? TREE_POS : ROCK_POS)[i];
      if (kind === 'tree') FX.burst('leaves', (x + 0.5) * TILE, (y - 0.6) * TILE, 26); else FX.burst('stones', (x + 0.5) * TILE, (y + 0.5) * TILE);
      UI.toast(`+${n} ${ITEMS[mat].i} ${ITEMS[mat].n}${apples ? `  +${apples} 🍎 Apple${apples > 1 ? 's' : ''}` : ''}`, 'good');
    });
  }
  function fish(water) {
    Mini.fishing(water, (kind, q) => {
      if (!kind) { UI.toast('The fish got away.', 'bad'); return; }
      if (give(kind, 1, q)) { S.stats.caught++; UI.toast(`${ITEMS[kind].i} Caught a ${ITEMS[kind].n.toLowerCase()}! Clean it in the kitchen.`, 'good'); }
      else UI.toast('No room in the fridge for another one of those.', 'bad');
    });
  }

  // ---- market ------------------------------------------------------------
  function market() {
    UI.open('Market stall', body => {
      const buy = (kind) => {
        const spec = ANIMALS[kind], full = herd(kind).length >= cap(kind);
        return el('div', { class: 'card' }, el('h3', {}, `${YARD[kind][4]} ${spec.n}`),
          el('div', { class: 'sub' }, `Grows in ${Math.round(spec.grow / 60 * 10) / 10} min when fed, then ${spec.product ? 'gives ' + spec.product : 'it is ready for the butcher: bacon, sausages and chops'}.`),
          el('div', { class: 'row' }, el('button', { class: 'go', 'data-guide': 'buy:' + kind, disabled: full || S.coins < spec.cost, onclick: () => { if (buyAnimal(kind)) { Sound.play('coin'); UI.refresh(); } } }, full ? 'No room' : `Buy ${spec.cost}🪙`)));
      };
      body.append(el('h3', { class: 'sec' }, 'Buy'), el('div', { class: 'grid' }, buy('chicken'), buy('cow'), buy('pig'),
        el('div', { class: 'card' }, el('h3', {}, `🥣 Animal feed ×${FEED.n}`), el('div', { class: 'sub' }, `You have ${count('feed')}. Wheat and corn work too.`),
          el('div', { class: 'row' }, el('button', { class: 'go', 'data-guide': 'buy:feed', disabled: S.coins < FEED.cost || count('feed') + FEED.n > fridgeCap(), onclick: () => { if (buyFeed()) { Sound.play('coin'); UI.refresh(); } } }, `Buy ${FEED.cost}🪙`)))));
      if (S.prestige) body.lastChild.append(el('div', { class: 'card' }, el('h3', {}, '🍚 Sushi rice ×6'), el('div', { class: 'sub' }, `You have ${count('rice')}. For sushi rolls.`),
        el('div', { class: 'row' }, el('button', { class: 'go', 'data-guide': 'buy:rice', disabled: S.coins < 20 || count('rice') + 6 > fridgeCap(), onclick: () => { if (spend(20)) { give('rice', 6, 1); Sound.play('coin'); UI.refresh(); } } }, 'Buy 20🪙'))));
      body.lastChild.append(Home.marketCard());
      const sellable = Object.keys(S.inv).filter(id => id !== 'feed');
      body.append(el('h3', { class: 'sec' }, 'Sell spare goods'));
      if (!sellable.length) body.append(el('p', {}, 'Nothing to sell yet. Cooked dishes earn far more than raw goods.'));
      body.append(el('div', { class: 'grid' }, sellable.map(id => {
        const sell = n => { const k = Math.min(n, count(id)); if (take(id, k)) { earn(ITEMS[id].sell * k); Sound.play('coin'); UI.refresh(); } };
        return el('div', { class: 'card' }, el('h3', {}, `${ITEMS[id].i} ${ITEMS[id].n} ×${count(id)}`), el('div', { class: 'sub' }, `${ITEMS[id].sell}🪙 each`),
          el('div', { class: 'row' }, el('button', { onclick: () => sell(1) }, 'Sell 1'), el('button', { onclick: () => sell(count(id)) }, 'Sell all')));
      })));
    }, { pause: true });
  }

  function tick(dt) {
    for (let i = 0; i < plotCount(); i++) {
      const p = S.plots[i];
      if ((S.up.sprinkler || S.rain) && p.crop) p.water = true;
      if (p.crop && p.g < 1) p.g = Math.min(1, p.g + dt * growRate(p) / CROPS[p.crop].grow);
    }
    for (const a of S.animals) {
      const spec = ANIMALS[a.kind];
      if (a.fed <= 0) continue;
      a.fed -= dt;
      if (a.age < 1) a.age = Math.min(1, a.age + dt / spec.grow);
      else if (spec.every && !a.ready) { a.timer += dt; if (a.timer >= spec.every) a.ready = true; }
    }
    for (let i = 0; i < S.up.hives; i++) S.hives[i] = Math.min(HONEY, (S.hives[i] || 0) + dt);
    // harvester machines
    const m = S.machine;
    if (S.up.harvester) {
      m.h = (m.h || 0) + dt;
      if (m.h >= 14 / S.up.harvester) {
        m.h = 0;
        for (let i = 0; i < plotCount(); i++) {
          const p = S.plots[i];
          if (p.crop && p.g >= 1 && harvest(i, 0.65)) { const crop = S.plots[i].last; if (S.coins >= CROPS[crop].seed) plant(i, crop); Game.float(plotPos(i), `🚜 ${ITEMS[crop].i}`); break; }
        }
      }
    }
    for (const [up, mat, key] of [['sawmill', 'wood', 's'], ['crusher', 'stone', 'c']]) {
      if (!S.up[up]) continue;
      m[key] = (m[key] || 0) + dt;
      if (m[key] >= 30 / S.up[up]) { m[key] = 0; give(mat, 2 * Premium.machines, 1); }
    }
  }

  return { nodes, tick, usePlot, plant, harvest, waterAll, yard, market, useNode, fish, feed, collect, herd, seedMenu, buyAnimal, buyFeed, toButcher, FEED, feedStock, hiveReady, takeHoney, useHive, HONEY };
})();
