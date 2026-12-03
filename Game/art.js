// こもれび砦 — 盤面とメニューで共有するドット絵
const ShiroArt = (() => {
  const ink = '#303149';
  const cream = '#fff5d6';
  const gold = '#ffcc62';
  const skin = '#ffceac';
  const blush = '#ec8b96';
  const ice = '#b5f6ff';
  const sprites = {
    prince: [
      '      k   k   k     ',
      '     kyk kyk kyk    ',
      '     kyYkyYkyYk     ',
      '     kyyyyyyyYk     ',
      '     kYYbybyYYk     ',
      '    kkGGGGGGGGkk    ',
      '   kGGgggggGGGGk    ',
      '   kGgssGgssgGGGk   ',
      '  kGGgssssGssGGGgk  ',
      '  kGgskssskssgGGGk  ',
      '  kggspssspssGGGk   ',
      '   kGssssbssgGGk    ',
      '    kkssssskkkk     ',
      '    kwwwwwwYkk      ',
      '   kRwWywwWRRrk     ',
      '  kRRrkwwWkRRRRk    ',
      ' kRRRktTwwkRRRRrk   ',
      ' kRRRktTTtkRRrrRk   ',
      ' kRRkkkTTTkkRrrRk   ',
      ' kRk kbYYbk kRRk    ',
      '  kk kbbkbk  kkk    ',
      '    kbbbkbYk        ',
      '    kkkk kkk        ',
    ],
    gate: [
      '  kk  kk  kk ',
      ' kLLkkLLkkLLk',
      ' kBBBBBBBBBBk',
      ' kLgkkkkgLLBk',
      ' kLgkbbkgLLBk',
      ' kLgkbbkgLLBk',
      ' kLgkbYkgLLBk',
      ' kLgkbbkgLLBk',
      ' kLgkbbkgLLBk',
      ' kkkkkkkkkkkk',
    ],
    longbow: [
      '  kk   kk    ', '  kwkkkwk  k ', ' kwLLLLwwk  b', ' kLwkLkwLk  b',
      ' kLLYgYLLk  b', '  kLYYYLk  kb', '   kgggk  kb ', '  kBgggk kb  ',
      '  kBBgBk  kb ', '   kkkk    kb', '    k k  kb  ',
    ],
    warden: [
      '      kk     ', '  kkkkGgkk   ', ' kGLLLGgGgk  ', 'kGLGGGGgggk  ',
      ' kggkYkggk   ', '  kbyYbyk    ', ' kbbYbYbbk   ', ' kbbYkYbbk   ',
      '  kYbbYbk    ', '  kbbkbbk    ', '  kk   kk    ',
    ],
    pointer: [
      '  kk        ',
      ' kwwk       ',
      ' kwwk       ',
      ' kwwk       ',
      ' kwwkkkk    ',
      ' kwwkwwkk   ',
      ' kwwwwwwwk  ',
      'kwwwwwwwwk  ',
      'kwwwwwwwwk  ',
      ' kwwwwwwk   ',
      ' kwwwwwwk   ',
      '  kwwwwk    ',
      '  kwwwwk    ',
      '  kkkkkk    ',
    ],
    archer: [
      '    kk       ',
      '   kLgk      ',
      '  kLLggk     ',
      ' kggggggk    ',
      '  kssssk  bk ',
      '  kkskpk   kb',
      '  kssssk   kb',
      '   kggkkss kb',
      '  kgLggk   kb',
      '  kggggk  bk ',
      '   k  k      ',
    ],
    sword: [
      '      k      ',
      '     krk    k',
      '   kkkk    kw',
      '  kwLLLk  kwk',
      '  kwLLLk kwk ',
      '  kLkkLkkwk  ',
      '  ksssskbk   ',
      ' kBrgrrk     ',
      'kBLBrrrk     ',
      'kBgBrrrk     ',
      ' kBk kkk     ',
    ],
    cannon: [
      '    kkk   k  ',
      '   kgggk kLk ',
      '  kgggggkkLbk',
      '  kgwkwgkbbk ',
      '  kswpskkb   ',
      '   kwwkLk    ',
      '  kgBLggkb   ',
      '  kbkgBkkb   ',
      ' kbbkBkkkbk  ',
      'kbbbbbbgkbbk ',
      'kkkkkkkkkkkk ',
    ],
    acorn: [
      '   gg  ',
      '   k   ',
      ' kbbbk ',
      'kbbbBbk',
      ' kLLgk ',
      ' kLgBk ',
      '  kkk  ',
    ],
    frost: [
      '      k      ',
      '     kLk     ',
      '    kwLBk    ',
      '   kwLLBBk   ',
      '   kLLBBgk   ',
      '    kBBgk    ',
      '     kgk     ',
      '   kkkgkkk   ',
      '  kLgLgLLBk  ',
      '  kBBBBBBgk  ',
      '   kkkkkkk   ',
    ],
    slime: [
      '    kkkkk    ',
      '  kkLLLLgkk  ',
      ' kLwLLLggggk ',
      ' kLLgggggggk ',
      'kgggkggkggggk',
      'kggppgkppgggk',
      'kggggggggggBk',
      ' kkkkkkkkkkk ',
    ],
    goblin: [
      '     kkk     ',
      '    kLggk    ',
      'kk kLLLLgk kk',
      'kgkkgkgkgkkgk',
      ' kgggsgsgggk ',
      '  kgggkgggk  ',
      '   kBBBBBk   ',
      '   kBBgBBk   ',
      '   kk  kk    ',
    ],
    knight: [
      '     kkk     ',
      '   kkwLLkk   ',
      '  kwLLLLBgk  ',
      '  kLkLkLBgk  ',
      '   kssssgk   ',
      ' kkkkBBBk    ',
      'kBgBBkBBBk   ',
      'kgggBkBBBk   ',
      ' kBBk  kk    ',
      '  kk         ',
    ],
    bat: [
      'k   k   k   k',
      'gk  kg kg  kg',
      'gBk kkkk  kBg',
      'kBBkgBBgkkBBk',
      ' kBkwBwkBBk  ',
      '  kkkgkkBkk  ',
      '     k  kk   ',
    ],
    ogre: [
      '  w        w  ',
      '  ww      ww  ',
      '  kLkkkkkkLk  ',
      '  kLLLLggggk  ',
      ' kkLkLgkgggkk ',
      'kgkLwLLwgggkgk',
      'kgkppkgkppgkgk',
      ' kkggggggggkk ',
      '  kBBBggBBBk  ',
      '  kBBBBBBBBk  ',
      '  kkk   kkk   ',
    ],
    thief: [
      '    kkkkkkk  ',
      '   kgggLLgk  ',
      'kkkggggggggk ',
      'kbkkwkkwkggk ',
      'kbgkssssskk  ',
      'kbbkBggBBk   ',
      ' kkBgBBkk    ',
      '   kk kk     ',
    ],
    hare: [
      '    kk kk    ',
      '    kw kw    ',
      '    kw kw   k',
      '   kwwwwk  kL',
      '  kwkwwkwkkLk',
      '  kwppwpwkLk ',
      '   kwwwwkkk  ',
      '   kgLgk bk  ',
      '  kgLLggkb   ',
      '  kggggkk    ',
      '   kk kk     ',
    ],
    cat: [
      '   k    k    ',
      '  kLk  kLk   ',
      '  kLLkkLLk bk',
      '  kLLggLLkb k',
      '  kkgwgkk  kb',
      '  kppwppk  kb',
      '   kwwwkkk kb',
      '  kBgBBk s bk',
      ' kBkBBgkk bk ',
      ' kB gBBBkk   ',
      '    kk kk    ',
    ],
    fox: [
      '   k    k    ',
      '  krk  krk  L',
      '  krrkkrrk LL',
      '  krrgggrk  L',
      '  kkgwgkk   b',
      '  kprwrpk   b',
      '   kwwwk   kb',
      ' kkkBBgkk  kb',
      'kwkBgBBBkskb ',
      'kwkrBBgkk    ',
      ' kk  kkk     ',
    ],
    lantern: [
      '     kkk     ',
      '    kLLLk    ',
      '   kLLLLLk   ',
      '  kBLLLLLBk  ',
      '  kBkwwkBBk  ',
      '   kwppwk kk ',
      '   kwwwwk kLk',
      '  kBgBBkksLLk',
      '  kBBgBBk kLk',
      '  kBBBBBk  k ',
      '   kk kk     ',
    ],
    beetle: [
      '  k   k      ',
      '   k k       ',
      '   kkkkkkk   ',
      '  kLggLgggk  ',
      ' kLLggkggBBk ',
      ' kLLkggkggBk ',
      'kBgpgppggBBk ',
      ' kBgggggBBk  ',
      ' kkk  kkk    ',
    ],
    wisp: [
      '     L       ',
      '   kLLL      ',
      '    kLkk     ',
      '   kLLggk    ',
      '  kLkgkggk   ',
      '  kgpgpggk   ',
      '   kgBBgk    ',
      '     k B     ',
    ],
    drake: [
      '      k k    ',
      '     krkrk   ',
      '     krrrgk  ',
      ' k   krkrgkk ',
      'kBk  krrggwk ',
      'kBBkkgggggk  ',
      ' kBgLggrrk   ',
      ' kBLggrrk    ',
      '  kkk kkk    ',
    ],
    ember: [
      '   w        w   ',
      '   ww      ww   ',
      '  kLkkkkkkkkLk  ',
      '  kLrrrggggrrk  ',
      ' kBgkrLrkrgrgBk ',
      ' kBrrwrrwrrgBBk ',
      'kkLrprkrrprgBBkk',
      'kBkrrwwwwrrkBBBk',
      ' kBkggggrgkBBBk ',
      '  kkrrrrrrkkBk  ',
      '  kggBBBBggkk   ',
      '  kkk    kkk    ',
    ],
    tree: [
      '      kk      ',
      '    kkLLkk    ',
      '   kLLLLggk   ',
      '  kLLwLLgggk  ',
      ' kLLLgLLgggBk ',
      ' kLLgggLgggBk ',
      'kLgLggggggBBk ',
      'kLLgggggggBBBk',
      ' kkggggggBBkk ',
      '   kkkbbkkk   ',
      '     kbbk     ',
      '     kbbk     ',
    ],
    rock: [
      '   kkkkk  ',
      '  kwLLLBk ',
      ' kwLLLLBBk',
      'kLLLLBBBgk',
      'kBBgBBBBgk',
      ' kkkkkkkk ',
    ],
    cave: [
      '    kkkkk    ',
      '  kkwLLLBkk  ',
      ' kwLLggLLBBk ',
      'kLLgkkkgLBBk ',
      'kLBk   kLBgk ',
      'kLBkr r kBgk ',
      'kBBk r  kBgk ',
      'kkkk    kkkk ',
    ],
  };
  const palettes = {
    longbow: { L: '#c5a676', g: '#b7845f', B: '#76546e', Y: '#f2c46c', b: '#8d5b51' },
    warden: { L: '#ceec8f', G: '#88b86e', g: '#518761', b: '#976d53', Y: '#d7ab67', y: '#f7d379' },
    prince: { y: '#ffe397', Y: '#b38652', G: '#694053', g: '#9b6156', W: '#d5b78d', b: '#ab735e', p: blush, r: '#aa6b91', R: '#765477', t: '#a4ccae', T: '#4c7e78' },
    gate: { L: '#cad2a0', g: '#889579', B: '#77798e', b: '#b78763', Y: '#f1c775' },
    archer: { L: '#a6ec76', g: '#399966', b: '#a76246', p: blush },
    sword: { L: '#a9c0dd', r: '#e65d77', B: '#477d80', g: gold, b: '#ac623e' },
    cannon: { L: '#e5ad68', B: '#4c8068', g: '#85b66b', b: '#a06844', p: blush },
    acorn: { L: '#f2c27d', B: '#9c6250', b: '#855541', g: '#7ba66b' },
    frost: { L: ice, B: '#49a7d9', g: '#32769f', w: '#f0ffff' },
    slime: { L: '#b7ef84', g: '#76cc75', B: '#4b9b6a', p: blush },
    goblin: { L: '#ffcf74', g: '#eca256', B: '#a26468' },
    knight: { L: '#a8b6d0', B: '#5a6da7', g: gold },
    bat: { B: '#9778ce', g: '#b9a2ef', w: gold },
    ogre: { L: '#ff9caa', g: '#d96384', B: '#914e81', p: '#ffa8ad' },
    thief: { L: '#ffe58e', g: '#edb153', B: '#876bb6', b: '#ab7755' },
    hare: { L: '#edc8ac', g: '#b76483', b: '#845947', p: blush, w: '#fff2dc' },
    cat: { L: '#ffcf8a', g: '#d58a53', B: '#577957', b: '#aa714d', p: blush },
    fox: { L: '#ffe884', g: '#ffbd93', r: '#e78273', B: '#a54d61', b: '#a67468', p: blush },
    lantern: { L: '#ffcc62', g: '#df8d52', B: '#4d557b', p: blush },
    beetle: { L: '#a9c864', g: '#729658', B: '#446655', p: '#eeb178' },
    wisp: { L: '#ffeda1', g: '#ffc365', B: '#e37d61', p: '#e78182' },
    drake: { L: '#ffe192', g: '#b879ad', r: '#da99ae', B: '#805684' },
    ember: { L: '#ffcd77', g: '#c05e57', r: '#e47e59', B: '#8a516d', p: blush },
    cave: { L: '#a5a1bb', B: '#7a7697', g: '#615f7f', r: '#cdb3ff' },
  };

  const glyphs = {
    coin: ['  kkk  ', ' kyyyK ', ' kywyK ', 'kywyYKk', 'kywyYKk', ' kyyYK ', '  KKK  '],
    heart: [' kk kk ', 'krRkrRk', 'krwrRRk', 'krrrrrk', ' krrrk ', '  krk  ', '   k   '],
    scroll: [' kkkkk ', 'kYwwwwk', 'kYwkkwk', 'kYwwwwk', 'kYwkkwk', 'kYwwwwk', ' kkkkk '],
    horn: ['    wk ', '   wwk ', 'kkwwwk ', 'wYwwk r', 'kYwkk  ', ' kYk   ', ' kk    '],
    speed: ['k   k  ', 'kk  kk ', 'kwk kwk', 'kwwkkww', 'kwk kwk', 'kk  kk ', 'k   k  '],
    sound: ['   w   ', '  ww k ', ' www  k', 'wwwwk k', ' www  k', '  ww k ', '   w   '],
    phone: [' kk kk ', 'kggkggk', 'kgggggk', ' kgggk ', '  kggk ', '   kggk', '    kkk'],
    mute: ['   w  r', '  ww r ', ' wwwr  ', 'wwwr   ', ' wrr   ', ' rw    ', 'r  w   '],
    map: ['kk kkkk', 'kggkggk', 'kgYkgYk', 'kygygYk', 'kYgkgyk', 'kgYkgYk', 'kkkk kk'],
    book: [' kkkkkk', 'kYbbbbk', 'kYbwwbk', 'kYbwwbk', 'kYbbbbk', 'kYwwwwk', 'kkkkkk '],
    up: ['   k   ', '  kgk  ', ' kgggk ', 'kgggggk', ' kgggk ', '  kgk  ', '  kkk  '],
    play: ['kk     ', 'kwkk   ', 'kwwwkk ', 'kwwwwwk', 'kwwwkk ', 'kwkk   ', 'kk     '],
    upgrade: ['   y   ', '  yyy  ', ' yy yy ', 'y  y  y', '  yyy  ', ' yy yy ', 'y     y'],
    castle: ['k k k k', 'kwkwkwk', 'kwwwwwk', 'kwkwkwk', 'kwwkwwk', 'kwwkwwk', 'kkkkkkk'],
    next: ['  kk   ', '  kwk  ', '  kwwk ', '  kwwwk', '  kwwk ', '  kwk  ', '  kk   '],
    close: ['       ', ' k   k ', '  k k  ', '   k   ', '  k k  ', ' k   k ', '       '],
    check: ['      k', '     kg', '    kgk', 'k  kgk ', 'kgkgk  ', ' kkk   ', '  k    '],
    bag: ['  kkk  ', '  kYk  ', '  kkk  ', ' kyyYk ', 'kywyyYk', 'kyyyyYk', ' kkkkk '],
    shield: [' kkkkk ', 'kggwggk', 'kggwggk', 'kwwwwwk', ' kkwkk ', '  kgk  ', '   k   '],
    track: [' kk  kk', 'krkkkkr', 'krrrrrk', 'krrkrrk', ' kr rrk', '  kkkk ', '       '],
    star: ['   k   ','  kyk  ','kkyyykk','kyyyyyk',' kyyyk ',' kyk yk',' kk kk '],
    crown: ['k k k k','kYkykYk','kyyyyyk','kywyYYk',' kyyyK ',' kkkkk ','       '],
    gear: ['  kkk  ','kkgggkk','kggwggk',' kgkgk ','kggwggk','kkgggkk','  kkk  '],
    repair: [' kkkkk ','kkgggkk','kgggggk','kkkkk k',' kYk   ',' kYk   ',' kkk   '],
    back: ['   kk  ','  kwk  ',' kwwk  ','kwwwk  ',' kwwk  ','  kwk  ','   kk  '],
    flag: ['kkkkk  ', 'kyyykk ', 'kyyyykk', 'kyyykk ', 'kkkkk  ', 'kk     ', 'kk     '],
    select: ['kkk kkk', 'kw   wk', 'k     k', '   g   ', 'k     k', 'kw   wk', 'kkk kkk'],
    range: ['  kkk  ', ' kk kk ', 'kg   gk', 'k  w  k', 'kg   gk', ' kk kk ', '  kkk  '],
    path: ['  gkk  ', '  gk   ', '  gk   ', ' kkk   ', ' kg    ', ' kg    ', ' kkk   '],
    power: ['    kk ', '   kgk ', '  kgk  ', ' kgk   ', 'kgkk   ', ' kk k  ', '  kk   '],
    hour: [' kkkkk ', ' kwwkk ', '  kwk  ', '   k   ', '  kyk  ', ' kyyykk', ' kkkkk '],
    hill: ['   k   ', '  kgk  ', '  kggk ', ' kgggk ', 'kgwgggk', 'kgwgggk', 'kkkkkkk'],
    lock: ['  kkk  ', ' k   k ', ' kkkkk ', ' kyyyK ', ' kykyK ', ' kyyyK ', ' kkkkk '],
    pause: ['       ', ' kk kk ', ' kw kw ', ' kw kw ', ' kw kw ', ' kk kk ', '       '],
    chest: [' kkkkk ', 'kbbbbbk', 'kbbbbbk', 'kkkykkk', 'kbbYbbk', 'kbbbbbk', 'kkkkkkk'],
    film: ['kkkkkkk', 'kwkwwwk', 'kwkkwwk', 'kwkwkwk', 'kwkkwwk', 'kwkwwwk', 'kkkkkkk'],
    train: ['  kkk  ', ' kwwwk ', ' kkkkk ', '   k   ', 'kkkkkkk', 'kwwkwwk', 'kkkkkkk'],
  };
  const glyphColors = { k: '#39354d', w: '#fff2cc', g: '#92c492', K: '#8d5e46', b: '#b98364', r: '#d77a8a', R: '#a65367', y: '#f5cd73', Y: '#d39c51' };
  function drawIcon(ctx, name, left, top, size = 1) {
    const rows = glyphs[name];
    for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) {
      const color = glyphColors[rows[y][x]];
      if (color) box(ctx, left + x * size, top + y * size, size, size, color);
    }
  }
  function icons() {
    return Object.fromEntries(Object.keys(glyphs).map((name) => {
      const canvas = document.createElement('canvas');
      canvas.width = 7; canvas.height = 7;
      drawIcon(canvas.getContext('2d'), name, 0, 0);
      return [name, canvas.toDataURL()];
    }));
  }

  function box(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function sprite(c, name, cx, by, p, opt = {}) {
    const rows = sprites[name], w = Math.max(...rows.map((row) => row.length));
    const colors = { k: ink, w: cream, s: skin, ...palettes[name], ...opt.colors };
    if (opt.tint) for (const key of Object.keys(colors)) if (key !== 'k') colors[key] = opt.tint(colors[key]);
    const step = Math.max(1, p), rowHeight = step * (opt.height || 1);
    const left = Math.round(cx - w * step / 2), top = Math.round(by - rows.length * rowHeight);
    c.save();
    c.translate(left + (opt.flip ? w * step : 0), top);
    c.scale(opt.flip ? -step : step, rowHeight);
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const key = row[x], color = colors[key];
        if (!color) continue;
        const side = x < w / 2 ? -1 : 1;
        const edge = Math.abs(x - (w - 1) / 2) > w * 0.24;
        const flap = opt.flap && edge && y < rows.length - 2 ? (opt.flap === 1 ? -1 : 1) : 0;
        const stepY = opt.step && y === rows.length - 1 && side === opt.step ? -1 : 0;
        box(c, x, y + flap + stepY, 1, 1, color);
      }
    }
    c.restore();
  }

  const castleArt = Array.from({ length: 6 }, (_, map) => {
    const image = new Image();
    return {
      image,
      ready: new Promise(resolve => {
        image.onload = image.onerror = resolve;
        image.src = `stage-art/castles/${map}.webp`;
      }),
    };
  });
  function castleReady(map) { return castleArt[map].ready; }
  function castleHeight(size, map) {
    const image = castleArt[map].image;
    return image.naturalWidth ? size * image.naturalHeight / image.naturalWidth : size * 0.84;
  }
  function castle(c, cx, by, size, map, lv = 1, hurt = false, flutter = 0) {
    const building = castleArt[map], { image } = building;
    if (!image.naturalWidth) {
      castleFallback(c, cx, by, size, map, lv, hurt, flutter);
      return;
    }
    if (hurt && !building.hit) {
      const hit = document.createElement('canvas');
      hit.width = image.naturalWidth; hit.height = image.naturalHeight;
      const paint = hit.getContext('2d');
      paint.drawImage(image, 0, 0);
      paint.globalCompositeOperation = 'source-atop';
      box(paint, 0, 0, hit.width, hit.height, '#ff879466');
      building.hit = hit;
    }
    const width = Math.round(size), height = Math.round(castleHeight(size, map));
    c.save();
    c.imageSmoothingEnabled = false;
    c.drawImage(hurt ? building.hit : image, Math.round(cx - width / 2), Math.round(by - height), width, height);
    c.restore();
  }
  function castleFallback(c, cx, by, size, map, lv = 1, hurt = false, flutter = 0) {
    const p = size / 36;
    const roofs = [['#6da9e1','#4b73b3'], ['#f3a26d','#be665e'], ['#b5a3ed','#806cbe'], ['#94bd75','#486f50'], ['#e89a68','#9f454e'], ['#8e9beb','#535995']];
    const [roof, roofDark] = lv >= 6 ? ['#ffdc76', '#c78a4a'] : roofs[map % roofs.length];
    const stone = hurt ? '#ffc7c9' : '#f8e5c2';
    const shade = hurt ? '#df8fa5' : '#c9a38f';
    c.save();
    c.translate(Math.round(cx - size / 2), Math.round(by - (lv >= 5 ? 36 : 30) * p));
    c.scale(p, p);
    const rect = (x,y,w,h,col) => box(c,x,y,w,h,col);
    function tower(x, y, w, h) {
      rect(x, y, w, h, ink);
      rect(x + 1, y + 1, w - 2, h - 2, stone);
      rect(x + w - 3, y + 1, 2, h - 2, shade);
      const mx = x + Math.floor(w / 2);
      rect(mx - 1, y + 4, 2, 4, lv >= 4 ? '#e9a14e' : '#605b82');
      rect(x + 2, y + h - 4, 2, 1, shade);
      const peak = Math.ceil(w / 2);
      for (let i = 0; i < peak; i++) {
        rect(mx - i - 1, y - peak + i, i * 2 + 2, 1, ink);
        if (i > 0) {
          rect(mx - i, y - peak + i, i * 2, 1, roof);
          rect(mx + Math.floor(i / 2), y - peak + i, Math.ceil(i / 2), 1, roofDark);
        }
      }
      rect(x - 1, y - 1, w + 2, 1, ink);
    }
    const y = lv >= 5 ? 6 : 0;
    tower(3, 12 + y, 9, 13);
    tower(24, 12 + y, 9, 13);
    tower(12, lv >= 5 ? 11 : 12, 12, 16 + y);
    const flagY = lv >= 5 ? 0 : 1;
    rect(17, flagY, 1, 7 + (lv >= 5 ? 0 : 1), ink);
    rect(18, flagY, 5, 3, '#ed677f');
    rect(23, flagY + flutter, 2, 2, '#ed677f');
    if (lv >= 2) {
      tower(1, 19 + y, 8, 9);
      tower(27, 19 + y, 8, 9);
    }
    rect(2, 23 + y, 32, 6, ink);
    rect(3, 24 + y, 30, 4, stone);
    rect(3, 27 + y, 30, 1, shade);
    for (let i = 0; i < 6; i++) {
      const x = 3 + i * 5;
      rect(x, 21 + y, 3, 3, ink);
      rect(x + 1, 22 + y, 1, 3, stone);
    }
    rect(15, 24 + y, 6, 5, ink);
    rect(16, 23 + y, 4, 1, ink);
    rect(16, 25 + y, 4, 4, '#985f56');
    rect(19, 26 + y, 1, 1, gold);
    c.restore();
  }
  function rock(c, cx, by, width, depth, stone, left, back, variant, snowy) {
    const p = width / 18;
    const dark = '#566370', mid = '#6b7581', pale = snowy ? '#eff7ff' : '#c0c8c2';
    const y = Math.round(by + depth * 0.17);
    const x = Math.round(cx);
    // つながりは左と奥の境目だけ描き、同じ継ぎ目を二重に重ねない。
    if (left) {
      const start = x - width + 4 * p, w = width - 8 * p;
      box(c, start, y - 5 * p, w, 5 * p, ink);
      box(c, start, y - 5 * p, w, 3 * p, stone);
      box(c, start, y - 2 * p, w, p, dark);
      box(c, start + 2 * p, y - 5 * p, 4 * p, p, pale);
      box(c, x - 9 * p, y - 3 * p, 3 * p, p, mid);
    }
    if (back) {
      const start = y - depth - 2 * p, h = depth - 2 * p;
      box(c, x - 4 * p, start, 8 * p, h, ink);
      box(c, x - 3 * p, start, 6 * p, h, stone);
      box(c, x + 2 * p, start, p, h, dark);
      box(c, x - 2 * p, start + 3 * p, 4 * p, p, pale);
    }
    const shift = variant === 1 ? p : 0;
    sprite(c, 'rock', cx + shift, y, p * (variant === 2 ? 1.25 : 1.4), {
      flip: variant === 1,
      colors: { L: stone, B: dark, g: snowy ? '#c4d8e8' : '#77947b', w: pale },
    });
  }
  function story(c, page, t) {
    const night = page === 0, colors = {
      wall: night ? '#655574' : '#806087',
      beam: '#a77978', plinth: '#503c58', sky: night ? '#42547a' : '#e1ac9a',
      tree: night ? '#627478' : '#63876c', floor: '#a47c70',
    };
    box(c, 0, 0, 128, 80, colors.wall);
    box(c, 0, 4, 128, 3, colors.beam);
    for (let y = 13; y < 58; y += 9) {
      box(c, 0, y, 128, 1, '#543f63');
      for (let x = (y % 2) * 9; x < 128; x += 18) box(c, x, y, 1, 9, '#5d476d');
    }
    box(c, 0, 61, 128, 19, colors.floor);
    box(c, 0, 63, 128, 2, '#74546a');
    for (let x = 3; x < 128; x += 15) box(c, x, 67, 1, 13, '#795965');
    box(c, 49, 66, 62, 9, '#815676');
    box(c, 55, 68, 50, 5, '#b9808b');
    box(c, 81, 10, 37, 37, colors.plinth);
    box(c, 85, 13, 29, 29, colors.sky);
    box(c, 101, 17, 7, 7, '#ffe5a9');
    box(c, 103, 15, 4, 11, '#ffe5a9');
    if (night) {
      box(c, 105, 14, 5, 8, colors.sky);
      box(c, 91, 17, 2, 2, '#f5d7ae');
      box(c, 96, 25, 1, 1, '#fff2cd');
    }
    box(c, 86, 34, 29, 8, colors.tree);
    box(c, 91, 29, 6, 12, colors.tree);
    box(c, 107, 31, 5, 11, colors.tree);
    box(c, 98, 12, 2, 31, colors.plinth);
    box(c, 84, 25, 30, 2, colors.plinth);
    box(c, 80, 44, 40, 3, '#d1a588');
    box(c, 7, 39, 9, 23, '#604559');
    box(c, 7, 54, 42, 13, '#604559');
    box(c, 11, 49, 36, 11, '#c3a2a1');
    box(c, 13, 47, 11, 7, '#f4d9bd');
    box(c, 24, 52, 23, 10, '#7a9aa0');
    box(c, 24, 52, 23, 2, '#b4c8aa');
    box(c, 46, 52, 3, 16, '#50384d');
    if (page === 1) sprite(c, 'gate', 36, 69, 2.8);
    if (page === 2) {
      box(c, 20, 57, 24, 13, '#4c4154');
      box(c, 23, 53, 18, 5, '#a87559');
      box(c, 22, 59, 20, 8, '#a87559');
      box(c, 30, 56, 4, 8, gold);
      drawIcon(c, 'coin', 11, 43, 1);
      drawIcon(c, 'repair', 45, 48, 1);
    }
    const bob = Math.floor(t * 5) % 7 === 0 ? 1 : 0;
    box(c, 62, 68, 26, 4, '#88617c');
    sprite(c, 'prince', 74, 69 - bob, 1.6);
    if (page === 1) sprite(c, 'slime', 113, 67 - Math.round(Math.abs(Math.sin(t * 3)) * 3), 1.1);
    if (night && Math.floor(t * 2) % 2) box(c, 91, 20, 1, 1, '#fff4cc');
  }

  return { sprite, castle, castleHeight, castleReady, rock, icons, drawIcon, story, spriteHeight: (name) => sprites[name].length };
})();
