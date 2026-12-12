/**
 * Background music while the shop is open: a short, cheerful chiptune loop
 * (original), synthesized like the effects. Eight bars, played on repeat.
 *
 * Notes are written per bar as eight eighth-notes: a note name ("E5"),
 * "-" to hold the one before, "." for a rest.
 */
import { audioOut } from "./mixer";

const BPM = 112;
const EIGHTH = 60 / BPM / 2;

const LEAD = [
  "E5 G5 A5 G5 E5 . D5 E5",
  "G5 - E5 D5 C5 . . .",
  "E5 G5 A5 C6 A5 G5 E5 G5",
  "A5 - - . G5 . . .",
  "C6 A5 G5 E5 G5 A5 G5 E5",
  "D5 E5 G5 - E5 D5 C5 .",
  "D5 E5 D5 C5 A4 C5 D5 E5",
  "C5 - - . . . . .",
];
/** Bass: one chord root per bar, played root-fifth on the beats. */
const ROOTS = ["C3", "C3", "A2", "F2", "A2", "G2", "F2", "C3"];

const SEMI: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};
const freq = (note: string) => {
  const midi = 12 * (Number(note.slice(1)) + 1) + SEMI[note[0]];
  return 440 * 2 ** ((midi - 69) / 12);
};

const lead = LEAD.flatMap((bar) => bar.split(" "));
const STEPS = lead.length;

/** How many eighths a lead note lasts: itself plus the holds after it. */
const length = (i: number) => {
  let n = 1;
  while (lead[(i + n) % STEPS] === "-") n++;
  return n;
};

function tone(
  ctx: AudioContext,
  bus: GainNode,
  f: number,
  t: number,
  dur: number,
  type: OscillatorType,
  vol: number,
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(
    vol * 0.5,
    t + Math.min(0.12, dur * 0.5),
  );
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(bus);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function playStep(ctx: AudioContext, bus: GainNode, step: number, t: number) {
  const note = lead[step];
  if (note !== "-" && note !== ".")
    tone(
      ctx,
      bus,
      freq(note),
      t,
      length(step) * EIGHTH * 0.92,
      "square",
      0.045,
    );
  // Bass on every beat (every other eighth): root, fifth, root, fifth.
  if (step % 2 === 0) {
    const root = freq(ROOTS[Math.floor(step / 8)]);
    const fifth = (step / 2) % 2 === 1;
    tone(
      ctx,
      bus,
      fifth ? root * 1.5 : root,
      t,
      EIGHTH * 1.7,
      "triangle",
      0.11,
    );
  }
}

let timer: ReturnType<typeof setInterval> | undefined;
let step = 0;
let next = 0;

/** Start (or keep) the loop going. Safe to call again while it plays. */
export function startMusic() {
  if (timer) return;
  next = 0;
  timer = setInterval(() => {
    const out = audioOut("music");
    if (!out) {
      // Silent right now (muted or turned down): pick up from here later.
      next = 0;
      return;
    }
    const { ctx, bus } = out;
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
    // Schedule a little ahead so timers never stutter the beat.
    while (next < ctx.currentTime + 0.3) {
      playStep(ctx, bus, step, next);
      step = (step + 1) % STEPS;
      next += EIGHTH;
    }
  }, 60);
}

/** Stop after the notes already scheduled (at most a fraction of a second). */
export function stopMusic() {
  clearInterval(timer);
  timer = undefined;
}
