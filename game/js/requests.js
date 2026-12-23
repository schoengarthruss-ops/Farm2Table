'use strict';
// The request board: three open jobs at a time, with no time limit. Finishing one pays at once and pins up another.
const Requests = (() => {
  const SLOTS = 3, FROM = 8, TROPHY_EVERY = 5;   // jobs open at once, dishes served before the first, jobs per trophy
  const TROPHIES = ['rosette', 'gnome', 'ladle'];

  const FISHY = ['fish_fillet', 'salmon_fillet', 'bass_fillet', 'tuna_steak', 'crab_meat', 'char_fillet', 'eel_fillet', 'crayfish_tail'];
  const MEATY = ['chicken_breast', 'chicken_wings', 'drumsticks', 'bacon', 'sausage', 'pork_chop', 'steak', 'ribs', 'ground_beef'];
  const SWEET = ['pancakes', 'shake', 'smoothie', 'pie', 'sundae', 'cake', 'apple_pie', 'pumpkin_pie', 'honey_cake', 'cheesecake', 'grape_tart', 'mabel_toast', 'carmen_churros', 'juniper_crumble'];
  const DRINKS = ['juice', 'shake', 'smoothie', 'cider', 'grape_juice'];
  const uses = (r, list) => Object.keys(r.need).some(i => list.includes(i));
  // kinds of dish a job can ask for: [what it is called, does this dish count]
  const KINDS = {
    fish: ['fish dishes', (id, r) => uses(r, FISHY)],
    meat: ['meat dishes', (id, r) => uses(r, MEATY)],
    veg: ['dishes without meat or fish', (id, r) => !uses(r, FISHY) && !uses(r, MEATY)],
    sweet: ['sweet dishes', id => SWEET.includes(id)],
    drink: ['drinks', id => DRINKS.includes(id)],
    stove: ['dishes off the stove', (id, r) => r.cook > 0],
    cold: ['cold dishes', (id, r) => !r.cook]
  };

  const active = () => S.stats.dishes >= FROM;
  const unlocked = () => Object.keys(RECIPES).filter(Kitchen.unlocked);
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const between = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pay = coins => Math.round(coins * Prestige.pay() / 10) * 10;
  const average = ids => ids.reduce((n, id) => n + RECIPES[id].price, 0) / ids.length;

  // one way of making a job of each type, or null if there is nothing of that type to ask for yet
  const MAKE = {
    kind() {
      const ids = unlocked(), open = Object.keys(KINDS).filter(k => ids.some(id => KINDS[k][1](id, RECIPES[id])));
      if (!open.length) return null;
      const k = pick(open), need = between(3, 6);
      return { k, need, coins: pay(average(ids.filter(id => KINDS[k][1](id, RECIPES[id]))) * need * 0.6) };
    },
    dish() {
      const ids = unlocked(); if (!ids.length) return null;
      const k = pick(ids), need = between(2, 4);
      return { k, need, coins: pay(RECIPES[k].price * need * 0.8) };
    },
    catch() {
      const all = [...new Set(Object.keys(WATERS).flatMap(w => catchAt(w).map(([k]) => k)))];
      if (!all.length) return null;
      const k = pick(all), need = between(2, 4);
      return { k, need, coins: pay(30 + ITEMS[k].sell * need * 2) };
    },
    harvest() {
      const ids = Object.keys(CROPS).filter(id => available(CROPS[id]));
      const k = pick(ids), need = CROPS[k].yield * between(2, 3);
      return { k, need, coins: pay(30 + ITEMS[k].sell * need * 1.5) };
    },
    chop() { const need = between(3, 5); return { need, coins: pay(need * 18), stone: need * 3 }; },
    mine() { const need = between(3, 5); return { need, coins: pay(need * 18), wood: need * 3 }; },
    butcher() { const need = between(1, 2); return { need, coins: pay(need * 110) }; },
    five() { const need = between(2, 4); return { need, coins: pay(need * 60), wood: 4, stone: 4 }; },
    deliver() { if (!S.prestige) return null; const need = between(1, 3); return { need, coins: pay(need * 140) }; },
    regular() { if (!Regulars.anyOpen()) return null; const need = between(1, 3); return { need, coins: pay(need * 80), wood: need * 3 }; }
  };

  function make(taken) {
    const types = Object.keys(MAKE).filter(t => !taken.includes(t));
    while (types.length) {
      const t = types.splice(Math.floor(Math.random() * types.length), 1)[0], job = MAKE[t]();
      if (job) return { t, have: 0, wood: 0, stone: 0, ...job };
    }
    return null;
  }
  // keep the board full
  function ensure() {
    if (!active()) return [];
    const board = S.board || (S.board = { jobs: [], done: 0, swapped: 0 });
    while (board.jobs.length < SLOTS) {
      const job = make(board.jobs.map(j => j.t));
      if (!job) break;
      board.jobs.push(job);
    }
    return board.jobs;
  }

  const lower = id => ITEMS[id].n.toLowerCase();
  function text(j) {
    const s = j.need === 1 ? '' : 's';
    switch (j.t) {
      case 'kind': return `Serve ${j.need} ${KINDS[j.k][0]}`;
      case 'dish': return `Serve ${RECIPES[j.k].n} × ${j.need}`;
      case 'catch': return `Catch ${lower(j.k)} × ${j.need} yourself`;
      case 'harvest': return `Harvest ${lower(j.k)} × ${j.need} yourself`;
      case 'chop': return `Fell ${j.need} trees`;
      case 'mine': return `Break ${j.need} rocks`;
      case 'butcher': return `Butcher ${j.need} animal${s} yourself`;
      case 'five': return `Earn ${j.need} five-star reviews`;
      case 'deliver': return `Deliver ${j.need} order${s}`;
      default: return `Serve your regulars ${j.need} time${s}`;
    }
  }
  const rewardText = j => `${j.coins}🪙${j.wood ? ` ${j.wood}🪵` : ''}${j.stone ? ` ${j.stone}🪨` : ''}`;

  function finish(j) {
    const board = S.board;
    board.jobs.splice(board.jobs.indexOf(j), 1); board.done++;
    earn(j.coins); if (j.wood) give('wood', j.wood, 1); if (j.stone) give('stone', j.stone, 1);
    UI.toast(`📌 Request done: ${text(j)}. ${rewardText(j)}`, 'vip'); Sound.play('fanfare');
    const prize = board.done % TROPHY_EVERY === 0 && TROPHIES.find(id => !Home.owns(id));
    if (prize) { Home.award(prize); UI.toast(`🏅 ${TROPHY_EVERY} requests done! The ${Home.FURN[prize].n.toLowerCase()} is waiting in your house storage.`, 'vip'); }
    ensure();
  }
  // something happened that a job might be counting: type, which one, how many
  function note(type, key, n = 1) {
    if (!S.board || !n) return;
    for (const j of [...S.board.jobs]) {
      const hit = type === 'served' ? (j.t === 'dish' && j.k === key) || (j.t === 'kind' && KINDS[j.k][1](key, RECIPES[key])) : j.t === type && (j.k === undefined || j.k === key);
      if (!hit) continue;
      j.have = Math.min(j.need, j.have + n);
      if (j.have >= j.need) finish(j);
    }
  }

  const canSwap = () => S.board && S.board.swapped !== S.today.day;
  function swap(j) {
    if (!canSwap()) return;
    const at = S.board.jobs.indexOf(j), others = S.board.jobs.map(o => o.t), fresh = make(others);
    if (at < 0 || !fresh) return;
    S.board.jobs[at] = fresh; S.board.swapped = S.today.day;
  }

  // the cards on the Requests page of the book
  function page(body) {
    if (!active()) { body.append(el('p', {}, `Requests start once you have served ${FROM} dishes (${S.stats.dishes}/${FROM}).`)); return; }
    const jobs = ensure(), left = TROPHIES.filter(id => !Home.owns(id)).length;
    body.append(el('p', {}, 'No time limits. A finished request pays at once and another takes its place. You may swap one a day.'),
      el('div', { class: 'grid' }, jobs.map(j => el('div', { class: 'card' },
        el('h3', {}, `📌 ${text(j)}`),
        el('div', { class: 'progress' }, el('i', { style: `width:${j.have / j.need * 100}%` })),
        el('div', { class: 'sub' }, `${j.have} of ${j.need} · pays ${rewardText(j)}`),
        el('div', { class: 'row' }, el('button', { disabled: !canSwap(), 'data-swap': j.t, onclick: () => { swap(j); UI.refresh(); } }, canSwap() ? 'Swap' : 'Swapped today'))))),
      el('p', { class: 'sub' }, `Requests finished here: ${S.board.done}.${left ? ` Every ${TROPHY_EVERY}th brings a trophy for your house.` : ''}`));
  }

  return { active, ensure, note, text, rewardText, swap, canSwap, page, KINDS, TROPHIES };
})();
