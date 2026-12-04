import { test_engine_physics_wind_prepare as verify } from "../../../../../packages/engine/src/internal/wind/test_engine_physics_wind_prepare.test";

/**
 * Pin the prepared wind's power-law profile and speed bound.
 *
 * Scenarios:
 * 1. A 3-4-5 mean has speed 5 m/s and survives out-of-order reads and source
 *    and result mutation.
 * 2. Square-root shear takes the reference velocity to twice its value at
 *    four times the reference height and vanishes at ground level.
 * 3. Calm wind and zero shear exponent retain finite speed bounds.
 * 4. Negative gust intensity, zero length and invalid shear inputs refuse.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Reads several points and times from the public field and verifies admission failures before sampling.
 * @evidence contracts/development/testing.md#independent-expectations Uses the 3-4-5 triangle and the square-root height ratio.
 * @evidence contracts/development/common.md#meaningful-documentation Explains the reference velocity and why an increasing profile has no finite global maximum.
 */
export function test_engine_physics_wind_prepare(): void {
  verify();
}
