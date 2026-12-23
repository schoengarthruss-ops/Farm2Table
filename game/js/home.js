'use strict';
// Your cottage south of the restaurant: furniture you buy and put where you like, a pet that follows you about,
// and the beehives in the meadow next door.
const Home = (() => {
  const N = 24, A = 2, TAU = Math.PI * 2;
  const { make, mix, dark, light: lit, noise } = Pix;
  const IN = { x: COTTAGE.x + 1, y: COTTAGE.y + 1, w: COTTAGE.w - 2, h: COTTAGE.h - 2 };   // the floor inside the walls
  const DOORWAY = [[17, IN.y], [18, IN.y]], WALL_Y = COTTAGE.y, MAILBOX = { x: 19, y: 28 };

  // ---- furniture -------------------------------------------------------------
  // kind: floor (stands on the boards), rug (lies under things), wall (hangs on the back wall). `lift` is art pixels above its footprint.
  const wood = '#a86a34';
  const slab = (k, x, y, w, h, col) => { k.box(x, y, w, h, col); k.p(x + 1, y + 1, w - 2, 1, lit(col, 0.35)); k.p(x + 1, y + h - 2, w - 2, 1, dark(col, 0.25)); };
  const rug = (body, edge, trim) => k => {
    const W = 72, H = 48;
    k.p(3, 3, W - 6, H - 6, edge); k.p(5, 5, W - 10, H - 10, trim); k.p(7, 7, W - 14, H - 14, edge); k.p(9, 9, W - 18, H - 18, body);
    for (let x = 16; x < W - 14; x += 12) { k.poly([[x, H / 2 - 7], [x + 6, H / 2], [x, H / 2 + 7], [x - 6, H / 2]], trim); k.p(x - 1, H / 2 - 1, 3, 3, edge); }
    for (let y = 5; y < H - 5; y += 3) { k.p(0, y, 3, 1, trim); k.p(W - 3, y, 3, 1, trim); }
  };
  const FURN = {
    bed: { n: 'Cosy bed', i: '🛏️', cost: [220, 14, 0], w: 1, h: 2, lift: 8, comfort: 6, draw: k => {
      slab(k, 2, 2, 20, 16, wood); slab(k, 3, 10, 18, 44, '#f4efe2'); slab(k, 5, 12, 14, 9, '#ffffff');
      slab(k, 3, 24, 18, 30, '#c4492f'); k.p(4, 25, 16, 3, '#f4efe2'); for (let y = 32; y < 50; y += 8) for (let x = 6; x < 18; x += 8) k.p(x, y, 4, 4, '#e8715a'); slab(k, 2, 50, 20, 6, wood);
    } },
    table: { n: 'Side table', i: '🪵', cost: [60, 6, 0], w: 1, h: 1, lift: 6, comfort: 2, draw: k => {
      for (const x of [4, 17]) k.p(x, 18, 3, 11, dark(wood, 0.3)); k.oval(12, 15, 11, 7, dark(wood, 0.3)); k.oval(12, 13, 11, 7, '#c8894a'); k.oval(10, 11, 6, 3, '#e0a564');
      k.p(10, 4, 5, 8, '#5a90c8'); k.p(10, 4, 2, 8, '#8fc0e8'); k.ball(13, 3, 3, 3, '#e85a8a', 0); k.ball(9, 4, 2.4, 2.4, '#ffd23f', 0);
    } },
    chair: { n: 'Chair', i: '🪑', cost: [45, 4, 0], w: 1, h: 1, lift: 10, comfort: 1, draw: k => {
      for (const x of [5, 16]) { k.p(x, 2, 3, 22, wood); k.p(x, 2, 1, 22, lit(wood, 0.3)); k.p(x, 24, 3, 9, dark(wood, 0.2)); }
      slab(k, 6, 5, 12, 5, wood); slab(k, 6, 13, 12, 4, wood); slab(k, 4, 20, 16, 8, '#c8894a');
    } },
    sofa: { n: 'Sofa', i: '🛋️', cost: [260, 12, 0], w: 2, h: 1, lift: 10, comfort: 5, draw: k => {
      slab(k, 3, 3, 42, 18, '#3f6ea6'); for (const x of [6, 25]) slab(k, x, 17, 17, 11, '#5a8cc4'); for (const x of [1, 40]) slab(k, x, 12, 7, 18, '#34598a');
      slab(k, 6, 27, 36, 4, '#34598a'); for (const x of [4, 41]) k.p(x, 30, 3, 3, dark(wood, 0.3)); slab(k, 9, 10, 10, 9, '#f0c02c');
    } },
    bookshelf: { n: 'Bookshelf', i: '📚', cost: [190, 16, 0], w: 2, h: 1, lift: 24, comfort: 4, draw: k => {
      slab(k, 2, 2, 44, 44, wood); k.p(5, 5, 38, 36, '#4a2a14'); const cols = ['#c4492f', '#3b82b8', '#4d8f3a', '#f0c02c', '#7a55a8', '#e8e0d0'];
      for (let row = 0; row < 3; row++) { const y = 5 + row * 12; for (let x = 6, i = row * 7; x < 40; i++) { const w = 2 + (i * 5) % 3, h = 7 + (i * 3) % 4; k.p(x, y + 11 - h, w, h, cols[i % cols.length]); k.p(x, y + 11 - h, 1, h, lit(cols[i % cols.length], 0.35)); x += w + 1; } k.p(5, y + 11, 38, 2, '#c8894a'); }
    } },
    wardrobe: { n: 'Wardrobe', i: '🚪', cost: [240, 18, 2], w: 2, h: 1, lift: 26, comfort: 3, draw: k => {
      slab(k, 3, 2, 42, 46, '#8a5428'); slab(k, 6, 6, 17, 32, wood); slab(k, 25, 6, 17, 32, wood); for (const x of [19, 27]) k.p(x, 21, 2, 4, '#f0c860'); slab(k, 6, 39, 36, 7, wood); k.p(21, 41, 6, 2, '#f0c860'); k.p(1, 1, 46, 3, '#c8894a');
    } },
    fireplace: { n: 'Fireplace', i: '🔥', cost: [520, 6, 30], w: 2, h: 1, lift: 24, comfort: 8, fx: 'fire', draw: k => {
      slab(k, 3, 8, 42, 39, '#a4512f'); for (let y = 12; y < 44; y += 6) for (let x = (y % 12 ? 6 : 11); x < 42; x += 11) { k.p(x, y, 9, 1, '#6b2e18'); k.p(x, y, 1, 5, '#6b2e18'); }
      slab(k, 1, 4, 46, 7, '#c8894a'); slab(k, 11, 20, 26, 26, '#2a1a14'); k.p(8, 45, 32, 3, '#8d929d'); slab(k, 15, 1, 5, 4, '#f0c02c'); k.ball(31, 2, 3, 3, '#e8e0d0', 0);
    } },
    lamp: { n: 'Floor lamp', i: '💡', cost: [90, 2, 4], w: 1, h: 1, lift: 24, comfort: 2, fx: 'glow', draw: k => {
      k.oval(12, 43, 8, 3, '#3f434f'); k.p(11, 14, 3, 29, '#565a68'); k.p(11, 14, 1, 29, '#8d929d'); k.poly([[3, 17], [21, 17], [17, 3], [7, 3]], '#ffd86a'); k.poly([[5, 16], [10, 16], [11, 4], [8, 4]], '#fff0b0'); k.p(3, 17, 18, 2, '#c98c14');
    } },
    plant: { n: 'Potted plant', i: '🪴', cost: [55, 1, 2], w: 1, h: 1, lift: 16, comfort: 2, draw: k => {
      for (const [x, y, rx, ry] of [[7, 17, 5, 8], [17, 17, 5, 8], [12, 11, 5, 9], [8, 23, 5, 5], [16, 23, 5, 5]]) { k.ball(x, y, rx, ry, '#4f9c38', 0.3, x); k.line(x, y + ry - 2, x, y - ry + 3, '#8cd05a'); }
      k.poly([[5, 27], [19, 27], [16, 39], [8, 39]], '#c4603a'); k.p(4, 26, 16, 3, '#d8784a'); k.p(7, 30, 2, 7, '#e89468');
    } },
    record: { n: 'Record player', i: '🎶', cost: [230, 6, 4], w: 1, h: 1, lift: 10, comfort: 3, fx: 'notes', draw: k => {
      for (const x of [4, 17]) k.p(x, 24, 3, 9, dark(wood, 0.3)); slab(k, 2, 16, 20, 12, wood); slab(k, 3, 9, 18, 9, '#8a5428'); k.oval(11, 12, 7, 4, '#22242c'); k.oval(11, 12, 2.4, 1.4, '#e8432c'); k.line(18, 10, 13, 12, '#c9ced8'); for (const x of [6, 10, 14]) k.p(x, 22, 2, 3, '#f0c860');
    } },
    fish_tank: { n: 'Fish tank', i: '🐠', cost: [480, 4, 14], w: 2, h: 1, lift: 14, comfort: 6, fx: 'fish', draw: k => {
      slab(k, 3, 24, 42, 14, wood); k.p(4, 3, 40, 22, '#2b2e38'); k.p(6, 5, 36, 18, '#4aa8d8'); k.p(6, 5, 36, 4, '#8fd0ec'); k.p(6, 20, 36, 3, '#e6c88e');
      for (const [x, h] of [[10, 9], [13, 6], [36, 10]]) k.p(x, 20 - h, 2, h, '#3f9a3a'); k.p(3, 2, 42, 3, '#565a68'); k.p(7, 6, 2, 12, '#c8ecfa');
    } },
    chest: { n: 'Toy chest', i: '🧸', cost: [80, 8, 0], w: 1, h: 1, lift: 6, comfort: 1, draw: k => {
      slab(k, 2, 14, 20, 14, wood); slab(k, 2, 7, 20, 8, '#c8894a'); for (const x of [6, 16]) k.p(x, 8, 2, 19, '#8d929d'); k.p(10, 14, 4, 4, '#f0c860'); k.ball(12, 4, 4, 4, '#c8894a', 0); k.ball(8, 1.6, 2, 2, '#a86a34', 0); k.ball(16, 1.6, 2, 2, '#a86a34', 0);
    } },
    pet_bed: { n: 'Pet bed', i: '🐾', cost: [80, 4, 0], w: 1, h: 1, lift: 0, comfort: 2, solid: false, draw: k => { k.oval(12, 15, 11, 8, '#7a3fb0'); k.oval(12, 14, 8, 5.4, '#b98adf'); k.oval(12, 15, 6, 3.6, '#e8d4f8'); } },
    rug_red: { n: 'Red rug', i: '🟥', cost: [100, 0, 0], w: 3, h: 2, lift: 0, comfort: 3, kind: 'rug', draw: rug('#b04030', '#8e2e1c', '#e8c158') },
    rug_blue: { n: 'Blue rug', i: '🟦', cost: [160, 0, 0], w: 3, h: 2, lift: 0, comfort: 3, kind: 'rug', draw: rug('#3b72a8', '#22496e', '#e6eef6') },
    rug_green: { n: 'Green rug', i: '🟩', cost: [160, 0, 0], w: 3, h: 2, lift: 0, comfort: 3, kind: 'rug', draw: rug('#4d8f3a', '#24521f', '#f4e2a0') },
    painting: { n: 'Farm painting', i: '🖼️', cost: [150, 4, 0], w: 1, h: 1, lift: 0, comfort: 3, kind: 'wall', draw: k => { slab(k, 2, 2, 20, 18, '#c99a2e'); k.p(4, 4, 16, 14, '#8fd0ec'); k.oval(9, 18, 9, 6, '#6fb546'); k.oval(17, 18, 7, 8, '#4f9c38'); k.ball(16, 7, 2.6, 2.6, '#ffd23f', 0); k.p(7, 10, 4, 4, '#c4492f'); k.poly([[6, 10], [12, 10], [9, 7]], '#8a2a1c'); } },
    window: { n: 'Window', i: '🪟', cost: [200, 8, 4], w: 2, h: 1, lift: 0, comfort: 3, kind: 'wall', draw: k => { slab(k, 5, 1, 38, 21, '#f4efe2'); k.p(8, 4, 32, 15, '#8fd0ec'); k.p(8, 14, 32, 5, '#6fb546'); k.p(23, 3, 2, 17, '#f4efe2'); k.p(7, 11, 34, 1, '#f4efe2'); for (const x of [2, 40]) { k.p(x, 0, 6, 22, '#c4492f'); k.p(x + 1, 0, 2, 22, '#e8715a'); } } },
    clock: { n: 'Wall clock', i: '🕰️', cost: [130, 6, 2], w: 1, h: 1, lift: 0, comfort: 2, kind: 'wall', fx: 'clock', draw: k => { k.oval(12, 11, 10, 10, wood); k.oval(12, 11, 8, 8, '#fbf6ea'); for (const [x, y] of [[11, 4], [11, 17], [5, 10], [18, 10]]) k.p(x, y, 2, 2, '#3a3440'); } },
    trophy: { n: 'Trophy shelf', i: '🏆', cost: [420, 10, 6], w: 2, h: 1, lift: 0, comfort: 4, kind: 'wall', draw: k => { slab(k, 2, 17, 44, 4, wood); for (const x of [8, 22, 36]) { k.poly([[x - 5, 4], [x + 6, 4], [x + 3, 11], [x - 2, 11]], '#f0c02c'); k.p(x - 3, 5, 2, 4, '#fff0a0'); k.p(x, 11, 2, 4, '#c98c14'); k.p(x - 3, 15, 8, 2, '#8a5428'); } } },
    garland: { n: 'Flower garland', i: '🌸', cost: [90, 0, 0], w: 2, h: 1, lift: 0, comfort: 2, kind: 'wall', draw: k => { for (let x = 2; x < 46; x++) k.p(x, 6 + Math.sin(x / 46 * Math.PI) * 7, 1, 2, '#3f7e28'); for (let i = 0; i < 8; i++) { const x = 4 + i * 5.6, y = 7 + Math.sin(x / 46 * Math.PI) * 7; k.ball(x, y, 3, 3, ['#e85a8a', '#ffd23f', '#ffffff'][i % 3], 0); k.dot(x, y, '#d9741a'); } } },
    // keepsakes from regulars and request-board trophies: `earned` pieces are given, never sold
    globe: { n: 'Mabel’s globe', i: '🌍', cost: [0, 0, 0], earned: true, w: 1, h: 1, lift: 14, comfort: 4, draw: k => {
      k.oval(12, 34, 7, 3, dark(wood, 0.3)); k.p(11, 26, 3, 8, wood); k.ball(12, 17, 9, 9, '#3f8ad0', 0.1); k.oval(9, 14, 4, 3, '#5aac44'); k.oval(15, 20, 3.4, 4, '#5aac44'); k.line(3, 12, 8, 27, '#c99a2e'); k.line(8, 27, 17, 27, '#c99a2e'); k.p(8, 11, 2, 2, '#cfeaff');
    } },
    bouquet: { n: 'Priya’s flower stand', i: '💐', cost: [0, 0, 0], earned: true, w: 1, h: 1, lift: 14, comfort: 4, draw: k => {
      for (const [x, y, col] of [[7, 12, '#e85a8a'], [12, 7, '#ffd23f'], [17, 12, '#ffffff'], [9, 18, '#b06ad8'], [15, 18, '#ff8a3c']]) { k.line(x, y + 2, 12, 26, '#3f7e28'); k.ball(x, y, 3.6, 3.6, col, 0); k.dot(x, y, '#d9741a'); }
      k.poly([[5, 23], [19, 23], [16, 36], [8, 36]], '#8d929d'); k.p(5, 22, 14, 3, '#c9ced8'); k.p(7, 27, 2, 7, '#c9ced8');
    } },
    pots: { n: 'Bruno’s copper pots', i: '🍲', cost: [0, 0, 0], earned: true, w: 2, h: 1, lift: 0, comfort: 4, kind: 'wall', draw: k => {
      k.p(2, 3, 44, 3, dark(wood, 0.2)); for (const [x, r] of [[11, 7], [25, 6], [38, 5]]) { k.line(x, 5, x, 10, '#565a68'); k.ball(x, 10 + r, r, r * 0.86, '#d0743a', 0.1); k.p(x - r, 9 + r * 0.4, r * 2, 2, '#f0a060'); }
    } },
    ship: { n: 'Theo’s ship in a bottle', i: '⛵', cost: [0, 0, 0], earned: true, w: 1, h: 1, lift: 8, comfort: 4, draw: k => {
      for (const x of [4, 17]) k.p(x, 24, 3, 8, dark(wood, 0.3)); slab(k, 2, 20, 20, 5, wood); k.oval(11, 13, 10, 7, '#cfeefa'); k.p(19, 11, 4, 5, '#cfeefa'); k.p(22, 11, 2, 5, '#c8894a');
      k.poly([[5, 15], [17, 15], [14, 18], [8, 18]], '#8a5428'); k.p(11, 7, 1, 8, '#4a2a14'); k.poly([[12, 7], [17, 13], [12, 13]], '#ffffff'); k.poly([[10, 9], [6, 13], [10, 13]], '#c4492f');
    } },
    easel: { n: 'Carmen’s painting', i: '🎨', cost: [0, 0, 0], earned: true, w: 1, h: 1, lift: 22, comfort: 4, draw: k => {
      k.line(12, 3, 4, 44, wood, 2); k.line(12, 3, 20, 44, wood, 2); k.line(12, 3, 12, 40, dark(wood, 0.3), 2); slab(k, 2, 9, 20, 22, '#c99a2e'); k.p(4, 11, 16, 18, '#2a1a44'); k.poly([[12, 14], [17, 27], [7, 27]], '#d0362a'); k.ball(12, 14, 2.4, 2.4, '#f0b48c', 0); k.p(6, 26, 12, 2, '#f0c02c'); k.p(3, 31, 18, 3, wood);
    } },
    rocking: { n: 'Juniper’s rocking chair', i: '🪑', cost: [0, 0, 0], earned: true, w: 1, h: 1, lift: 12, comfort: 5, draw: k => {
      for (const x of [5, 16]) { k.p(x, 4, 3, 24, wood); k.p(x, 4, 1, 24, lit(wood, 0.3)); } slab(k, 6, 6, 12, 5, wood); slab(k, 6, 14, 12, 4, wood); slab(k, 3, 22, 18, 7, '#d98a1f'); for (const x of [4, 18]) k.p(x, 29, 2, 4, dark(wood, 0.2)); k.line(1, 31, 6, 34, dark(wood, 0.3), 2); k.line(6, 34, 18, 34, dark(wood, 0.3), 2); k.line(18, 34, 23, 31, dark(wood, 0.3), 2);
    } },
    bonsai: { n: 'Kenji’s bonsai', i: '🌳', cost: [0, 0, 0], earned: true, w: 1, h: 1, lift: 10, comfort: 4, draw: k => {
      for (const x of [5, 16]) k.p(x, 27, 3, 6, dark(wood, 0.3)); slab(k, 3, 24, 18, 4, wood); k.p(6, 19, 12, 6, '#3b72a8'); k.p(5, 18, 14, 2, '#5a90c8');
      k.line(12, 18, 10, 12, '#6a3c14', 3); k.line(10, 12, 15, 8, '#6a3c14', 2); k.ball(8, 10, 5, 3.4, '#4f9c38', 0.3); k.ball(16, 7, 5.4, 3.6, '#5aac44', 0.3); k.ball(12, 13, 4, 2.6, '#3f8a2e', 0.3);
    } },
    cuckoo: { n: 'Otto’s cuckoo clock', i: '🕰️', cost: [0, 0, 0], earned: true, w: 1, h: 1, lift: 0, comfort: 4, kind: 'wall', fx: 'clock', draw: k => {
      k.poly([[1, 7], [12, 0], [23, 7]], '#8a2a1c'); slab(k, 3, 6, 18, 14, wood); k.oval(12, 11, 7, 7, '#fbf6ea'); for (const [x, y] of [[11, 5], [11, 16], [6, 10], [17, 10]]) k.p(x, y, 2, 2, '#3a3440'); for (const x of [8, 15]) { k.p(x, 20, 1, 3, '#c99a2e'); k.ball(x, 22, 1.6, 2, '#c99a2e', 0); }
    } },
    rosette: { n: 'Market rosette', i: '🏵️', cost: [0, 0, 0], earned: true, w: 1, h: 1, lift: 0, comfort: 3, kind: 'wall', draw: k => {
      k.poly([[9, 12], [7, 22], [10, 20], [12, 23], [13, 12]], '#2f6ab0'); k.poly([[11, 12], [14, 23], [15, 19], [18, 21], [15, 12]], '#c4492f'); for (let i = 0; i < 10; i++) k.ball(12 + Math.cos(i * 0.63) * 6, 9 + Math.sin(i * 0.63) * 6, 2.6, 2.6, '#3b82c8', 0); k.ball(12, 9, 5, 5, '#f0c02c', 0); k.oval(12, 9, 2.4, 2.4, '#fff0a0');
    } },
    gnome: { n: 'Garden gnome', i: '🍄', cost: [0, 0, 0], earned: true, w: 1, h: 1, lift: 10, comfort: 3, draw: k => {
      k.oval(12, 31, 8, 3, '#6a6a74'); k.poly([[6, 30], [8, 19], [16, 19], [18, 30]], '#3b72a8'); k.p(7, 25, 10, 2, '#4a2a14'); k.ball(12, 16, 5, 4.4, '#f0c49a', 0); k.poly([[7, 17], [12, 27], [17, 17]], '#f4f2ec'); k.poly([[6, 14], [12, 1], [18, 14]], '#d0362a'); k.p(10, 14, 1, 2, '#2a1a20'); k.p(14, 14, 1, 2, '#2a1a20'); k.ball(12, 17, 1.6, 1.6, '#e8908c', 0);
    } },
    ladle: { n: 'Golden ladle', i: '🥄', cost: [0, 0, 0], earned: true, w: 1, h: 1, lift: 0, comfort: 4, kind: 'wall', draw: k => {
      slab(k, 4, 2, 16, 20, '#8a5428'); k.p(11, 4, 3, 12, '#f0c02c'); k.p(11, 4, 1, 12, '#fff0a0'); k.p(11, 3, 6, 3, '#f0c02c'); k.ball(12, 17, 5, 3.6, '#f0c02c', 0); k.oval(12, 16, 3.4, 1.8, '#c98c14');
    } }
  };
  const solidPiece = f => f.kind !== 'rug' && f.kind !== 'wall' && f.solid !== false;
  const sprites = new Map();
  const sprite = id => {
    let img = sprites.get(id);
    if (!img) { const f = FURN[id]; sprites.set(id, img = make(f.w * N, f.h * N + f.lift, f.draw)); }
    return img;
  };
  const tiles = p => { const f = FURN[p.id], out = []; for (let x = 0; x < f.w; x++) for (let y = 0; y < (f.kind === 'wall' ? 1 : f.h); y++) out.push([p.x + x, p.y + y]); return out; };
  const placed = () => S.home.placed.filter(p => FURN[p.id]);
  const solids = () => placed().filter(p => solidPiece(FURN[p.id])).flatMap(tiles);

  // may `id` go with its top-left corner on (x, y)?
  function fits(id, x, y) {
    const f = FURN[id], here = tiles({ id, x, y }), layer = f.kind || 'floor';
    const taken = new Set(placed().filter(p => (FURN[p.id].kind || 'floor') === layer).flatMap(tiles).map(String));
    if (here.some(t => taken.has(String(t)))) return false;
    if (layer === 'wall') return here.every(([tx, ty]) => ty === WALL_Y && tx >= IN.x && tx < IN.x + IN.w && !DOORWAY.some(d => d[0] === tx));
    if (!here.every(([tx, ty]) => tx >= IN.x && tx < IN.x + IN.w && ty >= IN.y && ty < IN.y + IN.h)) return false;
    if (!solidPiece(f)) return true;
    if (here.some(t => DOORWAY.some(d => String(d) === String(t)))) return false;
    // every bit of bare floor must still be reachable from the door
    const block = new Set([...solids(), ...here].map(String)), seen = new Set([String(DOORWAY[0])]), todo = [DOORWAY[0]];
    while (todo.length) {
      const [cx, cy] = todo.pop();
      for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
        const key = `${nx},${ny}`;
        if (nx < IN.x || ny < IN.y || nx >= IN.x + IN.w || ny >= IN.y + IN.h || block.has(key) || seen.has(key)) continue;
        seen.add(key); todo.push([nx, ny]);
      }
    }
    return seen.size === IN.w * IN.h - block.size;
  }

  const owns = id => !!(S.home.stored[id] || S.home.placed.some(p => p.id === id));
  // a keepsake or trophy turns up in storage
  function award(id) { if (!owns(id)) { S.home.stored[id] = 1; save(); } }
  const comfort = () => placed().reduce((n, p) => n + FURN[p.id].comfort, 0);
  const tipBonus = () => 1 + Math.min(0.15, Math.floor(comfort() / 4) * 0.01);
  const inside = w => w.x >= IN.x && w.x < IN.x + IN.w && w.y >= IN.y - 1 && w.y < IN.y + IN.h;

  function changed() {
    buildMap();
    const c = Game.chef;
    if (!walkable(Math.floor(c.x), Math.floor(c.y))) { c.x = DOORWAY[0][0] + 0.5; c.y = IN.y + 0.5; c.path = []; c.then = null; }
    save();
  }
  function place(id, x, y) {
    if (!(S.home.stored[id] > 0) || !fits(id, x, y)) return false;
    S.home.stored[id]--; if (!S.home.stored[id]) delete S.home.stored[id];
    S.home.placed.push({ id, x, y }); changed();
    return true;
  }
  function pickUp(x, y) {
    const on = p => tiles(p).some(t => t[0] === x && t[1] === y), order = p => ({ wall: 0, floor: 1, rug: 2 })[FURN[p.id].kind || 'floor'];
    const hit = placed().filter(on).sort((a, b) => order(a) - order(b))[0];
    if (!hit) return false;
    S.home.placed.splice(S.home.placed.indexOf(hit), 1);
    S.home.stored[hit.id] = (S.home.stored[hit.id] || 0) + 1; changed();
    return hit.id;
  }
  const affordable = f => S.coins >= f.cost[0] && count('wood') >= f.cost[1] && count('stone') >= f.cost[2];
  function buy(id) {
    const f = FURN[id];
    if (!affordable(f)) return false;
    spend(f.cost[0]); take('wood', f.cost[1]); take('stone', f.cost[2]);
    S.home.stored[id] = (S.home.stored[id] || 0) + 1; save();
    return true;
  }

  // ---- the decorating window ---------------------------------------------------
  let holding = null;
  const picture = id => {
    const img = sprite(id), k = 3, cv = el('canvas', { class: 'furn', width: img.width * k, height: img.height * k, style: 'height:72px;max-width:120px;object-fit:contain;image-rendering:pixelated' });
    const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(img, 0, 0, cv.width, cv.height);
    return cv;
  };
  const styleOptions = slot => Object.entries(DECOR[slot].items).filter(([id]) => id === (slot === 'floor' ? 'birch' : 'white') || Wardrobe.owns(slot, id));

  function plan() {
    const W = COTTAGE.w * TILE, H = COTTAGE.h * TILE;
    const cv = el('canvas', { class: 'floorplan', width: W, height: H, style: 'width:100%;max-width:520px;display:block;margin:0 auto;image-rendering:pixelated;cursor:pointer;border:4px solid #5b2c0f;border-radius:10px' });
    let hover = null;
    const at = e => { const r = cv.getBoundingClientRect(); return [Math.floor((e.clientX - r.left - cv.clientLeft) / cv.clientWidth * COTTAGE.w) + COTTAGE.x, Math.floor((e.clientY - r.top - cv.clientTop) / cv.clientHeight * COTTAGE.h) + COTTAGE.y]; };
    const draw = () => {
      const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
      c.drawImage(Art.ground, COTTAGE.x * N, COTTAGE.y * N, COTTAGE.w * N, COTTAGE.h * N, 0, 0, W, H);
      const layer = p => ({ rug: 0, wall: 1, floor: 2 })[FURN[p.id].kind || 'floor'];
      for (const p of placed().sort((a, b) => layer(a) - layer(b) || a.y - b.y)) {
        const f = FURN[p.id], img = sprite(p.id);
        c.drawImage(img, (p.x - COTTAGE.x) * TILE, (p.y - COTTAGE.y) * TILE - f.lift * A, img.width * A, img.height * A);
      }
      if (holding) {
        const f = FURN[holding];
        for (let x = COTTAGE.x; x < COTTAGE.x + COTTAGE.w; x++) for (let y = COTTAGE.y; y < COTTAGE.y + COTTAGE.h; y++) if (fits(holding, x, y)) { c.fillStyle = 'rgba(120,230,90,.28)'; c.fillRect((x - COTTAGE.x) * TILE + 19, (y - COTTAGE.y) * TILE + 19, 10, 10); }
        if (hover) {
          const ok = fits(holding, ...hover), px = (hover[0] - COTTAGE.x) * TILE, py = (hover[1] - COTTAGE.y) * TILE, img = sprite(holding);
          c.globalAlpha = 0.65; c.drawImage(img, px, py - f.lift * A, img.width * A, img.height * A); c.globalAlpha = 1;
          c.lineWidth = 3; c.strokeStyle = ok ? '#7cf050' : '#ff5a40'; c.strokeRect(px + 2, py + 2, f.w * TILE - 4, (f.kind === 'wall' ? 1 : f.h) * TILE - 4);
        }
      }
    };
    cv.addEventListener('pointermove', e => { hover = at(e); draw(); });
    cv.addEventListener('pointerleave', () => { hover = null; draw(); });
    cv.addEventListener('pointerdown', e => {
      const [x, y] = at(e);
      if (holding) {
        if (place(holding, x, y)) { Sound.play('thunk'); if (!S.home.stored[holding]) holding = null; UI.refresh(); }
        else { Sound.play('bad'); UI.toast('It will not fit there.', 'bad'); }
      } else if (pickUp(x, y)) { Sound.play('scrape'); UI.refresh(); }
    });
    draw();
    return cv;
  }

  function panel() {
    UI.open('Decorate your house', body => {
      const stored = Object.entries(S.home.stored).filter(([id, n]) => FURN[id] && n > 0);
      if (holding && !S.home.stored[holding]) holding = null;
      body.append(
        el('p', {}, holding ? `Click the floor plan to put down the ${FURN[holding].n.toLowerCase()}. Wall things go on the top wall.` : 'Click a piece on the floor plan to pick it up. Choose one from storage to put it down.'),
        plan(),
        el('p', { class: 'sub' }, `Comfort ${comfort()} · a comfy home puts you in a good mood: tips +${Math.round((tipBonus() - 1) * 100)}%. Click your bed in the house to rest and walk faster until tomorrow.`));
      body.append(el('h3', { class: 'sec' }, 'In storage'));
      if (!stored.length) body.append(el('p', {}, 'Nothing in storage.'));
      else body.append(el('div', { class: 'grid' }, stored.map(([id, n]) => el('div', { class: 'card' }, picture(id), el('h3', {}, `${FURN[id].n}${n > 1 ? ' ×' + n : ''}`),
        el('div', { class: 'row' }, el('button', { class: holding === id ? '' : 'go', 'data-place': id, onclick: () => { holding = holding === id ? null : id; UI.refresh(); } }, holding === id ? '✓ Placing' : 'Place'))))));
      body.append(el('h3', { class: 'sec' }, `Furniture shop · ${Math.floor(S.coins)}🪙 ${count('wood')}🪵 ${count('stone')}🪨`), el('div', { class: 'grid' }, Object.entries(FURN).filter(([, f]) => !f.earned).map(([id, f]) => el('div', { class: 'card' }, picture(id), el('h3', {}, f.n),
        el('div', { class: 'sub' }, `Comfort +${f.comfort}${f.kind === 'wall' ? ' · wall' : f.kind === 'rug' ? ' · rug' : ''}`),
        el('div', { class: 'row' }, el('button', { class: 'go', 'data-furn': id, disabled: !affordable(f), onclick: () => { if (buy(id)) { Sound.play('coin'); holding = id; UI.refresh(); } } }, `${f.cost[0]}🪙${f.cost[1] ? ' ' + f.cost[1] + '🪵' : ''}${f.cost[2] ? ' ' + f.cost[2] + '🪨' : ''}`))))));
      for (const [slot, title] of [['floor', 'Floor'], ['wall', 'Walls']]) body.append(el('h3', { class: 'sec' }, title),
        el('div', { class: 'row', style: 'flex-wrap:wrap' }, styleOptions(slot).map(([id, [name]]) => el('button', { class: S.home[slot] === id ? '' : 'go', onclick: () => { S.home[slot] = id; Art.paintGround(); save(); UI.refresh(); } }, `${S.home[slot] === id ? '✓ ' : ''}${name}`))));
      body.append(el('p', { class: 'sub' }, 'More floors and walls bought in the Style shop can be used here too.'));
    }, { pause: true, onClose: () => { holding = null; } });
  }
  function rest() {
    if (S.rested === S.today.day) { UI.toast('You have already had a lie down today.'); return; }
    S.rested = S.today.day; save(); Sound.play('good');
    FX.burst('hearts', Game.chef.x * TILE, (Game.chef.y - 1.4) * TILE, 3);
    UI.toast('😌 Rested: you walk faster until tomorrow.', 'good');
  }

  // the hot spring up at the lodge: better than a lie down, once there is a deck to get in from
  function soak() {
    if (!S.up.hotspring) { UI.toast('A hot spring. Build a deck here from Upgrades and you can have a proper soak.'); return; }
    if (S.soaked === S.today.day) { UI.toast('You have had your soak today.'); return; }
    S.soaked = S.rested = S.today.day; save(); Sound.play('splash');
    FX.burst('hearts', Game.chef.x * TILE, (Game.chef.y - 1.4) * TILE, 6);
    UI.toast('♨️ A long soak: you walk much faster and dishes earn 10% more until tomorrow.', 'good');
  }

  // ---- the pet ----------------------------------------------------------------
  const PETS = { dog: { n: 'Puppy', i: '🐶', cost: 300, names: 'Biscuit' }, cat: { n: 'Kitten', i: '🐱', cost: 300, names: 'Mittens' }, bunny: { n: 'Bunny', i: '🐰', cost: 250, names: 'Clover' } };
  const petCache = new Map();
  function petArt(kind, frame, sit) {
    const key = `${kind}${frame}${sit}`;
    let img = petCache.get(key);
    if (img) return img;
    petCache.set(key, img = make(30, 28, k => {
      const step = sit ? 0 : [0, 2, 0, -2][frame];
      const col = { dog: '#d8994f', cat: '#8d929d', bunny: '#f4efe2' }[kind], hi = lit(col, 0.35), lo = dark(col, 0.22);
      const legs = () => { for (const [x, d, c] of [[7, -step, lo], [16, step, lo], [10, step, col], [19, -step, col]]) { k.p(x + d / 2, 20, 3, 5, c); k.p(x + d, 24, 3, 2, hi); } };
      if (sit) { k.ball(11, 20, 7, 6.4, col, 0.15); k.p(15, 19, 3, 7, col); k.p(19, 19, 3, 7, col); k.p(15, 25, 3, 1, hi); k.p(19, 25, 3, 1, hi); k.ball(17, 17, 4.6, 6, col, 0.15); }
      else { legs(); k.ball(13, 18, kind === 'bunny' ? 8 : 9, kind === 'bunny' ? 6.4 : 5.4, col, 0.15); }
      // tail
      if (kind === 'dog') { k.line(4, sit ? 21 : 16, 1, sit ? 17 : 10 + frame % 2 * 2, lo, 2); }
      else if (kind === 'cat') { k.line(4, sit ? 22 : 17, 1, sit ? 18 : 11, col, 2); k.line(1, sit ? 18 : 11, 3 + frame % 2, sit ? 13 : 6, col, 2); }
      else k.ball(4, sit ? 21 : 17, 3, 3, '#ffffff', 0);
      const hx = 21, hy = sit ? 10 : 12;
      if (kind === 'bunny') { for (const x of [hx - 3, hx + 1]) { k.ball(x, hy - 8, 2, 6, col, 0.05); k.p(x, hy - 11, 1, 6, '#f4a8b0'); } }
      k.ball(hx, hy, 6.4, 6, col, 0.1);
      if (kind === 'dog') { k.ball(hx - 5, hy, 2.6, 5, '#8a5428', 0.1); k.ball(hx + 3, hy + 2.6, 4, 3, '#f4dcb8', 0.05); k.p(hx + 5, hy + 1, 3, 2, '#2a1a20'); k.p(hx + 4, hy + 5, 2, 2, '#e8707a'); }
      if (kind === 'cat') { for (const d of [-5, 2]) { k.poly([[hx + d, hy - 3], [hx + d + 2, hy - 10], [hx + d + 5, hy - 4]], col); k.p(hx + d + 2, hy - 7, 1, 3, '#f4a8b0'); } k.ball(hx + 2, hy + 2.6, 3.4, 2.4, '#f4efe2', 0); k.p(hx + 4, hy + 1, 2, 1, '#d8606e'); k.p(hx + 5, hy + 3, 4, 1, '#e8eef4'); for (let x = 6; x < 18; x += 4) k.p(x, 14, 1, 4, lo); }
      if (kind === 'bunny') { k.p(hx + 4, hy + 2, 2, 2, '#e8707a'); }
      k.p(hx + 1, hy - 2, 2, 3, '#241418'); k.p(hx + 1, hy - 2, 1, 1, '#ffffff');
      if (kind !== 'bunny') k.p(hx - 4, hy + 5, 6, 2, '#c4492f');
    }));
    return img;
  }
  const pet = { x: 0, y: 0, face: 1, moving: false, still: 0, step: 0, ready: false };
  let trail = [];
  function follow(dt) {
    if (!S.pet) { pet.ready = false; return; }
    const c = Game.chef;
    if (!pet.ready || Math.hypot(pet.x - c.x, pet.y - c.y) > 7) { Object.assign(pet, { x: c.x - 0.8, y: c.y + 0.1, ready: true }); trail = []; }
    const last = trail[trail.length - 1] || [pet.x, pet.y];
    if (Math.hypot(c.x - last[0], c.y - last[1]) > 0.2) trail.push([c.x, c.y]);
    // it trots along the path you took, stopping a little short, so it never cuts through walls
    let left = walkSpeed() * 1.05 * dt;
    pet.moving = false;
    while (trail.length && left > 0 && Math.hypot(pet.x - c.x, pet.y - c.y) > 1.05) {
      const [tx, ty] = trail[0], dx = tx - pet.x, dy = ty - pet.y, d = Math.hypot(dx, dy);
      if (Math.abs(dx) > 0.03) pet.face = Math.sign(dx);
      if (d <= left) { pet.x = tx; pet.y = ty; trail.shift(); left -= d; } else { pet.x += dx / d * left; pet.y += dy / d * left; left = 0; }
      pet.moving = true;
    }
    pet.still = pet.moving ? 0 : pet.still + dt;
    if (pet.moving) pet.step += dt;
  }
  const GIFTS = [['apple', 2], ['egg', 2], ['strawberry', 3], ['wood', 8], ['stone', 6], ['corn', 3], ['honey', 1], ['garlic', 3]];
  function cuddle() {
    if (!S.pet) return;
    const name = S.pet.name;
    FX.burst('hearts', pet.x * TILE, pet.y * TILE - 30, 3); Sound.play('good');
    if (S.petDay === S.today.day) { UI.toast(`${PETS[S.pet.kind].i} ${name} leans into your hand.`); return; }
    S.petDay = S.today.day; S.pet.hearts++;
    const level = Math.min(5, Math.floor(S.pet.hearts / 3));
    if (Math.random() < 0.45) { const c = 15 + level * 12 + Math.floor(Math.random() * 25); earn(c); UI.toast(`${PETS[S.pet.kind].i} ${name} dug up ${c}🪙 for you!`, 'good'); }
    else {
      const [id, n] = GIFTS[Math.floor(Math.random() * GIFTS.length)], got = give(id, n + Math.floor(level / 2), 0.9);
      if (got) UI.toast(`${PETS[S.pet.kind].i} ${name} brought you ${got} ${ITEMS[id].i} ${ITEMS[id].n.toLowerCase()}!`, 'good');
      else { earn(30); UI.toast(`${PETS[S.pet.kind].i} ${name} found 30🪙.`, 'good'); }
    }
    save();
  }
  function adopt(kind, name) {
    if (S.pet || !spend(PETS[kind].cost)) return false;
    S.pet = { kind, name: (name || '').trim().slice(0, 14) || PETS[kind].names, hearts: 0 };
    pet.ready = false; save(); Sound.play('fanfare');
    UI.toast(`${PETS[kind].i} ${S.pet.name} has come home with you! Click them once a day for a surprise.`, 'vip');
    return true;
  }
  let chosenName = '';
  function marketCard() {
    if (S.pet) return el('div', { class: 'card' }, el('h3', {}, `${PETS[S.pet.kind].i} ${S.pet.name}`), el('div', { class: 'sub' }, `Your ${PETS[S.pet.kind].n.toLowerCase()} · ${S.pet.hearts} happy day${S.pet.hearts === 1 ? '' : 's'}`));
    return el('div', { class: 'card' }, el('h3', {}, '🐾 Adopt a pet'), el('div', { class: 'sub' }, 'One friend to follow you about. Give them a fuss each day.'),
      el('input', { type: 'text', maxlength: 14, placeholder: 'Name (or leave blank)', value: chosenName, id: 'pet-name', oninput: e => { chosenName = e.target.value; } }),
      el('div', { class: 'row' }, Object.entries(PETS).map(([kind, p]) => el('button', { class: 'go', 'data-pet': kind, disabled: S.coins < p.cost, onclick: () => { if (adopt(kind, chosenName)) { chosenName = ''; UI.refresh(); } } }, `${p.i} ${p.cost}🪙`))));
  }

  // ---- in the world --------------------------------------------------------------
  const hiveImg = make(26, 36, k => {
    k.p(4, 30, 3, 5, '#6a3c14'); k.p(19, 30, 3, 5, '#6a3c14'); k.p(2, 28, 22, 4, '#a86a34');
    for (const [y, x, w] of [[22, 3, 20], [16, 3, 20], [10, 5, 16], [5, 8, 10]]) { k.p(x, y, w, 6, '#f0b42c'); k.p(x + 1, y, w - 2, 2, '#ffd868'); k.p(x, y + 5, w, 1, '#a8700a'); k.p(x, y, 2, 6, '#ffd868'); }
    k.oval(13, 24, 3, 3.4, '#4a2410'); k.p(10, 2, 6, 4, '#c98c14');
  });
  const mailbox = make(20, 34, k => { k.p(8, 16, 4, 17, '#8a5428'); k.p(8, 16, 1, 17, '#c8894a'); k.p(2, 6, 16, 12, '#c4302a'); k.oval(10, 7, 8, 5, '#d8483f'); k.p(2, 8, 3, 10, '#e8605a'); k.p(6, 10, 8, 6, '#fbf3e2'); k.p(16, 2, 2, 8, '#8d929d'); k.p(14, 2, 4, 3, '#f0c02c'); });
  const signpost = make(28, 34, k => { k.p(12, 14, 4, 19, '#8a5428'); k.p(12, 14, 1, 19, '#c8894a'); slab(k, 2, 4, 24, 14, '#c8894a'); k.ball(14, 11, 4, 3.4, '#f0b42c', 0); k.p(12, 9, 1, 5, '#2a1a20'); k.p(15, 9, 1, 5, '#2a1a20'); k.oval(11, 7, 3, 2, '#e8f4fc'); k.oval(17, 7, 3, 2, '#e8f4fc'); });
  const pigSign = make(28, 34, k => { k.p(12, 14, 4, 19, '#8a5428'); k.p(12, 14, 1, 19, '#c8894a'); slab(k, 2, 2, 24, 16, '#c8894a'); for (const x of [9, 19]) k.poly([[x - 3, 8], [x, 3], [x + 3, 8]], '#e8909c'); k.ball(14, 10, 7, 5.4, '#f4a8b0', 0); k.oval(14, 12, 3.6, 2.6, '#e8909c'); k.p(12, 11, 1, 2, '#6a2a3a'); k.p(15, 11, 1, 2, '#6a2a3a'); k.p(10, 7, 2, 2, '#2a1a20'); k.p(16, 7, 2, 2, '#2a1a20'); });
  const goatSign = make(28, 34, k => { k.p(12, 14, 4, 19, '#8a5428'); k.p(12, 14, 1, 19, '#c8894a'); slab(k, 2, 2, 24, 16, '#c8894a'); for (const d of [-1, 1]) { k.poly([[14 + d * 3, 7], [14 + d * 8, 2], [14 + d * 6, 8]], '#d8c8a0'); k.poly([[14 + d * 5, 8], [14 + d * 11, 10], [14 + d * 5, 12]], '#d8d4cc'); } k.ball(14, 10, 5.6, 5.4, '#f0ece4', 0); k.oval(14, 13, 3, 2.4, '#d8c8c0'); k.p(11, 8, 2, 2, '#2a1a20'); k.p(15, 8, 1, 2, '#2a1a20'); k.p(13, 15, 2, 3, '#d8d4cc'); });
  const put = (c, img, x, y, flip) => {
    x = Math.round(x / A) * A; y = Math.round(y / A) * A;
    if (!flip) c.drawImage(img, x, y, img.width * A, img.height * A);
    else { c.save(); c.translate(x + img.width * A, y); c.scale(-1, 1); c.drawImage(img, 0, 0, img.width * A, img.height * A); c.restore(); }
  };
  const effects = {
    fire(c, x, y, t) { for (let i = 0; i < 6; i++) { const h = 10 + Math.abs(Math.sin(t * 7 + i * 1.7)) * 14; Art.oval(c, x + 30 + i * 7.4, y + 44 - h / 2, 4.4, h / 2, i % 2 ? '#ff8a1e' : '#ffc83c'); } },
    glow(c, x, y) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x + 24, y + 20, 0, x + 24, y + 20, 56); g.addColorStop(0, 'rgba(255,200,90,.22)'); g.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = g; c.fillRect(x - 32, y - 36, 112, 112); c.restore(); },
    notes(c, x, y, t) { for (let i = 0; i < 2; i++) { const k = (t * 0.5 + i / 2) % 1; c.globalAlpha = 1 - k; Art.label(c, '♪', x + 24 + Math.sin(k * 6 + i * 3) * 10, y + 8 - k * 30, 14); c.globalAlpha = 1; } },
    fish(c, x, y, t) { for (let i = 0; i < 3; i++) { const s = t * (0.5 + i * 0.17) + i * 2.1, fx = x + 48 + Math.sin(s) * 26, fy = y + 18 + i * 10, d = Math.cos(s) > 0 ? 1 : -1; Art.oval(c, fx, fy, 6, 3.4, ['#ff8c1e', '#ffd23f', '#e8432c'][i]); c.fillStyle = ['#ff8c1e', '#ffd23f', '#e8432c'][i]; c.beginPath(); c.moveTo(fx - d * 5, fy); c.lineTo(fx - d * 11, fy - 4); c.lineTo(fx - d * 11, fy + 4); c.fill(); } },
    clock(c, x, y) { const turn = (S.t % DAY_SECONDS) / DAY_SECONDS * TAU * 2; c.strokeStyle = '#2a1a20'; c.lineWidth = 2; for (const [a, r] of [[turn, 9], [turn * 12, 13]]) { c.beginPath(); c.moveTo(x + 24, y + 22); c.lineTo(x + 24 + Math.sin(a) * r, y + 22 - Math.cos(a) * r); c.stroke(); } }
  };

  // everything of ours that stands on the ground, as [depth, draw] for the back-to-front sort
  function scenery(c, t) {
    const list = [];
    for (const p of placed()) {
      const f = FURN[p.id], img = sprite(p.id), x = p.x * TILE, y = p.y * TILE - f.lift * A;
      const depth = f.kind === 'rug' ? p.y * TILE - 100 : f.kind === 'wall' ? (p.y + 1) * TILE - 40 : f.solid === false ? p.y * TILE + 2 : (p.y + f.h) * TILE - 6;
      list.push([depth, () => { put(c, img, x, y); if (f.fx) effects[f.fx](c, x, y, t); }]);
    }
    list.push([(MAILBOX.y + 1) * TILE - 6, () => { Art.shadow(c, (MAILBOX.x + 0.5) * TILE, (MAILBOX.y + 1) * TILE - 4, 34); put(c, mailbox, MAILBOX.x * TILE + 4, (MAILBOX.y + 1) * TILE - 70); }]);
    for (const [sign, img] of [[STATIONS.apiary, signpost], [STATIONS.sty, pigSign], ...(standing(STATIONS.goats) ? [[STATIONS.goats, goatSign]] : [])]) list.push([(sign.y + 1) * TILE - 6, () => { put(c, img, sign.x * TILE - 4, (sign.y + 1) * TILE - 70); }]);
    for (let i = 0; i < S.up.hives; i++) {
      const [hx, hy] = HIVE_POS[i], cx = (hx + 0.5) * TILE, foot = (hy + 1) * TILE - 4;
      list.push([foot - 4, () => {
        Art.shadow(c, cx, foot - 2, 46); put(c, hiveImg, cx - 26, foot - 70);
        for (let b = 0; b < 3; b++) { const a = t * (2 + b * 0.4) + b * 2.1 + i, bx = cx + Math.cos(a) * (26 + b * 4), by = foot - 42 + Math.sin(a * 1.7) * 14; Art.oval(c, bx - 2, by - 3, 3, 2, 'rgba(240,250,255,.8)'); Art.oval(c, bx, by, 3.6, 2.6, '#f0b42c', '#2a1a20', 1); }
        if (Farm.hiveReady(i)) Art.bubble(c, cx, foot - 84, 'honey');
      }]);
    }
    if (S.pet && pet.ready) {
      const x = pet.x * TILE, y = pet.y * TILE, sit = pet.still > 0.6, hop = S.pet.kind === 'bunny' && pet.moving ? Math.abs(Math.sin(pet.step * 12)) * 8 : 0;
      list.push([y + 2, () => {
        const img = petArt(S.pet.kind, pet.moving ? Math.floor(pet.step * 9) % 4 : Math.floor(t * 2) % 4, sit);
        Art.shadow(c, x, y + 2, 38); put(c, img, x - img.width, y - img.height * A + 6 - hop, pet.face < 0);
        if (S.petDay !== S.today.day) Art.label(c, '❤', x, y - 52 + Math.sin(t * 3) * 2, 13);
      }]);
    }
    return list;
  }

  function targets() {
    const list = [{ x: MAILBOX.x, y: MAILBOX.y, w: 1, h: 1, name: 'Decorate your house', use: panel }];
    for (const p of placed()) if (p.id === 'bed') list.push({ x: p.x, y: p.y, w: 1, h: 2, name: 'Rest on your bed', use: rest });
    for (let i = 0; i < S.up.hives; i++) list.push({ x: HIVE_POS[i][0], y: HIVE_POS[i][1], w: 1, h: 1, tall: true, name: Farm.hiveReady(i) ? 'Collect honey' : 'Beehive', use: () => Farm.useHive(i) });
    // the pet is reached where it stands: nothing to walk to, and it never takes over the E key
    if (S.pet && pet.ready) list.push({ x: pet.x - 0.5, y: pet.y - 0.9, w: 1, h: 1, now: true, name: `Fuss ${S.pet.name}`, use: cuddle });
    return list;
  }

  return { owns, award, FURN, PETS, IN, pet, fits, place, pickUp, buy, comfort, tipBonus, inside, solids, panel, rest, soak, adopt, cuddle, marketCard, follow, scenery, targets };
})();
