/**
 * Chiptune sound effects synthesized with the Web Audio API: no audio files.
 * Each effect is a few short square/saw "blips". Volume and mute live in
 * the mixer (mixer.ts), shared with the music.
 */
import { audioOut } from "./mixer";

type BlipOpts = {
  type?: OscillatorType;
  vol?: number;
  to?: number;
  delay?: number;
};

function blip(
  freq: number,
  dur: number,
  { type = "square", vol = 0.05, to, delay = 0 }: BlipOpts = {},
) {
  const out = audioOut("sfx");
  if (!out) return;
  try {
    const { ctx, bus } = out;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(bus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // no audio available: play silently
  }
}

/** A burst of filtered noise: the crinkle of a plastic bag. */
function crinkle(dur: number, { vol = 0.08, delay = 0, freq = 3200 } = {}) {
  const out = audioOut("sfx");
  if (!out) return;
  try {
    const { ctx, bus } = out;
    const t = ctx.currentTime + delay;
    const len = Math.ceil(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Sparse crackles rather than smooth hiss.
    for (let i = 0; i < len; i++)
      data[i] = Math.random() < 0.35 ? Math.random() * 2 - 1 : 0;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(bus);
    src.start(t);
  } catch {
    // no audio available: play silently
  }
}

let footLeft = false;

export const sfx = {
  /** One sandal step on the ceramic floor: a soft scuff and a low tap, left and right a little different. */
  step: () => {
    footLeft = !footLeft;
    crinkle(0.045, { vol: 0.06, freq: footLeft ? 700 : 900 });
    blip(footLeft ? 150 : 170, 0.04, { type: "triangle", vol: 0.05, to: 90 });
  },
  /** The folding shop gate rattling open. */
  gate: () => {
    for (let i = 0; i < 9; i++)
      blip(110 + (i % 3) * 18, 0.05, {
        type: "sawtooth",
        vol: 0.035,
        delay: i * 0.075,
      });
  },
  /** Something small drops into the kresek. */
  kresek: () => {
    crinkle(0.09, { vol: 0.12 });
    crinkle(0.07, { vol: 0.07, delay: 0.07, freq: 4200 });
  },
  /** Something heavy lands on the counter. */
  thud: () => blip(140, 0.12, { type: "triangle", vol: 0.12, to: 70 }),
  /** The bag is tied and handed over. */
  tie: () => {
    crinkle(0.06, { vol: 0.1 });
    crinkle(0.06, { vol: 0.1, delay: 0.09, freq: 2600 });
    crinkle(0.12, { vol: 0.08, delay: 0.18, freq: 3800 });
  },
  tap: () => blip(880, 0.05),
  /** Shop-door bell: a new customer at the counter. */
  bell: () => {
    blip(1319, 0.12, { type: "triangle", vol: 0.06 });
    blip(1047, 0.18, { type: "triangle", vol: 0.06, delay: 0.12 });
  },
  remove: () => blip(420, 0.07, { to: 240 }),
  hint: () => {
    blip(500, 0.06);
    blip(760, 0.09, { delay: 0.06 });
  },
  handover: () => {
    blip(392, 0.07);
    blip(523, 0.09, { delay: 0.07 });
  },
  happy: () =>
    [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.1, { delay: i * 0.07 })),
  okay: () => {
    blip(523, 0.09);
    blip(494, 0.12, { delay: 0.1 });
  },
  annoyed: () => {
    blip(220, 0.14, { type: "sawtooth", to: 160, vol: 0.04 });
    blip(170, 0.2, { type: "sawtooth", to: 100, vol: 0.04, delay: 0.14 });
  },
  /** The till drawer at the kasir: a ring and a rattle of coins. */
  till: () => {
    blip(1568, 0.08, { type: "triangle", vol: 0.05 });
    blip(2093, 0.16, { type: "triangle", vol: 0.04, delay: 0.07 });
    crinkle(0.12, { vol: 0.05, freq: 5200, delay: 0.05 });
  },
  coin: () => {
    blip(988, 0.05, { vol: 0.03 });
    blip(1319, 0.1, { vol: 0.03, delay: 0.05 });
  },
  start: () =>
    [392, 523, 659, 784].forEach((f, i) => blip(f, 0.08, { delay: i * 0.06 })),
};
