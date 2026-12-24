'use strict';
// Prestige: once every upgrade is maxed and every worker hired, move on and start again: from the farm to the city,
// from the city to the mountain, and from then on from one mountain lodge to the next.
const Prestige = (() => {
  const BONUS = 0.5, PURSE = 500;
  // what a new restaurant inherits; everything else starts over
  const KEPT = ['t', 'stats', 'today', 'seen', 'vips', 'sinceVip', 'milestones', 'room', 'look', 'owned', 'guideOff', 'mastery', 'home', 'pet', 'petDay', 'rested', 'regulars', 'book', 'dayPage', 'boardHidden'];
  // what each place you moved on from still pays a day at five stars, after its own wages
  const TAKINGS = { farm: 300, city: 450, mountain: 600 };
  const PLACE = { farm: ['🚜', 'Farm restaurant'], city: ['🏙️', 'City restaurant'], mountain: ['⛰️', 'Mountain lodge'] };
  const takings = b => Math.round(TAKINGS[b.area] * b.rating / 50) * 10;
  const places = () => (S.branches || []).map((b, i, all) => {
    const same = all.filter(o => o.area === b.area);
    return { icon: PLACE[b.area][0], name: PLACE[b.area][1] + (same.length > 1 ? ` ${same.indexOf(b) + 1}` : ''), daily: takings(b) };
  });
  const daily = () => places().reduce((n, p) => n + p.daily, 0);
  // not earn(): like bank interest, it does not count towards the leaderboard
  function collect() { const coins = daily(); S.coins += coins; return coins; }
  const dearer = area => Math.round((AREA_PRICE[area] - 1) * 100);

  const pay = () => 1 + BONUS * S.prestige;
  // `need` is how far an upgrade must go before you can move; the later additions are optional
  const needed = u => u.need ?? u.costs.length;
  // things only the mountain has must not hold back a move from anywhere else
  const here = x => !x.mountain || S.area === 'mountain';
  function progress() {
    const ups = Object.entries(UPGRADES).filter(([, u]) => here(u)), roles = Object.keys(STAFF).filter(r => (!STAFF[r].city || S.prestige) && here(STAFF[r]));
    return {
      up: ups.reduce((n, [id, u]) => n + Math.min(S.up[id], needed(u)), 0), upMax: ups.reduce((n, [, u]) => n + needed(u), 0),
      staff: roles.filter(r => S.staff[r]).length, staffMax: roles.length
    };
  }
  const ready = () => { const p = progress(); return p.up >= p.upMax && p.staff >= p.staffMax; };

  // where the next move goes, and how to say so
  const NEXT = {
    farm: { to: 'city', icon: '🏙️', title: 'Prestige: move to the city', button: 'Move to the city…', ask: 'Move to the city?', start: 'start a new restaurant in the city', opens: 'Your new restaurant opens in the city' },
    city: { to: 'mountain', icon: '⛰️', title: 'Prestige: move to the mountain', button: 'Move to the mountain…', ask: 'Move to the mountain?', start: 'open a lodge in the mountains', opens: 'Your new lodge opens in the mountains' },
    mountain: { to: 'mountain', icon: '⛰️', title: 'Move to another mountain lodge', button: 'Move to a new lodge…', ask: 'Move to a new lodge?', start: 'start again at a new lodge', opens: 'Your new lodge opens further up the valley' }
  };

  // the section at the top of the Upgrades window
  function card() {
    const p = progress(), can = ready(), done = (p.up + p.staff) / (p.upMax + p.staffMax), next = NEXT[S.area];
    return el('div', { class: 'card city' },
      el('h3', {}, `${next.icon} ${next.title}${S.prestige ? ` (you have moved ${S.prestige}×)` : ''}`),
      el('div', { class: 'sub' }, `Max every upgrade (${S.area === 'mountain' ? 'pig pen, goat pen, crystal upgrades' : 'pig pen'}, beehives and plots past 24 can wait) and hire every worker, then ${next.start}. Guests there pay ${Math.round((pay() + BONUS - 1) * 100)}% more than on the farm.`),
      el('div', { class: 'progress' }, el('i', { style: `width:${done * 100}%` })),
      el('div', { class: 'sub' }, `Upgrades ${p.up} of ${p.upMax} · Workers hired ${p.staff} of ${p.staffMax}`),
      el('div', { class: 'sub' }, `The restaurant you leave keeps paying you every day, more for a better star rating. Upgrades and workers ${dearer(next.to) === dearer(S.area) ? 'cost the same there' : `cost ${dearer(next.to)}% more than farm prices there`}.`),
      el('div', { class: 'row' }, el('button', { class: 'go', disabled: !can, onclick: confirm }, can ? next.button : '🔒 Not ready yet')),
      places().length > 0 && el('div', { class: 'sub' }, el('b', {}, `Your old restaurants pay you ${daily()}🪙 a day.`)),
      places().length > 0 && el('div', { class: 'row' }, Visit.buttons()));
  }

  function confirm() {
    if (!ready()) return;
    const next = NEXT[S.area];
    UI.open(next.ask, body => {
      body.append(
        el('p', {}, `${next.opens}, where every dish pays ${Math.round(BONUS * 100)}% more than it does now${S.area === 'farm' ? ' and guests arrive sooner' : ''}.`),
        el('h3', { class: 'sec' }, 'Stays open'),
        el('p', {}, `The restaurant you are leaving pays you ${takings({ area: S.area, rating: S.rating })}🪙 a day at its ${S.rating.toFixed(1)} stars, and you can visit it from the Map. Upgrades and workers at the new place cost ${dearer(next.to)}% more than farm prices.`),
        el('h3', { class: 'sec' }, 'Starts over'),
        el('p', {}, `Coins (you begin with ${PURSE}), your bank savings and shares, wood, stone and ingredients, upgrades, workers, crops and animals, your menu and your star rating.`),
        el('h3', { class: 'sec' }, 'Comes with you'),
        el('p', {}, 'Unlocked recipes and their mastery, your regulars and collection, your chef and everything you bought to style them, your house, furniture and pet, your restaurant’s look, milestones, and your leaderboard totals.'),
        el('p', {}, el('b', {}, 'There is no moving back.')),
        el('div', { class: 'row' }, el('button', { class: 'go', id: 'city-go', onclick: move }, `${next.icon} Move now`), el('button', { onclick: () => UI.close() }, 'Stay for now')));
    }, { pause: true });
  }

  function move() {
    if (!ready()) return;
    UI.close();
    const next = freshState(), to = NEXT[S.area].to;
    for (const k of KEPT) if (S[k] !== undefined) next[k] = S[k];
    next.prestige = S.prestige + 1;
    next.area = to;
    next.coins = PURSE;
    next.branches = [...(S.branches || []), { area: S.area, rating: S.rating }];
    next.seen.branchNews = true;
    delete next.seen.cityReady;
    S = next;
    Restaurant.reset(); Workers.reset(); Farm.nodes.tree.length = 0; Farm.nodes.rock.length = 0; Farm.nodes.shroom.length = 0;
    Delivery.reset(); buildMap(); Game.home(); Art.paintGround(); Game.hud(); save(); Net.sync();
    Sound.play('fanfare');
    const extra = Math.round((pay() - 1) * 100);
    UI.toast(`🏘️ Your old restaurant stays open and pays you ${takings(S.branches.at(-1))}🪙 a day. Visit it from the Map.`, 'vip');
    if (to === 'city') {
      UI.toast(`🏙️ Welcome to the city! Dishes now pay ${extra}% extra.`, 'vip');
      UI.toast('🍕 New here: pizza, sushi, noodles and cheesecake on your Menu page, and delivery orders while you are open.', 'vip');
      UI.toast('🐮 City restaurants can hire a stock keeper, who runs your livestock for you.', 'vip');
    } else {
      UI.toast(`⛰️ Welcome to the mountain! Dishes now pay ${extra}% extra.`, 'vip');
      UI.toast('🚡 Take the stairs or the cable car between your lodge, your fields and your house. Stone is in the cave.', 'vip');
    }
  }

  return { pay, progress, ready, card, confirm, move, places, daily, collect };
})();
