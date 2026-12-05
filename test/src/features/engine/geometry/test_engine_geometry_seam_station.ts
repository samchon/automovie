import { test_engine_geometry_seam_station as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_seam_station.test";

/**
 * `AutoMovieEngineSeamStation` is the station rule along a chain: `curvatures`
 * and `slopes` are the natural cubic spline's second and first derivatives at
 * the stations for every column, `continuous` puts them on a chain's layers
 * except the kept ones, and `copy` signs a shared owner layer into a
 * neighbour's station direction.
 *
 * Fixture: stations 0, 1, 3, 4 with columns (0, 2, 1, 3) and the constant 1,
 * the same knots `AutoMovieEngineNaturalSpline` reads independently.
 *
 * Scenarios:
 *
 * 1. The first column's curvatures are (0, -3.75, 3.75, 0) and its slopes the
 *    natural spline's derivatives at each station within 1e-12; the constant
 *    column's are all 0.
 * 2. `continuous` of a four-layer chain at those stations (mm) gives each layer
 *    those slopes and curvatures; a kept layer keeps its own, and a kept layer
 *    without curvatures is refused.
 * 3. `copy` with factor -1 negates the first derivatives and keeps the second; an
 *    unframed owner's plane is the horizontal plane at its station; an owner
 *    without jets is refused.
 * 4. `flat` and `unflat` are inverse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names natural spline derivatives, protected layers, signed frame copying and flattened values.
 * @evidence contracts/development/testing.md#behavioral-verification Computes the station derivatives, reapplies them to authored layers and tests the reverse direction, absent jets and data conversion.
 * @evidence contracts/development/testing.md#independent-expectations The four stated knots give natural end curvatures zero and interior values ±3.75. Reversing coordinate direction changes first-derivative sign and preserves second derivatives.
 */
export function test_engine_geometry_seam_station(): void {
  verify();
}
