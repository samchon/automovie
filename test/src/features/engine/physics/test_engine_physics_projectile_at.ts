import {
  AutoMovieEngineAir,
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../internal/vclose";

/** Rounding of a few closed-form products, metres and radians. */
const ROUNDING: number = 1e-9;

/**
 * A prepared flight reads position and velocity at a launch-relative second.
 * Constant acceleration follows the closed form. Quadratic drag slows the
 * flight, and spin or velocity alignment changes only the body's attitude.
 *
 * Scenarios:
 *
 * 1. Under (0, -10, 0) from (0, 10, 0) at (5, 0, 0), after 1 s the body is at (5,
 *    5, 0) moving (5, -10, 0); a throw straight up at 10 tops out at 1 s, 5 m
 *    up, at rest; at 0 s the state is the launch.
 * 2. A drag coefficient of 0 equals the closed form at 21 instants over 2 s; a
 *    2.72 kg, 0.093 m round shot at 439 m/s with coefficient 0.47 slows
 *    monotonically over its first second, falls short of the drag-free range at
 *    5 degrees, and reads bit-identically twice.
 * 3. A spin of 720 degrees a second about +X turns +Y back on itself in 1 s and a
 *    quarter turn in 0.125 s, its centre that of a velocity attitude, whose +Z
 *    points along the velocity.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers a projectile's time-sampled position, velocity and attitude under no drag, quadratic drag and explicit spin.
 * @evidence contracts/development/testing.md#behavioral-verification Reads closed-form fixtures and a physical drag shot at many times, then compares both attitude modes without changing the launch.
 * @evidence contracts/development/testing.md#independent-expectations Constant acceleration gives the 1 s position (5, 5, 0) and the vertical apex at 5 m. Drag reduces speed and range, while 720 degrees/s gives the stated quarter-turn and full-turn states.
 */
export function test_engine_physics_projectile_at(): void {
  // 1. The closed form.
  const g: IAutoMovieVector3 = { x: 0, y: -10, z: 0 };
  const arc = AutoMovieEngineAir.prepareProjectile({
    origin: { x: 0, y: 10, z: 0 },
    velocity: { x: 5, y: 0, z: 0 },
    gravity: g,
  })(1);
  const apex = AutoMovieEngineAir.prepareProjectile({
    origin: { x: 0, y: 0, z: 0 },
    velocity: { x: 0, y: 10, z: 0 },
    gravity: g,
  })(1);
  const start = AutoMovieEngineAir.prepareProjectile({
    origin: { x: 1, y: 2, z: 3 },
    velocity: { x: 4, y: 5, z: 6 },
    gravity: g,
  })(0);
  TestValidator.predicate(
    "the closed form",
    vclose(arc.position, { x: 5, y: 5, z: 0 }, ROUNDING) &&
      vclose(arc.velocity, { x: 5, y: -10, z: 0 }, ROUNDING) &&
      vclose(apex.position, { x: 0, y: 5, z: 0 }, ROUNDING) &&
      vclose(apex.velocity, { x: 0, y: 0, z: 0 }, ROUNDING) &&
      vclose(start.position, { x: 1, y: 2, z: 3 }, ROUNDING) &&
      vclose(start.velocity, { x: 4, y: 5, z: 6 }, ROUNDING),
  );

  // 2. Drag.
  const origin: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const velocity: IAutoMovieVector3 = { x: 12, y: 9, z: -3 };
  const zero: IAutoMovieProjectile = {
    origin,
    velocity,
    gravity: AutoMovieEngineGravity.DOWN,
    drag: { coefficient: 0, area: 0.01, mass: 1 },
  };
  const zeroAt = AutoMovieEngineAir.prepareProjectile(zero);
  let matched: boolean = true;
  for (let k: number = 0; k <= 20; k++) {
    const t: number = k / 10;
    matched &&= vclose(
      zeroAt(t).position,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          origin,
          AutoMovieEngineVector3.scale(velocity, t),
        ),
        AutoMovieEngineVector3.scale(AutoMovieEngineGravity.DOWN, 0.5 * t * t),
      ),
      ROUNDING,
    );
  }
  TestValidator.predicate("no drag is the closed form", matched);
  const radius: number = 0.093 / 2;
  const angle: number = (5 * Math.PI) / 180;
  function shot(drag: boolean): IAutoMovieProjectile {
    return {
      origin,
      velocity: { x: 0, y: 439 * Math.sin(angle), z: 439 * Math.cos(angle) },
      gravity: AutoMovieEngineGravity.DOWN,
      ...(drag
        ? {
            drag: {
              coefficient: 0.47,
              area: Math.PI * radius * radius,
              mass: 2.72,
            },
          }
        : {}),
    };
  }
  const draggedAt = AutoMovieEngineAir.prepareProjectile(shot(true));
  let previous: number = Infinity;
  let slowing: boolean = true;
  for (let k: number = 0; k <= 50; k++) {
    const speed: number = AutoMovieEngineVector3.length(
      draggedAt(k / 50).velocity,
    );
    slowing &&= speed < previous;
    previous = speed;
  }
  function range(at: (t: number) => IAutoMovieProjectileState): number {
    let t: number = 0.01;
    let position: IAutoMovieVector3 = at(t).position;
    while (position.y > 1 && t < 60) {
      t += 0.01;
      position = at(t).position;
    }
    return position.z;
  }
  const a: IAutoMovieVector3 = draggedAt(1.37).position;
  const b: IAutoMovieVector3 = AutoMovieEngineAir.prepareProjectile(shot(true))(
    1.37,
  ).position;
  const dragFreeAt = AutoMovieEngineAir.prepareProjectile(shot(false));
  TestValidator.predicate(
    "drag slows and shortens, the same every read",
    slowing &&
      range(draggedAt) < range(dragFreeAt) &&
      a.x === b.x &&
      a.y === b.y &&
      a.z === b.z,
  );

  // 3. The attitude.
  const launch = {
    origin: { x: 0, y: 1.5, z: 0 },
    velocity: { x: 0, y: 3, z: 9 },
    gravity: AutoMovieEngineGravity.DOWN,
  };
  const spun: IAutoMovieProjectile = {
    ...launch,
    attitude: { kind: "spin", axis: { x: 1, y: 0, z: 0 }, rate: 720 },
  };
  const nosed: IAutoMovieProjectile = {
    ...launch,
    attitude: { kind: "velocity" },
  };
  const spunAt = AutoMovieEngineAir.prepareProjectile(spun);
  const nosedAt = AutoMovieEngineAir.prepareProjectile(nosed);
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  function turned(t: number): number {
    return Math.acos(
      Math.max(
        -1,
        Math.min(
          1,
          AutoMovieEngineVector3.dot(
            AutoMovieEngineQuaternion.rotateVector(
              spunAt(t).rotation!,
              up,
            ),
            up,
          ),
        ),
      ),
    );
  }
  let sameCentre: boolean = true;
  for (let k: number = 0; k < 10; k++)
    sameCentre &&=
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          spunAt(k / 10).position,
          nosedAt(k / 10).position,
        ),
      ) === 0;
  const state = nosedAt(0.4);
  TestValidator.predicate(
    "the attitude",
    turned(1) <= ROUNDING &&
      Math.abs(turned(0.125) - Math.PI / 2) <= ROUNDING &&
      sameCentre &&
      AutoMovieEngineVector3.dot(
        AutoMovieEngineQuaternion.rotateVector(state.rotation!, {
          x: 0,
          y: 0,
          z: 1,
        }),
        AutoMovieEngineVector3.normalize(state.velocity),
      ) >=
        1 - ROUNDING,
  );
}
