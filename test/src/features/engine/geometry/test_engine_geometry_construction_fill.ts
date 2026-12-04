import { test_engine_geometry_construction_fill as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_construction_fill.test";

/**
 * A construction's fills fair the drawn skin about their datum points.
 *
 * Construction: the merged assembly (left grouping) at chord 1e-4; the datum is
 * one of its own skin vertices (the middle one); fill radius 5 mm.
 *
 * Scenarios:
 *
 * 1. A fill at that skin vertex records no diagnostic, keeps every index, moves at
 *    least one vertex, and moves only vertices within three radii of the
 *    point.
 * 2. A fill whose point stands 0.1 m off the skin records exactly one diagnostic
 *    of contract `fill` and leaves the skin as the plain assembly's.
 * 3. A realized face address fairs the same disc as its world point.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the in-memory assembly, radius and three fill decisions.
 * @evidence contracts/development/testing.md#behavioral-verification Runs the public construction realizer with world and face-addressed fills.
 * @evidence contracts/development/testing.md#independent-expectations The mesh indices must be preserved, an off-skin datum must leave all positions fixed, and two descriptions of one physical datum must produce identical positions.
 */
export function test_engine_geometry_construction_fill(): void {
  verify();
}
