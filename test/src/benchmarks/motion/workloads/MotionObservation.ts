/** Digest only the public values the benchmark actually observed. */
export type MotionObservation = (
  method: "pose" | "bones" | "prop" | "site" | "segments",
  args: unknown,
  value: unknown,
) => void;
