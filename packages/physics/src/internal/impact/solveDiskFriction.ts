import type { IDiskFriction } from "./IDiskFriction";

/** Relative step below which a rising Newton step changes no more than rounding. */
const SETTLED: number = 1 / 281_474_976_710_656;

/**
 * Find the push inside a disk that leaves the least energy of slip.
 *
 * It is the least of `½ Σ λ p² + Σ b p` over `|p| <= radius`. Inside the disk nothing
 * slips. On its rim `p = -b / (λ + ν)`, and `ν` follows from `1 / |p| = 1 / radius`. That
 * function of `ν` is concave, so Newton steps from below rise to its root and never pass
 * it. The start is the greatest of the bounds from below that one direction alone gives,
 * and that of the greater own value for both.
 *
 * @param values Own values `λ` of the mobility across the normal, none below 0.
 * @param speeds Speeds `b` along the own directions without friction.
 * @param radius Greatest push.
 * @reference MuJoCo da8449a12f4c (Apache-2.0), src/engine/engine_util_solve.c, `mju_QCQP2`: the
 *   same small problem, method only. Its fixed bound and count of steps are not taken;
 *   https://github.com/google-deepmind/mujoco
 * @reference Moré and Sorensen, Computing a Trust Region Step, SIAM Journal on
 *   Scientific and Statistical Computing 4(3), 1983: the equation in `1 / |p|`.
 */
export function solveDiskFriction(
  values: readonly [number, number],
  speeds: readonly [number, number],
  radius: number,
): IDiskFriction {
  if (!(radius > 0)) return { push: [0, 0], slip: 0 };
  const [x, y] = [0, 1].map((side) => (values[side] > 0
    ? -speeds[side] / values[side]
    : 0));
  const held: boolean = [0, 1].every(
    (side) => values[side] > 0 || speeds[side] === 0,
  );
  if (radius === Infinity || (held &&
    Math.sqrt(x * x + y * y) <= radius))
    return { push: [x, y], slip: 0 };

  const [first, second] = speeds;
  let slip: number = Math.max(
    0,
    Math.sqrt(first * first + second * second) / radius - values[0],
    Math.abs(first) / radius - values[0],
    Math.abs(second) / radius - values[1],
  );
  for (;;) {
    const [a, b]: [number, number] = [
      first / (values[0] + slip),
      second / (values[1] + slip),
    ];
    const length: number = Math.sqrt(a * a + b * b);
    const fall: number = (a *
      a) / (values[0] +
      slip) +
      (b *
      b) / (values[1] +
      slip);
    const next: number = slip +
      (length *
      length *
      (length -
      radius)) / (radius *
      fall);
    if (!(next > slip * (1 + SETTLED))) return { push: [-a, -b], slip };
    slip = next;
  }
}
