import { test_engine_kinematics_swing_twist_chart as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_swing_twist_chart.test";

/**
 * `AutoMovieEngineSwingTwistRange` charts a ball joint's range: the swing as a
 * share of the region's radius on its great circle laid on the unit disc by
 * azimuth, the twist inside its interval; `placed` inverts `chart`, `project`
 * brings a rotation into range, `blend` moves straight across the chart,
 * `radius` interpolates the region's ray table, and `of`, `fromAxes` and
 * `humanoid` give a bone's frame.
 *
 * Fixture: the first humanoid bone whose default range is gated by swing and
 * twist; the chart place P = (0.3, 0.2) at the interval's middle twist T.
 *
 * Scenarios:
 *
 * 1. `of` gives the humanoid axes and rest frame; `fromAxes` without axes none;
 *    `humanoid` returns the table's own prepared frame each time.
 * 2. `radius` at azimuth 0 is the table's first ray, and half way between the
 *    first two rays of different radii their mean.
 * 3. `chart(placed(P, T))` is P, T within 1e-9; the rotation is inside, so its
 *    overshoot is 0 and `project` returns it as it is.
 * 4. The place (1.2, 0) lies outside: positive overshoot, and its projection has
 *    none. A twist 10 past the interval's top or 7 below its bottom overshoots
 *    by exactly that, and its projection keeps the swing and clamps the twist
 *    to the bound.
 * 5. Blending two inside rotations meets each end at shares 0 and 1, charts to the
 *    midpoint at 0.5.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers frame lookup, radius interpolation, chart placement, swing and twist projection and prepared blending.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public SwingTwistRange chart and region methods on a default gated stock frame, using named chart places and bounded twist distances.
 * @evidence contracts/development/testing.md#independent-expectations At a ray midpoint the radius is the mean of neighbouring stored rays. The trial's authored place and twist are its round-trip targets. Excess 10 or 7 clamps to its stated endpoint, and blending takes the exact coordinate midpoint.
 */
export function test_engine_kinematics_swing_twist_chart(): void {
  verify();
}
