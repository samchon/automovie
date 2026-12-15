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
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionVehicle } from "./AutoMovieMotionVehicle";

test("reports each unavailable driving link on the public vehicle result", () => {
  const chair = requireArchetypeFixture(AutoMovieArchetypeWheelchair.create({ kind: "selfPropelled" }));
  const vehicle = AutoMovieArchetypeWheelchair.vehicle(chair);
  const entity = AutoMovieCoreEntity.fromModel(chair);
  const trajectory = AutoMovieCoreMotionTrajectoryPlanner.timed([
    { time: 0, x: 0, z: 0 },
    { time: 1, x: 0, z: 1 },
  ]);
  if (!trajectory.success) assert.fail(trajectory.errors[0]!.reason);
  const result = AutoMovieMotionVehicle.drive({
    entity,
    trajectory: trajectory.value,
    vehicle: {
      ...vehicle,
      wheels: vehicle.wheels.map((wheel, index) => ({ ...wheel, spin: `absent-${index}` })),
    },
  });
  assert.equal(result.success, false);
  assert.equal(result.value, null);
  assert.deepEqual(result.errors.map(({ path }) => path), [
    "$input.vehicle.wheels[0].spin",
    "$input.vehicle.wheels[1].spin",
  ]);
});

/**
 * Drive a stock wheelchair's differential sheet along a bend: the difference of
 * its rear wheels' rolls is the track times the swept heading.
 */
test("rolls a wheelchair's rear wheels apart by its track times the swept heading", () => {
  const chair = requireArchetypeFixture(AutoMovieArchetypeWheelchair.create({ kind: "selfPropelled" }));
  const planned: IAutoMovieMotionTrajectory.IResult =
    AutoMovieCoreMotionTrajectoryPlanner.timed([
      { time: 0, x: 0, z: 0 },
      { time: 1, x: 0.15, z: 1 },
      { time: 2, x: 0.6, z: 2 },
      { time: 3, x: 1.35, z: 3 },
    ]);
  if (!planned.success) throw new Error(planned.errors[0]!.reason);
  const driven: IAutoMovieMotionVehicleDrive.IResult<string> =
    AutoMovieMotionVehicle.drive({
      entity: AutoMovieCoreEntity.fromModel(chair),
      vehicle: AutoMovieArchetypeWheelchair.vehicle(chair),
      trajectory: planned.value,
    });
  if (!driven.success) throw new Error(driven.errors[0]!.reason);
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
  const before: number = heading(driven.value.pose(0));
  for (const seconds of [2.7, 0.17, 1.5, 0.17]) {
    const pose: IAutoMovieMotionPose<string> = driven.value.pose(seconds);
    const expected: number =
      (track * (heading(pose) - before) * 360) / (Math.PI * diameter);
    const actual: number = pose.travels.rightSpin! - pose.travels.leftSpin!;
    assert.ok(
      nclose(wrapped(actual), wrapped(expected), 1e-6),
      `at ${seconds} s the wheels differ by ${actual}, not ${expected}`,
    );
  }
});
