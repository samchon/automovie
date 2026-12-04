import { test_motions_posture_path_parameterization as verify } from "../../../../../packages/motions/src/internal/path-timing/test_motions_posture_path_parameterization.test";

/**
 * `HumanPathParameterization` is TOPP-RA (Pham and Pham 2018, IEEE T-RO
 * 34(3):645, ported from toppra): the controllable sets of the squared path
 * velocity x = ṡ² backward from the end, then the greedy forward pass, and the
 * constant-acceleration time map (`ConstAccel`).
 *
 * The closed form: on a straight path q(s) = s of 2 m from rest to rest, under
 *
 * |q̇| ≤ 1 m/s and |q̈| ≤ 1 m/s², q̈ is the path acceleration u itself and
 *
 * X(s + Δ) = x(s) + 2 Δ u, so the backward sets are x ≤ min(1, 2 (2 − s)) and
 * the greedy forward pass rides their meet with the forward ramp, x = min(1, 2
 * s, 2 (2 − s)). That is the bang-coast-bang profile, the time-optimal one, its
 * duration L / v + v / a = 3 s; its kinks at 0.5 and 1.5 m are gridpoints,
 * where the constant-acceleration time map is exact.
 *
 * Scenarios:
 *
 * 1. The straight path: the status is ok, each controllable set is [0, min(1, 2 (2
 *    − s))], and each x is min(1, 2 s, 2 (2 − s)).
 * 2. Its time map lasts 3 s, and each interval's path acceleration is ±1 or 0.
 * 3. A 1 m arc of a 0.5 m circle under the same boxes: every gridpoint's velocity
 *    and the acceleration at both ends of each interval, q' u + q'' x with u
 *    constant over it (the interpolation discretisation), are within their
 *    boxes, and each x lies in its controllable set.
 * 4. `timed` on gridpoints 0, 1, 2 with x 0, 1, 1: instants 0, 2, 3 and path
 *    accelerations 0.5, 0.
 * 5. An end velocity no path under the boxes reaches is reported by the backward
 *    pass (`controllable`).
 * 6. A velocity box excluding zero on a quantity that does not move is refused,
 *    and so are gridpoints that do not ascend.
 * 7. Half a metre per second at entry gives squared velocity 0.25, and the first
 *    forward ramp adds 2 Δ.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines controllable squared-speed sets, forward propagation, clock integration and refusal for unreachable or malformed limits.
 * @evidence contracts/development/testing.md#behavioral-verification Times straight and curved paths, reads sets and interval derivatives, then checks a custom grid, nonzero start and invalid ends.
 * @evidence contracts/development/testing.md#independent-expectations The straight-path envelope min(1, 2s, 2(2−s)) integrates to 3 s. Arc derivatives and an exact custom map independently verify boxes and time propagation.
 */
export function test_motions_posture_path_parameterization(): void {
  verify();
}
