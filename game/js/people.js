'use strict';
// Everyone who walks: people and farm animals, as original pixel art with walking, working and idle animation.
// A person is 16 pixels wide and about 28 tall, every pixel placed by hand in the maps below, then coloured
// from that person's own palette. One person pixel = 3 world pixels; animals use the world's 2.
const People = (() => {
  const A = 2, P = 3, CW = 20, CH = 38, OX = 2, OY = 8;
  const { canvas, kit, outline, mix } = Pix;
  const snap = v => Math.round(v / A) * A;
  const lum = hex => { const n = parseInt(hex.slice(1), 16); return (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11; };

  // Letters in the maps: 1-5 hair (dark to shine) · k d s l skin · L lashes and brows · w I i eyes
  // a b c e f clothes · m n o what's under them · P p q r trousers · x y z boots · t g G belt
  // M mouth · B blush · R S neckerchief · u button · A C E apron, or a hat with its band H J · Q W glasses · T U V tray

  // ---- hair: [first row, map] per style, seen from the front, the back and the side ----------
  const HAIR = {
    down: {
      short: [0, [
        '......2332......',
        '....23455432....',
        '...2455443332...',
        '..234443354322..',
        '..233323433322..',
        '..22.32.223.22..',
        '..21........12..',
        '..21........12..',
        '...1........1...']],
      ponytail: [-2, [
        '......2442......',
        '.....245432.....',
        '......1RR1......',
        '...2345543322...',
        '..234554443322..',
        '..245443354432..',
        '..233.2233.3322.',
        '..23........332.',
        '..23........32..',
        '..22........22..',
        '..23........32..',
        '...2........2...']],
      long: [0, [
        '.....234432.....',
        '...2345554332...',
        '..234554443432..',
        '..245443354432..',
        '..23332.233322..',
        '.233.2....2.332.',
        '.232........232.',
        '.242........232.',
        '.252........242.',
        '.242........232.',
        '.232........222.',
        '.2342......2322.',
        '.2232......2221.',
        '.1221......1221.',
        '..11........11..']],
      spiky: [-1, [
        '...4....5..3....',
        '..243.245.2442..',
        '..2443455434432.',
        '...245544353432.',
        '..234443343332..',
        '..2333234333222.',
        '..22.3..23..22..',
        '..21........12..',
        '..2..........2..']]
    },
    up: {
      short: [0, [
        '......2332......',
        '....23455432....',
        '...2455443332...',
        '..234554443322..',
        '..234443454322..',
        '..233343343222..',
        '..233233233222..',
        '..223232232322..',
        '..222322323221..',
        '...2222232221...',
        '....12212221....']],
      long: [0, [
        '......2332......',
        '....23455432....',
        '...2455443332...',
        '..234554443322..',
        '..245443454432..',
        '..245343344432..',
        '..234332343322..',
        '..234332343322..',
        '..233323433222..',
        '..233323343222..',
        '..223233233222..',
        '..233322323322..',
        '..223232232221..',
        '..222322322221..',
        '...2222222221...',
        '....11212111....']],
      ponytail: [-2, [
        '......2442......',
        '.....245432.....',
        '......1RR1......',
        '...2345543322...',
        '..234554443322..',
        '..234443454322..',
        '..233343343222..',
        '..233233233222..',
        '..223232232322..',
        '..2223RRR23221..',
        '...222454322....',
        '....12354321....',
        '......3543......',
        '......3432......',
        '......2432......',
        '.......332......',
        '.......22.......']],
      spiky: [-1, [
        '...4....5..3....',
        '..243.245.2442..',
        '..2443455434432.',
        '..245544453432..',
        '..234443454322..',
        '..233343343222..',
        '..233233233222..',
        '..223232232322..',
        '..222322323221..',
        '...2222232221...',
        '....12212221....']]
    },
    side: {
      short: [0, [
        '......2332......',
        '....23455432....',
        '...2455443332...',
        '..234443354432..',
        '..2334333233432.',
        '..2333222.32.32.',
        '..23332.........',
        '..2332..........',
        '..222...........',
        '...1............']],
      ponytail: [-2, [
        '.....2442.......',
        '....245432......',
        '.....1RR1.......',
        '...2345543322...',
        '..234554443322..',
        '..245443354432..',
        '..2334332233432.',
        '..233322..32.32.',
        '..2332..........',
        '.R2322..........',
        '.3453...........',
        '.3543...........',
        '.2432...........',
        '..332...........',
        '..22............']],
      long: [0, [
        '......2332......',
        '....23455432....',
        '...2455443332...',
        '..234443354432..',
        '..2334333233432.',
        '..2333222.32.32.',
        '.233332.........',
        '.245332.........',
        '.254332.........',
        '.234232.........',
        '.233232.........',
        '.23323..........',
        '.22322..........',
        '.12221..........',
        '..111...........']],
      spiky: [-1, [
        '...4...5..3.....',
        '..243.245.43....',
        '..24434554342...',
        '..245443354432..',
        '..2334333233432.',
        '..2333222.32.32.',
        '..23332.........',
        '..2332..........',
        '..222...........']]
    }
  };

  // ---- faces, from row 5 ----------------------------------------------------------------------
  const FACE = {
    down: [
      '....ssssssss....',
      '...sLLssssLLs...',
      '...dwIssssIwd...',
      '...dwilsssiwd...',
      '....BsslddsB....',
      '....sssMMsss....',
      '.....dssssd.....',
      '......kddk......'],
    blink: [
      '....ssssssss....',
      '...sssssssssd...',
      '...dssssssssd...',
      '...dLLlsssLLd...',
      '....BsslddsB....',
      '....sssMMsss....',
      '.....dssssd.....',
      '......kddk......'],
    side: [
      '......ssssss....',
      '......sssLLss...',
      '.....sdsswIss...',
      '.....dkssswis...',
      '......dsssBssk..',
      '......ssssMMs...',
      '.......dssssd...',
      '.......kddk.....'],
    sideBlink: [
      '......ssssss....',
      '......sssssss...',
      '.....sdsssssss..',
      '.....dksssLLs...',
      '......dsssBssk..',
      '......ssssMMs...',
      '.......dssssd...',
      '.......kddk.....']
  };

  // ---- bodies, from row 12 -------------------------------------------------------------------
  const TORSO = {
    front: [
      '....bccccccb....',
      '...beeccccccb...',
      '...beccccccbb...',
      '....eccccccb....',
      '....eccccccb....',
      '....ecccccbb....',
      '....bbbbbbba....'],
    side: [
      '......bccb......',
      '.....beccccb....',
      '.....ecccccb....',
      '.....eccccbb....',
      '.....ecccccb....',
      '.....ecccbbb....',
      '.....bbbbbba....']
  };
  // what makes each outfit itself, laid over the body
  const WEAR = {
    shirt: {
      down: [
        '.....ffssff.....',
        '......f..f......',
        '.......u........',
        '..........bb....',
        '.......u........',
        '................',
        '....ttttgGtt....'],
      side: ['........ff......', '..........f.....', '..........u.....', '................', '..........u.....', '................', '.....ttttgt.....'],
      up: ['......ffff......', '................', '................', '................', '................', '................', '....tttttttt....']
    },
    jacket: {
      down: [
        '.....fGmmGf.....',
        '.....fGnnGe.....',
        '.....aonnma.....',
        '.....aonnma.....',
        '.....aonnma.....',
        '....baonnmab....',
        '....bbtgGtab....'],
      side: ['.........Gm.....', '.........fGn....', '..........an....', '..........a.....', '..........a.....', '..........a.....', '..........at....'],
      up: ['......ffff......', '................', '.......bb.......', '.......bb.......', '.......bb.......', '.......bb.......', '................']
    },
    chefcoat: {
      down: [
        '.....ffRRff.....',
        '......fRSf......',
        '......uRSu......',
        '.........b......',
        '......u..u......',
        '.........b......',
        '....tttggttt....'],
      side: ['........fRR.....', '..........RS....', '..........S.u...', '................', '..........u.....', '................', '.....ttttgt.....'],
      up: ['.....ffffff.....', '................', '.......bb.......', '.......bb.......', '.......bb.......', '.......bb.......', '....tttttttt....']
    },
    sweater: {
      down: [
        '......ssss......',
        '.....bbbbbb.....',
        '....onononon....',
        '....nnnnnnnm....',
        '....momomomm....',
        '................',
        '....cbcbcbcb....'],
      side: ['................', '................', '.....ononono....', '.....nnnnnnm....', '.....momomom....', '................', '.....cbcbcba....'],
      up: ['................', '................', '....onononon....', '....nnnnnnnm....', '....momomomm....', '................', '....cbcbcbcb....']
    },
    overalls: {
      down: [
        '.....qssssq.....',
        '.....q....q.....',
        '.....G....G.....',
        '.....qrrrrp.....',
        '.....qqqqqp.....',
        '....qqqppqqp....',
        '....qqqqqqqp....'],
      side: ['................', '.........q......', '.........qG.....', '.........qrq....', '.....qqqqqqq....', '.....qqqqqqp....', '.....qqqqqqp....'],
      up: ['.....q....q.....', '......q..q......', '.......qq.......', '......q..q......', '.....qqqqqq.....', '....qqqqqqqp....', '....qqqqqqqp....']
    }
  };
  const APRON = {
    down: [
      '.....A....A.....', '.....A....A.....', '.....ECCCCA.....', '.....ECCCCA.....', '.....ECCCCA.....', '.....ECCCCA.....',
      '....AAAAAAAA....', '....ECCCCCCA....', '....ECAAAACA....', '....ECCCCCCA....', '....ECCCCCCA....', '....AAAAAAAA....'],
    side: [
      '................', '................', '..........CA....', '..........CA....', '..........CA....', '..........CA....',
      '.....AAAAAECA...', '.........ECCA...', '.........ECCA...', '.........ECCA...', '.........ECCA...', '.........AAAA...'],
    up: [
      '.....A....A.....', '......A..A......', '.......AA.......', '......A..A......', '.....A....A.....', '................',
      '....AAAAAAAA....', '......EAAC......', '......C..C......']
  };
  const DRESS = {
    down: [
      '....bcsssscb....',
      '...feccssccea...',
      '...feccccccba...',
      '.....eccccb.....',
      '.....eccccb.....',
      '.....bccccb.....',
      '.....mnGgnm.....',
      '....ecccbccb....',
      '...fecbcccbcb...',
      '...ecbccecbcb...',
      '..fecbccecbccb..',
      '..ecbccfecbccb..',
      '..ecbccecbccab..',
      '..abbabbbabbaa..'],
    up: [
      '....bccsscccb...',
      '...feccccccea...',
      '...feccccccba...',
      '.....eccccb.....',
      '.....eccccb.....',
      '.....bccccb.....',
      '.....mnoonm.....',
      '....ecmcbmcb....',
      '...fecbcccbcb...',
      '...ecbccecbcb...',
      '..fecbccecbccb..',
      '..ecbccfecbccb..',
      '..ecbccecbccab..',
      '..abbabbbabbaa..'],
    side: [
      '......bssb......',
      '.....feccccb....',
      '.....eccccbb....',
      '......ecccb.....',
      '......ecccb.....',
      '......bcccb.....',
      '......mnnGm.....',
      '.....ecbccb.....',
      '.....ecbcccb....',
      '....fecbccbcb...',
      '....ecbccecbb...',
      '...fecbccecbcb..',
      '...ecbccecbccb..',
      '...abbabbabbaa..']
  };

  // ---- arms ------------------------------------------------------------------------------------
  const ARM = {
    long: ['.ec', 'eec', 'eca', 'eca', 'cba', 'lsk', 'sd.'],
    short: ['.ec', 'eec', 'bba', 'lsk', 'lsk', 'lsd', 'sd.'],
    puff: ['fec', 'eec', 'ecb', 'lsk', 'lsk', 'lsk', 'sd.'],
    sideLong: ['beca', 'aeca', 'aeca', 'aeca', 'acba', '.lsk', '.sd.'],
    sideShort: ['beca', 'aeca', 'abba', '.lsk', '.lsk', '.lsd', '.sd.']
  };
  // [x, y, map] for the poses where an arm leaves its side
  const POSE = {
    raise: [12, 8, ['.ls', '.sd', '.cb', '.cb', 'ecb', 'ec.', 'cb.']],
    strike: [10, 14, ['..ec', '..ec', '..cb', '.ecb', 'lsb.', 'sd..']],
    sip: [2, 10, ['....ls', '...esd', '..ecb.', '.ecb..', 'ecb...', 'cb....']],
    sideRaise: [8, 9, ['....ls', '....sd', '...ecb', '..ecb.', '.ecb..', 'eca...', 'ca....']],
    sideReach: [7, 14, ['aeeccls', 'abbbbsd']],
    sideSip: [7, 10, ['....ls', '....sd', '...ec.', '..ec..', '.ecb..', 'aecb..', 'acc...']],
    holdL: [2, 13, ['ec..', 'eec.', '.eca', '.cca', '..ls', '..sd']],
    holdR: [10, 13, ['..ce', '.cee', 'acb.', 'acb.', 'sl..', 'ds..']]
  };
  const TRAY = { down: [2, 17, ['TTTTTTTTTTTT', 'UUUUUUUUUUUU', '.VVVVVVVVVV.']], side: [11, 14, ['TTTTT', 'UUUUU', '.VVV.']] };

  // ---- legs, from row 18 (the first row hides under the body) ------------------------------------
  const LEG = {
    left: ['.rqqq', '.rqqq', '.rqqq', '.rqqP', '.rqp.', '.rqp.', '.qqp.'],
    right: ['qqqp.', 'qqqp.', 'qqqp.', 'Pqqp.', '.rqp.', '.rqp.', '.qqp.'],
    bootL: ['zyyx.', 'yyyx.', 'xxxx.'],
    bootR: ['.zyyx', '.yyyx', '.xxxx'],
    side: ['rqqp', 'rqqp', 'rqqp', 'rqqp', 'rqqp', 'rqqp', 'qqqp'],
    bootSide: ['zyyy.', 'yyyyz', 'xxxxx'],
    shoe: ['yy', 'xx']
  };

  // ---- hats and extras ---------------------------------------------------------------------------
  const HAT = {
    chef: [-5, { A: '#a9a6c0', C: '#dcdae8', E: '#fdfcf6' }, ['.....EEEEEC.....', '...EEEEEEEECC...', '...EEECEEECCA...', '....EECEECCA....', '....ECECECCA....', '....EEEEECCA....', '....AAAAAAAA....']],
    straw: [-2, { A: '#9a6a1c', C: '#e8bc48', E: '#fce47c', H: '#c8382c' }, ['.....CCCCCC.....', '....CEEECCCA....', '....EECCCCCA....', '....HHHHHHHH....', '.EEECCCCCCCCCAA.', '..AAAAAAAAAAAA..']],
    cap: [-1, { A: '#8a1c5c', C: '#e8409c', E: '#ff8acc', H: '#fff2f8' }, ['.......AA.......', '.....CEECCC.....', '....EEECCCCA....', '...EECCCCCCCA...', '...CCCHHHHCCA...', '..AAAAAAAAAAAA..']],
    beret: [-1, { A: '#6a1420', C: '#c02c30', E: '#f0605c', H: '#5a1018' }, ['.......AA.......', '.....CCCCCCC....', '...CEEECCCCCCA..', '..CEECCCCCCCCA..', '...HHHHHHHHHH...']],
    cowboy: [-3, { A: '#5a2c10', C: '#a86428', E: '#d8964c', H: '#4a200c' }, ['.....CC..CC.....', '....EECCCCCA....', '....EECCCCCA....', '....ECCCCCCA....', '....HHHHHGHH....', 'EECCCCCCCCCCCCAA', '.AAAAAAAAAAAAAA.']],
    tophat: [-7, { A: '#14101c', C: '#2e2a3c', E: '#5c5878', H: '#c8302c' }, ['....CCCCCCCC....', '....ECCCCCCA....', '....ECCCCCCA....', '....ECCCCCCA....', '....ECCCCCCA....', '....HHHHHHHH....', '....ECCCCCCA....', '..EECCCCCCCCAA..']],
    crown: [-3, { A: '#a8700c', C: '#f4bc20', E: '#ffe870', H: '#d82038', J: '#3888e0' }, ['...E...EE...A...', '...EC.ECCA.CA...', '...ECCCCCCCCA...', '...CHCCJJCCHA...', '...AAAAAAAAAA...']],
    // for supporters
    goldtoque: [-5, { A: '#a8700c', C: '#f4bc20', E: '#ffe870', H: '#38c8f0', J: '#e8fcff' }, ['.....EEEEEC.....', '...EEEEEEEECC...', '...EEECEEECCA...', '....EECEECCA....', '....ECECECCA....', '....EEEJHCCA....', '....AAAHHAAA....']],
    halo: [-5, { A: '#e09a10', C: '#ffd83c', E: '#fff6a8' }, ['....CEEEEEEC....', '...CA......AC...', '....ACCCCCCA....']]
  };
  const EXTRA = {
    down: {
      glasses: [6, ['...FFFF..FFFF...', '...F..FFFF..F...', '...F..F..F..F...', '...FFFF..FFFF...']],
      shades: [7, ['...QQQQQQQQQQ...', '...QWQQ..QWQQ...', '....QQ....QQ....']],
      moustache: [10, ['......3223......', '.....2....2.....']]
    },
    side: {
      glasses: [6, ['.........FFFF...', '.....FFFFF..F...', '.........F..F...', '.........FFFF...']],
      shades: [7, ['......QQQQQQQ...', '.........QWQQ...', '..........QQ....']],
      moustache: [10, ['..........233...', '..........2.....']]
    }
  };

  // ---- putting one together ------------------------------------------------------------------
  const SKIP = '.';
  const FARTHER = { f: 'e', e: 'c', c: 'b', b: 'a', l: 's', s: 'd', d: 'k', r: 'q', q: 'p', p: 'P', z: 'y', y: 'x', T: 'U' };
  function paint(g, map, x, y, pal, o = {}) {
    for (let i = 0; i < map.length; i++) {
      const row = map[i], lean = o.lean ? Math.round(o.lean * i / Math.max(1, map.length - 1)) : 0;
      for (let j = 0; j < row.length; j++) {
        let ch = row[j]; if (ch === SKIP) continue;
        if (o.far) ch = FARTHER[ch] || ch;
        g.fillStyle = pal[ch] || '#ff00ff';
        g.fillRect(OX + x + (o.mirror ? row.length - 1 - j : j) + lean, OY + y + i, 1, 1);
      }
    }
  }
  // saturated, with shadows leaning to plum and lights to butter
  function tones(c) {
    if (lum(c) > 200) return ['#7a7294', '#c2bcd4', c, '#fffcee', '#ffffff'];
    return [mix(c, '#24041e', 0.6), mix(c, '#400630', 0.34), c, mix(c, '#ffd84a', 0.3), mix(c, '#fff0a0', 0.56)];
  }
  function palette(look) {
    const h = tones(look.hair), c = tones(look.shirt), n = tones(look.inner), q = tones(look.pants), y = tones(look.boots), a = tones(look.apron || '#f4efe2');
    // near-black hair still needs its stripes
    if (lum(look.hair) < 70) { h[3] = mix(look.hair, '#8a80c0', 0.3); h[4] = mix(look.hair, '#b8b0e8', 0.5); }
    return {
      1: h[0], 2: h[1], 3: h[2], 4: h[3], 5: h[4],
      k: mix(look.skin, '#5a0c20', 0.48), d: mix(look.skin, '#b8243c', 0.22), s: look.skin, l: mix(look.skin, '#fff0b0', 0.4),
      L: mix(look.hair, '#12040e', 0.68), w: '#eaf4ff', I: mix(look.eyes, '#0c0420', 0.55), i: look.eyes,
      a: c[0], b: c[1], c: c[2], e: c[3], f: c[4], m: n[1], n: n[2], o: n[3], P: q[0], p: q[1], q: q[2], r: q[3], x: y[0], y: y[2], z: y[3],
      t: '#5c2a12', g: '#e89c14', G: '#ffe44c', M: mix(look.skin, '#80102c', 0.5), B: mix(look.skin, '#ff4870', 0.34),
      R: '#e03428', S: '#8c1022', u: lum(look.shirt) > 190 ? '#565c7c' : '#ffd84a', A: a[1], C: a[2], E: a[3], Q: '#241c30', F: '#6a5484', W: '#98e0ff', T: '#eef4ff', U: '#a8b2cc', V: '#646c88'
    };
  }
  // how the limbs sit in a given frame
  function pose(dir, anim, f) {
    const s = Math.sin(f / 8 * Math.PI * 2 + 0.4);
    const q = { bob: 0, lift: [0, 0], lean: [0, 0], swing: [0, 0], mode: anim, carry: anim === 'carry' || anim === 'carrywalk' };
    if (anim === 'walk' || anim === 'carrywalk') {
      q.bob = Math.abs(s) < 0.6 ? -1 : 0;
      if (dir === 'side') {
        const stride = Math.round(s * 3);
        q.lean = [-stride, stride]; q.swing = [stride, -stride];
        q.lift = [s < -0.8 ? 1 : 0, s > 0.8 ? 1 : 0];
      } else {
        q.lift = [s > 0.6 ? 2 : s > 0.2 ? 1 : 0, s < -0.6 ? 2 : s < -0.2 ? 1 : 0];
        q.swing = [s > 0.3 ? -1 : 0, s < -0.3 ? -1 : 0];
      }
    }
    return q;
  }

  const sprites = new Map();
  function sprite(dir, anim, f, look) {
    const key = [dir, anim, f, look.outfit, look.shirt, look.inner, look.pants, look.boots, look.skin, look.hair, look.eyes, look.hat, look.apron, look.style, look.extra, look.blink ? 1 : 0].join('|');
    let img = sprites.get(key);
    if (img) return img;
    img = canvas(CW, CH);
    const g = img.getContext('2d', { willReadFrequently: true }), pal = palette(look), q = pose(dir, anim, f);
    const dress = look.outfit === 'dress', side = dir === 'side', up = q.bob, breathe = (anim === 'idle' || anim === 'carry') && f ? 1 : 0;
    const style = HAIR[dir][look.style] ? look.style : 'short';
    const armMap = side ? (['jacket', 'chefcoat', 'sweater'].includes(look.outfit) ? ARM.sideLong : ARM.sideShort) : dress ? ARM.puff : ['jacket', 'chefcoat', 'sweater'].includes(look.outfit) ? ARM.long : ARM.short;
    const posed = (name, far) => { const [x, y, map] = POSE[name]; paint(g, map, x, y + up, pal, { far }); };
    const busy = q.mode === 'work0' ? 'raise' : q.mode === 'work1' ? 'strike' : q.mode === 'eat1' ? 'sip' : null;

    if (side) {
      // the arm and leg away from us, then the near leg
      if (!q.carry) paint(g, armMap, 8, 13 + up + breathe, pal, { far: true, lean: q.swing[1] });
      [1, 0].forEach(i => {
        const x = i ? 6 : 7, far = i === 1, lift = q.lift[i], dx = q.lean[i];
        if (dress) paint(g, LEG.shoe, x + 1 + dx, 26 - lift, pal, { far });
        else {
          const pants = LEG.side.slice(0, 7 - lift);
          paint(g, pants, x, 18, pal, { far, lean: dx });
          paint(g, LEG.bootSide, x + dx, 25 - lift, pal, { far });
        }
      });
    } else if (dress) {
      paint(g, LEG.shoe, 4, 26 - q.lift[0], pal); paint(g, LEG.shoe, 10, 26 - q.lift[1], pal);
    } else {
      paint(g, LEG.left.slice(0, 7 - q.lift[0]), 3, 18, pal); paint(g, LEG.bootL, 3, 25 - q.lift[0], pal);
      paint(g, LEG.right.slice(0, 7 - q.lift[1]), 8, 18, pal); paint(g, LEG.bootR, 8, 25 - q.lift[1], pal);
    }

    // body
    if (dress) paint(g, DRESS[dir], 0, 12 + up, pal);
    else {
      paint(g, side ? TORSO.side : TORSO.front, 0, 12 + up, pal);
      paint(g, (WEAR[look.outfit] || WEAR.shirt)[dir], 0, 12 + up, pal);
    }
    if (look.apron) paint(g, APRON[dir], 0, 12 + up, pal);

    // arms that hang in front of the body (front and back views)
    if (!side) {
      if (q.carry) {
        if (dir === 'down') { posed('holdL'); posed('holdR', true); const [x, y, map] = TRAY.down; paint(g, map, x, y + up, pal); paint(g, ['ls', 'sd'], 4, 19 + up, pal); paint(g, ['sd', 'dk'], 10, 19 + up, pal); }
        else { paint(g, armMap.slice(0, 5), 2, 13 + up, pal); paint(g, armMap.slice(0, 5), 11, 13 + up, pal, { mirror: true, far: true }); }
      } else {
        const out = dress ? 2 : 1;
        if (busy !== 'sip') paint(g, armMap, out, 13 + up + q.swing[0] + breathe, pal);
        if (busy !== 'raise' && busy !== 'strike') paint(g, armMap, 13 - out, 13 + up + q.swing[1] + breathe, pal, { mirror: true, far: true });
      }
    }

    // head
    if (dir !== 'up') paint(g, side ? (look.blink ? FACE.sideBlink : FACE.side) : look.blink ? FACE.blink : FACE.down, 0, 5 + up, pal);
    const [top, hair] = HAIR[dir][style];
    paint(g, hair, 0, top + up, pal);
    const extra = EXTRA[dir]?.[look.extra];
    if (extra) paint(g, extra[1], 0, extra[0] + up, pal);
    const hat = HAT[look.hat];
    if (hat) paint(g, hat[2], 0, hat[0] + up, { ...pal, ...hat[1] });

    // arms that reach past the face
    if (side) {
      if (q.carry) { posed('sideReach'); const [x, y, map] = TRAY.side; paint(g, map, x, y + up, pal); }
      else if (busy) posed(busy === 'raise' ? 'sideRaise' : busy === 'strike' ? 'sideReach' : 'sideSip');
      else paint(g, armMap, 6, 13 + up + breathe, pal, { lean: q.swing[0] });
    } else if (busy && !q.carry) posed(busy);

    outline(img, 0.74);
    sprites.set(key, img);
    return img;
  }

  // ---- putting a person in the world -----------------------------------------
  const HAIRS = ['#a0521c', '#4a3040', '#e8741c', '#f4bc34', '#c81c4c', '#7a5c94', '#8c3c1c'];
  const EYES = ['#2c64d8', '#149c74', '#a0601c', '#5c3c90', '#1c94b0'];
  const PANTS = ['#3c5098', '#7c1c6c', '#2c7428', '#7c5028', '#44486c'];
  const BOOTS = ['#8c4418', '#6c241c', '#44344c'];
  const INNER = ['#2c50c0', '#f4efe2', '#ec741c', '#24a07c', '#cc3c28'];

  function person(c, w, shirt, opts = {}) {
    const x = w.x * TILE, y = w.y * TILE, still = w.path === undefined;
    const moving = !still && (w.path.length > 0);
    const dir = w.dir || 'down', facing = dir === 'left' || dir === 'right' ? 'side' : dir;
    const seed = Math.abs(w.id ?? shirt.charCodeAt(2));
    const now = still ? 0 : performance.now() / 1000 + seed * 0.73 + (opts.apron ? 0.4 : 0);
    let anim = 'idle', f = Math.floor(now * 1.3) % 2;
    if (moving) { anim = opts.carry ? 'carrywalk' : 'walk'; f = Math.floor((w.step || 0) * 11) % 8; }
    else if (opts.carry) anim = 'carry';
    else if (opts.work) { anim = Math.floor(now * 6) % 2 ? 'work1' : 'work0'; f = 0; }
    else if (opts.eat) { anim = now % 1.6 < 0.7 ? 'eat1' : 'idle'; }
    const look = {
      shirt, skin: opts.skin || '#f8c090', hair: opts.hair || HAIRS[seed % HAIRS.length], eyes: opts.eyes || EYES[seed % EYES.length],
      pants: opts.pants || PANTS[seed % PANTS.length], boots: opts.boots || BOOTS[seed % BOOTS.length], inner: opts.inner || INNER[(seed + 2) % INNER.length],
      outfit: opts.outfit || 'shirt', hat: opts.hat || null, apron: typeof opts.apron === 'string' ? opts.apron : opts.apron ? '#f4efe2' : null,
      style: opts.style || 'short', extra: opts.extra, blink: !still && now % 3.7 < 0.14
    };
    const stride = f === 2 || f === 6;
    if (moving && stride && w.lastStep !== f) FX.dust(x - (dir === 'right' ? 6 : dir === 'left' ? -6 : 0), y + 14);
    w.lastStep = moving ? f : null;
    Art.shadow(c, x, y + 14, 36);
    const img = sprite(facing, anim, f, look), left = snap(x - (OX + 8) * P), top = snap(y + 16 - (OY + 28) * P);
    if (dir !== 'left') c.drawImage(img, left, top, CW * P, CH * P);
    else { c.save(); c.translate(left + CW * P, top); c.scale(-1, 1); c.drawImage(img, 0, 0, CW * P, CH * P); c.restore(); }
  }

  // your own chef, in whatever they have on
  function chef(c, w, look = S.look, opts = {}) {
    const pick = slot => STYLE[slot].items[look[slot]] || Object.values(STYLE[slot].items)[0];
    person(c, w, pick('shirt')[2], {
      skin: pick('skin')[2], hair: pick('hair')[2], hat: look.hat === 'none' ? null : look.hat, apron: pick('apron')[2], style: look.hairstyle, extra: look.extra,
      outfit: 'chefcoat', eyes: '#2c64d8', pants: '#3c4c94', boots: '#7a3818', ...opts
    });
  }

  // ---- animals ---------------------------------------------------------------
  const cache = new Map();
  const animal = (key, w, h, draw) => {
    let img = cache.get(key);
    if (!img) { img = canvas(w, h); draw(kit(img.getContext('2d', { willReadFrequently: true }))); outline(img); cache.set(key, img); }
    return img;
  };
  // frame: legs 0..3; pose: 0 head up, 1 pecking, 2 wings out
  const hen = (frame, mode) => animal(`hen${frame}${mode}`, 30, 27, k => {
    const p = k.p, step = [0, 2, 0, -2][frame];
    for (const [x, d] of [[11, step], [16, -step]]) { p(x + d / 2, 20, 2, 4, '#e8941f'); p(x + d, 24, 4, 1, '#e8941f'); p(x + d, 23, 1, 1, '#ffc04a'); }
    k.poly([[2, 5], [9, 11], [8, 17], [1, 10]], '#e6dccc'); k.poly([[1, 9], [8, 14], [7, 19], [2, 15]], '#fbf6ea'); p(3, 7, 1, 4, '#ffffff');
    k.ball(13, 16, 9, 6.6, '#fbf5e6', 0.14);
    const hx = mode === 1 ? 23 : 20, hy = mode === 1 ? 17 : 8;
    k.poly([[14, 12], [hx - 3, hy], [hx + 2, hy + 3], [20, 18]], '#fbf5e6');
    k.ball(hx, hy, 4.6, 4.6, '#fdf8ec', 0.1);
    p(hx - 2, hy - 6, 2, 3, '#e0402c'); p(hx, hy - 7, 2, 4, '#e0402c'); p(hx + 2, hy - 5, 2, 3, '#e0402c'); p(hx, hy - 7, 1, 1, '#ff8a70');
    p(hx + 1, hy - 1, 2, 2, '#2a1a20'); p(hx + 1, hy - 1, 1, 1, '#ffffff');
    k.poly([[hx + 4, hy], [hx + 8, hy + 2], [hx + 4, hy + 3]], '#f5a623'); p(hx + 4, hy + 4, 2, 3, '#d8382a');
    if (mode === 2) { k.poly([[9, 14], [18, 14], [13, 5], [8, 7]], '#f4ecda'); for (const x of [9, 12, 15]) p(x, 8 + (x % 3), 1, 5, '#cdbfa8'); }
    else { k.oval(12.5, 16.5, 5.6, 3.8, '#eadfca'); k.oval(12, 15.8, 4.8, 3, '#f8f1e0'); for (const x of [9, 12, 15]) p(x, 18, 2, 1, '#cdbfa8'); }
  });
  const chick = (frame, mode) => animal(`chick${frame}${mode}`, 20, 18, k => {
    const step = [0, 1, 0, -1][frame], p = k.p, down = mode === 1 ? 4 : 0;
    p(7 + step, 14, 1, 2, '#e8941f'); p(11 - step, 14, 1, 2, '#e8941f'); p(7 + step, 15, 2, 1, '#e8941f'); p(11 - step, 15, 2, 1, '#e8941f');
    k.ball(8.5, 11, 5.6, 4.4, '#ffe05a', 0.3); k.ball(12.5, 6.5 + down, 4, 3.8, '#ffe872', 0.3);
    p(13, 5 + down, 2, 2, '#2a1a20'); p(13, 5 + down, 1, 1, '#ffffff'); k.poly([[16, 7 + down], [19, 8 + down], [16, 9 + down]], '#f5a623');
    k.oval(7.5, mode === 2 ? 8 : 11.5, 2.8, 2, '#eec238'); p(12, 2 + down, 1, 1, '#ffe05a');
  });
  function chicken(c, x, y, grown, flip, t) {
    const mode = Math.sin(t * 1.7 + x * 0.05) > 0.72 ? (Math.floor(t * 7) % 2 ? 1 : 0) : Math.sin(t * 0.9 + y * 0.09) > 0.94 ? 2 : 0;
    const frame = mode === 1 ? 0 : Math.floor(t * 7 + x * 0.1) % 4;
    const img = grown ? hen(frame, mode) : chick(frame, mode), w = img.width * A, h = img.height * A;
    Art.shadow(c, x, y + 16, w * 0.62);
    c.save(); c.translate(snap(x), snap(y + 18)); if (flip < 0) c.scale(-1, 1); c.drawImage(img, -w / 2, -h, w, h); c.restore();
  }
  // frame: walking 0..3; tail 0..2; graze: head down
  const cowArt = (frame, tail, graze, calf) => animal(`cow${frame}${tail}${graze}${calf}`, calf ? 36 : 52, calf ? 30 : 40, k => {
    const p = k.p, s = calf ? 0.68 : 1, X = v => v * s + 0.5, Y = v => v * s + 0.5;
    const oval = (x, y, rx, ry, col) => k.oval(X(x), Y(y), rx * s, ry * s, col), ball = (x, y, rx, ry, col, rough = 0.1) => k.ball(X(x), Y(y), rx * s, ry * s, col, rough);
    const rect = (x, y, w, h, col) => p(X(x), Y(y), Math.max(1, w * s), Math.max(1, h * s), col), poly = (pts, col) => k.poly(pts.map(([x, y]) => [X(x), Y(y)]), col);
    const step = [0, 2, 0, -2][frame];
    const leg = (x, d, far) => { rect(x + d, 26, 4, 9, far ? '#c9c0b4' : '#f6f0e4'); rect(x + d, 34, 4, 3, '#4a342c'); rect(x + d, 34, 4, 1, '#7a5a4a'); };
    leg(12, -step, true); leg(30, step, true);
    const tx = [-2, 0, 2][tail];
    poly([[7, 15], [9, 17], [5 + tx, 28], [3 + tx, 27]], '#d8d0c4'); oval(4 + tx, 30, 2.4, 3.4, '#4a342c');
    ball(21, 21, 16, 10, '#f8f3e8');
    oval(14, 17, 6, 4.6, '#5c4238'); oval(12, 15.5, 4, 2.6, '#6c5044'); oval(26, 24, 5.4, 4.6, '#5c4238'); oval(29, 15, 3.4, 2.6, '#5c4238'); oval(18, 27, 2.6, 1.8, '#5c4238');
    oval(23, 31, 5, 3, '#f4a8a0'); for (const x of [21, 24, 26]) rect(x, 33, 2, 2, '#e0807c');
    leg(9, step, false); leg(33, -step, false);
    const hx = graze ? 42 : 40, hy = graze ? 29 : 13;
    poly([[31, 14], [hx - 3, hy - 5], [hx + 2, hy + 4], [33, 27]], '#f8f3e8');
    for (const d of [-6, 6]) { poly([[hx + d - 1, hy - 4], [hx + d + (d > 0 ? 6 : -5), hy - 6], [hx + d + 1, hy - 1]], '#5c4238'); rect(hx + d + (d > 0 ? 1 : -2), hy - 4, 2, 2, '#f4a8a0'); }
    poly([[hx - 5, hy - 6], [hx - 6, hy - 11], [hx - 2, hy - 7]], '#e8d6a0'); poly([[hx + 5, hy - 6], [hx + 6, hy - 11], [hx + 2, hy - 7]], '#e8d6a0');
    ball(hx, hy - 1, 7, 7.4, '#fbf7ee'); oval(hx - 4, hy - 3, 3, 3.4, '#5c4238');
    ball(hx + 1, hy + 4, 6.4, 4.2, '#f4b4ac', 0.08); rect(hx - 2, hy + 3, 2, 2, '#a85a58'); rect(hx + 3, hy + 3, 2, 2, '#a85a58'); rect(hx - 2, hy + 7, 6, 1, '#c87a74');
    for (const d of [-3, 3]) { rect(hx + d, hy - 3, 2, 3, '#241418'); rect(hx + d, hy - 3, 1, 1, '#ffffff'); }
    rect(hx - 2, hy - 9, 4, 3, '#5c4238');
  });
  function cow(c, x, y, grown, flip, t = 0) {
    const graze = Math.sin(t * 0.45 + y * 0.03 + x * 0.01) > 0.55 ? 1 : 0;
    const img = cowArt(graze ? 0 : Math.floor(t * 2.6 + x * 0.05) % 4, [0, 1, 2, 1][Math.floor(t * 2.2 + y * 0.1) % 4], graze, grown ? '' : 'calf');
    const w = img.width * A, h = img.height * A;
    Art.shadow(c, x, y + 24, w * 0.78);
    c.save(); c.translate(snap(x), snap(y + 28)); if (flip < 0) c.scale(-1, 1); c.drawImage(img, -w / 2, -h, w, h); c.restore();
  }

  // frame: walking 0..3; snout down when rooting
  const pigArt = (frame, root, small) => animal(`pig${frame}${root}${small}`, small ? 30 : 42, small ? 24 : 32, k => {
    const s = small ? 0.7 : 1, X = v => v * s + 0.5, Y = v => v * s + 0.5, p = k.p;
    const oval = (x, y, rx, ry, col) => k.oval(X(x), Y(y), rx * s, ry * s, col), ball = (x, y, rx, ry, col, rough = 0.08) => k.ball(X(x), Y(y), rx * s, ry * s, col, rough);
    const rect = (x, y, w, h, col) => p(X(x), Y(y), Math.max(1, w * s), Math.max(1, h * s), col), poly = (pts, col) => k.poly(pts.map(([x, y]) => [X(x), Y(y)]), col);
    const step = [0, 2, 0, -2][frame], leg = (x, d, col) => { rect(x + d, 22, 4, 7, col); rect(x + d, 28, 4, 2, '#7a3a44'); };
    leg(9, -step, '#d8808c'); leg(24, step, '#d8808c');
    k.line(X(5), Y(15), X(2), Y(12), '#e0848e', 2); k.line(X(2), Y(12), X(4), Y(10), '#e0848e', 2);
    ball(18, 17, 14, 10, '#f4a8b0'); oval(12, 14, 4, 3, '#f8bcc2'); oval(20, 23, 6, 3, '#e8929c');
    leg(6, step, '#f09ea8'); leg(27, -step, '#f09ea8');
    const hx = root ? 34 : 33, hy = root ? 22 : 13;
    ball(hx, hy, 7, 7, '#f6acb4');
    for (const d of [-4, 3]) { poly([[hx + d - 2, hy - 5], [hx + d + 1, hy - 11], [hx + d + 3, hy - 4]], '#e8929c'); rect(hx + d, hy - 8, 1, 3, '#c8606e'); }
    ball(hx + 4, hy + 2, 4, 3.4, '#f8bcc2', 0.04); rect(hx + 3, hy + 1, 1, 2, '#8a3a46'); rect(hx + 6, hy + 1, 1, 2, '#8a3a46');
    rect(hx - 2, hy - 2, 2, 2, '#241418'); rect(hx - 2, hy - 2, 1, 1, '#ffffff'); rect(hx - 4, hy + 2, 3, 2, '#f08a94');
  });
  function pig(c, x, y, grown, flip, t = 0) {
    const root = Math.sin(t * 0.6 + y * 0.05 + x * 0.02) > 0.5 ? 1 : 0;
    const img = pigArt(root ? 0 : Math.floor(t * 3 + x * 0.05) % 4, root, grown ? '' : 'small');
    const w = img.width * A, h = img.height * A;
    Art.shadow(c, x, y + 18, w * 0.72);
    c.save(); c.translate(snap(x), snap(y + 22)); if (flip < 0) c.scale(-1, 1); c.drawImage(img, -w / 2, -h, w, h); c.restore();
  }

  // frame: walking 0..3; head down to browse
  const goatArt = (frame, graze, kid) => animal(`goat${frame}${graze}${kid}`, kid ? 30 : 42, kid ? 30 : 40, k => {
    const s = kid ? 0.7 : 1, X = v => v * s + 0.5, Y = v => v * s + 0.5, p = k.p;
    const oval = (x, y, rx, ry, col) => k.oval(X(x), Y(y), rx * s, ry * s, col), ball = (x, y, rx, ry, col, rough = 0.12) => k.ball(X(x), Y(y), rx * s, ry * s, col, rough);
    const rect = (x, y, w, h, col) => p(X(x), Y(y), Math.max(1, w * s), Math.max(1, h * s), col), poly = (pts, col) => k.poly(pts.map(([x, y]) => [X(x), Y(y)]), col);
    const step = [0, 2, 0, -2][frame], leg = (x, d, col) => { rect(x + d, 27, 3, 9, col); rect(x + d, 35, 3, 3, '#4a3a30'); };
    leg(10, -step, '#c8c0b4'); leg(25, step, '#c8c0b4');
    poly([[6, 20], [2, 13], [6, 14], [10, 19]], '#e8e2d8');   // a tail that sticks up
    ball(18, 23, 13, 8.4, '#f2eee6');
    oval(13, 20, 5, 3.6, '#a8825c'); oval(23, 26, 4, 3, '#a8825c');
    leg(7, step, '#f2eee6'); leg(28, -step, '#f2eee6');
    const hx = graze ? 35 : 33, hy = graze ? 29 : 14;
    poly([[25, 20], [hx - 3, hy - 3], [hx + 2, hy + 3], [30, 28]], '#f2eee6');
    for (const d of [-1, 1]) poly([[hx + d * 2 - 1, hy - 4], [hx + d * 2 - 6, hy - 11], [hx + d * 2 - 2, hy - 10], [hx + d * 2 + 2, hy - 5]], d < 0 ? '#b8a478' : '#d8c494');   // swept-back horns
    poly([[hx - 4, hy - 3], [hx - 11, hy], [hx - 4, hy + 1]], '#d8cfc0');   // ear
    ball(hx, hy - 1, 5.6, 5.2, '#f6f2ea');
    ball(hx + 4, hy + 2, 4, 3.2, '#e8d8d0', 0.04); rect(hx + 6, hy + 1, 1, 1, '#6a3a40');
    poly([[hx + 1, hy + 4], [hx + 4, hy + 4], [hx + 2, hy + 9]], '#d8d0c0');   // beard
    rect(hx, hy - 3, 2, 2, '#241418'); rect(hx, hy - 3, 1, 1, '#ffffff'); rect(hx - 2, hy - 5, 4, 2, '#a8825c');
  });
  function goat(c, x, y, grown, flip, t = 0) {
    const graze = Math.sin(t * 0.55 + y * 0.04 + x * 0.01) > 0.5 ? 1 : 0;
    const img = goatArt(graze ? 0 : Math.floor(t * 3 + x * 0.05) % 4, graze, grown ? '' : 'kid');
    const w = img.width * A, h = img.height * A;
    Art.shadow(c, x, y + 20, w * 0.7);
    c.save(); c.translate(snap(x), snap(y + 24)); if (flip < 0) c.scale(-1, 1); c.drawImage(img, -w / 2, -h, w, h); c.restore();
  }

  return { person, chef, chicken, cow, pig, goat };
})();
