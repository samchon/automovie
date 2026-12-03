import { AutoMovieEnginePhysicalProjectile } from "@automovie/engine";
import type {
  IAutoMovieHit,
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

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
  const g: number = 9.80665;
  const projectile: IAutoMovieProjectile = {
    origin: { x: 0.3, y: 1.25, z: -0.2 },
    velocity: { x: 0, y: 0, z: 0 },
    gravity: { x: 0, y: -g, z: 0 },
  };
  const floor: IAutoMovieProjectileFirstContact.ICollider =
    AutoMovieEnginePhysicalProjectile.planeCollider(
      "floor",
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
    );
  function hit(thickness: number): IAutoMovieHit | null {
    return AutoMovieEnginePhysicalProjectile.firstContact(
      projectile,
      [floor],
      { start: 0, end: 2 },
      { radius: 0.05, thickness },
    );
  }
  const expected: number = Math.sqrt(2.4 / g);

  // 1.
  const first: IAutoMovieHit | null = hit(0.01);
  TestValidator.predicate(
    "the sphere touches the floor at sqrt(2.4 / g)",
    first !== null &&
      first.collider === "floor" &&
      Math.abs(first.time - expected) <= 1e-12 &&
      Math.abs(expected - 0.4947038) <= 1e-7 &&
      Math.abs(first.point.x - 0.3) <= 1e-12 &&
      Math.abs(first.point.y) <= 1e-12 &&
      first.normal?.y === 1,
  );

  // 2.
  const coarse: IAutoMovieHit | null = hit(5);
  TestValidator.predicate(
    "the second does not depend on the thickness",
    coarse !== null && coarse.time === first!.time,
  );

  // 3.
  const ceiling: IAutoMovieProjectileFirstContact.ICollider =
    AutoMovieEnginePhysicalProjectile.planeCollider(
      "ceiling",
      { x: 0, y: 3, z: 0 },
      { x: 0, y: -1, z: 0 },
    );
  const resting: IAutoMovieProjectileFirstContact.ICollider =
    AutoMovieEnginePhysicalProjectile.planeCollider(
      "resting",
      { x: 0, y: 1.25, z: 0 },
      { x: 0, y: 1, z: 0 },
    );
  TestValidator.predicate(
    "a plane above is never met; a plane underfoot at the start is met then",
    AutoMovieEnginePhysicalProjectile.firstContact(
      projectile,
      [ceiling],
      { start: 0, end: 2 },
      { radius: 0.05, thickness: 0.01 },
    ) === null &&
      AutoMovieEnginePhysicalProjectile.firstContact(
        projectile,
        [resting],
        { start: 0, end: 2 },
        { radius: 0.05, thickness: 0.01 },
      )?.time === 0,
  );
}
