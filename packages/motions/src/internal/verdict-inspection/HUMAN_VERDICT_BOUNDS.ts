/**
 * The bounds one performer is read on, in report order, and whether a performer
 * the floor does not carry is not read on it.
 */
export const HUMAN_VERDICT_BOUNDS: readonly { bound: string; floored: boolean }[] = [
  { bound: "tangle", floored: false },
  { bound: "floor", floored: true },
  { bound: "slip", floored: true },
  { bound: "lift", floored: true },
  { bound: "jump", floored: false },
  { bound: "reversal", floored: false },
  { bound: "speed", floored: false },
  { bound: "balance", floored: true },
  { bound: "skate", floored: true },
  { bound: "loose", floored: true },
  { bound: "afloat", floored: true },
  { bound: "statics", floored: true },
  { bound: "range", floored: false },
  { bound: "unloaded", floored: true },
  { bound: "turn", floored: false },
  { bound: "timing", floored: false },
];
