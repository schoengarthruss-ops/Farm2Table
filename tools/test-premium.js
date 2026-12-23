// Checks Premium codes and the Discord commands against a local server.
//   node tools/test-premium.js keys                         prints a throwaway key pair for the test
//   node tools/test-premium.js http://127.0.0.1:8787 <private>
// Start the server with: wrangler dev --var DISCORD_PUBLIC_KEY:<public> --var DISCORD_OWNER_ID:111111111111111111
const crypto = require('crypto');
if (process.argv[2] === 'keys') {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  console.log(Buffer.from(publicKey.export({ format: 'jwk' }).x, 'base64url').toString('hex'), privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64'));
  process.exit(0);
}
const base = process.argv[2], key = crypto.createPrivateKey({ key: Buffer.from(process.argv[3], 'base64'), format: 'der', type: 'pkcs8' });
const OWNER = '111111111111111111';
let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log(cond ? 'ok  ' : 'FAIL', name, extra); };
const call = async (path, body, headers = {}) => {
  const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...headers }, body: body && (typeof body === 'string' ? body : JSON.stringify(body)) });
  return { status: r.status, data: await r.json() };
};
const signed = (payload, { user = OWNER, time = Math.floor(Date.now() / 1000), tamper } = {}) => {
  const text = JSON.stringify(payload.type === 1 ? payload : { ...payload, member: { user: { id: user } } });
  const signature = crypto.sign(null, Buffer.from(time + text), key).toString('hex');
  return call('/discord', tamper ? text.replace('}', ',"x":1}') : text, { 'x-signature-ed25519': signature, 'x-signature-timestamp': String(time) });
};
const run = async (name, options = {}, who) => (await signed({ type: 2, data: { name, options: Object.entries(options).map(([n, value]) => ({ name: n, value })) } }, who)).data.data?.content || '';
const device = () => crypto.randomBytes(16).toString('hex');
const redeem = (code, pc, token) => call('/api/premium', { code, device: pc }, token ? { authorization: 'Bearer ' + token } : {});

(async () => {
  ok('discord ping answered', (await signed({ type: 1 })).data.type === 1);
  ok('unsigned refused', (await call('/discord', { type: 1 })).status === 401);
  ok('changed message refused', (await signed({ type: 1 }, { tamper: true })).status === 401);
  ok('old message refused', (await signed({ type: 1 }, { time: Math.floor(Date.now() / 1000) - 3600 })).status === 401);
  ok('a stranger cannot make codes', /Only the game/.test(await run('code', {}, { user: '222222222222222222' })));

  const made = await run('code', { for: 'Test Donor' }), code = made.match(/F2T-\w{5}-\w{5}-\w{5}/)?.[0];
  ok('owner gets a code', !!code, made.split('\n')[0]);
  ok('a made-up code is refused', (await redeem('F2T-AAAAA-AAAAA-AAAAA', device())).status === 403);
  const chef = 'Donor ' + Math.floor(Math.random() * 1e6);
  const account = (await call('/api/register', { chef, restaurant: 'Gold Diner', pin: '4821' })).data;
  const first = device();
  ok('code works', (await redeem(code, first, account.token)).status === 200);
  ok('typed sloppily works', (await redeem(code.toLowerCase().replace(/-/g, ' ').replace('f2t ', ''), first)).status === 200);
  await call('/api/sync', { rev: 0, save: { v: 1 }, stats: { dishes: 25, coins: 900, rating: 4, reviews: 25, playtime: 600 } }, { authorization: 'Bearer ' + account.token });
  const row = async () => (await call('/api/leaderboard?sort=dishes')).data.rows.find(r => r.chef === chef);
  ok('badge on the leaderboard', (await row())?.premium === 1);
  ok('second PC', (await redeem(code, device())).status === 200);
  ok('third PC', (await redeem(code, device())).status === 200);
  const fourth = await redeem(code, device());
  ok('fourth PC refused', fourth.status === 403, fourth.data.error);
  ok('a known PC still works', (await redeem(code, first)).status === 200);
  const listed = await run('codes');
  ok('list shows it, not the whole code', listed.includes(code.slice(-5)) && !listed.includes(code) && listed.includes('3/3'));
  ok('reset frees the places', /Reset/.test(await run('resetpcs', { code: code.slice(-5) })) && (await redeem(code, device())).status === 200);
  await redeem(code, first, account.token);
  ok('revoke', /Revoked/.test(await run('revoke', { code })));
  ok('revoked code refused', (await redeem(code, first)).status === 403);
  ok('badge gone', (await row())?.premium === 0);
  ok('unknown code to revoke', /could not find/.test(await run('revoke', { code: 'ZZZZZ' })));
  ok('several at once', ((await run('code', { count: 3 })).match(/F2T-/g) || []).length === 3);
  console.log(failed ? `${failed} FAILED` : 'all passed');
  process.exit(failed ? 1 : 0);
})();
