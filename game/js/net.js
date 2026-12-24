'use strict';
// Accounts (chef name + PIN), cloud saves and the global leaderboard.
const Net = (() => {
  const KEY = 'f2t.account';
  let account = (() => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } })();
  let syncing = false, board = 'dishes', status = '';
  const keep = () => account ? localStorage.setItem(KEY, JSON.stringify(account)) : localStorage.removeItem(KEY);

  async function api(path, body, method = body ? 'POST' : 'GET') {
    if (!API_URL) throw new Error('The leaderboard server is not set up in this copy.');
    const headers = {};
    if (body) headers['content-type'] = 'application/json';
    if (account?.token) headers.authorization = 'Bearer ' + account.token;
    let res;
    try { res = await fetch(API_URL + path, { method, headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(12000) }); }
    catch { throw new Error('Could not reach the leaderboard. Check your internet connection.'); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || `Server error ${res.status}`), { status: res.status, data });
    return data;
  }

  const stats = () => ({ dishes: S.stats.dishes, coins: Math.floor(S.stats.earned), rating: S.rating, reviews: S.reviewCount, playtime: Math.floor(S.t), prestige: S.prestige });

  async function sync(force) {
    if (visiting || !account || syncing || (account.conflict && !force)) return;
    syncing = true;
    try {
      const r = await api('/api/sync', { rev: account.rev, save: S, stats: stats(), force: !!force });
      account.rev = r.rev; account.conflict = false; status = 'Saved online ' + new Date().toLocaleTimeString(); keep();
    } catch (e) {
      if (e.status === 409) { account.conflict = true; status = 'This account was saved from another PC.'; keep(); UI.toast('⚠️ Your account has a newer save from another PC. Open Leaders to choose.', 'bad'); }
      else if (e.status === 401) { account = null; keep(); status = 'Signed out.'; }
      else status = e.message;
    }
    syncing = false;
  }

  function adopt(remote) {
    S = loadState(remote); Premium.tidy(); Workers.reset(); Farm.nodes.tree.length = 0; Farm.nodes.rock.length = 0; Restaurant.reset(); Delivery.reset(); buildMap(); Art.paintGround(); Game.home(); save();
  }
  async function loadCloud() {
    const r = await api('/api/me');
    account.rev = r.rev; account.conflict = false; keep();
    if (r.save) adopt(r.save);
    UI.toast('Loaded your saved kitchen.', 'good');
  }

  async function signIn(mode, chef, restaurant, pin) {
    const r = await api(mode === 'new' ? '/api/register' : '/api/login', { chef, restaurant, pin });
    account = { token: r.token, chef: r.chef, restaurant: r.restaurant, rev: r.rev, conflict: false };
    // signing in to an existing kitchen on a PC that has its own progress: let the player pick
    if (mode !== 'new' && r.hasSave) account.conflict = true;
    keep();
    Premium.check();
    if (mode === 'new') await sync();
  }

  function form(body) {
    let mode = 'new';
    const chef = el('input', { placeholder: 'Chef name', maxlength: 16 }), place = el('input', { placeholder: 'Restaurant name', maxlength: 24 });
    const pin = el('input', { placeholder: 'PIN (4 to 8 digits)', maxlength: 8, type: 'password', inputmode: 'numeric' });
    const err = el('div', { class: 'err' });
    const go = el('button', { class: 'go' }, 'Join the leaderboard');
    const swap = el('button', {}, 'I already have a kitchen');
    swap.onclick = () => { mode = mode === 'new' ? 'old' : 'new'; place.hidden = mode === 'old'; go.textContent = mode === 'new' ? 'Join the leaderboard' : 'Sign in'; swap.textContent = mode === 'new' ? 'I already have a kitchen' : 'Make a new one'; err.textContent = ''; };
    go.onclick = async () => {
      go.disabled = true; err.textContent = '';
      try { await signIn(mode, chef.value.trim(), place.value.trim(), pin.value.trim()); UI.refresh(); }
      catch (e) { err.textContent = e.message; go.disabled = false; }
    };
    body.append(el('div', { class: 'card', style: 'margin-bottom:12px' },
      el('h3', {}, 'Put your restaurant on the global leaderboard'),
      el('div', { class: 'sub' }, 'Your chef and restaurant names are public. The PIN lets you carry your kitchen to another PC. Do not reuse a PIN that protects anything important.'),
      el('div', { class: 'row' }, chef, place, pin), el('div', { class: 'row' }, go, swap), err));
  }

  function panel() {
    UI.open('Global leaderboard', body => {
      if (!account) form(body);
      else {
        const card = el('div', { class: 'card', style: 'margin-bottom:12px' },
          el('h3', {}, `👨‍🍳 ${account.chef} · ${account.restaurant}`), el('div', { class: 'sub' }, status || 'Your kitchen saves online every minute.'));
        if (account.conflict) card.append(
          el('div', { class: 'err' }, 'Your account holds a different saved kitchen. Which one do you want to keep? The other is overwritten.'),
          el('div', { class: 'row' },
            el('button', { class: 'go', onclick: async () => { try { await loadCloud(); UI.refresh(); } catch (e) { UI.toast(e.message, 'bad'); } } }, 'Load the online kitchen'),
            el('button', { class: 'warn', onclick: async () => { await sync(true); UI.refresh(); } }, "Keep this PC's kitchen")));
        else card.append(el('div', { class: 'row' },
          el('button', { onclick: async () => { await sync(); UI.refresh(); } }, 'Save online now'),
          el('button', { onclick: () => { account = null; keep(); UI.refresh(); } }, 'Sign out')));
        body.append(card);
      }
      const list = el('div', {}, 'Loading…');
      const tab = (id, text) => el('button', { class: board === id ? 'on' : '', onclick: () => { board = id; UI.refresh(); } }, text);
      body.append(el('div', { class: 'tabs' }, tab('dishes', '🍽️ Dishes served'), tab('coins', '🪙 Coins earned'), tab('rating', '⭐ Restaurant rating')), list);
      api('/api/leaderboard?sort=' + board).then(r => {
        if (!r.rows.length) { list.textContent = board === 'rating' ? `No restaurant has ${r.minReviews} reviews yet.` : 'Nobody yet. Be the first!'; return; }
        const val = row => board === 'dishes' ? row.dishes.toLocaleString() : board === 'coins' ? row.coins.toLocaleString() : `${row.rating.toFixed(2)} ★ (${row.reviews})`;
        list.replaceChildren(el('table', { class: 'lb' }, el('tr', {}, el('th', {}, '#'), el('th', {}, 'Restaurant'), el('th', {}, 'Chef'), el('th', { class: 'n' }, board === 'dishes' ? 'Dishes' : board === 'coins' ? 'Coins' : 'Rating')),
          r.rows.map((row, i) => el('tr', { class: account && row.chef === account.chef ? 'me' : '' }, el('td', {}, ['🥇', '🥈', '🥉'][i] || i + 1), el('td', {}, row.restaurant), el('td', {}, row.chef, row.premium ? el('span', { title: 'Premium supporter' }, ' 💎') : '', row.prestige ? el('span', { class: 'moved', title: `Moved ${row.prestige}×: dishes pay ${1 + 0.5 * row.prestige}× as much` }, ` ⭐${row.prestige}`) : ''), el('td', { class: 'n' }, val(row))))));
      }).catch(e => { list.textContent = e.message; });
    }, { pause: false, slow: true });
  }

  return { panel, sync, api, get account() { return account; } };
})();
