import { test_engine_geometry_split_compose_pair as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_compose_pair.test";

/**
 * A composed split in two.
 *
 * Fixture: `f.0` and `f.2` about x = +-7.5 mm on a host of half extents 17 and
 * sqrt(81 - (7.5 cos b)^2) mm; `ConstructionSplitCompose` for the rest.
 *
 * Scenarios:
 *
 * 1. The split in two records no diagnostic; both forks stand at x = 0; the seam
 *    columns lie in the plane x = 0 within 1e-6 mm, within 0.3 mm of `f.0`'s
 *    skin there (y^2 + (d sin b + 7.5 cos b)^2 = 81 at the depth d) and reach
 *    0.9 of its depth (9 - 7.5 cos b) / sin b; `band.f.0`'s end edge lies on
 *    the zero set of the smooth minimum of its end plane and seam plane
 *    distances within 1e-7 mm.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names two-child forks, seam plane, cylinder-fit and smooth-distance end-edge checks.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes a two-child composed end and evaluates its band seam and rail against the stated geometric constraints.
 * @evidence contracts/development/testing.md#independent-expectations Mirror symmetry fixes both forks and the seam in x = 0. The cylinder equation supplies expected valley depth and the authored plane distances define the rail zero set.
 */
export function test_engine_geometry_split_compose_pair(): void {
  verify();
}
