import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import type {
  IAutoMovieMotionEntityPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionProjectile } from "./AutoMovieMotionProjectile";
import {
  type IMovementModel,
  movementModel,
  playMovementRig,
} from "../../../internal/test/motions/entity/playMovement";

// Any rigid model stands for the projectile: only its root flies.
const stone: IMovementModel = movementModel(
  AutoMovieArchetypeSphericalBall.create({
    location: { file: "packages/motions/src/primitives/entity/prop/AutoMovieMotionProjectile.test.ts", line: 17, column: 3 },
    kind: "football",
    grip: "power",
  }, 1),
);

/**
 * A shaft shot level at the ground strikes it, names what it struck and stays
 * there.
 */
test("a shot shaft sticks in the ground and stays", (): void => {
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionProjectile.stick({
      model: stone.reference,
      from: {
        position: { x: 0, y: 1.5, z: 0 },
        rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
      start: 0,
      velocity: { x: 0, y: 0, z: 20 },
      length: 0.7,
      embed: AutoMovieMotionProjectile.EMBED.arrow,
      floor: 0,
      end: 3,
    }),
    stone,
  );
  const names: string[] = plan.instants.map((instant) => instant.name);
  assert.ok(names.includes("impact"), `no impact among ${names}`);
  assert.ok(names.includes("impact:ground"), `no ground among ${names}`);
  assert.deepEqual(plan.pose(3).root, plan.pose(2).root);
  assert.ok(plan.pose(3).root.position.z > 0, "the shaft never flew forward");
});

/**
 * A ball bounces and rolls forward on a floor without ever sinking into it.
 */
test("a launched ball bounces and rolls without sinking into the floor", (): void => {
  const radius: number = 0.11;
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionProjectile.bound({
      model: stone.reference,
      from: {
        position: { x: 0, y: 2, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      start: 0,
      velocity: { x: 0, y: 0, z: 2 },
      shape: { type: "round", radius, gyration: 2 / 5 },
      planes: [
        {
          point: { x: 0, y: 0, z: 0 },
          normal: { x: 0, y: 1, z: 0 },
          friction: 0.6,
          restitution: 0.6,
        },
      ],
      end: 4,
    }),
    stone,
  );
  let low: number = Infinity;
  for (let t: number = 0; t <= 4; t += 1 / 48)
    low = Math.min(low, plan.pose(t).root.position.y);
  assert.ok(low >= radius - 1e-3, `the ball sinks to ${low} m`);
  assert.ok(plan.pose(4).root.position.z > 0.5, "the ball does not roll on");
});
