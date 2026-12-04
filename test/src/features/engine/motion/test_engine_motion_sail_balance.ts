import { test_engine_motion_sail_balance as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_sail_balance.test";

/**
 * Checks sail equilibrium, a timed tack and flat-bottom planing.
 *
 * Scenarios:
 * 1. A following wind balances forward resistance with a level hull.
 * 2. A symmetric tack passes head to wind halfway through its time.
 * 3. A flat bottom places the centre of pressure beneath the mass.
 * 4. A higher resting draft increases reported rise by the same amount.
 * 5. An aft centre exceeds the published flat-bottom porpoising threshold.
 */
export function test_engine_motion_sail_balance(): void {
  verify();
}
