import type { IAutoMovieMotionSpacingDriven, IAutoMovieMotionTrajectory } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionTraffic } from "./AutoMovieMotionTraffic";
import { playMovement } from "../../../internal/test/motions/entity/playMovement";

const CAR = { speed: 0, length: 4, width: 2, lane: "main" } as const;

/**
 * Two cars enter a lane behind a stop line whose light turns green at 9 s,
 * the one behind listed first.
 */
function street(
  vehicles: readonly IAutoMovieMotionSpacingDriven.IVehicle[],
): AutoMovieMotionTraffic.IStreet {
  const samples: readonly IAutoMovieMotionTrajectory.ISample[] = [
    { time: 30, x: 3, z: 20 },
    { time: 40, x: 3, z: 70 },
  ];
  return {
    lanes: [{ id: "main", trajectory: { kind: "timed", samples }, width: 3.5, limit: 10 }],
    vehicles,
    signals: [
      {
        lane: "main",
        distance: 12,
        lights: [
          { time: 8, color: "red" },
          { time: 9, color: "green" },
        ],
      },
    ],
    start: 8,
    end: 10,
    step: 0.25,
  };
}

test("street traffic enters its lane on the film clock and goes at the green", (): void => {
  const moved = playMovement(
    AutoMovieMotionTraffic.street(
      street([
        { ...CAR, id: "follower", distance: 5, start: 8.25 },
        { ...CAR, id: "leader", distance: 12, start: 8 },
      ]),
    ),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const [follower, leader] = moved.value.bodies;
  assert.equal(moved.value.bodies.length, 2);
  // Bodies come in input order: the follower starts 5 m along a lane from z = 20.
  const entry = follower!.pose(8.25).root.position;
  assert.ok(Math.abs(entry.x - 3) <= 1e-9 && Math.abs(entry.z - 25) <= 1e-9);
  assert.ok(
    leader!.instants.some((i) => i.name === "go" && Math.abs(i.time - 9) <= 1e-9),
    JSON.stringify(leader!.instants),
  );
});

test("a car on a lane the street lacks is refused at its lane", (): void => {
  const moved = playMovement(
    AutoMovieMotionTraffic.street(
      street([{ ...CAR, id: "lost", lane: "unconnected", distance: 5, start: 8 }]),
    ),
  );
  assert.ok(!moved.success);
  assert.ok(
    moved.errors.some((error) => JSON.stringify(error).includes("lane")),
    JSON.stringify(moved.errors),
  );
});

/** At a red light a queue forms behind the line and keeps its distance; it goes when the light does. */
test("a street stops its queue behind the red line and never runs one car into the next", (): void => {
  const line: number = 20 + 12;
  const moved = playMovement(AutoMovieMotionTraffic.street({
    ...street([
      { ...CAR, id: "leader", distance: 6, start: 8, speed: 2 },
      { ...CAR, id: "follower", distance: 0, start: 8, speed: 2 },
    ]),
    signals: [{ lane: "main", distance: 12, lights: [{ time: 8, color: "red" }, { time: 20, color: "green" }] }],
    end: 26,
  }));
  if (!moved.success) assert.fail(JSON.stringify(moved.errors));
  const [leader, follower] = moved.value.bodies.map((body) => (time: number): number => body.pose(time).root.position.z);
  for (let time: number = 8; time <= 26; time += 0.25) {
    if (time <= 20) assert.ok(leader!(time) <= line + 1e-6, `it runs the red light at ${time} s`);
    assert.ok(leader!(time) - follower!(time) >= CAR.length, `they are ${leader!(time) - follower!(time)} m apart at ${time} s`);
    if (time > 8) assert.ok(follower!(time) >= follower!(time - 0.25) - 1e-9, `it rolls back at ${time} s`);
  }
  assert.ok(leader!(20) - leader!(19) <= 0.05, "it does not stand at the line");
  assert.ok(leader!(26) > line, "it does not go at the green");
});
