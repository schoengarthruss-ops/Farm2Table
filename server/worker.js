// Farm2Table leaderboard: accounts (chef name + PIN), one cloud save each, and three boards.
// Needs a D1 database bound as DB and a secret called PEPPER.
import { discord, useCode } from './premium.js';

const MIN_REVIEWS = 20;
const MAX_SAVE = 64 * 1024;
const BLOCKED = ['fuck', 'shit', 'cunt', 'nigg', 'fag', 'rape', 'nazi', 'hitler', 'penis', 'vagina', 'porn', 'retard', 'whore', 'slut'];

const HEADERS = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'cache-control': 'no-store' };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: HEADERS });
class Refused extends Error { constructor(message, status = 400) { super(message); this.status = status; } }

const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const randomHex = n => hex(crypto.getRandomValues(new Uint8Array(n)));
async function sign(env, text) {
  if (!env.PEPPER) throw new Refused('The server is not finished setting up.', 503);
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.PEPPER), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text)));
}
const now = () => Math.floor(Date.now() / 1000);

// Count one action against `k` in the current time window and refuse once it passes `max`.
async function limit(env, k, max, windowSeconds, message) {
  const slot = Math.floor(now() / windowSeconds);
  const row = await env.DB.prepare('INSERT INTO limits (k, slot, n) VALUES (?, ?, 1) ON CONFLICT (k, slot) DO UPDATE SET n = n + 1 RETURNING n').bind(k, slot).first();
  if (row.n > max) throw new Refused(message, 429);
}

function cleanName(value, label, min, max) {
  const name = String(value ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (name.length < min || name.length > max) throw new Refused(`${label} must be ${min} to ${max} characters.`);
  if (!/^[\p{L}\p{N} _.'&!-]+$/u.test(name)) throw new Refused(`${label} can use letters, numbers, spaces and . ' & ! - _`);
  const flat = name.toLowerCase().replace(/[^a-z]/g, '');
  if (BLOCKED.some(w => flat.includes(w))) throw new Refused(`Pick a different ${label.toLowerCase()}.`);
  return name;
}
const cleanPin = v => { const pin = String(v ?? ''); if (!/^\d{4,8}$/.test(pin)) throw new Refused('The PIN is 4 to 8 digits.'); return pin; };

async function newSession(env, playerId) {
  const token = randomHex(32);
  await env.DB.prepare('INSERT INTO sessions (token_hash, player_id, created) VALUES (?, ?, ?)').bind(await sign(env, 'token:' + token), playerId, now()).run();
  return token;
}
async function player(env, request) {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
  const row = token && await env.DB.prepare('SELECT p.* FROM sessions s JOIN players p ON p.id = s.player_id WHERE s.token_hash = ?').bind(await sign(env, 'token:' + token)).first();
  if (!row) throw new Refused('Please sign in again.', 401);
  return row;
}

async function register(env, body, ip) {
  const chef = cleanName(body.chef, 'Chef name', 2, 16), restaurant = cleanName(body.restaurant, 'Restaurant name', 2, 24), pin = cleanPin(body.pin);
  await limit(env, 'reg:' + ip, 5, 3600, 'Too many new kitchens from here. Try again in an hour.');
  const salt = randomHex(16), t = now();
  const row = await env.DB.prepare('INSERT INTO players (chef, chef_key, restaurant, salt, pin_hash, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (chef_key) DO NOTHING RETURNING id')
    .bind(chef, chef.toLowerCase(), restaurant, salt, await sign(env, `pin:${salt}:${pin}`), t, t).first();
  if (!row) throw new Refused('That chef name is taken. Pick another, or sign in if it is yours.', 409);
  return json({ token: await newSession(env, row.id), chef, restaurant, rev: 0, hasSave: false });
}

async function login(env, body, ip) {
  const key = String(body.chef ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 16), pin = cleanPin(body.pin);
  // every attempt counts, so a 4-digit PIN cannot be walked through
  await limit(env, `login:${ip}`, 30, 3600, 'Too many tries. Wait an hour.');
  await limit(env, `login:${ip}:${key}`, 6, 900, 'Too many tries for that chef. Wait 15 minutes.');
  await limit(env, `login-chef:${key}`, 40, 86400, 'That chef has had too many sign-in tries today.');
  const row = await env.DB.prepare('SELECT * FROM players WHERE chef_key = ?').bind(key).first();
  if (!row || row.pin_hash !== await sign(env, `pin:${row.salt}:${pin}`)) throw new Refused('Wrong chef name or PIN.', 403);
  return json({ token: await newSession(env, row.id), chef: row.chef, restaurant: row.restaurant, rev: row.rev, hasSave: !!row.save });
}

const whole = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));

async function sync(env, request, body) {
  const p = await player(env, request);
  await limit(env, 'sync:' + p.id, 400, 3600, 'Saving too often. Try again later.');
  if (!body.force && body.rev !== p.rev) return json({ error: 'This kitchen was saved from another PC.', rev: p.rev }, 409);
  const save = JSON.stringify(body.save ?? null);
  if (save.length > MAX_SAVE || !body.save || body.save.v !== 1) throw new Refused('That save cannot be stored.');
  const s = body.stats || {}, t = now();

  // The game runs on the player's PC, so scores cannot be proven. These ceilings just stop absurd jumps.
  const elapsed = Math.max(0, t - p.updated), first = p.rev === 0, played = whole(s.playtime, 3600 * 2000);
  const dishCap = first ? Math.min(100000, Math.floor(played / 3) + 30) : p.dishes + Math.floor(elapsed / 2) + 30;
  const dishes = Math.max(p.dishes, Math.min(whole(s.dishes, 1e7), dishCap));
  const prestige = Math.max(p.prestige || 0, whole(s.prestige, 99));   // times moved on; never goes back
  // every move makes dishes pay half as much again, so the allowance for each dish grows with it
  const coinCap = (first ? 0 : p.coins) + (dishes - p.dishes) * (400 + 200 * prestige) + (first ? played : elapsed) * 40 + 2000;
  const coins = Math.max(p.coins, Math.min(whole(s.coins, 1e10), coinCap));
  const rating = Math.max(1, Math.min(5, Number(s.rating) || 3));
  const reviews = Math.min(whole(s.reviews, 1e7), dishes * 2 + 20);

  const row = await env.DB.prepare('UPDATE players SET save = ?, dishes = ?, coins = ?, rating = ?, reviews = ?, prestige = ?, rev = rev + 1, updated = ? WHERE id = ? AND rev = ? RETURNING rev')
    .bind(save, dishes, coins, Math.round(rating * 100) / 100, reviews, prestige, t, p.id, p.rev).first();
  if (!row) return json({ error: 'This kitchen was saved from another PC.' }, 409);
  return json({ rev: row.rev, dishes, coins });
}

async function leaderboard(env, sort) {
  const by = { dishes: 'dishes DESC, coins DESC', coins: 'coins DESC, dishes DESC', rating: 'rating DESC, reviews DESC' }[sort] || 'dishes DESC, coins DESC';
  const where = sort === 'rating' ? `AND reviews >= ${MIN_REVIEWS}` : 'AND dishes > 0';
  const { results } = await env.DB.prepare(`SELECT chef, restaurant, dishes, coins, rating, reviews, prestige, premium FROM players WHERE hidden = 0 ${where} ORDER BY ${by} LIMIT 50`).all();
  return json({ rows: results, minReviews: MIN_REVIEWS });
}

// a Premium code typed into the game, or re-checked when it starts
async function premium(env, request, body, ip) {
  await limit(env, 'code:' + ip, 60, 3600, 'Too many tries. Wait an hour.');
  const signedIn = request.headers.get('authorization') ? await player(env, request).catch(() => null) : null;
  const refusal = await useCode(env, body.code, body.device, signedIn?.id);
  if (refusal) throw new Refused(refusal, 403);
  return json({ premium: true });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: HEADERS });
    const url = new URL(request.url), route = `${request.method} ${url.pathname}`;
    try {
      if (route === 'GET /') return json({ name: 'Farm2Table leaderboard', ok: true });
      if (route === 'GET /api/leaderboard') return await leaderboard(env, url.searchParams.get('sort'));
      if (route === 'GET /api/me') { const p = await player(env, request); return json({ chef: p.chef, restaurant: p.restaurant, rev: p.rev, save: p.save ? JSON.parse(p.save) : null }); }
      if (route === 'POST /discord') return await discord(env, request);
      if (request.method === 'POST') {
        const text = await request.text();
        if (text.length > MAX_SAVE + 4096) throw new Refused('Too large.', 413);
        let body; try { body = JSON.parse(text); } catch { throw new Refused('Bad request.'); }
        if (!body || typeof body !== 'object') throw new Refused('Bad request.');
        const ip = (await sign(env, 'ip:' + (request.headers.get('cf-connecting-ip') || 'local'))).slice(0, 24);   // the address itself is never stored
        if (url.pathname === '/api/register') return await register(env, body, ip);
        if (url.pathname === '/api/login') return await login(env, body, ip);
        if (url.pathname === '/api/sync') return await sync(env, request, body);
        if (url.pathname === '/api/premium') return await premium(env, request, body, ip);
      }
      return json({ error: 'Not found.' }, 404);
    } catch (e) {
      if (e instanceof Refused) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'The server had a problem.' }, 500);
    }
  }
};
