import { test_engine_physics_prepare_physical_geometry_boundary as verify } from "../../../../../packages/engine/src/internal/physical-geometry/test_engine_physics_prepare_physical_geometry_boundary.test";

/**
 * The engine's exact convex queries find touching at zero distance without
 * changing the caller's accepted distance.
 *
 * Scenarios:
 *
 * 1. The original decimal-radius sphere tangent is returned with zero native
 *    distance at default and tiny explicit prediction.
 * 2. Offset/rotated sphere, capsule and box boundaries preserve native witnesses
 *    and null impulse.
 * 3. A representable positive gap stays absent at default and is admitted only by
 *    an explicit sufficient prediction.
 * 4. Query inputs remain unchanged, and a negative prediction is refused rather
 *    than measured.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies exact convex tangency, explicit separated-pair prediction, native witnesses and invalid prediction refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Queries direct and transformed sphere, capsule and box placements at zero distance and a representable gap, and submits a negative prediction.
 * @evidence contracts/development/testing.md#independent-expectations True tangency has native distance zero. Positive gap is absent by default and admitted only with sufficient explicit prediction, keeping its positive distance and geometric impulse null.
 */
export function test_engine_physics_prepare_physical_geometry_boundary(): Promise<void> {
  return verify();
}
