import { test_engine_geometry_planar_region_failure as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_planar_region_failure.test";

/**
 * `AutoMovieEnginePlanarRegion.failure({ outer, holes? }, label?)` returns the
 * first hygiene failure of a planar region, or null when it bounds one
 * unambiguous region. Rings are named "<label> outer ring" and "<label>
 * hole[i]", label "polygon" by default.
 *
 * Scenarios:
 *
 * 1. A 4 m square, alone or with a unit hole inside: null.
 * 2. Outer-ring defects, each the first one found: two points; (0,0) repeated;
 *    three collinear points (no area); (0,0), (3,0), (2,0), (2,2) doubling back
 *    at corner 1; (0,0), (2,2), (2,0), (0,3) crossing between edges 0 and 2;
 *    the label "section" names the ring.
 * 3. Ring relations: a hole touching the outer ring at (0, 1) (outer edge 3, hole
 *    edge 0); a hole outside the outer ring; a hole inside another hole.
 * 4. A unit square at (1e8, 1e8) has nonzero area and passes admission.
 * 5. Nonpositive extrusion depths are refused; a positive depth still produces
 *    finite geometry.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the default and explicit ring labels, first-failure ordering, hole relations, stable translation and depth policy.
 * @evidence contracts/development/testing.md#behavioral-verification Queries real polygon hygiene decisions and extrusion on valid regions, malformed outer rings, touching or nested holes and invalid depths.
 * @evidence contracts/development/testing.md#independent-expectations The authored coordinates create the listed doubled or crossing edges. A translated unit square still encloses area 1. Valid extrusion requires finite positive depth.
 */
export function test_engine_geometry_planar_region_failure(): void {
  verify();
}
