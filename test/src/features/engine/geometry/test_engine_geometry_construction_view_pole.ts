import { test_engine_geometry_construction_view_pole as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_construction_view_pole.test";

/**
 * A view part closed at both ends realizes a closed G2 dome at each pole.
 *
 * Fixture: an ellipsoid of half axes a = 0.03, b = 0.02 and c = 0.05 m from 17
 * stations. Bound: the outline's natural cubic spline in the pole parameter
 * sigma = acos(-s / c), where the outline is a sin(sigma) with exact natural
 * ends (`ConstructionChecks.poleSpline`), plus the periodic cubic section's
 * error (`polarSpline`), plus 1e-9 of c.
 *
 * Scenarios:
 *
 * 1. No diagnostic; every skin vertex stands from the closed-form ellipsoid x^2 /
 *    a^2 + y^2 / b^2 + s^2 / c^2 = 1 within the bound, and every directed edge
 *    of the skin has its reverse.
 * 2. The vertices pushed 1 mm outward read past the bound, and the skin with one
 *    triangle dropped has an open edge.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the ellipsoid sampling, closed directed edges and the displaced-vertex and dropped-face controls.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes a polar view part and checks populated skin positions against the ellipsoid and paired directed edges around its closed surface.
 * @evidence contracts/development/testing.md#independent-expectations The ellipsoid's implicit equation and independently bounded pole and periodic spline errors constrain positions. Every directed edge of a closed surface must have its reverse.
 */
export function test_engine_geometry_construction_view_pole(): void {
  verify();
}
