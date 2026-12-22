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
    const bonus = q >= 0.8 ? 1 : 0;
    const parts = kind === 'beef_side'
      ? { steak: 4 + bonus * 2, ribs: 3 + bonus, ground_beef: 4 + bonus * 2 }
      : { chicken_breast: 2, chicken_wings: 2 + bonus, drumsticks: 2 + bonus };
    for (const [id, n] of Object.entries(parts)) give(id, n, q);
    S.stats.butchered++;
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
        el('div', { class: 'row' }, el('button', { class: 'go', 'data-guide': 'pick:' + id, onclick: () => start(id) }, label))))));
    }, { pause: true });
  }
  const chopBoard = () => chooser('Chopping board', 'Pick something to chop. Every ingredient you chop gives two portions.',
    Object.keys(CHOPS), 'Nothing to chop. Harvest something from the farm first.', id => Mini.chop(id, q => { chopOut(id, q); if (count(id) > 0) chopBoard(); }), 'Chop');
  const fishTable = () => chooser('Fish cleaning table', 'Scale the fish, then fillet it.',
    Object.keys(FISH), 'No fish yet. Head to the dock at the pond.', id => Mini.clean(id, q => cleanOut(id, q)), 'Scale & fillet');
  const butcherBlock = () => chooser('Butcher block', 'Break a whole bird or a side of beef down into cuts.',
    ['chicken_whole', 'beef_side'], 'Nothing to butcher. Send a grown chicken from the coop or a grown cow from the pasture.', id => Mini.butcher(id, q => butcherOut(id, q)), 'Butcher');

  // ---- cooking -----------------------------------------------------------
  const cookTime = r => r.cook * (1 - S.up.stove * 0.1);
  const burnAt = () => 1.35 + S.up.stove * 0.2;
  function startCooking(id, isPrep) {
    const r = isPrep ? PREPS[id] : RECIPES[id];
    let free = -1; for (let i = 0; i < burnerCount(); i++) if (!S.burners[i]) { free = i; break; }
    if (free < 0) { UI.toast('All burners are busy.', 'bad'); return false; }
    const q = takeAll(r.need);
    if (q == null) return false;
    S.burners[free] = { id, prep: isPrep, i: r.i, p: 0, dur: cookTime(r), q, flipped: null };
    Sound.play('sizzle');
    return true;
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
      const q = clamp(b.q * 0.5 + cookScore(b, staffQ) * 0.5, 0, 1);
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

  const unlocked = id => S.stats.dishes >= RECIPES[id].unlock;
  function burnerRow(b, i) {
    if (!b) return el('div', { class: 'burner' }, el('span', { class: 'ico' }, '⚪'), el('span', {}, `Burner ${i + 1} is free`));
    const scale = v => `${clamp(v / 1.8, 0, 1) * 100}%`;
    const name = b.prep ? PREPS[b.id].n : RECIPES[b.id].n;
    return el('div', { class: 'burner', 'data-burner': i },
      el('span', { class: 'ico' }, b.i),
      el('div', { style: 'flex:1' }, el('b', {}, name),
        el('div', { class: 'heat' },
          el('span', { class: 'zone flip', style: `left:${scale(0.4)};width:calc(${scale(0.65)} - ${scale(0.4)})` }),
          el('span', { class: 'zone', style: `left:${scale(0.9)};width:calc(${scale(1.12)} - ${scale(0.9)})` }),
          el('i', { style: `left:${scale(b.p)}` }))),
      el('button', { 'data-guide': 'flip:' + i, onclick: () => flip(i), disabled: b.flipped != null }, b.flipped != null ? 'Flipped' : 'Flip'),
      el('button', { class: b.p >= burnAt() ? 'warn' : 'go', 'data-guide': 'off:' + i, onclick: () => takeOff(i) }, b.p >= burnAt() ? 'Bin it' : 'Take off'));
  }
  function recipeCard(id, r, isPrep) {
    const can = hasAll(r.need);
    return el('div', { class: 'card' },
      el('h3', {}, `${r.i} ${r.n}`),
      UI.needList(r.need),
      el('div', { class: 'row' }, el('button', { class: 'go', 'data-guide': 'make:' + id, disabled: !can, onclick: () => { if (r.cook) { startCooking(id, isPrep); } else assemble(id); UI.refresh(); } }, r.cook ? 'Cook' : 'Plate it'),
        !isPrep && el('span', { class: 'sub' }, `sells ~${r.price}🪙`)));
  }
  function stove() {
    UI.open('Stove', body => {
      for (let i = 0; i < burnerCount(); i++) body.append(burnerRow(S.burners[i], i));
      body.append(el('p', { class: 'sub' }, 'Flip while the marker is in the yellow band, take off in the green band. Food keeps cooking while you are away.'));
      body.append(el('h3', { class: 'sec' }, 'Dishes'), el('div', { class: 'grid' }, Object.entries(RECIPES).filter(([id, r]) => r.cook && unlocked(id)).map(([id, r]) => recipeCard(id, r, false))));
      body.append(el('h3', { class: 'sec' }, 'Ingredients'), el('div', { class: 'grid' }, Object.entries(PREPS).map(([id, r]) => recipeCard(id, r, true))));
    }, { live: true, id: 'stove', slow: true });
  }
  // the stove panel redraws only its moving parts, so buttons stay clickable
  function liveStove() {
    if (UI.current?.id !== 'stove') return;
    for (let i = 0; i < burnerCount(); i++) {
      const b = S.burners[i], row = document.querySelector(`[data-burner="${i}"]`);
      if (!!b !== !!row) { UI.refresh(); return; }
      if (b && row) {
        row.querySelector('.heat i').style.left = `${clamp(b.p / 1.8, 0, 1) * 100}%`;
        if (b.p >= burnAt() && !row.querySelector('button.warn')) { UI.refresh(); return; }
      }
    }
  }
  function counter() {
    UI.open('Prep counter', body => {
      body.append(el('p', {}, 'Cold dishes are plated here. Hot dishes are cooked at the stove.'));
      body.append(el('div', { class: 'grid' }, Object.entries(RECIPES).filter(([id, r]) => !r.cook && unlocked(id)).map(([id, r]) => recipeCard(id, r, false))));
    }, { pause: true });
  }

  function pantry() {
    UI.open('Pantry', body => {
      const groups = [['Farm', ['tomato', 'lettuce', 'onion', 'carrot', 'potato', 'wheat', 'egg', 'milk', 'feed']], ['Catch and whole animals', ['sardine', 'trout', 'salmon', 'tuna', 'chicken_whole', 'beef_side']],
        ['Prepared', ['chopped_tomato', 'chopped_lettuce', 'chopped_onion', 'chopped_carrot', 'chopped_potato', 'flour', 'bun', 'cheese']],
        ['Meat and fish cuts', ['fish_fillet', 'salmon_fillet', 'tuna_steak', 'chicken_breast', 'chicken_wings', 'drumsticks', 'steak', 'ribs', 'ground_beef']], ['Materials', ['wood', 'stone']]];
      body.append(el('p', {}, `The fridge holds up to ${fridgeCap()} of each ingredient.`));
      for (const [name, ids] of groups) {
        const have = ids.filter(id => count(id) > 0);
        if (!have.length) continue;
        body.append(el('h3', { class: 'sec' }, name), el('div', { class: 'items' }, have.map(id => el('div', { class: 'item' },
          el('span', { class: 'ico' }, ITEMS[id].i + (ITEMS[id].cut ? '🔪' : '')), el('b', {}, `${ITEMS[id].n} ×${count(id)}`),
          el('small', {}, ITEMS[id].mat || id === 'feed' ? ' ' : `quality: ${UI.grade(quality(id))}`)))));
      }
    }, { pause: true });
  }

  return { chopBoard, fishTable, butcherBlock, stove, counter, pantry, startCooking, takeOff, assemble, tickBurners, liveStove, flip, unlocked, burnAt };
})();
