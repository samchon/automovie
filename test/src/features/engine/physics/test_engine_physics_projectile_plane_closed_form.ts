import { test_engine_physics_projectile_plane_closed_form as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_projectile_plane_closed_form.test";

/**
 * A drag-free sphere against planes meets the first where a quadratic in time
 * reaches zero, read in closed form with no scan and so no blind spot.
 *
 * Scenarios:
 *
 * 1. Dropped from rest 1.25 m above a floor with a radius of 0.05 m under g =
 *    9.80665 m/s²: its centre falls 1.2 m, so it touches at t = sqrt(2.4 / g),
 *    0.4947038 s, at the floor point under it, normal +Y.
 * 2. A thickness far coarser than the fall does not change the second: the
 *    closed form reads no grid.
 * 3. A plane above the drop is never met and a plane it starts on is met at
 *    the span's start.
 */
export function test_engine_physics_projectile_plane_closed_form(): void {
  verify();
}
