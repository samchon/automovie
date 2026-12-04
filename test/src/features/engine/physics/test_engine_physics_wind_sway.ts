import { test_engine_physics_wind_sway as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_wind_sway.test";

/**
 * Pin the world-space branch bend under steady and seeded winds.
 *
 * Scenarios:
 * 1. Uniform crosswind loads a cylindrical branch with a fixed root.
 * 2. Parallel flow produces no transverse load.
 * 3. A seeded gust varies by time and replays in any order.
 * 4. A zero tip or critical damping is refused in preparation.
 * 5. Ground-level roots still bend in a field whose shear rises with height.
 * 6. A custom field samples the rest midpoint once and bends a tapered beam.
 *
 */
export function test_engine_physics_wind_sway(): void {
  verify();
}
