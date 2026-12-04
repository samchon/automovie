import { test_engine_motion_vehicle_slip as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_vehicle_slip.test";

/**
 * Reads free and locked tyres, checks Ackermann continuity and the grip limit.
 *
 * Scenarios:
 * 1. Sliding on a straight projects the wheel speed, or locks the rear tyres.
 * 2. A quarter-turned chassis reversing on a bend steers each wheel along its
 *    own contact velocity.
 * 3. A zero slide angle gives Ackermann steering in both directions.
 * 4. An impossible radius, insufficient grip and reversed axle velocity refuse.
 */
export function test_engine_motion_vehicle_slip(): void {
  verify();
}
