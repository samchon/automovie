import type { RacketStanceWindow } from "./RacketStanceWindow";

/** Clamp elapsed share of a positive-length stance window to zero through one. */
export function prepareRacketStanceRatio({ start, end }: RacketStanceWindow): (t: number) => number {
  const length: number = end - start;
  return (t: number): number =>
    Math.min(1, Math.max(0, (t - start) / length));
}
