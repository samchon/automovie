import { test_engine_geometry_view_parameter as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_view_parameter.test";

/**
 * `AutoMovieEngineViewParameter` maps a station to a source parameter: a root
 * map +-sqrt(distance from a pole) or an angle map 2 asin sqrt((s - bottom) /
 * span), with its inverse (`station`), its derivatives in the station (`jet`),
 * the station's in the parameter (`inverseJet`), and one parameter's
 * derivatives in another (`transferJet`).
 *
 * Fixture: the root map from pole 10 upward (bottom) and downward (top); the
 * angle map on [0, 4]; a second angle map on [1, 5].
 *
 * Scenarios:
 *
 * 1. Root: 14 reads 2 and 6 reads -2 downward, and back; below the pole the read
 *    is refused, within tolerance of it 0; `jet` at 14 is (1/4, -1/32),
 *    `inverseJet` (4, 2).
 * 2. Angle: 0, 1, 2, 3, 4 read 0, pi/3, pi/2, 2 pi/3, pi, and back; outside the
 *    read is refused; `jet` at 1 is (1/sqrt 3, -1/sqrt 27), `inverseJet` (sqrt
 *    3, 1).
 * 3. `contains` admits the domain and its tolerance, 5e-3 of the span (0.02 on [0,
 *    4]) or of the root coordinate's magnitude (0.05 at the pole 10), only:
 *    -0.01 and 9.99 are in and read as the endpoint, -0.1 and 9.9 are out;
 *    `prepare` copies a map and refuses a non-increasing angle map.
 * 4. `transferJet` from the root map at 0 to the angle map [0, 4] at station 1 is
 *    (sqrt 3 / 2, -1/4); from [0, 4] to [1, 5] it matches central differences
 *    in the target parameter within 1e-6; a map to itself is (1, 0); outside a
 *    domain null.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names root and angle read and inverse jets, checked domains, ownership and transfer derivative comparisons.
 * @evidence contracts/development/testing.md#behavioral-verification Queries each map and inverse at authored stations, exercises tolerance and invalid domain input, and compares jets with closed forms or differences.
 * @evidence contracts/development/testing.md#independent-expectations Differentiating sqrt distance and twice asin sqrt of a span gives the stated jets and inverses. The transfer follows the chain rule and a map transferred to itself has unit slope.
 */
export function test_engine_geometry_view_parameter(): void {
  verify();
}
