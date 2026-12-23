'use strict';
// Premium: a thank-you for supporters, unlocked in Settings with a code from the game's maker.
// The server says whether a code is good; this PC remembers it, so it also works offline.
const Premium = (() => {
  const KEY = 'f2t.premium', DEVICE = 'f2t.device';
  let code = localStorage.getItem(KEY) || '';
  // a random number for this PC, so one code cannot be shared without end
  const device = (() => {
    let d = localStorage.getItem(DEVICE);
    if (!/^[0-9a-f]{32}$/.test(d || '')) { d = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem(DEVICE, d); }
    return d;
  })();

  const PERKS = ['+25% coins from every dish and delivery', '+1 from every crop, tree and rock harvest', 'Sawmill and stone crusher make twice as much', 'Guests wait 25% longer', 'Walk 25% faster',
    'Exclusive hats, outfit, apron, sparkle trail, floor, walls and rug', 'A 💎 beside your name on the leaderboard'];

  // take off anything only supporters may wear
  function tidy() {
    if (code) return;
    let changed = false;
    for (const [sets, worn] of [[STYLE, S.look], [DECOR, S.room]])
      for (const slot in sets) if (sets[slot].items[worn[slot]]?.[1] === PREMIUM_ONLY) { worn[slot] = Object.keys(sets[slot].items)[0]; changed = true; }
    if (changed) { Art.paintGround(); save(); }
  }
  function off() { code = ''; localStorage.removeItem(KEY); tidy(); }

  async function redeem(typed) {
    await Net.api('/api/premium', { code: typed, device });
    code = typed; localStorage.setItem(KEY, code);
  }
  // asked again when the game starts and after signing in; only a clear "no" from the server ends it
  async function check() {
    if (!code) return;
    try { await Net.api('/api/premium', { code, device }); }
    catch (e) { if (e.status === 403) { off(); UI.toast('💎 ' + e.message + ' Premium is off.', 'bad'); } }
  }

  // the part of the Settings window
  function section() {
    const box = el('div', { class: 'card premium' });
    if (code) {
      box.append(el('h3', {}, '💎 Premium is on. Thank you!'), el('ul', {}, PERKS.map(p => el('li', {}, p))),
        el('div', { class: 'row' }, el('button', { id: 'premium-off', onclick: () => { off(); UI.refresh(); } }, 'Remove from this PC')));
      return box;
    }
    const input = el('input', { id: 'premium-code', placeholder: 'F2T-XXXXX-XXXXX-XXXXX', maxlength: 30, spellcheck: false });
    const err = el('div', { class: 'err' });
    const go = el('button', { class: 'go', id: 'premium-go' }, 'Unlock');
    go.onclick = async () => {
      if (!input.value.trim()) return;
      go.disabled = true; err.textContent = '';
      try { await redeem(input.value.trim()); Sound.play('fanfare'); UI.toast('💎 Premium unlocked. Thank you for supporting Farm2Table!', 'vip'); UI.refresh(); }
      catch (e) { err.textContent = e.message; go.disabled = false; }
    };
    input.onkeydown = e => { if (e.key === 'Enter') go.click(); };
    box.append(el('div', { class: 'sub' }, 'Supporters can get a code on our Discord server (see Community above). It unlocks:'), el('ul', {}, PERKS.map(p => el('li', {}, p))), el('div', { class: 'row' }, input, go), err);
    return box;
  }

  return {
    section, check, tidy,
    get on() { return !!code; },
    get pay() { return code ? 1.25 : 1; },        // coins from dishes
    get patience() { return code ? 1.25 : 1; },   // how long guests wait
    get speed() { return code ? 1.25 : 1; },      // walking
    get extra() { return code ? 1 : 0; },         // added to each harvest
    get machines() { return code ? 2 : 1; }       // sawmill and stone crusher output
  };
})();
