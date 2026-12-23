'use strict';
// The book (B): the request board, your regulars and a collection of everything you have cooked, caught and grown.
const Journal = (() => {
  // smallest and largest of each catch, in centimetres
  const SIZES = { sardine: [10, 24], trout: [22, 70], carp: [30, 100], perch: [14, 45], salmon: [45, 130], mackerel: [22, 55], crab: [8, 24], bass: [30, 90], tuna: [70, 240], char: [25, 80], crayfish: [6, 19], eel: [35, 130] };
  const GROWN = () => [...Object.keys(CROPS), 'apple', 'mushroom', 'egg', 'milk', 'goat_milk', 'honey'];

  // a fish you caught yourself: how big it was, and whether that beats your best. Better rods land bigger ones
  function fish(kind) {
    const [lo, hi] = SIZES[kind], size = Math.round(lo + (hi - lo) * Math.random() ** (2 - S.up.rod * 0.25));
    const log = S.book.fish[kind] || (S.book.fish[kind] = { n: 0, max: 0 });
    const record = log.n > 0 && size > log.max;
    log.n++; log.max = Math.max(log.max, size); S.book.found[kind] = 1;
    return { size, record };
  }

  let tab = 'requests', part = 'dishes';
  const unknown = (key, hint) => el('div', { class: 'card locked' }, el('span', { class: 'slot' }, Dish.img(key, 'art mystery')), el('b', {}, '?????'), hint && el('div', { class: 'sub' }, hint));
  const known = (key, name, ...notes) => el('div', { class: 'card' }, el('span', { class: 'slot' }, Dish.img(key, 'art')), el('b', {}, name), notes.map(n => el('div', { class: 'sub' }, n)));
  const counted = (body, got, total) => body.append(el('p', {}, `${got} of ${total} found.`), el('div', { class: 'progress' }, el('i', { style: `width:${got / total * 100}%` })));

  function fishHint(k) {
    const waters = watersOf(k);
    if (!waters.length) return FISH[k].at.length ? 'Not in these waters.' : 'Lives somewhere high up.';
    return `${waters.map(w => waterText(w).n).join(' or ')}${FISH[k].rod > S.up.rod ? ` · needs rod level ${FISH[k].rod}` : ''}`;
  }
  const PARTS = {
    dishes: ['Dishes', body => {
      const all = Object.entries(RECIPES);
      counted(body, all.filter(([id]) => Extras.made(id)).length, all.length);
      body.append(el('div', { class: 'grid book' }, all.map(([id, r]) => Extras.made(id) ? known('d:' + id, r.n, `Served ${Extras.made(id)}×`, '★'.repeat(Extras.stars(id)) + '☆'.repeat(5 - Extras.stars(id)))
        : unknown('d:' + id, r.family ? 'A family recipe.' : r.mountain ? 'A mountain dish.' : r.city ? 'A city dish.' : r.unlock > S.stats.dishes ? `Unlocks at ${r.unlock} dishes.` : 'Not served yet.'))));
    }],
    fish: ['Fish', body => {
      const all = Object.keys(FISH);
      counted(body, all.filter(k => S.book.found[k]).length, all.length);
      body.append(el('div', { class: 'grid book' }, all.map(k => {
        const log = S.book.fish[k];
        return S.book.found[k] ? known(k, ITEMS[k].n, log ? `Biggest: ${log.max} cm` : 'No size on record yet', log ? `You have caught ${log.n}` : fishHint(k)) : unknown(k, fishHint(k));
      })));
    }],
    farm: ['Farm', body => {
      const all = GROWN();
      counted(body, all.filter(id => S.book.found[id]).length, all.length);
      body.append(el('div', { class: 'grid book' }, all.map(id => S.book.found[id] ? known(id, ITEMS[id].n) : unknown(id, CROPS[id]?.mountain || id === 'goat_milk' || id === 'mushroom' ? 'Found up the mountain.' : ''))));
    }],
    guests: ['Guests', body => {
      const vips = Object.entries(VIPS), regs = Object.entries(Regulars.PEOPLE);
      counted(body, vips.filter(([id]) => S.vips[id]).length + regs.filter(([id]) => Regulars.met(id)).length, vips.length + regs.length);
      const card = (got, icon, name, note) => el('div', { class: 'card' + (got ? '' : ' locked') }, el('h3', {}, got ? `${icon} ${name}` : '❔ ?????'), el('div', { class: 'sub' }, note));
      body.append(el('div', { class: 'grid book' }, vips.map(([id, v]) => card(S.vips[id], v.i, v.n, S.vips[id] ? `${v.t} · served ${S.vips[id]}×` : 'A rare guest.')),
        regs.map(([id, p]) => card(Regulars.met(id), '💗', p.n, Regulars.met(id) ? `${p.t} · ${Regulars.bar(id)}` : 'A regular.'))));
    }]
  };

  const tabs = (list, on, choose) => el('div', { class: 'tabs' }, list.map(([id, name]) => el('button', { class: on === id ? 'on' : '', 'data-tab': id, onclick: () => { choose(id); $('box-body').scrollTop = 0; UI.refresh(); } }, name)));
  function open(which) {
    if (which) tab = which;
    UI.open('Book', body => {
      body.append(tabs([['requests', '📌 Requests'], ['regulars', '💗 Regulars'], ['collection', '📖 Collection']], tab, id => { tab = id; }));
      if (tab === 'requests') Requests.page(body);
      else if (tab === 'regulars') Regulars.page(body);
      else { body.append(tabs(Object.entries(PARTS).map(([id, [name]]) => [id, name]), part, id => { part = id; })); PARTS[part][1](body); }
      if (S.lastDay) body.append(el('div', { class: 'row' }, el('button', { id: 'book-day', onclick: () => DayEnd.show() }, `🌙 Day ${S.lastDay.day} summary`)));
    }, { pause: true });
  }

  return { SIZES, fish, open };
})();
