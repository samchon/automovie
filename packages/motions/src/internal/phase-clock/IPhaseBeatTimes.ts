import type { readHumanBeatTimes } from "../beat-clock/readHumanBeatTimes";

/** Reads the first beats of a source, once for each source and count. */
export type IPhaseBeatTimes = (
  source: Parameters<typeof readHumanBeatTimes>[1],
  count: number,
) => ReturnType<typeof readHumanBeatTimes>;
