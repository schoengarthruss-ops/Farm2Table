'use strict';
// The map, walking and path finding. Coordinates are in tiles; the screen scale is applied only when drawing.
const TILE = 48, MW = 52, MH = 38;
// These describe whichever area you are in: useLayout() rewrites them in place, so everything that reads them follows.
const HOUSE = { x: 13, y: 13, w: 17, h: 14 };          // outer walls included
const DOORS = [[20, 13], [21, 13], [13, 20], [26, 26], [27, 26], [29, 18], [17, 29], [18, 29]];
const COOP = { x: 13, y: 3, w: 5, h: 6 }, PASTURE = { x: 20, y: 2, w: 9, h: 8 };
const GOATS = { x: 0, y: 0, w: 0, h: 0 };                 // only the mountain has a goat pen
// south of the restaurant: your cottage, the pig pen, the beehives and a second field
const COTTAGE = { x: 13, y: 29, w: 10, h: 7 }, STY = { x: 2, y: 30, w: 8, h: 6 };
const HIVE_POS = [[25, 31], [28, 31], [25, 34], [28, 34]];
const POND = { x: 32, y: 4, w: 7, h: 15 }, DOCK = { x: 30, y: 10, w: 5, h: 2 };
const JETTY = { x: 40, y: 4, w: 2, h: 2 }, PIER = { x: 45, y: 15, w: 5, h: 2 };   // by the river and out over the sea
const FIELDS = [{ x: 2, y: 3 }, { x: 32, y: 30 }];     // the first 24 plots, then the rest
const GUEST_DOOR = [26, 27], CHEF_SPAWN = [19, 16];
const WORKER_HOME = { farmer: [8, 11], rancher: [18, 11], fisher: [30, 12], prep: [17, 16], butcher: [16, 23], waiter: [22, 18], chef: [18, 24], stock: [22, 10] };

const solid = new Uint8Array(MW * MH);
const setSolid = (x, y, v = 1) => { if (x >= 0 && y >= 0 && x < MW && y < MH) solid[y * MW + x] = v; };
const walkable = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && !solid[y * MW + x];
const inRect = (x, y, r) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;

const plotPos = i => { const f = FIELDS[i < 24 ? 0 : 1], k = i < 24 ? i : i - 24; return { x: f.x + (k % 6), y: f.y + Math.floor(k / 6) * 2 }; };
const TABLE_POS = [[23, 16], [26, 16], [23, 19], [26, 19], [23, 22], [26, 22], [23, 24], [28, 22]];
const TREE_POS = [[2, 16], [5, 15], [8, 17], [3, 19], [6, 21], [2, 23], [9, 23], [5, 25]];
const ROCK_POS = [[33, 22], [36, 21], [34, 25], [37, 24], [31, 26], [38, 26]];

// Everything you can walk up to and use.
const STATIONS = {
  fridge:  { x: 14, y: 14, w: 1, h: 1, n: 'Fridge & pantry' },
  chop:    { x: 16, y: 14, w: 2, h: 1, n: 'Chopping board' },
  fish:    { x: 14, y: 17, w: 1, h: 2, n: 'Fish cleaning table' },
  butcher: { x: 14, y: 23, w: 1, h: 2, n: 'Butcher block' },
  stove:   { x: 16, y: 25, w: 3, h: 1, n: 'Stove' },
  counter: { x: 17, y: 19, w: 2, h: 2, n: 'Prep counter' },
  pass:    { x: 21, y: 17, w: 1, h: 5, n: 'Serving pass' },
  coop:    { x: 15, y: 9, w: 1, h: 1, n: 'Chicken coop' },
  pasture: { x: 24, y: 10, w: 1, h: 1, n: 'Cow pasture' },
  dock:    { x: 34, y: 10, w: 1, h: 2, n: 'Fishing dock' },
  river:   { x: 41, y: 4, w: 1, h: 2, n: 'River jetty' },
  pier:    { x: 49, y: 15, w: 1, h: 2, n: 'Sea pier' },
  market:  { x: 9, y: 12, w: 2, h: 1, n: 'Market stall' },
  bank:    { x: 17, y: 9, w: 3, h: 2, n: 'Bank' },
  sty:     { x: 5, y: 29, w: 1, h: 1, n: 'Pig pen' },
  apiary:  { x: 23, y: 30, w: 1, h: 1, n: 'Beehives' },
  goats:   { x: 0, y: 0, w: 0, h: 0, n: 'Goat pen', off: true },
  spring:  { x: 0, y: 0, w: 0, h: 0, n: 'Hot spring', off: true },
  takeaway: { x: 18, y: 14, w: 1, h: 1, n: 'Takeaway counter', city: true },
  cabletop:  { x: 0, y: 0, w: 0, h: 0, n: 'Cable car (ride down)', off: true },   // `off`: not in this area
  cablebase: { x: 0, y: 0, w: 0, h: 0, n: 'Cable car (ride up)', off: true },
  harvester: { x: 9, y: 3, w: 2, h: 2, n: 'Crop harvester' },
  sawmill: { x: 9, y: 15, w: 2, h: 2, n: 'Sawmill' },
  crusher: { x: 31, y: 21, w: 1, h: 2, n: 'Stone crusher' }
};

// ---- the layouts -------------------------------------------------------------
// An area lists only what stands somewhere other than on the farm.
const PLAN = { HOUSE, COOP, PASTURE, GOATS, COTTAGE, STY, POND, DOCK, JETTY, PIER, DOORS, HIVE_POS, TABLE_POS, TREE_POS, ROCK_POS, FIELDS, GUEST_DOOR, CHEF_SPAWN, WORKER_HOME, STATIONS };
const FARM = structuredClone(PLAN);
const LAYOUTS = {
  farm: {},
  city: {
    STATIONS: { market: { y: 9 } },   // on the pavement, not in the road
    // trees round the edge of the park and rocks in two rows, so the middle of each stays open
    TREE_POS: [[2, 15], [4, 15], [2, 18], [2, 21], [2, 24], [3, 26], [9, 23], [9, 26]],
    ROCK_POS: [[33, 22], [35, 22], [37, 22], [33, 25], [35, 25], [37, 25]]
  },
  // three terraces joined by stairs and a cable car: the lodge on top, the fields and pens in the middle, home below
  mountain: {
    HOUSE: { x: 16, y: 2, w: 17, h: 14 },
    DOORS: [[23, 2], [24, 2], [16, 9], [29, 15], [30, 15], [32, 7], [17, 29], [18, 29]],
    COOP: { x: 16, y: 18, w: 5, h: 6 }, PASTURE: { x: 22, y: 18, w: 9, h: 8 }, STY: { x: 32, y: 19, w: 8, h: 6 }, GOATS: { x: 41, y: 19, w: 6, h: 6 },
    HIVE_POS: [[34, 31], [37, 31], [34, 33], [37, 33]],
    POND: { x: 2, y: 3, w: 10, h: 10 }, DOCK: { x: 10, y: 7, w: 4, h: 2 }, JETTY: { x: 47, y: 21, w: 2, h: 2 }, PIER: { x: 0, y: 0, w: 0, h: 0 },
    FIELDS: [{ x: 2, y: 19 }, { x: 9, y: 19 }],
    GUEST_DOOR: [34, 7], CHEF_SPAWN: [22, 5],
    WORKER_HOME: { farmer: [8, 20], rancher: [24, 17], fisher: [14, 8], prep: [20, 5], butcher: [19, 12], waiter: [25, 7], chef: [21, 13], stock: [27, 17], forager: [39, 15] },
    TABLE_POS: [[26, 5], [29, 5], [26, 8], [29, 8], [26, 11], [29, 11], [26, 13], [31, 11]],
    TREE_POS: [[2, 29], [5, 30], [7, 29], [3, 32], [6, 33], [2, 35], [8, 32], [5, 35]],
    ROCK_POS: [[39, 4], [42, 4], [44, 5], [38, 8], [41, 8], [44, 8]],
    STATIONS: {
      fridge: { x: 17, y: 3 }, chop: { x: 19, y: 3 }, fish: { x: 17, y: 6 }, butcher: { x: 17, y: 12 }, stove: { x: 19, y: 14 }, counter: { x: 20, y: 8 }, pass: { x: 24, y: 6 }, takeaway: { x: 21, y: 3 },
      coop: { x: 18, y: 24 }, pasture: { x: 26, y: 26 }, sty: { x: 35, y: 18 }, dock: { x: 10, y: 7 }, river: { x: 48, y: 21 }, pier: { off: true },
      market: { x: 25, y: 29 }, bank: { x: 28, y: 29 }, apiary: { x: 32, y: 30 }, harvester: { x: 16, y: 25 }, sawmill: { x: 10, y: 30 }, crusher: { x: 45, y: 12 },
      cabletop: { x: 33, y: 4, w: 3, h: 3, off: false }, cablebase: { x: 36, y: 28, w: 3, h: 2, off: false }, goats: { x: 43, y: 18, w: 1, h: 1, off: false },
      spring: { x: 43, y: 30, w: 1, h: 1, off: false }
    }
  }
};
function useLayout(area) {
  const plan = LAYOUTS[area] || {};
  for (const [name, live] of Object.entries(PLAN)) {
    if (name === 'STATIONS') for (const k in live) { delete live[k].off; Object.assign(live[k], FARM.STATIONS[k], plan.STATIONS?.[k]); }
    else if (Array.isArray(live)) live.splice(0, live.length, ...structuredClone(plan[name] ?? FARM[name]));
    else Object.assign(live, structuredClone(plan[name] ?? FARM[name]));
  }
}

// is this station here at all, and have you got far enough for it?
const standing = s => !s.off && (!s.city || S.prestige > 0);

function buildMap() {
  solid.fill(0);
  useLayout(S.area);
  for (let x = 0; x < MW; x++) { setSolid(x, 0); setSolid(x, MH - 1); }
  for (let y = 0; y < MH; y++) { setSolid(0, y); setSolid(MW - 1, y); }
  const box = r => { for (let x = r.x; x < r.x + r.w; x++) for (let y = r.y; y < r.y + r.h; y++) if (x === r.x || y === r.y || x === r.x + r.w - 1 || y === r.y + r.h - 1) setSolid(x, y); };
  box(HOUSE); box(COOP); box(PASTURE); box(COTTAGE); box(STY); box(GOATS);
  for (const [x, y] of DOORS) setSolid(x, y, 0);
  for (let x = POND.x; x < POND.x + POND.w; x++) for (let y = POND.y; y < POND.y + POND.h; y++) setSolid(x, y);
  for (let x = 41; x < MW; x++) for (let y = 0; y < MH; y++) if (Shore.wet(x, y)) setSolid(x, y);
  for (const q of [DOCK, JETTY, PIER]) for (let x = q.x; x < q.x + q.w; x++) for (let y = q.y; y < q.y + q.h; y++) setSolid(x, y, 0);
  for (const [x, y] of [...Shore.solids(), ...(inCity() ? City.solids() : inMountain() ? Mountain.solids() : [])]) setSolid(x, y);
  for (const k in STATIONS) { const s = STATIONS[k]; if (!standing(s)) continue; for (let x = s.x; x < s.x + s.w; x++) for (let y = s.y; y < s.y + s.h; y++) setSolid(x, y); }
  for (const [x, y] of TREE_POS) setSolid(x, y);
  for (const [x, y] of ROCK_POS) setSolid(x, y);
  for (const [x, y] of TABLE_POS) setSolid(x, y);
  for (let i = 0; i < S.up.hives; i++) setSolid(...HIVE_POS[i]);
  for (const [x, y] of Home.solids()) setSolid(x, y);
}

// A* over the tile grid. `goals` is a set of acceptable tiles.
function findPath(sx, sy, goals) {
  const want = new Set(goals.map(([x, y]) => y * MW + x));
  if (!want.size) return null;
  const start = sy * MW + sx;
  const [gx, gy] = goals[0];
  const h = i => Math.abs((i % MW) - gx) + Math.abs(Math.floor(i / MW) - gy);
  const toll = inCity() ? i => (City.roadTile(i % MW, Math.floor(i / MW)) ? 0.25 : 0) : () => 0;   // the pavement when it costs nothing extra; cars stop for people, so crossing is safe
  const open = [start], came = new Map([[start, -1]]), cost = new Map([[start, 0]]);
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (cost.get(open[i]) + h(open[i]) < cost.get(open[bi]) + h(open[bi])) bi = i;
    const cur = open.splice(bi, 1)[0];
    if (want.has(cur)) { const path = []; for (let i = cur; i !== start; i = came.get(i)) path.push([i % MW, Math.floor(i / MW)]); return path.reverse(); }
    const cx = cur % MW, cy = Math.floor(cur / MW);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (!walkable(nx, ny)) continue;
      const n = ny * MW + nx, c = cost.get(cur) + 1 + toll(n);
      if (!cost.has(n) || c < cost.get(n)) { cost.set(n, c); came.set(n, cur); if (!open.includes(n)) open.push(n); }
    }
  }
  return null;
}
// Open tiles touching a rectangle: where you stand to use it.
function around(r) {
  const out = [];
  for (let x = r.x; x < r.x + r.w; x++) { if (walkable(x, r.y + r.h)) out.push([x, r.y + r.h]); if (walkable(x, r.y - 1)) out.push([x, r.y - 1]); }
  for (let y = r.y; y < r.y + r.h; y++) { if (walkable(r.x - 1, y)) out.push([r.x - 1, y]); if (walkable(r.x + r.w, y)) out.push([r.x + r.w, y]); }
  return out;
}
// Something that walks: the chef, a worker or a guest. Position is the centre of its feet, in tiles.
function walker(x, y, speed) { return { x: x + 0.5, y: y + 0.5, path: [], speed, face: 1, step: 0, then: null }; }
function sendTo(w, goals, then) {
  const p = findPath(Math.floor(w.x), Math.floor(w.y), goals);
  if (!p) return false;
  w.path = p; w.then = then || null;
  return true;
}
function walk(w, dt) {
  let left = w.speed * dt;
  while (w.path.length && left > 0) {
    const tx = w.path[0][0] + 0.5, ty = w.path[0][1] + 0.5, dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy);
    if (Math.abs(dx) > 0.05) w.face = Math.sign(dx);
    if (d > 0.05) w.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    if (d <= left) { w.x = tx; w.y = ty; w.path.shift(); left -= d; } else { w.x += dx / d * left; w.y += dy / d * left; left = 0; }
    w.step += dt;
  }
  if (!w.path.length && w.then) { const f = w.then; w.then = null; f(); }
}
