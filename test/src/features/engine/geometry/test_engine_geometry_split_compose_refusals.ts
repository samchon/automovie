import { test_engine_geometry_split_compose_refusals as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_compose_refusals.test";

/**
 * A composed split refuses a premise it cannot meet with one named diagnostic
 * that leaves the host alone.
 *
 * Fixture and closed forms: see `ConstructionSplitCompose` (cylinders of radius
 * 9 mm crossing the end plane z = -30 mm, `f.0` and `f.2` leaning by b = 0.3
 * toward and away from +x about x = +-15 mm, `f.1` straight down, a host
 * ellipse through the four forks x* = 15 cos b / (1 + cos b), y* = +-sqrt(81 -
 * x*^2), 8 columns, 4 rows, composed rails 6 mm with rounding 1 mm).
 *
 * Scenarios:
 *
 * 1. Children 20 mm apart: `cross 0 times`.
 * 2. Children whose stations start past the end plane: `not admitted in the end
 *    plane`.
 * 3. Children that do not lean, so their skins never part: `never enters`.
 * 4. A host whose ring, of half extents 34 and 16 mm, stands farther from the
 *    composed outline than the rail: `from the composed outline`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names independent crossing, plane, leaning and host-reach failure cases and host preservation.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes each altered fixture and reads the resulting named diagnostic and retained host.
 * @evidence contracts/development/testing.md#independent-expectations The separated children cannot intersect at radius 9, nonleaning parallel skins cannot enter the needed valley, and the widened host exceeds the prescribed rail's reach.
 */
export function test_engine_geometry_split_compose_refusals(): void {
  verify();
}
