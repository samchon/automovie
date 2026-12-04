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

/**
 * Find first contact from the quadratic motion of fixed round shapes.
 *
 * Scenarios:
 *
 * 1. A sphere enters at a clipped interval endpoint, agrees with the scan and
 *    retains tie order against a plane.
 * 2. Capsule tips and finite shafts yield different roots. A double root gives
 *    contact without a sign change.
 * 3. Two crossing shafts touch first at their interior, including a tangent
 *    contact. Shifting a shaft beyond the intersection selects its tip.
 * 4. Each of the four nonparallel capsule tip pairs can touch at the opening
 *    boundary of a clipped interval, retaining the corresponding witness.
 * 5. Parallel axes give the same first root in either moving-axis direction.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify clipped roots, feature intervals, tangency and axis direction.
 * @evidence contracts/development/testing.md#behavioral-verification Reads firstContact through the public Physics projectile API with fixed typed shapes.
 * @evidence contracts/development/testing.md#independent-expectations Solve the horizontal quadratic at the analytic separation of the axes for each face, edge and tip.
 */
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

  const movingShaft: IAutoMovieProjectile = {
    origin: { x: 1.5, y: -0.25, z: -1 },
    velocity: { x: -1, y: 0, z: 0 },
    gravity: { x: -4, y: 0, z: 0 },
    attitude: { kind: "fixed" },
  };
  const slanted: IAutoMovieVector3 = { x: 0, y: 0.5, z: 2 };
  function twoCapsules(
    projectile: IAutoMovieProjectile,
    tail: IAutoMovieVector3,
    span: IAutoMovieProjectileFirstContact.ISpan = { start: 0, end: 1 },
  ): IAutoMovieHit | null {
    return AutoMovieEnginePhysicalProjectile.firstContact(
      projectile,
      [post],
      span,
      { radius: 0.25, thickness: 5, tail },
    );
  }
  const shafts: IAutoMovieHit | null = twoCapsules(movingShaft, slanted);
  TestValidator.predicate(
    "interior shaft separation reaches the summed radii at half a second",
    shafts?.time === 0.5 &&
      Math.abs(shafts.point.x - 0.25) <= 1e-14 &&
      Math.abs((shafts.normal?.x ?? 0) - 1) <= 1e-14,
  );
  const grazingShafts: IAutoMovieHit | null = twoCapsules(
    {
      ...movingShaft,
      origin: { ...movingShaft.origin, x: 0.75 },
      gravity: { x: 2, y: 0, z: 0 },
    },
    slanted,
  );
  TestValidator.predicate(
    "the two interior shafts touch at the minimum of x(t) = 0.5 + (t - 0.5)^2",
    grazingShafts?.time === 0.5,
  );
  const edge: IAutoMovieHit | null = twoCapsules(
    { ...movingShaft, origin: { x: 1.5, y: 0, z: 0.25 } },
    { x: 0, y: 0, z: 2 },
  );
  TestValidator.predicate(
    "the moving tip reaches the fixed shaft before the other features",
    edge !== null && Math.abs(edge.time - capTime) <= 1e-14 &&
      Math.abs((edge.normal?.z ?? 0) - 0.5) <= 1e-14,
  );

  // At the clipped start the moving tip is x = 0.5. Match either its head
  // or tail to either fixed cap in y and z so their normal lies on +X.
  for (const y of [-1, 1])
    for (const z of [0, -2]) {
      const opening: IAutoMovieHit | null = twoCapsules(
        { ...movingShaft, origin: { x: 1.5, y, z } },
        { x: 0, y: 0, z: 2 },
        { start: 0.5, end: 1 },
      );
      TestValidator.predicate(
        `the fixed cap at ${y} meets the ${z === 0 ? "head" : "tail"} at the interval opening`,
        opening !== null && opening.time === 0.5 &&
          opening.collider === "capsule" &&
          Math.abs(opening.point.x - 0.25) <= 1e-14 &&
          Math.abs(opening.point.y - y) <= 1e-14 &&
          Math.abs(opening.point.z) <= 1e-14 &&
          Math.abs((opening.normal?.x ?? 0) - 1) <= 1e-14,
      );
    }

  TestValidator.predicate(
    "parallel axes extend the axial span whichever way the moving shaft points",
    hit(2.5, [post], undefined, { x: 0, y: -2, z: 0 })?.time === 0.5 &&
      hit(-2.5, [post], undefined, { x: 0, y: 2, z: 0 })?.time === 0.5,
  );
}
