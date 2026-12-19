import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import { AutoMovieCoreEntity } from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionRail } from "./AutoMovieMotionRail";
import { playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

/**
 * A tram follows its straight track from rest to rest, staying on it, and ends
 * at the run's distance.
 */
test("a tram runs along its track to the asked distance and stops", (): void => {
  // Any rigid model stands for the car: only its root rides the track.
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(
    requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create()),
  );
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionRail.tram({
      car: { entity, length: 2 },
      path: {
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0, z: 100 },
        ],
        join: "straight",
      },
      run: { from: 2, to: 42, start: 0, rate: 10, acceleration: 2, jerk: 2 },
    }),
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
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(
    requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create()),
  );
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
        { entity, length: 4, gap: 1 },
        { entity, length: 4 },
      ],
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.equal(moved.value.bodies.length, 2);
  const head = moved.value.bodies[0]!;
  const tail = moved.value.bodies[1]!;
  assert.ok(head.pose(3).root.position.z > tail.pose(3).root.position.z);
});

/** A cable carriage rides its authored cable path between two stations. */
test("a cable car follows its guide path over the run", (): void => {
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(
    requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create()),
  );
  const path = {
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 10, z: 40 },
    ],
    join: "straight" as const,
  };
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionRail.cableCar({
      entity,
      path,
      run: { from: 0, to: 40, start: 0, rate: 10, acceleration: 2, jerk: 2 },
    }),
  );
  const arrive: number = plan.instants.find((instant) => instant.name === "arrive")!.time;
  assert.ok(plan.pose(arrive).root.position.y > 5);
  assert.ok(plan.pose(arrive).root.position.z > 20);
});
