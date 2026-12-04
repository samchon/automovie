import { test_engine_physics_prop_spin_down as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_prop_spin_down.test";

/**
 * Pins the Euler disc’s precession law, support loss and stationary endpoint.
 *
 * Scenarios:
 * 1. A disc follows Moffatt’s tilt and rate exponents at shuffled film seconds.
 * 2. The rim stays on the table and precession stops when the disc goes flat.
 * 3. A disc in inviscid air retains its precession rate indefinitely.
 * 4. An off-plane spin point and an edge-on initial tilt are refused.
 */
export function test_engine_physics_prop_spin_down(): void {
  verify();
}
