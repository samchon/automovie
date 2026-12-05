import { HUMAN_SWORD_TIMING_UNIT } from "./HUMAN_SWORD_TIMING_UNIT";

/**
 * An attack's peak speed over its peak speed per metre, metres: with no
 * advance the point's own minimum-jerk unit peaks at its middle, `UNIT` times
 * the path; with one, the arrested point's unit (arriving at its peak) and
 * the advancing body's (arriving at rest) peak apart, and the greatest of
 * their sum `(length - carried) 30 u² (1 - u)² + carried 30 v² (1 - v)²`,
 * read at fifty steps of the body's unit, is the peak.
 * Parameter length: The path's length, metres.
 * Parameter carried: The part of it an advancing body covers, metres.
 * Returns: The attack's duration times its peak speed, metres.
 */
export function humanSwordTimingPeak(length: number, carried: number): number {
  function rate(u: number): number {
    return 30 * u * u * (1 - u) * (1 - u);
  }
  let most: number = carried > 0 ? 0 : HUMAN_SWORD_TIMING_UNIT * length;
  for (let i: number = 1; carried > 0 && i <= 50; i++)
    most = Math.max(
      most,
      (length - carried) * rate(i / 100) + carried * rate(i / 50),
    );
  return most;
}
