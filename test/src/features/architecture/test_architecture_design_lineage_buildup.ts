import { checks } from "../../../../packages/engine/src/architecture/test_architecture_design_lineage_buildup.test";

/**
 * A design lineage's construction plan reads as the build-up a film shows: its
 * deterministic phase schedule as stages, and the lifecycles of drawn subjects
 * as parts.
 *
 * Scenarios:
 *
 * 1. Under `element` and `fixture` the renovation lineage gives its six phases in
 *    schedule order with their labels, and six parts in subject order, the
 *    material layer, opening, space and asset subjects left out.
 * 2. At `strip` the shoring, installed by the earlier sibling `shore`, still
 *    stands, and the demolished south wall is gone; the snapshot reads the same
 *    shoring as `pending` there, because `shore` is not a prerequisite of
 *    `strip`.
 * 3. At every other phase each part's presence equals the snapshot's.
 * 4. A graph holding no subject of the lineage is refused.
 */
export function test_architecture_design_lineage_buildup(): void {
  for (const [, verify] of checks) verify();
}
