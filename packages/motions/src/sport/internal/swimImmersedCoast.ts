import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Prepare an immersed coast's distance over time: under a constant quadratic
 * drag coefficient `k`, `dv/dt = -k v²` from the initial speed integrates to
 * `log(1 + k v0 t) / k` (uniform motion `v0 t` without drag), read within the
 * coast's duration.
 * Parameter k: The drag's coefficient per metre, the heading drag over the mass and
 * the speed squared; 0 for none.
 * Parameter speed: The initial speed, m/s.
 * Parameter duration: The coast's seconds.
 * Returns: The distance travelled at a second, metres.
 * When the logarithm's argument `1 + k v0 t` would not
 * stay positive over the coast: no finite endpoint.
 */
export function swimImmersedCoast(
  k: number,
  speed: number,
  duration: number,
): (t: number) => number {
  if (k !== 0 && k * speed * Math.max(0, duration) <= -1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "speed",
      value: speed,
      reason: "the coast has no endpoint at this speed and duration",
      fix: "reduce the speed or the duration",
    });
  if (k === 0)
    return (t: number): number => speed * Math.max(0, Math.min(duration, t));
  return (t: number): number =>
    Math.log1p(k * speed * Math.max(0, Math.min(duration, t))) / k;
}
