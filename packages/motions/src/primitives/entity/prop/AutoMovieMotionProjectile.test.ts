import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieMotionEntityPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionProjectile } from "./AutoMovieMotionProjectile";
import {
  type IMovementModel,
  movementModel,
  playMovement,
  playMovementRig,
} from "../../../internal/test/motions/entity/playMovement";

// Any rigid model stands for the projectile: only its root flies.
const stone: IMovementModel = movementModel(
  AutoMovieArchetypeSphericalBall.create({
    location: here(),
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
  // It stands in the ground as deep as asked, measured along its own length.
  const { root } = plan.pose(3);
  const along = AutoMovieGeometryQuaternion.rotateVector(root.rotation, { x: 0, y: 1, z: 0 });
  assert.ok(along.y < 0, "it does not point down");
  const deep: number = 0.7 - root.position.y / -along.y;
  assert.ok(Math.abs(deep - AutoMovieMotionProjectile.EMBED.arrow) <= 0.002, `it is ${deep} m deep`);
});

/** A shaft that meets a target before the ground stays in the target and names it. */
test("a shot shaft sticks in the first target in its way", (): void => {
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionProjectile.stick({
      model: stone.reference,
      from: {
        position: { x: 0, y: 1.5, z: 0 },
        rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
      start: 0,
      velocity: { x: 0, y: 0, z: 40 },
      length: 0.7,
      embed: 0.1,
      targets: [{ type: "plane", id: "butt", point: { x: 0, y: 0, z: 10 }, normal: { x: 0, y: 0, z: -1 } }],
      floor: 0,
      end: 3,
    }),
    stone,
  );
  const names: string[] = plan.instants.map((instant) => instant.name);
  assert.ok(names.includes("impact:butt") && !names.includes("impact:ground"), `${names}`);
  const { root } = plan.pose(3);
  const along = AutoMovieGeometryQuaternion.rotateVector(root.rotation, { x: 0, y: 1, z: 0 });
  assert.ok(Math.abs(root.position.z + 0.6 * along.z - 10) <= 0.002, "it does not stand 0.1 m deep in the target");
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

/** Another shaft and another ball go by their own speed and size, and none is shot with no size at all. */
test("a shaft and a ball fly by their own measures and refuse a depth or an end that cannot be", (): void => {
  const stick = (length: number, embed: number, speed: number) => AutoMovieMotionProjectile.stick({
    model: stone.reference,
    from: { position: { x: 0, y: 1.2, z: 0 }, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } },
    start: 1, velocity: { x: 0, y: 0, z: speed }, length, embed, floor: 0.2, end: 4,
  });
  const [near, far] = [12, 30].map((speed) => {
    const plan = playMovementRig(stick(0.4, 0.05, speed), stone);
    const { root } = plan.pose(4);
    const along = AutoMovieGeometryQuaternion.rotateVector(root.rotation, { x: 0, y: 1, z: 0 });
    const deep: number = 0.4 - (root.position.y - 0.2) / -along.y;
    assert.ok(Math.abs(deep - 0.05) <= 0.002, `it is ${deep} m deep at ${speed} m/s`);
    return root.position.z;
  });
  assert.ok(far! > 2 * near!, `${near} and ${far} m`);
  assert.equal(playMovement(stick(0.4, 0.6, 12), stone).success, false);

  const bound = (radius: number, restitution: number, end: number = 6) => AutoMovieMotionProjectile.bound({
    model: stone.reference,
    from: { position: { x: 0, y: radius + 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    start: 0, velocity: { x: 3, y: 0, z: 0 }, shape: { type: "round", radius, gyration: 2 / 5 },
    planes: [{ point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 }, friction: 0.4, restitution }], end,
  });
  for (const [radius, restitution] of [[0.04, 0.8], [0.3, 0.3]] as const) {
    const plan = playMovementRig(bound(radius, restitution), stone);
    // It falls a metre, then rises by the square of what it keeps of its speed.
    const fall: number = Math.sqrt(2 / 9.80665);
    const highest: number = Math.max(...Array.from({ length: 200 }, (_, i) => plan.pose(fall + (i + 1) * fall * restitution / 100).root.position.y));
    assert.ok(Math.abs(highest - radius - restitution ** 2) <= 0.005, `it rises ${highest - radius} m`);
    assert.ok(Math.abs(plan.pose(6).root.position.y - radius) <= 0.002 && plan.pose(6).root.position.x > 1, "it does not end on the floor");
  }
  assert.equal(playMovement(bound(0.1, 0.5, -1), stone).success, false);
});
