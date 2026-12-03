import {
  AutoMovieEngineAir,
  AutoMovieEnginePhysicalProjectile,
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHit,
  IAutoMoviePhysicalShape,
  IAutoMovieProjectile,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalTolerance } from "../../internal/PhysicalTolerance";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A projectile's first contact (#3478) through the one contact resolver.
 *
 * Scenarios:
 *
 * 1. An arrow, a capsule 0.7 m long flying point first at 60 m/s along +Z with no
 *    gravity, meets a 0.06 m-diameter capsule standing across its path 10 m
 *    ahead at the analytic entry time, (10 - 0.03) / 60 s, within 1e-5 s, with
 *    the analytic normal -Z.
 * 2. A ball dropped from 1 m meets the ground plane with the plane's +Y normal at
 *    sqrt(2 h / g) within 1e-5 s.
 * 3. A flight passing between two colliders meets nothing.
 * 4. Prepared fixture geometry preserves the full-only signed scan's result.
 * 5. A force-law outgoing velocity cannot certify a nonmonotone dense cubic: a
 *    zero-gravity drag launch with `h k v = 12/5` rises from phase 0.15 to 0.3
 *    of its first step and falls below it by 0.75 although its velocity at 0.15
 *    is upward, so a plane through its phase-0.15 point keeps that resolved
 *    initial contact.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the common resolver across capsule, plane and miss cases and a resolved dense drag contact whose motion turns within the first step.
 * @evidence contracts/development/testing.md#behavioral-verification Calls firstContact with prepared and direct distance fixtures, drops a ball and scans two posts and a dense cubic across known contact times.
 * @evidence contracts/development/testing.md#independent-expectations Post entry is (10 − 0.03)/60 s with a -Z normal and floor entry is √(2/9.80665) s with +Y. Dense phase observations establish the initial contact must remain.
 */
export function test_engine_physics_projectile_first_contact(): void {
  const zero = { x: 0, y: 0, z: 0 };
  function post(z: number, x: number): IAutoMoviePhysicalShape {
    return {
      id: "post",
      material: "wood",
      kind: "capsule",
      radius: 0.03,
      halfLength: 0.5,
      transform: {
        position: { x, y: 1, z },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
  }
  const pose: IAutoMovieRigidTransform = {
    position: zero,
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };

  // 1. The arrow and the thin post.
  const arrow: IAutoMovieProjectile = {
    origin: { x: 0, y: 1, z: 0 },
    velocity: { x: 0, y: 0, z: 60 },
    gravity: zero,
    attitude: { kind: "fixed" },
  };
  const shape: IAutoMoviePhysicalShape = post(10, 0);
  const hit: IAutoMovieHit | null =
    AutoMovieEnginePhysicalProjectile.firstContact(
      arrow,
      [
        AutoMovieEnginePhysicalProjectile.shapeCollider("post", shape, {
          type: "static",
          pose,
        }),
      ],
      { start: 0, end: 1 },
      { radius: 0, tail: { x: 0, y: 0, z: -0.7 }, thickness: 0.06 },
    );
  TestValidator.predicate(
    `the arrow meets the post at its entry (${hit?.time} s)`,
    hit !== null &&
      Math.abs(hit.time - (10 - 0.03) / 60) <= PhysicalTolerance.CONTACT_TIME,
  );
  TestValidator.predicate(
    "the post's normal faces the arrow",
    hit !== null &&
      AutoMovieEngineVector3.dot(hit.normal!, { x: 0, y: 0, z: -1 }) >=
        1 - PhysicalTolerance.CONVERGED,
  );
  const nearest = AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape);
  const opaque: IAutoMovieHit | null =
    AutoMovieEnginePhysicalProjectile.firstContact(
      arrow,
      [
        {
          id: "post",
          nearest: (a, b) => nearest(pose, a, b),
        },
      ],
      { start: 0, end: 1 },
      { radius: 0, tail: { x: 0, y: 0, z: -0.7 }, thickness: 0.06 },
    );
  TestValidator.predicate(
    "fixture preparation preserves time and witnesses",
    hit !== null &&
      opaque !== null &&
      hit.collider === opaque.collider &&
      nclose(hit.time, opaque.time, 0) &&
      vclose(hit.point, opaque.point, 0) &&
      hit.normal !== undefined &&
      opaque.normal !== undefined &&
      vclose(hit.normal, opaque.normal, 0),
  );

  // 2. The ball on the ground.
  const drop: IAutoMovieHit | null =
    AutoMovieEnginePhysicalProjectile.firstContact(
      {
        origin: { x: 0, y: 1, z: 0 },
        velocity: zero,
        gravity: { x: 0, y: -9.80665, z: 0 },
      },
      [
        AutoMovieEnginePhysicalProjectile.planeCollider("ground", zero, {
          x: 0,
          y: 1,
          z: 0,
        }),
      ],
      { start: 0, end: 2 },
      { radius: 0, thickness: 0.05 },
    );
  TestValidator.predicate(
    `the ball lands at sqrt(2h/g) (${drop?.time} s)`,
    drop !== null &&
      Math.abs(drop.time - Math.sqrt(2 / 9.80665)) <=
        PhysicalTolerance.CONTACT_TIME,
  );
  TestValidator.predicate(
    "the ground's normal is up",
    drop !== null && drop.normal!.y >= 1 - PhysicalTolerance.ACCUMULATED,
  );

  // 3. Between two posts.
  const miss: IAutoMovieHit | null =
    AutoMovieEnginePhysicalProjectile.firstContact(
      arrow,
      [
        AutoMovieEnginePhysicalProjectile.shapeCollider("left", post(10, 0.2), {
          type: "sampled",
          at: () => pose,
        }),
        AutoMovieEnginePhysicalProjectile.shapeCollider(
          "right",
          post(10, -0.2),
          { type: "sampled", at: () => pose },
        ),
      ],
      { start: 0, end: 1 },
      { radius: 0, tail: { x: 0, y: 0, z: -0.7 }, thickness: 0.06 },
    );
  TestValidator.predicate(
    "a flight between two posts meets nothing",
    miss === null,
  );

  // 5. A dense turn keeps its resolved initial contact.
  const step: number = 1 / 60;
  const speed: number = 1e-6;
  const drag: number = 12 / 5 / (step * speed);
  const dragged: IAutoMovieProjectile = {
    origin: zero,
    velocity: { x: 0, y: speed, z: 0 },
    gravity: zero,
    drag: { coefficient: 2 * drag, area: 1, density: 1, mass: 1 },
  };
  const launch: IAutoMovieProjectile = {
    ...dragged,
    flight: AutoMovieEnginePhysicalProjectile.dragFlight(dragged),
  };
  const at = AutoMovieEngineAir.prepareProjectile(launch);
  const start: number = 0.15 * step;
  const initial = at(start);
  const plane = AutoMovieEnginePhysicalProjectile.planeCollider(
    "dense-turn",
    initial.position,
    {
      x: 0,
      y: 1,
      z: 0,
    },
  );
  const turn: IAutoMovieHit | null =
    AutoMovieEnginePhysicalProjectile.firstContact(
      launch,
      [plane],
      { start, end: 0.75 * step },
      { radius: 0, thickness: Number.MAX_VALUE, departing: plane.id },
    );
  TestValidator.predicate(
    "a dense turn keeps its initial contact",
    initial.velocity.y > 0 &&
      at(0.3 * step).position.y >
        initial.position.y &&
      at(0.75 * step).position.y <
        initial.position.y &&
      turn !== null &&
      turn.collider === plane.id &&
      turn.time === start,
  );
}
