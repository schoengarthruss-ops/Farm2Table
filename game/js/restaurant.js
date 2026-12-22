'use strict';
// Guests, orders, serving and the star rating.
const Restaurant = (() => {
  const guests = [], carry = [];
  let nextGuest = 4, gid = 0;
  const DOOR = [26, 27];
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

  function spawn() {
    const free = []; for (let i = 0; i < tableCount(); i++) if (!guests.some(g => g.table === i)) free.push(i);
    const menu = menuList();
    if (!free.length || !menu.length) return;
    const table = free[Math.floor(Math.random() * free.length)];
    const g = walker(DOOR[0], DOOR[1], 3);
    // guests usually go for something the kitchen can actually make right now
    const weights = menu.map(id => hasAll(RECIPES[id].need) || S.pass.some(p => p.id === id) ? 6 : 1);
    let roll = Math.random() * weights.reduce((a, b) => a + b, 0), order = menu[0];
    for (let i = 0; i < menu.length; i++) { roll -= weights[i]; if (roll <= 0) { order = menu[i]; break; } }
    if (!S.stats.dishes) order = S.pass.map(p => p.id).find(id => menu.includes(id)) || order;
    Object.assign(g, { id: ++gid, table, state: 'coming', order, name: NAMES[Math.floor(Math.random() * NAMES.length)],
      shirt: SHIRTS[gid % SHIRTS.length], skin: SKINS[Math.floor(Math.random() * SKINS.length)], patience: 0, max: 0, t: 0 });
    const [tx, ty] = TABLE_POS[table];
    if (!sendTo(g, around({ x: tx, y: ty, w: 1, h: 1 }), () => { g.state = 'waiting'; g.max = g.patience = 120 + RECIPES[g.order].cook * 2; Sound.play('bell'); })) return;
    guests.push(g);
  }

  function review(stars, text) {
    S.reviews.unshift({ s: stars, t: text, d: S.today.day });
    S.reviews.length = Math.min(S.reviews.length, 30);
    S.reviewCount++;
    // recent reviews count most; a few imaginary 3-star ones stop one visit swinging the score wildly
    let sum = 3 * 4, weight = 4;
    S.reviews.forEach((r, i) => { const w = 1 - i / 40; sum += r.s * w; weight += w; });
    S.rating = Math.round(sum / weight * 100) / 100;
  }

  function leave(g) {
    g.state = 'leaving';
    if (!sendTo(g, [DOOR], () => guests.splice(guests.indexOf(g), 1))) guests.splice(guests.indexOf(g), 1);
  }

  function serve(table) {
    const g = guests.find(g => g.table === table && g.state === 'waiting');
    if (!g) return false;
    const k = carry.findIndex(p => p.id === g.order);
    if (k < 0) return false;
    deliver(g, carry.splice(k, 1)[0]);
    return true;
  }
  function deliver(g, plate) {
    const r = RECIPES[g.order], waited = 1 - g.patience / g.max, age = S.t - plate.at;
    let score = 1.4 + plate.q * 3.4 + (waited < 0.4 ? 0.6 : waited < 0.7 ? 0.2 : -0.5) + S.up.decor * 0.18 - (age > 100 ? 0.7 : 0);
    const stars = clamp(Math.round(score), 1, 5);
    const pay = Math.round(r.price * (0.7 + plate.q * 0.5));
    const tip = stars >= 4 ? Math.round(pay * (stars === 5 ? 0.25 : 0.1) * (S.rating / 4)) : 0;
    earn(pay + tip);
    S.stats.dishes++; S.today.dishes++;
    const words = stars === 5 ? ['Incredible!', 'Best meal in town.', 'Tastes like the farm.'] : stars === 4 ? ['Really good.', 'Would come back.'] : stars === 3 ? ['It was fine.', 'Decent enough.']
      : age > 100 ? ['It arrived cold.'] : waited > 0.7 ? ['So slow.'] : ['Not well made.'];
    review(stars, `${g.name}: ${r.n} — ${words[Math.floor(Math.random() * words.length)]}`);
    g.state = 'eating'; g.t = 9;
    Sound.play('coin');
    Game.float({ x: TABLE_POS[g.table][0], y: TABLE_POS[g.table][1] }, `+${pay + tip}🪙 ${'★'.repeat(stars)}`);
    for (const id in RECIPES) if (RECIPES[id].unlock === S.stats.dishes) UI.toast(`📖 New recipe unlocked: ${RECIPES[id].n}! Add it in the Menu.`, 'good');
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
      nextGuest -= dt;
      if (nextGuest <= 0) { spawn(); nextGuest = rnd(22, 36) * (1.7 - S.rating / 5); }
    }
    for (const g of [...guests]) {
      walk(g, dt);
      if (g.state === 'waiting') {
        g.patience -= patienceDt;
        if (g.patience <= 0) {
          S.stats.lost++;
          review(1, `${g.name}: waited for ${RECIPES[g.order].n} and gave up.`);
          UI.toast(`😠 ${g.name} gave up waiting for ${RECIPES[g.order].n}.`, 'bad'); Sound.play('bad');
          leave(g);
        }
      } else if (g.state === 'eating') { g.t -= dt; if (g.t <= 0) leave(g); }
    }
  }

  function menu() {
    UI.open('Menu & reviews', body => {
      body.append(el('p', {}, 'Guests only order what is ticked. Keep the menu to things you can actually make.'));
      body.append(el('div', { class: 'grid' }, Object.entries(RECIPES).map(([id, r]) => {
        const open = Kitchen.unlocked(id);
        return el('div', { class: 'card' + (open ? '' : ' locked') },
          el('h3', {}, `${r.i} ${r.n}`),
          el('div', { class: 'sub' }, `${r.price}🪙 · ${r.cook ? 'stove' : 'cold'} · ${Object.entries(r.need).map(([i, n]) => `${n} ${ITEMS[i].n.toLowerCase()}`).join(', ')}`),
          el('div', { class: 'row' }, open
            ? el('button', { class: S.menu[id] ? 'go' : '', onclick: () => { S.menu[id] = !S.menu[id]; UI.refresh(); } }, S.menu[id] ? '✓ On the menu' : 'Add to menu')
            : el('span', {}, `🔒 Serve ${r.unlock} dishes`)));
      })));
      body.append(el('h3', { class: 'sec' }, `Restaurant rating ${S.rating.toFixed(1)} ${UI.stars(S.rating)} · ${S.reviewCount} reviews`));
      if (!S.reviews.length) body.append(el('p', {}, 'No reviews yet.'));
      for (const r of S.reviews.slice(0, 12)) body.append(el('div', {}, el('span', { class: 'stars' }, UI.stars(r.s)), ' ', r.t));
    }, { pause: true });
  }

  return { guests, carry, tick, toggle, serve, deliver, pickUp, menu, menuList, review };
})();
