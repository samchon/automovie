import { AutoMovieArchetypeAircraft } from "@automovie/archetypes";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionAircraft } from "./AutoMovieMotionAircraft";
import { type IMovementModel, movementModel, playMovementRig } from "../../../internal/test/motions/entity/playMovement";

/**
 * The stock aircraft takes off: it rolls on the runway until rotation, then
 * lifts clear of it. The instants come in order, and with no propeller named
 * nothing but the body moves. The run follows the POH: a 172S lifts off about
 * 960 ft from brake release, near 1.3 m/s^2 to a 55 KIAS rotation.
 */
test("the flight takes the stock aircraft archetype off the runway", (): void => {
  const model: IMovementModel = movementModel(AutoMovieArchetypeAircraft.create({ location: { file: "packages/motions/src/primitives/entity/aircraft/AutoMovieMotionAircraft.test.ts", line: 21, column: 47 } }));
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionAircraft.flight({
      model: model.reference,
      course: {
        start: {
          position: { x: 0, y: 0, z: 0 },
          heading: 0,
          climb: 0,
          speed: 0,
          time: 4,
        },
        acceleration: 1.4,
        deceleration: 1.4,
        legs: [
          {
            type: "takeoff",
            rotate: 28,
            pitch: 8,
            duration: 2,
            climb: 10,
            speed: 32,
            height: 15,
          },
        ],
      },
    }),
    model,
  );
  assert.deepEqual(
    plan.instants.map(({ name }) => name),
    ["leg1Start", "rotate", "liftoff"],
  );
  const rotate: number = plan.instants[1]!.time;
  const rolling: IAutoMovieMotionPose<string> = plan.pose(rotate - 1);
  assert.ok(
    Math.abs(rolling.root.position.y) <= 1e-9,
    `${rolling.root.position.y}`,
  );
  assert.ok(plan.pose(plan.end).root.position.y > 10);
  assert.deepEqual(plan.pose(plan.end).travels, {});
});

/** A powered aircraft flies its timed trajectory at cruise power and banks in the turn. */
test("along carries the aircraft along its trajectory at cruise propeller speed", (): void => {
  const model: IMovementModel = movementModel(AutoMovieArchetypeAircraft.create({ location: { file: "packages/motions/src/primitives/entity/aircraft/AutoMovieMotionAircraft.test.ts", line: 66, column: 47 } }));
  const trajectory: IAutoMovieMotionTrajectory.ITrajectory = {
    start: { x: 0, z: -10, heading: 0 },
    time: 0,
    cruise: 8,
    startSpeed: 8,
    endSpeed: 8,
    legs: [{ kind: "turn", radius: 16, angle: 65 }],
  };
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionAircraft.along({
      model: model.reference,
      propeller: {
        link: "propeller",
        unit: "rpm",
        keys: [{ at: "start", rate: 1200 }],
      },
      trajectory,
      bank: 30,
    }),
    model,
  );
  const start: IAutoMovieVector3 = plan.pose(0).root.position;
  const later: IAutoMovieVector3 = plan.pose(2).root.position;
  assert.ok(Math.hypot(later.x - start.x, later.z - start.z) > 10);
  assert.ok(Math.abs(plan.pose(2).travels.propeller ?? 0) > 1);
});
