import type { AutoMovieBodySide } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { at } from "../../../internal/statement/at";
import { sum } from "../../../internal/statement/sum";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { AutoMovieMotionJump } from "./AutoMovieMotionJump";

const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];
const SOLES = ["leftSole", "rightSole"];

/** Off both feet onto both. */
const BOTH = {
  id: "jumps", from: STAGE_START, body: "a", still: 0.2, sinks: 0.3, pushes: 0.25, flight: 0.36, ahead: 0.4,
  low: { hips: { y: -0.2, z: -0.1 }, chest: { z: 0.04 } },
  absorbed: { hips: { y: -0.18, z: -0.12 }, chest: { z: 0.03 } },
} as const;

/** Off the right foot after a step onto it. */
const ONE = {
  id: "hop", from: STAGE_START, body: "a", still: 0.3, sinks: 0.14, pushes: 0.3, flight: 0.4, ahead: 0.5,
  low: { hips: { y: -0.215, z: -0.054 }, chest: { z: 0.0455 } },
  absorbed: { hips: { y: -0.215, z: -0.15 }, chest: { z: 0.032 } },
  step: { free: "left", z: 0.4 },
} as const;

test("a one-foot jump shifts mass over the bearing feet and bends the airborne leg against the hips", (): void => {
  const group = AutoMovieMotionJump.jump(ONE);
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
  const group = AutoMovieMotionJump.jump({ ...BOTH, turns: 1 });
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

test("both feet push off with their toes last, bear nothing in the air and land together", (): void => {
  const { beats, sites, delay } = readSupports(AutoMovieMotionJump.jump(BOTH), "a");
  assert.deepEqual(beats, ["begin", "still", "low", "takeoff", "air", "land", "absorbed", "stood", "end"]);
  assert.deepEqual(beats.map(sites), [FEET, FEET, ["leftToePads", "rightToePads"], [], [], SOLES, SOLES, SOLES, SOLES]);
  // The flight is parted by the reader of the staging.
  const half = sum({ value: 0.36, factor: 0.5 });
  assert.deepEqual(beats.slice(1, -3).map(delay), [0.2, 0.3, 0.25, half, half]);
});

test("a jump off one foot gives it the weight before the other leaves, and that one lands with it", (): void => {
  const { beats, sites } = readSupports(AutoMovieMotionJump.jump(ONE), "a");
  assert.deepEqual(beats, ["begin", "still", "loads", "passes", "plants", "low", "takeoff", "air", "land", "absorbed", "stood", "end"]);
  const free = ["leftHeel", "leftToePads"];
  assert.deepEqual(beats.map(sites), [
    FEET, FEET, free, free, ["leftToePads", "rightHeel", "rightToePads"], ["rightToePads"], [], [], SOLES, SOLES, SOLES, SOLES,
  ]);
});

test("a foot that kicks sets out for the ground only once the other act has done with it", (): void => {
  const approaches = (kicks?: AutoMovieBodySide) =>
    readSupports(AutoMovieMotionJump.jump({ ...BOTH, ...(kicks === undefined ? {} : { kicks }) }), "a").way.statements
      .flatMap((one) => one.type === "relation" && JSON.stringify(one.during.from) === JSON.stringify(at("../land")) ? [one.begin?.approach?.from] : []);
  assert.deepEqual(approaches(), [at("../takeoff"), at("../takeoff")]);
  assert.deepEqual(approaches("right"), [at("../takeoff"), at("../air")]);
});
