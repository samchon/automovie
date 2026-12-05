import { test_engine_geometry_loft_stations as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_loft_stations.test";

/**
 * `AutoMovieEngineLoftStations.bisect` keeps every flat band within its
 * tolerance: every principal layer is a station, and between two consecutive
 * stations the section at their midpoint departs from the average of their end
 * rings by at most the tolerance.
 *
 * Fixture: the chain of an ellipsoid of half axes 0.03, 0.02 and 0.05 m
 * (realized without its skin), read at 48 probe phases; its curvature keeps
 * every interval far from the recursion's depth bound.
 *
 * Scenarios:
 *
 * 1. At 0.1 and 0.01 mm every layer is a station and every interval's band rule
 *    holds.
 * 2. The 0.01 mm stations with every other interior station dropped leave an
 *    interval past 0.01 mm.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names preserved principal stations, two midpoint tolerances and failure of a deliberately thinned list.
 * @evidence contracts/development/testing.md#behavioral-verification Bisects a curved loft and checks actual midpoint-ring departures from endpoint ring averages, then removes alternate interior stations.
 * @evidence contracts/development/testing.md#independent-expectations Every original layer marks a required station. Midpoint versus chord-average error directly evaluates each claimed band bound, while thinning creates a confirmed excess at the stricter tolerance.
 */
export function test_engine_geometry_loft_stations(): void {
  verify();
}
