'use strict';
// Regulars: eight people who keep coming back. Serving them fills hearts, and hearts bring presents, a family recipe
// and something for your house. Now and then they ask for a little extra, which you add at the table by hand.
const Regulars = (() => {
  const HEARTS = [3, 8, 15, 24, 35];   // points needed for each heart
  const FROM = 5, CHANCE = 0.22;   // dishes served before anyone becomes a regular, and how often an arrival is one

  const PEOPLE = {
    mabel: { n: 'Mabel', t: 'Retired teacher', fav: 'eggs', twist: 'cheese', recipe: 'mabel_toast', keep: 'globe',
      look: { shirt: '#7a55a8', skin: '#f6cfa8', hair: '#cfd2d6', outfit: 'sweater', style: 'ponytail', extra: 'glasses', inner: '#f4efe2' },
      lines: ['Thirty-one years of school dinners. I know a good egg.', 'You remembered how I like it.', 'I have started telling the whole street about you.', 'My mother’s recipe is yours. Do not lose it.', 'This is the best part of my week.'] },
    priya: { n: 'Priya', t: 'Florist', fav: 'salad', twist: 'chopped_strawberry', recipe: 'priya_salad', keep: 'bouquet',
      look: { shirt: '#e0509a', skin: '#c68b5e', hair: '#2f2420', outfit: 'dress', style: 'long', inner: '#ffffff' },
      lines: ['Something green, please. I have been among roses all morning.', 'These leaves are fresher than my tulips.', 'I brought you a cutting. Do not ask of what.', 'I wrote my salad down for you.', 'You are on my list of favourite places.'] },
    bruno: { n: 'Bruno', t: 'Postman', fav: 'soup', twist: 'chopped_garlic', recipe: 'bruno_meatballs', keep: 'pots',
      look: { shirt: '#3b72a8', skin: '#e8b184', hair: '#6b3d22', hat: 'cap', outfit: 'jacket', extra: 'moustache', style: 'short', inner: '#f4efe2' },
      lines: ['Twelve miles of round, and soup at the end of it.', 'I take the long way past here now.', 'The other routes are jealous of my lunch.', 'My nonno’s meatballs. Treat them well.', 'You are the best stop on the round.'] },
    theo: { n: 'Theo', t: 'Angler', fav: 'grilled_fish', twist: 'chopped_onion', recipe: 'theo_stew', keep: 'ship',
      look: { shirt: '#2f8f8a', skin: '#9b6a44', hair: '#2f2420', hat: 'straw', outfit: 'overalls', pants: '#3a5a9a', style: 'short' },
      lines: ['I catch them. Somebody else should cook them.', 'You did not overcook it. Rare talent.', 'Come fishing some time. I will not talk much.', 'Here is the stew we make on the boat.', 'Best catch I ever made was finding this place.'] },
    carmen: { n: 'Carmen', t: 'Dance teacher', fav: 'pancakes', twist: 'honey', recipe: 'carmen_churros', keep: 'easel',
      look: { shirt: '#c4492f', skin: '#c68b5e', hair: '#2f2420', outfit: 'dress', style: 'ponytail', inner: '#f0c02c' },
      lines: ['Six classes today. I have earned a stack.', 'Light, golden, perfect timing.', 'My students will be hearing about these.', 'My family’s churros. Now you have the steps.', 'I would dance on your tables, but I like them.'] },
    juniper: { n: 'Juniper', t: 'Beekeeper', fav: 'shake', twist: 'chopped_strawberry', recipe: 'juniper_crumble', keep: 'rocking',
      look: { shirt: '#d98a1f', skin: '#f6cfa8', hair: '#c9732e', hat: 'straw', outfit: 'overalls', pants: '#5a7a3a', style: 'long' },
      lines: ['Something cold. The bees do not do cold.', 'That is proper milk.', 'I talked to the hives about you. They approve.', 'Crumble, the way my gran made it.', 'You are family now. Sorry, there is no way out.'] },
    kenji: { n: 'Kenji', t: 'Carpenter', fav: 'kappa', twist: 'chopped_cucumber', recipe: 'kenji_onigiri', keep: 'bonsai',
      look: { shirt: '#4d8f3a', skin: '#e8b184', hair: '#2f2420', outfit: 'shirt', style: 'spiky', extra: 'glasses' },
      lines: ['Simple food, done carefully. That is the whole trick.', 'Clean cuts. I notice these things.', 'Your door sticks. I will not mention it again.', 'Rice balls, pressed the way I was taught.', 'I made you something. It took all winter.'] },
    otto: { n: 'Otto', t: 'Night baker', fav: 'steak', twist: 'chopped_onion', recipe: 'otto_pie', keep: 'cuckoo',
      look: { shirt: '#555d6b', skin: '#f6cfa8', hair: '#cfd2d6', hat: 'beret', outfit: 'jacket', extra: 'moustache', style: 'short', inner: '#f4efe2' },
      lines: ['I bake all night. Somebody else can feed me.', 'Now that is how you treat a steak.', 'I save you the first loaf, in my head.', 'The pie. I have never written it down until now.', 'Wake me if you ever close. I will object.'] }
  };

  const of = id => S.regulars[id] || (S.regulars[id] = { pts: 0, visits: 0, day: 0 });
  const points = id => S.regulars[id]?.pts || 0;
  const hearts = id => HEARTS.filter(n => points(id) >= n).length;
  const knows = id => hearts(id) >= 3;   // their family recipe
  const met = id => (S.regulars[id]?.visits || 0) > 0;
  const ready = id => S.stats.dishes >= Math.max(FROM, RECIPES[PEOPLE[id].fav].unlock);
  const anyOpen = () => Object.keys(PEOPLE).some(ready);
  const said = id => PEOPLE[id].lines[Math.min(4, hearts(id))];

  // should this arrival be a regular? Each comes at most once a day
  function due(guests) {
    if (Math.random() >= CHANCE) return null;
    const free = Object.keys(PEOPLE).filter(id => ready(id) && (S.regulars[id]?.day || 0) !== S.today.day && !guests.some(g => g.regular === id));
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }
  // they have sat down
  function arrive(g) {
    const who = of(g.regular);
    who.visits++; who.day = S.today.day;
    UI.toast(`💬 ${PEOPLE[g.regular].n}: ${said(g.regular)}`);
  }

  // what each new heart brings
  function reward(id, level) {
    const p = PEOPLE[id];
    if (level === 1) { const coins = Math.round(80 * Prestige.pay()); earn(coins); return `${coins}🪙 as a thank-you`; }
    if (level === 2) {
      const got = Object.entries(RECIPES[p.fav].need).map(([i, n]) => [i, give(i, n * 3, 0.95)]).filter(([, n]) => n);
      if (!got.length) { earn(120); return '120🪙, as your stores are full'; }
      return `a basket: ${got.map(([i, n]) => `${n} ${ITEMS[i].n.toLowerCase()}`).join(', ')}`;
    }
    if (level === 3) return `a family recipe, ${RECIPES[p.recipe].n}. Add it on your Menu page`;
    if (level === 4) return 'double tips from now on';
    Home.award(p.keep);
    return `a keepsake, ${Home.FURN[p.keep].n}, waiting in your house storage`;
  }
  // one plate served to a regular
  function served(g, stars, extra) {
    const id = g.regular, p = PEOPLE[id], who = of(id), before = hearts(id);
    who.pts = Math.min(HEARTS[4], who.pts + Math.max(0, stars - 2) + (g.order === p.fav ? 1 : 0) + (extra ? 2 : 0));
    for (let level = before + 1; level <= hearts(id); level++) { UI.toast(`💗 ${p.n}, ${level} heart${level > 1 ? 's' : ''}: ${reward(id, level)}.`, 'vip'); Sound.play('fanfare'); }
    Requests.note('regular');
  }
  const tips = id => (hearts(id) >= 4 ? 2 : 1);

  // the extra they asked for, added at the table: one hand step
  const EXTRA = {
    cheese: () => Gesture.grate('cheese', 'Grate extra cheese over', 'omelette'),
    chopped_strawberry: () => Cook.add('plate', ['chopped_strawberry', 'chopped_strawberry'], 'Extra strawberries'),
    chopped_garlic: () => Cook.season('chopped_garlic', 'A sprinkle of extra garlic'),
    chopped_onion: () => Cook.add('plate', ['chopped_onion', 'chopped_onion'], 'Extra onion on the side'),
    chopped_cucumber: () => Cook.add('plate', ['chopped_cucumber', 'chopped_cucumber'], 'Extra cucumber'),
    honey: () => Cook.add('plate', ['honey'], 'A spoon of honey', { spots: [[0, -8]] })
  };
  const wants = g => (g.twist ? `extra ${ITEMS[g.twist].n.toLowerCase()}` : '');

  const bar = id => '♥'.repeat(hearts(id)) + '♡'.repeat(5 - hearts(id));
  const NEXT = ['a thank-you', 'a basket of ingredients', 'a family recipe', 'double tips', 'a keepsake for your house'];
  // the cards on the Regulars page of the book
  function page(body) {
    body.append(el('p', {}, 'Regulars drop in once a day at most. Good plates fill their hearts; their favourite, and any extra they ask for, fill them faster.'),
      el('div', { class: 'grid' }, Object.entries(PEOPLE).map(([id, p]) => {
        if (!met(id)) return el('div', { class: 'card locked' }, el('h3', {}, '❔ ?????'), el('div', { class: 'sub' }, ready(id) ? 'Has not walked in yet.' : `Someone who may drop by after ${Math.max(FROM, RECIPES[p.fav].unlock)} dishes.`));
        const h = hearts(id);
        return el('div', { class: 'card' },
          el('h3', {}, `💗 ${p.n}`),
          el('div', { class: 'sub' }, p.t),
          el('div', { class: 'sub hearts' }, bar(id)),
          el('div', { class: 'sub' }, `Favourite: ${RECIPES[p.fav].n}`),
          el('div', { class: 'sub' }, h < 5 ? `Next heart: ${NEXT[h]} (${points(id)}/${HEARTS[h]})` : 'All five hearts'),
          h >= 3 && el('div', { class: 'sub' }, `Taught you: ${RECIPES[p.recipe].n}`),
          el('div', { class: 'sub' }, `“${said(id)}”`));
      })));
  }

  return { PEOPLE, HEARTS, EXTRA, of, points, hearts, knows, met, ready, anyOpen, due, arrive, served, tips, wants, bar, page };
})();
