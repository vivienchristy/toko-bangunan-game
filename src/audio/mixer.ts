/**
 * One audio context for the whole game, with two volume channels (music and
 * effects) and a master mute. Settings are saved on the device.
 */
export type AudioSettings = { music: number; sfx: number; muted: boolean };
export type Channel = "music" | "sfx";

const KEY = "toko-audio-v1";
const OLD_MUTE_KEY = "toko-muted";
const DEFAULTS: AudioSettings = { music: 0.6, sfx: 0.8, muted: false };

const clamp01 = (n: unknown, d: number) =>
  typeof n === "number" && n >= 0 && n <= 1 ? n : d;

function load(): AudioSettings {
  try {
    const raw = JSON.parse(
      localStorage.getItem(KEY) ?? "null",
    ) as Partial<AudioSettings> | null;
    if (raw && typeof raw === "object")
      return {
        music: clamp01(raw.music, DEFAULTS.music),
        sfx: clamp01(raw.sfx, DEFAULTS.sfx),
        muted: raw.muted === true,
      };
    // Players who muted before there were sliders stay muted.
    return { ...DEFAULTS, muted: localStorage.getItem(OLD_MUTE_KEY) === "1" };
  } catch {
    return DEFAULTS;
  }
}

let settings = load();
const listeners = new Set<(s: AudioSettings) => void>();

let ctx: AudioContext | null = null;
const buses: Partial<Record<Channel, GainNode>> = {};

/** How loud a channel really is: its slider, times nothing when muted. Sliders feel linear when squared. */
const level = (c: Channel) => (settings.muted ? 0 : settings[c] ** 2);

function apply() {
  if (!ctx) return;
  for (const c of ["music", "sfx"] as Channel[])
    buses[c]?.gain.setTargetAtTime(level(c), ctx.currentTime, 0.03);
}

export const getAudio = () => settings;

export function setAudio(patch: Partial<AudioSettings>) {
  settings = { ...settings, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // storage blocked: the setting just won't persist
  }
  apply();
  listeners.forEach((l) => l(settings));
}

export function onAudioChange(l: (s: AudioSettings) => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

/**
 * The context and the channel to plug a sound into, or null when that channel
 * is silent (so nothing is built for nothing). Creates the context on first use.
 */
export function audioOut(
  channel: Channel,
): { ctx: AudioContext; bus: GainNode } | null {
  if (level(channel) === 0) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    let bus = buses[channel];
    if (!bus) {
      bus = ctx.createGain();
      bus.gain.value = level(channel);
      bus.connect(ctx.destination);
      buses[channel] = bus;
    }
    return { ctx, bus };
  } catch {
    return null;
  }
}
