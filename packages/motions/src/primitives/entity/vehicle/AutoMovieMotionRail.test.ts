import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionRail } from "./AutoMovieMotionRail";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { type IMovementModel, movementModel, playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";

/**
 * A tram follows its straight track from rest to rest, staying on it, and ends
 * at the run's distance.
 */
test("a tram runs along its track to the asked distance and stops", (): void => {
  const model: IMovementModel = movementModel(movementRig.entity("Rail", [
    movementRig.bone("root", null, movementRig.ORIGIN.position, { type: "fixed" }),
  ]));
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionRail.tram({
      car: { model: model.reference, length: 2 },
      path: {
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0, z: 100 },
        ],
        join: "straight",
      },
      run: { from: 2, to: 42, start: 0, rate: 10, acceleration: 2, jerk: 2 },
    }),
    model,
  );
  const names: string[] = plan.instants.map((instant) => instant.name);
  assert.ok(names.includes("depart") && names.includes("arrive"), `${names}`);
  const arrive: number = plan.instants.find((i) => i.name === "arrive")!.time;
  const start: IAutoMovieVector3 = plan.pose(0).root.position;
  let last: number = start.z;
  for (let t: number = 0; t <= arrive; t += 0.25) {
    const at: IAutoMovieVector3 = plan.pose(t).root.position;
    assert.ok(Math.abs(at.x) <= 1e-9 && Math.abs(at.y) <= 1e-9, `off at ${t} s`);
    assert.ok(at.z >= last - 1e-9, `it backs up at ${t} s`);
    last = at.z;
  }
  const travelled: number = plan.pose(arrive).root.position.z - start.z;
  assert.ok(Math.abs(travelled - 40) <= 1e-6, `it travels ${travelled} m`);
  assert.deepEqual(plan.pose(arrive + 5).root, plan.pose(arrive).root);
});

/** A coupled train keeps both cars on the track, ordered from head to tail. */
test("a train keeps its cars coupled along the track in head-to-tail order", (): void => {
  const model: IMovementModel = movementModel(movementRig.entity("Rail", [
    movementRig.bone("root", null, movementRig.ORIGIN.position, { type: "fixed" }),
  ]));
  const moved = playMovement(
    AutoMovieMotionRail.train({
      path: {
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0, z: 100 },
        ],
        join: "straight",
      },
      run: { from: 10, to: 42, start: 0, rate: 10, acceleration: 2, jerk: 2 },
      cars: [
        { model: model.reference, length: 4, gap: 1 },
        { model: model.reference, length: 4 },
      ],
    }),
    model,
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.equal(moved.value.bodies.length, 2);
  const head = moved.value.bodies[0]!;
  const tail = moved.value.bodies[1]!;
  const arrive: number = head.instants.find((instant) => instant.name === "arrive")!.time;
  // A leading car of 4 m with a gap of 1 m keeps the leading points 5 m apart.
  for (let i: number = 0; i <= 20; ++i) {
    const time: number = arrive * i / 20;
    const [front, rear] = [head.pose(time).root.position, tail.pose(time).root.position];
    assert.ok(Math.abs(front.z - rear.z - 5) <= 1e-6, `${front.z - rear.z} m apart at ${time} s`);
    assert.ok(Math.abs(front.x) <= 1e-9 && Math.abs(rear.x) <= 1e-9, `off the track at ${time} s`);
  }
  assert.ok(Math.abs(head.pose(arrive).root.position.z - head.pose(0).root.position.z - 32) <= 1e-6);
});

/** A cable carriage rides its authored cable path between two stations. */
test("a cable car follows its guide path over the run", (): void => {
  const model: IMovementModel = movementModel(movementRig.entity("Rail", [
    movementRig.bone("root", null, movementRig.ORIGIN.position, { type: "fixed" }),
  ]));
  const path = {
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 10, z: 40 },
    ],
    join: "straight" as const,
  };
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionRail.cableCar({
      model: model.reference,
      path,
      run: { from: 0, to: 40, start: 0, rate: 10, acceleration: 2, jerk: 2 },
    }),
    model,
  );
  const arrive: number = plan.instants.find((instant) => instant.name === "arrive")!.time;
  for (let i: number = 0; i <= 20; ++i) {
    const { x, y, z } = plan.pose(arrive * i / 20).root.position;
    assert.ok(Math.abs(x) <= 1e-9 && Math.abs(y - z / 4) <= 1e-6, `it leaves its cable at (${x}, ${y}, ${z})`);
  }
  const { y, z } = plan.pose(arrive).root.position;
  assert.ok(Math.abs(Math.hypot(y, z) - 40) <= 1e-6, `it travels ${Math.hypot(y, z)} m`);
});

const COACH = (): IMovementModel => movementModel(movementRig.entity("Rail", [
  movementRig.bone("root", null, movementRig.ORIGIN.position, { type: "fixed" }),
]));

/** A slower run on a track that goes another way takes its own time to its own end. */
test("each rail vehicle keeps to its own track and speed and refuses a run past the end", (): void => {
  const model: IMovementModel = COACH();
  const path = { points: [{ x: 10, y: 5, z: 0 }, { x: -50, y: 5, z: 0 }], join: "straight" as const };
  const run = (to: number, rate: number) => ({ from: 5, to, start: 3, rate, acceleration: 1, jerk: 1 });
  const vehicles = (to: number, rate: number) => [
    AutoMovieMotionRail.tram({ car: { model: model.reference, length: 4 }, path, run: run(to, rate) }),
    AutoMovieMotionRail.cableCar({ model: model.reference, path, run: run(to, rate) }),
    AutoMovieMotionRail.train({ cars: [{ model: model.reference, length: 4 }], path, run: run(to, rate) }),
  ];
  const ran = (rate: number): number[] => vehicles(35, rate).map((movement) => {
    const plan = playMovementRig(movement, model);
    const time = (name: string): number => plan.instants.find((instant) => instant.name === name)!.time;
    const [from, to] = [plan.pose(time("depart")).root.position, plan.pose(time("arrive")).root.position];
    assert.ok(Math.abs(from.x - to.x - 30) <= 1e-6 && Math.abs(to.y - 5) <= 1e-9 && Math.abs(to.z) <= 1e-9, JSON.stringify([from, to]));
    for (let t: number = time("depart"); t < time("arrive"); t += 0.1)
      assert.ok(plan.pose(t).root.position.x - plan.pose(t + 0.1).root.position.x <= rate * 0.1 + 1e-6, `it is faster than its rate at ${t} s`);
    return time("arrive") - time("depart");
  });
  const slow: number[] = ran(2);
  const fast: number[] = ran(6);
  slow.forEach((seconds, i) => assert.ok(seconds > fast[i]! + 5, `${seconds} and ${fast[i]} s`));
  for (const movement of vehicles(80, 2)) assert.equal(playMovement(movement, model).success, false);
});

/** Each car's leading point follows the one ahead by that car's length and the gap behind it. */
test("a train of unequal cars keeps each gap and refuses a car of no length", (): void => {
  const model: IMovementModel = COACH();
  const train = (last: number) => playMovement(AutoMovieMotionRail.train({
    path: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 100 }], join: "straight" },
    run: { from: 30, to: 60, start: 0, rate: 5, acceleration: 1, jerk: 1 },
    cars: [{ model: model.reference, length: 8, gap: 0.5 }, { model: model.reference, length: 6, gap: 1 }, { model: model.reference, length: last }],
  }), model);
  const moved = train(4);
  if (!moved.success) assert.fail(JSON.stringify(moved.errors));
  for (const time of [0, 4, 20]) {
    const [a, b, c] = moved.value.bodies.map((body) => body.pose(time).root.position.z);
    assert.ok(Math.abs(a! - b! - 8.5) <= 1e-6 && Math.abs(b! - c! - 7) <= 1e-6, `${a}, ${b}, ${c}`);
  }
  assert.equal(train(-4).success, false);
});
