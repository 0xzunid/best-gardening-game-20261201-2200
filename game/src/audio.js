// audio.js — all sound is synthesised with WebAudio: no audio files,
// no network, just short tones and filtered noise played on user actions.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx === null) {
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, gain, when = 0) {
  const ac = ensureAudio();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, gain, freq) {
  const ac = ensureAudio();
  if (!ac || muted) return;
  const t0 = ac.currentTime;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  plant() { tone(220, 0.09, 'triangle', 0.18); tone(330, 0.12, 'triangle', 0.12, 0.05); },
  water() { noise(0.35, 0.22, 1800); },
  harvest() { tone(523, 0.1, 'sine', 0.2); tone(659, 0.1, 'sine', 0.2, 0.07); tone(784, 0.16, 'sine', 0.2, 0.14); },
  coin() { tone(988, 0.08, 'square', 0.08); tone(1319, 0.14, 'square', 0.08, 0.06); },
  buy() { tone(440, 0.08, 'triangle', 0.15); tone(587, 0.1, 'triangle', 0.15, 0.06); },
  denied() { tone(160, 0.16, 'sawtooth', 0.1); },
  dayEnd() { tone(392, 0.14, 'sine', 0.18); tone(523, 0.14, 'sine', 0.18, 0.12); tone(659, 0.22, 'sine', 0.18, 0.24); },
  click() { tone(700, 0.05, 'triangle', 0.1); },
  beetle() { tone(1047, 0.08, 'sine', 0.18); tone(1568, 0.18, 'sine', 0.18, 0.07); },
};
