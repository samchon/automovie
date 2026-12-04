import { test_archetypes_core_frame_turn as verify } from "../../../../../packages/archetypes/src/core/test_archetypes_core_frame_turn.test";

/**
 * `AutoMovieArchetypeFrame.turn` is the rigid motion turning about a line
 * through a point: `p ↦ R p + (c − R c)`, which keeps the line's points fixed.
 *
 * Scenarios:
 *
 * 1. 90° about +Z through (1, 0, 0): the pivot stays, (2, 0, 0) goes to (1, 1, 0).
 * 2. `move` by that turn carries a frame at (2, 0, 0) to (1, 1, 0), its scale
 *    kept.
 * 3. `chain(after, before)` of two such quarter turns sends (2, 0, 0) to (0, 0,
 *    0), the half turn about the pivot.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the fixed pivot, preserved scale and composition order cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public turn, move and chain operations and reads the resulting transforms.
 * @evidence contracts/development/testing.md#independent-expectations A unit offset about the positive Z axis exchanges the X and Y directions at a quarter turn. Two quarter turns reflect the point about its fixed pivot.
 */
export function test_archetypes_core_frame_turn(): void {
  verify();
}
