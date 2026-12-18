import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieArchetypeWheelchair } from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import {
  AutoMovieCoreEntity,
  AutoMovieCoreMotionTrajectoryPlanner,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

import { playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionVehicle } from "./AutoMovieMotionVehicle";

/** A stock wheelchair, its rig and its sheet, driven along a timed path. */
function chairOn(
  points: readonly { time: number; x: number; z: number }[],
  spin?: (index: number) => string,
) {
  const chair = requireArchetypeFixture(
    AutoMovieArchetypeWheelchair.create({ kind: "selfPropelled" }),
  );
  const planned: IAutoMovieMotionTrajectory.IResult =
    AutoMovieCoreMotionTrajectoryPlanner.timed(points);
  if (!planned.success) throw new Error(planned.errors[0]!.reason);
  const vehicle = AutoMovieArchetypeWheelchair.vehicle(chair);
  return {
    chair,
    movement: AutoMovieMotionVehicle.drive({
      entity: AutoMovieCoreEntity.fromModel(chair),
      trajectory: planned.value,
      vehicle:
        spin === undefined
          ? vehicle
          : {
              ...vehicle,
              wheels: vehicle.wheels.map((wheel, index) => ({
                ...wheel,
                spin: spin(index),
              })),
            },
    }),
  };
}

test("a driving link the rig lacks is refused and the refusal names it", (): void => {
  const { movement } = chairOn(
    [
      { time: 0, x: 0, z: 0 },
      { time: 1, x: 0, z: 1 },
    ],
    (index) => `absent-${index}`,
  );
  const moved = playMovement(movement);
  assert.equal(moved.success, false);
  const reasons: string = moved.errors
    .map((error) => JSON.stringify(error))
    .join("\n");
  assert.ok(reasons.includes("absent-0"), reasons);
  assert.ok(reasons.includes("absent-1"), reasons);
});

/**
 * Drive a stock wheelchair's differential sheet along a bend: the difference of
 * its rear wheels' rolls is the track times the swept heading.
 */
test("rolls a wheelchair's rear wheels apart by its track times the swept heading", (): void => {
  const { chair, movement } = chairOn([
    { time: 0, x: 0, z: 0 },
    { time: 1, x: 0.15, z: 1 },
    { time: 2, x: 0.6, z: 2 },
    { time: 3, x: 1.35, z: 3 },
  ]);
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(movement);
  const heading = (pose: IAutoMovieMotionPose<string>): number => {
    const forward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      pose.root.rotation,
      { x: 0, y: 0, z: 1 },
    );
    return Math.atan2(forward.x, forward.z);
  };
  const wrapped = (degrees: number): number => ((degrees % 360) + 360) % 360;
  const track: number =
    chair.affordance("leftSpin").frame.translation.x -
    chair.affordance("rightSpin").frame.translation.x;
  const diameter: number = chair.dimensions.wheelDiameter!;
  const before: number = heading(plan.pose(0));
  for (const seconds of [2.7, 0.17, 1.5, 0.17]) {
    const pose: IAutoMovieMotionPose<string> = plan.pose(seconds);
    const expected: number =
      (track * (heading(pose) - before) * 360) / (Math.PI * diameter);
    const actual: number = pose.travels.rightSpin! - pose.travels.leftSpin!;
    assert.ok(
      nclose(wrapped(actual), wrapped(expected), 1e-6),
      `at ${seconds} s the wheels differ by ${actual}, not ${expected}`,
    );
  }
});
