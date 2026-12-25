import assert from "node:assert/strict";
import { test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionJump } from "./AutoMovieMotionJump";

test("a one-foot jump shifts mass over the bearing feet and bends the airborne leg against the hips", (): void => {
  const group = AutoMovieMotionJump.jump({
    id: "hop",
    from: STAGE_START,
    body: "a",
    still: 0.3,
    sinks: 0.14,
    pushes: 0.3,
    low: { hips: { y: -0.215, z: -0.054 }, chest: { z: 0.0455 } },
    absorbed: { hips: { y: -0.215, z: -0.15 }, chest: { z: 0.032 } },
    flight: 0.4,
    ahead: 0.5,
    step: { free: "left", z: 0.4 },
  });
  const way = group.statements.find((statement) => statement.type === "group" && statement.id === "way")!;
  assert.equal(way.type, "group");
  const goals = way.statements.filter((statement) => statement.type === "goal");
  const atMoment = (name: string) => goals.filter(({ when }) => when.type === "moment" && when.at.type === "instant" && when.at.id === `../${name}`);
  // Loads and plants place the body's mass frame over the bearing contacts, not hips.
  assert.ok(atMoment("loads").some(({ aim }) => aim.type === "frame" && aim.frame.type === "mass"));
  assert.ok(atMoment("plants").some(({ aim }) => aim.type === "frame" && aim.frame.type === "mass"));
  // At `air`, the free leg is declared by joint bends rather than a ground-frame height.
  const air = atMoment("air");
  assert.ok(air.some(({ aim }) => aim.type === "measure" && aim.measure.type === "coordinate" && aim.measure.coordinate.of === "leftUpperLeg"));
  assert.ok(air.some(({ aim }) => aim.type === "measure" && aim.measure.type === "coordinate" && aim.measure.coordinate.of === "leftLowerLeg"));
  assert.equal(air.some(({ aim }) => aim.type === "frame" && aim.frame.type === "body" && aim.frame.frame === "leftSole"), false);
});

test("a two-foot jump omits step moments and airborne free-leg bends, and applies non-zero turns at land", (): void => {
  const group = AutoMovieMotionJump.jump({
    id: "spinJump",
    from: STAGE_START,
    body: "a",
    still: 0.3,
    sinks: 0.45,
    pushes: 0.3,
    low: { hips: { y: -0.215, z: -0.172 }, chest: { z: 0.0455 } },
    absorbed: { hips: { y: -0.215, z: -0.15 }, chest: { z: 0.032 } },
    flight: 0.5,
    ahead: 0.4,
    turns: 1,
  });
  const moments = new Set(group.statements.filter((statement) => statement.type === "instant").map(({ id }) => id));
  for (const stepMoment of ["loads", "passes", "plants"]) assert.equal(moments.has(stepMoment), false);
  for (const jumpMoment of ["still", "low", "takeoff", "air", "land", "absorbed", "stood", "end"]) assert.equal(moments.has(jumpMoment), true);
  const way = group.statements.find((statement) => statement.type === "group" && statement.id === "way")!;
  assert.equal(way.type, "group");
  const goals = way.statements.filter((statement) => statement.type === "goal");
  // No free-leg bends at `air` when jumping off both feet.
  const air = goals.filter(({ when }) => when.type === "moment" && when.at.type === "instant" && when.at.id === "../air");
  assert.equal(air.length, 0);
  // Non-zero turns produce a frame goal at `land` approaching from `takeoff`.
  const turnGoal = goals.find(({ when, aim }) =>
    when.type === "moment" && when.at.type === "instant" && when.at.id === "../land" && aim.type === "frame" && aim.turns !== undefined);
  assert.notEqual(turnGoal, undefined);
  assert.deepEqual(turnGoal?.approach?.from, { type: "instant", id: "../takeoff" });
  if (turnGoal?.aim.type === "frame") {
    assert.deepEqual(turnGoal.aim.turns, { axis: { x: 0, y: 1, z: 0 }, count: 1 });
  }
});
