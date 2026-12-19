import {
  AutoMovieArchetypeBoat,
  AutoMovieArchetypeRowboat,
} from "@automovie/archetypes";
import {
  AutoMovieCoreEntity,
  AutoMovieCoreMotionTrajectoryPlanner,
} from "@automovie/core";
import type { IAutoMovieMotionEntityPlan } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionRowing } from "./AutoMovieMotionRowing";
import { playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { vehicleEntities } from "../../../internal/test/motions/vehicleEntities";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

/** A rowed boat follows its course and names each catch of its stroke. */
test("a rowboat is pulled along its course and names each catch", (): void => {
  const boat = requireArchetypeFixture(AutoMovieArchetypeRowboat.create());
  const course = AutoMovieCoreMotionTrajectoryPlanner.timed([
    { time: 0, x: 0, z: 0 },
    { time: 10, x: 0, z: 10 },
  ]);
  assert.ok(course.success);
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionRowing.pull({
      entity: AutoMovieCoreEntity.fromModel(boat),
      vehicle: AutoMovieArchetypeBoat.vehicle(boat),
      trajectory: course.value,
    }),
  );
  assert.ok(
    plan.instants.some((instant) => instant.name === "catch1"),
    JSON.stringify(plan.instants),
  );
  const travelled: number = plan.pose(10).root.position.z - plan.pose(0).root.position.z;
  assert.ok(Math.abs(travelled - 10) <= 1e-6, `it travels ${travelled} m`);
});

/** A sculling shell slides its crew through the stroke and travels its course. */
test("a sculling shell carries its synchronized oars over the authored course", (): void => {
  const { entity, vehicle } = vehicleEntities.boat();
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionRowing.scull({
      entity,
      vehicle,
      trajectory: vehicleEntities.plan({
        start: { x: 0, z: 0, heading: 0 },
        time: 0,
        cruise: 3,
        startSpeed: 3,
        endSpeed: 3,
        legs: [{ kind: "straight", length: 30 }],
      }),
      stroke: {
        stroke: 3,
        clearance: 0.12,
        slide: { driveEnd: 0.5, recoveryStart: 0.5 },
      },
    }),
  );
  assert.ok(plan.instants.some((instant) => instant.name === "catch1"));
  const travelled: number = plan.pose(plan.end).root.position.z - plan.pose(0).root.position.z;
  assert.ok(Math.abs(travelled - 30) <= 1e-3, `it travels ${travelled} m`);
});
