'use strict';
const arena = $('battle'),
  ctx = arena.getContext('2d', { alpha: false }),
  menuFX = $('twinkle'),
  fxctx = menuFX.getContext('2d');
let screenW = 1,
  screenH = 1,
  px = 1,
  backdrop = null,
  artStars = [],
  rocks = [],
  dust = [];
function resize() {
  redraw = true;
  const oldW = W,
    oldH = H;
  screenW = $('app').clientWidth || window.innerWidth;
  screenH = $('app').clientHeight || window.innerHeight;
  px = Math.min(2, window.devicePixelRatio || 1, 2600 / Math.max(screenW, screenH));
  for (const c of [arena, menuFX]) {
    c.width = Math.floor(screenW * px);
    c.height = Math.floor(screenH * px);
  }
  const a = screenW / screenH;
  // Keep a similar amount of space visible and give touch players room to steer.
  H = Math.min(1030, Math.max(touch ? 435 : 470, Math.round(Math.sqrt(550000 / a))));
  W = H * a;
  viewScale = screenH / H;
  if (run) {
    for (const o of [
      run.p,
      ...run.foes,
      ...run.items,
      ...run.bolts,
      ...run.bad,
      ...run.particles,
      ...run.texts,
      ...run.rings,
    ]) {
      o.x *= W / oldW;
      o.y *= H / oldH;
    }
    if (run.pod) {
      run.pod.x *= W / oldW;
      run.pod.y *= H / oldH;
    }
    if (page === 'fight' || $('app').dataset.page === 'play') prepareSky();
    input.mx *= W / oldW;
    input.my *= H / oldH;
  }
  const rr = randSeed(33);
  artStars = Array.from({ length: 105 }, () => ({
    x: rr(),
    y: rr(),
    w: rr() * 2 + 0.55,
    h: rr() * 7,
    f: 0.5 + rr() * 2,
  }));
}
function titleFX(t) {
  const c = fxctx;
  c.setTransform(px, 0, 0, px, 0, 0);
  c.clearRect(0, 0, screenW, screenH);
  const box = $('keyArt').getBoundingClientRect(),
    iw = box.width,
    ih = box.height,
    X = box.left,
    Y = box.top;
  const scale = Math.max(1, iw / 1510);
  for (const s of artStars) {
    const x = s.x * screenW,
      y = s.y * screenH;
    if (x > X + 0.49 * iw && y < Y + 0.86 * ih && y > Y + 0.14 * ih) continue;
    const q = Math.sin(s.h + t * s.f);
    c.globalAlpha = 0.09 + Math.pow(0.5 + q * 0.5, 3) * 0.65;
    c.fillStyle = s.h < 3 ? '#82a5ff' : '#fffcea';
    const d = Math.round(s.w * scale);
    c.fillRect(Math.round(x), Math.round(y), d, d);
    if (q > 0.91 && s.w > 1.9) {
      c.fillRect(x - d * 1.5, y, d * 4, d * 0.66);
      c.fillRect(x, y - d * 1.5, d * 0.66, d * 4);
    }
  }
  if (!save.reduced) {
    c.save();
    c.translate(X, Y);
    c.scale(iw / 1672, ih / 941);
    c.globalCompositeOperation = 'lighter';
    for (const [x, y] of [
      [987, 543],
      [1110, 573],
    ]) {
      c.globalAlpha = 0.13 + 0.07 * Math.sin(t * 20 + x);
      const glow = c.createRadialGradient(x, y, 2, x, y, 52);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.42, '#48fdff');
      glow.addColorStop(1, '#0033ee00');
      c.fillStyle = glow;
      c.fillRect(x - 52, y - 52, 104, 104);
      for (let i = 0; i < 22; i++) {
        const f = (t * (0.8 + (i % 4) * 0.13) + i * 0.31) % 1;
        c.globalAlpha = (1 - f) * 0.67;
        c.fillStyle = i % 2 ? '#58edff' : '#85c1ff';
        c.fillRect(x - f * 335 + ((i % 7) - 3) * 7, y + f * 227 + Math.sin(7 * i + x) * 18, 3 + (i % 4), 3);
      }
    }
    for (const [x, y, s] of [
      [1315, 782, 5],
      [1514, 714, 6],
      [1588, 661, 7],
      [1413, 239, 11],
      [1060, 357, 8],
      [1548, 70, 7],
    ]) {
      const k = Math.pow(0.5 + 0.5 * Math.cos(t * 2 + x), 6);
      c.fillStyle = y > 650 ? '#ff785a' : '#deebff';
      c.globalAlpha = k;
      c.fillRect(x - s, y - 1, s * 2, 2);
      c.fillRect(x - 1, y - s, 2, s * 2);
      c.fillRect(x - 2, y - 2, 4, 4);
    }
    c.restore();
    const f = t % 7;
    if (f < 1.08) {
      const x = screenW * (0.49 - f * 0.29),
        y = screenH * (-0.06 + f * 0.36);
      c.globalAlpha = Math.sin(f * 2.9) * 0.7;
      c.fillStyle = '#8abbff';
      for (let i = 0; i < 16; i++) {
        c.fillRect(x + i * 4, y - i * 3, 5, 2);
        c.globalAlpha *= 0.88;
      }
    }
  }
  c.globalAlpha = 1;
}
// Mirrored sprites. Each row runs outward from the ship's spine.
const patterns = {
  jet: [
    'o',
    'Y',
    'Yo',
    'Woo',
    'WWo',
    'Www',
    'Wlw',
    'Cllw',
    'BClw',
    'bCBww',
    'bCBwwo',
    'bCBwwWo',
    'bCBwoWWo',
    'BCwwoWWwoo',
    'CllooWWwwwoo',
    'WllBBwlWwwWWo',
    'olbDbbllwWWwwr',
    'oWlbbBllwlDblo',
    'wlbDbblwb....r',
    'bblBBblb',
    '..cCCc',
    '..cWWc',
  ],
  scout: [
    'a',
    'P',
    'P....p',
    'hP...rp',
    'hPR..rp',
    'hPR.prp',
    'YhpphRp',
    'YYhhPRRp',
    'WhPRlPpr',
    'RrpDlPp',
    'rD..lPp',
    '....lp',
    '....p',
  ],
  gunner: [
    '.r',
    'rO...r',
    'Oor..Or',
    'Yor.rOo',
    'OoRrROor',
    'loROORrr',
    'RlYYYolr',
    'YYWhwLRo',
    'WWolLRo',
    'oRRlDbr',
    'RrrD.or',
    '..bb',
    '..rr',
  ],
  lancer: [
    'Y',
    'Yo',
    'Yo',
    'Woo',
    'oYo',
    'WYo',
    'oYor..o',
    'oYOr.oY',
    'RloxOOo',
    'YYlrrOr',
    'WolOOrr',
    'oOlrrr',
    'rLr.r',
    'l.rr',
    'r.r',
    'r',
  ],
  prism: [
    '..p',
    '..lh',
    '..lP.p',
    '..hP.lp',
    '..hPlPlp',
    '.lhPhhlp',
    'lhhhPlp',
    'wwllPlh',
    'WCCphhll',
    'WCClPhlp',
    'wwllPlh',
    'lhhhPlp',
    '.lhPhhlp',
    '..hPlPlp',
    '..hP.lp',
    '..lP.p',
    '..lh',
    '..p',
  ],
  shard: ['W', 'Wh', 'WhP', 'hPlp', 'Plp', 'pp'],
  tank: [
    '.....o',
    '..r.ror',
    '..R.Oor.or',
    'RRo.OOr.or',
    'loRrOrRRor',
    'lloOlrOOror',
    'bbllOorROor',
    'RorRlrblOr',
    'YORRrrbboR',
    'YYYolllwOrr',
    'YRoooOloOrr',
    'oRllOllrOr',
    'RRlrr.Orrr',
    'lblD..lr',
    '..or..r',
    '..r',
  ],
  boss: [
    '..l.......r',
    '..p.......Rr',
    '..ph......Or',
    '..ph.....rOor',
    '..Ph.....ROor..o',
    '..Plp...lPRrr.or',
    '..PhpllplPlRr.Oor',
    '..PhPPlPPhlpr.OoRr',
    '..PWhhhllPlpprOror',
    '.lPhWwlhpprrplRPRr',
    '.PlhhlbbblPPPPhllr',
    'lllplbRrplPhWlhPr',
    'blplroooorlPPhlpp',
    'lplroYYYolhPlpprRr',
    'lPrOYWWWYrlhhllrOr',
    'lPrOYWWWYollplplOr',
    'lPlrOYYOrlhPlpplor',
    'lPllroorlphhhPlor',
    'llPllllpplPPplrr',
    'hllhhllplRRrrr',
    'hPhhlPllpprr',
    'lphPPplbbll',
    'lppplp..lb',
    '..blb...p',
    '..prp',
  ],
  twins: [
    '....Y',
    '....Yo',
    '...oYor....r',
    '...oOOr...Or',
    '..hPOOor.rOr',
    '..lhPllb.roor',
    '.hllhhlpplOrR',
    '.hPlhPlooorOr',
    '.PlplpllRRorr',
    'PlllplllPplr',
    'PlrrrrrrllPp',
    'PrOYYYYYorlpr',
    'PloYWWhYOrlpr',
    'Pllrrrrrrlpl',
    'Plphhhllhhlpr',
    'lPllpPPPhllr',
    'lphpllllhhr',
    '..lpbblprr',
    '..lpllr',
    '..llrr',
    '..rr',
  ],
  eater: [
    '.............r',
    '...p.........Or',
    '...h........rOr',
    '...hh.......rOYr',
    '...hlp.....rROOor',
    '...hpPp...rRPRRor',
    '...hPplp.lRRPlRrr',
    '...llPhPlPPhllORr',
    '.p.llllhPllplpRr',
    '..plpPhhPhhlplOrr',
    '..lhlPlhhlPpppRrr',
    '..lPppllppRrpplORr',
    '..lpRrrrrOOorlplOr',
    '..prllOorrrOrllPrr',
    '.lprlOYorblorlhpr',
    '.lPrOWWYorbllphl',
    'llPrOYWhYrrllPPr',
    'llPrOYWhYrrllPPr',
    '.lPrOWWYorbllphl',
    '.lprlOYorblorlhpr',
    '..prllOorrrOrllPrr',
    '..lpRrrrrOOorlplOr',
    '..lPppllppRrpplORr',
    '..lhlPlhhlPpppRrr',
    '..plpPhhPhhlplOrr',
    '.p.llllhPllplpRr',
    '...llPhPlPPhllORr',
    '...hPplp.lRRPlRrr',
    '...hpPp...rRPRRor',
    '...hlp.....rROOor',
    '...hh.......rOYr',
    '...h........rOr',
    '...p.........Or',
    '.............r',
  ],
};
const palette = {
  o: '#ff6226',
  O: '#ff9239',
  Y: '#ffda5f',
  W: '#ffffff',
  w: '#cedafc',
  l: '#7983c0',
  L: '#483f9a',
  b: '#28306b',
  B: '#1684f3',
  C: '#23ebff',
  c: '#35aeff',
  D: '#111335',
  r: '#842253',
  R: '#ff4163',
  P: '#bc42ff',
  h: '#feb4ff',
  p: '#6d35bc',
  a: '#ffd4ef',
  x: '#72266a',
};
function Sprite(type) {
  const pattern = patterns[type],
    width = Math.max(...pattern.map((v) => v.length)) * 2 + 3;
  const c = buffer(width, pattern.length + 4),
    z = c.getContext('2d'),
    mid = (width - 1) / 2;
  for (let pass = 0; pass < 2; pass++)
    pattern.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const a = row[x];
        if (a === '.') continue;
        for (const direction of [-1, 1]) {
          z.fillStyle = pass ? palette[a] : '#0d0a29';
          z.fillRect(mid + x * direction + pass - 1, y + pass + 1, 3 - pass * 2, 3 - pass * 2);
        }
      }
    });
  const white = buffer(width, c.height),
    z2 = white.getContext('2d');
  z2.drawImage(c, 0, 0);
  z2.globalCompositeOperation = 'source-in';
  z2.fillStyle = '#fffbed';
  z2.fillRect(0, 0, width, c.height);
  return [c, white];
}
const sprites = Object.fromEntries(Object.keys(patterns).map((k) => [k, Sprite(k)]));
// Seeded two-dimensional noise for clouds, stone and gas giant bands.
function noiseMaker(seed) {
  const r = randSeed(seed),
    data = Float32Array.from({ length: 65536 }, () => r());
  return function noise(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y);
    const p = (i & 255) + ((j & 255) << 8);
    let a = x - i,
      b = y - j;
    a = a * a * (3 - 2 * a);
    b = b * b * (3 - 2 * b);
    return lerp(
      lerp(data[p], data[(p + 1) & 65535], a),
      lerp(data[(p + 256) & 65535], data[(p + 257) & 65535], a),
      b,
    );
  };
}
const scenes = [
  [
    [4, 5, 31],
    [27, 25, 81],
    [94, 51, 141],
    [229, 112, 197],
  ],
  [
    [6, 5, 30],
    [38, 18, 80],
    [116, 42, 119],
    [255, 156, 128],
  ],
  [
    [4, 8, 29],
    [18, 27, 71],
    [54, 73, 137],
    [129, 215, 252],
  ],
  [
    [10, 4, 24],
    [44, 11, 56],
    [114, 20, 67],
    [249, 95, 96],
  ],
  [
    [2, 9, 25],
    [8, 36, 62],
    [16, 98, 122],
    [124, 238, 255],
  ],
  [
    [6, 4, 32],
    [36, 18, 74],
    [69, 57, 162],
    [207, 150, 255],
  ],
  [
    [4, 6, 25],
    [29, 22, 64],
    [96, 51, 118],
    [255, 140, 108],
  ],
  [
    [12, 4, 22],
    [57, 19, 56],
    [129, 42, 79],
    [253, 151, 94],
  ],
  [
    [12, 5, 23],
    [54, 17, 48],
    [146, 53, 61],
    [255, 176, 93],
  ],
  [
    [10, 4, 28],
    [49, 16, 66],
    [106, 32, 133],
    [238, 120, 194],
  ],
  [
    [3, 8, 28],
    [9, 32, 70],
    [20, 81, 134],
    [139, 203, 249],
  ],
  [
    [12, 0, 15],
    [47, 12, 45],
    [127, 23, 61],
    [255, 131, 79],
  ],
];
function ramp(colors, n) {
  n = clamp(n, 0, 2.999);
  const i = Math.floor(n);
  return colors[i].map((v, j) => Math.round(lerp(v, colors[i + 1][j], n - i)));
}
const rgb = (a) => 'rgb(' + a.join(',') + ')';
function planet(c, x, y, r, noise, colors, tilt, rings) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.rotate(tilt);
  const ring = (back) => {
    if (!rings) return;
    c.save();
    c.scale(1, 0.23);
    for (let k = 0; k < r * 0.65; k += 0.8) {
      const d = noise(k * 0.36, 3);
      if (d < 0.3) continue;
      c.lineWidth = d * 2;
      c.globalAlpha = d * 0.45;
      c.strokeStyle = rgb(ramp(colors, d * 2 + 0.7));
      c.beginPath();
      c.arc(0, 0, r * 1.32 + k, back ? Math.PI : 0, back ? TAU : Math.PI);
      c.stroke();
    }
    c.restore();
  };
  const halo = c.createRadialGradient(0, 0, r * 0.85, 0, 0, r * 1.32);
  halo.addColorStop(0, rgb(colors[2]));
  halo.addColorStop(1, 'transparent');
  c.fillStyle = halo;
  c.globalAlpha = 0.34;
  c.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 3);
  c.globalAlpha = 1;
  ring(true);
  for (let j = -r; j <= r; j++)
    for (let i = -r; i <= r; i++) {
      const v = j / r,
        u = i / r,
        dd = u * u + v * v;
      if (dd > 1) continue;
      const z = Math.sqrt(1 - dd),
        shade = Math.max(0, -0.73 * u - 0.59 * v + 0.09 * z);
      const swirl = noise(u * 5, v * 6) * 0.05 + noise(u * 13, v * 23) * 0.018;
      const a = v + 0.085 * u * u + swirl;
      const band =
        noise(u * 1.7, a * 25) * 0.62 + noise(u * 4, a * 98) * 0.25 + noise(u * 12, v * 12) * 0.13;
      const k =
        0.1 +
        0.5 * band +
        (1.32 + band * 1.25) * shade ** 1.26 +
        Math.pow(1 - z, 5) * (0.45 + shade) * 0.98;
      c.fillStyle = rgb(ramp(colors, Math.floor(k * 10) / 10));
      c.fillRect(i, j, 1.18, 1.18);
    }
  ring(false);
  c.restore();
}
function asteroid(seed) {
  const c = buffer(38),
    z = c.getContext('2d'),
    noise = noiseMaker(seed),
    r = randSeed(seed);
  const shades = ['#090b24', '#141332', '#1f1b43', '#2d2650', '#423669', '#64508c', '#a773af'];
  const holes = Array.from({ length: 6 }, () => [r() * 22 + 7, r() * 22 + 7, 1.4 + r() * 4]);
  for (let j = 0; j < 38; j++)
    for (let i = 0; i < 38; i++) {
      const u = (i - 19) / 15,
        v = (j - 19) / 14;
      const edge = 0.77 + noise(i / 7, j / 7) * 0.45;
      const d = (u * u + v * v) / edge;
      if (d >= 1) continue;
      let k = 1.3 + Math.max(0, -u - v) * 2.6 + noise(i * 0.22, j * 0.23) * 1.8 - noise(i, j);
      if (d > 0.81 && u + v < 0) k += 1.65;
      for (const [x, y, s] of holes) if (Math.hypot(x - i, y - j) < s) k += i + j > x + y ? 0.38 : -1.2;
      z.fillStyle = shades[clamp(Math.floor(k), 0, 6)];
      z.fillRect(i, j, 1, 1);
    }
  return c;
}
function prepareSky() {
  const index = run.level - 1,
    colors = scenes[index],
    rnd = randSeed(115 + index * 31),
    noise = noiseMaker(index + 933);
  const w = Math.round(W * 0.57),
    h = Math.round(H * 0.57);
  backdrop = buffer(w, h);
  let c = backdrop.getContext('2d');
  const data = c.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h,
        a = x / 94 + 7,
        b = y / 94;
      const k =
        noise(a, b) * 0.38 +
        noise(a * 2.5, b * 2.5) * 0.27 +
        noise(a * 5, b * 5) * 0.16 +
        noise(a * 12, b * 12) * 0.1 +
        noise(a * 26, b * 26) * 0.06 +
        noise(a * 58, b * 58) * 0.03;
      const lane =
        1 -
        clamp(
          Math.abs(v + (index % 2 ? 1 - u : u) * 0.77 - 0.97 + (noise(a * 0.71, b) * 0.29 - 0.16)) * 1.73,
          0,
          1,
        );
      const f = 0.06 + 0.36 * k + lane * lane * Math.pow(k, 2.6) * 4.8;
      const i = (y * w + x) * 4,
        col = ramp(colors, Math.floor(f * 25) / 25);
      data.data[i] = col[0];
      data.data[i + 1] = col[1];
      data.data[i + 2] = col[2];
      data.data[i + 3] = 255;
    }
  c.putImageData(data, 0, 0);
  for (let i = 0; i < 440; i++) {
    c.fillStyle = i % 3 ? '#a8b7ff' : '#ebdafa';
    c.globalAlpha = rnd() * 0.63;
    c.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 1, 1);
  }
  c.globalAlpha = 1;
  const rr = Math.floor(Math.min(w, h) * (0.155 + (index % 3) * 0.037));
  planet(
    c,
    w * (index % 2 ? 0.82 : 0.16),
    h * (index % 3 === 1 ? 0.71 : 0.3),
    rr,
    noise,
    colors,
    -0.35 + (index % 3) * 0.31,
    index % 3 !== 1,
  );
  if (index % 3 !== 1)
    planet(c, w * (index % 2 ? 0.685 : 0.32), h * 0.157, Math.floor(rr * 0.2), noise, colors, 0.25, false);
  c.fillStyle = '#02031e25';
  c.fillRect(0, 0, w, h);
  dust = Array.from({ length: 125 }, () => ({ x: rnd() * W, y: rnd() * H, d: rnd(), f: rnd() * 5 }));
  rocks = Array.from({ length: 9 }, (_, i) => ({
    x: rnd() * W,
    y: rnd() * H,
    s: rnd() * (i % 3 === 0 ? 73 : 35) + 9,
    a: rnd() * 3,
    v: rnd() * 4 + 2,
    img: asteroid(i * 3439 + index),
  }));
}
const loop = (x, limit) => ((x % limit) + limit) % limit;
function sky(g) {
  if (save.classic) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    for (const v of dust) {
      const s = v.d > 0.7 ? 2 : 1;
      ctx.fillRect(Math.round(loop(v.x - g.driftX, W)), Math.round(loop(v.y - g.driftY, H)), s, s);
    }
    ctx.fillStyle = '#070792';
    ctx.fillRect(0, 0, W, arenaTop() + 1);
    return;
  }
  ctx.drawImage(backdrop, 0, 0, W, H);
  for (const v of dust) {
    const x = Math.round(loop(v.x - (g.t * 6 + g.driftX) * v.d, W)),
      y = Math.round(loop(v.y + (g.t * 3 - g.driftY) * v.d, H));
    const s = v.d > 0.87 ? 2 : 1;
    ctx.fillStyle = '#deeaff';
    ctx.globalAlpha = 0.58 + 0.3 * Math.sin(v.f + g.t * 1.9);
    ctx.fillRect(x, y, s, s);
    if (v.d > 0.9) {
      ctx.globalAlpha *= 0.56;
      ctx.fillRect(x - 2, y, 6, 1);
      ctx.fillRect(x, y - 2, 1, 6);
    }
  }
  ctx.globalAlpha = 0.64;
  for (const rock of rocks) {
    const v = rock.v,
      span = rock.s + 10;
    ctx.save();
    ctx.translate(
      loop(rock.x - v * g.t - g.driftX * 1.3, W + 2 * span) - span,
      loop(rock.y + v * g.t * 0.48 - g.driftY, H + 2 * span) - span,
    );
    ctx.rotate(rock.a + 0.03 * g.t);
    ctx.drawImage(rock.img, -rock.s * 0.5, -rock.s * 0.5, rock.s, rock.s);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
function disk(x, y, r, c) {
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}
function stroke(x, y, r, c, w = 1, start = 0, end = TAU) {
  ctx.beginPath();
  ctx.arc(x, y, r, start, end);
  ctx.strokeStyle = c;
  ctx.lineWidth = w;
  ctx.stroke();
}
function line(x, y, X, Y, w, c) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(X, Y);
  ctx.lineWidth = w;
  ctx.strokeStyle = c;
  ctx.stroke();
}
function glow(x, y, r, col, alpha = 1) {
  if (save.classic) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, col + '00');
  ctx.fillStyle = g;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}
function label(s, x, y, size = 12, color = 'white', align = 'center', shadow = true) {
  ctx.font = size + 'px Starfall, monospace';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (shadow) {
    ctx.fillStyle = '#090423';
    ctx.fillText(s, Math.round(x) + 1, Math.round(y) + 2);
  }
  ctx.fillStyle = color;
  ctx.fillText(s, Math.round(x), Math.round(y));
}
function pixelIcon(id, x, y, unit, c) {
  ctx.fillStyle = c;
  pict[id].forEach((row, j) => {
    for (let i = 0; i < row.length; i++)
      if (row[i] !== '.')
        ctx.fillRect(
          Math.floor(x + (i - 6) * unit),
          Math.floor(y + (j - 6) * unit),
          Math.ceil(unit),
          Math.ceil(unit),
        );
  });
}
// A second, minimal rendering of the same arena, inspired by the supplied screenshot.
function wireShip(type, x, y, a, width, flash, opacity) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(a + Math.PI / 2);
  ctx.scale(width / 48, width / 48);
  ctx.globalAlpha *= opacity;
  const white = flash && !save.reduced ? '#fff' : '#c4bccc';
  function poly(pts, edge, fill) {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.65;
    ctx.stroke();
  }
  const boss = ['boss', 'twins', 'eater'].includes(type);
  if (type === 'jet') {
    for (const s of [-1, 1]) {
      poly([0, -19, 21 * s, 11, 6 * s, 5, 0, -6], white, '#000');
      line(s * 7, -8, s * 16, 6, 1.5, '#ffff68');
      line(0, -14, s * 5, 3, 1.6, '#53fffa');
      disk(20 * s, 11, 2.2, '#6bffff');
      disk(12 * s, 0, 1.75, '#f7ff54');
    }
    poly([-5, -6, 0, -13, 5, -6, 0, 0], '#17e7ef', '#003893');
    disk(0, -20, 2.5, '#9efcff');
  } else {
    const tank = type === 'tank' || type === 'gunner',
      dart = type === 'lancer';
    const fill =
      flash && !save.reduced
        ? '#ffaaff'
        : dart
          ? '#cf5120'
          : type === 'prism'
            ? '#5121b6'
            : tank
              ? '#ae1457'
              : '#7b128d';
    for (const s of [-1, 1]) {
      if (tank) poly([0, -15, 19 * s, 1, 6 * s, 11], white, fill);
      else if (dart) poly([0, -19, 16 * s, 16, 6 * s, 10], white, fill);
      else poly([0, -5, 16 * s, -13, 18 * s, 9], white, fill);
      if (tank || boss) {
        disk(14 * s, 12, boss ? 6 : 6.55, '#a500a6');
        stroke(14 * s, 12, boss ? 6 : 6.55, white, 1.5);
      }
      if (boss) poly([2 * s, 2, 5 * s, -17, 16 * s, -11], white, type === 'twins' ? '#c60067' : '#4e22aa');
      if (type === 'eater') poly([15 * s, -5, 22 * s, -17, 21 * s, 15], '#f0cfff', '#9f303c');
    }
    if (type === 'prism') poly([0, -19, 8, -2, 0, 17, -8, -2], '#d3c0ff', '#542498');
    line(0, -11, 0, 8, 2, white);
    disk(0, -13, 3, '#142cff');
    disk(0, -16, 1.9, '#85ffe8');
    if (boss) {
      disk(0, 0, 4, '#eba800');
      stroke(0, 0, 5, '#fff', 1.2);
    }
  }
  ctx.restore();
}
function shipSprite(type, x, y, a, width, flash = false, opacity = 1) {
  if (save.classic) return wireShip(type, x, y, a, width, flash, opacity);
  const img = sprites[type][0],
    h = (img.height * width) / img.width;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(a + Math.PI / 2);
  ctx.globalAlpha *= opacity;
  ctx.drawImage(img, -width * 0.5, -h * 0.5, width, h);
  if (flash && !save.reduced) {
    ctx.globalAlpha *= width > 70 ? 0.29 : 0.64;
    ctx.drawImage(sprites[type][1], -width * 0.5, -h * 0.5, width, h);
  }
  ctx.restore();
}
function enemyDraw(e, g) {
  const boss = e.kind === 'boss';
  const type = boss ? (g.level === 8 ? 'twins' : g.level === 12 ? 'eater' : 'boss') : e.kind;
  const w = e.r * (boss ? 2.8 : 2.87);
  const x = e.x,
    y = e.y;
  if (e.wind > 0) {
    const r = e.r + Math.min(e.wind, 0.45) * 25;
    stroke(x, y, r, e.color, 1.7);
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + g.t * 3;
      stroke(x, y, r + 5, '#ffaecc', 2, a, a + 0.36);
    }
    shipSprite(type, x, y, boss ? Math.PI / 2 : e.a, w, false, 0.38);
    return;
  }
  if (e.warn > 0) {
    const l = boss ? 950 : 300,
      co = Math.cos(e.lock),
      si = Math.sin(e.lock);
    ctx.save();
    ctx.setLineDash([8, 6]);
    line(x, y, x + co * l, y + si * l, 2, '#ff703e');
    ctx.restore();
    stroke(x, y, e.r + 7, '#ffc05a', 3, -Math.PI / 2, -Math.PI / 2 + (TAU * e.warn) / 0.82);
  }
  const a = boss ? Math.PI * 0.5 + 0.08 * Math.sin(g.t * 2 + e.side) : e.a;
  glow(x, y, w * 0.66, e.color, boss ? 0.29 : 0.22);
  if (!save.classic && !boss && e.kind !== 'prism') {
    const dx = Math.cos(a),
      dy = Math.sin(a);
    line(x - dx * e.r * 0.7, y - dy * e.r * 0.7, x - dx * e.r * 1.65, y - dy * e.r * 1.65, 4, e.color);
  }
  shipSprite(type, x, y, a, w, e.hit > 0.038);
  if (!boss && e.hp < e.max && e.max >= 4) {
    const topY = y - e.r - 8;
    line(x - 11, topY, x + 11, topY, 4, '#120c3b');
    line(x - 11, topY, x - 11 + (22 * e.hp) / e.max, topY, 2.5, e.color);
  }
  if (boss) {
    glow(x, y, 26, '#ff883d', 0.38 + Math.sin(g.t * 4) * 0.13);
    const s = g.level === 8 ? 26 : 41;
    if (e.hp < e.max * 0.45) stroke(x, y, s + 3, '#ff6464', 1.8, g.t * 1.8, g.t * 1.8 + 3.8);
  }
}
function playerDraw(g) {
  const p = g.p,
    bright = p.boosts.shield > 0;
  if (p.hp <= 0) return;
  if (bright || p.inv > 0.01 || p.dash > 0) {
    const col = bright ? '#67edff' : '#a6cbff';
    const a = p.dash ? 0.95 : bright ? 0.92 : 0.54;
    ctx.save();
    ctx.globalAlpha = a;
    disk(p.x, p.y, 29, '#22ddff20');
    stroke(p.x, p.y, 29, col, 1.7);
    stroke(p.x, p.y, 32, col, 1, g.t * 3, g.t * 3 + 1.4);
    ctx.restore();
  }
  if (p.dash > 0)
    for (let i = 1; i < 5; i++)
      shipSprite(
        'jet',
        p.x - Math.cos(p.dir) * i * 18,
        p.y - Math.sin(p.dir) * i * 18,
        p.a,
        53,
        false,
        0.56 - i * 0.11,
      );
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.a + Math.PI / 2);
  for (const s of [-1, 1]) {
    if (save.classic) {
      disk(s * 6, 12, 3, '#1717ee');
      continue;
    }
    const x = s * 7.25,
      y = 13;
    const length = (p.dash ? 49 : 16 + Math.hypot(p.vx, p.vy) * 0.068) + Math.sin(g.t * 56) * 2;
    glow(x, y + 6, 19, '#0adfff', 0.6);
    line(x, y, x, y + length, 5, '#2068ff');
    line(x, y, x, y + length * 0.82, 3, '#31fcff');
    line(x, y, x, y + length * 0.58, 2, '#fff');
  }
  ctx.restore();
  shipSprite('jet', p.x, p.y, p.a, 53, false, p.inv > 0 && Math.sin(g.t * 34) < 0 ? 0.64 : 1);
  for (let i = 0; i < g.build.wing; i++) {
    const o = droneSpot(i),
      target = closest(o);
    shipSprite('jet', o.x, o.y, target ? bearing(o, target) : p.a, 21);
  }
}
function shotDraw(g) {
  for (const b of g.bolts) {
    if (save.classic && !b.nova) {
      ctx.fillStyle = '#75ff49';
      ctx.fillRect(b.x - 2.5, b.y - 2.5, 6, 6);
      continue;
    }
    const c = b.nova ? '#9e7cff' : b.seek ? '#ffac4d' : b.drone ? '#86ffa3' : '#2eeeff';
    const v = b.nova ? 26 : 18,
      dx = Math.cos(b.a) * v,
      dy = Math.sin(b.a) * v;
    glow(b.x, b.y, b.nova ? 24 : 10, c, 0.7);
    line(b.x, b.y, b.x - dx, b.y - dy, b.nova ? 7 : 4.5, c);
    line(b.x, b.y, b.x - dx * 0.7, b.y - dy * 0.7, b.nova ? 4 : 2, '#fff');
    if (b.nova) {
      disk(b.x, b.y, 7, '#fff');
      stroke(b.x, b.y, 10, '#82eaff', 2);
    }
  }
  for (const b of g.bad) {
    if (save.classic) {
      ctx.fillStyle = '#fd4848';
      ctx.fillRect(b.x - 3, b.y - 3, 7, 7);
      continue;
    }
    glow(b.x, b.y, 13, b.c, 0.83);
    line(b.x, b.y, b.x - b.vx * 0.044, b.y - b.vy * 0.044, 5, b.c);
    disk(b.x, b.y, b.r + 1, b.c);
    disk(b.x, b.y, b.r * 0.64, '#fff2bb');
  }
}
function lootDraw(g) {
  for (const item of g.items) {
    const [name, c, id] = drops[item.id],
      x = item.x,
      y = item.y + Math.sin(g.t * 4) * 3;
    ctx.save();
    ctx.globalAlpha = item.t < 2 && Math.sin(g.t * 18) < 0 ? 0.46 : 1;
    glow(x, y, 31, c, 0.48);
    disk(x, y, 16, '#10102e');
    stroke(x, y, 15, c, 2.2);
    stroke(x, y, 19, c, 1.4, g.t * 3, g.t * 3 + 3.5);
    pixelIcon(id, x, y, 1.42, c);
    if (item.age < 2.3) label(name, x, y + 28, 10, c);
    ctx.restore();
  }
}
function worldFX(g) {
  for (const r of g.rings) {
    const f = 1 - r.t / r.life;
    ctx.globalAlpha = 1 - f;
    const size = r.r * (1 - (1 - f) ** 3);
    stroke(r.x, r.y, size, r.color, Math.max(1, (1 - f) * r.r * 0.083));
    if (r.r > 75) disk(r.x, r.y, size, r.color + '32');
  }
  for (const v of g.particles) {
    ctx.globalAlpha = Math.min(1, v.t * 6);
    ctx.fillStyle = v.c;
    const s = Math.ceil(v.s * Math.sqrt(v.t / v.max));
    ctx.fillRect(v.x, v.y, s, s);
  }
  for (const v of g.texts) {
    ctx.globalAlpha = Math.min(1, v.t * 3);
    const n = v.size * v.s.length * 0.4;
    label(v.s, clamp(v.x, n + 4, W - n - 4), clamp(v.y, arenaTop() + 6, H - 9), v.size, v.c);
  }
  ctx.globalAlpha = 1;
  if (!save.reduced && g.flash > 0) {
    const vig = ctx.createRadialGradient(
      W * 0.5,
      H * 0.5,
      H * 0.25,
      W * 0.5,
      H * 0.5,
      Math.max(W, H) * 0.58,
    );
    vig.addColorStop(0, '#fa002000');
    vig.addColorStop(1, '#ff203c');
    ctx.globalAlpha = g.flash * 1.8;
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
}
function reticle(g) {
  if (!input.aim || touch || page !== 'fight') return;
  const { mx: x, my: y } = input;
  stroke(x, y, 9, '#101032', 3);
  stroke(x, y, 9, '#caffff', 1.4);
  for (let j = 0; j < 4; j++) {
    const u = Math.cos((Math.PI / 2) * j),
      v = Math.sin((Math.PI / 2) * j);
    line(x + u * 6, y + v * 6, x + u * 14, y + v * 14, 2.2, '#fff');
  }
  disk(x, y, 1.4, '#8dffff');
}
function meter(x, y, w, h, f, c) {
  ctx.fillStyle = '#4c5289';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#10132e';
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = c;
  ctx.fillRect(x + 1, y + 1, Math.floor((w - 2) * clamp(f, 0, 1)), h - 2);
}
function hudDraw(g) {
  const p = g.p,
    small = W < 670,
    portrait = W < H;
  const fade = ctx.createLinearGradient(0, 0, 0, 76);
  fade.addColorStop(0, '#05051bfa');
  fade.addColorStop(0.58, '#070829ba');
  fade.addColorStop(1, '#08052800');
  if (!save.classic) {
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, W, 76);
  }
  const side = small ? 14 : 23,
    mid = W * (portrait ? 0.397 : 0.48);
  const extra = Math.max(64, 76 / viewScale);
  const base = portrait ? clamp(W / 438, 0.82, 1.24) : 1;
  const maxSize = Math.min(18, (mid - (small ? W * 0.135 : 92) - side) / p.max - 0.5);
  label('HULL', side, 17 * base, 11 * base, '#bfcaff', 'left');
  for (let i = 0; i < p.max; i++)
    pixelIcon(
      'heart',
      side + maxSize * (i + 0.5),
      34 * base,
      Math.min(maxSize * 0.07, base * 1.18),
      i < p.hp ? '#ff617b' : '#463962',
    );
  const right = W - extra;
  label('SCORE', right, 17 * base, 11 * base, '#bfcaff', 'right');
  label(pad(g.score, 6), right, 34 * base, 16 * base, '#ffe581', 'right');
  if (g.chain > 0) {
    label('×' + g.mult, right, 53 * base, 14 * base, '#ffd355', 'right');
    meter(right - 75, 50 * base, 42, 5, g.chainLeft / (3.3 + (g.build.loot || 0) * 0.65), '#ffbe45');
  }
  const span = small ? Math.min(128, W * 0.245) : Math.min(260, W * 0.245);
  if (g.boss) {
    const bosses = g.foes.filter((e) => e.kind === 'boss');
    label(stages[g.level - 1][0], mid, 20 * base, small ? 11.3 * base : 14, '#ff99a9');
    const hp = bosses.reduce((s, e) => s + Math.max(0, e.hp), 0);
    meter(mid - span / 2, 32 * base, span, 8, hp / { 4: 128, 8: 284, 12: 510 }[g.level], '#fa4768');
  } else {
    label('LEVEL ' + pad(g.level), mid, 18 * base, 13 * base, '#fff');
    const width = small ? span * 0.53 : span * 0.7;
    meter(mid - span / 2, 31 * base, width, 7, g.kills / g.total, '#60f2fa');
    label(g.kills + '/' + g.total, mid + span / 2, 34 * base, small ? 10.3 * base : 12, '#b9edff', 'right');
  }
  const boosts = Object.keys(p.boosts);
  if (!touch) {
    const y = H - 19;
    const baseGrad = ctx.createLinearGradient(0, H - 49, 0, H);
    baseGrad.addColorStop(0, '#05062000');
    baseGrad.addColorStop(1, '#040623ef');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, H - 49, W, 49);
    const bar = (x, name, k, delay, total, c) => {
      pixelIcon(k, x, y - 2, 1.18, delay ? '#9392bc' : c);
      label(name, x + 15, y - 5, 10.4, '#e5e4ff', 'left');
      meter(x + 15, y + 4, 85, 5, 1 - delay / total, c);
    };
    bar(24, 'SHIFT  DASH', 'dash', p.dc, dashCD(), '#63e6ff');
    bar(162, 'E  NOVA', 'nova', p.nc, novaCD(), '#dc9fff');
    if (!small)
      label(
        'F  AUTO ' + (save.auto ? 'ON' : 'OFF'),
        319,
        y,
        10.3,
        save.auto ? '#8cfbca' : '#d7daff',
        'left',
      );
    pixelIcon('diamond', W - 85, y, 1.1, '#67eeff');
    label(fmt(save.cores), W - 71, y, 12, '#aefaff', 'left');
  }
  let yy = touch ? 74 : 60;
  for (const id of boosts) {
    const [, c, stamp] = drops[id];
    pixelIcon(stamp, side + 7, yy, 1.22, c);
    label(Math.ceil(p.boosts[id]) + 's', side + 22, yy + 1, 11, c, 'left');
    yy += 21;
  }
  if (g.banner > 0 || g.mode === 'won') {
    const win = g.mode === 'won';
    ctx.globalAlpha = win ? 1 : Math.min(1, g.banner * 2.25);
    const y = H * (win ? 0.45 : g.boss ? 0.483 : 0.345);
    label(
      win ? 'SECTOR CLEAR' : (g.boss ? 'BOSS  /  ' : 'LEVEL  ') + pad(g.level),
      W * 0.5,
      y - 24,
      14,
      g.boss && !win ? '#ff829a' : '#ffe471',
    );
    label(win ? '+' + fmt(g.bonus) : stages[g.level - 1][0], W * 0.5, y, Math.min(27, W * 0.053), '#fff');
    ctx.globalAlpha = 1;
  }
  if (g.level === 1 && g.t < 8 && g.mode === 'fight' && g.p.shots === 0 && !touch && !save.auto && !toastTimer) {
    label(
      small ? 'HOLD SPACE TO FIRE' : 'WASD TO MOVE     HOLD SPACE TO AUTO-AIM + FIRE',
      W * 0.5,
      H - 69,
      12,
      '#fff3b2',
    );
  }
  if (touch && g.t < 5 && g.level === 1 && input.stickId === null && !toastTimer)
    label('DRAG TO STEER', W * 0.5, H * 0.76, 13, '#fff3b2');
  if (touch) updateTouchHUD(p);
}
function rescueDraw(g) {
  const p = g.p,
    pod = g.pod,
    x = pod.x,
    y = pod.y;
  const hint = touch ? 'Drag to the green pod' : 'Move to the green pod';
  const t = g.delay;
  ctx.fillStyle = '#02052087';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.setLineDash([4, 9]);
  ctx.lineDashOffset = t * 21;
  line(p.x, p.y, x, y, 2, '#66fbce95');
  ctx.restore();
  glow(x, y, 45, '#3dff97', 0.34);
  stroke(x, y, 27 + 3 * Math.sin(t * 6), '#8cffbe', 2);
  disk(x, y, 20, '#0e4137');
  stroke(x, y, 19, '#9dffc1', 1.5);
  pixelIcon('cross', x, y, 1.8, '#85ffbf');
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.sin(t * 4) * 0.18);
  ctx.scale(2.4, 2.4);
  const cols = { w: '#fff', l: '#c1b9e9', b: '#164168', c: '#46e7ff', o: '#ff6c15' };
  [
    '...wwww...',
    '..wwwwww..',
    '..wccbbw..',
    '..wcbbbw..',
    '..lbbbbw..',
    '...wwww...',
    '.wwwoooww.',
    'w.lwwwwl.w',
    'o.lwllwl.o',
    '..llllll..',
    '..ww..ww..',
    '..ll..ll..',
    '.ooo..ooo.',
  ].forEach((row, j) =>
    [...row].forEach((k, i) => {
      if (k !== '.') {
        ctx.fillStyle = cols[k];
        ctx.fillRect(i - 5, j - 6, 1.1, 1.1);
      }
    }),
  );
  ctx.restore();
  const a = W * 0.5,
    b = Math.min(p.y, y) < H * 0.27 && Math.max(p.y, y) < H * 0.68 ? H * 0.72 : H * 0.175;
  const wid = clamp(W * 0.6, 240, 335);
  ctx.fillStyle = '#070925ef';
  ctx.fillRect(a - wid / 2, b - 29, wid, 62);
  ctx.strokeStyle = '#77f7b1';
  ctx.lineWidth = 1.75;
  ctx.strokeRect(a - wid / 2, b - 29, wid, 62);
  label('SpaceWalk  ' + t.toFixed(1) + 's', a, b - 11, 16, t < 2 ? '#ff8b82' : '#93ffc3');
  label(hint, a, b + 11, 11.8, 'white');
  meter(a - wid / 2 + 2, b + 27, wid - 4, 5, t / 5.5, '#72ffc8');
  reticle(g);
}
function draw() {
  const g = run;
  ctx.setTransform(arena.width / W, 0, 0, arena.height / H, 0, 0);
  ctx.imageSmoothingEnabled = false;
  sky(g);
  ctx.save();
  if (!save.reduced && g.shake) ctx.translate(rand(-1, 1) * g.shake, rand(-1, 1) * g.shake);
  lootDraw(g);
  for (const e of g.foes) enemyDraw(e, g);
  playerDraw(g);
  shotDraw(g);
  worldFX(g);
  ctx.restore();
  if (g.mode === 'rescue') {
    rescueDraw(g);
    return;
  }
  hudDraw(g);
  reticle(g);
}
