import { AutoMovieArchetypePaper } from "@automovie/archetypes";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionMachine } from "./AutoMovieMotionMachine";
import {
  type IMovementModel,
  movementModel,
  playMovement,
  playMovementRig,
} from "../../../internal/test/motions/entity/playMovement";
import { movementRig } from "../../../internal/test/motions/movementRig";

// The stock folded map's one hinge stands for a motor joint.
const rig: IMovementModel = movementModel(
  AutoMovieArchetypePaper.create({ location: here(), format: "foldedMap", thickness: 0.007, mass: 0.089 }, 1),
);
const placement: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** A motor stroke goes from stop to stop and names its start and arrival. */
test("a stroke drives the motor joint between its stops and announces them", (): void => {
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionMachine.stroke({
      model: rig.reference,
      placement,
      motor: "fold",
      stroke: { from: 0, to: 90, start: 1, rate: 90, acceleration: 180, jerk: 720 },
      announce: true,
    }),
    rig,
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
      model: rig.reference,
      placement,
      motor: "fold",
      ticks: [
        { start: 1, end: 1.25, from: 0, to: 30 },
        { start: 2, end: 2.25, from: 30, to: 60 },
      ],
    }),
    rig,
  );
  assert.deepEqual(
    plan.instants.map((instant) => instant.name),
    ["tick1", "tick2"],
  );
  assert.ok(Math.abs(plan.pose(1.5).travels.fold! - 30) <= 1e-6);
  assert.ok(Math.abs(plan.pose(3).travels.fold! - 60) <= 1e-6);
});

/** A crane takes its payload at grip, carries it and lets go at release. */
test("pickAndPlace takes the load at grip, carries it and releases it", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const xAxis = { x: 1, y: 0, z: 0 };
  const yAxis = { x: 0, y: 1, z: 0 };
  const machine: IMovementModel = movementModel(movementRig.entity("crane", [
    movementRig.bone("base", null, zero, { type: "fixed" }),
    movementRig.bone("trolley", "base", zero, movementRig.prismatic(xAxis, 0, 2)),
    movementRig.bone("hoist", "trolley", zero, movementRig.prismatic(yAxis, 0, 2)),
  ]));
  const load: IMovementModel = movementModel(movementRig.entity("parcel", [
    movementRig.bone("base", null, zero, { type: "fixed" }),
  ]));
  const moved = playMovement(
    AutoMovieMotionMachine.pickAndPlace({
      model: machine.reference,
      placement: { position: zero, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      load: load.reference,
      loadPlacement: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      holder: "hoist",
      start: 0,
      approach: {
        end: 1,
        moves: [
          { link: "hoist", from: 2, to: 1 },
          { link: "trolley", from: 1, to: 0 },
        ],
      },
      carry: [
        { end: 2, moves: [{ link: "hoist", from: 1, to: 2 }] },
        { end: 3, moves: [{ link: "trolley", from: 0, to: 2 }] },
        { end: 4, moves: [{ link: "hoist", from: 2, to: 1 }] },
      ],
      retreat: { end: 5, moves: [{ link: "hoist", from: 1, to: 2 }] },
    }),
    machine,
    load,
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.equal(moved.value.bodies.length, 2);
  const names = moved.value.bodies[0]!.instants.map(({ name }) => name);
  assert.deepEqual(names, ["grip", "release"]);
  const parcel = (time: number) => moved.value.bodies[1]!.pose(time).root.position;
  const near = (time: number, x: number, y: number): void => {
    const at = parcel(time);
    assert.ok(Math.hypot(at.x - x, at.y - y, at.z) <= 1e-6, `the load is at (${at.x}, ${at.y}) at ${time} s`);
  };
  // It waits, is lifted a metre, carried two and set down, and stays there.
  near(0.5, 0, 1);
  near(1, 0, 1);
  near(2, 0, 2);
  near(3, 2, 2);
  near(4, 2, 1);
  near(5, 2, 1);
});
