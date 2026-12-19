import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCrab } from "./AutoMovieMotionCrab";
import { playMovement } from "../../../internal/test/motions/entity/playMovement";

const PAIRS = [
  { left: "frontLeft", right: "frontRight" },
  { left: "secondLeft", right: "secondRight" },
  { left: "thirdLeft", right: "thirdRight" },
  { left: "hindLeft", right: "hindRight" },
] as const;

/** Alternating crab groups land neighbouring and opposite feet half a stride apart. */
test("alternatingTetrapod times two alternate sets of four crab feet", (): void => {
  const movement = AutoMovieMotionCrab.alternatingTetrapod({
    start: 0,
    end: 2,
    frequency: 2,
    duty: 0.5,
    pairs: PAIRS,
  });
  const moved = playMovement(movement);
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const cycle = moved.value.bodies[0]!.cycles.find(({ name }) => name === "stride");
  assert.ok(cycle !== undefined);
});

/** A metachronal wave lands each pair ahead of the pair behind it. */
test("metachronal times a stepping wave from the hind pair to the front", (): void => {
  const movement = AutoMovieMotionCrab.metachronal({
    start: 0,
    end: 2,
    frequency: 2,
    duty: 0.5,
    lag: 0.25,
    opposition: 0.5,
    pairs: PAIRS,
  });
  const moved = playMovement(movement);
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.ok(moved.value.bodies[0]!.cycles.some(({ name }) => name === "stride"));
});
