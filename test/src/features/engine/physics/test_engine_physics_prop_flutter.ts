import { test_engine_physics_prop_flutter as verify } from "../../../../../packages/engine/src/internal/physical-prop/test_engine_physics_prop_flutter.test";

/**
 * Pins thin-plate descent, relative wind, and the landing event.
 *
 * Scenarios:
 * 1. A broadside plate follows the added-mass and quadratic drag solution.
 * 2. Launch with spin and observe the predicted rotational lift at release.
 * 3. A dense plate turns its broad face over before touching the ground.
 * 4. An initially intersecting plate or a nonhorizontal span is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the expected descent, release lift, visible turn, and refusal conditions.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public flutter kernel and reads its pose, rates, landing, and refusals directly.
 * @evidence contracts/development/testing.md#independent-expectations Uses the closed-form broadside fall, circulation at release, a broad-face inversion before ground, and the declared clearance and tilt limits.
 */
export function test_engine_physics_prop_flutter(): void {
  verify();
}
