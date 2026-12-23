import {
  AutoMovieArchetypeControl,
  AutoMovieArchetypePotteryWheel,
} from "@automovie/archetypes";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionFixture } from "./AutoMovieMotionFixture";
import {
  type IMovementModel,
  movementModel,
  playMovement,
  playMovementRig,
} from "../../../internal/test/motions/entity/playMovement";
import { movementRig } from "../../../internal/test/motions/movementRig";

// A stock selector dial's knob, turning 45 degrees either way, stands for a
// swing's or seesaw's pivot.
const dial: IMovementModel = movementModel(
  AutoMovieArchetypeControl.create({ location: here(), kind: "dial", height: 1 }),
);
const placement: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const names = (plan: IAutoMovieMotionEntityPlan): string[] =>
  plan.instants.map((instant) => instant.name);

/** A pumped swing widens each half swing and names its turning points. */
test("a pumped swing widens its arc and names each turn", (): void => {
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionFixture.swing({
      model: dial.reference,
      placement,
      hanger: "dial",
      length: 2,
      start: 20,
      epoch: 0,
      halves: 4,
      pumps: 4,
      increment: 5,
      limit: 45,
    }),
    dial,
  );
  assert.ok(names(plan).includes("turn1"), `${names(plan)}`);
  const widest: number[] = plan.instants
    .filter((instant) => instant.name.startsWith("turn"))
    .map((instant) => Math.abs(plan.pose(instant.time).travels.dial!));
  for (let i: number = 1; i < widest.length; ++i)
    assert.ok(widest[i]! > widest[i - 1]!, `${widest}`);
});

/** A seesaw holds level, drops to one stop and each push sends it across. */
test("a seesaw drops on release and each push sends it to the other stop", (): void => {
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionFixture.seesaw({
      model: dial.reference,
      placement,
      beam: "dial",
      limit: 20,
      settle: 1,
      rock: 1,
      pushes: [3],
    }),
    dial,
  );
  assert.deepEqual(names(plan), ["release", "landed", "push1", "land1"]);
  assert.equal(plan.pose(0.5).travels.dial, 0);
  assert.ok(Math.abs(plan.pose(2.5).travels.dial! - 20) <= 1e-6);
  assert.ok(Math.abs(plan.pose(4.5).travels.dial! + 20) <= 1e-6);
});

/** A turntable follows the push and coasts on at the release's speed. */
test("a turntable coasts on at the speed it is let go with", (): void => {
  const wheel: IMovementModel = movementModel(AutoMovieArchetypePotteryWheel.create({
    location: here(),
  }));
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionFixture.turntable({
      // A potter's wheel head turns without end.
      model: wheel.reference,
      placement,
      spindle: "head",
      push: { type: "minimum-jerk", start: 0, end: 2, from: 0, to: 90 },
      release: 1,
    }),
    wheel,
  );
  assert.deepEqual(names(plan), ["push", "release"]);
  const at = (t: number): number => plan.pose(t).travels.head!;
  const coast: number = at(2) - at(1.5);
  assert.ok(coast > 0, "it stops after the release");
  assert.ok(Math.abs(at(3) - at(2.5) - coast) <= 1e-6, "it does not coast steadily");
});

const X = { x: 1, y: 0, z: 0 } as const;
const Y = { x: 0, y: 1, z: 0 } as const;
const Z = { x: 0, y: 0, z: 1 } as const;

/** A walkway band running at its rated speed and publishing its tread cycle. */
test("a conveyor runs its band at the authored speed and direction", (): void => {
  const model: IMovementModel = movementModel(movementRig.entity("walkway", [
    movementRig.bone("base", null, { x: 0, y: 0, z: 0 }, { type: "fixed" }),
    movementRig.bone("belt", "base", { x: 0, y: 0, z: 0 }, movementRig.prismatic(Z, -Infinity, Infinity)),
  ]));
  const forward: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionFixture.conveyor({
      model: model.reference,
      placement,
      ratings: [{ incline: 0, speed: 0.5 }],
      band: "belt",
      incline: 0,
      pitch: 0.4,
      speed: 0.5,
      direction: 1,
      epoch: 0,
      path: [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 5 },
        { x: 0, y: -0.4, z: 5 },
        { x: 0, y: -0.4, z: 0 },
      ],
    }),
    model,
  );
  assert.ok(forward.cycles.some((cycle) => cycle.name === "tread"), `${forward.cycles.map(({ name }) => name)}`);
  assert.ok(Math.abs(forward.pose(2).travels.belt! - 1) <= 1e-6, `${forward.pose(2).travels.belt}`);
  const backward: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionFixture.conveyor({
      model: model.reference,
      placement,
      ratings: [{ incline: 0, speed: 0.5 }],
      band: "belt",
      incline: 0,
      pitch: 0.4,
      speed: 0.5,
      direction: -1,
      epoch: 0,
      path: [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 5 },
        { x: 0, y: -0.4, z: 5 },
        { x: 0, y: -0.4, z: 0 },
      ],
    }),
    model,
  );
  assert.ok(Math.abs(backward.pose(2).travels.belt! + 1) <= 1e-6);
});

/** A hammock sways with its starting angle and reverses without pumping. */
test("a hammock holds its sway amplitude without pumping", (): void => {
  const model: IMovementModel = movementModel(movementRig.entity("hammock", [
    movementRig.bone("base", null, { x: 0, y: 0, z: 0 }, { type: "fixed" }),
    movementRig.bone("hanger", "base", { x: 0, y: 1.3, z: 0 }, movementRig.revolute({ x: -1, y: 0, z: 0 }, -90, 90)),
    movementRig.bone("seat", "hanger", { x: 0, y: -0.8, z: 0 }, { type: "fixed" }),
  ]));
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionFixture.hammock({
      model: model.reference,
      placement,
      hanger: "hanger",
      length: 0.8,
      start: 12,
      limit: 15,
      epoch: 0,
      halves: 2,
    }),
    model,
  );
  const at = (t: number): number => plan.pose(t).travels.hanger!;
  assert.ok(Math.abs(at(0) - 12) <= 1e-6, `${at(0)}`);
  const turns: number[] = plan.instants
    .filter((instant) => instant.name.startsWith("turn"))
    .map((instant) => instant.time);
  assert.ok(turns.length >= 1, `${plan.instants.map(({ name }) => name)}`);
  assert.ok(Math.abs(at(turns[0]!) + 12) <= 1e-2, `${at(turns[0]!)}`);
});

/** A pogo bounces twice on its spring and returns to the ground support. */
test("a pogo hops on its spring for the authored count", (): void => {
  const model: IMovementModel = movementModel(movementRig.entity("pogo", [
    movementRig.bone("base", null, { x: 0, y: 0, z: 0 }, { type: "fixed" }),
    movementRig.bone("tip", "base", { x: 0, y: -0.8, z: 0 }, movementRig.prismatic(Y, 0, 0.8)),
  ]));
  const plan = playMovementRig(
    AutoMovieMotionFixture.pogo({
      model: model.reference,
      tip: "tip",
      start: 0,
      hop: {
        mass: 70,
        stiffness: 10000,
        leg: 0.8,
        apex: 0.25,
        count: 2,
        origin: { x: 0, y: 0, z: 0 },
      },
    }),
    model,
  );
  let high: number = -Infinity;
  let low: number = Infinity;
  for (let t: number = 0; t <= plan.end; t += 0.005) {
    const y: number = plan.pose(t).root.position.y;
    high = Math.max(high, y);
    low = Math.min(low, y);
  }
  // Its spring's free length of 0.8 m leaves the ground, and it rises 0.25 m more.
  assert.ok(Math.abs(high - 1.05) <= 0.005, `it rises to ${high} m`);
  assert.ok(low < 0.8, "the spring never gives");
  const tip = (t: number): number => plan.frame("link", "tip", t)!.position.y;
  let flights: number = 0;
  for (let t: number = 0.001; t < plan.end; t += 0.001) {
    const airborne: boolean = tip(t) > 0.005;
    if (airborne && tip(t - 0.001) <= 0.005) ++flights;
    assert.ok(tip(t) >= -1e-6, `the tip sinks into the ground at ${t} s`);
  }
  assert.equal(flights, 2);
});

/** An elevator rides its trips between landings and opens only its own doors. */
test("an elevator rides between its landings and moves the doors at each stop", (): void => {
  const model: IMovementModel = movementModel(movementRig.entity("lift", [
    movementRig.bone("base", null, { x: 0, y: 0, z: 0 }, { type: "fixed" }),
    movementRig.bone("car", "base", { x: 0, y: 0, z: 0 }, movementRig.prismatic(Y, 0, 7)),
    movementRig.bone("left", "car", { x: 0, y: 0, z: 0 }, movementRig.prismatic(X, 0, 0.6)),
    movementRig.bone("right", "car", { x: 0, y: 0, z: 0 }, movementRig.prismatic({ x: -1, y: 0, z: 0 }, 0, 0.6)),
  ]));
  const elevator: AutoMovieMotionFixture.IElevator = {
    model: model.reference,
    placement,
    stops: {
      link: "car",
      values: [0, 3.5, 7],
      followers: [
        { link: "left", engaged: 0.5, rest: 0 },
        { link: "right", stop: 1, engaged: 0.5, rest: 0 },
      ],
    },
    landing: 0,
    rated: { speed: 1.6, acceleration: 1, jerk: 1.2 },
    doorDuration: 2,
    trips: [{ start: 0, to: 2 }],
  };
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionFixture.elevator(elevator),
    model,
  );
  assert.deepEqual(
    plan.instants.map(({ name }) => name),
    ["shut1", "depart1", "arrive1", "open1"],
  );
  const arrive: number = plan.instants.find((instant) => instant.name === "arrive1")!.time;
  assert.ok(Math.abs(plan.pose(arrive + 2).travels.car! - 7) <= 1e-6);
  assert.ok(Math.abs(plan.pose(arrive + 2).travels.left! - 0.5) <= 1e-6);
  assert.ok(Math.abs(plan.pose(arrive + 2).travels.right ?? 0) <= 1e-6, "a landing door moves at another landing");
  const back: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionFixture.elevator({
      ...elevator,
      trips: [...elevator.trips, { start: plan.end + 1, to: 1 }],
    }),
    model,
  );
  assert.equal(back.pose(back.end).travels.car, 3.5);
  assert.equal(back.pose(back.end).travels.right, 0.5);
  for (const trips of [
    [{ start: 0, to: 3 }],
    [{ start: 0, to: 2 }, { start: 1, to: 1 }],
  ]) {
    const refused: ReturnType<typeof playMovement> = playMovement(
      AutoMovieMotionFixture.elevator({ ...elevator, trips }),
      model,
    );
    assert.equal(refused.success, false);
  }
});
