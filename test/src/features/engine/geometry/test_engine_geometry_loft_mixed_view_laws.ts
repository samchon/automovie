import { test_engine_geometry_loft_mixed_view_laws as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_loft_mixed_view_laws.test";

/**
 * A mixed span blends two view laws (`IAutoMovieLoftSectionConnectSpanMixed` with view sources on both sides): with its native law
 * inside (`nativeEnd: "inside"`), the native law owns the span's core, the other law both its ends, and over each taper the two are
 * blended at equal phase by the quintic weight. So a feature line on its own station domain is one span on the plain family's chain.
 *
 * Fixture: two made families lofted round one horizontal path from station 0 to 100 mm (`AutoMovieEngineViewLoft`): the plain one a
 * cone of radius `20 + 0.1 s` mm, the line an ellipse of half axes `24 + 0.1 s` and `17 + 0.05 s` mm. The plain chain carries one
 * mixed span from 30 to 70 mm, the line's source inside, the plain source outside, with a 10 mm taper at each end.
 *
 * Scenarios:
 *
 * 1. On the core, stations 40, 50 and 60 mm, the chain reads the line's own chain within 1e-9 mm at every phase read.
 * 2. Outside the span, stations 10, 25, 75 and 90 mm, it reads the plain chain within 1e-9 mm.
 * 3. At each taper's middle, stations 35 and 65 mm, it reads the mean of the two within 1e-9 mm: the quintic is a half there.
 * 4. At the four joints, stations 30, 40, 60 and 70 mm, its first and second station derivatives read from either side agree:
 *    the blend is C2 there.
 * 5. A span whose inside law has no taper is refused where it is read.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Each scenario reads the public chain reader (`AutoMovieEngineLoftPoint.point`) on lofted chains against the two families' own chains, independently lofted.
 * @evidence contracts/development/testing.md#independent-expectations The core and the outside are the two families exactly; the taper's middle is their mean by the quintic's symmetry; continuity is read by one-sided differences on each side, which a linear or a cubic weight fails at the second derivative.
 * @evidence contracts/development/common.md#meaningful-documentation The comment states the contract, the fixture and each scenario's expectation.
 */
export function test_engine_geometry_loft_mixed_view_laws(): void {
  verify();
}
