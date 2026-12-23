'use strict';
// Hired help. Each worker walks to where the job is, spends a moment on it, then looks for the next one.
const Workers = (() => {
  const bodies = {};   // role -> walker (not saved; rebuilt from S.staff)
  const HOME = { farmer: [8, 11], rancher: [18, 11], fisher: [30, 12], prep: [17, 16], butcher: [16, 23], waiter: [22, 18], chef: [18, 24] };
  const skill = role => 0.5 + S.staff[role].level * 0.12;
  const pace = role => 1 + (S.staff[role].level - 1) * 0.35;
  const goStation = k => around(STATIONS[k]);
  const goPlot = i => { const p = plotPos(i); return [[p.x, p.y]]; };

  // Each job: where to stand, how long it takes, and what happens at the end.
  const JOBS = {
    farmer() {
      for (let i = 0; i < plotCount(); i++) {
        const p = S.plots[i];
        if (p.crop && p.g >= 1 && count(p.crop) < fridgeCap()) return { to: goPlot(i), time: 2.5, say: '🧺', act: () => { const crop = p.crop; if (S.plots[i] === p && Farm.harvest(i, skill('farmer')) && S.coins >= CROPS[crop].seed) Farm.plant(i, crop); } };
        if (p.crop && !p.water) return { to: goPlot(i), time: 1.2, say: '💧', act: () => { p.water = true; } };
        // replant what was there; a plot that never had anything gets whatever the kitchen is shortest of
        const seed = p.last || Object.keys(CROPS).sort((a, b) => count(a) + count(CHOPS[a].out) - count(b) - count(CHOPS[b].out))[0];
        if (!p.crop && S.coins >= CROPS[seed].seed) return { to: goPlot(i), time: 1.5, say: '🌱', act: () => { if (!S.plots[i].crop) Farm.plant(i, seed); } };
      }
    },
    rancher() {
      const hungry = S.animals.find(a => a.fed <= 30 && (count('feed') || count('wheat')));
      if (hungry) return { to: goStation(hungry.kind === 'cow' ? 'pasture' : 'coop'), time: 3, say: '🌽', act: () => Farm.feed(hungry) };
      const ready = S.animals.find(a => a.ready && count(ANIMALS[a.kind].product) < fridgeCap());
      if (ready) return { to: goStation(ready.kind === 'cow' ? 'pasture' : 'coop'), time: ready.kind === 'cow' ? 5 : 2.5, say: ANIMALS[ready.kind].product, act: () => Farm.collect(ready, skill('rancher')) };
    },
    fisher() {
      if (count('sardine') + count('trout') + count('salmon') + count('tuna') >= 12) return null;
      return { to: goStation('dock'), time: 20, say: '🎣', act: () => {
        const pool = Object.entries(FISH).filter(([, f]) => f.rod <= S.up.rod);
        let roll = Math.random() * pool.reduce((s, [, f]) => s + f.weight, 0);
        for (const [k, f] of pool) { roll -= f.weight; if (roll <= 0) { give(k, 1, skill('fisher')); break; } }
      } };
    },
    prep() {
      // keep a working stock of everything, scarcest first
      const want = Object.keys(CHOPS).filter(id => count(id) > 0 && count(CHOPS[id].out) < Math.min(10, fridgeCap() - 1)).sort((a, b) => count(CHOPS[a].out) - count(CHOPS[b].out))[0];
      if (want) return { to: goStation('chop'), time: 5, say: '🔪', act: () => { if (take(want)) give(CHOPS[want].out, 2, skill('prep')); } };
    },
    butcher() {
      const meat = ['beef_side', 'chicken_whole'].find(id => count(id) > 0);
      if (meat) return { to: goStation('butcher'), time: meat === 'beef_side' ? 16 : 10, say: '🔪', act: () => {
        if (!take(meat)) return;
        const parts = meat === 'beef_side' ? { steak: 4, ribs: 3, ground_beef: 4 } : { chicken_breast: 2, chicken_wings: 2, drumsticks: 2 };
        for (const [id, n] of Object.entries(parts)) give(id, n, skill('butcher'));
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
    }
  };

  function tick(dt) {
    for (const role in S.staff) {
      let w = bodies[role];
      if (!w) w = bodies[role] = Object.assign(walker(...HOME[role], 3), { job: null, busy: 0, idle: 0 });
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
        const h = S.staff[role], open = S.stats.dishes >= s.unlock;
        const train = h ? s.hire * h.level : 0;
        return el('div', { class: 'card' + (open || h ? '' : ' locked') },
          el('h3', {}, `${s.i} ${s.n}${h ? ' · level ' + h.level : ''}`),
          el('div', { class: 'sub' }, s.d),
          el('div', { class: 'sub' }, h ? (h.unpaid ? '⚠️ Unpaid: not working' : `Wage ${s.wage * h.level}🪙 a day`) : `Wage ${s.wage}🪙 a day`),
          el('div', { class: 'row' }, h ? [
            h.unpaid && el('button', { class: 'go', disabled: S.coins < s.wage * h.level, onclick: () => { if (spend(s.wage * h.level)) { h.unpaid = false; UI.refresh(); } } }, `Pay ${s.wage * h.level}🪙`),
            h.level < 3 && el('button', { disabled: S.coins < train, onclick: () => { if (spend(train)) { h.level++; Sound.play('good'); UI.refresh(); } } }, `Train ${train}🪙`),
            el('button', { class: 'warn', onclick: () => { delete S.staff[role]; delete bodies[role]; UI.refresh(); } }, 'Let go')
          ] : open
            ? el('button', { class: 'go', 'data-guide': 'hire:' + role, disabled: S.coins < s.hire, onclick: () => { if (spend(s.hire)) { S.staff[role] = { level: 1, unpaid: false }; Sound.play('good'); UI.toast(`${s.i} ${s.n} hired!`, 'good'); UI.refresh(); } } }, `Hire ${s.hire}🪙`)
            : el('span', {}, `🔒 Serve ${s.unlock} dishes`)));
      })));
    }, { pause: true });
  }

  return { bodies, tick, payWages, panel, reset() { for (const k in bodies) delete bodies[k]; } };
})();
