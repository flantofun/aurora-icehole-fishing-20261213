// audio.js — WebAudio synth for the ice: cast whoosh, plip, bite alarm,
// reel clicks, tension creak, the heavy thump of a landed fish.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, freq = 900, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.35, 0.08, 1400); tone(520, 0.3, 'sine', 0.04, 240); },
  plip() { tone(700, 0.16, 'sine', 0.10, 300); noise(0.12, 0.05, 2200, 0.02); },
  jig() { tone(880, 0.07, 'triangle', 0.05, 660); },
  bite() { tone(1320, 0.14, 'square', 0.07); tone(1760, 0.18, 'square', 0.07, null, 0.12); },
  hook() { noise(0.18, 0.12, 700); tone(300, 0.2, 'triangle', 0.10, 520); },
  reelClick() { noise(0.03, 0.05, 3200); },
  surge() { tone(180, 0.4, 'sawtooth', 0.06, 320); noise(0.35, 0.06, 500); },
  tensionWarn() { tone(1180, 0.09, 'square', 0.045); },
  snap() { noise(0.1, 0.18, 2600); tone(900, 0.35, 'sine', 0.08, 160, 0.05); },
  escape() { tone(620, 0.4, 'sine', 0.07, 260); },
  land() {
    noise(0.3, 0.16, 380);
    tone(140, 0.35, 'sine', 0.16, 70);
    tone(784, 0.16, 'triangle', 0.09, null, 0.12);
    tone(988, 0.16, 'triangle', 0.09, null, 0.26);
    tone(1319, 0.3, 'triangle', 0.10, null, 0.4);
  },
  buy() { tone(1047, 0.12, 'triangle', 0.09); tone(1568, 0.2, 'triangle', 0.09, null, 0.1); },
  spot() { noise(0.25, 0.06, 600); },
  dawn() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 'triangle', 0.08, null, i * 0.18)); },
};
