import { test_motions_authoring_group_audience as verify } from "../../../../../packages/motions/src/authoring/test_motions_authoring_group_audience.test";

/**
 * Check projected wave timing and seeded applause schedules for a group.
 *
 * Scenarios:
 * 1. Wave timing follows the seats' projected distances and the authored cue width.
 * 2. Applause preserves seeded solo and synchronized beats within its window.
 */
export function test_motions_authoring_group_audience(): Promise<void> {
  return verify();
}
