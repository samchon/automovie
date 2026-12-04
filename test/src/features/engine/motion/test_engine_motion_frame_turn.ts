import { test_engine_motion_frame_turn as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_frame_turn.test";

/**
 * A `turn` frame target turns another target's frame about the line through
 * two targets' origins, all read at the same second.
 *
 * Scenarios:
 *
 * 1. A frame at (1, 0, 0) turned 90 degrees about the line from the origin
 *    toward (0, 1, 0), the +Y axis, stands at (0, 0, -1), its rotation turned
 *    the same 90 degrees about +Y.
 * 2. A line through one point is refused.
 */
export function test_engine_motion_frame_turn(): void {
  verify();
}
