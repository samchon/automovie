import { test_engine_geometry_loft_chain_reads as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_loft_chain_reads.test";

/**
 * `AutoMovieEngineLoftChain` reads a chain of section layers along its
 * stations: the section coefficients by the Hermite rule (`coefficients`,
 * `derivative`), the principal interval (`bracket`), the plane (`frame`), the
 * central axis (`axis`, the section's control-point mean placed in its plane),
 * plane coordinates of world points (`local`), a ring of world points (`ring`)
 * and one section (`section`).
 *
 * Fixture: two horizontal layers at 0 and 10 mm of an order-4 spline chain, a
 * radius-2 section centred at (1, 3) and the same centred at (2, 3), each layer
 * carrying the slope (difference / 10) that makes the Hermite rule linear.
 *
 * Scenarios:
 *
 * 1. At 2.5 mm the coefficients are a quarter of the way, the derivative the
 *    difference over 10, and the bracket [0, 1]; the top layer also belongs to
 *    [0, 1]; 11 mm is refused.
 * 2. The frame at 2.5 is horizontal through y = 2.5; the axis is (1.25, 2.5, 3).
 * 3. `local` of the world point (4, 2.5, 3) is (4, 3); the ring at phases 0 and pi
 *    lies in y = 2.5; no layer lifts, so `lift` is null.
 * 4. `section` of a spline chain is `AutoMovieEngineSplineCurve.evaluate`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names Hermite coefficients, bracket, world frame, axis, local projection, ring and section results.
 * @evidence contracts/development/testing.md#behavioral-verification Calls each chain reader on two authored horizontal layers and evaluates points in their encoded station coordinates.
 * @evidence contracts/development/testing.md#independent-expectations The given endpoint slopes make the Hermite interpolant linear. At 2.5 mm it is one quarter of the change, so the centre and section frame are known independently.
 */
export function test_engine_geometry_loft_chain_reads(): void {
  verify();
}
