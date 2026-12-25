import assert from "node:assert/strict";
import { test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionJump } from "./AutoMovieMotionJump";

test("a one-foot jump shifts mass over the bearing feet and bends the airborne leg against the hips", (): void => {
  const group = AutoMovieMotionJump.jump({
    id: "hop",
    from: STAGE_START,
    body: "a",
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
