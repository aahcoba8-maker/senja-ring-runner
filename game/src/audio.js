// Procedural sound: prop engine, slipstream wind, ring chime, stall horn.
// Everything is synthesised — the game ships no audio files.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let windGain = null;
  let muted = false;

  function start() {
    if (ctx) { ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0.0;
    engineOsc.connect(engineFilter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();

    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noise;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 900;
    windGain = ctx.createGain();
    windGain.gain.value = 0.0;
    windSrc.connect(windFilter).connect(windGain).connect(ctx.destination);
    windSrc.start();
  }

  function update(plane) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    engineOsc.frequency.setTargetAtTime(52 + plane.throttle * 96, t, 0.08);
    engineGain.gain.setTargetAtTime(
      plane.crashed ? 0 : 0.018 + plane.throttle * 0.05, t, 0.1);
    windGain.gain.setTargetAtTime(
      Math.min(0.09, plane.speed / 1600), t, 0.15);
  }

  function tone(freq, dur, gain, type = 'sine', when = 0) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const t = ctx.currentTime + when;
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  return {
    start,
    update,
    ringChime(combo) {
      tone(784, 0.35, 0.12);
      tone(1175, 0.45, 0.1, 'sine', 0.09);
      if (combo >= 3) tone(1568, 0.5, 0.09, 'sine', 0.18);
    },
    stallHorn() { tone(196, 0.22, 0.07, 'square'); },
    touchdown() { tone(98, 0.3, 0.16, 'triangle'); tone(65, 0.4, 0.12, 'triangle', 0.05); },
    toggleMute() {
      muted = !muted;
      if (muted && engineGain) engineGain.gain.value = 0;
      if (muted && windGain) windGain.gain.value = 0;
      return muted;
    },
    get muted() { return muted; },
  };
}
