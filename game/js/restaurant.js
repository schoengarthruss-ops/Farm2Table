'use strict';
// Guests, orders, serving and the star rating.
const Restaurant = (() => {
  const guests = [], carry = [];
  let nextGuest = 4, gid = 0, rush = 0;   // rush: seconds of extra custom after a good write-up
  const NAMES = ['Ava', 'Ben', 'Cleo', 'Dev', 'Eli', 'Fern', 'Gus', 'Hana', 'Ivy', 'Jo', 'Kai', 'Lou', 'Mina', 'Nico', 'Omar', 'Pia', 'Quinn', 'Rosa', 'Sol', 'Tess'];
  const SHIRTS = ['#c4492f', '#3b82b8', '#4d8f3a', '#7a55a8', '#d98a1f', '#2f8f8a', '#b0507a', '#555d6b'];
  const SKINS = ['#f6cfa8', '#e8b184', '#c68b5e', '#9b6a44', '#6f4a31'];

  const menuList = () => Object.keys(RECIPES).filter(id => S.menu[id] && Kitchen.unlocked(id));

  function toggle() {
    if (!S.open && !menuList().length) { UI.toast('Put at least one dish on your menu first.', 'bad'); return; }
    S.open = !S.open; S.seen.open = S.seen.open || S.open;
    nextGuest = 3;
    UI.toast(S.open ? '🔔 The restaurant is open!' : 'Closed. Seated guests will still wait for their food.', S.open ? 'good' : '');
    Sound.play('bell');
  }

  // is the next arrival somebody special?
  function vipDue() {
    if (S.stats.dishes < VIP.after || guests.some(g => g.vip)) return false;
    return S.sinceVip >= VIP.gap && (S.sinceVip >= VIP.sure || Math.random() < VIP.chance);
  }

  function spawn(forced) {
    const free = []; for (let i = 0; i < tableCount(); i++) if (!guests.some(g => g.table === i)) free.push(i);
    const menu = menuList();
    if (!free.length || !menu.length) return;
    const table = free[Math.floor(Math.random() * free.length)];
    const g = walker(...GUEST_DOOR, 3);
    // guests usually go for something the kitchen can actually make right now
    const weights = menu.map(id => (hasAll(RECIPES[id].need) || S.pass.some(p => p.id === id) ? 6 : 1) * (Extras.isSpecial(id) ? 2 : 1));   // people ask for the special
    let roll = Math.random() * weights.reduce((a, b) => a + b, 0), order = menu[0], twist = null;
    for (let i = 0; i < menu.length; i++) { roll -= weights[i]; if (roll <= 0) { order = menu[i]; break; } }
    if (!S.stats.dishes) order = S.pass.map(p => p.id).find(id => menu.includes(id)) || order;
    const kinds = Object.keys(VIPS), vip = forced || (vipDue() ? kinds[Math.floor(Math.random() * kinds.length)] : null), v = VIPS[vip];
    // a regular usually asks for their favourite when the kitchen can manage it, now and then with a little extra
    const regular = vip ? null : Regulars.due(guests), who = Regulars.PEOPLE[regular];
    if (who && menu.includes(who.fav) && (hasAll(RECIPES[who.fav].need) || S.pass.some(p => p.id === who.fav)) && Math.random() < 0.75) order = who.fav;
    if (who && order === who.fav && Math.random() < 0.45) twist = who.twist;
    // royalty wants the best thing on the menu that the kitchen can manage
    if (vip === 'royal') { const can = id => hasAll(RECIPES[id].need) ? 1 : 0; order = [...menu].sort((a, b) => can(b) - can(a) || RECIPES[b].price - RECIPES[a].price)[0]; }
    Object.assign(g, { id: ++gid, table, state: 'coming', order, vip, regular, twist, name: v ? v.n : who ? who.n : NAMES[Math.floor(Math.random() * NAMES.length)],
      shirt: v ? v.look.shirt : who ? who.look.shirt : SHIRTS[gid % SHIRTS.length], skin: SKINS[Math.floor(Math.random() * SKINS.length)], patience: 0, max: 0, t: 0 });
    const [tx, ty] = TABLE_POS[table];
    if (!sendTo(g, around({ x: tx, y: ty, w: 1, h: 1 }), () => { g.state = 'waiting'; g.max = g.patience = (120 + RECIPES[g.order].cook * 2) * (v?.patience || 1) * Premium.patience; Sound.play('bell'); if (g.regular) Regulars.arrive(g); })) return;
    guests.push(g);
    if (v) { S.sinceVip = 0; UI.toast(`${v.i} Special guest: ${v.n}, ${v.t.toLowerCase()}! ${v.d}`, 'vip'); Sound.play('fanfare'); }
    else S.sinceVip++;
    return g;
  }

  // what a happy special guest leaves behind
  const PRESENTS = [{ wood: 10, stone: 8 }, { egg: 6, milk: 4 }, { salmon: 2, tuna: 1 }, { steak: 2, cheese: 2 }];
  function perk(g, stars) {
    const v = VIPS[g.vip];
    S.vips[g.vip] = (S.vips[g.vip] || 0) + 1;
    if (g.vip === 'critic') UI.toast(`${v.i} ${v.n} gave you ${'★'.repeat(stars)}, counted ${v.weight} times.`, stars >= 4 ? 'vip' : 'bad');
    else if (g.vip === 'royal') UI.toast(`${v.i} ${v.n} paid four times the price.`, 'vip');
    else if (g.vip === 'blogger') {
      if (stars < 4) return UI.toast(`${v.i} ${v.n} did not post about it.`);
      rush = 90; nextGuest = Math.min(nextGuest, 4);
      UI.toast(`${v.i} ${v.n}'s post is a hit! A rush of guests is on the way.`, 'vip');
    } else if (g.vip === 'gardener') {
      if (stars < 3) return UI.toast(`${v.i} ${v.n} left without a word.`);
      const got = Object.entries(PRESENTS[Math.floor(Math.random() * PRESENTS.length)]).map(([id, n]) => [id, give(id, n, 0.9)]).filter(([, n]) => n);
      if (!got.length) { earn(60); return UI.toast(`${v.i} Your stores are full, so ${v.n} left you 60🪙.`, 'vip'); }
      UI.toast(`${v.i} ${v.n} left you a present: ${got.map(([id, n]) => `${n} ${ITEMS[id].i} ${ITEMS[id].n.toLowerCase()}`).join(', ')}.`, 'vip');
    }
  }

  function review(stars, text, weigh = 1) {
    S.reviews.unshift({ s: stars, t: text, d: S.today.day, k: weigh });
    S.reviews.length = Math.min(S.reviews.length, 30);
    S.reviewCount++;
    // recent reviews count most; a few imaginary 3-star ones stop one visit swinging the score wildly
    let sum = 3 * 4, weight = 4;
    S.reviews.forEach((r, i) => { const w = (1 - i / 40) * (r.k || 1); sum += r.s * w; weight += w; });
    S.rating = Math.round(sum / weight * 100) / 100;
  }

  function leave(g) {
    g.state = 'leaving';
    if (!sendTo(g, [GUEST_DOOR], () => guests.splice(guests.indexOf(g), 1))) guests.splice(guests.indexOf(g), 1);
  }

  function serve(table) {
    const g = guests.find(g => g.table === table && g.state === 'waiting');
    if (!g) return false;
    const k = carry.findIndex(p => p.id === g.order);
    if (k < 0) return false;
    if (g.twist && !g.plain && count(g.twist) > 0) topping(g, k);
    else deliver(g, carry.splice(k, 1)[0]);
    return true;
  }
  // the extra a regular asked for, added by hand at the table
  function topping(g, k) {
    const plate = carry.splice(k, 1)[0];
    const back = () => { if (carry.length < traySize()) carry.push(plate); else S.pass.push(plate); };
    Cook.run(plate.id, false, skill => {
      if (g.state !== 'waiting' || !guests.includes(g) || !take(g.twist, 1)) return back();
      deliver(g, { ...plate, q: clamp(plate.q * 0.85 + skill * 0.15, 0, 1) }, true);
    }, () => { g.plain = true; back(); UI.toast('Click the table again to serve it without the extra.'); },
    { title: `${g.name} asked for ${Regulars.wants(g)}`, help: 'Close this window if you would rather serve it as it is.', steps: [Regulars.EXTRA[g.twist]()] });
  }
  function deliver(g, plate, extra) {
    const r = RECIPES[g.order], waited = 1 - g.patience / g.max, age = S.t - plate.at;
    let score = 1.4 + plate.q * 3.4 + (waited < 0.4 ? 0.6 : waited < 0.7 ? 0.2 : -0.5) + S.up.decor * 0.18 + (extra ? 0.3 : 0) - (age > 100 ? 0.7 : 0);
    const stars = clamp(Math.round(score), 1, 5), v = VIPS[g.vip];
    const pay = Math.round(r.price * (0.7 + plate.q * 0.5) * (v?.pay || 1) * Prestige.pay() * Premium.pay * Extras.bonus(g.order) * (S.soaked === S.today.day ? 1.1 : 1) * (extra ? 1.2 : 1));
    const tip = stars >= 4 ? Math.round(pay * (stars === 5 ? 0.25 : 0.1) * (S.rating / 4) * Home.tipBonus() * (g.regular ? Regulars.tips(g.regular) : 1)) : 0;
    Extras.record(g.order); DayEnd.served(g.order);
    earn(pay + tip);
    const words = stars === 5 ? ['Incredible!', 'Best meal in town.', 'Tastes like the farm.'] : stars === 4 ? ['Really good.', 'Would come back.'] : stars === 3 ? ['It was fine.', 'Decent enough.']
      : age > 100 ? ['It arrived cold.'] : waited > 0.7 ? ['So slow.'] : ['Not well made.'];
    review(stars, `${g.name}: ${r.n} — ${words[Math.floor(Math.random() * words.length)]}`, v?.weight);
    served();
    Requests.note('served', g.order); if (stars === 5) Requests.note('five');
    if (g.regular) Regulars.served(g, stars, extra);
    if (v) perk(g, stars);
    g.state = 'eating'; g.t = 9;
    Sound.play('coin');
    const [tx, ty] = TABLE_POS[g.table];
    Game.float({ x: tx, y: ty }, `+${pay + tip}🪙 ${'★'.repeat(stars)}`);
    FX.burst('coins', (tx + 0.5) * TILE, ty * TILE);
    if (stars >= 4) FX.burst('hearts', g.x * TILE, (g.y - 1.4) * TILE, stars - 2); else if (stars <= 2) FX.burst('grumble', g.x * TILE, (g.y - 1.4) * TILE);
  }

  // one more dish out of the door: the counters, any bonus and any new recipe
  function served() {
    S.stats.dishes++; S.today.dishes++;
    rewardMilestones();
    for (const id in RECIPES) if (RECIPES[id].unlock === S.stats.dishes && !RECIPES[id].city && !RECIPES[id].mountain) UI.toast(`📖 New recipe unlocked: ${RECIPES[id].n}! Add it in the Menu.`, 'good');
  }

  // pay out every dishes-served bonus that has been reached and not yet paid
  function rewardMilestones() {
    let coins = 0, wood = 0, stone = 0, at = 0;
    while (S.stats.dishes >= milestone(S.milestones)[0]) {
      const m = milestone(S.milestones++);
      at = m[0]; coins += m[1]; wood += m[2]; stone += m[3];
    }
    if (!at) return;
    earn(coins); give('wood', wood, 1); give('stone', stone, 1);
    FX.burst('confetti', Game.chef.x * TILE, (Game.chef.y - 1) * TILE);
    UI.toast(`🏆 ${at} dishes served! Bonus: ${coins}🪙 ${wood}🪵 ${stone}🪨`, 'vip'); Sound.play('fanfare');
  }

  function milestones() {
    UI.open('Milestones', body => {
      const [next] = milestone(S.milestones), from = S.milestones ? milestone(S.milestones - 1)[0] : 0, served = S.stats.dishes;
      const shown = Math.max(MILESTONES.length, S.milestones + 3);
      body.append(
        el('p', {}, `Dishes served: ${served}. ${next > served ? `Next bonus in ${next - served}.` : 'Your next dish collects a bonus.'}`),
        el('div', { class: 'progress' }, el('i', { style: `width:${clamp((served - from) / (next - from), 0, 1) * 100}%` })),
        el('div', { class: 'grid' }, Array.from({ length: shown }, (_, i) => {
          const [at, coins, wood, stone] = milestone(i), done = i < S.milestones;
          return el('div', { class: 'card' }, el('h3', {}, `${done ? '✅' : '🏆'} ${at} dishes`),
            el('div', { class: 'sub' }, `${coins}🪙 ${wood}🪵 ${stone}🪨`), el('div', { class: 'sub' }, done ? 'Collected' : i === S.milestones ? 'Next' : 'Locked'));
        })));
    }, { pause: true });
  }

  // Pick up the plates that someone is waiting for; extras fill the tray after.
  function pickUp() {
    if (carry.length >= traySize()) {
      // hands full: put them all back so different plates can be chosen
      S.pass.push(...carry.splice(0)); UI.toast('Put the plates back on the pass.'); return;
    }
    if (!S.pass.length) { if (carry.length) { S.pass.push(...carry.splice(0)); UI.toast('Put the plates back on the pass.'); } else UI.toast('Nothing on the pass yet.'); return; }
    const wanted = guests.filter(g => g.state === 'waiting').sort((a, b) => a.patience - b.patience).map(g => g.order);
    for (const c of carry) { const k = wanted.indexOf(c.id); if (k >= 0) wanted.splice(k, 1); }
    const had = carry.length;
    for (const id of wanted) {
      if (carry.length >= traySize()) break;
      const k = S.pass.findIndex(p => p.id === id);
      if (k >= 0) carry.push(S.pass.splice(k, 1)[0]);
    }
    if (carry.length > had) Sound.play('bell');
    else if (had) { S.pass.push(...carry.splice(0)); UI.toast('Put the plates back on the pass.'); }
    else UI.toast('None of these plates match an order yet.');
  }

  function tick(dt, patienceDt) {
    if (S.open) {
      nextGuest -= dt; rush -= dt;
      if (nextGuest <= 0) { spawn(); nextGuest = rush > 0 ? rnd(6, 10) : rnd(22, 36) * (1.7 - S.rating / 5) * (S.prestige ? 0.8 : 1) / (1 + S.up.fame * 0.2); }   // the city is busier, and so is a popular place
    }
    for (const g of [...guests]) {
      walk(g, dt);
      if (g.state === 'waiting') {
        g.patience -= patienceDt;
        if (g.patience <= 0) {
          DayEnd.lost(g);
          S.stats.lost++; FX.burst('grumble', g.x * TILE, (g.y - 1.4) * TILE);
          review(1, `${g.name}: waited for ${RECIPES[g.order].n} and gave up.`, VIPS[g.vip]?.weight);
          UI.toast(`😠 ${g.name} gave up waiting for ${RECIPES[g.order].n}.`, 'bad'); Sound.play('bad');
          leave(g);
        }
      } else if (g.state === 'eating') { g.t -= dt; if (g.t <= 0) leave(g); }
    }
  }

  function reset() { guests.length = 0; carry.length = 0; nextGuest = 4; rush = 0; }
  // set the dining room aside and bring it back, for visits to old restaurants
  const hold = () => { const h = { guests: guests.slice(), carry: carry.slice(), nextGuest, rush }; reset(); return h; };
  const resume = h => { reset(); guests.push(...h.guests); carry.push(...h.carry); nextGuest = h.nextGuest; rush = h.rush; };
  const bustle = () => { rush = 1e9; nextGuest = 1; };

  function menu() {
    UI.open('Menu & reviews', body => {
      body.append(el('p', {}, 'Guests only order what is ticked. Keep the menu to things you can actually make. Serve a dish often to earn mastery stars: each one raises its price by 8%.'));
      body.append(el('div', { class: 'grid' }, Object.entries(RECIPES).map(([id, r]) => {
        const open = Kitchen.unlocked(id), m = Extras.stars(id), goal = Extras.next(id);
        return el('div', { class: 'card' + (open ? '' : ' locked') },
          el('h3', {}, `${r.i} ${r.n}`),
          Extras.isSpecial(id) && el('div', { class: 'sub' }, el('b', {}, '⭐ Today’s special')),
          el('div', { class: 'sub' }, `${Math.round(r.price * Extras.bonus(id))}🪙 · ${r.cook ? 'stove' : 'cold'} · ${Object.entries(r.need).map(([i, n]) => `${n} ${ITEMS[i].n.toLowerCase()}`).join(', ')}`),
          open && el('div', { class: 'sub mastery' }, el('span', { class: 'stars' }, '★'.repeat(m) + '☆'.repeat(5 - m)), goal ? ` ${Extras.made(id)}/${goal} to the next star` : ' Mastered'),
          el('div', { class: 'row' }, open
            ? el('button', { class: S.menu[id] ? 'go' : '', onclick: () => { S.menu[id] = !S.menu[id]; UI.refresh(); } }, S.menu[id] ? '✓ On the menu' : 'Add to menu')
            : el('span', {}, r.family ? `🔒 ${Regulars.met(r.family) ? Regulars.PEOPLE[r.family].n : 'A regular'} teaches this` : r.city && !S.prestige ? '🔒 City restaurant only' : !available(r) ? '🔒 Mountain lodge only' : `🔒 Serve ${r.unlock} dishes`)));
      })));
      body.append(el('div', { class: 'row' }, el('button', { class: 'go', onclick: () => milestones() }, '🏆 Dishes served milestones')));
      body.append(el('h3', { class: 'sec' }, 'Rare guests'), el('p', {}, `After ${VIP.after} dishes, someone special drops by now and then. Look for the sparkles and the gold order.`),
        el('div', { class: 'grid' }, Object.entries(VIPS).map(([id, v]) => el('div', { class: 'card' },
          el('h3', {}, `${v.i} ${v.n}`), el('div', { class: 'sub' }, `${v.t}. ${v.d}`), el('div', { class: 'sub' }, S.vips[id] ? `Served ${S.vips[id]}×` : 'Not served yet')))));
      body.append(el('h3', { class: 'sec' }, `Restaurant rating ${S.rating.toFixed(1)} ${UI.stars(S.rating)} · ${S.reviewCount} reviews`));
      if (!S.reviews.length) body.append(el('p', {}, 'No reviews yet.'));
      for (const r of S.reviews.slice(0, 12)) body.append(el('div', {}, el('span', { class: 'stars' }, UI.stars(r.s)), ' ', r.t));
    }, { pause: true });
  }

  return { guests, carry, reset, hold, resume, bustle, served, tick, spawn, milestones, toggle, serve, deliver, pickUp, menu, menuList, review };
})();
