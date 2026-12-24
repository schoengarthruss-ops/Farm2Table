'use strict';
// The end-of-day page: how it went, why anyone left hungry, and what to stock up on for tomorrow.
const DayEnd = (() => {
  const SERVINGS = 3;   // a dish counts as short when there is not enough for this many
  let pending = false;

  const names = ids => ids.map(id => ITEMS[id].n.toLowerCase()).join(', ');
  // where more of something comes from, in a few words
  function source(id) {
    const chop = Object.keys(CHOPS).find(k => CHOPS[k].out === id);
    if (chop) return count(chop) ? `chop your ${ITEMS[chop].n.toLowerCase()}` : `get more ${ITEMS[chop].n.toLowerCase()}`;
    if (CROPS[id]) return 'plant more';
    if (Object.values(FISH).some(f => f.out === id)) return 'catch and clean fish';
    if (Object.values(MEAT).some(m => m.parts[id])) return 'butcher an animal';
    if (PREPS[id]) return 'make more at the stove';
    return { egg: 'gather eggs', milk: 'milk the cows', goat_milk: 'milk the goats', honey: 'empty the hives', mushroom: 'pick in the cave' }[id] || 'get more';
  }
  // ingredients running low for what is on the menu, the special's first
  function shortList() {
    const menu = Restaurant.menuList(), special = S.today.special, out = new Map();
    for (const dish of [...menu].sort((a, b) => (b === special) - (a === special))) {
      for (const [id, n] of Object.entries(RECIPES[dish].need)) {
        if (count(id) >= n * SERVINGS) continue;
        if (!out.has(id)) out.set(id, { id, have: count(id), how: source(id), dish, special: dish === special });
      }
    }
    return [...out.values()].sort((a, b) => b.special - a.special || a.have - b.have).slice(0, 8);
  }

  // notes taken through the day
  const served = id => { (S.today.served || (S.today.served = {}))[id] = (S.today.served[id] || 0) + 1; };
  function lost(g) {
    const need = RECIPES[g.order].need, missing = S.pass.some(p => p.id === g.order) ? [] : Object.keys(need).filter(id => count(id) < need[id]);
    (S.today.lost || (S.today.lost = [])).push({ dish: g.order, why: missing.length ? `out of ${names(missing)}` : 'waited too long' });
  }

  // called at midnight with the day that is ending and what was paid and earned around it
  function record(day, extra) {
    if (!day.dishes && !day.lost?.length) return;   // nothing happened worth a page
    const best = Object.entries(day.served || {}).sort((a, b) => b[1] - a[1])[0];
    S.lastDay = { day: day.day, dishes: day.dishes, earned: Math.floor(day.earned), lost: day.lost || [], best: best || null, ...extra };
    pending = S.dayPage !== false;
  }
  // the page waits until nothing else is on screen
  function offer() {
    if (!pending || UI.current || Mini.live || Title.open) return;
    pending = false; show();
  }

  function show() {
    const d = S.lastDay; if (!d) return;
    UI.open(`Day ${d.day} summary`, body => {
      const line = (label, value) => el('div', { class: 'card' }, el('div', { class: 'sub' }, label), el('b', { class: 'big' }, value));
      body.append(el('div', { class: 'grid four' }, line('Dishes served', d.dishes), line('Coins earned', `${d.earned}🪙`), line('Wages paid', `${d.paid}🪙`), line('Guests lost', d.lost.length)));
      if (d.best && RECIPES[d.best[0]]) body.append(el('p', {}, `Best seller: ${RECIPES[d.best[0]].n}, ${d.best[1]}×.`));
      if (d.interest) body.append(el('p', {}, `Your savings earned ${d.interest}🪙.`));
      if (d.branches) body.append(el('p', {}, `Your old restaurants sent ${d.branches}🪙.`));
      if (d.lost.length) {
        const why = new Map();
        for (const l of d.lost) { const k = `${RECIPES[l.dish]?.n || l.dish}: ${l.why}`; why.set(k, (why.get(k) || 0) + 1); }
        body.append(el('h3', { class: 'sec' }, 'Who left hungry, and why'), ...[...why].map(([k, n]) => el('div', {}, `${n}× ${k}`)));
      }
      const special = S.today.special;
      body.append(el('h3', { class: 'sec' }, 'Tomorrow'),
        el('p', {}, `${RECIPES[special] ? `⭐ Special: ${RECIPES[special].n}. ` : ''}${S.rain ? '🌧️ Rain: your crops water themselves.' : '☀️ Fine weather.'}`));
      const low = shortList();
      body.append(el('h3', { class: 'sec' }, 'Running low'), low.length ? el('div', { class: 'row' }, low.map(s => el('span', { class: 'need' + (s.have ? '' : ' no') }, Dish.img(s.id, 'mini-dish'), `${ITEMS[s.id].n} ×${s.have}: ${s.how}`))) : el('p', {}, 'Your stores look good for everything on the menu.'));
      body.append(el('div', { class: 'row', style: 'margin-top:14px' },
        el('button', { class: 'go', id: 'day-ok', onclick: () => UI.close() }, 'Start the day'),
        el('button', { id: 'day-toggle', onclick: () => { S.dayPage = S.dayPage === false; save(); UI.refresh(); } }, S.dayPage === false ? 'Show this each day' : 'Stop showing this each day')));
    }, { pause: true });
  }

  return { served, lost, record, offer, show, shortList, get pending() { return pending; } };
})();
