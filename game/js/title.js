'use strict';
// The main menu, shown when the game starts (and again with Esc), and the settings window.
const Title = (() => {
  let open = false, played = false;
  const desktop = window.farmApp || null;   // the app's window controls; absent in a plain browser
  const DISCORD = 'https://discord.gg/DMceEVCW59';
  const SIZES = [['1024x640', 'Small'], ['1280x820', 'Medium'], ['1600x900', 'Large'], ['1920x1080', 'Huge']];

  function show() {
    if (open) return;
    UI.close(); save();
    open = true;
    const quit = desktop && el('button', { class: 'warn', onclick: () => desktop.quit() }, 'Quit game');
    const version = el('small', {});
    desktop?.screen().then(i => { if (i?.version) version.textContent = 'Version ' + i.version; });
    const card = el('div', { class: 'title-card' },
      el('h1', {}, 'Farm', el('span', {}, '2'), 'Table'),
      el('p', {}, inMountain() ? `⛰️ Mountain lodge · moved ${S.prestige}×` : S.prestige ? `🏙️ City restaurant · moved ${S.prestige}×` : 'Grow it, catch it, cook it.'),
      Premium.on && el('p', { class: 'premium-mark' }, '💎 Premium'),
      Wardrobe.picture(S.look, [['down', 26]], 52, 112, 72),
      el('button', { class: 'go big', id: 'title-play', onclick: play }, played ? '▶ Resume' : '▶ Play'),
      el('button', { id: 'title-settings', onclick: settings }, '⚙️ Settings'),
      el('button', { onclick: () => Game.help() }, '❔ How to play'),
      quit, version);
    $('title').replaceChildren(card);
    $('title').hidden = false;
    document.body.classList.add('titled');
  }

  function play() {
    open = false; played = true;
    $('title').hidden = true; $('title').replaceChildren();
    document.body.classList.remove('titled');
    if (!S.seen.intro) { S.seen.intro = true; Game.help(); }
  }

  function screenButtons(row) {
    const button = (on, text, pick, off) => el('button', { class: on ? 'on' : '', disabled: off, onclick: pick }, text);
    if (!desktop) {
      const full = !!document.fullscreenElement;
      row.replaceChildren(button(full, 'Full screen', () => (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).then(UI.refresh)));
      return;
    }
    desktop.screen().then(info => {
      if (!info) return;
      const set = mode => desktop.setScreen(mode).then(() => setTimeout(UI.refresh, 250));
      row.replaceChildren(
        ...SIZES.map(([id, name]) => {
          const [w, h] = id.split('x').map(Number);
          const on = !info.full && Math.abs(info.width - w) < 5 && Math.abs(info.height - h) < 5;
          return button(on, `${name} · ${w}×${h}`, () => set(id), w > info.maxWidth || h > info.maxHeight);
        }),
        button(info.full, 'Full screen', () => set('full')));
    });
  }

  function community() {
    const join = () => {
      if (desktop?.discord) desktop.discord(); else window.open(DISCORD, '_blank', 'noopener');
      UI.toast('💬 The invite is opening in your web browser.', 'good');
    };
    const copy = async () => {
      if (desktop?.discord) desktop.discord(true); else await navigator.clipboard.writeText(DISCORD);
      UI.toast('💬 Invite link copied.', 'good');
    };
    return el('div', { class: 'card discord' },
      el('h3', {}, '💬 Join our Discord'),
      el('div', { class: 'sub' }, 'Meet other chefs on the community server, and get a Premium code there.'),
      el('div', { class: 'sub link' }, DISCORD),
      el('div', { class: 'row' }, el('button', { class: 'go', id: 'discord-join', onclick: join }, 'Join the server'), el('button', { id: 'discord-copy', onclick: copy }, 'Copy invite link')));
  }

  function settings() {
    UI.open('Settings', body => {
      const slider = (id, name, level, apply, done) => {
        const pct = Math.round(level * 100), shown = el('b', {}, pct + '%');
        const input = el('input', { type: 'range', id, min: 0, max: 100, step: 5, value: pct, 'aria-label': name,
          oninput: e => { apply(e.target.value / 100); shown.textContent = e.target.value + '%'; }, onchange: done });
        return [el('h3', { class: 'sec' }, name), el('div', { class: 'volume' }, '🔈', input, '🔊', shown)];
      };
      const sizes = el('div', { class: 'tabs', id: 'screen-sizes' });
      body.append(
        ...slider('volume', 'Sound volume', Sound.volume, v => { Sound.volume = v; }, () => Sound.play('coin')),
        ...slider('music', 'Music', Music.levels.music, v => Music.set('music', v)),
        ...slider('ambience', 'Nature and city sounds', Music.levels.ambience, v => Music.set('ambience', v)),
        el('h3', { class: 'sec' }, 'Screen size'), sizes,
        el('p', { class: 'mini-help' }, 'F11 also switches full screen on and off.'),
        el('h3', { class: 'sec' }, 'Community'), community(),
        el('h3', { class: 'sec' }, 'Premium'), Premium.section());
      if (!open) body.append(el('div', { class: 'tabs' }, el('button', { onclick: () => { UI.close(); show(); } }, '🏠 Main menu')));
      screenButtons(sizes);
    }, { pause: true });
  }

  return { show, play, settings, get open() { return open; } };
})();
