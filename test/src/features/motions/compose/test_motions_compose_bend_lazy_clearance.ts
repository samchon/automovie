import { test_motions_compose_bend_lazy_clearance as verify } from "../../../../../packages/motions/src/internal/bend-search/test_motions_compose_bend_lazy_clearance.test";

/**
 * A Bend stage on a fixed trunk prepares its clearance readers once while
 * each wrist keeps its own two-bone circle and fallback.
 *
 * Scenarios:
 *
 * 1. Fit two nearby wrists below and forward of the shoulder against one
 *    fixed trunk. Each elbow keeps the segment lengths at its own wrist,
 *    and a repeated read owns its result.
 * 2. A wrist 1 mm beyond the arm's span uses the separately prepared preset.
 * 3. Binding the key places the trunk once. Reading the two wrists and
 *    revisiting the first reads no new model.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the fixed trunk, two distinct wrist circles, fallback and observed preparation boundary.
 * @evidence contracts/development/testing.md#behavioral-verification Calls Bend's public staged reader with a stored body and records reads of its FK and tangle inputs.
 * @evidence contracts/development/testing.md#independent-expectations Segment lengths come from canonical rest joints, the refused wrist's distance from their sum, and the fallback from the independent hang preset.
 */
export function test_motions_compose_bend_lazy_clearance(): Promise<void> {
  return verify();
}
