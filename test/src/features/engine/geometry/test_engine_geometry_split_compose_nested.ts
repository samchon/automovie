import { test_engine_geometry_split_compose_nested as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_compose_nested.test";

/**
 * A composed split whose host is a composed split's child, as a palm that parts
 * from a wrist and is itself parted into fingers.
 *
 * Fixture: `f.0` and `f.2` about x = +-7.5 mm on a host of half extents 17 and
 * sqrt(81 - (7.5 cos b)^2) mm, `f.0` carrying a second composed split at its
 * far end (60 mm along its axis) into `g.0` and `g.1`, cylinders of radius 7 mm
 * 3.5 mm either side of its axis leaning 0.3 rad apart from it. Both splits
 * have the fixture's columns (`ConstructionSplitCompose.COLUMNS`).
 *
 * Scenarios:
 *
 * 1. No diagnostic; the faces hold both splits' bands and children.
 * 2. The outer forks still stand at x = 0 within 1e-6 mm.
 * 3. The two sections of the fingers cross in `f.0`'s end plane on the line U = 0,
 *    so the inner seam plane is that line's plane through `f.0`'s axis and the
 *    inner forks stand where it meets `f.0`'s end ring: on the axis in the
 *    first section axis and 9 mm either side along the second, within 1e-6 mm.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names both split levels, outer fork invariance and the inner frame check.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes a split whose child hosts another split and checks lists of bands and the generated fork positions in each owner frame.
 * @evidence contracts/development/testing.md#independent-expectations Symmetric outer children cross at x = 0. The inner mirrored pair crosses on U = 0, which intersects its host's radius-9 ring at ±9 on the second axis.
 */
export function test_engine_geometry_split_compose_nested(): void {
  verify();
}
