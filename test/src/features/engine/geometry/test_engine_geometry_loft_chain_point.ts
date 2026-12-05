import { test_engine_geometry_loft_chain_point as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_loft_chain_point.test";

/**
 * `AutoMovieEngineLoftPoint.point(chain, s, t)` reads a spline chain's point
 * exactly as the station's whole sampler
 * (`AutoMovieEngineLoftPoint.sampler(chain, s)`) does, bit for bit.
 *
 * Fixture: made spline chains of order 16 over layers at 0, 40, 95, 150 and 200
 * mm, their numbers from a fixed linear congruential sequence: cubic (no
 * station curvatures, level layers), quintic (curvatures and moving planes with
 * their station derivatives), lifted on every layer with lift curvatures, and
 * lifted on odd layers only.
 *
 * Scenarios:
 *
 * 1. At 23 stations (the layers, between them and both ends) and 19 phases
 *    (negative, past a turn, on and between controls), read twice, every
 *    coordinate of `point` is `Object.is` the sampler's.
 * 2. The quintic chain with one control of layer 2 moved by 1e-9 mm reads a
 *    different point beside that layer.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names bitwise point/sampler agreement across phase and station variation, with changed-control sensitivity.
 * @evidence contracts/development/testing.md#behavioral-verification Reads public point and sampler routes on fixed seeded chains repeatedly and compares exact components. Moves one nearby quintic control in a negative control.
 * @evidence contracts/development/testing.md#independent-expectations A station point and that station's sampler evaluate the same spline and chart at the same phase. The perturbed control provides a distinct source surface to catch frozen or ignored inputs.
 */
export function test_engine_geometry_loft_chain_point(): void {
  verify();
}
