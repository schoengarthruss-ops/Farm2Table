'use strict';
// Prestige: once every upgrade is maxed and every worker hired, move to a restaurant in the city and start again.
const Prestige = (() => {
  const BONUS = 0.5, PURSE = 500;
  // what a new restaurant inherits; everything else starts over
  const KEPT = ['t', 'stats', 'today', 'seen', 'vips', 'sinceVip', 'milestones', 'room', 'look', 'owned', 'guideOff', 'mastery', 'home', 'pet', 'petDay', 'rested'];

  const pay = () => 1 + BONUS * S.prestige;
  // `need` is how far an upgrade must go before you can move; the later additions are optional
  const needed = u => u.need ?? u.costs.length;
  function progress() {
    const ups = Object.entries(UPGRADES), roles = Object.keys(STAFF).filter(r => !STAFF[r].city || S.prestige);
    return {
      up: ups.reduce((n, [id, u]) => n + Math.min(S.up[id], needed(u)), 0), upMax: ups.reduce((n, [, u]) => n + needed(u), 0),
      staff: roles.filter(r => S.staff[r]).length, staffMax: roles.length
    };
  }
  const ready = () => { const p = progress(); return p.up >= p.upMax && p.staff >= p.staffMax; };

  // the section at the top of the Upgrades window
  function card() {
    const p = progress(), can = ready(), done = (p.up + p.staff) / (p.upMax + p.staffMax);
    return el('div', { class: 'card city' },
      el('h3', {}, S.prestige ? `🏙️ Move to another city restaurant (you have moved ${S.prestige}×)` : '🏙️ Prestige: move to the city'),
      el('div', { class: 'sub' }, `Max every upgrade (pig pen, beehives and plots past 24 can wait) and hire every worker, then start a new restaurant in the city. Guests there pay ${Math.round((pay() + BONUS - 1) * 100)}% more than on the farm.`),
      el('div', { class: 'progress' }, el('i', { style: `width:${done * 100}%` })),
      el('div', { class: 'sub' }, `Upgrades ${p.up} of ${p.upMax} · Workers hired ${p.staff} of ${p.staffMax}`),
      el('div', { class: 'row' }, el('button', { class: 'go', disabled: !can, onclick: confirm }, can ? 'Move to the city…' : '🔒 Not ready yet')));
  }

  function confirm() {
    if (!ready()) return;
    UI.open('Move to the city?', body => {
      body.append(
        el('p', {}, `Your new restaurant opens in the city, where every dish pays ${Math.round(BONUS * 100)}% more than it does now and guests arrive sooner.`),
        el('h3', { class: 'sec' }, 'Starts over'),
        el('p', {}, `Coins (you begin with ${PURSE}), your bank savings and shares, wood, stone and ingredients, upgrades, workers, crops and animals, your menu and your star rating.`),
        el('h3', { class: 'sec' }, 'Comes with you'),
        el('p', {}, 'Unlocked recipes and their mastery, your chef and everything you bought to style them, your house, furniture and pet, your restaurant’s look, milestones, and your leaderboard totals.'),
        el('p', {}, el('b', {}, 'There is no moving back.')),
        el('div', { class: 'row' }, el('button', { class: 'go', id: 'city-go', onclick: move }, '🏙️ Move now'), el('button', { onclick: () => UI.close() }, 'Stay for now')));
    }, { pause: true });
  }

  function move() {
    if (!ready()) return;
    UI.close();
    const next = freshState();
    for (const k of KEPT) if (S[k] !== undefined) next[k] = S[k];
    next.prestige = S.prestige + 1;
    next.area = 'city';
    next.coins = PURSE;
    delete next.seen.cityReady;
    S = next;
    Restaurant.reset(); Workers.reset(); Farm.nodes.tree.length = 0; Farm.nodes.rock.length = 0;
    Delivery.reset(); buildMap(); Game.home(); Art.paintGround(); Game.hud(); save(); Net.sync();
    Sound.play('fanfare');
    UI.toast(`🏙️ Welcome to the city! Dishes now pay ${Math.round((pay() - 1) * 100)}% extra.`, 'vip');
    UI.toast('🍕 New here: pizza, sushi, noodles and cheesecake on your Menu page, and delivery orders while you are open.', 'vip');
    if (S.prestige === 1) UI.toast('🐮 City restaurants can hire a stock keeper, who runs your livestock for you.', 'vip');
  }

  return { pay, progress, ready, card, confirm, move };
})();
