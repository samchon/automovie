import type { IAutoMovieMotionClock } from "@automovie/interface";

/**
 * Carry a secured sphere on a fixed clock with a lower peak speed.
 *
 * Integrate a cubic smoothstep velocity ramp over the first third,
 * cruise for one third and mirror the ramp to brake. Unit distance
 * requires a cruise speed of 3/2 instead of the minimum-jerk peak of
 * 15/8. Position, speed and acceleration match at both joins.
 */
export function prepareCatchCarry(clock: IAutoMovieMotionClock) {
  const linear = clock.linear("secured", "held");
  const start: number = clock.time("secured");
  const span: number = clock.time("held") - start;
  function ramp(u: number): number {
    return u * u * u * (2 - u) / 4;
  }
  function progress(t: number): number {
    const x: number = linear(t);
    if (x < 1 / 3) return ramp(3 * x);
    if (x > 2 / 3) return 1 - ramp(3 * (1 - x));
    return 1.5 * x - 0.25;
  }
  return { progress, joins: [start + span / 3, start + 2 * span / 3] };
}
