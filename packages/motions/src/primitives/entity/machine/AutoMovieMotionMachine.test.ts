import { AutoMovieArchetypePaper } from "@automovie/archetypes";
import { AutoMovieCoreEntity } from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionMachine } from "./AutoMovieMotionMachine";
import { playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

// The stock folded map's one hinge stands for a motor joint.
const rig = (): IAutoMovieEntity =>
  AutoMovieCoreEntity.fromModel(
    requireArchetypeFixture(
      AutoMovieArchetypePaper.create({ format: "foldedMap" }),
    ),
  );
const placement: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** A motor stroke goes from stop to stop and names its start and arrival. */
test("a stroke drives the motor joint between its stops and announces them", (): void => {
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionMachine.stroke({
      entity: rig(),
      placement,
      motor: "fold",
      stroke: { from: 0, to: 90, start: 1, rate: 90, acceleration: 180, jerk: 720 },
      announce: true,
    }),
  );
  const depart = plan.instants.find((i) => i.name === "depart");
  const arrive = plan.instants.find((i) => i.name === "arrive");
  assert.ok(depart !== undefined && arrive !== undefined);
  assert.ok(depart.time >= 1 && arrive.time > depart.time);
  assert.equal(plan.pose(0).travels.fold, 0);
  assert.ok(Math.abs(plan.pose(arrive.time).travels.fold! - 90) <= 1e-6);
});

/** A clock steps to each asked value and names every tick. */
test("a clock steps its motor through each tick", (): void => {
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionMachine.clock({
      entity: rig(),
      placement,
      motor: "fold",
      ticks: [
        { start: 1, end: 1.25, from: 0, to: 30 },
        { start: 2, end: 2.25, from: 30, to: 60 },
      ],
    }),
  );
  assert.deepEqual(
    plan.instants.map((instant) => instant.name),
    ["tick1", "tick2"],
  );
  assert.ok(Math.abs(plan.pose(1.5).travels.fold! - 30) <= 1e-6);
  assert.ok(Math.abs(plan.pose(3).travels.fold! - 60) <= 1e-6);
});
