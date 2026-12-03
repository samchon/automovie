import { AutoMovieEnginePhysicalProjectile } from "@automovie/engine";
import type {
  IAutoMovieHit,
  IAutoMovieProjectile,
  IAutoMovieProjectileDragInterval,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileFlight,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { PhysicalTolerance } from "../../internal/PhysicalTolerance";
import { nclose } from "../../internal/predicates";

/**
 * Zero drag preserves accelerating-flight contact resolution and bounded reader
 * requests.
 *
 * Scenarios:
 *
 * 1. Each zero drag factor yields no finite all-time speed bound under gravity and
 *    still detects passage through a thin sphere.
 * 2. A zero-gravity zero-drag flight retains its finite launch-speed bound.
 * 3. Both direct readers refuse nonfinite time; finite negative reads hold launch
 *    state and the first interval.
 * 4. Direct flight construction rejects an overflowing drag factor.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States speed bounds, prelaunch reads and refusals for unbounded query times and drag-factor overflow.
 * @evidence contracts/development/testing.md#behavioral-verification Builds direct drag-flight readers with each drag factor set to zero and queries thin colliders, prelaunch time and invalid parameters.
 * @evidence contracts/development/testing.md#independent-expectations Gravity permits unbounded speed with zero drag, while zero gravity retains launch speed. A thin collider fixture catches an unsound finite bound and finite prelaunch time retains phase zero.
 */
export function test_engine_physics_projectile_drag_flight(): void {
  const still: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const collider: IAutoMovieProjectileFirstContact.ICollider =
    AutoMovieEnginePhysicalProjectile.shapeCollider(
      "sphere",
      {
        id: "sphere",
        material: "solid",
        kind: "sphere",
        radius: 0.1,
        transform: still,
      },
      { type: "static", pose: still },
    );
  const colliders: readonly IAutoMovieProjectileFirstContact.ICollider[] = [
    collider,
  ];
  const span: IAutoMovieProjectileFirstContact.ISpan = { start: 0, end: 1 };
  const options: IAutoMovieProjectileFirstContact.IOptions = {
    radius: 0,
    thickness: 0.05,
  };
  for (const zero of ["coefficient", "area", "density"] as const) {
    const projectile: IAutoMovieProjectile = {
      origin: { x: 0, y: 1, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      gravity: { x: 0, y: -10, z: 0 },
      drag: { coefficient: 1, area: 1, density: 1, mass: 1, [zero]: 0 },
    };
    const flight: IAutoMovieProjectileFlight =
      AutoMovieEnginePhysicalProjectile.dragFlight(projectile);
    TestValidator.predicate(
      `${zero}=0 has an unbounded global speed`,
      flight.fastest === Infinity,
    );
    const hit: IAutoMovieHit | null =
      AutoMovieEnginePhysicalProjectile.firstContact(
        projectile,
        colliders,
        span,
        options,
      );
    TestValidator.predicate(
      `${zero}=0 detects the thin collider`,
      hit !== null &&
        Math.abs(hit.time - Math.sqrt(0.18)) < PhysicalTolerance.CONTACT_TIME,
    );
  }
  const constant: IAutoMovieProjectile = {
    origin: { x: 0, y: 0, z: 0 },
    velocity: { x: 3, y: 4, z: 0 },
    gravity: { x: 0, y: 0, z: 0 },
    drag: { coefficient: 0, area: 1, mass: 1 },
  };
  const flight: IAutoMovieProjectileFlight =
    AutoMovieEnginePhysicalProjectile.dragFlight(constant);
  TestValidator.predicate(
    "zero gravity keeps the launch-speed bound",
    nclose(flight.fastest, 5),
  );
  const interval: IAutoMovieProjectileDragInterval = flight.interval(-1);
  TestValidator.predicate(
    "finite prelaunch reads hold the launch",
    nclose(flight.at(-1).position.y, 0) &&
      nclose(interval.start, 0) &&
      nclose(interval.end, flight.step),
  );
  assert.throws(() => flight.at(Infinity), RangeError);
  assert.throws(() => flight.interval(Infinity), RangeError);
  assert.throws((): void => {
    AutoMovieEnginePhysicalProjectile.dragFlight({
      ...constant,
      drag: {
        coefficient: Number.MAX_VALUE,
        area: Number.MAX_VALUE,
        density: 1,
        mass: 1,
      },
    });
  }, RangeError);
}
