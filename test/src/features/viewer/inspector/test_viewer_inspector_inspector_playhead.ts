import { test_viewer_inspector_inspector_playhead as verify } from "../../../../../packages/viewer/src/inspector/test_viewer_inspector_inspector_playhead.test";

/**
 * The inspector's playhead is an external store whose snapshot changes identity
 * only when a member changes, keeps its second within the subject, plays at its
 * rate and stops at the end.
 *
 * Scenarios:
 *
 * 1. Before a duration is set, play does nothing; after `setDuration(2)` a seek
 *    past either end lands on 0 or 2, and a seek that does not move keeps the
 *    snapshot object and notifies no listener.
 * 2. Playing at rate 0.5, one wall second advances half a subject second; a
 *    negative wall time moves nothing; a paused playhead does not move. The two
 *    moving seeks counted as jumps and playing did not.
 * 3. Advancing past the end stops at the duration and pauses; play from the end
 *    restarts at zero as a third jump.
 * 4. A listener hears each change until it unsubscribes, and a duration or rate
 *    that is not positive is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes progress, clamping, rate, endpoint restart and subscribers.
 * @evidence contracts/development/testing.md#behavioral-verification Drives the public playhead with literal wall time and seek commands, then checks state identity, notifications and jump semantics.
 * @evidence contracts/development/testing.md#independent-expectations One wall second at half speed advances half a film second. Literal zero and duration are the clamps, and an unchanged snapshot or negative tick has no elapsed motion.
 */
export function test_viewer_inspector_inspector_playhead(): void {
  verify();
}
