import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieMotionTrajectoryInterval } from "@automovie/interface";

/** Remove the known zero at launch before finding a falling speed root. */
export function launchSlideStop(
  span: IAutoMovieMotionTrajectoryInterval,
): number | undefined {
  const duration: number = span.end - span.start;
  const initial: number = duration * span.first[1]!;
  const final: number = duration * span.last[1]!;
  const speed: number = span.endState[1]!;
  const linear: number = 3 * speed - 2 * initial - final;
  const square: number = initial - 2 * speed + final;
  const quotient = (u: number): number =>
    u === 1 ? speed : (square * u + linear) * u + initial;
  const minimum: number = square > 0 ? -linear / (2 * square) : 1;
  const high: number = minimum > 0 && minimum < 1 ? minimum : 1;
  // The one-sided drive sample can round a terminal zero a few ulps up.
  if (
    high === 1 &&
    final < 0 &&
    speed >= 0 &&
    speed <= Number.EPSILON * (initial - final)
  )
    return span.end;
  if (quotient(high) > 0) return undefined;
  const root: number = AutoMovieEngineMath.bracketedRoot(
    quotient,
    0,
    high,
    2 ** -40,
  );
  return span.start + duration * root;
}
