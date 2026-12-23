'use strict';
let returnPage = 'home',
  hangarFrom = 'home',
  toastTimer = 0,
  choices = [],
  stickX = 0,
  stickY = 0;
const queue = [];
const app = $('app'),
  panel = $('panel'),
  overlay = $('overlay');
const glyph = (ico) => (ico ? icon(ico) : '');
const btn = (text, act, ico = '', style = '') =>
  '<button class="btn ' +
  style +
  '" data-do="' +
  act +
  '">' +
  glyph(ico) +
  '<span>' +
  text +
  '</span></button>';
const closeBtn =
  '<button class="square exit" data-do="back" aria-label="Back">' + icon('close') + '</button>';
const header = (strap, title, allowClose = true) =>
  (allowClose ? closeBtn : '') +
  '<span class="strap">' +
  strap +
  '</span><h2 id="panelTitle">' +
  title +
  '</h2>';
const stats = (rows) =>
  '<div class="stats">' +
  rows
    .map(([a, b, c]) => '<span>' + a + '<strong class="' + (c || '') + '">' + b + '</strong></span>')
    .join('') +
  '</div>';
const actionSet = (...buttons) => '<div class="actions">' + buttons.join('') + '</div>';
const footBack = () => actionSet(btn('Back', 'back'));
function message(txt, ico = '') {
  queue.push([txt, ico]);
  if (!toastTimer) nextToast();
}
function nextToast() {
  if (!queue.length) {
    toastTimer = 0;
    return;
  }
  const [txt, ico] = queue.shift();
  $('toast').innerHTML = icon(ico) + txt;
  $('toast').classList.add('show');
  toastTimer = setTimeout(() => {
    $('toast').classList.remove('show');
    toastTimer = setTimeout(nextToast, 180);
  }, 1950);
}
function clearInputs() {
  input.keys.clear();
  input.nova = false;
  input.ability = '';
  input.fire = input.aim = false;
  releaseStick();
}
function refreshTop() {
  $('best').textContent = pad(save.score, 6);
  $('audioBtn').innerHTML = icon(save.mute ? 'muted' : 'sound');
  $('audioBtn').setAttribute('aria-label', save.mute ? 'Unmute' : 'Mute');
  $('audioBtn').setAttribute('aria-pressed', String(save.mute));
}
function home() {
  app.classList.remove('eva');
  page = 'home';
  clearInputs();
  run = null;
  app.dataset.page = 'home';
  overlay.hidden = true;
  app.classList.remove('flying');
  $('toolbar').hidden = false;
  $('home').inert = false;
  $('menu').innerHTML =
    '<button class="btn primary" data-do="start">' +
    icon('play') +
    '<span>' +
    (save.checkpoint ? 'Continue' : 'Start Game') +
    '</span>' +
    icon('dash') +
    '</button>' +
    btn('Hangar', 'hangar', 'jet') +
    btn('Achievements', 'medals', 'medal') +
    btn('How to Play', 'help', 'pad');
  mixer.mode(false);
  refreshTop();
  redraw = true;
  if (!persistent) message('Storage unavailable. Progress lasts this session.', 'lock');
}
function showArena() {
  page = 'fight';
  app.dataset.page = 'play';
  overlay.hidden = true;
  app.classList.toggle('eva', run.mode === 'rescue');
  $('toolbar').hidden = false;
  $('home').inert = true;
  app.classList.add('flying');
  arena.classList.add('active');
  app.classList.toggle('touchMode', touch);
  arena.focus({ preventScroll: true });
}
function modal(name, content, type = '') {
  clearInputs();
  page = name;
  redraw = true;
  $('toolbar').hidden = true;
  $('home').inert = true;
  overlay.hidden = false;
  arena.classList.remove('active');
  app.classList.remove('flying');
  panel.className = type;
  panel.innerHTML = content;
  panel.scrollTop = 0;
  panel.tabIndex = -1;
  panel.focus({ preventScroll: true });
}
function startMenu() {
  const c = save.checkpoint;
  if (!c) return begin();
  modal(
    'continue',
    header(c.offered ? 'Upgrade ready' : 'Checkpoint', 'Level ' + pad(c.level + (c.offered ? 1 : 0))) +
      '<p>' +
      stages[c.level - (c.offered ? 0 : 1)][0] +
      ' &nbsp;·&nbsp; ' +
      fmt(c.score) +
      ' points</p>' +
      actionSet(
        btn(c.offered ? 'Pick upgrade' : 'Resume level', 'resumeCheck', 'play', 'primary'),
        btn('New run', 'new', 'jet'),
      ),
    'compact',
  );
}
function confirmNew() {
  modal(
    'new',
    header('New run', 'Start over?', false) +
      '<p>You’ll replace the level checkpoint and reset your run upgrades. Hangar ranks, crystals, medals and your high score stay with you.</p>' +
      actionSet(btn('Keep checkpoint', 'start', '', 'primary'), btn('Start at level 1', 'begin')),
    'compact',
  );
}
function afford(id, price) {
  const rank = save.mods[id] || 0;
  return rank < 3 && save.cores >= price * (rank + 1);
}
function showHangar() {
  if (page !== 'hangar') hangarFrom = page;
  const rows = hangar
    .map(([id, name, desc, sym, cost]) => {
      const rank = save.mods[id] || 0;
      return (
        '<button class="shopRow" data-do="buy-' +
        id +
        '" ' +
        (afford(id, cost) ? '' : 'disabled') +
        '>' +
        icon(sym) +
        '<span><b>' +
        name +
        '</b><span class="desc">' +
        desc +
        '</span></span><span class="ranks">' +
        [0, 1, 2].map((k) => '<i class="' + (k < rank ? 'full' : '') + '"></i>').join('') +
        '</span><span class="buy">' +
        (rank >= 3 ? 'Max' : icon('diamond') + ' ' + cost * (rank + 1)) +
        '</span></button>'
      );
    })
    .join('');
  modal(
    'hangar',
    header('Permanent upgrades', 'Hangar') +
      '<p>Earn crystals from kills, pickups and medals. Select a rank to buy it.</p>' +
      '<div class="bank">' +
      icon('diamond') +
      ' ' +
      fmt(save.cores) +
      ' crystals</div><div class="shop">' +
      rows +
      '</div>' +
      footBack(),
  );
}
function buy(id) {
  const item = hangar.find((it) => it[0] === id);
  if (!item || !afford(id, item[4])) return;
  const rank = (save.mods[id] || 0) + 1;
  save.mods[id] = rank;
  save.cores -= rank * item[4];
  writeSave();
  earn('craft');
  const scroll = panel.scrollTop;
  showHangar();
  panel.scrollTop = scroll;
  panel.querySelector('[data-do="buy-' + id + '"]:not(:disabled)')?.focus({ preventScroll: true });
  mixer.fx('prize', 0.39);
}
function showMedals() {
  const n = save.medals.length;
  const badge = ([id, name, info, sym]) => {
    const complete = save.medals.includes(id);
    return (
      '<div class="badge ' +
      (complete ? 'lit' : '') +
      '">' +
      icon(complete ? sym : 'lock') +
      '<div><h3>' +
      name +
      '</h3><p>' +
      info +
      '</p></div></div>'
    );
  };
  modal(
    'medals',
    header(n + ' / ' + medals.length + ' unlocked', 'Achievements') +
      stats([
        ['Total kills', fmt(save.kills)],
        ['Power-ups', fmt(save.items)],
        ['Best level', save.bestStage || '-'],
        ['Per medal', '+5 ♦', 'gold'],
      ]) +
      '<div class="badges">' +
      medals.map(badge).join('') +
      '</div>' +
      footBack(),
    'wide',
  );
}
function help() {
  if (page === 'pause' || page === 'home') returnPage = page;
  const rows = touch
    ? [
        ['Move', 'Drag anywhere on the field'],
        ['Fire', 'Your ship fires at the nearest target.'],
        ['Dash', 'Tap the blue arrows to dodge or ram.'],
        ['Nova', 'Tap the purple burst to blast a group.'],
        ['Pause', 'Use the pause icon to change shot size and fuse.'],
      ]
    : [
        ['Move', 'WASD or arrow keys'],
        ['Auto-aim', 'Hold Space to fire at the nearest enemy.'],
        ['Aim + fire', 'Hold left mouse. Press F to toggle auto-fire.'],
        ['Dash', 'Shift or Q. Dodge bullets and ram ships.'],
        ['Nova', 'Right-click to aim or press E for a smart shot.'],
        ['Pause', 'Esc or P for settings. M for sound. G for classic visuals.'],
      ];
  modal(
    'help',
    header('Flight manual', 'How to play') +
      '<p>Clear all 12 levels. Beat a flagship every fourth level. After each victory, choose one upgrade for this run.</p>' +
      '<div class="keysTable">' +
      rows
        .map(([title, body]) => '<div><b>' + title + '</b><span class="desc">' + body + '</span></div>')
        .join('') +
      '</div>' +
      '<h3>Collect power-ups</h3><div class="lootGuide">' +
      Object.values(drops)
        .map(
          ([n, c, ic, d]) =>
            '<span style="color:' +
            c +
            '">' +
            icon(ic) +
            n +
            '<small>' +
            (d ? d + 's' : '+2 HP') +
            '</small></span>',
        )
        .join('') +
      '</div>' +
      '<p>Fly near pickups to collect them. Chain kills within 3.3 seconds to build a ×5 combo. A nova clears bullets inside its blast.</p>' +
      '<p class="rescueNote"><b>SpaceWalk</b> gives you one rescue per run. If your ship breaks, steer the pilot to the green pod before time runs out.</p>' +
      footBack(),
  );
}
function pause() {
  if (!run || page !== 'fight' || !['fight', 'rescue'].includes(run.mode)) return;
  writeSave();
  mixer.mode(true, true);
  pausePanel();
}
function pausePanel() {
  const g = run;
  const slider = (id, title) =>
    '<label class="slider">' +
    title +
    '<input id="' +
    id +
    '" type="range" min="1" max="5" step="1" value="' +
    save[id] +
    '" aria-label="' +
    title +
    '"><output id="' +
    id +
    'Out"></output></label>';
  const check = (id, name, v) =>
    '<button class="tune" data-do="' +
    id +
    '" aria-pressed="' +
    v +
    '">' +
    name +
    ' <b>' +
    (v ? 'On' : 'Off') +
    '</b></button>';
  modal(
    'pause',
    header('Level ' + pad(g.level) + ' / ' + stages[g.level - 1][0], 'Paused') +
      '<div class="tunes">' +
      slider('size', 'Size') +
      slider('fuse', 'Fuse') +
      '<p id="novaDesc"></p></div>' +
      '<div class="switches">' +
      (!touch ? check('auto', 'Auto-fire', save.auto) : '') +
      check('mute', 'Sound', !save.mute) +
      check('music', 'Music', save.music) +
      check('motion', 'Less motion', save.reduced) +
      check('classic', 'Classic look', save.classic) +
      '</div>' +
      actionSet(
        btn('Resume', 'resume', 'play', 'primary'),
        btn('How to play', 'help', 'pad'),
        btn('Save + exit', 'leave'),
      ) +
      '<p class="exitNote">Exit saves progress to the start of this level.</p>',
    'compact',
  );
  updateTune();
}
function updateTune() {
  $('sizeOut').value = save.size + '/5';
  $('fuseOut').value = tuneFuse().toFixed(2) + 's';
  $('novaDesc').textContent =
    'Nova radius ' +
    Math.round(tuneSize() * (1 + (run.build.mine || 0) * 0.2)) +
    ' · Reload ' +
    novaCD().toFixed(1) +
    's. Larger blasts reload more slowly. A longer fuse extends range.';
}
function resume() {
  if (!run) return;
  clearInputs();
  mixer.mode(true);
  showArena();
}
function finishLevel(won) {
  const g = run,
    complete = won && g.level === 12;
  clearInputs();
  writeSave();
  mixer.mode(true, true);
  if (won) mixer.fx('prize', 0.47, 1.03);
  if (!won || complete) {
    const title = complete ? 'Galaxy saved' : 'Ship lost';
    modal(
      'end',
      header(
        complete ? 'Campaign complete' : 'Level ' + pad(g.level) + ' / ' + stages[g.level - 1][0],
        title,
        false,
      ) +
        '<div class="resultIcon">' +
        icon(complete ? 'cup' : 'jet') +
        '</div><h2 class="gold">' +
        fmt(g.score) +
        '</h2>' +
        '<p>' +
        (g.score > g.prevBest ? 'New high score!' : 'High score · ' + fmt(save.score)) +
        '</p>' +
        stats([
          ['Kills', fmt(g.down)],
          ['Level', g.level],
          ['Crystals', fmt(save.cores)],
        ]) +
        actionSet(
          complete
            ? btn('Play again', 'begin', 'play', 'primary')
            : btn('Retry level', 'resumeCheck', 'play', 'primary'),
          btn('Main menu', 'home'),
        ),
      'compact',
    );
    return;
  }
  upgradeMenu();
}
function upgradeMenu() {
  const g = save.checkpoint;
  if (!g?.offered) return home();
  choices = g.offered;
  const max = hullMax(g.build),
    hp = g.hp + max - g.max;
  const cards = choices
    .map((id, i) => {
      let [name, desc, sym] = perks[id];
      if (id === 'split' && g.build.split) desc = 'Fire two angled bolts every second volley.';
      return (
        '<button class="perk" data-do="perk-' +
        id +
        '"><span class="order">0' +
        (i + 1) +
        '</span>' +
        icon(sym) +
        '<span class="perkInfo"><b>' +
        name +
        '</b><span class="desc">' +
        desc +
        '</span></span><span class="perkRank">Rank ' +
        ((g.build[id] || 0) + 1) +
        '</span></button>'
      );
    })
    .join('');
  modal(
    'pick',
    header(
      'Level ' + pad(g.level) + ' clear' + (!g.damage ? '  /  Flawless' : ''),
      'Choose an upgrade',
      false,
    ) +
      stats([
        ['Score', fmt(g.score), 'gold'],
        ['Clear bonus', '+' + fmt(g.bonus)],
        ['Hull', hp + '/' + max],
        ['Crystals', '+' + g.cores],
      ]) +
      '<div class="perks">' +
      cards +
      '</div><p>Pick one for the rest of this run. You’ll also recover ' +
      (g.level % 4 === 0 ? 'all hull.' : '1 hull.') +
      '</p>' +
      '<div class="upnext">Next   /   ' +
      pad(g.level + 1) +
      '   ' +
      stages[g.level][0] +
      '</div>' +
      '<div class="between">' +
      btn('Hangar', 'hangar', 'jet') +
      btn('Save + exit', 'leave') +
      '</div>',
    'wide',
  );
}
function takePerk(id) {
  if (page !== 'pick' || !choices.includes(id)) return;
  const g = save.checkpoint,
    b = { ...g.build };
  b[id] = (b[id] || 0) + 1;
  const hp = g.hp + hullMax(b) - g.max + 1;
  begin(g.level + 1, g.score, b, id === 'hull' || g.level % 4 === 0 ? null : hp, g.down, g.rescue);
}
function back() {
  if (page === 'pause') resume();
  else if (page === 'help' && returnPage === 'pause') pausePanel();
  else if (page === 'new') startMenu();
  else if (page === 'hangar' && hangarFrom === 'pick') upgradeMenu();
  else if (!['pick', 'fight', 'home', 'end'].includes(page)) home();
}
function toggle(id) {
  const s = id === 'motion' ? 'reduced' : id;
  save[s] = !save[s];
  writeSave();
  refreshTop();
  mixer.update();
  redraw = true;
  if (s === 'classic') app.classList.toggle('classic', save.classic);
  const el = panel.querySelector('[data-do="' + id + '"]');
  if (el) {
    let v = s === 'mute' ? !save[s] : save[s];
    el.setAttribute('aria-pressed', v);
    el.querySelector('b').textContent = v ? 'On' : 'Off';
  }
}
function handleAction(act) {
  mixer.arm();
  if (act.startsWith('buy-')) {
    buy(act.slice(4));
    return;
  }
  if (act.startsWith('perk-')) {
    takePerk(act.slice(5));
    return;
  }
  if (['auto', 'mute', 'music', 'motion', 'classic'].includes(act)) {
    toggle(act);
    return;
  }
  const actions = {
    start: startMenu,
    begin: () => begin(),
    new: confirmNew,
    home,
    hangar: showHangar,
    medals: showMedals,
    help,
    pause,
    back,
    resume,
    resumeCheck,
    leave: () => {
      writeSave();
      home();
    },
  };
  if (actions[act]) {
    if (!['start', 'begin', 'resumeCheck', 'resume'].includes(act)) mixer.fx('zap', 0.102, 1.9);
    actions[act]();
  }
}
function releaseStick() {
  input.stickId = null;
  input.touchX = input.touchY = 0;
  $('stick').removeAttribute('style');
  $('stick').firstChild.style.transform = '';
}
function moveStick(e) {
  const dx = e.clientX - stickX,
    dy = e.clientY - stickY,
    mag = Math.hypot(dx, dy),
    radius = $('stick').offsetWidth * 0.35,
    f = Math.max(mag, radius, 1);
  input.touchX = dx / f;
  input.touchY = dy / f;
  $('stick').firstChild.style.transform =
    'translate(' + input.touchX * radius + 'px,' + input.touchY * radius + 'px)';
}
function updateTouchHUD(p) {
  const update = (id, cd, total, name) => {
    const el = $(id),
      s = cd > 0 ? cd.toFixed(1) : name,
      o = el.lastChild;
    if (o.textContent !== s) o.textContent = s;
    el.style.setProperty('--charge', (1 - cd / total) * 360 + 'deg');
    el.classList.toggle('wait', !!cd);
  };
  update('dashTouch', p.dc, dashCD(), 'Dash');
  update('bombTouch', p.nc, novaCD(), 'Nova');
}
function mousePoint(e) {
  const box = arena.getBoundingClientRect();
  input.mx = ((e.clientX - box.left) * W) / box.width;
  input.my = ((e.clientY - box.top) * H) / box.height;
  input.aim = true;
}
function controls() {
  for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-do]');
    if (b && !b.disabled) handleAction(b.dataset.do);
  });
  document.addEventListener('input', (e) => {
    if (!['size', 'fuse'].includes(e.target.id)) return;
    save[e.target.id] = Number(e.target.value);
    updateTune();
    writeSave();
  });
  $('pauseBtn').onclick = pause;
  $('audioBtn').onclick = () => {
    mixer.arm();
    toggle('mute');
    if (!save.mute) mixer.fx('prize', 0.24);
  };
  if (!app.requestFullscreen || !document.fullscreenEnabled) $('fullBtn').hidden = true;
  $('fullBtn').onclick = async () => {
    try {
      if (!document.fullscreenElement) await app.requestFullscreen();
      else await document.exitFullscreen();
    } catch (e) {
      message('Full screen unavailable in this window', 'expand');
    }
    if (page === 'fight') arena.focus();
  };
  document.addEventListener('fullscreenchange', () => {
    const full = !!document.fullscreenElement;
    $('fullBtn').innerHTML = icon(full ? 'shrink' : 'expand');
    $('fullBtn').setAttribute('aria-label', full ? 'Exit full screen' : 'Enter full screen');
    resize();
  });
  $('dashTouch').innerHTML = icon('dash') + '<span>Dash</span>';
  $('bombTouch').innerHTML = icon('nova') + '<span>Nova</span>';
  $('dashTouch').onpointerdown = (e) => {
    e.preventDefault();
    input.ability = 'dash';
  };
  $('bombTouch').onpointerdown = (e) => {
    e.preventDefault();
    input.nova = true;
  };
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch' && !touch) {
        touch = true;
        app.classList.add('touchMode');
        resize();
      }
      if (
        e.pointerType === 'mouse' &&
        touch &&
        e.target === arena &&
        !matchMedia('(pointer:coarse)').matches
      ) {
        touch = false;
        app.classList.remove('touchMode');
        resize();
      }
      mixer.arm();
    },
    { capture: true },
  );
  arena.oncontextmenu = (e) => e.preventDefault();
  arena.onpointerdown = (e) => {
    if (page !== 'fight') return;
    arena.focus();
    arena.setPointerCapture(e.pointerId);
    if (e.pointerType === 'touch') {
      if (input.stickId !== null) return;
      stickX = e.clientX;
      stickY = e.clientY;
      input.stickId = e.pointerId;
      Object.assign($('stick').style, { left: stickX + 'px', top: stickY + 'px', opacity: 0.95 });
    } else {
      mousePoint(e);
      if (e.button === 0) input.fire = true;
      if (e.button === 2) input.nova = 'aim';
    }
  };
  // A second mouse button does not dispatch pointerdown while the first is held.
  arena.addEventListener('mousedown', (e) => {
    if (page !== 'fight' || touch) return;
    mousePoint(e);
    if (e.button === 2) input.nova = 'aim';
    if (e.button === 0) input.fire = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (!e.button) input.fire = false;
  });
  arena.onpointermove = (e) => {
    if (page !== 'fight') return;
    if (e.pointerType === 'touch') {
      if (input.stickId === e.pointerId) moveStick(e);
    } else mousePoint(e);
  };
  arena.onpointerleave = () => {
    if (!input.fire) input.aim = false;
  };
  const stop = (e) => {
    if (e.pointerType === 'touch') {
      if (e.pointerId === input.stickId) releaseStick();
    } else input.fire = false;
  };
  window.addEventListener('pointerup', stop);
  window.addEventListener('pointercancel', stop);
  window.addEventListener('blur', () => {
    clearInputs();
    pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pause();
      writeSave();
    }
    mixer.update();
  });
  window.addEventListener('pagehide', writeSave);
  window.addEventListener('resize', resize);
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('keydown', (e) => {
    const k = e.code;
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (k === 'KeyM') {
      if (!e.repeat) $('audioBtn').click();
      return;
    }
    if (page === 'fight') {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'Enter'].includes(k))
        e.preventDefault();
      input.keys.add(k);
      if (e.repeat) return;
      if (['Escape', 'KeyP'].includes(k)) pause();
      if (['KeyQ', 'ShiftLeft', 'ShiftRight'].includes(k)) input.ability = 'dash';
      if (k === 'KeyE') input.nova = true;
      if (k === 'KeyG') {
        toggle('classic');
        message(save.classic ? 'Classic look' : 'Starfall look', 'jet');
      }
      if (k === 'KeyF') {
        toggle('auto');
        message('Auto-fire ' + (save.auto ? 'On' : 'Off'), 'target');
      }
      return;
    }
    if (e.repeat) return;
    if (k === 'Escape' || (k === 'KeyP' && page === 'pause')) {
      e.preventDefault();
      back();
      return;
    }
    if (page === 'pick' && ['Digit1', 'Digit2', 'Digit3'].includes(k)) {
      takePerk(choices[Number(k.at(-1)) - 1]);
      return;
    }
    if (e.target.tagName === 'INPUT' && !['Enter', 'Tab'].includes(k)) return;
    const list = Array.from(
      (page === 'home' ? $('menu') : panel).querySelectorAll('button:not(:disabled),input'),
    ).filter((v) => !v.hidden);
    if (k === 'Tab' && !overlay.hidden) {
      e.preventDefault();
      const p = list.indexOf(document.activeElement);
      list[loop(p + (e.shiftKey ? -1 : 1), list.length)]?.focus();
      return;
    }
    const nav = list.filter((b) => b.tagName !== 'INPUT' && !b.classList.contains('exit'));
    const defaultButton = page === 'pause' ? panel.querySelector('[data-do="resume"]') : nav[0];
    if (k.startsWith('Arrow')) {
      e.preventDefault();
      const v = nav.indexOf(document.activeElement),
        next = k === 'ArrowUp' || k === 'ArrowLeft' ? -1 : 1;
      const b = nav[loop((v < 0 && page !== 'home' && next > 0 ? -1 : Math.max(v, 0)) + next, nav.length)];
      b?.focus();
      return;
    }
    if (k === 'Space' || k === 'Enter') {
      e.preventDefault();
      if (document.activeElement?.tagName === 'BUTTON' && !document.activeElement.closest('[hidden]'))
        document.activeElement.click();
      else defaultButton?.click();
    }
  });
}
let stamp = 0,
  lag = 0,
  lastMenu = -1;
function frame(now) {
  const dt = Math.max(0, Math.min(0.1, (now - stamp) / 1000));
  stamp = now;
  if (app.dataset.page === 'home') {
    if ((!save.reduced || redraw || lastMenu < 0) && now - lastMenu > 32) {
      redraw = false;
      lastMenu = now;
      titleFX(save.reduced ? 0 : now * 0.001);
    }
  } else if (page === 'fight') {
    lag += dt;
    while (lag >= 1 / 120 && page === 'fight') {
      step(1 / 120);
      lag -= 1 / 120;
    }
    draw();
  } else if (run) {
    lag = 0;
    if (redraw) {
      draw();
      redraw = false;
    }
  }
  requestAnimationFrame(frame);
}
controls();
app.classList.toggle('classic', save.classic);
resize();
logo();
home();
titleFX(0);
requestAnimationFrame(frame);
