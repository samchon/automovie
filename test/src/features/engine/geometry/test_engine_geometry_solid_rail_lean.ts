import { test_engine_geometry_solid_rail_lean as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_solid_rail_lean.test";

/**
 * A leaning rail leaves the curve between the square direction and the part's
 * station line, and leaves it square where the station line crosses the curve
 * square or runs along it.
 *
 * Fixture: the part is the plane `y = 0` with its stations along a direction at
 * an angle from z, and the host the plane `z = 0`, so the curve is the x axis,
 * the square direction is z and the station line stands at that angle from it.
 *
 * Scenarios:
 *
 * 1. At 0 and at 90 degrees the rail stands straight above the curve point.
 * 2. At 10 to 80 degrees the rail stands at the chord, leans toward the station
 *    line's side and not past the line.
 * 3. The lean is odd in the angle.
 * 4. At the same angles the square rail does not lean and the station rail leans
 *    by the whole angle.
 * 5. A share of nothing leaves the rail square, and half a share leans less than
 *    the whole one.
 * 6. Projected lean carries the kept direction in world space on a nonlinear
 *    chart of the same plane, where the rail's chart basis has changed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the two planes and what each angle isolates.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the rail the public solver returns.
 * @evidence contracts/development/testing.md#independent-expectations Plane geometry gives the square direction, the station line and the chord. In the shifted chart the two basis vectors combine as (1, -s/5) to give +Z. The square and the station rails at the same angles separate the leaning one from both.
 */
export function test_engine_geometry_solid_rail_lean(): void {
  verify();
}
