import { test_engine_motion_profile_transfer as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_profile_transfer.test";

/**
 * Pins synchronized arrival and the moving boundary of Ruckig's dynamic-DOF case.
 *
 * Scenarios:
 *
 * 1. Three unit-limited joints starting at film second 5 arrive at 9.
 * 2. The reversing middle joint ends with positive velocity.
 * 3. A straight-line transfer keeps its signed displacement ratio at mid-flight.
 * 4. A positive arrival rate forces the middle joint below its destination before arrival.
 */
export function test_engine_motion_profile_transfer(): void {
  verify();
}
