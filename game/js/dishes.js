'use strict';
// A drawing of every dish and every ingredient, used on plates, in bubbles and in the menus.
// Keys are item ids ('tomato'), or 'd:' plus a recipe id ('d:salad'). Each is painted in a 100 x 100 box round 0,0.
const Dish = (() => {
  const TAU = Math.PI * 2;
  const { ball, gloss, smooth, shade, tone, stroke, specks, leaf } = Food;
  const oval = (c, x, y, rx, ry, fill, edge, lw = 2, turn = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.stroke(); } };
  const shape = (c, pts, fill, edge, lw = 2) => { smooth(c, pts); if (fill) { c.fillStyle = fill; c.fill(); } if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); } };
  const poly = (c, pts, fill, edge, lw = 2) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); } };
  const food = (c, id, x, y, s) => Food.item(c, id, x, y, s);

  function plate(c, rim = '#f4f6fa') {
    oval(c, 0, 20, 47, 27, 'rgba(40,16,0,.22)');
    ball(c, 0, 13, 47, 29, rim, '#6a6478', 2.4);
    oval(c, 0, 11, 37, 21.5, '#ffffff', '#c4cbdb', 1.6);
    gloss(c, -24, -2, 12, 3.6, 0.9, -0.35);
  }
  function bowl(c, color, liquid) {
    oval(c, 0, 33, 38, 11, 'rgba(40,16,0,.22)');
    c.beginPath(); c.moveTo(-45, 0); c.bezierCurveTo(-44, 30, -22, 36, 0, 36); c.bezierCurveTo(22, 36, 44, 30, 45, 0); c.closePath();
    c.fillStyle = shade(c, 0, 12, 46, 30, color); c.fill(); c.strokeStyle = tone(color, -0.5); c.lineWidth = 2.4; c.stroke();
    stroke(c, tone(color, 0.55), 3, () => { c.moveTo(-36, 16); c.quadraticCurveTo(0, 34, 36, 16); });
    oval(c, 0, 0, 45, 19, tone(color, 0.4), tone(color, -0.5), 2.4);
    oval(c, 0, 1, 37, 14, liquid || tone(color, -0.25));
  }

  // a whole fish, nose to the left
  function fish(c, back, belly, spots) {
    const edge = tone(back, -0.5);
    poly(c, [[24, 0], [46, -20], [40, 0], [46, 20]], tone(back, -0.1), edge, 2.4);
    poly(c, [[-10, -15], [6, -29], [16, -13]], tone(back, -0.15), edge, 2.2);
    c.beginPath(); c.moveTo(-45, 1); c.bezierCurveTo(-30, -24, 8, -22, 30, -2); c.quadraticCurveTo(8, 22, -22, 17); c.quadraticCurveTo(-38, 12, -45, 1); c.closePath();
    const g = c.createLinearGradient(0, -20, 0, 20); g.addColorStop(0, tone(back, -0.25)); g.addColorStop(0.45, back); g.addColorStop(1, belly);
    c.fillStyle = g; c.fill(); c.strokeStyle = edge; c.lineWidth = 2.6; c.stroke();
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) stroke(c, 'rgba(255,255,255,.45)', 1.4, () => c.arc(-10 + i * 11 + j * 5, -4 + j * 9, 5, -1.1, 1.1));
    if (spots) specks(c, 18, 7, 2, -7, 24, 8, spots, 1.6);
    stroke(c, edge, 2, () => { c.moveTo(-24, -13); c.quadraticCurveTo(-16, 0, -24, 14); });
    oval(c, -32, -3, 4.6, 4.6, '#fff', edge, 1.4); oval(c, -33, -3, 2.4, 2.4, '#14202c'); oval(c, -34, -4, 0.9, 0.9, '#fff');
    gloss(c, -8, -11, 14, 3.4, 0.5, 0.1);
  }
  function burger(c, cheesy) {
    plate(c);
    ball(c, 0, 19, 31, 9, '#d69243', '#8c561a', 2);
    ball(c, 0, 11, 30, 9.5, '#7a3a22', '#3f1a0c', 2);
    for (const x of [-18, -4, 12, 22]) stroke(c, 'rgba(30,10,0,.5)', 2.4, () => { c.moveTo(x, 8); c.lineTo(x - 5, 15); });
    if (cheesy) shape(c, [[-30, 3], [0, -2], [30, 3], [30, 8], [18, 16], [12, 8], [-14, 9], [-22, 18], [-27, 8]], '#ffc93c', '#a87d10', 1.8);
    shape(c, [[-35, 2], [-22, -4], [-8, 2], [8, -3], [22, 1], [35, -2], [30, 8], [14, 5], [-2, 10], [-18, 5], [-30, 9]], '#7cc444', '#35701f', 1.8);
    for (const x of [-15, 14]) { oval(c, x, -3, 17, 6.5, '#e2432d', '#8e1f14', 1.8); oval(c, x, -4, 11, 3.6, '#f5846a'); }
    c.beginPath(); c.moveTo(-32, -7); c.bezierCurveTo(-33, -40, 33, -40, 32, -7); c.quadraticCurveTo(0, 1, -32, -7); c.closePath();
    c.fillStyle = shade(c, 0, -20, 32, 19, '#e29c46'); c.fill(); c.strokeStyle = '#8c561a'; c.lineWidth = 2.4; c.stroke();
    for (const [x, y, a] of [[-18, -17, -0.6], [-7, -26, 0.3], [6, -22, -0.2], [17, -18, 0.7], [-2, -15, 0.5], [12, -29, -0.7]]) oval(c, x, y, 3.2, 1.8, '#fff0c4', 'rgba(120,70,10,.4)', 0.8, a);
    gloss(c, -15, -24, 9, 4, 0.55);
  }
  const fries = (c, x, y, n = 9) => { for (let i = 0; i < n; i++) { c.save(); c.translate(x + (i - n / 2) * 4.2, y + (i % 3) * 4 - 4); c.rotate((i - n / 2) * 0.17); c.beginPath(); c.roundRect(-3, -14, 6, 26, 2); c.fillStyle = i % 2 ? '#f6c94a' : '#ffdc6a'; c.fill(); c.strokeStyle = '#a4721a'; c.lineWidth = 1.4; c.stroke(); c.restore(); } };
  const marks = (c, x, y, w) => { for (let i = -1; i <= 1; i++) stroke(c, 'rgba(50,16,4,.55)', 3.4, () => { c.moveTo(x + i * w + 6, y - 9); c.lineTo(x + i * w - 6, y + 9); }); };
  const steam = (c, x, y) => { for (const d of [-9, 6]) stroke(c, 'rgba(255,255,255,.85)', 3, () => { c.moveTo(x + d, y); c.bezierCurveTo(x + d - 8, y - 7, x + d + 8, y - 11, x + d, y - 19); }); };

  const DISHES = {
    salad(c) {
      bowl(c, '#5b9bd0');
      for (const [x, y, a, col] of [[-24, -3, -0.5, '#7fc445'], [-2, -11, 0.3, '#97d457'], [23, -4, 0.7, '#7fc445'], [-12, 2, 0.2, '#a6de62'], [14, 1, -0.3, '#8ccd4c']]) leaf(c, x, y, 18, 11, col, a, x + 40);
      food(c, 'chopped_tomato', 2, -5, 0.78);
      for (const [x, y] of [[-19, -10], [18, -12], [6, 6]]) oval(c, x, y, 6, 4, null, '#b4689e', 2.4);
    },
    eggs(c) {
      plate(c);
      for (const [x, y, r] of [[-17, 9, 14], [3, 2, 17], [20, 11, 13], [-3, 17, 14], [6, -4, 11]]) { ball(c, x, y, r, r * 0.68, '#ffd23f', '#c98f10', 1.8); gloss(c, x - r * 0.35, y - r * 0.25, r * 0.28, r * 0.14, 0.7); }
      specks(c, 14, 3, 2, 6, 24, 13, '#3f8a2f', 1.5);
      poly(c, [[-42, 6], [-20, -20], [-8, -8]], '#e8b866', '#8c561a', 2.4); poly(c, [[-35, 3], [-21, -13], [-13, -6]], '#fbe0a4');
    },
    soup(c) {
      bowl(c, '#f4efe2', '#d8402c');
      stroke(c, '#ffd9c4', 3.5, () => { c.moveTo(-20, 2); c.bezierCurveTo(-12, -12, 16, -9, 14, 2); c.bezierCurveTo(12, 9, -6, 8, -3, 1); });
      leaf(c, 16, -2, 10, 6, '#4f9e36', -0.4, 3); leaf(c, 8, 4, 8, 5, '#5cac3c', 0.8, 5);
      for (const [x, y] of [[-25, 4], [24, 6], [-8, 10]]) oval(c, x, y, 3.4, 2.2, '#f08a66');
      steam(c, 0, -16);
    },
    grilled_fish(c) {
      plate(c);
      leaf(c, -22, 8, 20, 13, '#7fc445', -0.4, 4);
      shape(c, [[-30, 12], [-18, -2], [6, -7], [32, 2], [36, 10], [14, 22], [-14, 23]], shade(c, 2, 8, 34, 17, '#dfa060'), '#7a4416', 2.4);
      marks(c, 2, 8, 17); gloss(c, -8, 0, 12, 4, 0.45, -0.15);
      poly(c, [[20, -2], [44, -8], [40, 10]], '#ffe25a', '#c99a10', 2); stroke(c, '#fff6c0', 2, () => { c.moveTo(23, -1); c.lineTo(40, 7); c.moveTo(23, -1); c.lineTo(41, -3); });
    },
    shake(c) {
      oval(c, 0, 41, 26, 8, 'rgba(40,16,0,.22)');
      stroke(c, '#e0483c', 7, () => { c.moveTo(6, -10); c.lineTo(20, -46); });
      poly(c, [[-24, -16], [24, -16], [17, 40], [-17, 40]], 'rgba(214,240,250,.85)', '#5a7a8c', 2.6);
      poly(c, [[-21, -8], [21, -8], [16, 37], [-16, 37]], '#ffb8cc');
      stroke(c, 'rgba(255,255,255,.75)', 5, () => { c.moveTo(-15, -6); c.lineTo(-11, 32); });
      for (const [x, y, r] of [[-13, -17, 12], [12, -17, 12], [0, -24, 15]]) ball(c, x, y, r, r * 0.75, '#fff8f2', '#c4a8b4', 1.6);
      ball(c, -5, -38, 7, 7, '#e0303c', '#80141c', 1.6); stroke(c, '#4f7a2a', 2, () => { c.moveTo(-5, -44); c.quadraticCurveTo(-3, -52, 6, -52); });
    },
    chips(c) {
      plate(c);
      fries(c, -10, -2, 8);
      shape(c, [[-4, 16], [6, 0], [28, -4], [42, 6], [34, 18], [14, 24]], shade(c, 19, 10, 24, 14, '#e8a63c'), '#86520c', 2.4);
      specks(c, 34, 12, 20, 9, 19, 10, '#ffd27a', 1.6); gloss(c, 14, 3, 8, 3, 0.45);
      poly(c, [[-42, 14], [-14, 10], [-18, 26], [-36, 27]], '#e8483a', '#8a1c14', 2.2);
    },
    wings(c) {
      plate(c);
      stroke(c, '#8ccf5c', 7, () => { c.moveTo(-36, 14); c.lineTo(-10, 25); }); stroke(c, '#f08a24', 6, () => { c.moveTo(14, 26); c.lineTo(36, 14); });
      food(c, 'chicken_wings', 0, 3, 1.15);
    },
    drums(c) {
      plate(c);
      food(c, 'drumsticks', -12, 0, 0.9); food(c, 'drumsticks', 8, 12, 0.9);
      for (const [x, y] of [[-28, 18], [22, -4], [30, 10]]) oval(c, x, y, 7, 4, null, '#c07aa8', 2.6);
    },
    roast(c) {
      plate(c);
      for (const [x, y] of [[-27, 6], [-20, 17], [-7, 22]]) ball(c, x, y, 10, 8, '#e8b85a', '#8a5a18', 1.8);
      shape(c, [[-17, 3], [-4, -16], [20, -17], [35, -2], [28, 13], [4, 16]], shade(c, 9, -1, 27, 18, '#d98a3c'), '#7a4012', 2.6);
      gloss(c, 2, -9, 10, 4, 0.55, -0.3); specks(c, 14, 19, 10, 0, 17, 9, '#3f8a2f', 1.2);
      food(c, 'chopped_carrot', 24, 17, 0.55);
    },
    steak(c) {
      plate(c);
      fries(c, -24, 2, 6);
      shape(c, [[-10, 6], [-2, -12], [22, -15], [39, -2], [36, 15], [16, 22], [-4, 20]], shade(c, 14, 4, 26, 19, '#a85430'), '#4a1c0c', 2.8);
      marks(c, 14, 3, 14); ball(c, 15, 0, 7, 4.6, '#ffe36b', '#c99a10', 1.4); gloss(c, 2, -8, 9, 3.4, 0.4);
    },
    burger(c) { burger(c, false); },
    cheeseburger(c) { burger(c, true); },
    ribs(c) {
      plate(c);
      food(c, 'ribs', 0, 3, 1.1);
      for (const [x, y] of [[-32, 20], [32, 19]]) oval(c, x, y, 7, 4, null, '#c07aa8', 2.6);
    },
    salmon(c) {
      plate(c);
      for (const [x, y] of [[-30, 2], [-22, 17], [30, 17]]) ball(c, x, y, 8, 6.5, '#f08a24', '#a5540d', 1.6);
      food(c, 'salmon_fillet', 4, 4, 1.05); marks(c, 4, 2, 17);
      leaf(c, 25, -9, 11, 7, '#4f9e36', -0.6, 8);
    },
    surf(c) {
      plate(c, '#f0e0a8');
      food(c, 'steak', -14, 5, 0.82); food(c, 'tuna_steak', 20, -2, 0.8); food(c, 'chopped_carrot', 14, 20, 0.6);
      leaf(c, 2, -16, 13, 8, '#4f9e36', 0.2, 9);
    },
    sushi(c) { plate(c, '#3a3f52'); food(c, 'sushi', 0, 4, 1.05); },
    pizza(c) { plate(c); food(c, 'pizza', 0, 4, 1.05); }
  };

  const veg = (c, kind, s = 0.3, dx = 0) => { c.save(); c.scale(s, s); c.translate(-360 - dx, -240); Food.veg(c, kind); c.restore(); };
  const ITEM = {
    tomato: c => veg(c, 'tomato', 0.3), lettuce: c => veg(c, 'lettuce', 0.27), onion: c => veg(c, 'onion', 0.28), carrot: c => veg(c, 'carrot', 0.19, 6),
    potato: c => veg(c, 'potato', 0.26), wheat: c => veg(c, 'wheat', 0.25, 8),
    egg: c => { Food.egg(c, -13, 4, 19, 25, -0.2); Food.egg(c, 16, 10, 18, 23, 0.25); },
    milk(c) {
      oval(c, 0, 38, 26, 8, 'rgba(40,16,0,.22)');
      shape(c, [[-20, -14], [-12, -24], [12, -24], [20, -14], [22, 24], [18, 38], [-18, 38], [-22, 24]], shade(c, 0, 8, 24, 34, '#f8f6ee'), '#6a7a94', 2.6);
      c.beginPath(); c.roundRect(-11, -37, 22, 14, 4); c.fillStyle = '#3b82c8'; c.fill(); c.strokeStyle = '#1c4a80'; c.lineWidth = 2.4; c.stroke();
      oval(c, 0, 10, 16, 13, '#7fc4f0', '#3a6a98', 2); oval(c, -4, 8, 5, 4, '#fff'); oval(c, 6, 14, 3.6, 3, '#fff');
      stroke(c, 'rgba(255,255,255,.9)', 4, () => { c.moveTo(-15, -9); c.lineTo(-15, 27); });
    },
    feed(c) {
      oval(c, 0, 36, 36, 9, 'rgba(40,16,0,.22)');
      shape(c, [[-26, -12], [0, -18], [26, -12], [36, 28], [20, 38], [-20, 38], [-36, 28]], shade(c, 0, 12, 38, 28, '#d9ab6a'), '#7a4a1c', 2.6);
      poly(c, [[-24, -13], [-30, -28], [-8, -20], [0, -30], [10, -20], [30, -28], [24, -13]], '#c8955a', '#7a4a1c', 2.4);
      stroke(c, '#8a2a1c', 4, () => { c.moveTo(-23, -12); c.quadraticCurveTo(0, -6, 23, -12); });
      for (let i = 0; i < 12; i++) oval(c, -15 + (i % 4) * 10 + (i % 8 > 3 ? 5 : 0), 3 + (i / 4 | 0) * 9, 4, 4.6, '#ffd23f', '#a87a10', 1.4);
    },
    sardine: c => fish(c, '#6f9ab8', '#e8f2f8'), trout: c => fish(c, '#8a9c5a', '#f2e4c0', '#4a3a20'),
    salmon: c => fish(c, '#d8705c', '#ffe0d4', '#7a2a30'), tuna: c => fish(c, '#3f5a98', '#c8d4e8'),
    chicken_whole(c) {
      oval(c, 0, 30, 40, 10, 'rgba(40,16,0,.22)');
      for (const [x, d] of [[-26, -1], [26, 1]]) { stroke(c, '#c8895a', 13, () => { c.moveTo(x * 0.6, 14); c.lineTo(x, 27); }); stroke(c, '#f6cba2', 9, () => { c.moveTo(x * 0.6, 14); c.lineTo(x, 27); }); ball(c, x + d * 6, 30, 5, 5, '#f8ecd4', '#a48a64', 1.6); }
      ball(c, 0, 2, 34, 27, '#f4c49a', '#a86c40', 2.8);
      for (const d of [-1, 1]) shape(c, [[d * 30, -6], [d * 44, 6], [d * 38, 17], [d * 26, 10]], '#eeb88c', '#a86c40', 2.4);
      stroke(c, 'rgba(168,108,64,.6)', 2, () => { c.moveTo(0, -20); c.quadraticCurveTo(-4, 0, 0, 20); });
      gloss(c, -15, -13, 11, 6, 0.55);
    },
    beef_side(c) {
      oval(c, 0, 32, 42, 10, 'rgba(40,16,0,.22)');
      shape(c, [[-42, -4], [-28, -30], [4, -34], [36, -22], [42, 8], [20, 32], [-12, 30], [-36, 20]], shade(c, 0, -1, 44, 34, '#b83a34'), '#6a1a16', 2.8);
      for (let i = 0; i < 5; i++) stroke(c, '#f4dcc8', 4.5, () => { c.moveTo(-28 + i * 13, -22 + i); c.quadraticCurveTo(-20 + i * 13, -2, -30 + i * 14, 18); });
      shape(c, [[-38, -8], [-26, -28], [0, -33], [8, -27], [-14, -22], [-30, -2]], '#f7e3cb', '#a9785a', 1.8);
      ball(c, 28, 16, 8, 7, '#f4ead6', '#b89c7a', 2); gloss(c, -10, -12, 12, 4, 0.35);
    },
    wood(c) {
      oval(c, 0, 33, 42, 9, 'rgba(40,16,0,.22)');
      for (const [x, y] of [[-18, 14], [20, 14], [1, -12]]) {
        c.beginPath(); c.roundRect(x - 24, y - 14, 40, 28, 12); c.fillStyle = shade(c, x - 4, y, 24, 16, '#a86a34'); c.fill(); c.strokeStyle = '#4a2410'; c.lineWidth = 2.6; c.stroke();
        oval(c, x + 15, y, 10, 14, '#e8c080', '#4a2410', 2.6); oval(c, x + 15, y, 6, 9, null, '#b98542', 1.8); oval(c, x + 15, y, 2.4, 4, '#b98542');
        stroke(c, 'rgba(60,25,5,.5)', 1.8, () => { c.moveTo(x - 17, y - 5); c.lineTo(x - 1, y - 5); c.moveTo(x - 13, y + 5); c.lineTo(x + 3, y + 5); });
      }
    },
    stone(c) {
      oval(c, 0, 30, 42, 10, 'rgba(40,16,0,.22)');
      const rock = (pts, col) => { poly(c, pts, col, '#3a3848', 2.6); };
      rock([[-42, 24], [-36, -2], [-18, -12], [-2, 4], [-4, 28], [-26, 31]], '#8f8da0'); rock([[-6, 26], [-10, -4], [10, -28], [34, -16], [42, 14], [24, 30]], '#a6a4b8');
      poly(c, [[-10, -4], [10, -28], [14, -8]], '#c9c7da'); poly(c, [[14, -8], [34, -16], [42, 14]], '#8a889c'); poly(c, [[-36, -2], [-18, -12], [-20, 6]], '#b4b2c4');
      stroke(c, '#5a586c', 2, () => { c.moveTo(8, 0); c.lineTo(18, 9); c.lineTo(16, 18); });
    }
  };
  // prepared ingredients and cuts already have a drawing in food.js
  for (const id of ['chopped_tomato', 'chopped_lettuce', 'chopped_onion', 'chopped_carrot', 'chopped_potato', 'flour', 'fish_fillet', 'salmon_fillet', 'tuna_steak', 'steak', 'ground_beef', 'ribs', 'chicken_breast', 'chicken_wings', 'drumsticks', 'bun', 'cheese', 'rice']) {
    ITEM[id] = c => food(c, id, 0, 3, id === 'rice' || id === 'flour' ? 1.3 : 1.22);
  }

  const painterFor = key => (key.startsWith('d:') ? DISHES[key.slice(2)] : ITEM[key]);
  const has = key => !!painterFor(key);
  // paint `key` centred on x, y, `size` across
  function paint(c, key, x, y, size) {
    c.save(); c.translate(x, y); c.scale(size / 100, size / 100);
    const draw = painterFor(key);
    if (draw) draw(c); else Art.emoji(c, key, 0, 0, 72);
    c.restore();
  }
  const cache = new Map();
  const picture = key => {
    let cv = cache.get(key);
    if (!cv) { cv = Pix.canvas(128, 128); paint(cv.getContext('2d'), key, 64, 64, 122); cache.set(key, cv); }
    return cv;
  };
  // the smooth version, for bubbles and pictures on a canvas
  function draw(c, key, x, y, size) {
    if (!has(key)) { Art.emoji(c, key, x, y, size * 0.74); return; }
    const was = c.imageSmoothingEnabled; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(picture(key), x - size / 2, y - size / 2, size, size);
    c.imageSmoothingEnabled = was;
  }
  // the little pixel version that sits on a plate or a pan in the world
  function pixel(key, n) {
    const id = `${key}:${n}`;
    let cv = cache.get(id);
    if (cv) return cv;
    cv = Pix.canvas(n + 2, n + 2);
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(picture(key), 1, 1, n, n);
    const data = g.getImageData(0, 0, n + 2, n + 2), d = data.data;
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 120 ? 255 : 0;   // hard edges, like the rest of the pixel art
    g.putImageData(data, 0, 0); Pix.outline(cv, 0.6); cache.set(id, cv);
    return cv;
  }
  const urls = new Map();
  function url(key) {
    let u = urls.get(key);
    if (!u) urls.set(key, u = picture(key).toDataURL());
    return u;
  }
  const img = (key, cls = 'dish') => el('img', { class: cls, src: url(key), alt: '', draggable: 'false' });
  const html = (key, cls = 'dish') => `<img class="${cls}" src="${url(key)}" alt="">`;
  // which drawing goes with a name such as "Tomato Soup" or "Sliced tomato ×4"
  let names = null;
  function named(text) {
    names ||= [...Object.entries(RECIPES).map(([id, r]) => [r.n, 'd:' + id]), ...Object.entries(PREPS).map(([id, p]) => [p.n, id]), ...Object.entries(ITEMS).map(([id, i]) => [i.n, id])]
      .map(([n, k]) => [n.toLowerCase(), k]).sort((a, b) => b[0].length - a[0].length);
    const t = text.toLowerCase();
    return names.find(([n]) => t === n || t.startsWith(n + ' '))?.[1];
  }

  return { has, paint, draw, pixel, url, img, html, named };
})();
