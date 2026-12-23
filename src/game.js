'use strict';
// Campaign data. Each entry specifies the number of enemies and a weighted roster.
// The last stage of each region instead has one or two flagships and their escorts.
const stages = [
  ['Dawn Patrol', 12, 'scout scout scout'],
  ['Violet Rift', 17, 'scout scout gunner'],
  ['Meteor Pass', 22, 'scout gunner scout lancer'],
  ['The Warden', 1, 'boss'],
  ['Ice Veil', 24, 'scout scout gunner lancer prism'],
  ['Binary Storm', 27, 'scout gunner gunner lancer prism'],
  ['Signal Lost', 30, 'scout lancer prism gunner tank'],
  ['The Twins', 1, 'boss'],
  ['Ember Belt', 33, 'scout lancer gunner prism tank lancer'],
  ['Nova Forge', 36, 'lancer gunner prism gunner tank'],
  ['Last Orbit', 40, 'scout gunner lancer tank prism tank'],
  ['Star Eater', 1, 'boss'],
];
const medals = [
  ['first', 'First light', 'Destroy your first fighter.', 'jet'],
  ['chain', 'Redline', 'Reach a ×5 multiplier.', 'bolt'],
  ['clean', 'Perfect orbit', 'Clear a level without losing hull.', 'shield'],
  ['nova', 'Supernova', 'Take out 3 enemies with one nova.', 'nova'],
  ['ram', 'Speed demon', 'Destroy an enemy by dashing through it.', 'dash'],
  ['haul', 'Salvager', 'Collect 25 power-ups in total.', 'diamond'],
  ['craft', 'Engineer', 'Buy your first hangar upgrade.', 'wrench'],
  ['ace', 'Ace pilot', 'Destroy 200 ships in total.', 'target'],
  ['s1', 'Gatecrasher', 'Defeat the Warden on level 4.', 'star'],
  ['s2', 'Double trouble', 'Defeat the Twins on level 8.', 'star'],
  ['s3', 'Dawn breaker', 'Defeat the Star Eater on level 12.', 'cup'],
  ['score', 'Six figures', 'Reach 100,000 points in one run.', 'medal'],
];
const hangar = [
  ['hull', 'Titan hull', '+1 maximum hull per rank.', 'heart', 35],
  ['power', 'Hot core', '+10% laser damage per rank.', 'bolt', 40],
  ['drive', 'Ion drive', '+6% flight speed per rank.', 'dash', 25],
  ['cool', 'Quick charge', '8% shorter nova cooldown per rank.', 'nova', 30],
  ['mag', 'Tractor beam', 'Pull drops from 45 units farther per rank.', 'diamond', 20],
  ['timer', 'Time cell', 'Timed power-ups last 2 seconds longer per rank.', 'clock', 25],
];
const perks = {
  guns: ['Overclock', 'Fire lasers 20% faster.', 'bolt', 4],
  dmg: ['Hot plasma', 'Deal 25% more laser damage.', 'nova', 4],
  wing: ['Wingman', 'Add an orbiting drone that fires at enemies.', 'jet', 3],
  split: ['Sidewinder', 'Add two angled bolts to every third volley.', 'spread', 2],
  phaser: ['Phase drive', 'Dash 25% more often and hit harder.', 'dash', 3],
  volley: ['Railgun', 'Shots pass through one more enemy.', 'target', 2],
  hull: ['Fortify', 'Gain 1 maximum hull and repair all damage.', 'shield', 3],
  mine: ['Shockwave', 'Increase nova damage and radius by 20%.', 'nova', 3],
  heal: ['Nanobots', 'Restore 1 hull for every 12 kills.', 'heart', 1],
  loot: ['Bounty', 'Gain 40% more points and a longer combo window.', 'cup', 2],
};
const drops = {
  rapid: ['Rapid fire', '#ffd75a', 'bolt', 9],
  trident: ['Triple shot', '#ff86ec', 'spread', 10],
  shield: ['Force field', '#63e5ff', 'shield', 7],
  repair: ['Repair', '#70ffaf', 'cross', 0],
  freeze: ['Time warp', '#c3a1ff', 'clock', 7],
  seekers: ['Homing', '#ffab6d', 'target', 10],
};
const STORE = 'xcaliber.starfall.v1';
let persistent = true;
const save = {
  score: 0,
  cores: 0,
  kills: 0,
  items: 0,
  medals: [],
  mods: {},
  checkpoint: null,
  classic: false,
  mute: false,
  music: true,
  size: 3,
  fuse: 3,
  auto: false,
  bestStage: 0,
  reduced: matchMedia('(prefers-reduced-motion:reduce)').matches,
};
try {
  const data = JSON.parse(localStorage.getItem(STORE));
  if (data && Array.isArray(data.medals) && data.mods) Object.assign(save, data);
  if (save.checkpoint && !stages[save.checkpoint.level - 1]) save.checkpoint = null;
} catch (e) {
  persistent = false;
}
function writeSave() {
  try {
    localStorage.setItem(STORE, JSON.stringify(save));
  } catch (e) {
    persistent = false;
  }
}
function earn(id) {
  if (save.medals.includes(id)) return;
  save.medals.push(id);
  save.cores += 5;
  if (run && page === 'fight') run.cores += 5;
  writeSave();
  message('Medal  /  ' + medals.find((m) => m[0] === id)[1] + '  +5', 'medal');
  mixer.fx('prize', 0.27, 0.88);
}
const input = {
  keys: new Set(),
  fire: false,
  mx: 0,
  my: 0,
  touchX: 0,
  touchY: 0,
  stickId: null,
  aim: false,
  ability: '',
  nova: false,
};
let touch = matchMedia('(pointer:coarse)').matches;
let page = 'home',
  run = null,
  W = 960,
  H = 540,
  viewScale = 1,
  redraw = true;
const xy = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const bearing = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const turn = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const tuneSize = () => 80 + save.size * 20;
const tuneFuse = () => 0.17 + save.fuse * 0.14;
const bottom = () => H - (touch ? clamp(135 / viewScale, H * 0.13, H * 0.24) : 31);
const arenaTop = () => (touch ? 52 : 46);
const bodyTypes = {
  scout: { r: 13, hp: 2, speed: 58, score: 100, color: '#ee58fb' },
  gunner: { r: 16, hp: 4, speed: 49, score: 160, color: '#ff647e' },
  lancer: { r: 14, hp: 4, speed: 79, score: 200, color: '#ffa047' },
  prism: { r: 18, hp: 7, speed: 51, score: 240, color: '#af86ff' },
  tank: { r: 22, hp: 13, speed: 42, score: 370, color: '#ff4c72' },
  shard: { r: 9, hp: 1, speed: 117, score: 55, color: '#ff94ee' },
  boss: { r: 48, hp: 135, speed: 46, score: 2200, color: '#ff638d' },
};
function hullMax(build) {
  return 5 + (save.mods.hull || 0) + (build.hull || 0);
}
function novaCD() {
  return (3.8 + save.size * 0.85) * (1 - 0.08 * (save.mods.cool || 0));
}
function dashCD() {
  return 2.45 / (1 + 0.25 * (run.build.phaser || 0));
}
function begin(level = 1, score = 0, build = {}, hp = null, down = 0, rescue = true) {
  const max = hullMax(build);
  hp = hp == null ? max : clamp(hp, 1, max);
  save.checkpoint = { level, score, build: { ...build }, hp, down, max, rescue };
  save.bestStage = Math.max(level, save.bestStage);
  writeSave();
  const boss = level % 4 === 0;
  const p = {
    x: W * 0.5,
    y: H * (boss ? 0.65 : 0.54),
    vx: 0,
    vy: 0,
    hp,
    max,
    a: -Math.PI / 2,
    inv: 1.65,
    dash: 0,
    dc: 0,
    nc: 0,
    laser: 0,
    drone: 0,
    shots: 0,
    boosts: {},
    dir: 0,
    r: 11,
  };
  run = {
    level,
    score,
    build: { ...build },
    down,
    p,
    rescue,
    t: 0,
    total: stages[level - 1][1],
    roster: stages[level - 1][2].split(' '),
    boss,
    bossCount: level === 8 ? 2 : 1,
    kills: 0,
    damage: 0,
    cores: 0,
    spawned: 0,
    spawnAt: 0.1,
    foes: [],
    bolts: [],
    bad: [],
    items: [],
    particles: [],
    rings: [],
    texts: [],
    chain: 0,
    mult: 1,
    chainLeft: 0,
    shake: 0,
    flash: 0,
    fade: 0,
    delay: 0,
    dropAt: 3,
    mode: 'fight',
    banner: 1.9,
    prevBest: save.score,
    bonus: 0,
    healCount: 0,
    driftX: 0,
    driftY: 0,
  };
  clearInputs();
  mixer.arm();
  mixer.mode(true);
  mixer.fx('boost', 0.46);
  showArena();
  prepareSky();
}
function resumeCheck() {
  const c = save.checkpoint;
  if (!c) return begin();
  if (c.offered) return upgradeMenu();
  begin(c.level, c.score, c.build, Math.max(3, c.hp + hullMax(c.build) - c.max), c.down, c.rescue);
}
function addScore(points) {
  run.score += Math.round(points * (1 + 0.4 * (run.build.loot || 0)));
  if (run.score > save.score) save.score = run.score;
  if (run.score >= 100000) earn('score');
}
function newFoe(kind, where, side = 0) {
  const g = run,
    def = bodyTypes[kind],
    lv = g.level,
    baseSpeed = def.speed * (1 + 0.042 * (lv - 1));
  const power = 1 + Math.floor((lv - 1) / 4) * 0.28;
  let hp = kind === 'boss' ? { 4: 128, 8: 142, 12: 510 }[lv] : Math.round(def.hp * power);
  if (!where) {
    for (let i = 0; i < 12; i++) {
      const k = Math.floor(Math.random() * 4),
        m = def.r + 8;
      where = {
        x: k === 0 ? m : k === 2 ? W - m : rand(m, W - m),
        y: k === 1 ? arenaTop() + m : k === 3 ? bottom() - m : rand(arenaTop() + m, bottom() - m),
      };
      if (xy(g.p, where) > Math.min(260, W * 0.41) && g.foes.every((e) => xy(e, where) > 65)) break;
    }
  }
  const enemy = {
    ...def,
    ...where,
    kind,
    hp,
    max: hp,
    speed: baseSpeed,
    side,
    age: 0,
    hit: 0,
    vx: 0,
    vy: 0,
    phase: rand(0, TAU),
    a: bearing(where, g.p),
    wind: kind === 'shard' ? 0.16 : kind === 'boss' ? 0.9 : 0.53,
    shot: rand(1.25, 2.4),
    attack: 0,
    warn: 0,
    lock: 0,
    charge: 0,
    turn: pick([-1, 1]),
    dead: false,
  };
  g.foes.push(enemy);
  return enemy;
}
function populate(dt) {
  const g = run,
    t = g.t,
    lv = g.level;
  if (t < g.spawnAt) return;
  if (g.boss) {
    if (!g.spawned) {
      if (lv === 8) {
        newFoe('boss', { x: 0.27 * W, y: 0.27 * H }, -1);
        newFoe('boss', { x: 0.73 * W, y: 0.27 * H }, 1);
        g.foes.forEach((e) => {
          e.r = 35;
          e.shot = e.side === 1 ? 2.5 : 1.35;
        });
      } else newFoe('boss', { x: 0.5 * W, y: 0.26 * H });
      g.spawned = g.bossCount;
      g.spawnAt = t + 6;
      return;
    }
    if (g.foes.some((e) => e.kind === 'boss') && g.foes.length < 5) {
      newFoe(lv >= 8 ? pick(['scout', 'lancer', 'scout']) : 'scout');
      if (lv === 12) newFoe('gunner');
    }
    g.spawnAt = t + Math.max(5, 9 - lv * 0.29);
    return;
  }
  if (g.spawned >= g.total) return;
  const limit = Math.min(6 + lv, 14);
  const number = Math.min(
    limit - g.foes.length,
    g.total - g.spawned,
    g.spawned === 0 ? 3 + Math.floor(lv * 0.45) : Math.floor(rand(2, 3.8 + lv * 0.17)),
  );
  for (let j = 0; j < number; j++) {
    const first = lv === 1 && !g.spawned;
    const e = newFoe(pick(g.roster), first ? { x: W * 0.71, y: H * 0.25 } : null);
    if (lv === 1 && g.spawned < 3) {
      e.x = W * [0.71, 0.19, 0.84][j];
      e.y = H * [0.25, 0.39, 0.7][j];
    }
    g.spawned++;
  }
  g.spawnAt = t + (number > 0 ? Math.max(1.55, 3.55 - 0.14 * lv) : 0.35);
}
function particles(x, y, c, n, force = 140, time = 0.45) {
  const a = run.particles;
  if (save.reduced) n = Math.ceil(n * 0.35);
  for (let i = 0; i < n && a.length < 440; i++) {
    const ang = rand(0, TAU),
      v = rand(0.12, 1) * force,
      life = rand(0.28, 1) * time;
    a.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, c, t: life, max: life, s: rand(1.5, 5) });
  }
}
function ring(x, y, color, r, life = 0.34) {
  run.rings.push({ x, y, color, r, life, t: life });
}
function floatText(x, y, s, c = '#fff', size = 12) {
  run.texts.push({ x, y, s, c, t: 1, size });
}
function explode(e, big = false) {
  const g = run,
    { x, y } = e;
  particles(x, y, e.color, big ? 56 : 12, big ? 265 : 126, big ? 1 : 0.48);
  particles(x, y, '#ffb83b', big ? 35 : 9, 190, 0.64);
  particles(x, y, '#fff5bf', big ? 30 : 5, 125, 0.39);
  ring(x, y, big ? '#ffbf61' : e.color, big ? 170 : 38, big ? 0.65 : 0.29);
  g.shake = Math.max(g.shake, big ? 10 : 1.7);
  mixer.fx('blast', big ? 0.62 : 0.28, big ? 0.65 : rand(0.95, 1.25));
}
function pickup(id, x, y) {
  const g = run,
    p = g.p,
    [name, c, , length] = drops[id];
  if (id === 'repair') p.hp = Math.min(p.max, p.hp + 2);
  else p.boosts[id] = length + (save.mods.timer || 0) * 2;
  save.items++;
  g.cores += 2;
  save.cores += 2;
  writeSave();
  if (save.items >= 25) earn('haul');
  floatText(p.x, p.y - 25, name, c, 13);
  particles(x, y, c, 16);
  ring(x, y, c, 58);
  mixer.fx('prize', 0.38);
}
function drop(x, y, id) {
  const p = run.p;
  if (!id)
    id =
      p.hp < p.max && (p.hp <= 2 || Math.random() < 0.29)
        ? 'repair'
        : pick(['shield', 'rapid', 'trident', 'seekers', 'freeze']);
  run.items.push({ id, x, y, t: 10, age: 0 });
}
function hitEnemy(e, n, cause) {
  if (e.dead || e.wind > 0) return false;
  const g = run;
  e.hp -= n;
  e.hit = 0.09;
  if (e.hp > 0) {
    particles(e.x, e.y, e.color, 2, 74, 0.2);
    return false;
  }
  const boss = e.kind === 'boss';
  e.dead = true;
  explode(e, boss);
  if (!g.boss && e.kind !== 'shard') g.kills++;
  if (g.boss && boss) g.kills++;
  if (e.kind === 'prism')
    for (let i = 0; i < 2; i++) newFoe('shard', { x: e.x + 18 * (i * 2 - 1), y: e.y });
  g.chain++;
  g.chainLeft = 3.3 + (g.build.loot || 0) * 0.65;
  g.mult = Math.min(5, 1 + Math.floor(g.chain / 3));
  const old = g.score;
  addScore(e.score * g.mult);
  floatText(e.x, e.y - e.r, '+' + fmt(g.score - old), g.mult > 1 ? '#ffde6f' : '#e1f6ff');
  const pay = boss ? 12 : e.kind === 'tank' ? 3 : e.kind === 'shard' ? 0 : 1;
  g.cores += pay;
  save.cores += pay;
  g.down++;
  save.kills++;
  if (save.kills === 1) earn('first');
  if (save.kills >= 200) earn('ace');
  if (g.mult === 5) earn('chain');
  if (cause === 'dash') earn('ram');
  if (g.build.heal && ++g.healCount >= 12) {
    g.healCount = 0;
    g.p.hp = Math.min(g.p.max, g.p.hp + 1);
    floatText(g.p.x, g.p.y - 20, '+1 HULL', '#69ffa5');
  }
  if (!boss && e.kind !== 'shard' && --g.dropAt <= 0) {
    g.dropAt = Math.floor(rand(4, 7));
    drop(e.x, e.y, g.level === 1 && g.kills <= 3 ? 'trident' : null);
  }
  if (g.down % 4 === 0 || boss) writeSave();
  return true;
}
function hurt() {
  const g = run,
    p = g.p;
  if (p.inv > 0 || p.dash > 0 || p.boosts.shield > 0 || g.mode !== 'fight') return;
  g.damage++;
  g.mult = 1;
  g.chain = 0;
  g.chainLeft = 0;
  p.hp--;
  p.inv = 1.48;
  g.shake = 8;
  g.flash = 0.35;
  ring(p.x, p.y, '#ff6677', 55);
  particles(p.x, p.y, '#ff6745', 22, 220);
  mixer.fx('blast', 0.47, 0.79);
  if (p.hp <= 0) {
    explode({ ...p, color: '#7cf4ff' }, true);
    if (g.rescue) {
      // Suspend the arena for one zero-gravity rescue per run.
      g.rescue = false;
      g.mode = 'rescue';
      g.delay = 5.5;
      p.vx *= 0.16;
      p.vy *= 0.16;
      p.boosts = {};
      let spot = { x: W / 2, y: H / 2 };
      for (let i = 0; i < 45; i++) {
        spot = { x: rand(55, W - 55), y: rand(arenaTop() + 63, bottom() - 45) };
        if (xy(p, spot) > 215 && xy(p, spot) < 380) break;
      }
      g.pod = spot;
      input.fire = false;
      input.ability = '';
      input.nova = false;
      mixer.fx('boost', 0.37, 0.6);
      app.classList.add('eva');
    } else {
      g.mode = 'dead';
      g.delay = 1;
    }
    writeSave();
  }
}
function closest(from, skip = null) {
  let best = null,
    d = Infinity;
  for (const e of run.foes) {
    if (e.dead || e.wind > 0.05 || skip?.includes(e)) continue;
    const v = xy(from, e) - e.r;
    if (v < d) {
      best = e;
      d = v;
    }
  }
  return best;
}
function guide(origin, e, v) {
  const lead = Math.min(0.52, xy(origin, e) / v);
  return Math.atan2(e.y + e.vy * lead * 0.86 - origin.y, e.x + e.vx * lead * 0.86 - origin.x);
}
function spacewalk(dt) {
  const g = run,
    p = g.p,
    k = input.keys;
  let x =
    +!!(k.has('KeyD') || k.has('ArrowRight')) - !!(k.has('KeyA') || k.has('ArrowLeft')) + input.touchX;
  let y = +!!(k.has('KeyS') || k.has('ArrowDown')) - !!(k.has('KeyW') || k.has('ArrowUp')) + input.touchY;
  if (input.fire && !touch) {
    x = input.mx - p.x;
    y = input.my - p.y;
  }
  const mag = Math.max(1, Math.hypot(x, y));
  p.vx = lerp(p.vx, (166 * x) / mag, dt * 4.5);
  p.vy = lerp(p.vy, (166 * y) / mag, dt * 4.5);
  p.x = clamp(p.x + p.vx * dt, 14, W - 14);
  p.y = clamp(p.y + p.vy * dt, arenaTop() + 14, bottom() - 14);
  if (mag > 1 || Math.hypot(x, y) > 0.15) {
    if (Math.random() < 0.37) particles(p.x - p.vx * 0.08, p.y - p.vy * 0.08, '#99e8ff', 1, 39, 0.28);
  }
  input.nova = false;
  input.ability = '';
  g.delay -= dt;
  if (xy(p, g.pod) < 35) {
    app.classList.remove('eva');
    g.mode = 'fight';
    g.delay = 0;
    g.bad = [];
    g.bolts = [];
    p.inv = 2.7;
    p.hp = Math.min(3, p.max);
    p.vx = p.vy = p.dc = p.nc = 0;
    particles(p.x, p.y, '#91ffc6', 44, 215, 0.65);
    ring(p.x, p.y, '#7dffd4', 79);
    floatText(p.x, p.y - 30, 'Rescued +3', '#a4ffbc', 14);
    mixer.fx('prize', 0.5);
  } else if (g.delay <= 0) {
    app.classList.remove('eva');
    g.mode = 'dead';
    g.delay = 0.5;
  }
}
function shoot(origin, a, dmg, drone = false) {
  const n = drone ? 8 : 17,
    speed = drone ? 494 : 615;
  run.bolts.push({
    x: origin.x + n * Math.cos(a),
    y: origin.y + n * Math.sin(a),
    a,
    speed,
    t: 2,
    dmg,
    seek: run.p.boosts.seekers > 0,
    drone,
    r: drone ? 3 : 4,
    hit: [],
    pierce: run.build.volley || 0,
  });
}
function nova(p) {
  const max = tuneFuse(),
    speed = 495;
  const pointer = input.nova === 'aim';
  const point = pointer ? { x: input.mx, y: input.my } : closest(p);
  const fuse = point ? clamp(xy(point, p) / speed, 0.08, max) : max;
  const a = point ? (pointer ? bearing(p, point) : guide(p, point, speed)) : p.a;
  run.bolts.push({ x: p.x, y: p.y, a, speed, t: fuse, r: 8, nova: true, hit: [] });
  p.nc = novaCD();
  mixer.fx('boost', 0.46, 0.68);
}
function detonate(b) {
  const g = run,
    bonus = 1 + (g.build.mine || 0) * 0.2,
    rad = tuneSize() * bonus;
  ring(b.x, b.y, '#7fffff', rad, 0.41);
  ring(b.x, b.y, '#a997ff', rad * 0.85, 0.5);
  particles(b.x, b.y, '#96faff', 60, rad * 2.6, 0.6);
  particles(b.x, b.y, '#e1adff', 20, rad * 2.9, 0.59);
  g.shake = 7;
  mixer.fx('blast', 0.63, 0.62);
  let count = 0;
  for (const e of g.foes)
    if (xy(e, b) < rad + e.r && hitEnemy(e, (12 + g.level * 1.25) * bonus, 'nova')) count++;
  for (const v of g.bad) if (xy(v, b) < rad + 9) v.t = 0;
  if (count >= 3) earn('nova');
}
function droneSpot(i) {
  const g = run,
    a = g.t * 2.4 + (i * TAU) / g.build.wing;
  return { x: g.p.x + Math.cos(a) * 32, y: g.p.y + Math.sin(a) * 32 };
}
function pilot(dt) {
  const g = run,
    p = g.p,
    keys = input.keys,
    mod = g.build;
  for (const k of ['dc', 'nc', 'laser', 'inv', 'dash', 'drone']) p[k] = Math.max(0, p[k] - dt);
  for (const k of Object.keys(p.boosts)) if ((p.boosts[k] -= dt) <= 0) delete p.boosts[k];
  const key = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0);
  let x = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft') + input.touchX;
  let y = key('KeyS', 'ArrowDown') - key('KeyW', 'ArrowUp') + input.touchY;
  let n = Math.hypot(x, y);
  if (n > 1) {
    x /= n;
    y /= n;
  }
  const target = closest(p),
    manual = input.fire || input.nova === 'aim';
  if (manual) p.a = Math.atan2(input.my - p.y, input.mx - p.x);
  else if (target) p.a = guide(p, target, 615);
  else if (input.aim) p.a = Math.atan2(input.my - p.y, input.mx - p.x);
  else if (n > 0.07) p.a = turn(p.a, Math.atan2(y, x), 0.15);
  if (input.ability === 'dash' && !p.dc) {
    p.dash = 0.17;
    p.inv = Math.max(p.inv, 0.34);
    p.dc = dashCD();
    p.dir = n > 0.14 ? Math.atan2(y, x) : p.a;
    p.rammed = new Set();
    mixer.fx('boost', 0.42);
    ring(p.x, p.y, '#66faff', 36);
  }
  input.ability = '';
  const speed = 230 * (1 + 0.06 * (save.mods.drive || 0));
  if (p.dash > 0) {
    p.vx = Math.cos(p.dir) * 865;
    p.vy = Math.sin(p.dir) * 865;
    particles(p.x, p.y, '#5bfaff', 4, 68, 0.21);
    p.a = p.dir;
  } else {
    const f = 1 - Math.exp(-dt * 15);
    p.vx = lerp(clamp(p.vx, -speed, speed), speed * x, f);
    p.vy = lerp(clamp(p.vy, -speed, speed), speed * y, f);
  }
  p.x = clamp(p.x + p.vx * dt, 18, W - 18);
  p.y = clamp(p.y + p.vy * dt, arenaTop() + 18, bottom() - 18);
  if (input.nova && !p.nc) nova(p);
  input.nova = false;
  const active = input.fire || keys.has('Space') || save.auto || touch;
  if (!p.laser && active && (target || input.fire || keys.has('Space')) && !p.dash) {
    const dmg = 1 + (mod.dmg || 0) * 0.25 + (save.mods.power || 0) * 0.1;
    const side = mod.split && p.shots % (4 - mod.split) === 0;
    const triple = p.boosts.trident;
    p.shots++;
    shoot(p, p.a, dmg);
    if (triple || side) {
      for (const k of [-1, 1]) shoot(p, p.a + k * 0.185, dmg * 0.84);
      if (triple && side) for (const k of [-1, 1]) shoot(p, p.a + k * 0.37, dmg * 0.7);
    }
    p.laser = 0.174 / (1 + 0.2 * (mod.guns || 0)) / (p.boosts.rapid ? 1.78 : 1);
    mixer.fx('zap', 0.087, rand(1.38, 1.49));
  }
  if (mod.wing && !p.drone && target) {
    for (let i = 0; i < mod.wing; i++) {
      const spot = droneSpot(i);
      shoot(spot, guide(spot, target, 494), 1.1, true);
    }
    p.drone = 0.48;
  }
}
function fireRed(e, a, speed, c = '#ff496b', r = 4.8) {
  const off = e.r * 0.78;
  run.bad.push({
    x: e.x + Math.cos(a) * off,
    y: e.y + Math.sin(a) * off,
    vx: speed * Math.cos(a),
    vy: speed * Math.sin(a),
    c,
    r,
    t: 7,
  });
}
function fan(e, dir, n, gap, v, c) {
  for (let i = 0; i < n; i++) fireRed(e, dir + (i - (n - 1) / 2) * gap, v, c);
}
function bossFire(e) {
  const g = run,
    aim = bearing(e, g.p),
    hard = e.hp / e.max < 0.45,
    phase = e.attack++ % 4;
  const v = g.level === 4 ? 136 : g.level === 8 ? 145 : 157;
  if (g.level === 4) {
    if (phase % 2) fan(e, aim + e.age * 0.1, hard ? 16 : 12, TAU / (hard ? 16 : 12), v, '#ff7b3c');
    else fan(e, aim, hard ? 7 : 5, 0.235, v + 55);
    e.shot = hard ? 1.2 : 1.66;
  } else if (g.level === 8) {
    const alone = g.foes.filter((f) => f.kind === 'boss' && !f.dead).length === 1;
    if ((e.side === 1) === (phase % 2 === 0)) fan(e, aim, alone ? 7 : 4, 0.22, v + 58);
    else fan(e, aim + e.turn * e.age * 0.28, 10, TAU / 10, v, '#ff8e53');
    e.shot = alone ? 0.9 : 1.65;
  } else {
    if (phase === 0 || phase === 2) {
      const n = hard ? 22 : 17;
      fan(e, aim + e.phase, n, TAU / n, v, '#ff7548');
      if (hard) fan(e, aim, 3, 0.22, v + 72);
    } else if (phase === 1) {
      e.burst = hard ? 8 : 6;
      e.burstT = 0;
      e.lock = aim - 0.48;
    } else {
      e.warn = 0.82;
      e.lock = aim;
    }
    e.shot = hard ? 1.25 : 1.5;
  }
  mixer.fx('zap', 0.16, 0.76);
}
function hostiles(dt) {
  const g = run,
    p = g.p,
    lv = g.level;
  for (const e of g.foes) {
    if (e.dead) continue;
    e.hit = Math.max(0, e.hit - dt);
    e.age += dt;
    if (e.wind > 0) {
      e.wind -= dt;
      continue;
    }
    const d = xy(e, p),
      aim = bearing(e, p),
      q = e.kind,
      boss = q === 'boss';
    let vx = 0,
      vy = 0;
    e.shot -= dt;
    if (boss) {
      const x0 = e.side === 0 ? 0.5 : e.side === 1 ? 0.755 : 0.245;
      const tx = W * (x0 + Math.sin(e.age * 0.72 + e.side) * (e.side === 0 ? 0.28 : 0.115));
      const ty = H * (0.31 + 0.12 * Math.sin(e.age * 0.91 + e.side));
      vx = (tx - e.x) * 1.26;
      vy = (ty - e.y) * 1.3;
      if (e.shot <= 0) bossFire(e);
      if (e.burst > 0 && (e.burstT -= dt) <= 0) {
        fan(e, e.lock, 3, 0.34, 210, '#ff496b');
        e.lock += 0.15;
        e.burst--;
        e.burstT = 0.118;
      }
      if (e.warn > 0) {
        e.warn -= dt;
        if (e.warn <= 0) {
          fan(e, e.lock, 5, 0.102, 340, '#ff3a62');
          fan(e, e.lock, 5, 0.102, 258, '#ff9154');
          mixer.fx('blast', 0.32, 0.88);
        }
      }
    } else if (q === 'lancer' && (e.charge > 0 || e.warn > 0 || e.shot <= 0)) {
      if (e.charge > 0) {
        vx = 415 * Math.cos(e.lock);
        vy = 415 * Math.sin(e.lock);
        e.charge -= dt;
        particles(e.x, e.y, '#ff7733', 1, 32, 0.27);
      } else if (e.warn > 0) {
        e.warn -= dt;
        if (e.warn <= 0) {
          e.charge = 0.69;
          e.shot = rand(2.2, 3.15);
          mixer.fx('boost', 0.22, 1.3);
        }
      } else {
        e.lock = aim;
        e.warn = 0.72;
      }
    } else {
      let f = 1,
        strafe = Math.sin(e.age * 2.35 + e.phase) * 0.55;
      if (q === 'gunner' || q === 'tank') {
        f = clamp((d - (q === 'gunner' ? 212 : 154)) / 70, -0.8, 1);
        strafe = e.turn * 0.69;
        if (e.shot <= 0) {
          if (q === 'tank') fan(e, aim, 5, 0.24, 131 + lv * 3, '#ff8d34');
          else fan(e, aim, lv > 8 ? 2 : 1, 0.18, 146 + lv * 4);
          e.shot = rand(2.0, 3.2) - lv * 0.045;
        }
      } else if (q === 'prism') {
        strafe = Math.cos(e.age * 2.4) * 0.75;
        if (e.shot <= 0) {
          fan(e, aim, 5, TAU / 5, 137, '#ff6099');
          e.shot = 3.35;
        }
      }
      vx = (Math.cos(aim) * f - Math.sin(aim) * strafe) * e.speed;
      vy = (Math.sin(aim) * f + Math.cos(aim) * strafe) * e.speed;
    }
    if (!boss && e.charge <= 0 && e.warn <= 0)
      for (const z of g.foes) {
        if (z === e || z.dead) continue;
        const dd = xy(z, e),
          min = z.r + e.r + 14;
        if (dd > 0 && dd < min) {
          vx += ((e.x - z.x) / dd) * (min - dd) * 3;
          vy += ((e.y - z.y) / dd) * (min - dd) * 3;
        }
      }
    e.vx = vx;
    e.vy = vy;
    e.x = clamp(e.x + vx * dt, e.r, W - e.r);
    e.y = clamp(e.y + vy * dt, arenaTop() + e.r, bottom() - e.r);
    e.a = turn(e.a, e.charge > 0 || e.warn > 0 ? e.lock : aim, Math.min(dt * 10, 1));
    if (xy(e, p) < e.r + p.r + (p.dash > 0 ? 9 : -1)) {
      if (p.dash > 0) {
        if (!p.rammed.has(e)) {
          hitEnemy(e, 9 + 4 * (g.build.phaser || 0), 'dash');
          p.rammed.add(e);
        }
      } else {
        hurt();
        if (!boss) {
          if (p.boosts.shield) hitEnemy(e, 100, 'shield');
          else if (!e.dead) {
            e.x -= Math.cos(aim) * 28;
            e.y -= Math.sin(aim) * 28;
          }
        }
      }
    }
  }
}
function out(v, pad = 30) {
  return v.x < -pad || v.x > W + pad || v.y < -pad || v.y > H + pad;
}
function projectiles(dt, enemyDt) {
  const g = run,
    p = g.p;
  for (const b of g.bolts) {
    if (b.seek) {
      const e = closest(b, b.hit);
      if (e) b.a = turn(b.a, bearing(b, e), Math.min(1, dt * 10));
    }
    b.x += Math.cos(b.a) * b.speed * dt;
    b.y += Math.sin(b.a) * b.speed * dt;
    b.t -= dt;
    for (const e of g.foes) {
      if (e.dead || e.wind > 0 || b.hit.includes(e) || xy(e, b) > e.r + b.r) continue;
      if (b.nova) {
        b.t = 0;
        break;
      }
      hitEnemy(e, b.dmg, 'laser');
      b.hit.push(e);
      if (b.hit.length > b.pierce) {
        b.t = 0;
        break;
      }
    }
    if (b.nova && (b.t <= 0 || out(b, 0))) {
      b.t = 0;
      detonate(b);
    }
  }
  for (const b of g.bad) {
    b.x += b.vx * enemyDt;
    b.y += b.vy * enemyDt;
    b.t -= enemyDt;
    if (b.t > 0 && xy(p, b) < b.r + p.r + (p.boosts.shield ? 16 : 0)) {
      hurt();
      b.t = 0;
      particles(b.x, b.y, b.c, 5, 54, 0.22);
    }
  }
  g.bad = g.bad.filter((b) => b.t > 0 && !out(b));
  g.bolts = g.bolts.filter((b) => b.t > 0 && !out(b));
  g.foes = g.foes.filter((e) => !e.dead);
}
function goodies(dt) {
  const g = run;
  for (const b of g.items) {
    b.t -= dt;
    b.age += dt;
    let d = xy(g.p, b);
    if (d < 32) {
      pickup(b.id, b.x, b.y);
      b.t = 0;
    } else if (d < 98 + 45 * (save.mods.mag || 0)) {
      const a = bearing(b, g.p);
      b.x += Math.cos(a) * dt * 355;
      b.y += Math.sin(a) * dt * 355;
    }
  }
  g.items = g.items.filter((b) => b.t > 0);
}
function visuals(dt) {
  const g = run;
  for (const v of g.particles) {
    v.x += v.vx * dt;
    v.y += v.vy * dt;
    v.t -= dt;
    v.vx *= 1 - dt * 2.3;
    v.vy *= 1 - dt * 2.3;
  }
  for (const r of g.rings) r.t -= dt;
  for (const t of g.texts) {
    t.t -= dt;
    t.y -= dt * 36;
  }
  g.rings = g.rings.filter((r) => r.t > 0);
  g.particles = g.particles.filter((pt) => pt.t > 0);
  g.texts = g.texts.filter((t) => t.t > 0);
  g.shake = Math.max(0, g.shake - 24 * dt);
  g.flash = Math.max(0, g.flash - dt);
  g.banner = Math.max(0, g.banner - dt);
}
// Commit the whole choice screen before the victory animation. Reloading cannot
// reroll the cards or undo a clear. Ship ranks bought here apply to the next level.
function upgradeCheckpoint(g) {
  const available = Object.keys(perks).filter((id) => (g.build[id] || 0) < perks[id][3]);
  const offered = [];
  while (offered.length < 3 && available.length) {
    const i = Math.floor(Math.random() * available.length);
    offered.push(available.splice(i, 1)[0]);
  }
  if (g.p.hp <= 2 && !offered.includes('hull') && available.includes('hull')) offered[2] = 'hull';
  if (g.level === 1 && !offered.includes('wing')) offered[0] = 'wing';
  return {
    level: g.level,
    score: g.score,
    down: g.down,
    rescue: g.rescue,
    build: g.build,
    hp: g.p.hp,
    max: g.p.max,
    damage: g.damage,
    bonus: g.bonus,
    cores: g.cores,
    offered,
  };
}
function victory() {
  const g = run;
  g.mode = 'won';
  g.delay = g.boss ? 1.65 : 1.12;
  for (const e of g.foes) explode(e);
  g.foes = [];
  g.bad = [];
  g.bolts = [];
  const prev = g.score;
  addScore(400 * g.level + (g.damage === 0 ? 1000 : 0));
  g.bonus = g.score - prev;
  g.cores += 6;
  save.cores += 6;
  if (!g.damage) earn('clean');
  if (g.boss) earn('s' + g.level / 4);
  save.checkpoint = g.level === 12 ? null : upgradeCheckpoint(g);
  writeSave();
}
function step(dt) {
  if (page !== 'fight') return;
  const g = run;
  g.t += dt;
  visuals(dt);
  if (g.mode === 'rescue') {
    g.t -= dt;
    spacewalk(dt);
    return;
  }
  if (g.mode !== 'fight') {
    g.delay -= dt;
    if (g.mode === 'won' && g.boss && Math.random() < dt * 7) {
      const x = rand(W * 0.3, W * 0.7),
        y = rand(H * 0.1, H * 0.58);
      particles(x, y, '#ffc642', 24, 210, 0.85);
      ring(x, y, '#ff6f66', 60);
    }
    if (g.delay <= 0) finishLevel(g.mode === 'won');
    return;
  }
  if (g.chainLeft > 0 && (g.chainLeft -= dt) <= 0) {
    g.chain = 0;
    g.mult = 1;
  }
  const slow = g.p.boosts.freeze ? 0.42 : 1;
  populate(dt);
  pilot(dt);
  hostiles(dt * slow);
  if (g.mode !== 'fight') return;
  projectiles(dt, dt * slow);
  if (g.mode !== 'fight') return;
  goodies(dt);
  g.driftX += g.p.vx * dt * 0.045;
  g.driftY += g.p.vy * dt * 0.045;
  if (!g.foes.length) g.spawnAt = Math.min(g.spawnAt, g.t + 0.48);
  if (g.mode === 'fight' && (g.boss ? g.kills >= g.bossCount : g.kills >= g.total && !g.foes.length))
    victory();
}
