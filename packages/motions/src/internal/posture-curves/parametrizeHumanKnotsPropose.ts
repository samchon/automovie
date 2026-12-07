import { HUMAN_KNOT_TIMING_MAX_ITERATION } from "./HUMAN_KNOT_TIMING_MAX_ITERATION";
import { HUMAN_KNOT_TIMING_MAX_SEG_LENGTH } from "./HUMAN_KNOT_TIMING_MAX_SEG_LENGTH";
import { HUMAN_KNOT_TIMING_MIN_NB_POINTS } from "./HUMAN_KNOT_TIMING_MIN_NB_POINTS";
import type { IHumanQuinticSegmentState } from "./quintic/IHumanQuinticSegmentState";

/**
 * Toppra's `GeometricPath::proposeGridpoints` from the given initial
 * gridpoints: bisect an interval longer than `HUMAN_KNOT_TIMING_MAX_SEG_LENGTH`,
 * else one whose chord error `max |0.5 q''(mid) Δs²|` exceeds the threshold,
 * each bisection's right half examined next in the same pass, for at most
 * `HUMAN_KNOT_TIMING_MAX_ITERATION` passes; then bisect every interval, pass by
 * pass, until there are `HUMAN_KNOT_TIMING_MIN_NB_POINTS`.
 */
export function parametrizeHumanKnotsPropose(
  initial: readonly number[],
  curve: (s: number) => IHumanQuinticSegmentState,
  threshold: number,
): number[] {
  const grid: number[] = [...initial];
  for (let pass: number = 0; pass < HUMAN_KNOT_TIMING_MAX_ITERATION; ++pass) {
    let added: boolean = false;
    for (let i: number = 0; i + 1 < grid.length; ++i) {
      const mid: number = 0.5 * (grid[i]! + grid[i + 1]!);
      const dist: number = grid[i + 1]! - grid[i]!;
      if (dist > HUMAN_KNOT_TIMING_MAX_SEG_LENGTH) {
        grid.splice(i + 1, 0, mid);
        added = true;
        continue;
      }
      let error: number = 0;
      for (const v of curve(mid).acceleration)
        error = Math.max(error, Math.abs(0.5 * v * dist * dist));
      if (error > threshold) {
        grid.splice(i + 1, 0, mid);
        added = true;
      }
    }
    if (!added) break;
  }
  while (grid.length < HUMAN_KNOT_TIMING_MIN_NB_POINTS) {
    const next: number[] = [grid[0]!];
    for (let i: number = 0; i + 1 < grid.length; ++i)
      next.push(0.5 * (grid[i]! + grid[i + 1]!), grid[i + 1]!);
    grid.splice(0, grid.length, ...next);
  }
  return grid;
}
