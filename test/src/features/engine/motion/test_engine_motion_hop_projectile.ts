import { test_engine_motion_hop_projectile as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_hop_projectile.test";

/**
 * Repeated hop flights match the public gravity-only projectile reader.
 *
 * Scenarios:
 *
 * 1. The projectile launched at rest length with speed sqrt(2 g h) matches
 *    takeoff, rising flight, apex and descent in both hops.
 * 2. The descending projectile reaches the next touchdown at rest length
 *    with its incoming speed. Outside the plan both ends hold at rest.
 *
 */
export function test_engine_motion_hop_projectile(): void {
  verify();
}
