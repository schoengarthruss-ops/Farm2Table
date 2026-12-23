'use strict';
// The style shop: cosmetics for your chef and your restaurant. Bought once with coins; they only change looks.
const Wardrobe = (() => {
  let side = 'chef';
  const tab = { chef: 'hat', room: 'floor' };
  const items = slot => (STYLE[slot] || DECOR[slot]).items;
  const worn = slot => (STYLE[slot] ? S.look : S.room);
  const owns = (slot, id) => items(slot)[id][1] === PREMIUM_ONLY ? Premium.on : !items(slot)[id][1] || !!S.owned[`${slot}:${id}`];

  // a framed picture of the chef: `views` is a list of [facing, x] across a w x h strip of world pixels
  function picture(look, views, w, h, css) {
    const zoom = 4, cv = el('canvas', { class: 'look', width: w * zoom, height: h * zoom, style: `width:${css}px` });
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false; c.scale(zoom, zoom);
    for (const [dir, x] of views) Art.chef(c, { x: x / TILE, y: (h - 18) / TILE, dir, step: 0 }, look);   // tall enough for a top hat
    if (look.extra === 'sparkle') for (const [dir, x] of views) for (const [dx, dy, r] of [[-20, 34, 5], [19, 48, 4], [-17, 66, 3.5], [18, 80, 5]]) Art.twinkle(c, x + dx, dy, r, '#fff6a8');
    return cv;
  }

  function choose(slot, id) {
    const [name, cost] = items(slot)[id];
    if (!owns(slot, id)) {
      if (cost === PREMIUM_ONLY) return;
      if (!spend(cost)) return;
      S.owned[`${slot}:${id}`] = 1; Sound.play('coin');
      UI.toast(`You bought: ${name}`, 'good');
    }
    worn(slot)[slot] = id;
    if (DECOR[slot]) Art.paintGround();
    save(); UI.refresh();
  }

  // a framed picture of the restaurant
  function sample(look, css) {
    const cv = Art.room(look);
    cv.className = 'look'; cv.style.width = css + 'px';
    return cv;
  }

  // one thing on the shelf, with its picture
  function card(slot, id, [name, cost], art) {
    const on = worn(slot)[slot] === id, have = owns(slot, id), chef = !!STYLE[slot], special = cost === PREMIUM_ONLY;
    return el('div', { class: 'card' }, art, el('h3', {}, special ? `${name} 💎` : name),
      el('div', { class: 'row' }, el('button', { class: on ? '' : 'go', 'data-look': `${slot}:${id}`, disabled: on || (!have && (special || S.coins < cost)), onclick: () => choose(slot, id) },
        on ? (chef ? '✓ Wearing' : '✓ In use') : have ? (chef ? 'Wear' : 'Use') : special ? 'Premium' : `Buy ${cost}🪙`)));
  }

  function panel() {
    UI.open('Style shop', body => {
      const chef = side === 'chef', sets = chef ? STYLE : DECOR, slot = tab[side];
      const flip = (to, text) => el('button', { class: side === to ? 'on' : '', 'data-side': to, onclick: () => { side = to; UI.refresh(); } }, text);
      body.append(
        el('p', {}, `You have ${Math.floor(S.coins)}🪙. Style only changes how things look.${Premium.on ? '' : ' Items marked 💎 come with Premium (Settings).'}`),
        el('div', { class: 'tabs' }, flip('chef', '🧑‍🍳 Your chef'), flip('room', '🏠 Your restaurant')),
        el('div', { class: 'mirror' }, chef ? picture(S.look, [['down', 30], ['right', 90], ['up', 150]], 180, 112, 300) : sample(S.room, 384)),
        el('div', { class: 'tabs' }, Object.entries(sets).map(([k, s]) => el('button', { class: k === slot ? 'on' : '', onclick: () => { tab[side] = k; UI.refresh(); } }, s.n))),
        el('div', { class: chef ? 'grid looks' : 'grid looks rooms' }, Object.entries(sets[slot].items).map(([id, item]) => {
          if (!chef) return card(slot, id, item, sample({ ...S.room, [slot]: id }, 128));
          // long hair and ponytails show best from the side
          const facing = slot === 'hairstyle' ? 'right' : 'down';
          return card(slot, id, item, picture({ ...S.look, [slot]: id, ...(slot === 'hairstyle' || slot === 'hair' ? { hat: 'none' } : {}) }, [[facing, 26]], 52, 112, 60));
        })));
    }, { pause: true });
  }

  return { panel, choose, owns, picture };
})();
