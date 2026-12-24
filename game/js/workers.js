'use strict';
// Hired help. Each worker walks to where the job is, spends a moment on it, then looks for the next one.
const Workers = (() => {
  const bodies = {};   // role -> walker (not saved; rebuilt from S.staff)
  const skill = role => 0.5 + S.staff[role].level * 0.12;
  const pace = role => 1 + (S.staff[role].level - 1) * 0.35;
  const goStation = k => around(STATIONS[k]);
  const goPlot = i => { const p = plotPos(i); return [[p.x, p.y]]; };
  const PEN = { chicken: 'coop', cow: 'pasture', pig: 'sty', goat: 'goats' };

  // Each job: where to stand, how long it takes, and what happens at the end.
  const JOBS = {
    farmer() {
      for (let i = 0; i < plotCount(); i++) {
        const p = S.plots[i];
        if (p.crop && p.g >= 1 && count(p.crop) < fridgeCap()) return { to: goPlot(i), time: 2.5, say: '🧺', act: () => { const crop = p.crop; if (S.plots[i] === p && Farm.harvest(i, skill('farmer')) && S.coins >= CROPS[crop].seed) Farm.plant(i, crop); } };
        if (p.crop && !p.water) return { to: goPlot(i), time: 1.2, say: '💧', act: () => { p.water = true; } };
        // replant what was there; a plot that never had anything gets whatever the kitchen is shortest of
        const stocked = id => count(id) + (CHOPS[id] ? count(CHOPS[id].out) : 0);
        const grows = id => CROPS[id] && available(CROPS[id]);
        const seed = grows(S.staff.farmer.seed) ? S.staff.farmer.seed : grows(p.last) ? p.last : Object.keys(CROPS).filter(grows).sort((a, b) => stocked(a) - stocked(b))[0];
        if (!p.crop && S.coins >= CROPS[seed].seed) return { to: goPlot(i), time: 1.5, say: '🌱', act: () => { if (!S.plots[i].crop) Farm.plant(i, seed); } };
      }
    },
    rancher() {
      const hungry = S.animals.find(a => a.fed <= 30 && Farm.feedStock());
      if (hungry) return { to: goStation(PEN[hungry.kind]), time: 3, say: 'feed', act: () => Farm.feed(hungry) };
      const ready = S.animals.find(a => a.ready && count(ANIMALS[a.kind].product) < fridgeCap());
      if (ready) return { to: goStation(PEN[ready.kind]), time: ready.kind === 'cow' ? 5 : 2.5, say: ANIMALS[ready.kind].product, act: () => Farm.collect(ready, skill('rancher')) };
      const hive = HIVE_POS.findIndex((h, i) => Farm.hiveReady(i) && count('honey') < fridgeCap());
      if (hive >= 0) return { to: around({ x: HIVE_POS[hive][0], y: HIVE_POS[hive][1], w: 1, h: 1 }), time: 3, say: 'honey', act: () => { Farm.takeHoney(hive, skill('rancher')); } };
    },
    fisher() {
      if (Object.keys(FISH).reduce((n, k) => n + count(k), 0) >= 12) return null;
      // off to wherever the scarcest cut swims, with a little wandering so no water is forgotten
      const stock = f => count(f.out) + Object.keys(FISH).reduce((n, k) => n + (FISH[k].out === f.out ? count(k) * FISH[k].n : 0), 0);
      const reach = k => watersOf(k).filter(w => standing(STATIONS[WATERS[w].station]));
      const short = Object.keys(FISH).filter(k => FISH[k].rod <= S.up.rod && reach(k).length).map(k => [stock(FISH[k]) + Math.random() * 5, k]).sort((a, b) => a[0] - b[0])[0][1];
      const water = reach(short)[Math.floor(Math.random() * reach(short).length)];
      return { to: goStation(WATERS[water].station), time: 20, say: '🎣', act: () => { give(rollCatch(water), 1, skill('fisher')); } };
    },
    prep() {
      // keep a working stock of everything, scarcest first
      // whatever the menu needs whole (corn for buttered corn, carrots for juice) is not all chopped up
      const menu = Restaurant.menuList(), spare = id => count(id) > (menu.some(m => RECIPES[m].need[id]) ? 4 : 0);
      const want = Object.keys(CHOPS).filter(id => spare(id) && count(CHOPS[id].out) < Math.min(10, fridgeCap() - 1)).sort((a, b) => count(CHOPS[a].out) - count(CHOPS[b].out))[0];
      if (want) return { to: goStation('chop'), time: 5, say: '🔪', act: () => { if (take(want)) give(CHOPS[want].out, 2, skill('prep')); } };
    },
    butcher() {
      const meat = ['beef_side', 'pork_side', 'chicken_whole'].find(id => count(id) > 0);
      if (meat) return { to: goStation('butcher'), time: MEAT[meat].time, say: '🔪', act: () => {
        if (!take(meat)) return;
        for (const [id, n] of Object.entries(MEAT[meat].parts)) give(id, n, skill('butcher'));
      } };
      const fish = Object.keys(FISH).find(id => count(id) > 0 && count(FISH[id].out) < fridgeCap() - 2);
      if (fish) return { to: goStation('fish'), time: 7, say: '🐟', act: () => { if (take(fish)) give(FISH[fish].out, FISH[fish].n, skill('butcher')); } };
    },
    waiter() {
      const waiting = Restaurant.guests.filter(g => g.state === 'waiting').sort((a, b) => a.patience - b.patience);
      for (const g of waiting) {
        const k = S.pass.findIndex((p, i) => p.id === g.order && i !== Delivery.reserved());
        if (k < 0) continue;
        return { to: goStation('pass'), time: 0.6, say: '🍽️', act: () => {
          const i = S.pass.findIndex((p, i) => p.id === g.order && i !== Delivery.reserved());
          if (i < 0 || g.state !== 'waiting') return;
          const plate = S.pass.splice(i, 1)[0], [tx, ty] = TABLE_POS[g.table], w = bodies.waiter;
          w.holding = plate;
          w.job = { time: 0.5, say: 'd:' + plate.id, act: () => { w.holding = null; if (g.state === 'waiting') Restaurant.deliver(g, plate); else S.pass.push(plate); } };
          if (!sendTo(w, around({ x: tx, y: ty, w: 1, h: 1 }), () => { w.busy = w.job.time; })) { w.job.act(); w.job = null; }
          return true;   // the job carries on
        } };
      }
    },
    chef() {
      // finish anything that is done first
      const done = S.burners.findIndex(b => b && b.p >= 0.95 && b.p < Kitchen.burnAt());
      if (done >= 0) return { to: goStation('stove'), time: 0.8, say: '🍳', act: () => { const b = S.burners[done]; if (b && b.p >= 0.95) Kitchen.takeOff(done, skill('chef')); } };
      const burnt = S.burners.findIndex(b => b && b.p >= Kitchen.burnAt());
      if (burnt >= 0) return { to: goStation('stove'), time: 1, say: '🗑️', act: () => Kitchen.takeOff(burnt, 0) };
      // then cook for guests who have nothing on the way
      const held = Delivery.reserved(), onWay = [...S.pass.filter((p, i) => i !== held).map(p => p.id), ...S.burners.filter(b => b && !b.prep).map(b => b.id), ...Restaurant.carry.map(p => p.id)];
      for (const g of Restaurant.guests.filter(g => g.state === 'waiting' || g.state === 'coming')) {
        const k = onWay.indexOf(g.order);
        if (k >= 0) { onWay.splice(k, 1); continue; }
        const r = RECIPES[g.order];
        if (!hasAll(r.need)) continue;
        if (!r.cook) return { to: goStation('counter'), time: 4, say: 'd:' + g.order, act: () => Kitchen.assemble(g.order, true) };
        if (Kitchen.freeBurners() > 0) return { to: goStation('stove'), time: 2, say: 'd:' + g.order, act: () => Kitchen.startCooking(g.order, false) };
      }
      // stock up on buns and cheese if the menu calls for them
      for (const [id, p] of Object.entries(PREPS)) if (count(id) < 2 && hasAll(p.need) && Restaurant.menuList().some(m => RECIPES[m].need[id]) && !S.burners.some(b => b && b.id === id) && Kitchen.freeBurners() > 0)
        return { to: goStation('stove'), time: 2, say: id, act: () => Kitchen.startCooking(id, true) };
    },
    forager() {
      const spot = ([x, y]) => around({ x: Math.floor(x), y: Math.floor(y), w: 1, h: 1 });
      const m = Mountain.MUSHROOMS.findIndex((p, i) => Farm.shroomReady(i));
      if (m >= 0 && count('mushroom') < fridgeCap()) return { to: spot(Mountain.MUSHROOMS[m]), time: 3, say: 'mushroom', act: () => { if (Farm.shroomReady(m)) Farm.pickMushroom(m); } };
      const rock = ROCK_POS.findIndex((p, i) => !(Farm.nodes.rock[i] > S.t));
      if (rock >= 0) return { to: spot(ROCK_POS[rock]), time: 8, say: '⛏️', act: () => Farm.quarry(rock, S.staff.forager.level) };
    },
    // the whole meat trade, from chick and calf to the butcher's block, without spending your last coins
    stock() {
      const PURSE = 120, yard = a => goStation(PEN[a.kind]), food = Farm.feedStock();
      // pigs are only kept once you have shown you want them: one already in the pen, or pork on the menu
      const porky = Farm.herd('pig').length > 0 || Restaurant.menuList().some(m => ['bacon', 'sausage', 'pork_chop'].some(k => RECIPES[m].need[k]));
      const KINDS = ['chicken', 'cow', ...(porky ? ['pig'] : []), ...(inMountain() ? ['goat'] : [])];
      if (S.animals.length && food < 6 && S.coins >= Farm.FEED.cost + (food ? PURSE : 0) && count('feed') + Farm.FEED.n <= fridgeCap()) return { to: goStation('market'), time: 2, say: 'feed', act: () => { Farm.buyFeed(); } };
      const hungry = S.animals.find(a => a.fed <= 30);
      if (hungry && food) return { to: yard(hungry), time: 2, say: 'feed', act: () => { Farm.feed(hungry); } };
      for (const [kind, cuts, low, keep] of [['cow', ['steak', 'ribs', 'ground_beef'], 6, Math.min(cap('cow') - 1, 1)], ['chicken', ['chicken_breast', 'chicken_wings', 'drumsticks'], 6, 2], ['pig', ['bacon', 'sausage', 'pork_chop'], 4, 0]]) {
        const { meat, product } = ANIMALS[kind], grown = Farm.herd(kind).filter(a => a.age >= 1).sort((a, b) => a.ready - b.ready);
        const wanted = !count(meat) && Math.min(...cuts.map(count)) < low;
        // with room for a single cow, wait until there is milk put by before letting it go
        if (wanted && grown.length > keep && (keep || !product || count(product) >= 4)) return { to: yard(grown[0]), time: 3, say: meat, act: () => { Farm.toButcher(grown[0]); } };
      }
      // fill the empty places, smallest herd first
      const kind = KINDS.filter(k => Farm.herd(k).length < cap(k) && S.coins >= ANIMALS[k].cost + PURSE).sort((a, b) => Farm.herd(a).length / cap(a) - Farm.herd(b).length / cap(b))[0];
      if (kind) return { to: goStation('market'), time: 2.5, say: { cow: '🐄', chicken: '🐣', pig: '🐷', goat: '🐐' }[kind], act: () => { Farm.buyAnimal(kind); } };
    }
  };

  function tick(dt) {
    for (const role in S.staff) {
      let w = bodies[role];
      if (!w) w = bodies[role] = Object.assign(walker(...WORKER_HOME[role], 3), { job: null, busy: 0, idle: 0 });
      if (S.staff[role].unpaid) continue;
      w.speed = 2.6 * pace(role);
      walk(w, dt);
      if (w.path.length) continue;
      if (w.busy > 0) {
        w.busy -= dt * pace(role);
        if (w.busy <= 0 && w.job) { const job = w.job; const more = job.act(); if (more !== true) { w.job = null; } w.idle = 0.6; }
        continue;
      }
      if (w.idle > 0) { w.idle -= dt; continue; }
      const job = JOBS[role]();
      if (!job) { w.idle = 1.5; continue; }
      w.job = job;
      if (!sendTo(w, job.to, () => { w.busy = job.time; })) { w.job = null; w.idle = 2; }
    }
  }

  function payWages() {
    let paid = 0, missed = 0, fromBank = 0;
    for (const role in S.staff) {
      const h = S.staff[role], wage = STAFF[role].wage * h.level;
      fromBank += Bank.cover(wage);
      h.unpaid = !spend(wage);
      if (h.unpaid) missed++; else paid += wage;
    }
    return { paid, missed, fromBank };
  }

  function panel() {
    UI.open('Staff', body => {
      body.append(el('p', {}, 'Workers do the jobs for you, a bit less skilfully than you can by hand. Wages come out at the end of each day; train them for better, faster work.'));
      body.append(el('div', { class: 'grid' }, Object.entries(STAFF).map(([role, s]) => {
        const h = S.staff[role], town = !s.city || S.prestige > 0, open = town && available(s) && S.stats.dishes >= s.unlock;
        const train = h ? priced(s.hire * h.level) : 0;
        return el('div', { class: 'card' + (open || h ? '' : ' locked') },
          el('h3', {}, `${s.i} ${s.n}${h ? ' · level ' + h.level : ''}`),
          el('div', { class: 'sub' }, s.d),
          el('div', { class: 'sub' }, h ? (h.unpaid ? '⚠️ Unpaid: not working' : `Wage ${s.wage * h.level}🪙 a day`) : `Wage ${s.wage}🪙 a day`),
          h && role === 'farmer' && el('div', { class: 'sub' }, 'Plants: ', el('select', { onchange: e => { h.seed = e.target.value; save(); } },
            [['', 'what was there before'], ...Object.keys(CROPS).filter(id => available(CROPS[id])).map(id => [id, ITEMS[id].n.toLowerCase()])].map(([v, n]) => el('option', { value: v, selected: (h.seed || '') === v }, n)))),
          el('div', { class: 'row' }, h ? [
            h.unpaid && el('button', { class: 'go', disabled: S.coins < s.wage * h.level, onclick: () => { if (spend(s.wage * h.level)) { h.unpaid = false; UI.refresh(); } } }, `Pay ${s.wage * h.level}🪙`),
            h.level < 3 && el('button', { disabled: S.coins < train, onclick: () => { if (spend(train)) { h.level++; Sound.play('good'); UI.refresh(); } } }, `Train ${train}🪙`),
            el('button', { class: 'warn', onclick: () => { delete S.staff[role]; delete bodies[role]; UI.refresh(); } }, 'Let go')
          ] : open
            ? el('button', { class: 'go', 'data-guide': 'hire:' + role, disabled: S.coins < priced(s.hire), onclick: () => { if (spend(priced(s.hire))) { S.staff[role] = { level: 1, unpaid: false }; Sound.play('good'); UI.toast(`${s.i} ${s.n} hired!`, 'good'); UI.refresh(); } } }, `Hire ${priced(s.hire)}🪙`)
            : el('span', {}, !available(s) ? '🔒 Mountain lodge only' : town ? `🔒 Serve ${s.unlock} dishes` : '🔒 City restaurants only')));
      })));
    }, { pause: true });
  }

  const reset = () => { for (const k in bodies) delete bodies[k]; };
  // set the staff aside, mid-job and all, and bring them back
  const hold = () => { const h = { ...bodies }; reset(); return h; };
  const resume = h => { reset(); Object.assign(bodies, h); };

  return { bodies, tick, payWages, panel, reset, hold, resume };
})();
