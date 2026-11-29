// audio.js — all sound is synthesized with WebAudio; there are no audio
// files. Short oscillator / filtered-noise envelopes make the whooshes,
// punches, blocks, specials, the round bell and the little fanfares.
// The context is created lazily on the first user gesture (browser policy),
// and M toggles a master mute remembered for the session.

let ctx = null;
let master = null;
let muted = false;

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master && ctx) master.gain.setValueAtTime(muted ? 0 : 0.5, ctx.currentTime);
  return muted;
}

export function isMuted() {
  return muted;
}

function ready() {
  return ctx && master && !muted;
}

// One enveloped oscillator blip.
function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
  if (!ready()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

// One burst of filtered noise (whooshes, impacts, splashes).
function noise(seconds, filterFrom, filterTo, volume, type = 'bandpass', delay = 0) {
  if (!ready()) return;
  const t0 = ctx.currentTime + delay;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(filterFrom, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, filterTo), t0 + seconds);
  filter.Q.value = 1.1;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

export const sfx = {
  whoosh() {
    noise(0.12, 500, 2400, 0.20);
  },
  heavyWhoosh() {
    noise(0.2, 300, 1600, 0.3);
    tone(140, 70, 0.16, 'sine', 0.12);
  },
  punch() {
    noise(0.07, 900, 250, 0.42, 'lowpass');
    tone(190, 60, 0.09, 'triangle', 0.4);
  },
  heavyHit() {
    noise(0.14, 700, 150, 0.55, 'lowpass');
    tone(130, 45, 0.2, 'triangle', 0.5);
    tone(64, 40, 0.24, 'sine', 0.4, 0.01);
  },
  block() {
    tone(620, 480, 0.07, 'square', 0.14);
    noise(0.05, 2600, 1800, 0.16);
  },
  jump() {
    tone(280, 560, 0.14, 'sine', 0.12);
  },
  land() {
    noise(0.06, 400, 160, 0.18, 'lowpass');
  },
  fireball() {
    noise(0.34, 400, 2600, 0.3);
    tone(180, 720, 0.3, 'sawtooth', 0.1);
  },
  splash() {
    noise(0.32, 1800, 500, 0.32);
    tone(420, 130, 0.26, 'sine', 0.16);
  },
  specialCharge() {
    tone(220, 880, 0.22, 'sawtooth', 0.12);
  },
  bell(times = 2) {
    for (let i = 0; i < times; i++) {
      tone(1180, 1170, 0.5, 'sine', 0.22, i * 0.38);
      tone(1770, 1760, 0.34, 'sine', 0.08, i * 0.38);
    }
  },
  ko() {
    tone(320, 50, 0.7, 'sawtooth', 0.2);
    noise(0.5, 600, 90, 0.3, 'lowpass', 0.05);
  },
  fanfare() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.2, i * 0.13));
    tone(1318, 1318, 0.4, 'triangle', 0.16, notes.length * 0.13);
  },
  select() {
    tone(740, 990, 0.09, 'triangle', 0.16);
  },
  countTick() {
    tone(880, 880, 0.06, 'square', 0.1);
  },
};
