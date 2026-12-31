import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IDiskFriction } from "./IDiskFriction";
import { STILL } from "./STILL";

/**
 * Find the push inside a disk that leaves the least energy of slip.
 *
 * It is the least of `½ Σ λ p² + Σ b p` over `|p| <= radius`. Inside the disk nothing
 * slips. On its rim `p = -b / (λ + ν)`, and `ν` follows from `1 / |p| = 1 / radius`. That
 * function of `ν` is concave, so Newton steps from below rise to its root and never pass
 * it. The start is the greatest of the bounds from below that one direction alone gives,
 * and that of the greater own value for both. What the last step leaves beyond the rim is cut
 * off.
 *
 * @param values Own values `λ` of the mobility across the normal, none below 0.
 * @param speeds Speeds `b` along the own directions without friction.
 * @param radius Greatest push.
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): the same small problem, method only
 * @reference Moré and Sorensen, Computing a Trust Region Step, SIAM Journal on
 *   Scientific and Statistical Computing 4(3), 1983: the equation in `1 / |p|`.
 */
export function solveDiskFriction(
  values: readonly [number, number],
  speeds: readonly [number, number],
  radius: number,
): IDiskFriction {
  if (radius <= 0) return { push: [0, 0], slip: 0 };
  const [x, y] = [0, 1].map((side) => (values[side] > 0
    ? -speeds[side] / values[side]
    : 0));
  const held: boolean = [0, 1].every(
    (side) => values[side] > 0 || speeds[side] === 0,
  );
  if (radius === Infinity || (held && AutoMovieGeometryMath.hypot(x, y) <= radius))
    return { push: [x, y], slip: 0 };

  const [first, second] = speeds;
  /** A direction in which nothing moves takes no push, even where nothing answers in it either. */
  const divide = (part: number, value: number): number => part === 0 ? 0 : part / value;
  /** The push that leaves this slip. */
  const rim = (slip: number): readonly [number, number] => [
    divide(first, values[0] + slip),
    divide(second, values[1] + slip),
  ];
  let slip: number = Math.max(
    0,
    AutoMovieGeometryMath.hypot(first, second) / radius - values[0],
    Math.abs(first) / radius - values[0],
    Math.abs(second) / radius - values[1],
  );
  for (let step: number = 0; step < STEPS; ++step) {
    const [a, b] = rim(slip);
    const length: number = AutoMovieGeometryMath.hypot(a, b);
    if (length <= radius) return { push: [-a, -b], slip };
    // Cancel the squared impulse length before it can overflow or vanish.
    const ax: number = a / length;
    const by: number = b / length;
    const fall: number =
      divide(ax * ax, values[0] + slip) + divide(by * by, values[1] + slip);
    const next: number = slip + ((length - radius) / radius) / fall;
    const grows: boolean = next > slip;
    if (!grows) break;
    const settled: boolean = next <= slip * (1 + STILL);
    slip = next;
    if (settled) break;
  }
  const [a, b] = rim(slip);
  const share: number = Math.min(1, radius / AutoMovieGeometryMath.hypot(a, b));
  return { push: [-share * a, -share * b], slip };
}

/** Greatest number of steps. The function is nearly straight, so a few give all digits that count. */
const STEPS: number = 8;
