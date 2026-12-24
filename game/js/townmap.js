'use strict';
// A map of the whole area you are in: click a place, or anywhere on it, and your chef walks there.
const TownMap = (() => {
  const mid = r => [r.x + r.w / 2, r.y + r.h / 2];
  const middleOf = list => [list.reduce((n, p) => n + p[0], 0) / list.length + 0.5, list.reduce((n, p) => n + p[1], 0) / list.length + 0.5];
  const beside = ([x, y]) => around({ x, y, w: 1, h: 1 });

  // [name, where the label goes, the tiles that count as having arrived]
  function places() {
    const city = inCity(), at = k => [mid(STATIONS[k]), () => around(STATIONS[k])];
    const field = i => [[FIELDS[i].x + 3, FIELDS[i].y + (i ? 2 : 3.5)], () => [[FIELDS[i].x + 2, FIELDS[i].y + 1]]];
    if (inMountain()) return [
      ['Lodge', mid(HOUSE), () => around(STATIONS.counter)],
      ['Your house', mid(COTTAGE), () => [[COTTAGE.x + 4, COTTAGE.y + 3]]],
      ['Terrace garden', ...field(0)],
      plotCount() > 24 && ['Upper garden', ...field(1)],
      ['Chickens', mid(COOP), () => around(STATIONS.coop)],
      ['Cows', mid(PASTURE), () => around(STATIONS.pasture)],
      ['Pigs', mid(STY), () => around(STATIONS.sty)],
      ['Goats', mid(GOATS), () => around(STATIONS.goats)],
      ['Bees', middleOf(HIVE_POS), () => around(STATIONS.apiary)],
      ['Market', ...at('market')],
      ['Bank', ...at('bank')],
      ['Pine grove', middleOf(TREE_POS), () => beside(TREE_POS[0])],
      ['Cave mine', [41.5, 9.5], () => beside(ROCK_POS[4])],
      ['Waterfall pool', mid(POND), () => around(STATIONS.dock)],
      ['Stream', [STATIONS.river.x, STATIONS.river.y + 2.5], () => around(STATIONS.river)],
      ['Hot spring', mid(Mountain.SPRING), () => [[43, 29], [44, 29]]],
      ['Cable car', mid(STATIONS.cabletop), () => around(STATIONS.cabletop)],
      ['Cable car (lower)', [STATIONS.cablebase.x + 1.5, STATIONS.cablebase.y + 0.4], () => around(STATIONS.cablebase)]
    ].filter(Boolean);
    return [
      ['Restaurant', mid(HOUSE), () => around(STATIONS.counter)],
      ['Your house', mid(COTTAGE), () => [[COTTAGE.x + 4, COTTAGE.y + 3]]],
      [city ? 'Garden' : 'Fields', ...field(0)],
      plotCount() > 24 && [city ? 'Second garden' : 'Second field', ...field(1)],
      ['Chickens', mid(COOP), () => around(STATIONS.coop)],
      ['Cows', mid(PASTURE), () => around(STATIONS.pasture)],
      ['Pigs', mid(STY), () => around(STATIONS.sty)],
      ['Bees', middleOf(HIVE_POS), () => around(STATIONS.apiary)],
      ['Market', ...at('market')],
      ['Bank', ...at('bank')],
      [city ? 'Park' : 'Woods', middleOf(TREE_POS), () => beside(TREE_POS[0])],
      [city ? 'Building site' : 'Quarry', middleOf(ROCK_POS), () => beside(ROCK_POS[0])],
      [city ? 'Boating lake' : 'Pond', mid(POND), () => around(STATIONS.dock)],
      [city ? 'Canal' : 'River', [STATIONS.river.x + 1.5, STATIONS.river.y + 1], () => around(STATIONS.river)],
      [city ? 'Harbour' : 'Sea', [STATIONS.pier.x - 1, STATIONS.pier.y + 1], () => around(STATIONS.pier)]
    ].filter(Boolean);
  }

  function walkTo(goals) {
    const chef = Game.chef, near = ([x, y]) => Math.hypot(x + 0.5 - chef.x, y + 0.5 - chef.y);
    UI.close();
    return sendTo(chef, [...goals].sort((a, b) => near(a) - near(b)));
  }

  // the whole area as it looks right now, drawn once
  function picture() {
    const s = 0.5, cv = el('canvas', { width: MW * TILE * s, height: MH * TILE * s }), c = cv.getContext('2d');
    c.scale(s, s); c.imageSmoothingEnabled = false;
    c.drawImage(Art.ground, 0, 0, MW * TILE, MH * TILE);
    Art.stations(c, 0); Art.plots(c, 0);
    const things = Art.scenery(c, 0, { nodes: Farm.nodes, guests: [] });
    things.push(...Home.scenery(c, 0));
    things.sort((a, b) => a[0] - b[0]).forEach(t => t[1]());
    if (inMountain()) Mountain.overhead(c, 0);
    cv.addEventListener('pointerdown', e => {
      const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * MW), y = Math.floor((e.clientY - r.top) / r.height * MH);
      // the nearest open tile to where you pointed
      for (let d = 0; d < 4; d++) {
        const ring = [];
        for (let i = -d; i <= d; i++) for (let j = -d; j <= d; j++) if (Math.max(Math.abs(i), Math.abs(j)) === d && walkable(x + i, y + j)) ring.push([x + i, y + j]);
        if (ring.length) return walkTo(ring);
      }
    });
    return cv;
  }

  const spot = ([x, y]) => `left:${x / MW * 100}%;top:${y / MH * 100}%`;
  function panel() {
    UI.open('Map', body => {
      body.append(
        el('p', {}, 'Click a place and your chef walks there.'),
        el('div', { class: 'townmap' }, picture(),
          places().map(([name, label, goals]) => el('button', { style: spot(label), onclick: () => walkTo(goals()) }, name)),
          el('span', { class: 'here', style: spot([Game.chef.x, Game.chef.y - 0.6]) }, 'You')));
      if (Prestige.places().length) body.append(el('h3', { class: 'sec' }, `Your old restaurants · ${Prestige.daily()}🪙 a day`),
        el('div', { class: 'row' }, Visit.on && el('button', { class: 'go', id: 'visit-back', onclick: () => Visit.leave() }, '⬅ Head back'), Visit.buttons()));
    }, { pause: true });
  }

  return { panel, places, walkTo };
})();
