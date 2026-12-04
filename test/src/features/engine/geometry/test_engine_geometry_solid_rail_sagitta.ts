import { test_engine_geometry_solid_rail_sagitta as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_solid_rail_sagitta.test";

/**
 * `AutoMovieEngineSolidRailSolve.atlas` settles a host rail whose root lies
 * between a face's kept edge chords and the exact curve a neighbouring face
 * ends on: a cycle sampled from an exact curve reads that curve between its
 * vertices.
 *
 * Fixture: a radius-10 cylinder sheet (u along y) trimmed at its start by the
 * curve u = g(v) = 5 cos v, and a band ending on that curve, both sampled at 24
 * phases. At v* = pi + h / 2 (h = 2 pi / 24) the chord of g stands above the
 * curve; the root sits 0.7 of the way from the curve to the chord; the rail is
 * 0.25 wide along +y.
 *
 * Scenarios:
 *
 * 1. Premise: curve < root < chord at v*.
 * 2. Started on the sheet at u = root + 0.1 and root + 0.3, and on the band at u
 *    -0.1 and -0.05, the rail settles at v* within 1e-9 on the sheet at u =
 *    root or on the band at u = root - 0.5 - g(v*).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the exact curve-versus-chord premise and settlement on both adjacent charts.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the cylinder and band and applies the public rail solve from two seeds per chart, comparing their returned coordinates.
 * @evidence contracts/development/testing.md#independent-expectations The cosine boundary evaluated halfway between phase knots gives the exact curve while interpolation gives its chord. The authored root and band frame determine the two expected station coordinates.
 */
export function test_engine_geometry_solid_rail_sagitta(): void {
  verify();
}
