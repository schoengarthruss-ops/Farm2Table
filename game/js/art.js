'use strict';
// The world and people are original pixel art made in code (close-up food is in food.js).
// One art pixel is 3 world pixels, so a 48px tile is a 16x16 drawing.
const Art = (() => {
  const T = TILE, A = 3, N = 16;
  const seeded = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const snap = v => Math.round(v / A) * A;

  // ---- smooth helpers (mini-games, labels and meters) ----------------------
  function rect(c, x, y, w, h, fill, r = 0, stroke = null, lw = 2) {
    c.beginPath(); if (r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  function oval(c, x, y, rx, ry, fill, stroke = null, lw = 2) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  function emoji(c, ch, x, y, size) {
    c.font = `${size}px "Segoe UI Emoji","Noto Color Emoji",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(ch, x, y);
  }
  function label(c, text, x, y, size = 13) {
    c.font = `700 ${size}px "Segoe UI",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(text).width + 14, h = size + 9;
    rect(c, x - w / 2, y - h / 2, w, h, '#f6d69a', 3, '#5b2c0f', 3);
    c.fillStyle = '#4a230b'; c.fillText(text, x, y + 1);
  }
  function bar(c, x, y, w, p, color) {
    x = snap(x); y = snap(y); w = snap(w);
    c.fillStyle = '#3b2010'; c.fillRect(x, y, w, 9);
    if (p > 0) { c.fillStyle = color; c.fillRect(x + A, y + A, snap((w - 2 * A) * clamp(p, 0, 1)), A); }
  }

  // Pixel art is painted small and scaled up; `low.sharp(draw)` slips full-resolution art in between, keeping the order.
  function layered(view, w, h) {
    const main = view.getContext('2d'), small = canvas(Math.ceil(w / A), Math.ceil(h / A)), low = small.getContext('2d');
    let k = 1;
    const flush = () => {
      main.setTransform(k, 0, 0, k, 0, 0); main.imageSmoothingEnabled = false;
      main.drawImage(small, 0, 0, small.width * A, small.height * A);
      low.save(); low.setTransform(1, 0, 0, 1, 0, 0); low.clearRect(0, 0, small.width, small.height); low.restore();
    };
    low.sharp = draw => {
      const m = low.getTransform(), up = A * k;
      flush();
      main.save(); main.setTransform(m.a * up, m.b * up, m.c * up, m.d * up, m.e * up, m.f * up);
      main.globalAlpha = low.globalAlpha; main.imageSmoothingEnabled = true; draw(main); main.restore();
    };
    // match the canvas to the pixels it really covers on this screen
    const begin = () => {
      const wide = Math.round(view.clientWidth * devicePixelRatio) || w;
      if (view.width !== wide) { view.width = wide; view.height = Math.round(wide * h / w); }
      k = view.width / w;
      low.setTransform(1 / A, 0, 0, 1 / A, 0, 0);
      return low;
    };
    // finish the frame; what is drawn on the returned context after this is in the same w x h units
    const end = () => { flush(); return main; };
    return { begin, end };
  }

  // ---- pixel helpers --------------------------------------------------------
  function make(w, h, draw) {
    const cv = canvas(w, h), g = cv.getContext('2d');
    const p = (x, y, pw, ph, col) => { g.fillStyle = col; g.fillRect(x, y, pw, ph); };
    const box = (x, y, bw, bh, fill, edge = '#3b2010') => { p(x, y, bw, bh, edge); p(x + 1, y + 1, bw - 2, bh - 2, fill); };
    draw(p, box, g);
    return cv;
  }
  // a picture written out as rows of letters
  const pic = (rows, pal) => make(rows[0].length, rows.length, p => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) p(x, y, 1, 1, pal[ch]); })));
  // a shaded, outlined lump made of circles: leaves, rocks, lettuces, onions
  function blob(p, circles, [edge, dark, mid, light], seed = 1) {
    const x0 = Math.floor(Math.min(...circles.map(c => c[0] - c[2]))), x1 = Math.ceil(Math.max(...circles.map(c => c[0] + c[2])));
    const y0 = Math.floor(Math.min(...circles.map(c => c[1] - c[2]))), y1 = Math.ceil(Math.max(...circles.map(c => c[1] + c[2])));
    const hit = (x, y) => circles.findLast(c => (x + 0.5 - c[0]) ** 2 + (y + 0.5 - c[1]) ** 2 <= c[2] * c[2]);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = hit(x, y); if (!c) continue;
      if (!hit(x - 1, y) || !hit(x + 1, y) || !hit(x, y - 1) || !hit(x, y + 1)) { p(x, y, 1, 1, edge); continue; }
      const lit = (-(x - c[0]) * 0.6 - (y - c[1]) * 0.8) / c[2] + (seeded(x + seed, y) - 0.5) * 0.45;
      p(x, y, 1, 1, lit > 0.4 ? light : lit < -0.25 ? dark : mid);
    }
  }
  // draw a sprite in world space: (x, y) is its top-left
  const put = (c, img, x, y, flip) => {
    x = snap(x); y = snap(y);
    if (!flip) c.drawImage(img, x, y, img.width * A, img.height * A);
    else { c.save(); c.translate(x + img.width * A, y); c.scale(-1, 1); c.drawImage(img, 0, 0, img.width * A, img.height * A); c.restore(); }
  };
  const shadow = (c, x, y, w) => { x = snap(x); y = snap(y); c.fillStyle = 'rgba(30,40,10,.28)'; c.fillRect(x - w / 2 + 2 * A, y - 2 * A, w - 4 * A, A); c.fillRect(x - w / 2, y - A, w, 2 * A); c.fillRect(x - w / 2 + 2 * A, y + A, w - 4 * A, A); };

  // an emoji shrunk to a crisp little item sprite with a dark outline
  const icons = new Map();
  function icon(ch, size = 14) {
    const key = ch + size; let img = icons.get(key);
    if (img) return img;
    const n = size + 2;
    img = canvas(n, n); const g = img.getContext('2d', { willReadFrequently: true });
    g.font = `${size}px "Segoe UI Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(ch, n / 2, n / 2 + 1);
    const data = g.getImageData(0, 0, n, n), d = data.data;
    const solidAt = new Uint8Array(n * n);
    for (let i = 0; i < n * n; i++) solidAt[i] = d[i * 4 + 3] > 110 ? 1 : 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = y * n + x, o = i * 4;
      if (solidAt[i]) d[o + 3] = 255;
      else if ((x > 0 && solidAt[i - 1]) || (x < n - 1 && solidAt[i + 1]) || (y > 0 && solidAt[i - n]) || (y < n - 1 && solidAt[i + n])) { d[o] = 59; d[o + 1] = 32; d[o + 2] = 16; d[o + 3] = 255; }
      else d[o + 3] = 0;
    }
    g.putImageData(data, 0, 0); icons.set(key, img);
    return img;
  }
  const item = (c, ch, x, y, size = 14) => { const img = icon(ch, size); put(c, img, x - img.width * A / 2, y - img.height * A / 2); };

  // ---- people ---------------------------------------------------------------
  const HEAD = {
    down: ['................', '.....oooooo.....', '....ohhhhhho....', '...ohhhhhhhho...', '..ohhhhhhhhhho..', '..ohhshhhshhho..', '..ohssssssssho..', '..ohsessssesho..', '..ohsessssesho..', '...orssssssro...', '....osssssso....', '.....oooooo.....'],
    up:   ['................', '.....oooooo.....', '....ohhhhhho....', '...ohhhhhhhho...', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '...ohhhhhhhho...', '....ohhhhhho....', '.....oooooo.....'],
    side: ['................', '.....oooooo.....', '....ohhhhhho....', '...ohhhhhhhho...', '...ohhhhhhhhho..', '...ohhhhhsssho..', '...ohhhsssssso..', '...ohhssssesso..', '...ohhssssesso..', '....ohssssrso...', '.....ossssso....', '.....oooooo.....']
  };
  const BODY = {
    down: ['...occcccccco...', '..occcaaaaccco..', '..ocoaaaaaaoco..', '..osoaaaaaaoso..', '...ocaaaaaaco...'],
    up:   ['...occcccccco...', '..occcccccccco..', '..ococccccccoco.', '..osocccccccoso.', '...occcccccco...'],
    side: ['.....occcco.....', '....occccaao....', '....ocsscaao....', '....occccaao....', '.....occcco.....']
  };
  const LEGS = [
    ['...oppppppppo...', '....oppooppo....', '....obbooobbo...', '.....oo..oo.....'],
    ['...oppppppppo...', '....oppoobbo....', '....obbo.oo.....', '.....oo.........'],
    ['...oppppppppo...', '....obboppo.....', '.....oo.obbo....', '.........oo.....']
  ];
  const HATS = {
    chef: ['....owwwwwwo....', '...owwwwwwwwo...', '...owwwwwwwwo...', '....owddddwo....', '....oooooooo....'],
    straw: ['................', '................', '....oyyyyyyo....', '...oykkkkkkyo...', '.oyyyyyyyyyyyyo.', '..oooooooooooo..'],
    crown: ['................', '....o..oo..o....', '...oyooyyooyo...', '...oyyyyyyyyo...', '...oyqyyyyqyo...', '...oooooooooo...'],
    beret: ['................', '........o.......', '.....oooooo.....', '...ooqqqqqqoo...', '..oqqqqqqqqqqo..', '..oooooooooooo..'],
    cap:   ['................', '................', '.....oooooo.....', '....ojjwwjjo....', '...ojjjwwjjjo...', '...oooooooooooo.'],
    cowboy: ['.....oooooo.....', '....oxxxxxxo....', '....oxxxxxxo....', '....okkkkkko....', 'oo..oxxxxxxo..oo', 'oxxxxxxxxxxxxxxo', '.oooooooooooooo.'],
    tophat: ['....oooooooo....', '....ozzzzzzo....', '....ozzzzzzo....', '....ozzzzzzo....', '....oqqqqqqo....', '..oooooooooooo..']
  };
  // hair that goes beyond the basic cut: [first row, pixels] for each way of facing
  const STYLES = {
    long: {
      down: [12, ['..oh........ho..', '.ohho......ohho.', '.ohho......ohho.', '.ohho......ohho.', '.ohho......ohho.', '.ohho......ohho.', '..oo........oo..']],
      up: [13, ['..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '...ohhhhhhhho...', '....oooooooo....']],
      side: [12, ['..ohhh..........', '..ohhhh.........', '..ohhhh.........', '..ohhhh.........', '..ohhh..........', '...ooo..........']]
    },
    ponytail: {
      down: [8, ['.............oo.', '............ohho', '.............oho', '.............oho', '.............oho', '..............o.']],
      up: [10, ['.......oo.......', '......oqqo......', '......ohho......', '......ohho......', '......ohho......', '......ohho......', '.......ho.......', '.......o........']],
      side: [8, ['..oo............', '.ohho...........', 'ohhq............', 'ohho............', 'ohho............', '.oo.............']]
    },
    spiky: {   // three spikes, centred; from the side they sweep back
      down: [3, ['.......oo.......', '...o..ohho..o...', '..oho.ohho.oho..', '..ohhohhhhohho..', '..ohhhhhhhhhho..']],
      up: [3, ['.......oo.......', '...o..ohho..o...', '..oho.ohho.oho..', '..ohhohhhhohho..', '..ohhhhhhhhhho..']],
      side: [3, ['....o...oo......', '...oho.ohho.o...', '...ohhohhhhoho..', '...ohhhhhhhhho..', '...ohhhhhhhhho..']]
    }
  };
  // under a hat only the fuller sides show, so no tips poke out beside it
  const UNDER_HAT = {
    spiky: {
      down: [6, ['...ohhhhhhhho...', '..ohhhhhhhhhho..']],
      up: [6, ['...ohhhhhhhho...', '..ohhhhhhhhhho..']],
      side: [6, ['...ohhhhhhhho...', '...ohhhhhhhhho..']]
    }
  };
  const people = new Map();
  function sprite(dir, frame, look) {
    const key = [dir, frame, look.shirt, look.skin, look.hair, look.hat, look.apron, look.style, look.extra].join('|');
    let img = people.get(key);
    if (img) return img;
    const pal = { o: '#3b2010', h: look.hair, s: look.skin, e: '#2a1a12', r: '#e8907a', c: look.shirt, a: look.apron || look.shirt, p: '#4a5a8a', b: '#6b3d22', w: '#ffffff', d: '#c9ced8', y: '#e8c158', k: '#a8582c', q: '#b0342a', j: '#ff6fbf', x: '#a86a34', z: '#2a2a33' };
    const body = pic([...HEAD[dir], ...BODY[dir], ...LEGS[frame]], pal);
    img = canvas(16, 25); const g = img.getContext('2d');
    g.drawImage(body, 0, 4);
    const cut = ((look.hat && UNDER_HAT[look.style]) || STYLES[look.style])?.[dir];
    if (cut) g.drawImage(pic(cut[1], pal), 0, cut[0]);
    face(g, dir, look);
    if (look.hat) g.drawImage(pic(HATS[look.hat], pal), 0, look.hat === 'straw' ? 3 : 1);
    people.set(key, img);
    return img;
  }
  // glasses and the like, painted over the eyes (nothing to see from behind)
  function face(g, dir, look) {
    if (!look.extra || look.extra === 'none' || dir === 'up') return;
    const p = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const eyes = dir === 'side' ? [10] : [5, 10];
    if (look.extra === 'glasses') {
      for (const x of eyes) { p(x - 1, 10, 3, 1, '#2a2a33'); p(x - 1, 13, 3, 1, '#2a2a33'); p(x - 1, 11, 1, 2, '#2a2a33'); p(x + 1, 11, 1, 2, '#2a2a33'); }
      if (dir === 'down') p(7, 11, 2, 1, '#2a2a33'); else p(6, 11, 3, 1, '#2a2a33');
    } else if (look.extra === 'shades') {
      for (const x of eyes) { p(x - 1, 11, 3, 2, '#16161c'); p(x - 1, 11, 1, 1, '#8fd8ff'); }
      if (dir === 'down') p(7, 11, 2, 1, '#16161c'); else p(6, 11, 3, 1, '#16161c');
    } else if (look.extra === 'moustache') {
      if (dir === 'down') { p(6, 13, 4, 1, look.hair); p(5, 14, 2, 1, look.hair); p(9, 14, 2, 1, look.hair); }
      else { p(10, 13, 4, 1, look.hair); p(10, 14, 1, 1, look.hair); }
    }
  }
  const HAIR = ['#6b3d22', '#2f2420', '#c9732e', '#e0b64a', '#8a3b2a', '#555a66', '#a0522d'];
  function person(c, w, shirt, opts = {}) {
    const x = w.x * T, y = w.y * T, moving = w.path && w.path.length;
    const dir = w.dir || 'down';
    const frame = moving ? [1, 0, 2, 0][Math.floor(w.step * 9) % 4] : 0;
    const look = { shirt, skin: opts.skin || '#f2c196', hair: opts.hair || HAIR[(w.id || shirt.charCodeAt(2)) % HAIR.length], hat: HATS[opts.hat] ? opts.hat : opts.hat ? 'straw' : null, apron: typeof opts.apron === 'string' ? opts.apron : opts.apron ? '#f4efe2' : null, style: opts.style, extra: opts.extra };
    shadow(c, x, y + 14, 36);
    put(c, sprite(dir === 'left' || dir === 'right' ? 'side' : dir, frame, look), x - 24, y - 60 - (moving && frame === 0 ? A : 0), dir === 'left');
  }

  // your own chef, in whatever they have on
  function chef(c, w, look = S.look) {
    const pick = slot => STYLE[slot].items[look[slot]] || Object.values(STYLE[slot].items)[0];
    person(c, w, pick('shirt')[2], { skin: pick('skin')[2], hair: pick('hair')[2], hat: look.hat === 'none' ? null : look.hat, apron: pick('apron')[2], style: look.hairstyle, extra: look.extra });
  }

  // ---- animals --------------------------------------------------------------
  const HEN = ['.........rr...', '........orrro.', '........owwwo.', '.......owwewyy', '..oo...owwwwo.', '.owwo.owwwwro.', '.owwwwwwwwwo..', '.owwwwdddwwo..', '.owwwddddwwo..', '..owwwwwwwo...', '...ooooooo....', '....y...y.....', '...yy..yy.....'];
  const CHICK = ['.....oooo...', '....occcco..', '....occecyy.', '.oooocccco..', 'occccccccco.', 'occcddcccco.', '.occccccco..', '..ooooooo...', '...y..y.....'];
  const COW = [
    '......................n.....n.', '......................nooooon.', '....................ooowwwkwoo', '....ooooooooooooooooowwwwwkkko', '..oowwwkkkwwwwwwwwwwowwewwwewo',
    '.owwwwkkkkkwwwwwkkwwowwwwwwwwo', 'owwwwwkkkkwwwwwkkkkwomffffffmo', 'owwwwwwkkwwwwwwkkkkwomfofffofo', 'owwwwwwwwwwwwwwwkkwwwomffffffo', 'owwwwwwwwwwkkkwwwwwwwwooooooo.',
    'oowwkkwwwwkkkkkwwwwwwwo.......', 'o.owkkwwwwwkkkwwwwwwwwo.......', 'k..owwwwwfffwwwwwwwwwo........', 'k..owwoofffffoooowwoo.........', '...owwo.owwo....owwoowwo......', '...owwo.owwo....owwo.owwo.....', '...obbo.obbo....obbo.obbo.....'];
  const animals = {
    hen: pic(HEN, { o: '#5a4030', w: '#fdf8ee', d: '#e4d8c4', e: '#222', r: '#d8412f', y: '#eda12f' }),
    chick: pic(CHICK, { o: '#8a6a20', c: '#ffe36b', d: '#eec238', e: '#222', y: '#eda12f' }),
    cow: pic(COW, { o: '#4a3020', w: '#f8f2e6', k: '#5a4034', e: '#1c120c', m: '#c77a6e', f: '#f2aca0', n: '#e8d8a8', b: '#5a4034' })
  };
  function chicken(c, x, y, grown, flip, t) {
    const img = grown ? animals.hen : animals.chick, peck = Math.sin(t * 4 + x) > 0.75 ? A : 0;
    shadow(c, x, y + 16, img.width * A - 6);
    put(c, img, x - img.width * A / 2, y + 16 - img.height * A + peck, flip < 0);
  }
  function cow(c, x, y, grown, flip) {
    const k = grown ? 1 : 0.67, img = animals.cow;
    shadow(c, x, y + 24, 74 * k);
    c.save(); c.translate(snap(x), snap(y + 24)); c.scale(flip < 0 ? -A * k : A * k, A * k); c.drawImage(img, -img.width / 2, -img.height); c.restore();
  }

  // ---- plants, rocks and furniture ------------------------------------------
  const LEAF = ['#23461d', '#357a2b', '#4f9e36', '#7cc444'], PINE = ['#163b2c', '#1f5a3c', '#2f7a47', '#4f9d55'], STONE = ['#46444e', '#6f6d7a', '#94929e', '#bdbbc6'];
  const oak = make(34, 46, p => {
    p(14, 29, 7, 15, '#3b2010'); p(15, 29, 5, 14, '#8a5428'); p(15, 29, 2, 14, '#a86a34'); p(12, 43, 11, 2, '#6b3d22'); p(19, 33, 3, 2, '#5b2c0f');
    blob(p, [[10, 22, 9], [24, 22, 9], [17, 26, 9], [17, 13, 12], [9, 15, 7], [25, 15, 7]], LEAF, 3);
  });
  const pine = make(34, 46, p => {
    p(14, 34, 6, 10, '#3b2010'); p(15, 34, 4, 9, '#7a4a24'); p(12, 43, 10, 2, '#5b2c0f');
    for (const [top, half, h] of [[16, 16, 22], [9, 13, 19], [1, 10, 17]]) for (let y = 0; y < h; y++) {
      const w = Math.max(1, Math.round(half * (y + 2) / (h + 1))), x = 17 - w;
      p(x, top + y, w * 2, 1, PINE[2]); p(x, top + y, Math.ceil(w * 0.6), 1, PINE[3]); p(17 + Math.floor(w * 0.45), top + y, Math.ceil(w * 0.55), 1, PINE[1]);
      p(x, top + y, 1, 1, PINE[0]); p(x + w * 2 - 1, top + y, 1, 1, PINE[0]);
      if (y === h - 1) for (let k = 0; k < w * 2; k++) p(x + k, top + y + (k % 4 < 2 ? 1 : 0), 1, 1, PINE[0]);
    }
  });
  const stump = make(16, 16, p => { p(3, 7, 10, 8, '#3b2010'); p(4, 9, 8, 5, '#8a5428'); p(4, 8, 8, 3, '#d9a866'); p(6, 9, 4, 1, '#a86a34'); p(2, 14, 3, 1, '#6b3d22'); p(11, 14, 3, 1, '#6b3d22'); });
  const rock = make(18, 16, p => { blob(p, [[9, 9, 6.5], [5, 11, 4], [13, 11, 4]], STONE, 9); p(7, 6, 3, 1, '#e2e0ea'); });
  const rubble = make(16, 16, p => { blob(p, [[5, 12, 2.5]], STONE); blob(p, [[11, 13, 2]], STONE); blob(p, [[9, 10, 1.8]], STONE); });
  const bush = make(14, 11, p => blob(p, [[4, 6, 4], [10, 6, 4], [7, 4, 4]], LEAF, 5));

  const shoots = (p, h) => { for (const [x, d] of [[5, -1], [8, 0], [11, 1]]) { p(x, 12 - h, 1, h, '#4f9e36'); p(x + d, 12 - h, 1, 2, '#7cc444'); } };
  const CROP_ART = {
    seedling: p => { p(7, 9, 1, 4, '#357a2b'); p(5, 8, 2, 2, '#7cc444'); p(8, 8, 2, 2, '#7cc444'); },
    leaves: p => blob(p, [[5, 10, 3], [11, 10, 3], [8, 8, 3.5]], LEAF, 2),
    tomato: p => { blob(p, [[5, 9, 4], [11, 9, 4], [8, 6, 4.5]], LEAF, 4); for (const [x, y] of [[3, 8], [9, 5], [10, 10], [5, 11]]) { p(x, y, 3, 3, '#8e1f14'); p(x, y, 2, 2, '#e8432c'); p(x, y, 1, 1, '#ff9a7a'); } },
    lettuce: p => { blob(p, [[4, 10, 3.5], [12, 10, 3.5], [8, 7, 4], [8, 11, 4]], ['#3f7a24', '#6aa63f', '#93d05c', '#c6ee8a'], 6); p(7, 7, 2, 3, '#e4f7c0'); },
    onion: p => { shoots(p, 8); blob(p, [[8, 11, 4.2]], ['#5a2a4c', '#8b4d77', '#c07aa8', '#eab0d4'], 2); },
    carrot: p => { blob(p, [[5, 6, 2.6], [8, 4, 3], [11, 6, 2.6]], LEAF, 8); p(6, 8, 5, 3, '#a5540d'); p(6, 8, 4, 2, '#f08a24'); p(7, 11, 3, 2, '#d9741a'); p(8, 13, 1, 1, '#a5540d'); },
    potato: p => { blob(p, [[5, 7, 3.5], [11, 7, 3.5], [8, 5, 3.5]], LEAF, 11); blob(p, [[5, 12, 2.8]], ['#6b4a24', '#a87c42', '#c89a5b', '#e6c088']); blob(p, [[11, 12, 2.8]], ['#6b4a24', '#a87c42', '#c89a5b', '#e6c088']); },
    wheat: p => { for (const [x, top] of [[3, 4], [6, 2], [9, 3], [12, 5]]) { p(x, top + 4, 1, 10 - top, '#a77b18'); for (let k = 0; k < 3; k++) { p(x - 1, top + k * 2, 1, 2, '#f4d06a'); p(x + 1, top + k * 2, 1, 2, '#d9a83a'); } p(x, top - 1, 1, 6, '#e8bd4a'); } }
  };
  const crops = Object.fromEntries(Object.entries(CROP_ART).map(([k, f]) => [k, make(16, 16, p => f(p))]));
  const soil = wet => make(16, 16, p => {
    const [edge, base, ridge, low] = wet ? ['#3a2012', '#6a4126', '#7e5232', '#523019'] : ['#6b4526', '#a9713f', '#c08a52', '#8c5a30'];
    p(1, 1, 14, 14, edge); p(2, 2, 12, 12, base);
    for (let y = 3; y < 14; y += 4) { p(2, y, 12, 1, ridge); p(2, y + 2, 12, 1, low); }
    for (let i = 0; i < 9; i++) p(2 + Math.floor(seeded(i, 2) * 12), 2 + Math.floor(seeded(i, 7) * 12), 1, 1, ridge);
    for (const [x, y] of [[1, 1], [14, 1], [1, 14], [14, 14]]) g_clear(p, x, y);
  });
  function g_clear(p, x, y) { p(x, y, 1, 1, 'rgba(0,0,0,.15)'); }
  const DRY = soil(false), WET = soil(true);

  const wood = (p, box, x, y, w, h) => { box(x, y, w, h, '#b9743c'); p(x + 1, y + 1, w - 2, 1, '#e0a564'); for (let k = 5; k < h - 1; k += 5) p(x + 1, y + k, w - 2, 1, '#96582a'); };
  const counter = (w, h, top, extra) => make(w * N, h * N + 4, (p, box) => {
    wood(p, box, 0, 5, w * N, h * N - 1);
    box(0, 0, w * N, h * N - 4, top); p(1, 1, w * N - 2, 1, '#ffffff66'); p(1, h * N - 6, w * N - 2, 1, '#00000022');
    extra(p, box);
  });
  const furniture = {
    fridge: make(16, 30, (p, box) => { box(1, 0, 14, 29, '#dfe8ee'); p(2, 1, 3, 27, '#f6fbff'); p(12, 1, 2, 27, '#b6c4ce'); p(2, 11, 12, 1, '#3b2010'); p(11, 5, 1, 4, '#5a6a76'); p(11, 14, 1, 7, '#5a6a76'); p(5, 3, 3, 3, '#e8432c'); p(5, 29, 2, 1, '#3b2010'); }),
    chop: counter(2, 1, '#d6d9de', (p, box) => { box(3, 2, 19, 8, '#e3b473'); p(5, 4, 12, 1, '#c8955a'); p(5, 7, 14, 1, '#c8955a'); p(19, 3, 9, 2, '#eef1f5'); p(19, 5, 9, 1, '#9aa0aa'); p(28, 3, 3, 3, '#4a2f1d'); p(8, 3, 4, 4, '#4f9e36'); p(9, 3, 2, 2, '#93d05c'); }),
    fish: counter(1, 2, '#b9d4e2', (p, box) => { box(3, 3, 10, 13, '#7fb4cf'); p(5, 7, 6, 3, '#8fa1ab'); p(4, 6, 2, 5, '#8fa1ab'); p(10, 8, 1, 1, '#222'); p(6, 8, 3, 1, '#c6d2d8'); box(4, 19, 8, 5, '#e8c158'); p(5, 25, 6, 2, '#eef1f5'); }),
    butcher: counter(1, 2, '#e3b473', (p, box) => { for (let y = 3; y < 27; y += 3) p(2, y, 12, 1, '#c8955a'); box(3, 4, 10, 8, '#c24b42'); p(5, 6, 4, 1, '#f6d3c4'); p(6, 9, 5, 1, '#f6d3c4'); p(1, 6, 3, 3, '#f1e2c8'); box(4, 16, 8, 7, '#d6d9de'); p(7, 23, 2, 5, '#4a2f1d'); }),
    stove: make(48, 20, (p, box) => { box(0, 3, 48, 17, '#4a4d58'); box(0, 0, 48, 12, '#33363f'); p(1, 1, 46, 1, '#6a6e7a'); for (let i = 0; i < 4; i++) { box(2 + i * 11.5 | 0, 2, 10, 9, '#202229'); p((4 + i * 11.5) | 0, 6, 6, 1, '#4a4d58'); p((6 + i * 11.5) | 0, 4, 2, 5, '#4a4d58'); } for (let i = 0; i < 6; i++) p(4 + i * 7, 15, 2, 2, '#d8893a'); }),
    counter: counter(2, 2, '#eadfc4', (p, box) => { box(3, 4, 11, 9, '#5b86b8'); p(5, 6, 7, 3, '#8fb4dc'); box(17, 13, 12, 11, '#ffffff'); p(20, 16, 6, 5, '#e4e8ee'); p(19, 4, 2, 7, '#c8955a'); p(23, 3, 2, 8, '#c8955a'); }),
    pass: counter(1, 5, '#e7c38a', (p, box) => { for (let y = 6; y < 74; y += 5) p(2, y, 12, 1, '#d4aa6a'); box(4, 4, 8, 4, '#e8c158'); p(5, 3, 6, 1, '#e8c158'); p(7, 1, 2, 2, '#a77b18'); }),
    takeaway: counter(1, 1, '#e7c38a', (p, box) => { box(1, 3, 9, 8, '#c8955a'); p(2, 6, 7, 1, '#c4492f'); box(8, 1, 7, 6, '#d9a867'); p(11, 2, 1, 4, '#c4492f'); }),
    market: make(32, 30, (p, box) => {
      wood(p, box, 1, 18, 30, 12); p(3, 6, 2, 14, '#6b3d22'); p(27, 6, 2, 14, '#6b3d22');
      for (let i = 0; i < 8; i++) { const col = i % 2 ? '#f4efe2' : '#c4492f'; p(i * 4, 2, 4, 8, col); p(i * 4 + 1, 10, 2, 2, col); }
      p(0, 1, 32, 1, '#3b2010'); box(5, 15, 7, 5, '#e8432c'); box(13, 15, 7, 5, '#7cc444'); box(21, 15, 6, 5, '#f08a24');
    }),
    coopHouse: make(38, 34, (p, box) => {
      wood(p, box, 4, 14, 30, 19); for (let y = 0; y < 14; y++) { const w = 6 + y * 2.4 | 0; p(19 - (w >> 1), y + 1, w, 1, y % 3 ? '#c4492f' : '#8e2e1c'); }
      box(14, 20, 10, 13, '#3b2010'); box(27, 18, 5, 5, '#ffe9a0'); p(2, 14, 34, 2, '#8e2e1c');
    }),
    barn: make(48, 40, (p, box) => {
      box(4, 17, 40, 22, '#b04030'); for (let x = 9; x < 43; x += 6) p(x, 18, 1, 20, '#8e2e1c');
      for (let y = 0; y < 17; y++) { const w = y < 8 ? 18 + y * 3 : 40 + (y - 8); p(24 - (w >> 1), y + 1, w, 1, y % 3 ? '#8a5428' : '#6b3d22'); }
      box(17, 23, 14, 16, '#f4efe2'); box(18, 24, 12, 14, '#7a2a1c'); for (let k = 0; k < 12; k++) { p(18 + k, 24 + k, 1, 1, '#f4efe2'); p(29 - k, 24 + k, 1, 1, '#f4efe2'); }
      box(21, 8, 6, 6, '#ffe9a0');
    }),
    harvester: make(32, 26, (p, box) => { box(3, 9, 22, 10, '#c4492f'); box(14, 1, 11, 10, '#9ed4ea'); p(15, 2, 9, 1, '#fff'); p(13, 0, 13, 2, '#8e2e1c'); p(6, 4, 2, 6, '#46444e'); blob(p, [[8, 19, 5]], ['#1c1e22', '#2c2e34', '#46444e', '#6f6d7a']); blob(p, [[22, 17, 7]], ['#1c1e22', '#2c2e34', '#46444e', '#6f6d7a']); p(21, 16, 3, 3, '#e8c158'); p(7, 18, 3, 3, '#e8c158'); }),
    sawmill: make(32, 26, (p, box) => { wood(p, box, 1, 15, 30, 9); box(3, 22, 4, 4, '#6b3d22'); box(25, 22, 4, 4, '#6b3d22'); blob(p, [[17, 12, 8]], ['#5a5e68', '#9aa0aa', '#c9ced8', '#eef1f5']); p(16, 11, 3, 3, '#46444e'); p(1, 9, 10, 7, '#a86a34'); p(1, 10, 2, 5, '#e0a564'); }),
    crusher: make(16, 30, (p, box) => { box(1, 8, 14, 21, '#8d8f9a'); box(0, 3, 16, 7, '#6f6d7a'); p(3, 5, 10, 2, '#33363f'); box(4, 15, 8, 8, '#46444e'); p(7, 16, 2, 6, '#e8c158'); p(5, 18, 6, 2, '#e8c158'); blob(p, [[8, 4, 3]], STONE); }),
    lot: make(32, 32, (p) => { for (let i = 1; i < 31; i += 4) { p(i, 1, 2, 1, '#6b4526'); p(i, 30, 2, 1, '#6b4526'); p(1, i, 1, 2, '#6b4526'); p(30, i, 1, 2, '#6b4526'); } p(12, 14, 9, 8, '#3b2010'); p(13, 15, 7, 6, '#c99a3a'); p(13, 10, 7, 1, '#3b2010'); p(13, 11, 1, 4, '#3b2010'); p(19, 11, 1, 4, '#3b2010'); p(16, 17, 1, 2, '#3b2010'); }),
    door: make(16, 16, (p, box) => { wood(p, box, 2, 1, 12, 14); p(11, 8, 1, 2, '#e8c158'); }),
    sign: make(16, 18, (p, box) => { p(7, 8, 2, 10, '#6b3d22'); box(1, 1, 14, 9, '#e0a564'); p(4, 5, 6, 2, '#3b82b8'); p(10, 4, 2, 4, '#3b82b8'); })
  };
  const tableSprite = fancy => make(22, 18, (p, box) => {
    for (const x of [0, 17]) { box(x, 2, 5, 9, '#8a5428'); p(x + 2, 4, 1, 5, '#5b2c0f'); box(x, 10, 5, 4, '#c8844a'); p(x + 1, 14, 1, 3, '#3b2010'); p(x + 3, 14, 1, 3, '#3b2010'); }
    p(6, 13, 2, 5, '#3b2010'); p(14, 13, 2, 5, '#3b2010');
    box(4, 9, 14, 6, fancy ? '#d8cfba' : '#8a5428');
    box(4, 2, 14, 10, fancy ? '#f8f4ea' : '#d99a58'); p(5, 3, 12, 1, fancy ? '#ffffff' : '#eab774');
    if (fancy) { p(10, 3, 2, 8, '#c4492f'); p(10, 12, 2, 2, '#c4492f'); } else { p(5, 7, 12, 1, '#c8844a'); }
  });
  const TABLES = [tableSprite(false), tableSprite(true)];
  const flower = make(8, 10, p => { p(2, 6, 4, 4, '#c4492f'); p(3, 4, 1, 3, '#357a2b'); p(2, 1, 3, 3, '#f7c6e0'); p(3, 2, 1, 1, '#e8c158'); });
  const decor = [
    make(16, 12, (p, box) => { box(0, 0, 16, 12, '#e8c158'); p(2, 2, 12, 8, '#9ed4ea'); p(2, 7, 12, 3, '#5f9e3c'); p(10, 3, 2, 2, '#fff2a0'); }),
    make(14, 18, (p, box) => { box(3, 12, 8, 6, '#c4603a'); blob(p, [[4, 8, 3.5], [10, 8, 3.5], [7, 4, 4]], LEAF, 6); }),
    make(8, 16, (p, box) => { box(1, 13, 6, 3, '#e8c158'); box(2, 5, 4, 9, '#f4efe2'); p(3, 1, 2, 4, '#f08a24'); p(3, 2, 1, 2, '#ffe36b'); }),
    make(16, 20, (p, box) => { box(1, 3, 14, 17, '#8a3b5a'); box(3, 0, 10, 6, '#e8c158'); box(3, 7, 10, 6, '#202229'); p(5, 9, 6, 2, '#7cc444'); p(3, 15, 10, 3, '#3b2010'); })
  ];

  // ---- floors, walls and rugs (the styles are listed in DECOR) --------------
  const styleOf = (slot, id) => (DECOR[slot].items[id] || Object.values(DECOR[slot].items)[0])[2];
  const painter = g => (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };

  function floorTile(p, X, Y, x, y, st) {
    if (st.kind === 'planks') {
      for (let k = 0; k < N; k += 8) { p(X, Y + k, N, 8, (y * 2 + k / 8) % 3 ? st.a : st.b); p(X, Y + k + 7, N, 1, st.line); p(X, Y + k, N, 1, st.hi); p(X + ((x * 7 + y * 3 + k) % 14) + 1, Y + k, 1, 7, st.line); }
    } else if (st.kind === 'check') {
      for (const [a, b, col] of [[0, 0, st.a], [8, 8, st.a], [8, 0, st.b], [0, 8, st.b]]) p(X + a, Y + b, 8, 8, col);
      p(X, Y, N, 1, st.line); p(X, Y, 1, N, st.line);
    } else if (st.kind === 'parquet') {
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const X0 = X + i * 8, Y0 = Y + j * 8;
        p(X0, Y0, 8, 8, st.line);
        for (let k = 0; k < 2; k++) if ((i + j) % 2) p(X0, Y0 + k * 4, 7, 3, k ? st.b : st.a); else p(X0 + k * 4, Y0, 3, 7, k ? st.b : st.a);
      }
    } else if (st.kind === 'carpet') {
      p(X, Y, N, N, st.a); p(X + 7, Y + 5, 2, 6, st.b); p(X + 5, Y + 7, 6, 2, st.b); p(X + 7, Y + 7, 2, 2, st.hi);
      for (const [a, b] of [[0, 0], [14, 0], [0, 14], [14, 14]]) p(X + a, Y + b, 2, 2, st.b);
    } else {   // polished slabs with veins
      p(X, Y, N, N, st.a);
      for (let i = 0; i < 2; i++) { let a = seeded(x + i * 9, y) * 10 | 0; const b = seeded(x, y + i * 7) * 9 | 0; for (let k = 0; k < 6; k++, a++) p(X + (a % 15), Y + b + (k >> 1) + 1, 2, 1, st.b); }
      p(X + 2, Y + 2, 3, 1, '#ffffff99'); p(X, Y, N, 1, st.line); p(X, Y, 1, N, st.line);
    }
  }
  // the wall face you can see
  function wallFace(p, X, Y, x, st) {
    p(X, Y, N, N, st.mortar); p(X, Y, N, 5, st.cap); p(X, Y + 4, N, 1, st.capLine);
    if (st.kind === 'stripes') { p(X, Y + 5, N, 11, st.face); for (let i = 1; i < N; i += 4) p(X + i, Y + 5, 2, 9, st.hi); p(X, Y + 14, N, 2, st.seam); }
    else if (st.kind === 'panel') { p(X, Y + 5, N, 11, st.face); p(X, Y + 7, N, 1, st.hi); p(X, Y + 8, N, 1, st.seam); for (const i of [2, 10]) { p(X + i, Y + 10, 4, 5, st.seam); p(X + i + 1, Y + 11, 2, 3, st.face); } }
    else { for (let k = 5; k < N; k += 4) { p(X, Y + k, N, 3, st.face); p(X, Y + k, N, 1, st.hi); } p(X + (x % 2 ? 4 : 11), Y + 5, 1, N - 5, st.seam); }
  }
  // the top of a wall running up and down
  function wallSide(p, X, Y, left, right, st) {
    p(X, Y, N, N, '#3b2010');
    p(X + (left ? 0 : 1), Y, N - 2 + (left ? 1 : 0) + (right ? 1 : 0), N, st.side); p(X + 3, Y, 1, N, st.sideDark); p(X + 12, Y, 1, N, st.sideDark); p(X + 4, Y, 2, N, st.sideHi);
  }
  function rug(p, x, y, w, h, st) {
    if (!st) return;
    p(x, y, w, h, st.edge); p(x + 3, y + 3, w - 6, h - 6, st.trim); p(x + 5, y + 5, w - 10, h - 10, st.body);
    if (st.check) for (let j = 5; j < h - 5; j += 4) for (let i = 5; i < w - 5; i += 4) { if ((i + j) % 8 === 2) p(x + i, y + j, Math.min(4, w - 5 - i), Math.min(4, h - 5 - j), st.check); }
    else for (let j = 14; j < h - 14; j += 14) { p(x + w / 2 - 3, y + j, 6, 6, st.trim); p(x + w / 2 - 1, y + j + 2, 2, 2, st.edge); }
    for (let i = 1; i < w; i += 4) { p(x + i, y - 2, 1, 2, st.trim); p(x + i, y + h, 1, 2, st.trim); }
  }
  // a little cut-away of the restaurant, for the style shop: kitchen on the left, dining room on the right
  function room(look) {
    const W = 8, H = 5, cv = canvas(W * N, H * N), g = cv.getContext('2d'), p = painter(g);
    const kitchen = styleOf('kitchen', look.kitchen), dining = styleOf('floor', look.floor), wall = styleOf('wall', look.wall);
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) floorTile(p, x * N, y * N, x, y, x < 3 ? kitchen : dining);
    rug(p, 3 * N + 8, N + 7, 2 * N - 2, 2 * N + 2, styleOf('rug', look.rug));
    g.drawImage(TABLES[0], 5 * N + 7, 2 * N - 2);
    p(0, N, W * N, 3, 'rgba(50,20,0,.25)');
    for (let y = 1; y < H; y++) { wallSide(p, 0, y * N, false, false, wall); wallSide(p, (W - 1) * N, y * N, false, false, wall); }
    for (let x = 0; x < W; x++) wallFace(p, x * N, 0, x, wall);
    return cv;
  }

  // ---- the city (after prestige): paving, streets and buildings instead of grass and woods ----
  const STREET_DECOR = [[10, 2], [19, 1], [30, 2], [31, 3], [1, 13], [9, 26], [29, 11], [38, 20], [32, 2], [2, 10]];   // bushes on the farm; lamps and planters in town
  const INK = '#2b2e38';
  function pavement(p, r) {
    p(0, 0, MW * N, MH * N, '#bdb8ae');
    for (let y = 0; y < MH * N; y += 8) for (let x = (y / 8) % 2 ? -6 : 0; x < MW * N; x += 12) {
      if (r(x, y, 4) < 0.12) p(x, y, 12, 8, '#b2ada3');
      p(x, y, 12, 1, '#a5a096'); p(x, y, 1, 8, '#a5a096');
    }
    // planted beds: crops, cows, a park for the trees; a building site for the rocks
    const bed = (x, y, w, h, base, a, b) => {
      const X = x * N, Y = y * N, W = w * N, H = h * N;
      p(X - 2, Y - 2, W + 4, H + 4, '#6f747f'); p(X - 1, Y - 1, W + 2, H + 2, '#d8d4cc'); p(X + 1, Y + 1, W - 2, H - 2, base);
      for (let i = 0; i < w * h * 5; i++) p(X + 2 + r(i, 20 + x) * (W - 6) | 0, Y + 2 + r(i, 21 + y) * (H - 6) | 0, 2, 2, i % 2 ? a : b);
    };
    bed(1.5, 2.5, 7, 8.25, '#72b446', '#86c653', '#5c9c37');
    bed(20.25, 2.25, 8.5, 7.5, '#72b446', '#86c653', '#5c9c37');
    bed(1.25, 14.25, 9.25, 12.25, '#72b446', '#86c653', '#5c9c37');
    bed(32.25, 20.5, 6.5, 6.25, '#a9a39a', '#8b857c', '#cfcac2');
    for (let x = 32.25 * N; x < 38.75 * N; x += 8) { p(x, 20.5 * N - 6, 4, 3, '#f0c02c'); p(x + 4, 20.5 * N - 6, 4, 3, INK); }
  }
  function roadMarks(p) {
    for (let x = 2 * N; x < 32 * N; x += 14) p(x, 12 * N - 1, 7, 2, '#f0c02c');
    for (let y = 14 * N; y < 26 * N; y += 14) { p(31 * N - 1, y, 2, 7, '#f0c02c'); p(11.75 * N - 1, y, 2, 7, '#f0c02c'); }
    for (let y = 11 * N + 4; y < 13 * N - 4; y += 6) p(20 * N + 2, y, 2 * N - 4, 3, '#eef0f2');   // crossing by the kitchen door
  }
  function fountain(p, x, y) {
    const disc = (rad, col, dy = 0) => { for (let j = -rad; j <= rad; j++) { const w = Math.round(Math.sqrt(rad * rad - j * j)); p(x - w, y + dy + j, w * 2 + 1, 1, col); } };
    disc(19, '#4c4f58'); disc(17, '#c9ced8'); disc(13, '#54a2d6'); disc(5, '#8d929d');
    p(x - 2, y - 14, 5, 14, '#c9ced8'); p(x - 3, y - 16, 7, 3, '#8d929d');
    for (const [a, b] of [[0, -22], [0, -20], [-4, -19], [4, -19], [-7, -16], [7, -16], [-9, -11], [9, -11], [-10, -6], [10, -6]]) p(x + a, y + b, 2, 3, '#dff2ff');
  }
  function cityEdge(g, p, r) {
    const paints = [['#a4512f', '#7e3c22'], ['#e2d3ac', '#a8946a'], ['#5f7fa6', '#42597a'], ['#c9933a', '#946824'], ['#4f8a7a', '#356055'], ['#8d6a9c', '#644a72']];
    const pick = i => paints[(i + S.prestige) % paints.length];
    // shop fronts along the top
    for (let x = 0, i = 0; x < MW * N; i++) {
      const w = 40 + (r(i, 31) * 4 | 0) * 8, h = 23 + (r(i, 32) * 3 | 0) * 2, [wall, dark] = pick(i);
      p(x, 0, w, h + 1, INK); p(x + 1, 0, w - 2, h, wall); p(x + 1, 0, w - 2, 3, dark);
      for (let wx = x + 5; wx < x + w - 9; wx += 10) { p(wx - 1, 5, 8, 9, INK); p(wx, 6, 6, 7, r(wx, 33) < 0.35 ? '#ffe9a0' : '#9ed4ea'); p(wx + 3, 6, 1, 7, INK); p(wx, 6, 3, 1, '#ffffff'); }
      p(x + 3, h - 8, w - 6, 1, INK);
      for (let k = 0; k * 4 < w - 6; k++) p(x + 3 + k * 4, h - 7, Math.min(4, w - 6 - k * 4), 4, k % 2 ? '#f4efe2' : dark);
      x += w;
    }
    for (const a of ADDRESSES) {
      const x = a.x * N;
      p(x + 1, 9, 14, 21, INK); p(x + 2, 10, 12, 3, '#f0c02c'); p(x + 3, 13, 10, 16, '#8a5428'); p(x + 4, 14, 8, 6, '#9ed4ea'); p(x + 10, 22, 2, 2, '#ffe36b'); p(x, 30, 16, 2, '#6f747f');
    }
    // flat roofs seen from above down both sides and along the bottom, leaving the guests' way in clear
    const roof = (x, y, w, h, i) => {
      const [wall, dark] = pick(i);
      p(x, y, w, h, INK); p(x + 1, y + 1, w - 2, h - 2, wall); p(x + 3, y + 3, w - 6, h - 6, dark);
      if (w > 20 || h > 30) { const ax = x + 4 + (r(i, 34) * Math.max(1, w - 14) | 0), ay = y + 4 + (r(i, 35) * Math.max(1, h - 12) | 0); p(ax, ay, 8, 6, INK); p(ax + 1, ay + 1, 6, 4, '#c9ced8'); p(ax + 2, ay + 2, 4, 1, '#8d929d'); }
    };
    for (const [x0, seed] of [[0, 2], [MW * N - 14, 5]]) for (let y = 24, i = seed; y < MH * N - 16; i++) { const h = Math.min(40 + (r(i, x0 + 36) * 4 | 0) * 8, MH * N - 16 - y); roof(x0, y, 14, h, i); y += h; }
    for (const [from, to, seed] of [[0, 25.5 * N, 1], [28.5 * N, MW * N, 4]]) for (let x = from, i = seed; x < to; i++) { const w = Math.min(48 + (r(i, 37) * 4 | 0) * 8, to - x); roof(x, MH * N - 16, w, 16, i); x += w; }
    STREET_DECOR.forEach(([tx, ty], i) => {
      const x = tx * N, y = ty * N;
      if (i % 2) { p(x, y + 9, 14, 7, INK); p(x + 1, y + 10, 12, 5, '#a86a34'); g.drawImage(bush, x, y); }
      else { p(x + 4, y + 13, 8, 3, INK); p(x + 7, y - 6, 2, 20, INK); p(x + 4, y - 11, 8, 6, INK); p(x + 5, y - 10, 6, 4, '#ffe36b'); }
    });
  }

  // ---- the parts that never move --------------------------------------------
  let ground = null;
  function paintGround() {
    ground = canvas(MW * N, MH * N);
    const g = ground.getContext('2d');
    const p = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const r = (x, y, k = 0) => seeded(x + k * 17, y - k * 31);
    const city = S.prestige > 0;
    // grass: broad soft patches, then speckles, tufts and flowers
    if (!city) {
    p(0, 0, MW * N, MH * N, '#72b446');
    for (let i = 0; i < 700; i++) { const x = r(i, 1) * MW * N | 0, y = r(i, 2) * MH * N | 0, w = 6 + r(i, 3) * 14 | 0; p(x, y + 2, w, 4, '#6aab40'); p(x + 2, y, w - 4, 8, '#6aab40'); }
    for (let i = 0; i < 5200; i++) { const x = r(i, 4) * MW * N | 0, y = r(i, 5) * MH * N | 0; p(x, y, 1, 1, r(i, 6) < 0.5 ? '#86c653' : '#5c9c37'); }
    for (let i = 0; i < 900; i++) { const x = r(i, 7) * MW * N | 0, y = r(i, 8) * MH * N | 0; p(x, y, 1, 3, '#4c8c2e'); p(x + 2, y - 1, 1, 4, '#4c8c2e'); p(x + 4, y + 1, 1, 2, '#4c8c2e'); p(x + 2, y - 2, 1, 1, '#9bd460'); }
    for (let i = 0; i < 150; i++) { const x = r(i, 9) * MW * N | 0, y = r(i, 10) * MH * N | 0, col = ['#fff3a3', '#f7c6e0', '#ffffff', '#b9a4ff'][i % 4]; p(x + 1, y, 1, 3, col); p(x, y + 1, 3, 1, col); p(x + 1, y + 1, 1, 1, '#d9741a'); }
    } else pavement(p, r);

    // dirt paths with ragged, grassy edges
    const mask = new Uint8Array(MW * N * MH * N), W = MW * N;
    const path = (x, y, w, h) => { for (let j = Math.round(y * N); j < (y + h) * N && j < MH * N; j++) for (let i = Math.round(x * N); i < (x + w) * N && i < W; i++) mask[j * W + i] = 1; };
    path(1, 11, 32, 2); path(20, 10, 2, 3); path(11, 3, 1.5, 9); path(11, 12, 1.5, 15); path(12, 19.5, 1, 2); path(30, 12, 2, 15); path(26, 27, 2, 1);
    const inPath = (x, y) => x >= 0 && y >= 0 && x < W && y < MH * N && mask[y * W + x];
    for (let y = 0; y < MH * N; y++) for (let x = 0; x < W; x++) {
      if (!inPath(x, y)) continue;
      const edge = d => !inPath(x - d, y) || !inPath(x + d, y) || !inPath(x, y - d) || !inPath(x, y + d);
      if (city) { p(x, y, 1, 1, edge(2) ? '#e4e1da' : r(x, y, 2) < 0.04 ? '#686c76' : r(x, y, 3) < 0.04 ? '#50535c' : '#5b5e68'); continue; }
      if (edge(1) && r(x, y) < 0.55) continue;
      p(x, y, 1, 1, edge(2) ? '#b9844a' : r(x, y, 2) < 0.04 ? '#c08c50' : r(x, y, 3) < 0.04 ? '#eac688' : '#d9ab6a');
    }
    if (city) roadMarks(p);
    else for (let i = 0; i < 160; i++) { const x = r(i, 11) * W | 0, y = r(i, 12) * MH * N | 0; if (inPath(x, y) && inPath(x + 3, y + 2)) { p(x, y, 3, 2, '#a8763e'); p(x, y, 2, 1, '#e8c68c'); } }

    // pond: sandy bank, then water with a darker rim
    const round = (x, y, w, h, rad, col) => { for (let j = 0; j < h; j++) { const dy = j < rad ? rad - j - 0.5 : j >= h - rad ? j - (h - rad) + 0.5 : 0; const cut = Math.round(rad - Math.sqrt(rad * rad - dy * dy)); p(x + cut, y + j, w - cut * 2, 1, col); } };
    const px = POND.x * N, py = POND.y * N, pw = POND.w * N, ph = POND.h * N;
    round(px - 6, py - 6, pw + 12, ph + 12, 18, city ? '#4c4f58' : '#a8763e'); round(px - 4, py - 4, pw + 8, ph + 8, 16, city ? '#c9ced8' : '#e3c58a');
    round(px - 1, py - 1, pw + 2, ph + 2, 14, '#2c6a9c'); round(px + 1, py + 2, pw - 2, ph - 3, 13, '#3f8fc8'); round(px + 8, py + 10, pw - 16, ph - 20, 14, '#3a82bd');
    for (let i = 0; i < 260; i++) p(px + 4 + r(i, 13) * (pw - 10) | 0, py + 6 + r(i, 14) * (ph - 12) | 0, 2, 1, r(i, 15) < 0.5 ? '#54a2d6' : '#3577ad');
    if (city) fountain(p, px + pw / 2 | 0, py + ph * 0.72 | 0);
    else for (const [dx, dy] of [[0.2, 0.08], [0.75, 0.2], [0.65, 0.82], [0.25, 0.92], [0.85, 0.55]]) { const x = px + dx * pw | 0, y = py + dy * ph | 0; blob(p, [[x, y, 4]], ['#23461d', '#357a2b', '#4f9e36', '#7cc444']); p(x, y - 1, 1, 3, '#2c6a9c'); if (dy < 0.5) { p(x - 1, y - 3, 3, 2, '#f7c6e0'); p(x, y - 3, 1, 1, '#e8c158'); } }
    // dock
    const dx = DOCK.x * N, dy = DOCK.y * N, dw = DOCK.w * N, dh = DOCK.h * N;
    p(dx + 16, dy + dh, dw - 16, 3, 'rgba(10,30,60,.35)');
    for (let i = 0; i < dw; i += 6) { p(dx + i, dy + 1, 6, dh - 2, '#3b2010'); p(dx + i, dy + 2, 5, dh - 4, i % 12 ? '#b9743c' : '#a86a34'); p(dx + i, dy + 2, 5, 1, '#e0a564'); p(dx + i + 2, dy + 4, 1, 1, '#5b2c0f'); p(dx + i + 2, dy + dh - 5, 1, 1, '#5b2c0f'); }
    for (const i of [18, dw - 6]) for (const j of [-3, dh - 3]) { p(dx + i, dy + j, 5, 7, '#3b2010'); p(dx + i + 1, dy + j + 1, 3, 5, '#8a5428'); p(dx + i + 1, dy + j + 1, 3, 1, '#e0a564'); }

    // yards: straw for the coop, meadow for the cows, post-and-rail fences
    for (const yard of [COOP, PASTURE]) {
      const x = yard.x * N, y = yard.y * N, w = yard.w * N, h = yard.h * N;
      if (yard === COOP) { round(x + 4, y + 4, w - 8, h - 8, 8, '#d9ab6a'); for (let i = 0; i < 180; i++) p(x + 8 + r(i, 16) * (w - 18) | 0, y + 8 + r(i, 17) * (h - 16) | 0, 3, 1, r(i, 18) < 0.5 ? '#eed28a' : '#b9844a'); }
      const [dk, mid, hi] = city ? ['#1f2128', '#4c4f58', '#9aa0aa'] : ['#3b2010', '#b9743c', '#e8b878'];
      const post = (cx, cy) => { p(cx - 2, cy - 7, 5, 11, dk); p(cx - 1, cy - 6, 3, 9, mid); p(cx - 1, cy - 6, 3, 1, hi); p(cx - 3, cy + 4, 7, 1, 'rgba(30,40,10,.3)'); };
      const rails = (ax, ay, bw) => { for (const o of [-4, 0]) { p(ax, ay + o, bw, 3, dk); p(ax, ay + o + 1, bw, 1, city ? hi : '#c8844a'); } };
      const l = x + 8, rr = x + w - 9, t = y + 10, b = y + h - 8;
      rails(l, t, rr - l); rails(l, b, rr - l);
      for (const cx of [l, rr]) { p(cx - 1, t, 3, b - t, dk); p(cx, t, 1, b - t, city ? hi : '#c8844a'); }
      for (let cx = l; cx <= rr + 1; cx += (rr - l) / yard.w) { post(cx | 0, t); post(cx | 0, b); }
      for (let cy = t; cy < b; cy += (b - t) / yard.h) { post(l, cy | 0); post(rr, cy | 0); }
    }

    // restaurant floors, rug and walls, in whatever style has been chosen
    const kitchen = styleOf('kitchen', S.room.kitchen), dining = styleOf('floor', S.room.floor), wall = styleOf('wall', S.room.wall);
    for (let x = HOUSE.x; x < HOUSE.x + HOUSE.w; x++) for (let y = HOUSE.y; y < HOUSE.y + HOUSE.h; y++) floorTile(p, x * N, y * N, x, y, x <= 21 ? kitchen : dining);
    rug(p, 24 * N + 4, 16 * N + 8, 2 * N + 6, 9 * N, styleOf('rug', S.room.rug));
    const isWall = (x, y) => inRect(x, y, HOUSE) && (x === HOUSE.x || y === HOUSE.y || x === HOUSE.x + HOUSE.w - 1 || y === HOUSE.y + HOUSE.h - 1) && !DOORS.some(d => d[0] === x && d[1] === y);
    for (let x = HOUSE.x; x < HOUSE.x + HOUSE.w; x++) for (let y = HOUSE.y; y < HOUSE.y + HOUSE.h; y++) {
      if (!isWall(x, y)) continue;
      const X = x * N, Y = y * N;
      if (!isWall(x, y + 1)) wallFace(p, X, Y, x, wall); else wallSide(p, X, Y, isWall(x - 1, y), isWall(x + 1, y), wall);
      if (!isWall(x, y + 1) && inRect(x, y + 1, HOUSE)) p(X, Y + N, N, 3, 'rgba(50,20,0,.25)');
    }
    for (const [x, y] of DOORS) { p(x * N, y * N + 2, N, 12, '#a86a34'); p(x * N, y * N + 4, N, 8, '#c8844a'); }

    if (city) return cityEdge(g, p, r);
    // woods around the edge of the farm, and a few bushes
    for (let x = 0; x < MW; x += 1) { g.drawImage(x % 3 === 1 ? pine : oak, x * N - 9, -26); g.drawImage(x % 3 === 2 ? oak : pine, x * N - 9, MH * N - 34); }
    for (let y = 1; y < MH - 1; y++) { g.drawImage(y % 3 ? pine : oak, -18, y * N - 30); g.drawImage(y % 3 === 1 ? oak : pine, MW * N - 16, y * N - 30); }
    for (const [x, y] of STREET_DECOR) g.drawImage(bush, x * N, y * N + 3);
  }

  // ---- everything that is drawn fresh each frame ------------------------------
  function water(c, t) {
    c.fillStyle = 'rgba(210,240,255,.75)';
    for (let i = 0; i < 22; i++) {
      const phase = (t * 0.45 + seeded(i, 3)) % 1;
      const x = (POND.x + 0.4 + seeded(i, 1) * (POND.w - 1)) * T, y = (POND.y + 0.5 + seeded(i, 2) * (POND.h - 1.2)) * T;
      if (inRect(x / T, y / T, DOCK)) continue;
      c.globalAlpha = Math.sin(phase * Math.PI);
      c.fillRect(snap(x + phase * 12), snap(y), A * 4, A); c.fillRect(snap(x + phase * 12 + A), snap(y - A), A * 2, A);
    }
    c.globalAlpha = 1;
  }

  function plots(c, t) {
    for (let i = 0; i < 24; i++) {
      const pos = plotPos(i), x = pos.x * T, y = pos.y * T, d = S.plots[i];
      if (i >= plotCount()) { c.fillStyle = 'rgba(70,50,20,.18)'; c.fillRect(x + 9, y + 9, T - 18, T - 18); continue; }
      put(c, d.water ? WET : DRY, x, y);
      if (!d.crop) continue;
      const img = d.g >= 1 ? crops[d.crop] : d.g < 0.35 ? crops.seedling : crops.leaves;
      const sway = d.g >= 1 && Math.sin(t * 2.2 + i) > 0.6 ? A : 0;
      put(c, img, x + sway, y - 6);
      if (d.g >= 1) {   // a twinkle marks what is ready
        if ((t * 1.6 + i * 0.37) % 1 < 0.6) { const sx = snap(x + 36), sy = snap(y + 3); c.fillStyle = '#fff6b0'; c.fillRect(sx, sy - 6, A, 15); c.fillRect(sx - 6, sy, 15, A); c.fillStyle = '#fff'; c.fillRect(sx, sy, A, A); }
      } else {
        bar(c, x + 9, y + 39, 30, d.g, '#8be05f');
        if (!d.water) { const sx = snap(x + 33), sy = snap(y + 3 + Math.sin(t * 4) * 2); c.fillStyle = '#1f5a8c'; c.fillRect(sx, sy + 3, 9, 6); c.fillRect(sx + 3, sy - 3, 3, 12); c.fillStyle = '#6fc3f5'; c.fillRect(sx + 3, sy + 3, 3, 3); }
      }
    }
  }

  // flat things on the floor, drawn before anything that stands up
  function stations(c, t, game) {
    const s = STATIONS;
    water(c, t);
    put(c, furniture.coopHouse, (COOP.x + 0.6) * T, (COOP.y + 0.3) * T);
    put(c, furniture.barn, (PASTURE.x + 0.5) * T, (PASTURE.y + 0.2) * T);
    put(c, furniture.door, s.coop.x * T, s.coop.y * T - 6);
    put(c, furniture.door, s.pasture.x * T, (s.pasture.y - 1) * T + 6);
    put(c, furniture.sign, s.dock.x * T, (s.dock.y + 0.5) * T);
    for (let i = 0; i < S.up.decor; i++) put(c, decor[i], (23 + i * 1.7) * T, (HOUSE.y + 0.45) * T);
  }

  // things with height: returned as [baseline, draw] so people can walk behind them
  function scenery(c, t, game) {
    const list = [], s = STATIONS;
    TREE_POS.forEach(([x, y], i) => list.push([(y + 0.9) * T, () => {
      if (game.nodes.tree[i] > S.t) { put(c, stump, x * T, y * T); return; }
      shadow(c, x * T + 24, y * T + 42, 66);
      put(c, i % 3 ? oak : pine, x * T - 27, y * T - 90);
    }]));
    ROCK_POS.forEach(([x, y], i) => list.push([(y + 0.8) * T, () => {
      if (game.nodes.rock[i] > S.t) { put(c, rubble, x * T, y * T); return; }
      shadow(c, x * T + 24, y * T + 42, 48); put(c, rock, x * T - 3, y * T - 3);
    }]));
    const stand = (key, img, lift = 0, extra) => list.push([(s[key].y + s[key].h - 0.2) * T, () => { put(c, img, s[key].x * T, (s[key].y + s[key].h) * T - img.height * A - lift); extra?.(s[key]); }]);
    stand('fridge', furniture.fridge, 3);
    stand('chop', furniture.chop);
    stand('fish', furniture.fish);
    stand('butcher', furniture.butcher);
    stand('counter', furniture.counter);
    stand('pass', furniture.pass, 0, st => S.pass.slice(0, 5).forEach((plate, i) => { const x = st.x * T + 24, y = st.y * T + 54 + i * 36; plateAt(c, x, y); item(c, plate.i, x, y - 6, 11); }));
    stand('stove', furniture.stove, 0, st => {
      for (let i = 0; i < 4; i++) {
        const bx = st.x * T + 21 + i * 34.5, by = (st.y + st.h) * T - 60 + 18, b = S.burners[i];
        if (i >= burnerCount()) { c.fillStyle = 'rgba(120,124,136,.75)'; c.fillRect(snap(bx - 15), snap(by - 12), 30, 24); continue; }
        if (!b) continue;
        for (let k = 0; k < 4; k++) { const h = 6 + ((t * 9 + k * 1.7 + i) % 2 | 0) * 3; c.fillStyle = b.p > 1.35 ? '#777' : k % 2 ? '#ffd23f' : '#ff7a1f'; c.fillRect(snap(bx - 12 + k * 6), snap(by + 9 - h), 6, h); }
        item(c, b.i, bx, by - 6, 11);
        bar(c, bx - 15, by - 30, 30, b.p, b.p > 1.3 ? '#e0432c' : b.p >= 0.9 ? '#7ddc5a' : '#ffd23f');
      }
    });
    if (S.prestige) stand('takeaway', furniture.takeaway, 0, st => label(c, 'TAKEAWAY', (st.x + 0.5) * T, (st.y + 1) * T + 6, 9));
    stand('market', furniture.market, 0, st => label(c, 'MARKET', (st.x + 1) * T, st.y * T + 66, 11));
    for (const [key, img] of [['harvester', furniture.harvester], ['sawmill', furniture.sawmill], ['crusher', furniture.crusher]]) {
      const st = s[key], lv = S.up[key];
      if (!lv) { list.push([st.y * T, () => put(c, furniture.lot, st.x * T + (st.w * T - 96) / 2, st.y * T + (st.h * T - 96) / 2)]); continue; }
      stand(key, img, 3 + ((t * 8 | 0) % 2) * A, () => label(c, 'Lv ' + lv, (st.x + st.w / 2) * T, (st.y + st.h) * T - 4, 10));
    }
    TABLE_POS.forEach(([x, y], i) => {
      const px = x * T + 24, py = y * T + 24;
      if (i >= tableCount()) return;
      list.push([(y + 0.75) * T, () => {
        shadow(c, px, py + 27, 60);
        put(c, TABLES[S.up.decor > 1 ? 1 : 0], px - 33, py - 27);
        if (S.up.decor > 0) put(c, flower, px - 18, py - 36);
        const g = game.guests.find(g => g.table === i);
        if (g && g.state === 'eating') { plateAt(c, px + 3, py - 6); item(c, RECIPES[g.order].i, px + 3, py - 12, 11); }
      }]);
    });
    return list;
  }
  function plateAt(c, x, y) { x = snap(x); y = snap(y); c.fillStyle = '#3b2010'; c.fillRect(x - 18, y - 6, 36, 12); c.fillRect(x - 12, y - 9, 24, 18); c.fillStyle = '#fff'; c.fillRect(x - 15, y - 3, 30, 6); c.fillRect(x - 9, y - 6, 18, 12); }

  // little gold stars twinkling round someone special
  function sparkle(c, x, y, t) {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + t * 0.9, k = (t * 1.4 + i * 0.37) % 1;
      if (k > 0.7) continue;
      const sx = snap(x + Math.cos(a) * 32), sy = snap(y - 24 + Math.sin(a) * 34), r = k < 0.2 || k > 0.5 ? A : A * 2;
      c.fillStyle = '#ffd21f'; c.fillRect(sx - r, sy, r * 2 + A, A); c.fillRect(sx, sy - r, A, r * 2 + A);
      c.fillStyle = '#fff8c8'; c.fillRect(sx, sy, A, A);
    }
  }

  function bubble(c, x, y, ch, p, paper = '#fbe7b8') {
    x = snap(x); y = snap(y);
    c.fillStyle = '#3b2010'; c.fillRect(x - 24, y - 42, 48, 45); c.fillRect(x - 27, y - 39, 54, 39); c.fillRect(x - 6, y + 3, 12, 6);
    c.fillStyle = paper; c.fillRect(x - 24, y - 39, 48, 39); c.fillRect(x - 3, y, 6, 6);
    item(c, ch, x, y - 21, 12);
    if (p != null) bar(c, x - 21, y + 9, 42, p, p > 0.55 ? '#5cbf4a' : p > 0.28 ? '#e9a825' : '#e0432c');
  }

  // the colour of the light through the day, with lamps coming on in the evening
  function light(c, width, height, tod, view) {
    const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * clamp(k, 0, 1));
    const morning = [255, 190, 140, 0.14], noon = [255, 240, 200, 0], dusk = [255, 140, 60, 0.2], night = [30, 34, 110, 0.44];
    const col = tod < 0.15 ? mix(morning, noon, tod / 0.15) : tod < 0.55 ? noon : tod < 0.75 ? mix(noon, dusk, (tod - 0.55) / 0.2) : tod < 0.9 ? mix(dusk, night, (tod - 0.75) / 0.15) : night;
    if (col[3] > 0.005) { c.fillStyle = `rgba(${col[0] | 0},${col[1] | 0},${col[2] | 0},${col[3]})`; c.fillRect(0, 0, width, height); }
    const lamp = clamp((tod - 0.68) / 0.15, 0, 1);
    if (!lamp) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    const street = S.prestige ? STREET_DECOR.filter((_, i) => !(i % 2)).map(([x, y]) => [x + 0.5, y - 0.4, 2.5]) : [];
    for (const [x, y, r] of [...street, [17, 17, 4], [17, 23, 4], [25, 17, 4], [25, 23, 4], [15.5, 7, 2], [9.8, 12, 2], [34.5, 10.5, 2]]) {
      const sx = (x * T - view.camX) * view.zoom, sy = (y * T - view.camY) * view.zoom, sr = r * T * view.zoom;
      const g = c.createRadialGradient(sx, sy, 0, sx, sy, sr); g.addColorStop(0, `rgba(255,170,70,${0.2 * lamp})`); g.addColorStop(1, 'rgba(255,170,70,0)');
      c.fillStyle = g; c.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    }
    c.restore();
  }

  return { layered, rect, oval, emoji, label, bar, person, chef, room, chicken, cow, bubble, sparkle, paintGround, stations, scenery, plots, light, seeded, item, get ground() { return ground; } };
})();
