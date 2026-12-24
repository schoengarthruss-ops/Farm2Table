'use strict';
// The saved game. Everything that must survive a restart is inside S; timers are in game seconds (S.t).
const SAVE_KEY = 'f2t.save.v1';

function freshState() {
  const s = {
    v: 1, t: 0, coins: 150, open: false, prestige: 0, area: 'farm', branches: [],
    inv: {}, up: {}, staff: {},
    plots: [], animals: [], burners: [], pass: [],
    hives: [], mastery: {}, pet: null, rain: false, petDay: 0, rested: 0, soaked: 0,
    regulars: {}, board: null, boardHidden: false, book: { fish: {}, found: {} }, dayPage: true, lastDay: null,
    home: { placed: [{ id: 'bed', x: 14, y: 30 }, { id: 'rug_red', x: 16, y: 32 }, { id: 'table', x: 20, y: 31 }], stored: { chair: 1 }, floor: 'birch', wall: 'white' },
    menu: { salad: true, eggs: true, soup: true },
    rating: 3, reviews: [], reviewCount: 0,
    stats: { dishes: 0, earned: 0, chopped: 0, cooked: 0, cleaned: 0, butchered: 0, caught: 0, lost: 0 },
    today: { day: 1, dishes: 0, earned: 0 },
    seen: {}, machine: {}, vips: {}, sinceVip: 0,
    room: { floor: 'oak', kitchen: 'cream', wall: 'brick', rug: 'red' }, milestones: 0,
    look: { hat: 'chef', shirt: 'white', apron: 'none', hairstyle: 'short', hair: 'brown', skin: 'light', extra: 'none' }, owned: {}
  };
  for (const k in UPGRADES) s.up[k] = 0;
  for (let i = 0; i < MAX_PLOTS; i++) s.plots.push({ crop: null, g: 0, water: false, last: null });
  // A head start: some ripe crops, two grown hens and a young cow.
  ['lettuce', 'lettuce', 'tomato', 'tomato', 'onion', 'potato'].forEach((c, i) => { s.plots[i] = { crop: c, g: 1, water: true, last: c }; });
  s.animals.push({ kind: 'chicken', age: 1, fed: 120, timer: 20, ready: true }, { kind: 'chicken', age: 1, fed: 120, timer: 0, ready: false },
    { kind: 'cow', age: 0.6, fed: 120, timer: 0, ready: false });
  s.inv = { egg: { n: 2, q: 0.7 }, feed: { n: 8, q: 1 } };
  return s;
}

// a save from before the collection book: fill it from what is in the fridge, in the ground and already served
function seedFound(raw) {
  const found = {}, mark = id => {
    const chop = Object.keys(CHOPS).find(k => CHOPS[k].out === id), fish = Object.keys(FISH).filter(k => FISH[k].out === id);
    if (chop) found[chop] = 1;
    else if (fish.length === 1) found[fish[0]] = 1;
    else if (CROPS[id] || FISH[id] || ['egg', 'milk', 'goat_milk', 'honey', 'apple', 'mushroom'].includes(id)) found[id] = 1;
  };
  Object.keys(raw.inv || {}).forEach(mark);
  for (const p of raw.plots || []) if (p.crop && p.g >= 1) mark(p.crop);
  for (const dish of Object.keys(raw.mastery || {})) if (RECIPES[dish]) Object.keys(RECIPES[dish].need).forEach(mark);
  return found;
}
function loadState(raw) {
  const base = freshState();
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return base;
  const s = Object.assign(base, raw);
  if (!raw.area) s.area = raw.prestige > 0 ? 'city' : 'farm';   // saves from before areas had names
  // a save from before old restaurants earned: list the places already moved on from
  if (!raw.branches) s.branches = Array.from({ length: s.prestige || 0 }, (_, i) => ({ area: i === 0 ? 'farm' : i === 1 || s.area !== 'mountain' ? 'city' : 'mountain', rating: 4 }));
  s.up = Object.assign(freshState().up, raw.up);
  s.look = Object.assign(freshState().look, raw.look);
  s.room = Object.assign(freshState().room, raw.room);
  s.stats = Object.assign(freshState().stats, raw.stats);
  s.home = Object.assign(freshState().home, raw.home);
  s.book = raw.book ? { fish: {}, found: {}, ...raw.book } : { fish: {}, found: seedFound(raw) };
  while (s.plots.length < MAX_PLOTS) s.plots.push({ crop: null, g: 0, water: false, last: null });
  return s;
}

let S = (() => { try { return loadState(JSON.parse(localStorage.getItem(SAVE_KEY))); } catch { return freshState(); } })();
let visiting = false;   // looking round an old restaurant: S is a throwaway copy then, and must never be saved
function save() { if (visiting) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch { } }

// ---- derived numbers -------------------------------------------------------
// Where you are (area) is separate from how many times you have moved (prestige, which sets pay and what is unlocked).
const inCity = () => S.area === 'city';
const inMountain = () => S.area === 'mountain';
const available = x => !x.mountain || inMountain();   // crops, animals, dishes and upgrades that only exist up there
// upgrades and workers cost more further on, to balance what the places you left keep paying
const AREA_PRICE = { farm: 1, city: 1.25, mountain: 1.5 };
const priced = coins => Math.round(coins * AREA_PRICE[S.area] / 5) * 5;
const upgradeCost = (id, level = S.up[id]) => { const c = UPGRADES[id].costs[level]; return c && [priced(c[0]), ...c.slice(1)]; };
const plotCount = () => 6 + S.up.plots * 3;
const burnerCount = () => 1 + S.up.burners;
const tableCount = () => 2 + S.up.tables * 2;
const fridgeCap = () => [20, 40, 80, 150][S.up.fridge] * (1 + 0.5 * S.up.snowcellar);
const traySize = () => 1 + S.up.tray;
const walkSpeed = () => 4.6 * (1 + 0.2 * S.up.shoes) * Premium.speed * (S.soaked === S.today.day ? 1.3 : S.rested === S.today.day ? 1.15 : 1);   // tiles a second
const cap = kind => kind === 'chicken' ? [3, 5, 8][S.up.coop] : kind === 'pig' ? [2, 4, 6][S.up.sty] : kind === 'goat' ? [2, 3, 4][S.up.goatpen] : [1, 2, 4][S.up.barn];

// ---- inventory: each stack keeps a count and an average quality 0..1 ------
const count = id => (S.inv[id] ? S.inv[id].n : 0);
const quality = id => (S.inv[id] ? S.inv[id].q : 0);
function give(id, n = 1, q = 0.7) {
  const have = S.inv[id] || { n: 0, q: 0 };
  const limit = ITEMS[id].mat ? 999 : fridgeCap();
  const add = Math.max(0, Math.min(n, limit - have.n));
  if (add > 0) { have.q = (have.q * have.n + q * add) / (have.n + add); have.n += add; S.inv[id] = have; S.book.found[id] = 1; }
  return add;
}
function take(id, n = 1) {
  if (count(id) < n) return false;
  if (!n) return true;   // some upgrades cost none of a material you may not hold at all
  S.inv[id].n -= n; if (S.inv[id].n <= 0) delete S.inv[id];
  return true;
}
const hasAll = need => Object.entries(need).every(([id, n]) => count(id) >= n);
function takeAll(need) {   // returns the average quality of what was used, or null if something is missing
  if (!hasAll(need)) return null;
  let q = 0, n = 0;
  for (const [id, k] of Object.entries(need)) { q += quality(id) * k; n += k; take(id, k); }
  return q / n;
}
function earn(c) { S.coins += c; S.stats.earned += c; S.today.earned += c; }
function spend(c) { if (S.coins < c) return false; S.coins -= c; return true; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
