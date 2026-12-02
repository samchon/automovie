import {
  AutoMovieEngineMotionBallistic,
  AutoMovieEnginePhysicalProjectile,
} from "@automovie/engine";
import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Fixed-plane contact proves first entry, touch, penetration and tangency.
 *
 * Scenarios:
 *
 * 1. A placed sphere reaches a floor after falling 1.2 m. Two equal
 *    planes retain input order and the contact reads the incoming leg.
 * 2. A point with height `(t - 1)^2` has a double-root contact at 1 s.
 *    A point with height `(3t - 1)^2` has no representable tangent witness.
 * 3. A point leaving the floor with height `2t - t^2` touches at launch
 *    by default and enters again at 2 s when its first episode departs.
 * 4. A terminal event belongs only to a requested closing instant. A
 *    window overrun, an invalid start and an invalid departure are distinct.
 * 5. A linear point cast meets two distinct planes within one binary64
 *    bracket. A separate initial hit resolves the order before that bracket.
 *
 * @evidence contracts/development/testing.md#independent-expectations The contact seconds follow from the stated height polynomials and the sphere drop distance. The ambiguous linear roots lie strictly between 1 and its next binary64 value.
 */
export function test_engine_physics_projectile_plane_closed_form_leg(): void {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const eps: number = 1e-12;
  const floor: IAutoMovieProjectileFirstContact.ICollider =
    AutoMovieEnginePhysicalProjectile.planeCollider("floor", zero, {
      x: 0,
      y: 2,
      z: 0,
    });
  const equalFloor: IAutoMovieProjectileFirstContact.ICollider =
    AutoMovieEnginePhysicalProjectile.planeCollider("equal", zero, {
      x: 0,
      y: 1,
      z: 0,
    });
  const window: AutoMovieEnginePhysicalProjectile.IPlaneContactOptions = {
    window: { start: 0, end: 2 },
  };
  function prepare(
    projectile: IAutoMovieProjectile,
    radius: number = 0,
  ): AutoMovieEngineMotionBallistic.IFlightLeg {
    const prepared = AutoMovieEngineMotionBallistic.prepareFlight({
      projectile,
      radius,
      scope: { start: 3, end: 4 },
      placement: { offset: 5, scale: 2 },
    });
    if (!prepared.success) throw new Error(prepared.fix);
    return prepared.value;
  }

  const g: number = 9.80665;
  const dropped: AutoMovieEngineMotionBallistic.IFlightLeg = prepare(
    {
      origin: { x: 0.3, y: 1.25, z: -0.2 },
      velocity: zero,
      gravity: { x: 0, y: -g, z: 0 },
    },
    0.05,
  );
  const drop = AutoMovieEnginePhysicalProjectile.firstPlaneContact(
    dropped,
    [floor, equalFloor],
    window,
  );
  const expected: number = Math.sqrt(2.4 / g);
  TestValidator.predicate(
    "first sphere entry with incoming speed and an ordered enclosing bracket",
    drop.success &&
      drop.value !== null &&
      drop.value.type === "entry" &&
      drop.value.collider === 0 &&
      drop.value.id === "floor" &&
      nclose(drop.value.time, 0.4947038, 1e-7) &&
      nclose(drop.value.bracket.start, expected, eps) &&
      drop.value.bracket.start <= drop.value.time &&
      drop.value.bracket.end === drop.value.time &&
      vclose(drop.value.witness.point, { x: 0.3, y: 0, z: -0.2 }, eps) &&
      vclose(drop.value.before.velocity, { x: 0, y: -g * expected, z: 0 }, eps),
  );

  const tangent: AutoMovieEngineMotionBallistic.IFlightLeg = prepare({
    origin: { x: 0, y: 1, z: 0 },
    velocity: { x: 0, y: -2, z: 0 },
    gravity: { x: 0, y: 2, z: 0 },
  });
  const grazed = AutoMovieEnginePhysicalProjectile.firstPlaneContact(
    tangent,
    [floor],
    window,
  );
  TestValidator.predicate(
    "the exact double root is an isolated tangent",
    grazed.success &&
      grazed.value?.type === "tangent" &&
      grazed.value.time === 1 &&
      grazed.value.bracket.start === 1 &&
      grazed.value.bracket.end === 1 &&
      vclose(grazed.value.before.velocity, zero, eps),
  );
  const unresolved = AutoMovieEnginePhysicalProjectile.firstPlaneContact(
    prepare({
      origin: { x: 0, y: 1, z: 0 },
      velocity: { x: 0, y: -6, z: 0 },
      gravity: { x: 0, y: 18, z: 0 },
    }),
    [floor],
    window,
  );
  TestValidator.predicate(
    "a nonrepresentable tangent is a proof refusal",
    !unresolved.success && unresolved.type === "resolution",
  );

  const outgoing: AutoMovieEngineMotionBallistic.IFlightLeg = prepare({
    origin: zero,
    velocity: { x: 0, y: 2, z: 0 },
    gravity: { x: 0, y: -2, z: 0 },
  });
  const atLaunch = AutoMovieEnginePhysicalProjectile.firstPlaneContact(
    outgoing,
    [floor],
    window,
  );
  const continued: AutoMovieEnginePhysicalProjectile.IPlaneContactOptions = {
    ...window,
    departing: 0,
  };
  const open = AutoMovieEnginePhysicalProjectile.firstPlaneContact(
    outgoing,
    [floor],
    continued,
  );
  const clipped = AutoMovieEnginePhysicalProjectile.firstPlaneContact(
    outgoing,
    [floor],
    {
      window: { start: 0, end: Infinity },
      departing: 0,
      includeEnd: true,
    },
  );
  const closed = AutoMovieEnginePhysicalProjectile.firstPlaneContact(
    outgoing,
    [floor],
    { ...continued, includeEnd: true },
  );
  const instant = AutoMovieEnginePhysicalProjectile.firstPlaneContact(
    outgoing,
    [floor],
    {
      window: { start: 2, end: 2 },
      includeEnd: true,
    },
  );
  TestValidator.predicate(
    "departure re-enters at the owned endpoint only",
    atLaunch.success &&
      atLaunch.value?.type === "touch" &&
      atLaunch.value.time === 0 &&
      open.success &&
      open.value === null &&
      clipped.success &&
      clipped.value === null &&
      closed.success &&
      closed.value?.type === "entry" &&
      closed.value.time === 2 &&
      vclose(closed.value.before.velocity, { x: 0, y: -2, z: 0 }, eps) &&
      instant.success &&
      instant.value?.type === "touch" &&
      instant.value.time === 2,
  );
  const outside = AutoMovieEnginePhysicalProjectile.firstPlaneContact(
    outgoing,
    [floor],
    { window: { start: 3, end: 4 } },
  );
  const penetration = AutoMovieEnginePhysicalProjectile.planeCollider(
    "penetration",
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 1, z: 0 },
  );
  const overlapped = AutoMovieEnginePhysicalProjectile.firstPlaneContact(
    outgoing,
    [penetration],
    window,
  );
  const cannotDepart = AutoMovieEnginePhysicalProjectile.firstPlaneContact(
    outgoing,
    [penetration],
    continued,
  );
  TestValidator.predicate(
    "scope, initial overlap and departure have distinct results",
    !outside.success &&
      outside.type === "span" &&
      overlapped.success &&
      overlapped.value?.type === "overlap" &&
      !cannotDepart.success &&
      cannotDepart.type === "departure",
  );

  const linear: AutoMovieEngineMotionBallistic.IFlightLeg = prepare({
    origin: { x: 3, y: 0, z: 0 },
    velocity: { x: -3, y: 0, z: 0 },
    gravity: zero,
  });
  const wall: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const farther = AutoMovieEnginePhysicalProjectile.planeCollider(
    "farther",
    { x: -(2 ** -53), y: 0, z: 0 },
    wall,
  );
  const closer = AutoMovieEnginePhysicalProjectile.planeCollider(
    "closer",
    { x: -(2 ** -54), y: 0, z: 0 },
    wall,
  );
  const ambiguous = AutoMovieEnginePhysicalProjectile.firstPlaneContact(
    linear,
    [farther, closer],
    window,
  );
  const earlier = AutoMovieEnginePhysicalProjectile.firstPlaneContact(
    linear,
    [farther, closer, equalFloor],
    window,
  );
  TestValidator.predicate(
    "overlapping intervals only matter when they could be first",
    !ambiguous.success &&
      ambiguous.type === "resolution" &&
      earlier.success &&
      earlier.value?.time === 0 &&
      earlier.value.id === "equal",
  );
}
