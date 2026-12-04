import { test_engine_geometry_split_compose_skin as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_compose_skin.test";

/**
 * The composed split's skin is watertight.
 *
 * Fixture: `ConstructionSplitCompose` with lean 0.3, three children and the
 * host, realized with its skin at chord 1e-4 m, at 32 columns: the skin is the
 * one reading the fixture's fewest columns (8) cannot carry, since its mesher
 * records a diagnostic there.
 *
 * Scenarios:
 *
 * 1. Every edge of the skin is used by exactly two triangles, except the edges on
 *    the four free ends (the host's bottom at z = 0.06 m and each child's far
 *    end 60 mm along its axis from the end plane), and by none in more.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the 32-column skin, expected free ends and required edge incidence.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the actual composed skin and counts triangle incidences for each edge in relation to its free ends.
 * @evidence contracts/development/testing.md#independent-expectations A watertight interior edge needs exactly two incident triangles. Only the four authored free ends permit an unmatched edge.
 */
export function test_engine_geometry_split_compose_skin(): void {
  verify();
}
