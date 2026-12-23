'use strict';
// Little synthesized sounds: no audio files to ship or license.
const Sound = (() => {
  // 0..1; anyone who had muted the game before stays muted
  const stored = localStorage.getItem('f2t.volume');
  let volume = stored != null ? Math.max(0, Math.min(1, Number(stored) || 0)) : localStorage.getItem('f2t.sound') === '0' ? 0 : 1;
  let ac = null, master = null;
  const gain = () => volume * volume;   // so the slider sounds even from end to end
  const ctx = () => {
    if (!ac) { ac = new AudioContext(); master = ac.createGain(); master.gain.value = gain(); master.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  };
  function tone(freq, dur, type = 'sine', vol = 0.12, to = null, delay = 0) {
    const a = ctx(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur);
  }
  function noise(dur, vol, freq, delay = 0) {
    const a = ctx(), n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f).connect(g).connect(master); s.start(a.currentTime + delay);
  }
  const fx = {
    chop: () => { noise(0.07, 0.5, 900); tone(160, 0.08, 'square', 0.08, 70); },
    cut: () => noise(0.09, 0.22, 2600),
    scrape: () => noise(0.06, 0.16, 4200),
    splash: () => noise(0.35, 0.4, 700),
    bite: () => { tone(880, 0.09, 'square', 0.1); tone(1320, 0.12, 'square', 0.1, null, 0.09); },
    sizzle: () => noise(0.7, 0.18, 5200),
    coin: () => { tone(987, 0.08, 'triangle', 0.14); tone(1318, 0.18, 'triangle', 0.14, null, 0.07); },
    bell: () => tone(1568, 0.5, 'sine', 0.1),
    fanfare: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i < 3 ? 0.14 : 0.45, 'triangle', 0.13, null, i * 0.11)),
    good: () => { tone(523, 0.1, 'triangle'); tone(659, 0.1, 'triangle', 0.12, null, 0.09); tone(784, 0.2, 'triangle', 0.12, null, 0.18); },
    bad: () => tone(220, 0.3, 'sawtooth', 0.07, 110),
    thunk: () => { noise(0.08, 0.4, 300); tone(110, 0.1, 'sine', 0.2, 60); }
  };
  return {
    play(name) { if (!volume || !fx[name]) return; try { fx[name](); } catch { } },
    get volume() { return volume; },
    get graph() { ctx(); return { ac, out: master }; },   // for the music and surroundings, which sit under the same volume
    set volume(v) { volume = Math.max(0, Math.min(1, Number(v) || 0)); localStorage.setItem('f2t.volume', volume); if (master) master.gain.value = gain(); }
  };
})();
