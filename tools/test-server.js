// Checks the leaderboard API. Usage: node tools/test-server.js http://127.0.0.1:8787
const base = process.argv[2];
let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log(cond ? 'ok  ' : 'FAIL', name, extra); };
const call = async (path, body, token) => {
  const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body) });
  return { status: r.status, data: await r.json() };
};
(async () => {
  const chef = 'Tester ' + Math.floor(Math.random() * 1e6), save = { v: 1, coins: 10 };
  const reg = await call('/api/register', { chef, restaurant: 'Test Diner', pin: '4821' });
  ok('register', reg.status === 200 && reg.data.token, reg.status + ' ' + (reg.data.error || ''));
  ok('name is taken', (await call('/api/register', { chef: chef.toUpperCase(), restaurant: 'Other', pin: '1111' })).status === 409);
  ok('bad pin refused', (await call('/api/register', { chef: 'Zed', restaurant: 'Zed', pin: 'abcd' })).status === 400);
  ok('rude name refused', (await call('/api/register', { chef: 'Sh1t fuck', restaurant: 'Zed', pin: '1234' })).status === 400);
  const t = reg.data.token;
  const s1 = await call('/api/sync', { rev: 0, save, stats: { dishes: 25, coins: 900, rating: 4.4, reviews: 25, playtime: 600 } }, t);
  ok('first sync', s1.status === 200 && s1.data.rev === 1 && s1.data.dishes === 25, JSON.stringify(s1.data));
  const s2 = await call('/api/sync', { rev: 1, save, stats: { dishes: 999999, coins: 999999999, rating: 9, reviews: 9999999, playtime: 600 } }, t);
  ok('absurd jump is capped', s2.data.dishes <= 60 && s2.data.coins < 30000, JSON.stringify(s2.data));
  const s3 = await call('/api/sync', { rev: 2, save, stats: { dishes: 30, coins: 1000, rating: 4.4, reviews: 25, prestige: 2 } }, t);
  const s4 = await call('/api/sync', { rev: 3, save, stats: { dishes: 30, coins: 1000, rating: 4.4, reviews: 25, prestige: 0 } }, t);
  const starred = (await call('/api/leaderboard?sort=dishes')).data.rows.find(r => r.chef === chef);
  ok('prestige is kept and shown', s3.status === 200 && s4.status === 200 && starred?.prestige === 2, JSON.stringify(starred));
  ok('stale save refused', (await call('/api/sync', { rev: 0, save, stats: {} }, t)).status === 409);
  ok('no token refused', (await call('/api/sync', { rev: 0, save, stats: {} })).status === 401);
  const login = await call('/api/login', { chef: chef.toLowerCase(), pin: '4821' });
  ok('login', login.status === 200 && login.data.hasSave && login.data.rev === 4);
  ok('wrong pin', (await call('/api/login', { chef, pin: '0000' })).status === 403);
  const me = await call('/api/me', null, login.data.token);
  ok('cloud save comes back', me.data.save && me.data.save.coins === 10);
  for (const sort of ['dishes', 'coins', 'rating']) {
    const b = await call('/api/leaderboard?sort=' + sort);
    const row = b.data.rows?.find(r => r.chef === chef);
    ok('board ' + sort, b.status === 200 && row && !('pin_hash' in row) && !('save' in row));
  }
  let last; for (let i = 0; i < 8; i++) last = await call('/api/login', { chef, pin: '0001' });
  ok('pin guessing is throttled', last.status === 429, last.data.error);
  console.log(failed ? `${failed} FAILED` : 'all passed');
  process.exit(failed ? 1 : 0);
})();
