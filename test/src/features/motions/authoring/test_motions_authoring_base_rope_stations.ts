import { test_motions_authoring_base_rope_stations as verify } from "../../../../../packages/motions/src/internal/jump-rope/test_motions_authoring_base_rope_stations.test";

/**
 * An upright rope climb seats its hands exactly at the requested rise.
 *
 * Scenarios:
 * 1. Integral strides pass the trailing hand over the leading one.
 * 2. A shorter final move advances each hand without overrunning the end.
 * 3. A zero rise adds no moves; negative travel mirrors the station order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the whole and fractional grip changes.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the station planner used by upright rope support on typed lengths.
 * @evidence contracts/development/testing.md#independent-expectations Names each moving hand and compares its required absolute height, then checks the final spacing and line bounds.
 */
export function test_motions_authoring_base_rope_stations(): void {
  verify();
}
