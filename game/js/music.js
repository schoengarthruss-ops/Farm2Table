'use strict';
// Background music and surroundings, all synthesized: an original tune each for the farm, the city and the mountain,
// plus birds, crickets, animals, traffic, falling water and the sizzle from your stove. No audio files.
const Music = (() => {
  const load = (key, fallback) => { const v = localStorage.getItem(key); return v == null ? fallback : clamp(Number(v) || 0, 0, 1); };
  const levels = { music: load('f2t.music', 0.6), ambience: load('f2t.ambience', 0.7) };
  let ac = null, bus = null, loops = null, hiss = null, nextBar = 0, bar = 0, playing = '';
  const due = {};   // when each occasional sound is next wanted

  const NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const freq = name => { const [, n, sharp, octave] = /^([A-G])([#b]?)(\d)$/.exec(name); return 440 * 2 ** ((NOTES[n] + (sharp === '#' ? 1 : sharp === 'b' ? -1 : 0) + (Number(octave) + 1) * 12 - 69) / 12); };

  // one bar each: melody as note:beats ('-' is a rest), the chord under it and the bass notes
  const TUNES = {
    farm: { bpm: 84, bars: [
      ['E5:1 G5:1 E5:.5 D5:.5 C5:1', 'C4 E4 G4', 'C3 G2'], ['A4:1.5 C5:.5 E5:2', 'A3 C4 E4', 'A2 E3'],
      ['F5:1 A5:1 G5:.5 F5:.5 E5:1', 'F3 A3 C4', 'F2 C3'], ['D5:3 -:1', 'G3 B3 D4', 'G2 D3'],
      ['G5:1 E5:1 C5:.5 D5:.5 E5:1', 'C4 E4 G4', 'C3 G2'], ['C5:1.5 B4:.5 A4:2', 'A3 C4 E4', 'A2 E3'],
      ['D5:1 F5:1 A5:1 F5:1', 'D4 F4 A4', 'D3 A2'], ['G5:2 -:1 D5:1', 'G3 B3 D4', 'G2 B2']] },
    city: { bpm: 104, bars: [
      ['-:1 D5:.5 F5:.5 A5:1 G5:1', 'Bb3 D4 F4', 'G2 A2 Bb2 B2'], ['E5:1.5 C5:.5 -:2', 'Bb3 E4 G4', 'C3 Bb2 A2 G2'],
      ['-:1 A4:.5 C5:.5 E5:1.5 C5:.5', 'A3 C4 E4', 'F2 G2 A2 C3'], ['D5:2 -:2', 'A3 C4 F4', 'D3 C3 A2 F#2'],
      ['Bb4:.5 D5:.5 F5:1 -:.5 A5:.5 G5:1', 'Bb3 D4 F4', 'G2 Bb2 D3 Db3'], ['G5:1 E5:1 C5:1 Bb4:1', 'Bb3 E4 G4', 'C3 G2 A2 E2'],
      ['A4:2 -:1 C5:1', 'A3 C4 E4', 'F2 A2 C3 D3'], ['F5:3 -:1', 'A3 C4 E4', 'C3 A2 F2 F#2']] },
    mountain: { bpm: 72, bars: [
      ['D5:1.5 G5:.5 B5:2', 'G3 B3 D4', 'G2 D3'], ['A5:1 G5:1 E5:2', 'C4 E4 G4', 'C3 G2'],
      ['D5:1 E5:.5 G5:.5 A5:1 G5:1', 'E3 G3 B3', 'E2 B2'], ['F#5:3 -:1', 'D4 F#4 A4', 'D3 A2'],
      ['B5:1.5 A5:.5 G5:2', 'G3 B3 D4', 'G2 D3'], ['E5:1 G5:1 C6:1 B5:1', 'C4 E4 G4', 'C3 G2'],
      ['A5:1 F#5:1 D5:1 E5:1', 'D4 F#4 A4', 'D3 F#2'], ['G5:3 -:1', 'G3 B3 D4', 'G2 D3']] }
  };

  function tone(dest, f, at, dur, type, vol, attack = 0.012, to = null) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(0.0005, at + dur);
    o.connect(g).connect(dest); o.start(at); o.stop(at + dur + 0.05);
  }
  // a burst of the shared hiss through a filter
  function puff(dest, at, dur, vol, type, f, q = 1, attack = 0.005) {
    const src = ac.createBufferSource(), filter = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = hiss; filter.type = type; filter.frequency.value = f; filter.Q.value = q;
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(0.0005, at + dur);
    src.connect(filter).connect(g).connect(dest); src.start(at, Math.random()); src.stop(at + dur + 0.05);
    return filter;
  }
  const panned = (where) => { const p = ac.createStereoPanner(); p.pan.value = where; p.connect(bus.ambience); return p; };

  function playBar(kind, i, at) {
    const tune = TUNES[kind], beat = 60 / tune.bpm, [melody, chord, bass] = tune.bars[i % tune.bars.length];
    const swing = b => kind === 'city' && Math.abs(b % 1 - 0.5) < 0.01 ? b + 0.16 : b;
    let b = 0;
    for (const part of melody.split(' ')) {
      const [name, len] = part.split(':'), t = at + swing(b) * beat, dur = Number(len) * beat;
      if (name !== '-') {
        if (kind === 'mountain') { tone(bus.music, freq(name), t, dur + 0.5, 'sine', 0.082, 0.07); tone(bus.music, freq(name), t + beat * 0.75, dur, 'sine', 0.018, 0.1); }   // a flute, and its echo off the far side
        else if (kind === 'farm') { tone(bus.music, freq(name), t, dur + 0.25, 'triangle', 0.085); tone(bus.music, freq(name) * 2, t, 0.18, 'sine', 0.02); }
        else { tone(bus.music, freq(name), t, dur + 0.4, 'sine', 0.09); tone(bus.music, freq(name) * 3, t, 0.3, 'sine', 0.012); }
      }
      b += Number(len);
    }
    const notes = chord.split(' '), low = bass.split(' ');
    if (kind === 'mountain') {
      for (const n of notes) tone(bus.music, freq(n), at, beat * 4.4, 'triangle', 0.015, 0.9);
      [0, 1.5, 2.5, 3].forEach((b, k) => tone(bus.music, freq(notes[k % 3]) * 4, at + b * beat, 0.9, 'sine', 0.012, 0.005));   // small bells
      low.forEach((n, k) => tone(bus.music, freq(n), at + k * 2 * beat, beat * 2.1, 'sine', 0.11, 0.12));
    } else if (kind === 'farm') {
      for (const n of notes) tone(bus.music, freq(n), at, beat * 4.2, 'sine', 0.022, 0.5);
      for (let k = 0; k < 8; k++) tone(bus.music, freq(notes[[0, 1, 2, 1][k % 4]]) * 2, at + k * beat / 2, 0.22, 'triangle', 0.016);
      low.forEach((n, k) => tone(bus.music, freq(n), at + k * 2 * beat, beat * 1.7, 'sine', 0.12));
    } else {
      for (const k of [1, 3]) for (const n of notes) tone(bus.music, freq(n), at + k * beat, 0.24, 'triangle', 0.028);
      low.forEach((n, k) => tone(bus.music, freq(n), at + k * beat, beat * 0.9, 'triangle', 0.13));
      for (let k = 0; k < 8; k++) puff(bus.music, at + swing(k / 2) * beat, 0.05, k % 2 ? 0.035 : 0.018, 'highpass', 8000);
    }
  }

  // ---- what you can hear around you ----------------------------------------
  function chirp(now) {
    const out = panned(rnd(-0.8, 0.8)), base = rnd(2600, 4200);
    for (let i = 0, n = 2 + Math.random() * 4 | 0; i < n; i++) tone(out, base * rnd(0.9, 1.1), now + i * rnd(0.09, 0.14), 0.08, 'sine', rnd(0.02, 0.045), 0.01, base * rnd(1.15, 1.45));
  }
  function cricket(now) { const out = panned(rnd(-0.9, 0.9)); for (let i = 0; i < 4; i++) tone(out, 4500, now + i * 0.05, 0.035, 'sine', 0.018, 0.004); }
  function cluck(now, vol) { const out = panned(-0.3); for (let i = 0; i < 3; i++) tone(out, i === 2 ? 620 : 430, now + i * 0.13, i === 2 ? 0.16 : 0.06, 'square', 0.016 * vol, 0.01, i === 2 ? 340 : 300); }
  function moo(now, vol) {
    const soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 520; soft.connect(panned(0.3));
    tone(soft, 118, now, 1.3, 'sawtooth', 0.09 * vol, 0.25, 86);
  }
  function bleat(now, vol) { const out = panned(0.45); [520, 470, 505, 430].forEach((f, i) => tone(out, f, now + i * 0.11, 0.14, 'square', 0.012 * vol, 0.015, f * 0.93)); }
  const plop = now => { const f = rnd(240, 420); tone(panned(rnd(-0.4, 0.4)), f, now, 0.09, 'sine', 0.03, 0.008, f * 2.1); };
  function car(now) {
    const out = ac.createStereoPanner(), side = Math.random() < 0.5 ? -1 : 1, dur = rnd(2.2, 3.4);
    out.pan.setValueAtTime(-side, now); out.pan.linearRampToValueAtTime(side, now + dur); out.connect(bus.ambience);
    const f = puff(out, now, dur, rnd(0.07, 0.13), 'bandpass', 300, 0.8, dur * 0.45).frequency;
    f.setValueAtTime(260, now); f.linearRampToValueAtTime(850, now + dur * 0.5); f.linearRampToValueAtTime(220, now + dur);
  }
  function horn(now) { const out = panned(rnd(-0.7, 0.7)); for (const at of [0, 0.24]) for (const f of [392, 494]) tone(out, f, now + at, 0.17, 'square', 0.011, 0.02); }

  // true when `key` is due; then waits between `min` and `max` seconds
  function every(key, now, min, max) {
    if (due[key] == null) due[key] = now + rnd(0, max - min);
    if (now < due[key]) return false;
    due[key] = now + rnd(min, max);
    return true;
  }

  function update() {
    if (!ac || ac.state !== 'running') return;
    const now = ac.currentTime, city = inCity(), tod = (S.t % DAY_SECONDS) / DAY_SECONDS, night = tod > 0.78;
    const high = inMountain(), kind = city ? 'city' : high ? 'mountain' : 'farm';
    const chef = typeof Game !== 'undefined' ? Game.chef : null;
    // how close you are to the waterfall or the stream it feeds, 0 to 1
    const falls = high && chef ? Math.max(0, 1 - Math.min(Math.hypot(chef.x - 7, chef.y - 3), Math.max(0, 48 - chef.x) * 1.3) / 14) : 0;
    if (kind !== playing) { playing = kind; bar = 0; }
    if (nextBar < now) nextBar = now + 0.1;
    if (levels.music && nextBar < now + 0.35) { playBar(kind, bar++, nextBar); nextBar += 240 / TUNES[kind].bpm; }

    const paused = Title.open || UI.current?.pause;
    const cooking = paused && UI.current?.id !== 'stove' ? 0 : Math.min(3, S.burners.filter(Boolean).length);
    const near = typeof Game !== 'undefined' && inRect(Game.chef.x, Game.chef.y, HOUSE) ? 1 : 0.15;
    loops.wind.gain.setTargetAtTime(city ? 0.012 : (high ? 0.055 : 0.03) + Math.sin(now * 0.23) * (high ? 0.028 : 0.012), now, 0.5);
    loops.water.gain.setTargetAtTime(falls * 0.11, now, 0.4);
    loops.traffic.gain.setTargetAtTime(city ? (night ? 0.07 : 0.13) : 0, now, 0.8);
    loops.sizzle.gain.setTargetAtTime(cooking / 3 * near * 0.09, now, 0.15);
    if (!levels.ambience) return;
    if (cooking && every('crackle', now, 0.05, 0.3)) puff(bus.ambience, now, 0.04, rnd(0.02, 0.09) * near, 'bandpass', rnd(2500, 6500), 3);
    if (night) { if (every('cricket', now, 0.5, 1.3)) cricket(now); }
    else if (every('bird', now, city ? 7 : 1.5, city ? 16 : 6)) chirp(now);
    if (S.animals.some(a => a.kind === 'chicken') && every('cluck', now, 9, 22)) cluck(now, city ? 0.6 : 1);
    if (S.animals.some(a => a.kind === 'cow') && every('moo', now, 20, 45)) moo(now, city ? 0.6 : 1);
    if (high && S.animals.some(a => a.kind === 'goat') && every('bleat', now, 14, 32)) bleat(now, 1);
    if (high && chef && Math.hypot(chef.x - 44, chef.y - 32) < 8 && every('plop', now, 0.12, 0.5)) plop(now);
    if (city && every('car', now, night ? 7 : 3, night ? 16 : 9)) car(now);
    if (city && !night && every('horn', now, 22, 50)) horn(now);
  }

  const gain = v => v * v;   // so a slider sounds even from end to end
  function start() {
    if (ac) return;
    const graph = Sound.graph; ac = graph.ac;
    bus = {};
    for (const name of ['music', 'ambience']) { bus[name] = ac.createGain(); bus[name].gain.value = gain(levels[name]); bus[name].connect(graph.out); }
    const n = ac.sampleRate * 3, buffer = ac.createBuffer(1, n, ac.sampleRate), d = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    hiss = buffer;
    loops = {};
    for (const [name, type, f] of [['wind', 'lowpass', 420], ['traffic', 'lowpass', 190], ['sizzle', 'bandpass', 5200], ['water', 'lowpass', 1500]]) {
      const src = ac.createBufferSource(), filter = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = hiss; src.loop = true; filter.type = type; filter.frequency.value = f; g.gain.value = 0;
      src.connect(filter).connect(g).connect(bus.ambience); src.start(0, Math.random() * 2);
      loops[name] = g;
    }
    setInterval(update, 100);
    // a browser only allows sound once you have clicked or typed; a minimised game goes quiet
    for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { if (ac.state === 'suspended' && !document.hidden) ac.resume(); });
    document.addEventListener('visibilitychange', () => (document.hidden ? ac.suspend() : ac.resume()));
  }

  function set(name, v) {
    levels[name] = clamp(Number(v) || 0, 0, 1);
    localStorage.setItem('f2t.' + name, levels[name]);
    if (bus) bus[name].gain.value = gain(levels[name]);
  }

  return {
    start, set, levels,
    get context() { return ac; }, get bus() { return bus; }, get playing() { return playing; }
  };
})();
