import { AutoMovieEnginePhysicalProjectile } from "@automovie/engine";
import type {
  IAutoMovieHit,
  IAutoMoviePhysicalShape,
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/** Exercise the round feature roots separately from the thickness-based scan. */
export function test_engine_physics_projectile_round_contact(): void {
  const transform: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const ball: IAutoMoviePhysicalShape = {
    id: "ball",
    kind: "sphere",
    material: "wood",
    radius: 0.25,
    transform,
  };
  const capsule: IAutoMoviePhysicalShape = {
    ...ball,
    id: "capsule",
    kind: "capsule",
    halfLength: 1,
  };
  const sphere = AutoMovieEnginePhysicalProjectile.shapeCollider(
    ball.id,
    ball,
    transform,
  );
  const post = AutoMovieEnginePhysicalProjectile.shapeCollider(
    capsule.id,
    capsule,
    transform,
  );
  const plane = AutoMovieEnginePhysicalProjectile.planeCollider(
    "plane",
    { x: 0.25, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
  );

  // x(t) = 1.5 - t - 2 t squared. The two quarter-metre radii
  // first touch on the x axis at x = 0.5, exactly 0.5 seconds.
  function hit(
    y: number,
    colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
    span: IAutoMovieProjectileFirstContact.ISpan = { start: 0, end: 1 },
    tail?: IAutoMovieVector3,
    thickness: number = 5,
  ): IAutoMovieHit | null {
    const projectile: IAutoMovieProjectile = {
      origin: { x: 1.5, y, z: 0 },
      velocity: { x: -1, y: 0, z: 0 },
      gravity: { x: -4, y: 0, z: 0 },
      attitude: { kind: "fixed" },
    };
    return AutoMovieEnginePhysicalProjectile.firstContact(
      projectile,
      colliders,
      span,
      { radius: 0.25, thickness, ...(tail === undefined ? {} : { tail }) },
    );
  }

  const first = hit(0, [sphere], { start: 0.25, end: 0.5 });
  TestValidator.predicate(
    "a clipped interval includes an exact closing root and surface witness",
    first?.time === 0.5 && first.collider === "ball" &&
      first.point.x === 0.25 && first.normal?.x === 1,
  );
  // Bind identical collider readers as an opaque collider to invoke the
  // conservative advancement path. Its 0.125 s grid brackets the same entry.
  const advanced = hit(0, [{ ...sphere }], undefined, undefined, 0.625);
  TestValidator.predicate(
    "conservative advancement agrees within a nanosecond",
    first !== null && advanced !== null &&
      Math.abs(advanced.time - first.time) <= 1e-9,
  );
  TestValidator.predicate(
    "ties retain the first collider across the plane and sphere paths",
    hit(0, [sphere, plane])?.collider === "ball" &&
      hit(0, [plane, sphere])?.collider === "plane",
  );
  TestValidator.predicate(
    "the cylinder hits only inside the capsule's finite axial span",
    hit(0.5, [post])?.time === 0.5 &&
      hit(2, [post]) === null &&
      hit(-1, [sphere], undefined, { x: 0, y: 2, z: 0 })?.time === 0.5,
  );

  // At y = 1.25 the upper cap is 0.25 m below the flight. Its
  // first horizontal separation is sqrt(0.5^2 - 0.25^2).
  const cap = hit(1.25, [post]);
  const capTime: number = (Math.sqrt(13 - 2 * Math.sqrt(3)) - 1) / 4;
  TestValidator.predicate(
    "the upper cap sets the time and outward witness above the cylinder",
    cap !== null && Math.abs(cap.time - capTime) <= 1e-14 &&
      Math.abs(cap.point.y - 1.125) <= 1e-14 &&
      Math.abs((cap.normal?.y ?? 0) - 0.5) <= 1e-14,
  );

  // The horizontal path at y = 0.5 only meets the sphere when x = 0.
  // No scan endpoint lies inside in this case, even at arbitrarily fine steps.
  const tangent = hit(0.5, [sphere]);
  const tangentTime: number = (Math.sqrt(13) - 1) / 4;
  TestValidator.predicate(
    "the double root retains contact without a change of sign",
    tangent !== null && Math.abs(tangent.time - tangentTime) <= 1e-14 &&
      Math.abs(tangent.point.y - 0.25) <= 1e-14,
  );
}
