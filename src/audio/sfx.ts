/**
 * Chiptune sound effects synthesized with the Web Audio API: no audio files.
 * Each effect is a few short square/saw "blips".
 */
let ctx: AudioContext | null = null;

const MUTE_KEY = "toko-muted";
let muted = (() => {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
})();

export const isMuted = () => muted;

export function setMuted(value: boolean) {
  muted = value;
  try {
    localStorage.setItem(MUTE_KEY, value ? "1" : "0");
  } catch {
    // storage blocked: the setting just won't persist
  }
}

type BlipOpts = { type?: OscillatorType; vol?: number; to?: number; delay?: number };

function blip(freq: number, dur: number, { type = "square", vol = 0.05, to, delay = 0 }: BlipOpts = {}) {
  if (muted) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // no audio available: play silently
  }
}

export const sfx = {
  tap: () => blip(880, 0.05),
  drop: () => blip(620, 0.08, { to: 330 }),
  remove: () => blip(420, 0.07, { to: 240 }),
  hint: () => {
    blip(500, 0.06);
    blip(760, 0.09, { delay: 0.06 });
  },
  handover: () => {
    blip(392, 0.07);
    blip(523, 0.09, { delay: 0.07 });
  },
  happy: () => [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.1, { delay: i * 0.07 })),
  okay: () => {
    blip(523, 0.09);
    blip(494, 0.12, { delay: 0.1 });
  },
  annoyed: () => {
    blip(220, 0.14, { type: "sawtooth", to: 160, vol: 0.04 });
    blip(170, 0.2, { type: "sawtooth", to: 100, vol: 0.04, delay: 0.14 });
  },
  coin: () => {
    blip(988, 0.05, { vol: 0.03 });
    blip(1319, 0.1, { vol: 0.03, delay: 0.05 });
  },
  start: () => [392, 523, 659, 784].forEach((f, i) => blip(f, 0.08, { delay: i * 0.06 })),
};
