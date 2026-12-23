'use strict';
// The daily special, dish mastery and the weather.
const Extras = (() => {
  const STARS = [5, 15, 35, 70, 120], PER_STAR = 0.08, SPECIAL = 1.5;

  const made = id => S.mastery[id] || 0;
  const stars = id => STARS.filter(n => made(id) >= n).length;
  const next = id => STARS.find(n => made(id) < n);
  const isSpecial = id => S.today.special === id;
  // what the price of a dish is multiplied by today
  const bonus = id => (1 + stars(id) * PER_STAR) * (isSpecial(id) ? SPECIAL : 1);

  // one more of this dish served
  function record(id) {
    const before = stars(id);
    S.mastery[id] = made(id) + 1;
    const now = stars(id);
    if (now > before) { UI.toast(`🌟 ${RECIPES[id].n} mastery ${'★'.repeat(now)}: it now sells for ${Math.round(now * PER_STAR * 100)}% more.`, 'vip'); Sound.play('fanfare'); }
  }

  // one dish a day pays extra: something from your menu, and not yesterday's
  function pickSpecial() {
    let pool = Restaurant.menuList();
    if (!pool.length) pool = Object.keys(RECIPES).filter(Kitchen.unlocked);
    const fresh = pool.filter(id => id !== S.today.special);
    if (fresh.length) pool = fresh;
    S.today.special = pool[Math.floor(Math.random() * pool.length)];
    return S.today.special;
  }
  const announce = () => UI.toast(`⭐ Today's special: ${RECIPES[S.today.special].n}. It pays half as much again.`, 'vip');

  function newDay() {
    pickSpecial(); announce();
    S.rain = S.today.day > 2 && Math.random() < 0.16;
    if (S.rain) UI.toast('🌧️ A rainy day: your crops water themselves.', 'good');
  }

  // the little card under the goal that says what today's special is
  let shown = '';
  function hud(chef) {
    if (!RECIPES[S.today.special] || !Kitchen.unlocked(S.today.special)) pickSpecial();
    const id = S.today.special, indoors = Home.inside(chef), text = `${id}|${stars(id)}|${S.rain}|${indoors}`;
    if (text === shown) return;
    shown = text;
    $('special').replaceChildren(
      el('div', { class: 'row' }, Dish.img('d:' + id, 'ico'), el('div', {}, el('b', {}, `⭐ Today’s special${S.rain ? ' · 🌧️' : ''}`), el('div', {}, `${RECIPES[id].n} · ${Math.round(RECIPES[id].price * bonus(id))}🪙`))),
      ...(indoors ? [el('button', { class: 'small', onclick: () => Home.panel() }, '🛋️ Decorate')] : []));
  }

  // rain, drawn over the whole screen
  function weather(c, t, width, height) {
    if (!S.rain) return;
    c.save();
    c.fillStyle = 'rgba(40,60,100,.14)'; c.fillRect(0, 0, width, height);
    c.strokeStyle = 'rgba(200,225,255,.45)'; c.lineWidth = 1.5; c.beginPath();
    const n = Math.min(260, width * height / 5200 | 0);
    for (let i = 0; i < n; i++) {
      const speed = 620 + (i % 7) * 60, x = (Art.seeded(i, 61) * (width + 200) - t * 120) % (width + 200), y = (Art.seeded(i, 62) * height + t * speed) % (height + 40) - 20;
      const px = x < -100 ? x + width + 200 : x;
      c.moveTo(px, y); c.lineTo(px - 3, y + 15);
    }
    c.stroke(); c.restore();
  }

  return { STARS, made, stars, next, bonus, isSpecial, record, pickSpecial, newDay, hud, weather };
})();
