// STARFALL SURVEY — synthesized sound: no audio files, all WebAudio.
// One clear job: every beep, chime and hum the game makes, plus a slow
// ambient pad that keeps the cockpit feeling like deep space.

export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    muted: false,
    padNodes: null,
  };

  /** Start the audio graph. Only call from a user gesture. */
  audio.unlock = function unlock() {
    if (audio.ctx) {
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audio.ctx = new Ctx();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.5;
      audio.master.connect(audio.ctx.destination);
      audio.startPad();
    } catch (err) {
      audio.ctx = null; // no audio on this browser; the game plays silent
    }
  };

  audio.toggleMute = function toggleMute() {
    audio.muted = !audio.muted;
    if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.5;
    return audio.muted;
  };

  /** A slow two-oscillator pad with a wandering filter: the room tone. */
  audio.startPad = function startPad() {
    const ctx = audio.ctx;
    if (!ctx) return;
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.connect(gain);
    gain.connect(audio.master);
    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.value = 55;
    const oscB = ctx.createOscillator();
    oscB.type = 'sine';
    oscB.frequency.value = 82.4;
    const oscC = ctx.createOscillator();
    oscC.type = 'triangle';
    oscC.frequency.value = 110.3;
    const gainC = ctx.createGain();
    gainC.gain.value = 0.25;
    oscA.connect(filter);
    oscB.connect(filter);
    oscC.connect(gainC);
    gainC.connect(filter);
    oscA.start();
    oscB.start();
    oscC.start();
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 160;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    audio.padNodes = { gain };
  };

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    const ctx = audio.ctx;
    if (!ctx || audio.muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, when = 0) {
    const ctx = audio.ctx;
    if (!ctx || audio.muted) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    src.start(t0);
  }

  /** Short blip when a scan pulse goes out. */
  audio.pulse = function pulse() {
    tone(880, 0.16, 'sine', 0.12, 0, 440);
    tone(1320, 0.1, 'sine', 0.05);
  };

  /** Rising tick while a survey is filling. */
  audio.scanTick = function scanTick(progress) {
    tone(520 + progress * 420, 0.07, 'square', 0.035);
  };

  /** The chime when a world is charted: a little major arpeggio. */
  audio.charted = function charted() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.5, 'sine', 0.14, i * 0.07));
    noise(0.25, 0.05, 6000);
  };

  /** Deep two-note chime for an anomaly — rarer, richer. */
  audio.anomaly = function anomaly() {
    [392, 587.33, 880, 1174.66, 1567.98].forEach((f, i) => tone(f, 0.7, 'triangle', 0.1, i * 0.09));
  };

  /** Dull thud plus crunch when the hull takes a hit. */
  audio.hit = function hit() {
    tone(120, 0.25, 'sawtooth', 0.2, 0, 55);
    noise(0.2, 0.22, 900);
  };

  /** Soft click for menus and upgrade picks. */
  audio.click = function click() {
    tone(660, 0.08, 'sine', 0.1);
  };

  /** Low warning warble when fuel runs low or the sun burns. */
  audio.warn = function warn() {
    tone(220, 0.3, 'square', 0.07, 0, 180);
  };

  /** Fanfare when a sector is complete. */
  audio.sectorClear = function sectorClear() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, i * 0.08));
  };

  /** Sad falling line for game over. */
  audio.gameOver = function gameOver() {
    [392, 329.63, 261.63, 196].forEach((f, i) => tone(f, 0.7, 'sine', 0.12, i * 0.16));
  };

  return audio;
}
