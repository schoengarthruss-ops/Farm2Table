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
  function fish(c, back, belly, spots, bars) {
    const edge = tone(back, -0.5);
    poly(c, [[24, 0], [46, -20], [40, 0], [46, 20]], tone(back, -0.1), edge, 2.4);
    poly(c, [[-10, -15], [6, -29], [16, -13]], tone(back, -0.15), edge, 2.2);
    c.beginPath(); c.moveTo(-45, 1); c.bezierCurveTo(-30, -24, 8, -22, 30, -2); c.quadraticCurveTo(8, 22, -22, 17); c.quadraticCurveTo(-38, 12, -45, 1); c.closePath();
    const g = c.createLinearGradient(0, -20, 0, 20); g.addColorStop(0, tone(back, -0.25)); g.addColorStop(0.45, back); g.addColorStop(1, belly);
    c.fillStyle = g; c.fill(); c.strokeStyle = edge; c.lineWidth = 2.6; c.stroke();
    if (bars) { c.save(); c.clip(); for (let i = 0; i < 6; i++) stroke(c, bars, 3.4, () => { c.moveTo(-17 + i * 8, -24); c.quadraticCurveTo(-13 + i * 8, -10, -18 + i * 8, 3); }); c.restore(); }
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

  // something to drink, in a tall glass
  const drink = (c, liquid) => {
    oval(c, 0, 41, 26, 8, 'rgba(40,16,0,.22)');
    poly(c, [[-23, -24], [23, -24], [17, 40], [-17, 40]], 'rgba(214,240,250,.85)', '#5a7a8c', 2.6);
    poly(c, [[-20, -14], [20, -14], [15.6, 37], [-15.6, 37]], liquid);
    oval(c, 0, -14, 20, 5, tone(liquid, 0.3), tone(liquid, -0.3), 1.2);
    stroke(c, 'rgba(255,255,255,.75)', 4.4, () => { c.moveTo(-15, -8); c.lineTo(-11.5, 32); });
  };
  const sprinkle = (c, x, y, rx, ry, n = 22, seed = 31) => specks(c, n, seed, x, y, rx, ry, '#4f9e36', 1.7);

  const DISHES = {
    mabel_toast(c) {
      plate(c);
      for (const [x, y, a] of [[-11, 5, -0.28], [10, -3, 0.2]]) {
        c.save(); c.translate(x, y); c.rotate(a);
        c.beginPath(); c.roundRect(-20, -15, 40, 30, 9); c.fillStyle = shade(c, 0, 0, 22, 17, '#e8a648'); c.fill(); c.strokeStyle = '#8c561a'; c.lineWidth = 2.2; c.stroke();
        c.beginPath(); c.roundRect(-14, -10, 28, 20, 6); c.fillStyle = '#f8d684'; c.fill();
        c.restore();
      }
      shape(c, [[-6, -12], [8, -11], [7, -1], [-7, -2]], '#fff0a0', '#c9a63a', 1.6); specks(c, 26, 81, 2, 0, 26, 12, '#fffdf4', 1.3); gloss(c, -18, -5, 8, 3, 0.55);
    },
    priya_salad(c) {
      bowl(c, '#e8708c');
      for (const [x, y, a, col] of [[-23, -4, -0.5, '#7fc445'], [-3, -11, 0.3, '#97d457'], [22, -4, 0.7, '#7fc445'], [-12, 2, 0.2, '#a6de62'], [13, 2, -0.3, '#8ccd4c']]) leaf(c, x, y, 18, 11, col, a, x + 20);
      for (const [x, y] of [[-18, -3], [7, -9], [19, 4], [-4, 6]]) food(c, 'chopped_strawberry', x, y, 0.3);
      for (const [x, y] of [[-8, -8], [8, 1], [-22, 5]]) ball(c, x, y, 5, 4, '#fff3cc', '#c9a63a', 1.1);
    },
    bruno_meatballs(c) {
      plate(c);
      shape(c, [[-34, 6], [-18, -9], [6, -13], [30, -4], [35, 11], [14, 22], [-14, 21], [-30, 17]], '#d8402c', '#8e1f14', 1.8);
      food(c, 'meatball', 0, 1, 0.92); for (const [x, y, a] of [[-4, -14, -0.6], [6, -12, 0.5]]) leaf(c, x, y, 11, 7, '#4f9c38', a, x + 3);
    },
    theo_stew(c) {
      bowl(c, '#3b72a8', '#e0662c');
      food(c, 'fish_fillet', -13, -2, 0.46); food(c, 'chopped_potato', 17, 1, 0.34); food(c, 'fish_fillet', 9, -7, 0.34); food(c, 'chopped_tomato', -2, 6, 0.28);
      sprinkle(c, 0, 0, 30, 9, 16); steam(c, 0, -16);
    },
    carmen_churros(c) {
      plate(c);
      food(c, 'churro', 2, -1, 1.04);
      ball(c, 27, 16, 11, 8, '#f4f6fa', '#6a6478', 1.8); oval(c, 27, 13, 8, 5, '#f0a81e', '#a8700a', 1.2); gloss(c, 24, 11, 3, 1.4, 0.8);
    },
    juniper_crumble(c) { oval(c, 0, 33, 40, 9, 'rgba(40,16,0,.22)'); food(c, 'crumble', 0, 0, 1.14); steam(c, 0, -22); },
    kenji_onigiri(c) {
      plate(c);
      for (const [x, y] of [[-17, 6], [17, 6], [0, -8]]) {
        shape(c, [[x, y - 17], [x + 8, y - 11], [x + 16, y + 6], [x + 11, y + 13], [x - 11, y + 13], [x - 16, y + 6], [x - 8, y - 11]], '#fbfaf4', '#a8a490', 2);
        specks(c, 14, 83 + x, x, y - 1, 9, 9, '#e4e0d0', 1.5);
        poly(c, [[x - 6, y + 1], [x + 6, y + 1], [x + 6, y + 13], [x - 6, y + 13]], '#22392a', '#10201a', 1.4);
      }
    },
    otto_pie(c) { oval(c, 0, 33, 40, 9, 'rgba(40,16,0,.22)'); food(c, 'shepherd', 0, 0, 1.14); steam(c, 0, -20); },
    grape_juice(c) { drink(c, '#7a2a90'); Food.grapes(c, 22, 22, 0.72); },
    goat_salad(c) {
      bowl(c, '#f4efe2');
      for (const [x, y, a, col] of [[-23, -4, -0.5, '#7fc445'], [-3, -11, 0.3, '#97d457'], [22, -4, 0.7, '#7fc445'], [-12, 2, 0.2, '#a6de62'], [13, 2, -0.3, '#8ccd4c']]) leaf(c, x, y, 18, 11, col, a, x + 40);
      for (const [x, y] of [[-24, 0], [-17, 6], [25, -1], [17, 7], [4, -13]]) ball(c, x, y, 5.4, 5.4, '#8a4ab4', '#3f1a5c', 1.2);
      for (const [x, y] of [[-8, -5], [11, -4], [1, 5]]) { ball(c, x, y + 3, 10, 6.4, '#e8dcc0'); oval(c, x, y, 10, 6.4, '#fffdf6', '#b8a47c', 1.4); }
      sprinkle(c, 0, -3, 26, 9);
    },
    mushroom_soup(c) {
      bowl(c, '#8a6a4a', '#dcc09a');
      stroke(c, '#fff4e0', 3, () => { c.moveTo(-22, 1); c.bezierCurveTo(-10, -9, 14, -8, 15, 2); c.bezierCurveTo(14, 8, -4, 8, -2, 2); });
      food(c, 'chopped_mushroom', -12, -2, 0.42); food(c, 'chopped_mushroom', 17, 2, 0.36); sprinkle(c, 0, 0, 30, 9, 12); steam(c, 0, -16);
    },
    herb_char(c) {
      plate(c);
      for (const [x, y] of [[-27, 9], [-19, 21], [-31, 21]]) ball(c, x, y, 9, 7, '#e8b85a', '#8a5a18', 1.8);
      food(c, 'char_fillet', 6, 4, 1.02); marks(c, 6, 3, 15); sprinkle(c, 5, -1, 30, 9, 26, 47); leaf(c, 27, -9, 10, 6, '#5cac3c', -0.5, 2); leaf(c, 31, -3, 8, 5, '#74b444', 0.4, 6);
    },
    risotto(c) {
      plate(c);
      ball(c, 0, 7, 32, 20, '#f4e2ac', '#b09048', 1.8); specks(c, 60, 71, 0, 6, 28, 16, '#fff8dc', 2);
      for (const [x, y] of [[-14, 3], [10, 0], [-2, 13], [19, 11]]) food(c, 'chopped_mushroom', x, y, 0.26);
      specks(c, 9, 73, 0, 4, 24, 13, '#ffd95c', 2.6); sprinkle(c, 0, 6, 26, 15, 14, 53); steam(c, 0, -16);
    },
    grape_tart(c) { plate(c); food(c, 'grape_tart', 0, 3, 1.04); },
    crayfish_boil(c) {
      plate(c, '#e8ecf4');
      for (const [x, y] of [[-30, 8], [28, 18]]) { ball(c, x, y, 9, 7.4, '#e8b85a', '#8a5a18', 1.8); }
      for (const [x, y, a] of [[24, -2, 0.15], [-26, 19, -1.3]]) { c.save(); c.translate(x, y); c.rotate(a); ball(c, 0, 0, 13, 8, '#ffca28', '#a8760a', 1.4); for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) oval(c, i * 4.4, j * 4, 1.8, 1.8, '#ffe98a'); c.restore(); }
      for (const [x, y, a] of [[-9, 7, -0.55], [12, 10, 0.6]]) { c.save(); c.translate(x, y); c.rotate(a); c.scale(0.5, 0.5); Food.crayfish(c, {}, {}, '#e0482c'); c.restore(); }
      sprinkle(c, 0, 10, 26, 13, 12, 59); steam(c, 0, -18);
    },
    grilled_eel(c) {
      plate(c, '#3a3f52');
      ball(c, 0, 10, 31, 18, '#f7f4ea', '#b3ab97', 1.6); specks(c, 46, 91, 0, 9, 26, 13, '#ffffff', 2);
      for (const [x, y, a] of [[-4, 1, -0.12], [4, 13, -0.06]]) { c.save(); c.translate(x, y); c.rotate(a); shape(c, [[-30, -1], [-20, -7], [12, -6], [31, -2], [30, 4], [10, 7], [-22, 6]], '#8a4418', '#431c06', 2); for (const k of [-16, -2, 12]) stroke(c, 'rgba(40,12,0,.55)', 2.6, () => { c.moveTo(k, -5); c.lineTo(k - 4, 5); }); gloss(c, -10, -3, 12, 2, 0.6, 0); c.restore(); }
      specks(c, 14, 17, 0, 5, 24, 8, '#fbf4e0', 1.4); leaf(c, 30, -3, 9, 6, '#5cac3c', -0.5, 2);
    },
    fondue(c) {
      oval(c, 0, 34, 38, 10, 'rgba(40,16,0,.22)');
      c.beginPath(); c.roundRect(34, -6, 18, 9, 4); c.fillStyle = '#7a1a12'; c.fill(); c.strokeStyle = '#3f0c08'; c.lineWidth = 2; c.stroke();
      bowl(c, '#c4382c', '#f6cf55');
      for (const d of [-1, 1]) { stroke(c, '#8d929d', 3, () => { c.moveTo(d * 8, 1); c.lineTo(d * 30, -34); }); stroke(c, '#5a3a20', 6, () => { c.moveTo(d * 24, -25); c.lineTo(d * 31, -36); }); poly(c, [[d * 8 - 7, -7], [d * 8 + 5, -10], [d * 8 + 8, 2], [d * 8 - 4, 5]], '#e8b866', '#8c561a', 2); shape(c, [[d * 8 - 6, -1], [d * 8 + 6, -3], [d * 8 + 4, 5], [d * 8, 10], [d * 8 - 3, 4]], '#f6cf55', '#c99a2a', 1.2); }
      steam(c, 0, -18);
    },
    herb_ribs(c) {
      plate(c);
      for (const [x, y] of [[-29, 15], [-19, 24], [30, 16]]) ball(c, x, y, 8, 6.4, '#e8b85a', '#8a5a18', 1.6);
      food(c, 'ribs', 2, 4, 1.08); sprinkle(c, 2, 2, 32, 12, 40, 37); leaf(c, 29, -8, 11, 6, '#5cac3c', -0.6, 2); leaf(c, 34, -1, 9, 5, '#74b444', 0.3, 6);
    },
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
    pizza(c) { plate(c); food(c, 'pizza', 0, 4, 1.05); },
    juice(c) {
      oval(c, 0, 41, 25, 8, 'rgba(40,16,0,.22)');
      stroke(c, '#4f9e36', 4, () => { c.moveTo(12, -20); c.quadraticCurveTo(20, -34, 18, -46); }); for (const [x, y, a] of [[14, -40, -0.7], [23, -38, 0.6], [17, -47, 0]]) leaf(c, x, y, 8, 4, '#66b443', a, 3);
      poly(c, [[-23, -24], [23, -24], [18, 40], [-18, 40]], 'rgba(214,240,250,.85)', '#5a7a8c', 2.6); poly(c, [[-20, -13], [20, -13], [16, 37], [-16, 37]], '#f58a22'); poly(c, [[2, -13], [20, -13], [16, 37], [2, 37]], '#e87812');
      oval(c, 0, -13, 20, 5, '#ffb45a', '#c96a0c', 1.4); stroke(c, 'rgba(255,255,255,.75)', 5, () => { c.moveTo(-14, -14); c.lineTo(-11, 32); });
      ball(c, -21, -23, 9, 8, '#f5912a', '#a5540d', 1.8); oval(c, -21, -23, 4.5, 4, null, '#ffd08c', 1.4);
    },
    smoothie(c) {
      oval(c, 0, 41, 24, 8, 'rgba(40,16,0,.22)');
      stroke(c, '#3f9ab8', 6, () => { c.moveTo(3, -8); c.lineTo(13, -46); });
      c.beginPath(); c.moveTo(-25, -20); c.bezierCurveTo(-28, 10, -13, 22, -15, 40); c.lineTo(15, 40); c.bezierCurveTo(13, 22, 28, 10, 25, -20); c.closePath(); c.fillStyle = shade(c, 0, 8, 27, 32, '#ff86a4'); c.fill(); c.strokeStyle = '#8a3450'; c.lineWidth = 2.6; c.stroke();
      oval(c, 0, -20, 25, 7, '#ffc4d2', '#8a3450', 2); for (const [x, y] of [[-12, -21], [-3, -18], [9, -21]]) oval(c, x, y, 3.4, 1.8, '#fff');
      stroke(c, 'rgba(255,255,255,.65)', 5, () => { c.moveTo(-18, -8); c.quadraticCurveTo(-17, 8, -10, 18); }); Food.berry(c, -23, -25, 10, -0.4);
    },
    pancakes(c) {
      plate(c); for (let i = 0; i < 4; i++) food(c, 'pancake', (i % 2) * 3 - 1, 13 - i * 8, 0.94);
      shape(c, [[-20, -14], [-4, -20], [14, -18], [25, -11], [20, -3], [23, 9], [15, 11], [12, -1], [-6, 0], [-9, 13], [-17, 12], [-19, -2]], 'rgba(176,84,16,.9)', '#6e3208', 1.6); gloss(c, 6, -13, 8, 2, 0.5);
      poly(c, [[-9, -17], [3, -22], [12, -17], [0, -11]], '#fff0a0', '#c99a10', 1.6); poly(c, [[-9, -17], [0, -11], [0, -6], [-9, -12]], '#ffe063', '#c99a10', 1.6); poly(c, [[0, -11], [12, -17], [12, -12], [0, -6]], '#f0c83c', '#c99a10', 1.6);
      Food.berry(c, 33, 19, 7, 0.4);
    },
    omelette(c) { plate(c); leaf(c, -26, 17, 13, 8, '#7fc445', -0.3, 4); leaf(c, 27, 18, 12, 8, '#97d457', 0.4, 6); food(c, 'omelette', 0, 6, 1.02); shape(c, [[-12, 14], [-4, 10], [8, 12], [16, 18], [4, 23], [-8, 21]], '#ffb92e', '#b9790c', 1.6); },
    cheesy_fries(c) {
      poly(c, [[-34, 0], [34, 0], [26, 38], [-26, 38]], '#d8483a', '#7a1a12', 2.6); for (const x of [-20, 0, 20]) poly(c, [[x - 5, 1], [x + 5, 1], [x + 4, 37], [x - 4, 37]], '#fbf3e2');
      fries(c, 2, -9, 13); fries(c, -2, -1, 11);
      shape(c, [[-29, -8], [-14, -20], [6, -17], [24, -14], [30, -4], [24, 3], [21, 15], [16, 4], [4, 3], [0, 19], [-6, 4], [-19, 3], [-22, 11], [-27, 1]], '#ffc93c', '#b07c0c', 2); gloss(c, -8, -12, 11, 3, 0.6, -0.1); specks(c, 9, 31, 0, -8, 23, 7, '#4f9e36', 1.8);
    },
    crab_cakes(c) { plate(c); leaf(c, -27, 5, 15, 10, '#97d457', -0.5, 4); food(c, 'crab_cake', -11, 13, 0.76); food(c, 'crab_cake', 13, 5, 0.76); oval(c, 27, 21, 11, 7, '#fff4d8', '#b99a60', 1.8); oval(c, 27, 20, 7.5, 4.4, '#ffb87c'); poly(c, [[-4, -12], [9, -21], [16, -9]], '#ffe25a', '#c99a10', 1.8); },
    sundae(c) {
      oval(c, 0, 43, 23, 6, 'rgba(40,16,0,.22)'); for (const [x, y, col] of [[-16, -4, '#fff3dc'], [16, -4, '#ffb0c6'], [0, -20, '#fff3dc']]) Tools.ice(c, x, y, 17, col);
      shape(c, [[-13, -28], [0, -37], [13, -28], [15, -17], [9, -9], [6, -19], [-2, -18], [-5, -8], [-11, -17]], '#d8203c', '#8a1428', 1.6);
      c.beginPath(); c.moveTo(-36, -2); c.bezierCurveTo(-31, 20, -13, 28, 0, 28); c.bezierCurveTo(13, 28, 31, 20, 36, -2); c.closePath(); c.fillStyle = 'rgba(206,234,248,.72)'; c.fill(); c.strokeStyle = '#5a7a8c'; c.lineWidth = 2.6; c.stroke(); stroke(c, 'rgba(255,255,255,.9)', 4, () => { c.moveTo(-28, 5); c.quadraticCurveTo(-23, 16, -13, 21); });
      poly(c, [[-4, 28], [4, 28], [4, 38], [-4, 38]], '#cfe6f2', '#5a7a8c', 2); oval(c, 0, 40, 19, 5, '#dff0f8', '#5a7a8c', 2.2); Food.berry(c, 1, -39, 8, 0.2);
    },
    tacos(c) {
      plate(c); for (const [x, y] of [[-15, 1], [13, 9]]) { c.save(); c.translate(x, y); c.beginPath(); c.ellipse(4, -2, 25, 22, 0, Math.PI, 0); c.closePath(); c.fillStyle = '#d9a95c'; c.fill(); c.strokeStyle = '#8c6428'; c.lineWidth = 2; c.stroke();
        for (const [lx, ly, col] of [[-14, -11, '#7fc445'], [0, -19, '#97d457'], [15, -12, '#7fc445']]) leaf(c, lx, ly, 11, 7, col, lx / 20, lx + 30); for (const [tx, ty] of [[-7, -17], [10, -18], [20, -8]]) ball(c, tx, ty, 5, 4.4, '#e2432d', '#8e1f14', 1.2); shape(c, [[-10, -16], [2, -21], [14, -13], [4, -8]], '#e8a63c', '#86520c', 1.6);
        c.beginPath(); c.ellipse(0, 3, 26, 22, 0, Math.PI, 0); c.quadraticCurveTo(0, 9, -26, 3); c.closePath(); c.fillStyle = shade(c, 0, -6, 27, 20, '#f4d08a'); c.fill(); c.strokeStyle = '#8c6428'; c.lineWidth = 2.4; c.stroke(); specks(c, 9, 32, 0, -5, 18, 9, 'rgba(160,100,35,.45)', 2); c.restore(); }
    },
    pie(c) { plate(c); food(c, 'pie', 0, 3, 1.04); steam(c, 0, -20); },
    bass(c) { plate(c); for (const [x, y] of [[-28, 12], [-14, 21], [28, 14]]) ball(c, x, y, 9, 7, '#e8b85a', '#8a5a18', 1.8); food(c, 'bass_fillet', 1, 2, 0.98); marks(c, 0, 1, 16); poly(c, [[-8, -7], [5, -15], [13, -4]], '#ffe25a', '#c99a10', 1.8); leaf(c, 22, -8, 10, 6, '#4f9e36', -0.5, 8); for (const [x, y] of [[9, 20], [-31, -1]]) oval(c, x, y, 6, 4, null, '#c07aa8', 2.4); },
    cake(c) {
      plate(c); c.beginPath(); c.moveTo(-30, -8); c.lineTo(-30, 13); c.bezierCurveTo(-30, 27, 30, 27, 30, 13); c.lineTo(30, -8); c.closePath(); c.fillStyle = shade(c, 0, 8, 32, 22, '#f2cc7c'); c.fill(); c.strokeStyle = '#a87430'; c.lineWidth = 2.2; c.stroke();
      for (const [lw, col] of [[7, '#fff8f2'], [2.6, '#e0405a']]) stroke(c, col, lw, () => { c.moveTo(-28, 7); c.bezierCurveTo(-24, 18, 24, 18, 28, 7); });
      ball(c, 0, -8, 31, 13, '#fff4ee', '#c9a294', 2); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; ball(c, Math.cos(a) * 24, -9 + Math.sin(a) * 9, 5.4, 4.6, '#ffb9cb', '#c4607c', 1.1); } Food.berry(c, -8, -16, 8, -0.3); Food.berry(c, 9, -16, 8, 0.3); Food.berry(c, 0, -10, 9, 0);
    },
    noodles(c) { bowl(c, '#3f7fb0', '#d99a3c'); c.save(); c.beginPath(); c.ellipse(0, -2, 37, 17, 0, 0, TAU); c.clip(); food(c, 'noodles', -2, 0, 1.06); c.restore(); shape(c, [[4, -14], [20, -16], [32, -7], [24, 2], [8, -1]], shade(c, 18, -7, 15, 9, '#f0c08c'), '#96603a', 1.8); for (const x of [13, 21]) stroke(c, 'rgba(150,90,45,.5)', 1.4, () => { c.moveTo(x, -14); c.lineTo(x - 2, -1); }); food(c, 'chopped_carrot', -21, -7, 0.44); for (const [x, y] of [[-6, -12], [-2, 6], [7, 8], [-13, 5]]) oval(c, x, y, 3, 2, null, '#4f9e36', 1.8); for (const d of [0, 6]) stroke(c, '#8a3a24', 3.4, () => { c.moveTo(4 + d, -4); c.lineTo(36 + d, -42); }); steam(c, -16, -20); },
    cheesecake(c) { plate(c); food(c, 'cheesecake', 0, 3, 1); leaf(c, 2, -15, 7, 4, '#4f9e36', -0.4, 7); },
    cider(c) {
      oval(c, 0, 41, 24, 8, 'rgba(40,16,0,.22)');
      stroke(c, '#d8483a', 5, () => { c.moveTo(4, -12); c.lineTo(17, -46); });
      poly(c, [[-22, -24], [22, -24], [17, 40], [-17, 40]], 'rgba(214,236,248,.55)', '#5a7a8c', 2.4);
      poly(c, [[-20, -12], [20, -12], [16, 37], [-16, 37]], '#e0961e', null); oval(c, 0, -12, 20, 5, '#f8c050', '#a8660a', 1.6);
      stroke(c, 'rgba(255,255,255,.65)', 4, () => { c.moveTo(-15, -6); c.lineTo(-12, 30); }); food(c, 'chopped_apple', -22, -25, 0.55);
    },
    corn_cob(c) { plate(c); food(c, 'corn', -2, 1, 0.92); food(c, 'corn', 4, 17, 0.92); poly(c, [[-8, -2], [6, -7], [13, 0], [-1, 5]], '#fff0a0', '#c99a10', 1.6); steam(c, 2, -18); },
    popcorn(c) {
      oval(c, 0, 40, 30, 8, 'rgba(40,16,0,.22)');
      for (let i = 0; i < 26; i++) { const a = i * 2.39, d = Math.sqrt(i / 26); ball(c, Math.cos(a) * 25 * d, -10 + Math.sin(a) * 17 * d - (1 - d) * 8, 9, 8, i % 3 ? '#fff6d8' : '#ffe9a0', '#c4a050', 1.2); }
      poly(c, [[-30, -4], [30, -4], [22, 40], [-22, 40]], '#fbf3e2', '#7a1a12', 2.6); for (const x of [-17, 1, 18]) poly(c, [[x - 6, -3], [x + 4, -3], [x + 2, 39], [x - 6, 39]], '#d8483a', null);
    },
    kappa(c) { plate(c); for (const [x, y] of [[-22, 6], [0, 1], [22, 6], [-11, 19], [12, 19]]) { ball(c, x, y + 3, 11, 9, '#22392a', '#10201a', 1.4); oval(c, x, y, 10, 7.4, '#fbf8ee', '#22392a', 2.4); oval(c, x, y, 4, 3, '#7cc444', '#2f8a34', 1.2); } leaf(c, 31, -6, 9, 6, '#5cac3c', -0.5, 2); },
    garlic_bread(c) { plate(c); for (const [x, y, a] of [[-17, 4, -0.35], [0, 9, -0.05], [18, 5, 0.3]]) { c.save(); c.translate(x, y); c.rotate(a); shape(c, [[-10, 14], [-12, -8], [-4, -17], [9, -14], [12, -4], [10, 14]], '#e8b45a', '#8c561a', 2.2); shape(c, [[-6, 9], [-7, -6], [0, -11], [7, -7], [7, 9]], '#ffe08a', null); specks(c, 7, 4 + x, 0, -1, 6, 8, '#6aa83a', 1.6); c.restore(); } steam(c, 0, -20); },
    apple_pie(c) { plate(c); food(c, 'apple_pie', 0, 3, 1.04); steam(c, 0, -20); },
    bacon_eggs(c) { plate(c); for (const [x, y] of [[-13, 3], [5, -1]]) { shape(c, [[x - 15, y], [x - 5, y - 11], [x + 10, y - 9], [x + 16, y + 3], [x + 4, y + 12], [x - 10, y + 10]], '#fffdf4', '#c9bfa8', 1.8); ball(c, x + 1, y, 6.6, 5.6, '#ffbb1c', '#d98a06', 1.4); } food(c, 'bacon', 9, 17, 0.62); },
    chowder(c) { bowl(c, '#b8602c', '#f8e6ac'); for (const [x, y] of [[-20, -2], [-6, 6], [12, -5], [22, 4], [2, -8], [-13, -8]]) ball(c, x, y, 4.4, 3.4, '#ffd23f', '#a8760a', 1); for (const [x, y] of [[-10, 2], [15, 7], [6, 1]]) ball(c, x, y, 5, 3.6, '#f4dc98', '#a8823a', 1); specks(c, 12, 9, 0, 0, 30, 9, '#4f9e36', 1.5); steam(c, 0, -14); },
    pumpkin_soup(c) { bowl(c, '#3f7f62', '#f08a1e'); stroke(c, '#fff0d0', 4, () => { for (let i = 0; i < 46; i++) { const a = i * 0.26, d = i / 46; const x = Math.cos(a) * 24 * d, y = Math.sin(a) * 9 * d; i ? c.lineTo(x, y) : c.moveTo(x, y); } }); for (const [x, y] of [[-22, -1], [18, 5], [8, -8]]) oval(c, x, y, 4, 2.2, '#8a9a3a', '#4a5a18', 1, 0.5); steam(c, 0, -14); },
    stir_fry(c) { bowl(c, '#4a5266', '#c98a3c'); specks(c, 40, 5, -6, -1, 24, 9, '#fbf8ee', 2.4); for (const [x, y, a, col] of [[-16, -3, -0.5, '#e8382c'], [0, -8, 0.3, '#4f9e36'], [17, -2, 0.9, '#f0b020'], [-6, 5, 0.1, '#4f9e36'], [12, 7, -0.6, '#e8382c']]) stroke(c, col, 6, () => c.arc(x, y + 5, 9, -2.2 + a, -0.8 + a)); for (const [x, y] of [[-21, 5], [6, 1], [23, 3]]) { oval(c, x, y, 5.4, 4, '#ff8c1e', '#a5540d', 1.2); oval(c, x, y, 2.4, 1.8, '#ffc060'); } steam(c, 0, -15); },
    hotdog(c) { plate(c); ball(c, 0, 14, 36, 12, '#d69243', '#8c561a', 2.2); ball(c, 0, 6, 34, 8, '#f4d08a', '#a9702a', 1.6); stroke(c, '#6a2410', 14, () => { c.moveTo(-32, 3); c.quadraticCurveTo(0, 9, 32, 0); }); stroke(c, '#c0552c', 11, () => { c.moveTo(-32, 3); c.quadraticCurveTo(0, 9, 32, 0); }); stroke(c, '#ffd23f', 3.4, () => { c.moveTo(-26, 2); for (let i = 0; i < 6; i++) c.quadraticCurveTo(-21 + i * 9.4, i % 2 ? 9 : -3, -17 + i * 9.4, 3); }); for (const [x, y] of [[-14, 1], [9, 3], [20, 0]]) oval(c, x, y, 3, 2, '#f4e8f8', '#b878c8', 1); },
    pork_dinner(c) { plate(c); for (const [x, y] of [[-28, 8], [-19, 19], [-30, 19]]) ball(c, x, y, 7, 5.6, '#f4dc98', '#a8823a', 1.4); food(c, 'pork_chop', 6, 4, 0.98); marks(c, 6, 3, 12); food(c, 'chopped_apple', 24, 19, 0.5); leaf(c, -16, -5, 9, 6, '#5cac3c', -0.5, 2); },
    pumpkin_pie(c) { plate(c); food(c, 'pumpkin_pie', 0, 3, 1.04); steam(c, 0, -20); },
    honey_wings(c) { plate(c); food(c, 'chicken_wings', 0, 6, 1.1); c.save(); c.globalAlpha = 0.62; shape(c, [[-24, -2], [-6, -12], [15, -9], [26, 3], [12, 10], [-12, 9]], '#f0a81e', null); c.restore(); specks(c, 16, 3, 0, 1, 22, 9, '#fbf4e0', 1.6); gloss(c, -10, -6, 9, 3, 0.7); leaf(c, 30, 14, 9, 6, '#5cac3c', 0.4, 2); },
    honey_cake(c) { plate(c); c.beginPath(); c.moveTo(-28, -6); c.lineTo(-28, 14); c.bezierCurveTo(-28, 27, 28, 27, 28, 14); c.lineTo(28, -6); c.closePath(); c.fillStyle = shade(c, 0, 8, 30, 22, '#d89a3c'); c.fill(); c.strokeStyle = '#8c561a'; c.lineWidth = 2.4; c.stroke(); stroke(c, '#fff3cf', 4, () => { c.moveTo(-27, 7); c.quadraticCurveTo(0, 20, 27, 7); }); ball(c, 0, -7, 29, 12, '#f2a81c', '#8a5a0a', 2); for (const [x, h] of [[-21, 13], [-6, 18], [12, 11], [23, 14]]) { stroke(c, '#f2a81c', 6, () => { c.moveTo(x, -2); c.lineTo(x, h - 4); }); } gloss(c, -11, -11, 11, 3.4, 0.6); food(c, 'chopped_apple', 0, -12, 0.34); },
    bacon_burger(c) { burger(c, true); c.save(); c.translate(0, 1); stroke(c, '#7a241c', 7, () => { c.moveTo(-36, -4); c.bezierCurveTo(-22, -11, -10, 1, 4, -5); c.bezierCurveTo(18, -11, 26, 0, 37, -6); }); stroke(c, '#c4443a', 4.4, () => { c.moveTo(-36, -4); c.bezierCurveTo(-22, -11, -10, 1, 4, -5); c.bezierCurveTo(18, -11, 26, 0, 37, -6); }); c.restore(); }

  };

  const veg = (c, kind, s = 0.3, dx = 0) => { c.save(); c.scale(s, s); c.translate(-360 - dx, -240); Food.veg(c, kind); c.restore(); };
  const ITEM = {
    tomato: c => veg(c, 'tomato', 0.3), lettuce: c => veg(c, 'lettuce', 0.27), onion: c => veg(c, 'onion', 0.28), carrot: c => veg(c, 'carrot', 0.19, 6),
    potato: c => veg(c, 'potato', 0.26), wheat: c => veg(c, 'wheat', 0.25, 8), strawberry: c => { oval(c, 0, 34, 32, 7, 'rgba(40,16,0,.2)'); Food.berry(c, -17, 11, 18, -0.3); Food.berry(c, 16, 9, 19, 0.25); },
    corn: c => veg(c, 'corn', 0.27), pumpkin: c => veg(c, 'pumpkin', 0.3), pepper: c => veg(c, 'pepper', 0.27), garlic: c => veg(c, 'garlic', 0.28), cucumber: c => veg(c, 'cucumber', 0.25), apple: c => veg(c, 'apple', 0.27),
    pork_side(c) {
      oval(c, 0, 32, 42, 10, 'rgba(40,16,0,.22)');
      shape(c, [[-42, -2], [-30, -26], [2, -30], [34, -22], [43, 4], [24, 30], [-10, 29], [-36, 20]], shade(c, 0, 0, 44, 32, '#ee969a'), '#8a3a44', 2.8);
      for (let i = 0; i < 4; i++) stroke(c, '#fbe6dc', 4, () => { c.moveTo(-22 + i * 13, -18 + i); c.quadraticCurveTo(-15 + i * 13, 0, -23 + i * 14, 17); });
      shape(c, [[-40, -5], [-28, -24], [0, -29], [22, -24], [0, -22], [-30, -6]], '#f8d8d0', '#b8787a', 1.8);
      ball(c, 30, 13, 8, 7, '#f4ead6', '#b89c7a', 2); gloss(c, -10, -10, 12, 4, 0.4);
    },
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
    grape: c => { oval(c, 0, 36, 28, 7, 'rgba(40,16,0,.2)'); Food.grapes(c, 0, 3, 1.35); },
    herbs: c => food(c, 'herbs', 0, 2, 1.3), mushroom: c => { oval(c, 0, 34, 34, 8, 'rgba(40,16,0,.2)'); food(c, 'mushroom', 0, 1, 1.3); },
    goat_milk(c) {
      oval(c, 0, 38, 27, 8, 'rgba(40,16,0,.22)');
      shape(c, [[-22, -8], [-13, -20], [13, -20], [22, -8], [23, 26], [18, 38], [-18, 38], [-23, 26]], shade(c, 0, 10, 26, 32, '#d9c49a'), '#7a5c30', 2.6);
      c.beginPath(); c.roundRect(-12, -34, 24, 15, 5); c.fillStyle = '#4d8f3a'; c.fill(); c.strokeStyle = '#24521f'; c.lineWidth = 2.4; c.stroke();
      oval(c, 0, 11, 16, 14, '#fbf6ea', '#7a5c30', 2);
      for (const d of [-1, 1]) { stroke(c, '#8a7a5a', 3, () => { c.moveTo(d * 3, 5); c.quadraticCurveTo(d * 8, -1, d * 11, 3); }); oval(c, d * 8, 10, 4.4, 2.2, '#c8c0b0', '#8a8070', 1, d * 0.3); }
      ball(c, 0, 12, 6, 7.4, '#f0ece4', '#8a8070', 1.4); oval(c, -2.4, 10, 1.1, 1.3, '#2a1a20'); oval(c, 2.4, 10, 1.1, 1.3, '#2a1a20'); stroke(c, '#8a8070', 2, () => { c.moveTo(0, 19); c.lineTo(0, 22); });
      stroke(c, 'rgba(255,255,255,.55)', 4, () => { c.moveTo(-17, -4); c.lineTo(-18, 28); });
    },
    crystal(c) {
      oval(c, 0, 33, 36, 9, 'rgba(40,16,0,.22)');
      for (const [x, y, w, h, a, col] of [[-19, 20, 11, 36, -0.42, '#6fd4e8'], [20, 22, 10, 30, 0.5, '#b98cf0'], [1, 24, 15, 56, 0.04, '#8ce0f0']]) {
        c.save(); c.translate(x, y); c.rotate(a);
        poly(c, [[-w, 0], [-w, -h * 0.66], [0, -h], [w, -h * 0.66], [w, 0], [0, 6]], col, tone(col, -0.5), 2.4);
        poly(c, [[-w, -h * 0.66], [0, -h], [0, 6], [-w, 0]], tone(col, 0.35), null); poly(c, [[-w * 0.35, -h * 0.72], [-w * 0.1, -h * 0.9], [-w * 0.1, -h * 0.2], [-w * 0.35, -h * 0.15]], 'rgba(255,255,255,.7)', null);
        c.restore();
      }
      shape(c, [[-34, 22], [-12, 18], [10, 21], [34, 23], [26, 33], [-4, 36], [-30, 32]], '#8f8da0', '#3a3848', 2.4);
    },
    char: c => fish(c, '#4f7a6c', '#f49a6a', '#ffd8c0'),
    eel(c) {
      const wave = (dy, lw, col) => stroke(c, col, lw, () => { c.moveTo(-36, -6 + dy); c.bezierCurveTo(-8, -26 + dy, 2, 26 + dy, 42, 6 + dy); });
      oval(c, 0, 28, 42, 8, 'rgba(40,16,0,.2)');
      wave(0, 17, '#33331c'); wave(0, 13, '#6a6a42'); wave(4, 4, '#c8c488');
      ball(c, -36, -6, 10, 8.4, '#6a6a42', '#33331c', 2.2); oval(c, -39, -8, 2.6, 2.6, '#f4e8b0'); oval(c, -39, -8, 1.3, 1.3, '#14202c'); stroke(c, '#33331c', 1.6, () => { c.moveTo(-46, -4); c.lineTo(-37, -2); });
    },
    crayfish: c => { oval(c, 0, 36, 34, 7, 'rgba(40,16,0,.2)'); c.save(); c.translate(0, 2); c.scale(0.86, 0.86); Food.crayfish(c); c.restore(); },
    sardine: c => fish(c, '#6f9ab8', '#e8f2f8'), trout: c => fish(c, '#8a9c5a', '#f2e4c0', '#4a3a20'),
    salmon: c => fish(c, '#d8705c', '#ffe0d4', '#7a2a30'), tuna: c => fish(c, '#3f5a98', '#c8d4e8'),
    carp: c => fish(c, '#d09a44', '#fbe8bc', '#7a4a18'), perch: c => fish(c, '#8ea84e', '#f4ecc4', null, 'rgba(50,70,24,.75)'), mackerel: c => fish(c, '#3f93a8', '#eef8fa', null, 'rgba(14,50,70,.8)'), bass: c => fish(c, '#8898a4', '#f4f8fa', '#4a5864'),
    crab: c => { oval(c, 0, 33, 38, 8, 'rgba(40,16,0,.2)'); c.save(); c.translate(0, 4); c.scale(0.92, 0.92); Food.crab(c); c.restore(); },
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
  for (const id of ['chopped_tomato', 'chopped_lettuce', 'chopped_onion', 'chopped_carrot', 'chopped_potato', 'flour', 'fish_fillet', 'salmon_fillet', 'bass_fillet', 'tuna_steak', 'crab_meat', 'chopped_strawberry', 'sponge', 'steak', 'ground_beef', 'ribs', 'chicken_breast', 'chicken_wings', 'drumsticks', 'bun', 'cheese', 'rice',
    'chopped_corn', 'chopped_pumpkin', 'chopped_pepper', 'chopped_garlic', 'chopped_cucumber', 'chopped_apple', 'bacon', 'sausage', 'pork_chop', 'honey',
    'chopped_herbs', 'chopped_mushroom', 'char_fillet', 'eel_fillet', 'crayfish_tail', 'goat_cheese']) {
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
