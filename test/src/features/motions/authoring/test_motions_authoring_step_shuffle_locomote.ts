import { test_motions_authoring_step_shuffle_locomote as verify } from "../../../../../packages/motions/src/authoring/test_motions_authoring_step_shuffle_locomote.test";

/**
 * A lateral shuffle closes each pair without crossing its stance.
 *
 * Scenarios:
 *
 * 1. The nearer foot leads at a supplied metre-per-second speed. The last
 *    pair preserves the original separation and the public event matches it.
 * 2. A diagonal route is refused on the path axis.
 */
export function test_motions_authoring_step_shuffle_locomote(): Promise<void> {
  return verify();
}
