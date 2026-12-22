'use strict';
// All the numbers that define the game live here, so balancing never means hunting through the code.
const DAY_SECONDS = 300;

const ITEMS = {
  tomato: { n: 'Tomato', i: '🍅', sell: 3 }, lettuce: { n: 'Lettuce', i: '🥬', sell: 3 }, onion: { n: 'Onion', i: '🧅', sell: 4 },
  carrot: { n: 'Carrot', i: '🥕', sell: 4 }, potato: { n: 'Potato', i: '🥔', sell: 4 }, wheat: { n: 'Wheat', i: '🌾', sell: 2 },
  egg: { n: 'Egg', i: '🥚', sell: 4 }, milk: { n: 'Milk', i: '🥛', sell: 6 }, feed: { n: 'Animal feed', i: '🌽', sell: 1 },
  sardine: { n: 'Sardine', i: '🐟', sell: 6 }, trout: { n: 'Trout', i: '🐟', sell: 9 }, salmon: { n: 'Salmon', i: '🐠', sell: 18 }, tuna: { n: 'Tuna', i: '🐡', sell: 32 },
  chicken_whole: { n: 'Whole chicken', i: '🐔', sell: 30 }, beef_side: { n: 'Side of beef', i: '🐄', sell: 130 },
  chopped_tomato: { n: 'Sliced tomato', i: '🍅', sell: 4, cut: true }, chopped_lettuce: { n: 'Chopped lettuce', i: '🥬', sell: 4, cut: true },
  chopped_onion: { n: 'Diced onion', i: '🧅', sell: 5, cut: true }, chopped_carrot: { n: 'Carrot coins', i: '🥕', sell: 5, cut: true },
  chopped_potato: { n: 'Potato fries', i: '🥔', sell: 5, cut: true }, flour: { n: 'Flour', i: '🌾', sell: 3, cut: true },
  fish_fillet: { n: 'Fish fillet', i: '🍥', sell: 9 }, salmon_fillet: { n: 'Salmon fillet', i: '🍣', sell: 16 }, tuna_steak: { n: 'Tuna steak', i: '🍱', sell: 28 },
  chicken_breast: { n: 'Chicken breast', i: '🍗', sell: 12 }, chicken_wings: { n: 'Chicken wings', i: '🍗', sell: 10 }, drumsticks: { n: 'Drumsticks', i: '🍗', sell: 10 },
  steak: { n: 'Steak', i: '🥩', sell: 24 }, ribs: { n: 'Ribs', i: '🍖', sell: 26 }, ground_beef: { n: 'Ground beef', i: '🧆', sell: 16 },
  bun: { n: 'Bread bun', i: '🍞', sell: 8 }, cheese: { n: 'Cheese', i: '🧀', sell: 16 },
  wood: { n: 'Wood', i: '🪵', sell: 3, mat: true }, stone: { n: 'Stone', i: '🪨', sell: 4, mat: true }
};

// What the chopping board can do: raw -> prepared. `cuts` is how many guide lines you chop.
const CHOPS = {
  tomato: { out: 'chopped_tomato', cuts: 5, shape: 'tomato' }, lettuce: { out: 'chopped_lettuce', cuts: 6, shape: 'lettuce' },
  onion: { out: 'chopped_onion', cuts: 7, shape: 'onion' }, carrot: { out: 'chopped_carrot', cuts: 8, shape: 'carrot' },
  potato: { out: 'chopped_potato', cuts: 6, shape: 'potato' }, wheat: { out: 'flour', cuts: 6, shape: 'wheat' }
};
const FISH = {
  sardine: { out: 'fish_fillet', n: 1, rod: 0, speed: 0.8, weight: 50, color: '#8fb3c7' },
  trout: { out: 'fish_fillet', n: 2, rod: 0, speed: 1.05, weight: 34, color: '#9aa877' },
  salmon: { out: 'salmon_fillet', n: 2, rod: 1, speed: 1.35, weight: 18, color: '#e8907a' },
  tuna: { out: 'tuna_steak', n: 3, rod: 2, speed: 1.7, weight: 9, color: '#566f9e' }
};

// cook = seconds on a burner (0 = plated cold at the prep counter). unlock = dishes served before it appears.
const RECIPES = {
  salad:        { n: 'Garden Salad',     i: '🥗', price: 18, cook: 0,  unlock: 0,  need: { chopped_lettuce: 1, chopped_tomato: 1 } },
  eggs:         { n: 'Scrambled Eggs',   i: '🍳', price: 20, cook: 14, unlock: 0,  need: { egg: 2 } },
  soup:         { n: 'Tomato Soup',      i: '🍲', price: 30, cook: 18, unlock: 0,  need: { chopped_tomato: 2, chopped_onion: 1 } },
  grilled_fish: { n: 'Grilled Fish',     i: '🐟', price: 36, cook: 18, unlock: 3,  need: { fish_fillet: 1, chopped_lettuce: 1 } },
  shake:        { n: 'Farm Milkshake',   i: '🥤', price: 26, cook: 0,  unlock: 6,  need: { milk: 2 } },
  chips:        { n: 'Fish & Chips',     i: '🍟', price: 46, cook: 20, unlock: 8,  need: { fish_fillet: 1, chopped_potato: 2 } },
  wings:        { n: 'Crispy Wings',     i: '🍗', price: 44, cook: 20, unlock: 10, need: { chicken_wings: 1, flour: 1 } },
  drums:        { n: 'Glazed Drumsticks',i: '🍗', price: 46, cook: 20, unlock: 12, need: { drumsticks: 1, chopped_onion: 1 } },
  roast:        { n: 'Roast Chicken',    i: '🍽️', price: 58, cook: 24, unlock: 14, need: { chicken_breast: 1, chopped_carrot: 1, chopped_potato: 1 } },
  steak:        { n: 'Steak Dinner',     i: '🥩', price: 68, cook: 22, unlock: 18, need: { steak: 1, chopped_potato: 1 } },
  burger:       { n: 'Beef Burger',      i: '🍔', price: 74, cook: 20, unlock: 22, need: { ground_beef: 1, bun: 1, chopped_lettuce: 1, chopped_tomato: 1 } },
  ribs:         { n: 'BBQ Ribs',         i: '🍖', price: 84, cook: 28, unlock: 30, need: { ribs: 1, chopped_onion: 1 } },
  salmon:       { n: 'Seared Salmon',    i: '🍣', price: 72, cook: 18, unlock: 35, need: { salmon_fillet: 1, chopped_carrot: 1 } },
  cheeseburger: { n: 'Cheeseburger',     i: '🍔', price: 96, cook: 22, unlock: 45, need: { ground_beef: 1, bun: 1, cheese: 1, chopped_tomato: 1 } },
  surf:         { n: 'Surf & Turf',      i: '🦞', price: 165, cook: 26, unlock: 60, need: { steak: 1, tuna_steak: 1, chopped_carrot: 1 } }
};
// Things you cook that are ingredients rather than dishes.
const PREPS = {
  bun:    { n: 'Bake bread bun', i: '🍞', cook: 16, need: { flour: 2, egg: 1 }, gives: { bun: 2 } },
  cheese: { n: 'Make cheese',    i: '🧀', cook: 16, need: { milk: 2 }, gives: { cheese: 2 } }
};

const CROPS = {
  tomato: { seed: 2, grow: 55, yield: 3 }, lettuce: { seed: 2, grow: 45, yield: 2 }, onion: { seed: 3, grow: 70, yield: 3 },
  carrot: { seed: 3, grow: 65, yield: 3 }, potato: { seed: 3, grow: 80, yield: 4 }, wheat: { seed: 2, grow: 50, yield: 4 }
};
const ANIMALS = {
  chicken: { n: 'Chick', cost: 18, grow: 150, every: 55, product: 'egg', meat: 'chicken_whole' },
  cow:     { n: 'Calf',  cost: 95, grow: 300, every: 100, product: 'milk', meat: 'beef_side' }
};

// Upgrades: costs[level] = [coins, wood, stone] to go from that level to the next.
const UPGRADES = {
  burners:    { group: 'Kitchen', n: 'Extra burner', i: '🔥', d: 'Cook more dishes at once.', costs: [[120, 8, 6], [320, 16, 14], [700, 30, 26]] },
  stove:      { group: 'Kitchen', n: 'Better stove', i: '🍳', d: 'Cooks faster and is much harder to burn.', costs: [[180, 6, 10], [450, 14, 24], [950, 30, 45]] },
  knives:     { group: 'Kitchen', n: 'Sharper knives', i: '🔪', d: 'Cutting is more forgiving and scores higher.', costs: [[90, 4, 6], [260, 8, 14], [600, 16, 28]] },
  fridge:     { group: 'Kitchen', n: 'Bigger fridge', i: '🧊', d: 'Holds more of each ingredient (20 / 40 / 80 / 150).', costs: [[100, 10, 8], [300, 22, 18], [800, 45, 40]] },
  tables:     { group: 'Dining room', n: 'More tables', i: '🪑', d: 'Seat more guests (2 / 4 / 6 / 8 tables).', costs: [[150, 20, 4], [400, 40, 10], [900, 70, 20]] },
  decor:      { group: 'Dining room', n: 'Décor', i: '🌻', d: 'Each level adds to every review.', costs: [[120, 10, 6], [300, 20, 14], [700, 35, 28], [1500, 60, 50]] },
  tray:       { group: 'Dining room', n: 'Serving tray', i: '🫓', d: 'Carry more plates at once (1 / 2 / 3).', costs: [[80, 8, 0], [280, 18, 4]] },
  plots:      { group: 'Farm', n: 'More farm plots', i: '🌱', d: '+3 plots (up to 24).', costs: [[60, 6, 0], [120, 10, 4], [220, 16, 8], [380, 22, 12], [600, 30, 18], [900, 40, 26]] },
  sprinkler:  { group: 'Farm', n: 'Sprinklers', i: '💦', d: 'Crops water themselves.', costs: [[350, 20, 30]] },
  fertilizer: { group: 'Farm', n: 'Rich soil', i: '🪱', d: 'Crops grow 20% faster per level.', costs: [[130, 6, 6], [350, 14, 14], [800, 28, 28]] },
  coop:       { group: 'Farm', n: 'Bigger coop', i: '🐔', d: 'Room for 3 / 5 / 8 chickens.', costs: [[140, 18, 4], [400, 36, 12]] },
  barn:       { group: 'Farm', n: 'Bigger pasture', i: '🐄', d: 'Room for 1 / 2 / 4 cows.', costs: [[260, 25, 10], [650, 50, 24]] },
  rod:        { group: 'Fishing & gathering', n: 'Better rod', i: '🎣', d: 'Easier catches. Level 1 finds salmon, level 2 finds tuna.', costs: [[140, 10, 2], [450, 24, 10], [900, 40, 20]] },
  tools:      { group: 'Fishing & gathering', n: 'Axe and pick', i: '⛏️', d: 'More wood and stone from every swing.', costs: [[110, 6, 6], [380, 18, 18]] },
  harvester:  { group: 'Harvesters', n: 'Crop harvester', i: '🚜', d: 'Picks ripe crops and replants them for you. Higher levels work faster.', costs: [[500, 30, 25], [900, 45, 40], [1600, 70, 60]] },
  sawmill:    { group: 'Harvesters', n: 'Sawmill', i: '🪚', d: 'Makes wood on its own.', costs: [[220, 10, 15], [500, 20, 35], [1100, 35, 60]] },
  crusher:    { group: 'Harvesters', n: 'Stone crusher', i: '⚙️', d: 'Makes stone on its own.', costs: [[220, 15, 10], [500, 35, 20], [1100, 60, 35]] }
};

const STAFF = {
  farmer:  { n: 'Farmer',    i: '🧑‍🌾', d: 'Waters, harvests and replants your plots.', hire: 200, wage: 30, unlock: 8,  color: '#4d8f3a' },
  rancher: { n: 'Rancher',   i: '🤠', d: 'Feeds the animals, gathers eggs and milk.', hire: 220, wage: 30, unlock: 12, color: '#a86b32' },
  fisher:  { n: 'Fisher',    i: '🎣', d: 'Catches fish all day.', hire: 260, wage: 35, unlock: 14, color: '#3b82b8' },
  prep:    { n: 'Prep cook', i: '🔪', d: 'Chops vegetables and mills wheat.', hire: 300, wage: 40, unlock: 18, color: '#7a55a8' },
  butcher: { n: 'Butcher',   i: '🥩', d: 'Butchers meat and cleans fish.', hire: 380, wage: 50, unlock: 22, color: '#b33c3c' },
  waiter:  { n: 'Waiter',    i: '🤵', d: 'Carries finished plates to the tables.', hire: 300, wage: 40, unlock: 20, color: '#333a46' },
  chef:    { n: 'Line chef', i: '👨‍🍳', d: 'Cooks and plates whatever guests have ordered.', hire: 600, wage: 75, unlock: 30, color: '#d98a1f' }
};

const GOALS = [
  { t: 'Walk to the farm (top left) and harvest your ripe crops.', done: s => s.seen.harvest },
  { t: 'Take a lettuce to the chopping board in the kitchen and chop it.', done: s => s.stats.chopped > 0 },
  { t: 'Chop a tomato too, then make a Garden Salad at the prep counter.', done: s => s.stats.cooked > 0 },
  { t: 'Flip the sign to OPEN (top bar, or press O).', done: s => s.seen.open },
  { t: 'Pick the plate up at the pass, then take it to your guest.', done: s => s.stats.dishes > 0 },
  { t: 'Catch a fish off the dock, then scale and fillet it at the fish table.', done: s => s.stats.cleaned > 0 },
  { t: 'Butcher a chicken: take one from the coop to the butcher block.', done: s => s.stats.butchered > 0 },
  { t: 'Chop wood and mine stone, then buy an upgrade.', done: s => Object.values(s.up).some(v => v > 0) },
  { t: 'Serve 8 dishes and hire your first worker.', done: s => Object.keys(s.staff).length > 0 },
  { t: 'Reach a 4.5-star restaurant with 50 dishes served.', done: s => s.stats.dishes >= 50 && s.rating >= 4.5 }
];
