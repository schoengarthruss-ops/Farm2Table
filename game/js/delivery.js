'use strict';
// City and mountain: phone orders that you cook and box at the takeaway counter. In town you run them across the
// street before time is up; on the mountain they go down as hampers from the cable car.
const Delivery = (() => {
  const TIME = 150, PREMIUM = 1.5;   // seconds to deliver (plus cooking time), and what delivery pays over the table
  let order = null, next = 25;

  const HAMPERS = ['the shepherd’s hut', 'the lookout', 'the ski chalet', 'the picnic meadow', 'the birdwatchers'];
  const door = () => (inMountain() ? { x: STATIONS.cabletop.x + 1, y: STATIONS.cabletop.y, n: HAMPERS[order.door % HAMPERS.length] } : ADDRESSES[order.door]);
  const who = () => door().n.replace(/^./, m => m.toUpperCase());
  const reset = () => { order = null; next = 25; };
  const hold = () => { const h = { order, next }; reset(); return h; };
  const resume = h => { order = h.order; next = h.next; };
  const finish = () => { order = null; next = rnd(45, 75); };
  // where on the pass the dish for an unboxed order sits (-1 if none): the staff leave that one to you
  const reserved = () => (order && !order.plate ? S.pass.findIndex(p => p.id === order.id) : -1);
  // if the game closes mid-delivery the food goes back on the pass
  const stash = () => { if (order?.plate) { S.pass.push(order.plate); order.plate = null; } };

  function spawn() {
    const menu = Restaurant.menuList();
    if (!menu.length) return;
    const makeable = menu.filter(id => hasAll(RECIPES[id].need)), pool = makeable.length ? makeable : menu;
    const id = pool[Math.floor(Math.random() * pool.length)], max = TIME + RECIPES[id].cook * 2;
    order = { id, door: Math.floor(Math.random() * ADDRESSES.length), max, left: max, plate: null };
    Sound.play('bell');
    UI.toast(`🛵 Delivery order: ${RECIPES[id].i} ${RECIPES[id].n} for ${door().n}. Cook it, box it at the takeaway counter, ${inMountain() ? 'send it down the cable car' : 'run it over'}.`, 'vip');
    return order;
  }

  function tick(dt) {
    if (!S.prestige) return;
    if (order) {
      if ((order.left -= dt) > 0) return;
      const r = RECIPES[order.id];
      if (order.plate) {
        Restaurant.review(2, `${who()}: ${r.n} — the delivery came too late.`);
        UI.toast(`⏰ Too late. ${who()} gave up on the ${r.n}.`, 'bad'); Sound.play('bad');
      } else UI.toast(`⏰ The delivery order for ${r.n} was cancelled.`);
      finish();
    } else if (S.open && (next -= dt) <= 0) { spawn(); next = 10; }
  }

  // drag each flap shut, then press the seal on
  function box(id, done, cancel) {
    const cx = 360, cy = 262, w = 220, h = 150;
    const flaps = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dy]) => ({ dx, dy, p: 0, len: dx ? w / 2 : h / 2 }));
    let drag = null, sealed = false;
    const handle = f => { const out = f.len * 0.55 * (1 - f.p); return [cx + f.dx * (f.len * (1 - f.p) + out), cy + f.dy * (f.len * (1 - f.p) + out)]; };
    const shut = () => flaps.every(f => f.p >= 1);
    const g = {
      cancel,
      down(x, y) {
        if (g.over()) return;
        if (shut()) { if (Math.hypot(x - cx, y - cy) < 55) { sealed = true; Sound.play('good'); g.finish(() => done(1), 600); } return; }
        drag = flaps.find(f => { const [hx, hy] = handle(f); return f.p < 1 && Math.hypot(x - hx, y - hy) < 60; }) || null;
      },
      move(x, y) {
        if (!drag) return;
        const along = (x - cx) * drag.dx + (y - cy) * drag.dy;   // how far out from the middle you are
        drag.p = clamp(1 - along / (drag.len * 1.55), 0, 1);
        if (drag.p > 0.72) { drag.p = 1; drag = null; Sound.play('thunk'); }
      },
      up() { if (drag) drag.p = 0; drag = null; },
      peek() {
        if (g.over()) return null;
        const f = flaps.find(f => f.p < 1);
        return f ? { type: 'fold', from: handle(f), to: [cx, cy] } : { type: 'seal', at: [cx, cy] };
      },
      draw(c) {
        Art.rect(c, 0, 0, 720, 440, '#b9783f'); Art.rect(c, 0, 0, 720, 120, '#f3e3bd');
        Art.rect(c, cx - w / 2 - 6, cy - h / 2 - 6, w + 12, h + 12, '#a8743c', 6, '#5b3416', 5);
        if (id === 'pizza' || id === 'sushi') Food.item(c, id, cx, cy, 2.3);
        else Dish.paint(c, 'd:' + id, cx, cy, 130);
        for (const f of flaps) {
          // open flaps lie outward; closing one swings it over the food
          const reach = f.len * (1 - f.p * 2), x = cx + f.dx * f.len, y = cy + f.dy * f.len;
          const fw = f.dx ? Math.abs(reach) : w, fh = f.dy ? Math.abs(reach) : h;
          const fx = f.dx ? (f.dx * reach > 0 ? x : x - Math.abs(reach)) : cx - w / 2;
          const fy = f.dy ? (f.dy * reach > 0 ? y : y - Math.abs(reach)) : cy - h / 2;
          if (fw > 2 && fh > 2) Art.rect(c, fx, fy, fw, fh, f.p > 0.5 ? '#d9a867' : '#c8955a', 6, '#5b3416', 4);
        }
        Mini.banner(c, shut() ? (sealed ? 'Sealed!' : 'Press the seal on') : 'Fold the box shut', 56);
        if (shut()) { Art.oval(c, cx, cy, 42, 42, sealed ? '#c4492f' : 'rgba(196,73,47,.35)', '#6e2410', 5); Art.emoji(c, '2️⃣', cx, cy, 40); if (!sealed) Mini.tip(cx, cy - 58, Math.PI / 2, 'Click'); }
        else { const f = flaps.find(f => f.p < 1), [hx, hy] = handle(f); Art.oval(c, hx, hy, 20, 20, 'rgba(255,210,31,.55)', '#ffd21f', 4); if (!drag) Mini.tip(hx + (f.dx ? 0 : 60), hy - (f.dx ? 50 : 0), f.dx ? Math.PI / 2 : Math.PI, 'Drag in'); }
      }
    };
    Mini.run('Boxing the order', 'Drag each flap in to the middle, then press the seal on.', g);
  }

  const take_ = () => (inMountain() ? `Send it to ${door().n} from the cable car.` : `Run it to ${door().n}.`);
  // the takeaway counter
  function counter() {
    if (!order) return UI.toast('No delivery order right now. They come in while you are open.');
    if (order.plate) return UI.toast(`📦 Already boxed. ${take_()}`);
    let from = S.pass, k = from.findIndex(p => p.id === order.id);
    if (k < 0) { from = Restaurant.carry; k = from.findIndex(p => p.id === order.id); }
    if (k < 0) return UI.toast(`Cook ${RECIPES[order.id].n} first, then box it here.`);
    const plate = from.splice(k, 1)[0], mine = order;
    box(plate.id, q => {
      if (order !== mine) { S.pass.push(plate); return; }   // the order ran out while you were boxing
      order.plate = { ...plate, q: clamp(plate.q * 0.8 + q * 0.2, 0, 1) };
      UI.toast(`📦 Boxed! ${take_()}`, 'good');
    }, () => S.pass.push(plate));
  }

  function hand() {
    if (!order?.plate) return;
    const r = RECIPES[order.id], q = order.plate.q, spare = order.left / order.max;
    const pay = Math.round(r.price * (0.7 + q * 0.5) * Prestige.pay() * PREMIUM * Premium.pay), tip = Math.round(pay * 0.3 * spare);
    earn(pay + tip);
    const stars = clamp(Math.round(1.4 + q * 3.4 + (spare > 0.4 ? 0.6 : 0.2) + S.up.decor * 0.18), 1, 5);
    Restaurant.review(stars, `${who()}: ${r.n} — delivered ${spare > 0.4 ? 'hot and fast' : 'just in time'}.`);
    Game.float({ x: door().x, y: (door().y || 0) + 1.8 }, `+${pay + tip}🪙 ${'★'.repeat(stars)}`);
    Sound.play('coin');
    const id = order.id;
    finish();
    Restaurant.served();
    DayEnd.served(id); Requests.note('served', id); Requests.note('deliver'); if (stars === 5) Requests.note('five');
  }

  // the door to run to, while you are carrying a box
  const targets = () => order?.plate && !inMountain() ? [{ x: door().x, y: 0, w: 1, h: 2, name: `Deliver to ${door().n}`, use: hand }] : [];

  function drawWorld(c, t) {
    if (!order) return;
    const bob = Math.abs(Math.sin(t * 4)) * 8, share = order.left / order.max;
    if (order.plate) {
      const x = door().x * TILE, y = (door().y || 0) * TILE;
      Art.rect(c, x - 2, y + 2, TILE + 4, TILE * 2 - 8, 'rgba(255,230,60,.22)', 8, '#ffd21f', 4);
      Art.bubble(c, x + TILE / 2, y + TILE * 1.15 - bob, 'd:' + order.id, share, '#ffd443');
    } else if (S.pass.some(p => p.id === order.id)) {
      const s = STATIONS.takeaway;
      Art.bubble(c, (s.x + 0.5) * TILE, s.y * TILE - 16 - bob, 'd:' + order.id, share, '#ffd443');
    }
  }
  // an arrow at the edge of the screen when the door is out of sight
  function drawEdge(c, t, view) {
    if (!order?.plate) return;
    const x = ((door().x + 0.5) * TILE - view.camX) * view.zoom, y = (((door().y || 0) + 1) * TILE - view.camY) * view.zoom;
    if (x > 30 && x < view.width - 30 && y > 40 && y < view.height - 30) return;
    const ex = clamp(x, 60, view.width - 60), ey = clamp(y, 100, view.height - 60);
    Guide.arrow(c, ex, ey, Math.atan2(y - ey, x - ex), 1.3);
    Art.emoji(c, '📦', ex - Math.cos(Math.atan2(y - ey, x - ex)) * 46, ey - Math.sin(Math.atan2(y - ey, x - ex)) * 46, 28);
  }

  // the line in the orders list
  function card() {
    if (!order) return '';
    const r = RECIPES[order.id], p = order.left / order.max;
    return `<div class="order vip${p > 0.55 ? '' : p > 0.28 ? ' mid' : ' low'}"><span class="ico">🛵</span><div><div>${Dish.html('d:' + order.id, 'mini-dish')}${r.n}</div><b>${order.plate ? 'Run it to' : 'For'} ${door().n}</b><div class="bar"><i style="width:${Math.max(0, p) * 100 | 0}%"></i></div></div></div>`;
  }

  return { hold, resume, tick, spawn, reserved, counter, hand, targets, drawWorld, drawEdge, card, reset, stash, get order() { return order; }, get carrying() { return order?.plate ? `📦 ${RECIPES[order.id].n} for ${door().n}` : ''; } };
})();
