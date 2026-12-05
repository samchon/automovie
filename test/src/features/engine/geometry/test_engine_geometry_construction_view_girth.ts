import { test_engine_geometry_construction_view_girth as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_construction_view_girth.test";

/**
 * A view part whose fullness is its tape girth (`IAutoMovieConstructionGirth`)
 * realizes sections whose taut tape is that girth; one girth gives one
 * shoulder, so the inscribed ellipse's perimeter gives the ellipse.
 *
 * Fixture: a straight part of half axes a = 0.03 and b = 0.02 m over five
 * stations, its girth the ellipse's AGM perimeter, realized without its skin.
 * The taut tape is the perimeter of the convex hull (Andrew's monotone chain)
 * of the section at 1024 phases, which under-reads by under 4e-6 of it; the
 * periodic cubic section errs by at most `ConstructionChecks.polarSpline`, the
 * bound, so the tape tolerance is 2 pi bound + 4e-6 perimeter.
 *
 * Scenarios:
 *
 * 1. No diagnostic; at every station the tape is the girth within its tolerance,
 *    and the section at 64 phases stands on the ellipse within the bound.
 * 2. The tape read against a girth three tolerances larger misses it.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the authored tape length, elliptical station checks, independent sampling error and an oversized comparison.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes the tape-driven part and measures its sections with a separately sampled convex perimeter and ellipse check.
 * @evidence contracts/development/testing.md#independent-expectations The AGM ellipse perimeter fixes the required tape. Convex hull chord sampling and the periodic section error give the stated tolerance. A length three tolerances larger cannot agree.
 */
export function test_engine_geometry_construction_view_girth(): void {
  verify();
}
