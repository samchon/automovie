import { test_engine_geometry_loft_parameter_phases as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_loft_parameter_phases.test";

/**
 * `AutoMovieEngineLoftParameter.phases(rule, polygon)` gives a cyclic polygon's
 * corners phases in [0, 2 pi), the closing edge's crossing allowed to round to
 * the closing knot.
 *
 * Fixture: the diamond (s, e), (0, s), (-s, 0), (0, -s) whose front vertex
 * sits e = sign s epsilon / 16 off its axis (sign -1, 0 or 1), at scales s =
 * 0.001, 1 and 1000, started at each of its four corners.
 *
 * Scenarios:
 *
 * 1. Under the arclength, sagittal and polar rules, every case gives four phases,
 *    each corner at its quarter turn ((i + start) mod 4) pi / 2 within 1e-12
 *    periodically, and leaves every source coordinate unchanged.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names all three rules, the near-seam signed perturbation, scaled corner starts and unchanged source.
 * @evidence contracts/development/testing.md#behavioral-verification Evaluates physical phase assignment over each valid cyclic diamond rotation at three scales and checks every returned phase and input coordinate.
 * @evidence contracts/development/testing.md#independent-expectations A symmetric diamond's corners occupy quarter turns. The perturbation is below the stated periodic tolerance and exercises closure from both sides.
 */
export function test_engine_geometry_loft_parameter_phases(): void {
  verify();
}
