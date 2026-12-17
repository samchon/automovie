import type { IBout } from "./IBout";

/**
 * The largest bout's, the cube root of the hardest bout's drive; 0 without
 * bouts.
 */
export function prepareEnvelope(
  bouts: readonly IBout[],
): (t: number) => number {
  return (t: number): number =>
    bouts.reduce(
      (most: number, bout: IBout): number => Math.max(most, bout.drive(t)),
      0,
    );
}
