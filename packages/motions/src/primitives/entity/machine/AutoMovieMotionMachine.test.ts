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
for (const { width, lift, holder } of [
  { width: 2, lift: 1, holder: "hoist" }, { width: 0.8, lift: 0.3, holder: "hoist" }, { width: 2, lift: 1, holder: "magnet" },
]) test(`pickAndPlace carries a load ${width} m by its ${holder}`, (): void => {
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
      holder,
      start: 0,
      approach: {
        end: 1,
        moves: [
          { link: "hoist", from: 2, to: 1 },
          { link: "trolley", from: 1, to: 0 },
        ],
      },
      carry: [
        { end: 2, moves: [{ link: "hoist", from: 1, to: 1 + lift }] },
        { end: 3, moves: [{ link: "trolley", from: 0, to: width }] },
        { end: 4, moves: [{ link: "hoist", from: 1 + lift, to: 1 }] },
      ],
      retreat: { end: 5, moves: [{ link: "hoist", from: 1, to: 2 }] },
    }),
    machine,
    load,
  );
  // Only a link the machine has can hold anything.
  if (holder === "magnet") {
    assert.equal(moved.success, false);
    return;
  }
  if (!moved.success) assert.fail(JSON.stringify(moved.errors));
  assert.equal(moved.value.bodies.length, 2);
  const names = moved.value.bodies[0]!.instants.map(({ name }) => name);
  assert.deepEqual(names, ["grip", "release"]);
  const parcel = (time: number) => moved.value.bodies[1]!.pose(time).root.position;
  const near = (time: number, x: number, y: number): void => {
    const at = parcel(time);
    assert.ok(Math.hypot(at.x - x, at.y - y, at.z) <= 1e-6, `the load is at (${at.x}, ${at.y}) at ${time} s`);
  };
  // It waits, is lifted, carried and set down, and stays there.
  near(0.5, 0, 1);
  near(1, 0, 1);
  near(2, 0, 1 + lift);
  near(3, width, 1 + lift);
  near(4, width, 1);
  near(5, width, 1);
});

/** A slower machine takes longer over the same stroke, and none goes faster than nothing or past its stop. */
test("a machine moves by its own rate and refuses a stroke or a tick it cannot take", (): void => {
  const stroke = (to: number, rate: number) => AutoMovieMotionMachine.stroke({
    model: rig.reference, placement, motor: "fold", stroke: { from: 10, to, start: 0, rate, acceleration: 60, jerk: 240 }, announce: true,
  });
  const [slow, fast] = [20, 60].map((rate) => {
    const plan = playMovementRig(stroke(60, rate), rig);
    const time = (name: string): number => plan.instants.find((instant) => instant.name === name)!.time;
    for (let t: number = time("depart"); t < time("arrive"); t += 0.05)
      assert.ok(plan.pose(t + 0.05).travels.fold! - plan.pose(t).travels.fold! <= rate * 0.05 + 1e-6, `it turns faster than ${rate} degrees a second`);
    assert.ok(Math.abs(plan.pose(time("arrive")).travels.fold! - 60) <= 1e-6);
    return time("arrive") - time("depart");
  });
  // Over a distance D a peak speed v with acceleration a and jerk j takes D/v + v/a + a/j.
  const lasting = (peak: number): number => 50 / peak + peak / 60 + 60 / 240;
  // 50 degrees are too short to reach 60 degrees a second: the peak solves v (v/a + a/j) = D.
  const reached: number = 30 * (Math.sqrt(0.25 ** 2 + 4 * 50 / 60) - 0.25);
  assert.ok(Math.abs(slow! - lasting(20)) <= 1e-6 && Math.abs(fast! - lasting(reached)) <= 1e-6, `${slow} and ${fast} s`);
  assert.equal(playMovement(stroke(60, -20), rig).success, false);

  const clock = (to: number) => AutoMovieMotionMachine.clock({
    model: rig.reference, placement, motor: "fold", ticks: [{ start: 0, end: 0.1, from: 0, to: 6 }, { start: 1, end: 1.1, from: 6, to }],
  });
  assert.ok(Math.abs(playMovementRig(clock(12), rig).pose(1.2).travels.fold! - 12) <= 1e-6);
  assert.equal(playMovement(clock(4000), rig).success, false);
});
