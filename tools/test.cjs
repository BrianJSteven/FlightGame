// Offline engine regression tests. Run with "node tools/test.cjs".
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const dummy = () => {};
const records = {};
const sandbox = vm.createContext({
  assert,
  console,
  localStorage: {
    getItem: (k) => records[k] || null,
    setItem: (k, v) => {
      records[k] = v;
    },
  },
  matchMedia: () => ({ matches: false }),
  message: dummy,
  mixer: { arm: dummy, mode: dummy, fx: dummy },
  app: { classList: { add: dummy, remove: dummy } },
  prepareSky: dummy,
});
const code = ['art', 'game']
  .map((f) => readFileSync(join(__dirname, '..', 'src', f + '.js'), 'utf8'))
  .join('\n');
function checks() {
  function clearInputs() {
    input.keys.clear();
    input.ability = '';
    input.nova = false;
    input.fire = false;
  }
  function showArena() {
    page = 'fight';
  }
  function finishLevel(w) {
    page = w ? 'win' : 'loss';
  }
  function upgradeMenu() {
    page = 'pick';
  }
  Object.assign(globalThis, { clearInputs, showArena, finishLevel, upgradeMenu });
  function advance(t) {
    for (let i = 0; i < Math.round(t * 120); i++) step(1 / 120);
  }
  function loseHull() {
    run.p.hp = 1;
    run.p.inv = 0;
    hurt();
  }
  Math.random = randSeed(3701);
  begin();
  assert.equal(run.level, 1);
  assert.equal(run.p.hp, 5);
  input.keys.add('Space');
  advance(28);
  assert.equal(page, 'win');
  assert.ok(save.score > 0);
  assert.ok(save.medals.includes('first'));
  const cleared = JSON.parse(localStorage.getItem(STORE)).checkpoint;
  assert.equal(cleared.offered.length, 3);
  assert.equal(new Set(cleared.offered).size, 3);
  assert.ok(cleared.offered.includes('wing'));
  resumeCheck();
  assert.equal(page, 'pick');
  begin(2, cleared.score, { wing: 1 });
  save.mods.hull = 1;
  resumeCheck();
  assert.equal(run.p.hp, 6);
  assert.equal(run.score, cleared.score);
  assert.equal(run.build.wing, 1);
  assert.ok(run.rescue);
  loseHull();
  assert.equal(run.mode, 'rescue');
  advance(6.2);
  assert.equal(page, 'loss');
  resumeCheck();
  loseHull();
  input.mx = run.pod.x;
  input.my = run.pod.y;
  input.fire = true;
  for (let i = 0; i < 660 && run.mode === 'rescue'; i++) step(1 / 120);
  assert.equal(run.p.hp, 3);
  assert.equal(run.rescue, false);
  loseHull();
  advance(1.1);
  assert.equal(page, 'loss');
  begin(3);
  for (const id of Object.keys(drops)) pickup(id, run.p.x, run.p.y);
  assert.equal(Object.keys(run.p.boosts).length, 5);
  hurt();
  assert.equal(run.p.hp, run.p.max);
  save.size = 1;
  const radius = tuneSize(),
    cd = novaCD();
  save.size = 5;
  assert.ok(tuneSize() > radius && novaCD() > cd);
  begin(3);
  const center = { x: W / 2, y: H / 2 };
  for (let i = 0; i < 3; i++) newFoe('scout', center).wind = 0;
  fireRed(run.foes[0], 0, 1);
  detonate(center);
  assert.equal(run.kills, 3);
  assert.equal(run.bad[0].t, 0);
  assert.ok(save.medals.includes('nova'));
  begin(3);
  input.ability = 'dash';
  advance(0.04);
  assert.ok(run.p.dash > 0 && run.p.dc > 0);
  for (let level = 1; level <= stages.length; level++) {
    begin(level, 0, { wing: 1 }, null, 0, false);
    advance(0.2);
    assert.ok(run.foes.length);
    if (level % 4 === 0)
      assert.equal(run.foes.filter((e) => e.kind === 'boss').length, level === 8 ? 2 : 1);
    // Exercise every spawn, split enemy, and completion path at high damage.
    for (let i = 0; i < 120 * 100 && page === 'fight'; i++) {
      if (run.mode === 'fight') for (const e of run.foes) hitEnemy(e, 10000, 'laser');
      step(1 / 120);
    }
    assert.equal(page, 'win', 'stage ' + level + ' stalled');
    if (level < 12) assert.equal(save.checkpoint.rescue, false);
  }
  assert.equal(save.checkpoint, null);
  for (const id of ['s1', 's2', 's3']) assert.ok(save.medals.includes(id));
  console.log('PASS · campaign, checkpoints, upgrades, power-ups, rescue, cooldowns, bosses, achievements');
}
vm.runInContext(code + '\n' + checks.toString() + '\nchecks()', sandbox, { timeout: 15000 });
