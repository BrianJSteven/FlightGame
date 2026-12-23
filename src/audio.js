'use strict';
// Decode the bundled recordings on a user gesture. No fetch is needed on file://.
const mixer = (() => {
  const tracks = {
    orbit: 'assets/orbit.mp3',
    zap: 'assets/zap.mp3',
    blast: 'assets/blast.mp3',
    prize: 'assets/prize.mp3',
    boost: 'assets/boost.mp3',
  };
  const bytes = {},
    audioBuffers = {},
    lastPlayed = {};
  let ctx,
    bus,
    melody,
    musicGain,
    playing = false,
    paused = false;
  async function decode(id) {
    try {
      if (!bytes[id]) {
        const link = tracks[id];
        if (link.indexOf('data:') === 0) {
          const str = atob(link.split(',')[1]);
          bytes[id] = Uint8Array.from(str, (c) => c.charCodeAt(0)).buffer;
        } else {
          bytes[id] = await (await fetch(link)).arrayBuffer();
        }
      }
      audioBuffers[id] = await ctx.decodeAudioData(bytes[id]);
      if (id === 'orbit') update();
    } catch (e) {
      /* Restricted webviews can still play the entire game silently. */
    }
  }
  function arm() {
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        bus = ctx.createGain();
        bus.connect(ctx.destination);
        musicGain = ctx.createGain();
        musicGain.connect(bus);
        for (const id of Object.keys(tracks)) decode(id);
        update();
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch (e) {}
  }
  function update() {
    if (!ctx) return;
    bus.gain.setTargetAtTime(save.mute || document.hidden ? 0 : 0.88, ctx.currentTime, 0.025);
    musicGain.gain.setTargetAtTime(save.music ? (paused ? 0.095 : 0.31) : 0, ctx.currentTime, 0.08);
    if (playing && !melody && audioBuffers.orbit) {
      melody = ctx.createBufferSource();
      melody.buffer = audioBuffers.orbit;
      melody.loop = true;
      melody.connect(musicGain);
      melody.start();
    } else if (!playing && melody) {
      melody.stop();
      melody = null;
    }
  }
  function fx(id, gain = 0.32, rate = 1) {
    if (!ctx || !audioBuffers[id] || save.mute || document.hidden) return;
    if (ctx.currentTime - lastPlayed[id] < (id === 'blast' ? 0.05 : 0.036)) return;
    lastPlayed[id] = ctx.currentTime;
    const one = ctx.createBufferSource(),
      vol = ctx.createGain();
    one.buffer = audioBuffers[id];
    one.playbackRate.value = rate;
    vol.gain.value = gain;
    one.connect(vol);
    vol.connect(bus);
    one.start();
  }
  return {
    arm,
    fx,
    update,
    mode: (run, dim = false) => {
      playing = run;
      paused = dim;
      update();
    },
  };
})();
