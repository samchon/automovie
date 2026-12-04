import { test_engine_physics_projectile_mixed_contact as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_projectile_mixed_contact.test";

/**
 * Preserve mixed projectile contact ordering and read only needed kinematics.
 *
 * Scenarios:
 *
 * 1. An opaque translating sphere meets the ball before, at, or after the
 *    fixed plane. At the exact shared grid key the input order breaks ties.
 * 2. A deeper initial overlap wins across the two collider kinds. Continuing
 *    away from a resolved plane still detects the independent return root.
 * 3. The speed and step readers use the endpoint speeds and the tail's spin
 *    bound without asking for projectile positions.
 */
export function test_engine_physics_projectile_mixed_contact(): void {
  verify();
}
