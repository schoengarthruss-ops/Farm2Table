'use strict';
// The base: chopping board, fish table, butcher block, stove, prep counter, serving pass and pantry.
const Kitchen = (() => {
  const chopOut = (id, q) => {
    const spec = CHOPS[id], rawQ = quality(id);
    if (!take(id)) return;
    const got = give(spec.out, 2, clamp(q * 0.8 + rawQ * 0.2, 0, 1));
    S.stats.chopped++;
    UI.toast(got ? `${UI.grade(q)}! +${got} ${ITEMS[spec.out].n}` : 'The fridge is full of that.', got ? 'good' : 'bad');
  };
  const butcherOut = (kind, q) => {
    if (!take(kind)) return;
    const { parts: base, bonus } = MEAT[kind], parts = {};
    for (const [id, n] of Object.entries(base)) parts[id] = n + (q >= 0.8 ? bonus[id] || 0 : 0);
    for (const [id, n] of Object.entries(parts)) give(id, n, q);
    S.stats.butchered++;
    Requests.note('butcher');
    UI.toast(`${UI.grade(q)} butchery! ${Object.entries(parts).map(([id, n]) => `${n}× ${ITEMS[id].n}`).join(', ')}`, 'good');
  };
  const cleanOut = (kind, q) => {
    const spec = FISH[kind];
    if (!take(kind)) return;
    give(spec.out, spec.n + (q >= 0.85 ? 1 : 0), q);
    S.stats.cleaned++;
    UI.toast(`${UI.grade(q)}! +${spec.n + (q >= 0.85 ? 1 : 0)} ${ITEMS[spec.out].n}`, 'good');
  };

  function chooser(title, intro, ids, empty, start, label) {
    UI.open(title, body => {
      body.append(el('p', {}, intro));
      const have = ids.filter(id => count(id) > 0);
      if (!have.length) body.append(el('p', { class: 'err' }, empty));
      body.append(el('div', { class: 'grid' }, have.map(id => el('div', { class: 'card' },
        el('h3', {}, `${ITEMS[id].i} ${ITEMS[id].n} ×${count(id)}`),
        el('div', { class: 'row' }, el('button', { class: 'go', 'data-guide': 'pick:' + id, onclick: () => start(id) }, typeof label === 'function' ? label(id) : label))))));
    }, { pause: true });
  }
  const chopBoard = () => chooser('Chopping board', 'Pick something to chop. Every ingredient you chop gives two portions.',
    Object.keys(CHOPS), 'Nothing to chop. Harvest something from the farm first.', id => Mini.chop(id, q => { chopOut(id, q); if (count(id) > 0) chopBoard(); }), 'Chop');
  const cleanLabel = id => (FISH[id].shell ? 'Crack open' : 'Scale & fillet');
  const fishTable = () => chooser('Fish cleaning table', 'Scale fish, then fillet them. Crack crabs open for the meat inside.',
    Object.keys(FISH), inMountain() ? 'No fish yet. Try the dock on the waterfall pool or the stream jetty.' : 'No fish yet. Try the dock on the pond, the river jetty or the sea pier.', id => Mini.clean(id, q => cleanOut(id, q)), cleanLabel);
  const butcherBlock = () => chooser('Butcher block', 'Break a whole bird, or a side of beef or pork, down into cuts.',
    Object.keys(MEAT), 'Nothing to butcher. Send a grown animal from the coop, the pasture or the pig pen.', id => Mini.butcher(id, q => butcherOut(id, q)), 'Butcher');

  // ---- cooking -----------------------------------------------------------
  const cookTime = r => r.cook * (1 - S.up.stove * 0.1);
  const burnAt = () => 1.35 + S.up.stove * 0.2;
  let reserved = 0;   // burners claimed by a dish you are still preparing
  const freeBurners = () => { let n = -reserved; for (let i = 0; i < burnerCount(); i++) if (!S.burners[i]) n++; return n; };
  function putOn(id, isPrep, q, skill) {
    const r = isPrep ? PREPS[id] : RECIPES[id];
    let free = 0; while (S.burners[free]) free++;
    S.burners[free] = { id, prep: isPrep, i: r.i, p: 0, dur: cookTime(r), q, skill, flipped: null };
    Sound.play('sizzle');
  }
  // the staff's way: straight onto a burner
  function startCooking(id, isPrep) {
    const r = isPrep ? PREPS[id] : RECIPES[id];
    if (freeBurners() <= 0) { UI.toast('All burners are busy.', 'bad'); return false; }
    const q = takeAll(r.need);
    if (q == null) return false;
    putOn(id, isPrep, q);
    return true;
  }
  // your way: prepare it by hand, then it goes on a burner (or onto the pass if it is served cold)
  function handsOn(id, isPrep) {
    const r = isPrep ? PREPS[id] : RECIPES[id], hot = !!r.cook;
    if (hot && freeBurners() <= 0) { UI.toast('All burners are busy.', 'bad'); return; }
    const q = takeAll(r.need);
    if (q == null) return;
    if (hot) reserved++;
    Cook.run(id, isPrep, skill => {
      if (hot) { reserved--; putOn(id, isPrep, q, skill); stove(); }
      else { plate(id, clamp(q * 0.6 + skill * 0.4, 0, 1)); counter(); }
    }, () => {
      if (hot) reserved--;
      for (const [k, n] of Object.entries(r.need)) give(k, n, q);
      UI.toast('You put the ingredients back.');
    });
  }
  function flip(i) {
    const b = S.burners[i]; if (!b || b.flipped != null) return;
    b.flipped = b.p >= 0.4 && b.p <= 0.65 ? 1 : b.p >= 0.3 && b.p <= 0.8 ? 0.8 : 0.55;
    Sound.play('sizzle'); UI.refresh();
  }
  function cookScore(b, byStaff) {
    if (byStaff != null) return byStaff;
    const timing = b.p < 0.9 ? clamp(b.p, 0.3, 0.9) - 0.1 : b.p <= 1.12 ? 1 : clamp(1 - (b.p - 1.12) / (burnAt() - 1.12) * 0.5, 0.4, 1);
    return (timing * 0.65 + (b.flipped ?? 0.55) * 0.35);
  }
  function takeOff(i, staffQ) {
    const b = S.burners[i]; if (!b) return;
    const burnt = b.p >= burnAt();
    if (!burnt && b.p < 0.8 && staffQ == null) { UI.toast('Still raw. Give it a moment.', 'bad'); return; }
    S.burners[i] = null;
    if (burnt) { UI.toast(`${b.i} Burnt to a crisp. Into the bin.`, 'bad'); Sound.play('bad'); }
    else {
      const q = clamp(b.skill == null ? b.q * 0.5 + cookScore(b, staffQ) * 0.5 : b.q * 0.35 + b.skill * 0.3 + cookScore(b, staffQ) * 0.35, 0, 1);
      if (b.prep) { for (const [id, n] of Object.entries(PREPS[b.id].gives)) give(id, n, q); if (staffQ == null) UI.toast(`${UI.grade(q)}! ${PREPS[b.id].n.replace(/^\w+ /, '')} ready.`, 'good'); }
      else plate(b.id, q, staffQ != null);
    }
    if (staffQ == null) UI.refresh();
  }
  function plate(id, q, byStaff) {
    S.pass.push({ id, i: RECIPES[id].i, q, at: S.t });
    S.stats.cooked++;
    Sound.play('bell');
    if (!byStaff) UI.toast(`${RECIPES[id].i} ${UI.grade(q)} ${RECIPES[id].n} is on the pass.`, 'good');
  }
  function assemble(id, byStaff) {
    const q = takeAll(RECIPES[id].need);
    if (q == null) return;
    plate(id, clamp(q * 0.8 + 0.18, 0, 1), byStaff);
    if (!byStaff) UI.refresh();
  }
  function tickBurners(dt) {
    if (S.pass.length && S.t - S.pass[0].at > 600) S.pass.shift();
    for (const b of S.burners) if (b) {
      const before = b.p; b.p = Math.min(2.5, b.p + dt / b.dur);
      if (before < 0.9 && b.p >= 0.9) Sound.play('bell');
      if (before < burnAt() && b.p >= burnAt()) { UI.toast(`${b.i} is burning!`, 'bad'); Sound.play('bad'); }
    }
  }

  const unlocked = id => S.stats.dishes >= RECIPES[id].unlock && (!RECIPES[id].city || S.prestige > 0) && available(RECIPES[id]) && (!RECIPES[id].family || Regulars.knows(RECIPES[id].family));
  function recipeCard(id, r, isPrep) {
    const can = hasAll(r.need);
    return el('div', { class: 'card' },
      el('h3', {}, `${r.i} ${r.n}`),
      UI.needList(r.need),
      el('div', { class: 'row' }, el('button', { class: 'go', 'data-guide': 'make:' + id, disabled: !can, onclick: () => handsOn(id, isPrep) }, r.cook ? 'Cook' : 'Plate it'),
        !isPrep && el('span', { class: 'sub' }, `sells ~${r.price}🪙`)));
  }
  function stove() {
    UI.open('Stove', body => {
      body.append(Cook.stovetop());
      body.append(el('p', { class: 'sub' }, 'Swipe up on a pan to flip it while the marker is in the yellow band. Swipe down to serve it in the green band. Food keeps cooking while you are away.'));
      body.append(el('h3', { class: 'sec' }, 'Dishes'), el('div', { class: 'grid' }, Object.entries(RECIPES).filter(([id, r]) => r.cook && unlocked(id)).map(([id, r]) => recipeCard(id, r, false))));
      body.append(el('h3', { class: 'sec' }, 'Ingredients'), el('div', { class: 'grid' }, Object.entries(PREPS).filter(([, r]) => available(r)).map(([id, r]) => recipeCard(id, r, true))));
    }, { live: true, id: 'stove', slow: true });
  }
  function liveStove() {
    if (UI.current?.id !== 'stove') return;
    const top = document.querySelector('#box-body canvas.stovetop');
    if (top) Cook.drawStove(top);
  }
  function counter() {
    UI.open('Prep counter', body => {
      body.append(el('p', {}, 'Cold dishes are plated here. Hot dishes are cooked at the stove.'));
      body.append(el('div', { class: 'grid' }, Object.entries(RECIPES).filter(([id, r]) => !r.cook && unlocked(id)).map(([id, r]) => recipeCard(id, r, false))));
    }, { pause: true });
  }

  function pantry() {
    UI.open('Pantry', body => {
      const groups = [['Farm', [...Object.keys(CHOPS), 'grape', 'rice', 'egg', 'milk', 'goat_milk', 'honey', 'feed']], ['Catch and whole animals', [...Object.keys(FISH), ...Object.keys(MEAT)]],
        ['Prepared', [...Object.values(CHOPS).map(c => c.out), ...Object.keys(PREPS)]],
        ['Meat and fish cuts', [...new Set(Object.values(FISH).map(f => f.out)), ...Object.values(MEAT).flatMap(m => Object.keys(m.parts))]], ['Materials', ['wood', 'stone', 'crystal']]];
      body.append(el('p', {}, `The fridge holds up to ${fridgeCap()} of each ingredient.`));
      for (const [name, ids] of groups) {
        const have = ids.filter(id => count(id) > 0);
        if (!have.length) continue;
        body.append(el('h3', { class: 'sec' }, name), el('div', { class: 'items' }, have.map(id => el('div', { class: 'item' },
          el('span', { class: 'ico' }, Dish.img(id, 'art')), el('b', {}, `${ITEMS[id].n} ×${count(id)}`),
          el('small', {}, ITEMS[id].mat || id === 'feed' ? ' ' : `quality: ${UI.grade(quality(id))}`)))));
      }
    }, { pause: true });
  }

  return { chopBoard, fishTable, cleanLabel, butcherBlock, stove, counter, pantry, startCooking, handsOn, freeBurners, takeOff, assemble, tickBurners, liveStove, flip, unlocked, burnAt };
})();
