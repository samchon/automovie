import type { IGapTurn } from "./IGapTurn";
import { turnGapAxes } from "./turnGapAxes";

/** The same motion from its end back to its beginning. */
export function reverseGapTurn(motion: IGapTurn): IGapTurn {
  const { start, way, pole }: IGapTurn = motion;
  return {
    ...motion,
    start: start.map((value: number, axis: number): number => value + way[axis]!),
    way: way.map((value: number): number => -value),
    axes: turnGapAxes(motion, 1),
    pole: pole.map((value: number): number => -value),
  };
}
