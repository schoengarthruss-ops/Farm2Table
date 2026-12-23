'use strict';
// The bank: savings that earn interest, and a small stock market that moves once a day.
// Money moved or made here never goes through earn(), so it does not count on the leaderboard.
const Bank = (() => {
  const RATE = 0.02, CAP = 25000, PEAK_CAP = 50000;   // interest each day, paid on up to this much (more at the mountain lodge)
  const limit = () => (inMountain() ? PEAK_CAP : CAP);
  const MOST = 200;                 // shares you can hold in one company
  const KEEP = 14;                  // days of prices remembered
  const COMPANIES = [
    { id: 'mill', i: '🌾', n: 'Golden Grain Mills', risk: 'Steady', base: 40, vol: 0.04, good: 'lands a big bread contract', bad: 'loses a silo to damp' },
    { id: 'wood', i: '🪵', n: 'Oak & Stone Supply', risk: 'Bumpy', base: 30, vol: 0.08, good: 'wins a building job', bad: 'has a sawmill breakdown' },
    { id: 'boat', i: '🎣', n: 'Blue Cove Fishing', risk: 'Bumpy', base: 65, vol: 0.1, good: 'hauls in a record catch', bad: 'is kept in harbour by storms' },
    { id: 'noodle', i: '🚀', n: 'Rocket Noodle Co.', risk: 'Wild', base: 100, vol: 0.18, good: 'goes viral overnight', bad: 'recalls a too-spicy batch' }
  ];

  // a number from 0 to 1 that is always the same for this save, day and purpose, so reloading changes nothing
  function roll(seed, day, k) {
    let h = (seed ^ Math.imul(day + 101, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b)) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 0x7feb352d); h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  // some days one company makes the news
  const event = (seed, day) => (roll(seed, day, 90) < 0.3 ? { k: Math.floor(roll(seed, day, 91) * COMPANIES.length), up: roll(seed, day, 92) < 0.5 } : null);
  function step(seed, k, price, day) {
    const c = COMPANIES[k], z = ([0, 1, 2, 3].reduce((s, j) => s + roll(seed, day, k * 4 + j), 0) - 2) * 1.732;
    const news = event(seed, day), jolt = news?.k === k ? (news.up ? 1.25 : 0.8) : 1;
    // a gentle pull back towards its usual price: cheap shares tend to recover, dear ones to sag
    const next = price * Math.exp(c.vol * z + 0.07 * Math.log(c.base / price)) * jolt;
    return Math.round(clamp(next, c.base * 0.35, c.base * 3));
  }

  function data() {
    if (S.bank) return S.bank;
    const b = S.bank = { saved: 0, seed: Math.random() * 2 ** 31 | 0, price: {}, held: {}, news: '' };
    COMPANIES.forEach((c, k) => {
      let p = c.base;
      b.price[c.id] = Array.from({ length: 8 }, (_, d) => (p = step(b.seed, k, p, S.today.day - 8 + d)));
      b.held[c.id] = { n: 0, cost: 0 };
    });
    return b;
  }
  const price = id => data().price[id].at(-1);
  const interest = () => Math.floor(Math.min(data().saved, limit()) * RATE);

  // called as each new day starts
  function newDay() {
    const b = data(), paid = interest(), day = S.today.day, news = event(b.seed, day);
    b.saved += paid;
    COMPANIES.forEach((c, k) => { const list = b.price[c.id]; list.push(step(b.seed, k, list.at(-1), day)); list.splice(0, list.length - KEEP); });
    const c = news && COMPANIES[news.k];
    b.news = c ? `${c.i} ${c.n} ${news.up ? c.good : c.bad}.` : '';
    return { paid, news: c && b.held[c.id].n ? b.news : '' };
  }

  function deposit(n) { const b = data(); n = Math.max(0, Math.min(n, Math.floor(S.coins))); S.coins -= n; b.saved += n; return n; }
  function withdraw(n) { const b = data(); n = Math.max(0, Math.min(n, b.saved)); b.saved -= n; S.coins += n; return n; }
  // if your pocket is short of a bill, take the rest out of savings
  function cover(bill) { const short = Math.ceil(bill - S.coins); return short > 0 && data().saved >= short ? withdraw(short) : 0; }
  function buy(id, n) {
    const held = data().held[id], each = price(id);
    n = Math.max(0, Math.min(n, MOST - held.n, Math.floor(S.coins / each)));
    if (n && spend(n * each)) { held.n += n; held.cost += n * each; return n; }
    return 0;
  }
  function sell(id, n) {
    const held = data().held[id];
    n = Math.max(0, Math.min(n, held.n));
    if (!n) return 0;
    held.cost -= held.cost / held.n * n; held.n -= n;
    S.coins += n * price(id);
    return n;
  }

  // ---- the window ----------------------------------------------------------
  let tab = 'savings';
  const money = v => Math.floor(v).toLocaleString() + '🪙';
  const act = (fn, sound = 'coin') => () => { if (fn()) { Sound.play(sound); Game.hud(); save(); UI.refresh(); } };

  function chart(list) {
    const c = el('canvas', { class: 'spark', width: 160, height: 46 }), g = c.getContext('2d');
    const low = Math.min(...list), high = Math.max(...list), y = v => 41 - (high > low ? (v - low) / (high - low) : 0.5) * 36;
    g.strokeStyle = list.at(-1) >= list[0] ? '#7ddc5a' : '#ff7a5c'; g.lineWidth = 3; g.lineJoin = 'round';
    g.beginPath(); list.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](4 + i * 152 / (list.length - 1), y(v))); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(156, y(list.at(-1)), 3.5, 0, 7); g.fill();
    return c;
  }

  function savings(body) {
    const b = data(), coins = Math.floor(S.coins);
    const amounts = (label, have, fn) => el('div', { class: 'row' },
      [100, 1000].map(n => el('button', { disabled: have < n, onclick: act(() => fn(n)) }, `${label} ${n.toLocaleString()}`)),
      el('button', { class: 'go', disabled: have < 1, onclick: act(() => fn(have)) }, `${label} all`));
    body.append(
      el('div', { class: 'grid two' },
        el('div', { class: 'card' }, el('h3', {}, '👛 In your pocket'), el('div', { class: 'big', id: 'bank-pocket' }, money(coins)), amounts('Deposit', coins, deposit)),
        el('div', { class: 'card' }, el('h3', {}, '🏦 In the bank'), el('div', { class: 'big', id: 'bank-saved' }, money(b.saved)), amounts('Take', b.saved, withdraw))),
      el('p', {}, `Savings earn ${RATE * 100}% at the end of each day, on up to ${money(limit())}. At the end of today: `, el('b', {}, '+' + money(interest())), '.'),
      el('p', {}, 'If your pocket cannot cover wages, the bank pays the rest from your savings.'));
  }

  function market(body) {
    const b = data(), minutes = Math.ceil((DAY_SECONDS - S.t % DAY_SECONDS) / 60);
    const worth = COMPANIES.reduce((s, c) => s + b.held[c.id].n * price(c.id), 0), paid = COMPANIES.reduce((s, c) => s + b.held[c.id].cost, 0);
    body.append(el('p', {}, `Prices change once a day; the next change is in about ${minutes} min. In your pocket: `, el('b', {}, money(S.coins)), '.',
      worth ? ` Your shares are worth ${money(worth)} (${worth >= paid ? 'up' : 'down'} ${money(Math.abs(worth - paid))}).` : ''));
    if (b.news) body.append(el('p', { class: 'news' }, '📰 ' + b.news));
    body.append(el('div', { class: 'grid two' }, COMPANIES.map(c => {
      const list = b.price[c.id], now = list.at(-1), change = (now - list.at(-2)) / list.at(-2) * 100, held = b.held[c.id], gain = held.n * now - held.cost;
      const room = Math.min(MOST - held.n, Math.floor(S.coins / now));
      return el('div', { class: 'card stock', 'data-stock': c.id },
        el('h3', {}, `${c.i} ${c.n}`),
        el('div', { class: 'sub' }, `${c.risk} · ${now}🪙 a share `, el('b', { class: change > 0 ? 'up' : change < 0 ? 'down' : '' }, `${change > 0 ? '▲' : change < 0 ? '▼' : '•'} ${Math.abs(change).toFixed(1)}%`)),
        chart(list),
        el('div', { class: 'sub' }, held.n ? [`You own ${held.n} · `, el('b', { class: gain >= 0 ? 'up' : 'down' }, `${gain >= 0 ? '+' : '−'}${money(Math.abs(gain))}`)] : 'You own none'),
        el('div', { class: 'row' },
          [1, 10].map(n => el('button', { class: 'go', disabled: room < n, onclick: act(() => buy(c.id, n)) }, `Buy ${n}`)),
          el('button', { disabled: !held.n, onclick: act(() => sell(c.id, 1)) }, 'Sell 1'),
          el('button', { disabled: !held.n, onclick: act(() => sell(c.id, held.n)) }, 'Sell all')));
    })));
    body.append(el('p', {}, `You can hold up to ${MOST} shares in each company. Cheap shares tend to climb back and dear ones to slip, but nothing is certain.`));
  }

  function panel() {
    S.seen.bankNews = true;
    UI.open('Bank', body => {
      const pick = (id, label) => el('button', { class: tab === id ? 'on' : '', 'data-tab': id, onclick: () => { tab = id; UI.refresh(); } }, label);
      body.append(el('div', { class: 'tabs' }, pick('savings', '🏦 Savings'), pick('stocks', '📈 Stock market')));
      (tab === 'savings' ? savings : market)(body);
    }, { pause: true });
  }

  return { panel, data, newDay, interest, deposit, withdraw, cover, buy, sell, price, COMPANIES, RATE, CAP, PEAK_CAP, limit, MOST };
})();
