import { test_engine_motion_foothold_slide as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_foothold_slide.test";

/**
 * A slipping foothold reads Coulomb motion on the prepared contact plane.
 *
 * Scenarios:
 *
 * 1. From rest on a 3-4-5 grade with coefficient 1/4, acceleration
 *    downhill is 0.4g. The reader clamps outside the slip window.
 * 2. An uphill slide with unit friction stops before lift and holds there.
 * 3. A rooted foothold holds its position. A separating velocity, negative
 *    friction, and an empty slip duration each refuse.
 */
export function test_engine_motion_foothold_slide(): void {
  verify();
}
