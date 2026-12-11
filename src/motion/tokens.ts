/** Motion tokens from docs/style-guide.md. Never inline new easings or durations. */
export const EASE = {
  reveal: [0.16, 1, 0.3, 1],
  snap: [0.34, 1.56, 0.64, 1],
  organic: [0.45, 0, 0.55, 1],
} as const;

/** Seconds (motion's unit). */
export const DUR = {
  tap: 0.12,
  fly: 0.35,
  enter: 0.45,
  beat: 0.6,
  count: 0.8,
} as const;
