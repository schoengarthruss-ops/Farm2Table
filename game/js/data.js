'use strict';
// All the numbers that define the game live here, so balancing never means hunting through the code.
const DAY_SECONDS = 600;   // wages fall due once a day

const ITEMS = {
  tomato: { n: 'Tomato', i: '🍅', sell: 3 }, lettuce: { n: 'Lettuce', i: '🥬', sell: 3 }, onion: { n: 'Onion', i: '🧅', sell: 4 },
  carrot: { n: 'Carrot', i: '🥕', sell: 4 }, potato: { n: 'Potato', i: '🥔', sell: 4 }, wheat: { n: 'Wheat', i: '🌾', sell: 2 },
  strawberry: { n: 'Strawberry', i: '🍓', sell: 5 },
  egg: { n: 'Egg', i: '🥚', sell: 4 }, milk: { n: 'Milk', i: '🥛', sell: 6 }, feed: { n: 'Animal feed', i: '🥣', sell: 1 },
  corn: { n: 'Corn', i: '🌽', sell: 4 }, pumpkin: { n: 'Pumpkin', i: '🎃', sell: 7 }, pepper: { n: 'Bell pepper', i: '🫑', sell: 5 }, garlic: { n: 'Garlic', i: '🧄', sell: 4 }, cucumber: { n: 'Cucumber', i: '🥒', sell: 4 },
  apple: { n: 'Apple', i: '🍎', sell: 5 }, honey: { n: 'Honey', i: '🍯', sell: 11 },
  sardine: { n: 'Sardine', i: '🐟', sell: 6 }, trout: { n: 'Trout', i: '🐟', sell: 9 }, salmon: { n: 'Salmon', i: '🐠', sell: 18 }, tuna: { n: 'Tuna', i: '🐡', sell: 32 },
  carp: { n: 'Carp', i: '🐟', sell: 14 }, perch: { n: 'Perch', i: '🐟', sell: 8 }, mackerel: { n: 'Mackerel', i: '🐟', sell: 10 }, bass: { n: 'Sea bass', i: '🐟', sell: 24 }, crab: { n: 'Crab', i: '🦀', sell: 20 },
  chicken_whole: { n: 'Whole chicken', i: '🐔', sell: 30 }, beef_side: { n: 'Side of beef', i: '🐄', sell: 130 }, pork_side: { n: 'Side of pork', i: '🐖', sell: 85 },
  chopped_tomato: { n: 'Sliced tomato', i: '🍅', sell: 4, cut: true }, chopped_lettuce: { n: 'Chopped lettuce', i: '🥬', sell: 4, cut: true },
  chopped_onion: { n: 'Diced onion', i: '🧅', sell: 5, cut: true }, chopped_carrot: { n: 'Carrot coins', i: '🥕', sell: 5, cut: true },
  chopped_potato: { n: 'Potato fries', i: '🥔', sell: 5, cut: true }, flour: { n: 'Flour', i: '🌾', sell: 3, cut: true },
  chopped_strawberry: { n: 'Sliced strawberries', i: '🍓', sell: 6, cut: true },
  chopped_corn: { n: 'Corn kernels', i: '🌽', sell: 5, cut: true }, chopped_pumpkin: { n: 'Pumpkin chunks', i: '🎃', sell: 8, cut: true }, chopped_pepper: { n: 'Sliced pepper', i: '🫑', sell: 6, cut: true },
  chopped_garlic: { n: 'Minced garlic', i: '🧄', sell: 5, cut: true }, chopped_cucumber: { n: 'Cucumber slices', i: '🥒', sell: 5, cut: true }, chopped_apple: { n: 'Apple slices', i: '🍎', sell: 6, cut: true },
  fish_fillet: { n: 'Fish fillet', i: '🍥', sell: 9 }, salmon_fillet: { n: 'Salmon fillet', i: '🍣', sell: 16 }, tuna_steak: { n: 'Tuna steak', i: '🍱', sell: 28 },
  bass_fillet: { n: 'Sea bass fillet', i: '🍥', sell: 20 }, crab_meat: { n: 'Crab meat', i: '🦀', sell: 18 },
  chicken_breast: { n: 'Chicken breast', i: '🍗', sell: 12 }, chicken_wings: { n: 'Chicken wings', i: '🍗', sell: 10 }, drumsticks: { n: 'Drumsticks', i: '🍗', sell: 10 },
  bacon: { n: 'Bacon', i: '🥓', sell: 15 }, sausage: { n: 'Sausages', i: '🌭', sell: 14 }, pork_chop: { n: 'Pork chop', i: '🥩', sell: 19 },
  steak: { n: 'Steak', i: '🥩', sell: 24 }, ribs: { n: 'Ribs', i: '🍖', sell: 26 }, ground_beef: { n: 'Ground beef', i: '🧆', sell: 16 },
  rice: { n: 'Rice', i: '🍚', sell: 2 },   // grown on the farm, and sold at the city market
  bun: { n: 'Bread bun', i: '🍞', sell: 8 }, cheese: { n: 'Cheese', i: '🧀', sell: 16 }, sponge: { n: 'Sponge cake', i: '🍰', sell: 14 },
  // the mountain's own
  grape: { n: 'Grapes', i: '🍇', sell: 5 }, herbs: { n: 'Herbs', i: '🌿', sell: 4 }, mushroom: { n: 'Wild mushroom', i: '🍄', sell: 8 },
  goat_milk: { n: 'Goat milk', i: '🥛', sell: 8 }, goat_cheese: { n: 'Goat cheese', i: '🧀', sell: 18 },
  chopped_herbs: { n: 'Chopped herbs', i: '🌿', sell: 6, cut: true }, chopped_mushroom: { n: 'Sliced mushroom', i: '🍄', sell: 10, cut: true },
  char: { n: 'Arctic char', i: '🐟', sell: 22 }, eel: { n: 'Eel', i: '🐍', sell: 26 }, crayfish: { n: 'Crayfish', i: '🦞', sell: 18 },
  char_fillet: { n: 'Char fillet', i: '🍣', sell: 19 }, eel_fillet: { n: 'Eel fillet', i: '🍱', sell: 22 }, crayfish_tail: { n: 'Crayfish tail', i: '🦞', sell: 16 },
  wood: { n: 'Wood', i: '🪵', sell: 3, mat: true }, stone: { n: 'Stone', i: '🪨', sell: 4, mat: true }, crystal: { n: 'Crystal', i: '💎', sell: 15, mat: true }
};

// What the chopping board can do: raw -> prepared. `cuts` is how many guide lines you chop.
const CHOPS = {
  tomato: { out: 'chopped_tomato', cuts: 5, shape: 'tomato' }, lettuce: { out: 'chopped_lettuce', cuts: 6, shape: 'lettuce' },
  onion: { out: 'chopped_onion', cuts: 7, shape: 'onion' }, carrot: { out: 'chopped_carrot', cuts: 8, shape: 'carrot' },
  potato: { out: 'chopped_potato', cuts: 6, shape: 'potato' }, wheat: { out: 'flour', cuts: 6, shape: 'wheat' },
  strawberry: { out: 'chopped_strawberry', cuts: 5, shape: 'strawberry' },
  corn: { out: 'chopped_corn', cuts: 6, shape: 'corn' }, pumpkin: { out: 'chopped_pumpkin', cuts: 6, shape: 'pumpkin' }, pepper: { out: 'chopped_pepper', cuts: 6, shape: 'pepper' },
  garlic: { out: 'chopped_garlic', cuts: 8, shape: 'garlic' }, cucumber: { out: 'chopped_cucumber', cuts: 8, shape: 'cucumber' }, apple: { out: 'chopped_apple', cuts: 5, shape: 'apple' },
  herbs: { out: 'chopped_herbs', cuts: 8, shape: 'herbs' }, mushroom: { out: 'chopped_mushroom', cuts: 5, shape: 'mushroom' }
};
// Where to fish. Each water has its own catch. On the mountain the pond is a waterfall pool and the river a stream.
const WATERS = {
  pond:  { station: 'dock', n: 'Pond fishing', at: 'the dock on the pond', peak: { n: 'Pool fishing', at: 'the dock on the waterfall pool' } },
  river: { station: 'river', n: 'River fishing', at: 'the river jetty', peak: { n: 'Stream fishing', at: 'the stream jetty' } },
  sea:   { station: 'pier', n: 'Sea fishing', at: 'the sea pier' }
};
const FISH = {
  sardine:  { out: 'fish_fillet', n: 1, at: ['pond'], rod: 0, speed: 0.8, weight: 50, color: '#8fb3c7' },
  trout:    { out: 'fish_fillet', n: 2, at: ['pond', 'river'], rod: 0, speed: 1.05, weight: 34, color: '#9aa877' },
  carp:     { out: 'fish_fillet', n: 3, at: ['pond'], rod: 1, speed: 1.2, weight: 20, color: '#c79a4e' },
  perch:    { out: 'fish_fillet', n: 1, at: ['river'], rod: 0, speed: 0.9, weight: 36, color: '#8fa35a' },
  salmon:   { out: 'salmon_fillet', n: 2, at: ['river'], rod: 1, speed: 1.35, weight: 30, color: '#e8907a' },
  mackerel: { out: 'fish_fillet', n: 2, at: ['sea'], rod: 0, speed: 1.15, weight: 42, color: '#5f9fb0' },
  crab:     { out: 'crab_meat', n: 2, at: ['sea'], rod: 0, speed: 0.75, weight: 30, color: '#e8502c', shell: true },
  bass:     { out: 'bass_fillet', n: 2, at: ['sea'], rod: 1, speed: 1.4, weight: 24, color: '#93a3ad' },
  tuna:     { out: 'tuna_steak', n: 3, at: ['sea'], rod: 2, speed: 1.7, weight: 14, color: '#566f9e' },
  char:     { out: 'char_fillet', n: 2, at: [], rod: 0, speed: 1.15, weight: 30, color: '#5f877a' },
  crayfish: { out: 'crayfish_tail', n: 2, at: [], rod: 0, speed: 0.7, weight: 28, color: '#9a5434', shell: true },
  eel:      { out: 'eel_fillet', n: 2, at: [], rod: 1, speed: 1.45, weight: 22, color: '#6a6a42' }
};
// what swims where up the mountain; there is no sea, so the village stall sells what came from it
const PEAK_WATERS = { pond: ['trout', 'char', 'crayfish'], river: ['perch', 'salmon', 'eel'] };
const VILLAGE = { mackerel: 22, crab: 44, bass: 52, tuna: 70 };
const watersOf = k => Object.keys(WATERS).filter(w => (inMountain() ? !!PEAK_WATERS[w]?.includes(k) : FISH[k].at.includes(w)));
const waterText = w => (inMountain() && WATERS[w].peak) || WATERS[w];
const catchAt = water => Object.entries(FISH).filter(([k, f]) => watersOf(k).includes(water) && f.rod <= S.up.rod);
function rollCatch(water) {
  const pool = catchAt(water);
  let roll = Math.random() * pool.reduce((s, [, f]) => s + f.weight, 0);
  for (const [k, f] of pool) if ((roll -= f.weight) <= 0) return k;
  return pool[0][0];
}

// cook = seconds on a burner (0 = plated cold at the prep counter). unlock = dishes served before it appears.
const RECIPES = {
  salad:        { n: 'Garden Salad',     i: '🥗', price: 18, cook: 0,  unlock: 0,  need: { chopped_lettuce: 1, chopped_tomato: 1 } },
  eggs:         { n: 'Scrambled Eggs',   i: '🍳', price: 20, cook: 14, unlock: 0,  need: { egg: 2 } },
  soup:         { n: 'Tomato Soup',      i: '🍲', price: 30, cook: 18, unlock: 0,  need: { chopped_tomato: 2, chopped_onion: 1 } },
  juice:        { n: 'Carrot Juice',     i: '🧃', price: 24, cook: 0,  unlock: 2,  need: { carrot: 2 } },
  grilled_fish: { n: 'Grilled Fish',     i: '🐟', price: 36, cook: 18, unlock: 3,  need: { fish_fillet: 1, chopped_lettuce: 1 } },
  pancakes:     { n: 'Pancakes',         i: '🥞', price: 34, cook: 14, unlock: 5,  need: { flour: 1, egg: 1, milk: 1 } },
  shake:        { n: 'Farm Milkshake',   i: '🥤', price: 26, cook: 0,  unlock: 6,  need: { milk: 2 } },
  chips:        { n: 'Fish & Chips',     i: '🍟', price: 46, cook: 20, unlock: 8,  need: { fish_fillet: 1, chopped_potato: 2 } },
  smoothie:     { n: 'Strawberry Smoothie', i: '🍓', price: 38, cook: 0, unlock: 9, need: { chopped_strawberry: 2, milk: 1 } },
  wings:        { n: 'Crispy Wings',     i: '🍗', price: 44, cook: 20, unlock: 10, need: { chicken_wings: 1, flour: 1 } },
  drums:        { n: 'Glazed Drumsticks',i: '🍗', price: 46, cook: 20, unlock: 12, need: { drumsticks: 1, chopped_onion: 1 } },
  roast:        { n: 'Roast Chicken',    i: '🍽️', price: 58, cook: 24, unlock: 14, need: { chicken_breast: 1, chopped_carrot: 1, chopped_potato: 1 } },
  omelette:     { n: 'Cheese Omelette',  i: '🍳', price: 50, cook: 14, unlock: 16, need: { egg: 3, cheese: 1, chopped_onion: 1 } },
  steak:        { n: 'Steak Dinner',     i: '🥩', price: 68, cook: 22, unlock: 18, need: { steak: 1, chopped_potato: 1 } },
  cheesy_fries: { n: 'Cheesy Fries',     i: '🍟', price: 52, cook: 18, unlock: 20, need: { chopped_potato: 2, cheese: 1 } },
  burger:       { n: 'Beef Burger',      i: '🍔', price: 74, cook: 20, unlock: 22, need: { ground_beef: 1, bun: 1, chopped_lettuce: 1, chopped_tomato: 1 } },
  crab_cakes:   { n: 'Crab Cakes',       i: '🦀', price: 74, cook: 18, unlock: 24, need: { crab_meat: 2, egg: 1, flour: 1 } },
  sundae:       { n: 'Strawberry Sundae', i: '🍨', price: 56, cook: 0, unlock: 26, need: { milk: 2, chopped_strawberry: 1 } },
  tacos:        { n: 'Fish Tacos',       i: '🌮', price: 66, cook: 16, unlock: 28, need: { fish_fillet: 1, flour: 1, chopped_lettuce: 1, chopped_tomato: 1 } },
  ribs:         { n: 'BBQ Ribs',         i: '🍖', price: 84, cook: 28, unlock: 30, need: { ribs: 1, chopped_onion: 1 } },
  pie:          { n: 'Strawberry Pie',   i: '🥧', price: 76, cook: 26, unlock: 32, need: { flour: 2, chopped_strawberry: 2, egg: 1 } },
  salmon:       { n: 'Seared Salmon',    i: '🍣', price: 72, cook: 18, unlock: 35, need: { salmon_fillet: 1, chopped_carrot: 1 } },
  bass:         { n: 'Baked Sea Bass',   i: '🐟', price: 84, cook: 20, unlock: 38, need: { bass_fillet: 1, chopped_onion: 1, chopped_potato: 1 } },
  cake:         { n: 'Strawberry Cake',  i: '🍰', price: 92, cook: 0,  unlock: 42, need: { sponge: 1, milk: 1, chopped_strawberry: 2 } },
  cheeseburger: { n: 'Cheeseburger',     i: '🍔', price: 96, cook: 22, unlock: 45, need: { ground_beef: 1, bun: 1, cheese: 1, chopped_tomato: 1 } },
  surf:         { n: 'Surf & Turf',      i: '🦞', price: 165, cook: 26, unlock: 60, need: { steak: 1, tuna_steak: 1, chopped_carrot: 1 } },
  cider:        { n: 'Apple Cider',      i: '🍎', price: 32, cook: 0,  unlock: 4,  need: { chopped_apple: 2 } },
  corn_cob:     { n: 'Buttered Corn',    i: '🌽', price: 34, cook: 16, unlock: 6,  need: { corn: 2, milk: 1 } },
  popcorn:      { n: 'Popcorn',          i: '🍿', price: 24, cook: 12, unlock: 7,  need: { chopped_corn: 2 } },
  kappa:        { n: 'Cucumber Rolls',   i: '🍣', price: 42, cook: 0,  unlock: 11, need: { rice: 2, chopped_cucumber: 1 } },
  garlic_bread: { n: 'Garlic Bread',     i: '🥖', price: 46, cook: 14, unlock: 13, need: { bun: 1, chopped_garlic: 1, cheese: 1 } },
  apple_pie:    { n: 'Apple Pie',        i: '🥧', price: 70, cook: 26, unlock: 15, need: { flour: 2, chopped_apple: 2, egg: 1 } },
  bacon_eggs:   { n: 'Bacon & Eggs',     i: '🥓', price: 58, cook: 16, unlock: 17, need: { bacon: 2, egg: 2 } },
  chowder:      { n: 'Corn Chowder',     i: '🥣', price: 62, cook: 20, unlock: 19, need: { chopped_corn: 1, chopped_potato: 1, chopped_onion: 1, milk: 1 } },
  pumpkin_soup: { n: 'Pumpkin Soup',     i: '🎃', price: 60, cook: 20, unlock: 21, need: { chopped_pumpkin: 2, chopped_onion: 1, milk: 1 } },
  stir_fry:     { n: 'Veggie Stir Fry',  i: '🥘', price: 66, cook: 18, unlock: 25, need: { chopped_pepper: 1, chopped_carrot: 1, chopped_garlic: 1, rice: 1 } },
  hotdog:       { n: 'Farm Hot Dog',     i: '🌭', price: 68, cook: 18, unlock: 27, need: { sausage: 2, bun: 1, chopped_onion: 1 } },
  pork_dinner:  { n: 'Pork Chop Dinner', i: '🍖', price: 82, cook: 24, unlock: 33, need: { pork_chop: 1, chopped_apple: 1, chopped_potato: 1 } },
  pumpkin_pie:  { n: 'Pumpkin Pie',      i: '🥧', price: 82, cook: 26, unlock: 36, need: { flour: 2, chopped_pumpkin: 2, egg: 1 } },
  honey_wings:  { n: 'Honey Garlic Wings', i: '🍗', price: 86, cook: 20, unlock: 40, need: { chicken_wings: 1, honey: 1, chopped_garlic: 1 } },
  honey_cake:   { n: 'Honey Cake',       i: '🍯', price: 96, cook: 24, unlock: 48, need: { flour: 2, honey: 2, egg: 2 } },
  bacon_burger: { n: 'Bacon Cheeseburger', i: '🍔', price: 122, cook: 22, unlock: 55, need: { ground_beef: 1, bacon: 2, cheese: 1, bun: 1 } },
  // only city restaurants serve these
  sushi:        { n: 'Sushi Rolls',      i: '🍙', price: 88,  cook: 0,  unlock: 0, city: true, need: { rice: 2, fish_fillet: 1, chopped_carrot: 1 } },
  pizza:        { n: 'City Pizza',       i: '🍕', price: 108, cook: 24, unlock: 0, city: true, need: { flour: 2, chopped_tomato: 2, cheese: 1 } },
  noodles:      { n: 'Pulled Noodles',   i: '🍜', price: 98,  cook: 18, unlock: 0, city: true, need: { flour: 2, egg: 1, chicken_breast: 1, chopped_carrot: 1 } },
  cheesecake:   { n: 'Baked Cheesecake', i: '🍰', price: 112, cook: 22, unlock: 0, city: true, need: { cheese: 2, egg: 1, flour: 1, chopped_strawberry: 1 } },
  // only mountain lodges serve these
  grape_juice:  { n: 'Grape Juice',      i: '🍇', price: 40,  cook: 0,  unlock: 0, mountain: true, need: { grape: 3 } },
  goat_salad:   { n: 'Goat Cheese Salad', i: '🥗', price: 84, cook: 0,  unlock: 0, mountain: true, need: { chopped_lettuce: 1, goat_cheese: 1, grape: 1, chopped_herbs: 1 } },
  mushroom_soup: { n: 'Wild Mushroom Soup', i: '🍲', price: 92, cook: 20, unlock: 0, mountain: true, need: { chopped_mushroom: 2, chopped_onion: 1, milk: 1 } },
  herb_char:    { n: 'Herb Char',        i: '🐟', price: 100, cook: 18, unlock: 0, mountain: true, need: { char_fillet: 1, chopped_herbs: 1, chopped_potato: 1 } },
  risotto:      { n: 'Mushroom Risotto', i: '🍚', price: 104, cook: 24, unlock: 0, mountain: true, need: { rice: 2, chopped_mushroom: 2, cheese: 1 } },
  grape_tart:   { n: 'Grape Tart',       i: '🥧', price: 110, cook: 26, unlock: 0, mountain: true, need: { flour: 2, grape: 2, egg: 1 } },
  crayfish_boil: { n: 'Crayfish Boil',   i: '🦞', price: 112, cook: 22, unlock: 0, mountain: true, need: { crayfish_tail: 2, corn: 1, chopped_potato: 1, chopped_garlic: 1 } },
  grilled_eel:  { n: 'Grilled Eel',      i: '🍱', price: 118, cook: 20, unlock: 0, mountain: true, need: { eel_fillet: 1, rice: 2 } },
  fondue:       { n: 'Cheese Fondue',    i: '🫕', price: 128, cook: 22, unlock: 0, mountain: true, need: { cheese: 2, goat_cheese: 1, bun: 1, chopped_garlic: 1 } },
  herb_ribs:    { n: 'Herb Roast Ribs',  i: '🍖', price: 130, cook: 28, unlock: 0, mountain: true, need: { ribs: 1, chopped_herbs: 1, chopped_potato: 1 } },
  // family recipes: each is taught by the regular named in `family`, at three hearts
  mabel_toast:     { n: 'Mabel’s French Toast', i: '🍞', price: 66,  cook: 16, unlock: 0, family: 'mabel',   need: { bun: 1, egg: 1, milk: 1 } },
  priya_salad:     { n: 'Priya’s Berry Salad',  i: '🥗', price: 70,  cook: 0,  unlock: 0, family: 'priya',   need: { chopped_lettuce: 1, chopped_strawberry: 1, cheese: 1 } },
  bruno_meatballs: { n: 'Bruno’s Meatballs',    i: '🧆', price: 108, cook: 22, unlock: 0, family: 'bruno',   need: { ground_beef: 1, chopped_tomato: 2, chopped_garlic: 1 } },
  theo_stew:       { n: 'Theo’s Fish Stew',     i: '🍲', price: 92,  cook: 22, unlock: 0, family: 'theo',    need: { fish_fillet: 2, chopped_potato: 1, chopped_tomato: 1 } },
  carmen_churros:  { n: 'Carmen’s Churros',     i: '🥖', price: 86,  cook: 18, unlock: 0, family: 'carmen',  need: { flour: 2, egg: 1, honey: 1 } },
  juniper_crumble: { n: 'Juniper’s Crumble',    i: '🥧', price: 98,  cook: 24, unlock: 0, family: 'juniper', need: { chopped_apple: 2, flour: 1, honey: 1 } },
  kenji_onigiri:   { n: 'Kenji’s Rice Balls',   i: '🍙', price: 68,  cook: 0,  unlock: 0, family: 'kenji',   need: { rice: 3, fish_fillet: 1 } },
  otto_pie:        { n: 'Otto’s Shepherd’s Pie', i: '🥧', price: 120, cook: 26, unlock: 0, family: 'otto',   need: { ground_beef: 1, chopped_potato: 2, chopped_carrot: 1 } }
};
// Things you cook that are ingredients rather than dishes.
const PREPS = {
  bun:    { n: 'Bake bread bun', i: '🍞', cook: 16, need: { flour: 2, egg: 1 }, gives: { bun: 2 } },
  cheese: { n: 'Make cheese',    i: '🧀', cook: 16, need: { milk: 2 }, gives: { cheese: 2 } },
  sponge: { n: 'Bake sponge cake', i: '🍰', cook: 18, need: { flour: 2, egg: 2 }, gives: { sponge: 2 } },
  goat_cheese: { n: 'Make goat cheese', i: '🧀', cook: 16, need: { goat_milk: 2 }, gives: { goat_cheese: 2 }, mountain: true }
};

const CROPS = {
  tomato: { seed: 2, grow: 55, yield: 3 }, lettuce: { seed: 2, grow: 45, yield: 2 }, onion: { seed: 3, grow: 70, yield: 3 },
  carrot: { seed: 3, grow: 65, yield: 3 }, potato: { seed: 3, grow: 80, yield: 4 }, wheat: { seed: 2, grow: 50, yield: 4 },
  strawberry: { seed: 4, grow: 75, yield: 4 }, corn: { seed: 3, grow: 85, yield: 3 }, pumpkin: { seed: 5, grow: 120, yield: 2 }, pepper: { seed: 3, grow: 70, yield: 3 },
  garlic: { seed: 3, grow: 75, yield: 3 }, cucumber: { seed: 3, grow: 60, yield: 3 }, rice: { seed: 2, grow: 65, yield: 4 },
  grape: { seed: 4, grow: 90, yield: 4, mountain: true }, herbs: { seed: 3, grow: 55, yield: 3, mountain: true }
};
const ANIMALS = {
  chicken: { n: 'Chick', cost: 18, grow: 150, every: 55, product: 'egg', meat: 'chicken_whole' },
  cow:     { n: 'Calf',  cost: 95, grow: 300, every: 100, product: 'milk', meat: 'beef_side' },
  pig:     { n: 'Piglet', cost: 60, grow: 240, every: 0, product: null, meat: 'pork_side' },   // pigs are raised for meat only
  goat:    { n: 'Kid',   cost: 75, grow: 260, every: 90, product: 'goat_milk', meat: null, mountain: true }   // and goats for their milk
};
// What a carcass breaks down into, and the extra for a clean job by hand.
const MEAT = {
  chicken_whole: { parts: { chicken_breast: 2, chicken_wings: 2, drumsticks: 2 }, bonus: { chicken_wings: 1, drumsticks: 1 }, time: 10 },
  beef_side: { parts: { steak: 4, ribs: 3, ground_beef: 4 }, bonus: { steak: 2, ribs: 1, ground_beef: 2 }, time: 16 },
  pork_side: { parts: { bacon: 4, sausage: 4, pork_chop: 3 }, bonus: { bacon: 2, sausage: 1, pork_chop: 1 }, time: 13 }
};

const MAX_PLOTS = 42;

// Upgrades: costs[level] = [coins, wood, stone] to go from that level to the next.
const UPGRADES = {
  shoes:      { group: 'Chef', n: 'Running shoes', i: '👟', d: 'You walk 20% faster per level.', costs: [[110, 6, 4], [300, 16, 10], [750, 32, 24]] },
  burners:    { group: 'Kitchen', n: 'Extra burner', i: '🔥', d: 'Cook more dishes at once.', costs: [[120, 8, 6], [320, 16, 14], [700, 30, 26]] },
  stove:      { group: 'Kitchen', n: 'Better stove', i: '🍳', d: 'Cooks faster and is much harder to burn.', costs: [[180, 6, 10], [450, 14, 24], [950, 30, 45]] },
  axe:        { group: 'Chef', n: 'Sharper axe', i: '🪓', d: 'One swing fewer per level. The last level fells a tree in one swing, with gold every time.', costs: [[80, 4, 6], [220, 10, 16], [550, 22, 34]] },
  pick:       { group: 'Chef', n: 'Stronger pickaxe', i: '⛏️', d: 'One hit fewer per level. The last level breaks a rock in one hit, with gold every time.', costs: [[80, 6, 4], [220, 16, 10], [550, 34, 22]] },
  knives:     { group: 'Kitchen', n: 'Sharper knives', i: '🔪', d: 'Cutting is more forgiving and scores higher.', costs: [[90, 4, 6], [260, 8, 14], [600, 16, 28]] },
  fridge:     { group: 'Kitchen', n: 'Bigger fridge', i: '🧊', d: 'Holds more of each ingredient (20 / 40 / 80 / 150).', costs: [[100, 10, 8], [300, 22, 18], [800, 45, 40]] },
  tables:     { group: 'Dining room', n: 'More tables', i: '🪑', d: 'Seat more guests (2 / 4 / 6 / 8 tables).', costs: [[150, 20, 4], [400, 40, 10], [900, 70, 20]] },
  decor:      { group: 'Dining room', n: 'Décor', i: '🌻', d: 'Each level adds to every review.', costs: [[120, 10, 6], [300, 20, 14], [700, 35, 28], [1500, 60, 50]] },
  fame:       { group: 'Dining room', n: 'Popularity', i: '📣', d: 'Flyers and word of mouth: guests show up 20% more often per level.', costs: [[140, 8, 4], [350, 18, 10], [800, 36, 22], [1600, 60, 45]] },
  tray:       { group: 'Dining room', n: 'Serving tray', i: '🫓', d: 'Carry more plates at once (1 / 2 / 3).', costs: [[80, 8, 0], [280, 18, 4]] },
  plots:      { group: 'Farm', n: 'More farm plots', i: '🌱', d: '+3 plots (up to 42). Past 24 they are in the new field to the south-east.', need: 6, costs: [[60, 6, 0], [120, 10, 4], [220, 16, 8], [380, 22, 12], [600, 30, 18], [900, 40, 26], [1200, 45, 30], [1500, 50, 34], [1800, 55, 38], [2200, 60, 42], [2600, 65, 46], [3000, 70, 50]] },
  sty:        { group: 'Farm', n: 'Bigger pig pen', i: '🐖', d: 'Room for 2 / 4 / 6 pigs.', need: 0, costs: [[200, 20, 8], [520, 40, 20]] },
  hives:      { group: 'Farm', n: 'Beehives', i: '🐝', d: 'Each level puts up a hive in the meadow that fills with honey.', need: 0, costs: [[160, 16, 4], [300, 24, 8], [500, 34, 14], [780, 44, 22]] },
  sprinkler:  { group: 'Farm', n: 'Sprinklers', i: '💦', d: 'Crops water themselves.', costs: [[350, 20, 30]] },
  fertilizer: { group: 'Farm', n: 'Rich soil', i: '🪱', d: 'Crops grow 20% faster per level.', costs: [[130, 6, 6], [350, 14, 14], [800, 28, 28]] },
  coop:       { group: 'Farm', n: 'Bigger coop', i: '🐔', d: 'Room for 3 / 5 / 8 chickens.', costs: [[140, 18, 4], [400, 36, 12]] },
  barn:       { group: 'Farm', n: 'Bigger pasture', i: '🐄', d: 'Room for 1 / 2 / 4 cows.', costs: [[260, 25, 10], [650, 50, 24]] },
  goatpen:    { group: 'Farm', n: 'Bigger goat pen', i: '🐐', d: 'Room for 2 / 3 / 4 goats.', need: 0, mountain: true, costs: [[240, 22, 8], [600, 44, 22]] },
  rod:        { group: 'Fishing & gathering', n: 'Better rod', i: '🎣', d: 'Easier catches. Level 1 finds carp, salmon and sea bass; level 2 finds tuna.', peak: 'Easier catches. Level 1 finds salmon and eel.', costs: [[140, 10, 2], [450, 24, 10], [900, 40, 20]] },
  tools:      { group: 'Fishing & gathering', n: 'Axe and pick', i: '⛏️', d: 'More wood and stone from every swing.', costs: [[110, 6, 6], [380, 18, 18]] },
  harvester:  { group: 'Harvesters', n: 'Crop harvester', i: '🚜', d: 'Picks ripe crops and replants them for you. Higher levels work faster.', costs: [[500, 30, 25], [900, 45, 40], [1600, 70, 60]] },
  sawmill:    { group: 'Harvesters', n: 'Sawmill', i: '🪚', d: 'Makes wood on its own.', costs: [[220, 10, 15], [500, 20, 35], [1100, 35, 60]] },
  crusher:    { group: 'Harvesters', n: 'Stone crusher', i: '⚙️', d: 'Makes stone on its own.', costs: [[220, 15, 10], [500, 35, 20], [1100, 60, 35]] },
  // the lodge's own, paid partly in crystals from the cave: costs[level] = [coins, wood, stone, crystals]
  snowcellar: { group: 'Mountain', n: 'Snow cellar', i: '❄️', d: 'A larder packed with snow: the fridge holds half as much again per level.', need: 0, mountain: true, costs: [[400, 10, 30, 3], [900, 20, 60, 7]] },
  lantern:    { group: 'Mountain', n: 'Cave lantern', i: '🏮', d: 'Lights the seams: rocks often give a second crystal, and mushrooms come back sooner.', need: 0, mountain: true, costs: [[300, 16, 12, 2], [700, 30, 26, 5]] },
  hotspring:  { group: 'Mountain', n: 'Hot spring deck', i: '♨️', d: 'A deck by the hot spring. One soak a day: walk 30% faster and earn 10% more a dish until tomorrow.', need: 0, mountain: true, costs: [[600, 40, 40, 5]] }
};

const STAFF = {
  farmer:  { n: 'Farmer',    i: '🧑‍🌾', d: 'Waters, harvests and replants your plots.', hire: 200, wage: 30, unlock: 8,  color: '#4d8f3a' },
  rancher: { n: 'Rancher',   i: '🤠', d: 'Feeds the animals, gathers eggs and milk.', hire: 220, wage: 30, unlock: 12, color: '#a86b32' },
  fisher:  { n: 'Fisher',    i: '🎣', d: 'Fishes the pond, the river and the sea, wherever you are running short.', hire: 260, wage: 35, unlock: 14, color: '#3b82b8' },
  prep:    { n: 'Prep cook', i: '🔪', d: 'Chops vegetables and mills wheat.', hire: 300, wage: 40, unlock: 18, color: '#7a55a8' },
  butcher: { n: 'Butcher',   i: '🥩', d: 'Butchers meat and cleans fish.', hire: 380, wage: 50, unlock: 22, color: '#b33c3c' },
  waiter:  { n: 'Waiter',    i: '🤵', d: 'Carries finished plates to the tables.', hire: 300, wage: 40, unlock: 20, color: '#333a46' },
  chef:    { n: 'Line chef', i: '👨‍🍳', d: 'Cooks and plates whatever guests have ordered.', hire: 600, wage: 75, unlock: 30, color: '#d98a1f' },
  // only city restaurants can hire this one
  stock:   { n: 'Stock keeper', i: '🐮', d: 'Runs your livestock: buys chicks, calves and feed, raises them, and sends grown animals to the butcher when meat runs low. Always keeps some for eggs and milk.', hire: 800, wage: 70, unlock: 0, city: true, color: '#7d5a3c' },
  // and only the mountain lodge this one
  forager: { n: 'Forager',   i: '🍄', d: 'Picks mushrooms in the cave and breaks its rocks for stone, turning up the odd crystal.', hire: 500, wage: 55, unlock: 0, mountain: true, color: '#6a5a8a' }
};

// Rare visitors. `pay` multiplies the price, `patience` how long they wait, `weight` how much their review counts.
const VIPS = {
  critic:   { n: 'Basil', t: 'Food critic', i: '🧐', pay: 2, patience: 0.75, weight: 4, d: 'Pays double. The review counts four times toward your rating, good or bad.', look: { shirt: '#3a3550', hair: '#2f2420', hat: 'beret' } },
  royal:    { n: 'Queen Marigold', t: 'Royal visit', i: '👑', pay: 4, patience: 1, d: 'Orders your finest dish and pays four times the price.', look: { shirt: '#7a3fb0', hair: '#e0b64a', hat: 'crown' } },
  blogger:  { n: 'Penny', t: 'Food blogger', i: '📸', pay: 1.5, patience: 1, d: 'Earn 4 stars or better and a rush of guests follows.', look: { shirt: '#e0509a', hair: '#8a3b2a', hat: 'cap' } },
  gardener: { n: 'Old Alder', t: 'Retired farmer', i: '🎁', pay: 1.5, patience: 1.25, d: 'Earn 3 stars or better and receive a present of food or materials.', look: { shirt: '#4d8f3a', hair: '#cfd2d6', hat: 'straw' } }
};
// none before `after` dishes; at least `gap` ordinary guests between visits, then `chance` each arrival, certain by `sure`
const VIP = { after: 8, gap: 6, chance: 0.08, sure: 20 };

// Cosmetics for your chef: id: [name, price in coins (0 = yours already), colour]. Looks only.
const PREMIUM_ONLY = 'premium';   // in place of a price: for supporters, not for coins
const STYLE = {
  hat: { n: 'Hats', items: { chef: ['Chef hat', 0], none: ['No hat', 0], straw: ['Straw hat', 150], cap: ['Pink cap', 220], beret: ['Red beret', 350], cowboy: ['Cowboy hat', 600], tophat: ['Top hat', 1200], crown: ['Golden crown', 5000], goldtoque: ['Golden chef hat', PREMIUM_ONLY], halo: ['Halo', PREMIUM_ONLY] } },
  shirt: { n: 'Outfits', items: { white: ['Kitchen whites', 0, '#f4efe2'], red: ['Tomato red', 120, '#c4492f'], blue: ['Pond blue', 120, '#3b82b8'], green: ['Leaf green', 120, '#4d8f3a'], pink: ['Candy pink', 250, '#e46aa8'], purple: ['Plum', 250, '#7a3fb0'], black: ['Midnight', 500, '#3a3d4a'], gold: ['Solid gold', 2500, '#e8b429'], velvet: ['Royal velvet', PREMIUM_ONLY, '#5a2090'] } },
  apron: { n: 'Aprons', items: { none: ['No apron', 0], white: ['White apron', 0, '#f4efe2'], red: ['Red apron', 100, '#b5362a'], denim: ['Denim apron', 180, '#4a6a9a'], green: ['Garden apron', 180, '#3f7a34'], black: ['Black apron', 300, '#2b2b33'], gilded: ['Gilded apron', PREMIUM_ONLY, '#e8b429'] } },
  hairstyle: { n: 'Hair style', items: { short: ['Short', 0], long: ['Long', 100], ponytail: ['Ponytail', 100], spiky: ['Spiky', 180] } },
  hair: { n: 'Hair colour', items: { brown: ['Brown', 0, '#6b3d22'], black: ['Black', 0, '#2f2420'], ginger: ['Ginger', 0, '#c9732e'], blonde: ['Blonde', 0, '#e0b64a'], silver: ['Silver', 150, '#cfd2d6'], pink: ['Pink', 250, '#e86ab0'], blue: ['Blue', 250, '#3f7fd0'], green: ['Mint', 250, '#3fae7a'] } },
  skin: { n: 'Skin', items: { light: ['Light', 0, '#f2c196'], fair: ['Fair', 0, '#f6d3b0'], tan: ['Tan', 0, '#dca374'], brown: ['Brown', 0, '#a9724a'], deep: ['Deep', 0, '#75492e'] } },
  extra: { n: 'Extras', items: { none: ['Nothing', 0], glasses: ['Glasses', 120], moustache: ['Moustache', 180], shades: ['Sunglasses', 300], sparkle: ['Sparkle trail', PREMIUM_ONLY] } }
};

// How the restaurant looks. id: [name, price in coins (0 = yours already), how it is painted]. Looks only.
const planks = (a, b, line, hi) => ({ kind: 'planks', a, b, line, hi });
const tiles = (a, b, line) => ({ kind: 'check', a, b, line });
const bricks = (cap, capLine, mortar, face, hi, seam, side, sideDark, sideHi, kind = 'brick') => ({ kind, cap, capLine, mortar, face, hi, seam, side, sideDark, sideHi });
const DECOR = {
  floor: { n: 'Dining floor', items: {
    oak: ['Oak planks', 0, planks('#c07c42', '#b67138', '#8a4f26', '#d39256')],
    birch: ['Pale birch', 300, planks('#e2c08a', '#d8b47c', '#a98552', '#f0d4a4')],
    walnut: ['Dark walnut', 400, planks('#7a4a30', '#6d4029', '#452616', '#8f5c3e')],
    cherry: ['Cherry wood', 500, planks('#b0503a', '#a24532', '#6e2718', '#c8684e')],
    parquet: ['Parquet', 800, { kind: 'parquet', a: '#d69a55', b: '#b87838', line: '#7a4a22' }],
    carpet: ['Royal carpet', 1100, { kind: 'carpet', a: '#4a3478', b: '#6a4aa0', hi: '#e8c158' }],
    marble: ['White marble', 2000, { kind: 'marble', a: '#e9e7e2', b: '#bdbac0', line: '#a9a6ae' }],
    gold: ['Gold tiles', 6000, { kind: 'marble', a: '#e8bd4a', b: '#fbe58c', line: '#a87a1c' }],
    emerald: ['Emerald marble', PREMIUM_ONLY, { kind: 'marble', a: '#1f8a64', b: '#8fecc0', line: '#e8c158' }]
  } },
  kitchen: { n: 'Kitchen floor', items: {
    cream: ['Cream tiles', 0, tiles('#e6d6ae', '#d9c596', '#bfa878')],
    blue: ['Blue tiles', 300, tiles('#dcecf4', '#7fb0d4', '#5b86a8')],
    mint: ['Mint tiles', 300, tiles('#dff0e0', '#9ed0ac', '#72a684')],
    terracotta: ['Terracotta', 400, tiles('#d17a4c', '#bd6438', '#8a4224')],
    chess: ['Black and white', 600, tiles('#f2eee4', '#3f3f4a', '#8a8a92')],
    slate: ['Slate', 800, tiles('#7d838f', '#6c727e', '#50555f')]
  } },
  wall: { n: 'Walls', items: {
    brick: ['Red brick', 0, bricks('#d99a58', '#8a5428', '#3b2010', '#a4512f', '#bd6a42', '#6b2e18', '#c8844a', '#a86a34', '#dc9c5c')],
    white: ['Whitewash', 300, bricks('#c8955a', '#8a5428', '#b9b0a0', '#ece6d8', '#fbf8f0', '#b9b0a0', '#e4ddcc', '#bfb6a2', '#f6f1e4')],
    stone: ['Grey stone', 400, bricks('#b9bec8', '#6f747f', '#3f434c', '#8d929d', '#a9aeb9', '#565b66', '#9ba0ab', '#777c87', '#bcc1cb')],
    blue: ['Blue stripes', 600, bricks('#f4efe2', '#a89c84', '#2c4a72', '#3f6ea6', '#6d9ace', '#2c4a72', '#5b86b8', '#3f6ea6', '#8fb4dc', 'stripes')],
    green: ['Green panels', 700, bricks('#e0a564', '#8a5428', '#1f4a24', '#3f7a34', '#bfe0a4', '#24521f', '#5a9446', '#3f7a34', '#7cb864', 'panel')],
    candy: ['Candy stripes', 900, bricks('#ffffff', '#c0849c', '#a8476e', '#e46aa8', '#fbd3e6', '#a8476e', '#f08cbc', '#d65c98', '#fbb8d8', 'stripes')],
    night: ['Midnight brick', 1200, bricks('#6a6f8c', '#2f3248', '#14151f', '#33364f', '#4a4e70', '#1c1e2e', '#3f4360', '#2f3248', '#575c80')],
    gilded: ['Gilded', 5000, bricks('#fbe58c', '#a87a1c', '#5a1f34', '#8a2f4e', '#e8bd4a', '#c99a2e', '#e8bd4a', '#b8862a', '#fbe58c', 'panel')],
    velvet: ['Royal velvet', PREMIUM_ONLY, bricks('#fbe58c', '#a87a1c', '#2a1050', '#4a2080', '#e8bd4a', '#c99a2e', '#6a38a8', '#4a2080', '#9060d0', 'panel')]
  } },
  rug: { n: 'Rug', items: {
    red: ['Red rug', 0, { edge: '#8e2e1c', trim: '#e8c158', body: '#b04030' }],
    none: ['No rug', 0, null],
    blue: ['Blue rug', 250, { edge: '#22496e', trim: '#e6eef6', body: '#3b72a8' }],
    green: ['Green rug', 250, { edge: '#24521f', trim: '#e8c158', body: '#4d8f3a' }],
    purple: ['Purple rug', 400, { edge: '#3c2266', trim: '#f4d06a', body: '#7a3fb0' }],
    crest: ['Royal crest rug', PREMIUM_ONLY, { edge: '#2a0c40', trim: '#ffd84a', body: '#6a1e8e', check: '#8a32b0' }],
    picnic: ['Picnic rug', 500, { edge: '#8e2e1c', trim: '#f4efe2', body: '#f4efe2', check: '#c4492f' }]
  } }
};

// City delivery addresses: the shop doors along the top of the map (tile x).
const ADDRESSES = [{ x: 3, n: 'the florist' }, { x: 7, n: 'the bookshop' }, { x: 18, n: 'the barber' }, { x: 31, n: 'the toy shop' }, { x: 36, n: 'the bakery' }];

// Bonuses for dishes served: [dishes, coins, wood, stone]. After the last one, another every 500 dishes.
const MILESTONES = [[10, 100, 10, 8], [25, 250, 20, 15], [50, 500, 30, 25], [100, 1000, 50, 40], [200, 2000, 80, 60], [350, 3000, 100, 80], [500, 5000, 150, 120], [750, 6000, 180, 140], [1000, 10000, 250, 200]];
const milestone = i => MILESTONES[i] || [1000 + 500 * (i - MILESTONES.length + 1), 5000, 150, 120];

const GOALS = [
  { t: 'Walk to the farm (top left) and harvest your ripe crops.', done: s => s.seen.harvest },
  { t: 'Take a lettuce to the chopping board in the kitchen and chop it.', done: s => s.stats.chopped > 0 },
  { t: 'Chop a tomato too, then make a Garden Salad at the prep counter.', done: s => s.stats.cooked > 0 },
  { t: 'Flip the sign to OPEN (top bar, or press O).', done: s => s.seen.open },
  { t: 'Pick the plate up at the pass, then take it to your guest.', done: s => s.stats.dishes > 0 },
  { t: 'Catch a fish off the dock, then clean it at the fish table.', done: s => s.stats.cleaned > 0 },
  { t: 'Butcher a chicken: take one from the coop to the butcher block.', done: s => s.stats.butchered > 0 },
  { t: 'Chop wood and mine stone, then buy an upgrade.', done: s => Object.values(s.up).some(v => v > 0) },
  { t: 'Serve 8 dishes and hire your first worker.', done: s => Object.keys(s.staff).length > 0 },
  { t: 'Reach a 4.5-star restaurant with 50 dishes served.', done: s => s.stats.dishes >= 50 && s.rating >= 4.5 }
];
