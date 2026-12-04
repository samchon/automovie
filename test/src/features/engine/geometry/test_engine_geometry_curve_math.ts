import { test_engine_geometry_curve_math as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_curve_math.test";

/**
 * `AutoMovieEngineCurveMath64` is binary64 vector and cubic Bernstein
 * arithmetic.
 *
 * Throughout, the straight cubic L has controls (0,0,0), (1,0,0), (2,0,0),
 * (3,0,0), so that x(t) = 3t.
 *
 * Scenarios:
 *
 * 1. Vector arithmetic: `clone` copies, `add` of (1,2,3) and (4,5,6) is (5,7,9),
 *    `sub` is (3,3,3), `scale` by 2 is (2,4,6), and `mix` of (0,0,0) and
 *    (2,4,6) is (1,2,3) at 0.5 and (4,8,12) at 2 (not clamped).
 * 2. `hermite` from (0,0,0) to (3,0,0) with derivatives (3,0,0) at both ends over
 *    width 1 gives L. `toHermite` of L over width 1 gives the end points and
 *    derivative (3,0,0) at both ends, (1.5,0,0) over width 2; a zero width and
 *    a three-control net are refused.
 * 3. `cubic` of L at 0.5 is (1.5,0,0); `derivative` of L is (3,0,0) at width 1 and
 *    (1,0,0) at width 3.
 * 4. `split` of L at 0.5 gives controls x = 0, 0.5, 1, 1.5 and 1.5, 2, 2.5, 3, the
 *    same with the affine flag.
 * 5. `partition` of L by widths 1, 1, 2 gives pieces from x = 0 to 0.75, 0.75 to
 *    1.5 and 1.5 to 3; a width of 0 is refused.
 * 6. `angular` of four equal points over equal widths has zero handles; `spans`
 *    with zero handles over four points at x = 0, 1, 2, 3 gives [p, p, next,
 *    next], the last span wrapping to the first.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes vector ownership, Hermite conversion, widths and derivatives, spline splits and closing spans.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises each vector and cubic owner with a straight four-control net and with invalid width or control counts.
 * @evidence contracts/development/testing.md#independent-expectations The net represents x = 3t. Its derivative scales inversely with chart width, and its half split and width partition follow directly from this line.
 */
export function test_engine_geometry_curve_math(): void {
  verify();
}
