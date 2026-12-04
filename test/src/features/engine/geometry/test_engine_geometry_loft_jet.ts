import { test_engine_geometry_loft_jet as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_loft_jet.test";

/**
 * A loft chain of the polynomial circle r(y) = 3 + y + y^2 (a circle about the
 * y axis whose radius is that polynomial in the station y, authored with exact
 * first and second station derivatives) is read by `AutoMovieEngineLoftChain`,
 * `AutoMovieEngineLoftJet` and `AutoMovieEngineLoftPoint` against the closed
 * form
 *
 * P = (r cos t, y, r sin t), p_s = (r' cos t, 1, r' sin t), p_t = (-r sin t, 0,
 * r cos t), p_ss = (2 cos t, 0, 2 sin t), p_st = (-r' sin t, 0, r' cos t), p_tt
 * = (-r cos t, 0, -r sin t), with r' = 1 + 2y,
 *
 * Every component within 2e-8.
 *
 * Chain: stations 0, 0.5 and 1, section order 64, 40 samples.
 *
 * Scenarios:
 *
 * 1. `AutoMovieEngineLoftChain.bracket` of 0.25 is the layers [0, 1] and of 0.75
 *    the layers [1, 2].
 * 2. `AutoMovieEngineLoftJet.at` at stations 0, 0.125, 0.5, 0.9, 1 and phases
 *    -0.31, 0, 0.77, 3.7 equals the closed form in all six vectors.
 * 3. `AutoMovieEngineLoftPoint.point` and `AutoMovieEngineLoftPoint.point` equal
 *    the closed point, and `AutoMovieEngineLoftPoint.sampler` of a station at
 *    several phases gives the same points as `point`.
 * 4. Original-source reads agree with the same closed form across repeated and
 *    shuffled stations. A retained point reader keeps its station, and direct
 *    reads continue to obtain their own world axis.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names full second-order jets, knot brackets and consistent point/sampler routes.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the six derivative vectors and public samplers on a polynomial-radius chain and its original source at authored and interior stations. The source case shuffles stations, retains a point reader, and counts calls to the supplied world axis.
 * @evidence contracts/development/testing.md#independent-expectations Differentiating (r cos φ, y, r sin φ) with r = 3+y+y² gives the six expected vectors. The three stated layer stations separately determine the two brackets.
 */
export function test_engine_geometry_loft_jet(): void {
  verify();
}
