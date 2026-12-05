import { test_ingest_humanoid_skeleton_multi_skin as verify } from "../../../../packages/ingest/src/model/test_ingest_humanoid_skeleton_multi_skin.test";

/**
 * Multi-skin documents map humanoid slots over every skin's joints, not only
 * `skins[0]` (#1104): exporters bind clothes/hair as their own skins with no
 * ordering guarantee, so the body rig must be found wherever it sits. The union
 * is first-wins per slot in document order, and single-skin behavior is
 * untouched.
 *
 * Scenarios:
 *
 * 1. An accessory-first document (skin "cloth" holds only an unmapped `Button`,
 *    skin "body" holds `Hips → Spine`) still yields the body skeleton: before
 *    the fix `skins[0]` had no hips and the whole character demoted to `null`.
 * 2. Negative twin: the same joints with the body skin first yield the identical
 *    skeleton, pinning order independence when slots do not conflict.
 * 3. Complementary partial skins union: skin one maps `Hips`, skin two maps
 *    `Spine` (sharing the hips joint), and the emitted skeleton carries both
 *    slots with `spine` parenting `hips` across the skin boundary.
 * 4. First-wins across skins: when two skins name distinct nodes `Spine`, the
 *    earlier skin's node owns the slot: the later duplicate is dropped,
 *    matching the single-skin duplicate rule.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls the mapper with reordered, complementary and conflicting skins, checking mapped slots, hierarchy and first-owner rest; reading only the first skin or replacing an earlier slot fails.
 * @evidence contracts/development/testing.md#independent-expectations Authored joint names and parent edges determine hips/spine membership, and the earlier Spine's quarter-metre offset fixes the first-wins expectation independently.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the 4 numbered scenarios it runs, each sentence naming the input and the behavior it pins (first: An accessory-first document (skin "cloth" holds only an unmapped `Button`, skin "body" holds `Hips → Spine`) still yields the body...).
 */
export function test_ingest_humanoid_skeleton_multi_skin(): void {
  verify();
}
