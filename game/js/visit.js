'use strict';
// A look round a restaurant you moved on from. It runs on a throwaway copy of your game: guests and staff carry on
// there, but nothing from the visit is saved or counted, and your own restaurant waits exactly as you left it.
const Visit = (() => {
  let kept = null, at = -1;   // what to put back, and which old place you are in

  // the old place as it was on the day you left: everything built, everyone hired, the fridge filled
  function recreate(real, i) {
    const b = real.branches[i], copy = JSON.parse(JSON.stringify(real)), up = x => !x.mountain || b.area === 'mountain';
    Object.assign(copy, { area: b.area, prestige: i, rating: b.rating, open: true, guideOff: true, coins: 5000, sinceVip: -1e9, milestones: copy.milestones + 1000, pass: [], burners: [], hives: [], rested: 0, soaked: 0 });
    for (const [id, u] of Object.entries(UPGRADES)) copy.up[id] = up(u) ? u.costs.length : 0;
    copy.staff = {};
    for (const [role, s] of Object.entries(STAFF)) if ((!s.city || i > 0) && up(s)) copy.staff[role] = { level: 2, unpaid: false };
    const crops = Object.keys(CROPS).filter(id => up(CROPS[id]));
    copy.plots = Array.from({ length: MAX_PLOTS }, (_, k) => ({ crop: crops[k % crops.length], g: (k * 7 % 11) / 10, water: true, last: crops[k % crops.length] }));
    copy.inv = Object.fromEntries(Object.keys(ITEMS).map(id => [id, { n: FISH[id] ? 0 : 8, q: 0.9 }]));
    copy.menu = Object.fromEntries(Object.keys(RECIPES).map(id => [id, true]));
    return copy;
  }

  function banner() {
    const place = Prestige.places()[at];
    $('visit').replaceChildren(el('div', {}, el('b', {}, `${place.icon} Visiting your ${place.name.toLowerCase()}`), el('small', {}, `It pays you ${place.daily}🪙 a day. Your own restaurant is paused until you head back.`)),
      el('button', { class: 'go', id: 'visit-home', onclick: leave }, '⬅ Head back'));
    $('visit').hidden = false;
  }

  function go(i) {
    if (!(kept ? kept.S : S).branches?.[i]) return;
    UI.close();
    if (!kept) kept = { S, chef: { ...Game.chef }, restaurant: Restaurant.hold(), workers: Workers.hold(), delivery: Delivery.hold(), nodes: Farm.hold() };
    else { Restaurant.reset(); Workers.reset(); Farm.hold(); }   // straight on from one old place to another
    at = i; visiting = true; UI.mute(true);
    S = recreate(kept.S, i);
    for (const [kind, spec] of Object.entries(ANIMALS)) if (available(spec)) for (let n = 0; n < cap(kind); n++) S.animals.push({ kind, age: 1, fed: 120, timer: n * 9, ready: false });
    buildMap(); Game.home(); Art.paintGround(); Restaurant.bustle();
    document.body.classList.add('visiting');
    banner();
  }

  function leave() {
    if (!kept) return;
    UI.close();
    S = kept.S; visiting = false; UI.mute(false);
    Restaurant.resume(kept.restaurant); Workers.resume(kept.workers); Delivery.resume(kept.delivery); Farm.resume(kept.nodes);
    buildMap(); Art.paintGround(); Game.home(); Object.assign(Game.chef, kept.chef, { path: [], then: null });
    kept = null; at = -1;
    document.body.classList.remove('visiting'); $('visit').hidden = true;
    Game.hud();
  }

  // the buttons for the Map and Upgrades windows
  const buttons = () => Prestige.places().map((p, i) => el('button', { 'data-visit': i, disabled: i === at, onclick: () => go(i) }, `${p.icon} Visit ${p.name.toLowerCase()} · ${p.daily}🪙 a day`));

  return { go, leave, buttons, get on() { return !!kept; } };
})();
