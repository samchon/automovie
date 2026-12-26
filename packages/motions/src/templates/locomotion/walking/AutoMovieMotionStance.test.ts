import assert from "node:assert/strict";
import { test } from "vitest";

import { sum } from "../../../internal/statement/sum";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { AutoMovieMotionStance } from "./AutoMovieMotionStance";

const START = { from: STAGE_START, body: "a" } as const;
const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];
const [LEFT, RIGHT] = [["leftHeel", "leftToePads"], ["rightHeel", "rightToePads"]] as const;

test("who stands still keeps both feet, and the weight only where nothing else bears the body", (): void => {
  const still = (balanced?: boolean) => readSupports(AutoMovieMotionStance.still({ ...START, id: "waits", lasts: 0.8, ...(balanced === undefined ? {} : { balanced }) }), "a");
  const weighs = ({ way }: readSupports.ISupports): number =>
    way.statements.filter((one) => one.type === "goal" && one.aim.type === "measure" && one.aim.measure.type === "support").length;
  assert.deepEqual(still().beats, ["begin", "contact", "end"]);
  assert.deepEqual(still().sites("contact"), FEET);
  assert.equal(still().delay("end"), 0.8);
  assert.deepEqual([undefined, true, false].map((balanced) => weighs(still(balanced))), [1, 1, 0]);
});

test("each foot of a stance leaves and lands in turn, and one that goes nowhere stays", (): void => {
  const both = readSupports(AutoMovieMotionStance.into({ ...START, id: "stance", first: "left", left: { x: 0.1, z: 0.2 }, right: { x: -0.1, z: -0.15 } }), "a");
  assert.deepEqual(both.beats, ["begin", "still", "loads", "lift0", "set0", "lift1", "stance", "end"]);
  assert.deepEqual(both.beats.map(both.sites), [FEET, FEET, RIGHT, RIGHT, ["leftSole"], ["leftSole"], ["leftSole", "rightSole"], ["leftSole", "rightSole"]]);
  const one = readSupports(AutoMovieMotionStance.into({ ...START, id: "stance", left: { z: 0.2 } }), "a");
  assert.deepEqual(one.beats, ["begin", "still", "loads", "lift0", "stance", "end"]);
  assert.deepEqual(one.beats.map(one.sites), [FEET, FEET, RIGHT, RIGHT, ["leftSole", ...RIGHT], ["leftSole", ...RIGHT]]);
});

test("a step stands on the other foot until it plants, and then lets the heel behind come up", (): void => {
  const { beats, sites, delay } = readSupports(AutoMovieMotionStance.step({
    ...START, id: "steps", side: "left", to: { z: 0.35 }, still: 0.2, loads: 0.3, swings: 0.4, bears: 0.3, sinks: 0.08, share: 0.8,
  }), "a");
  assert.deepEqual(beats, ["begin", "still", "loads", "passes", "plants", "over", "end"]);
  const planted = ["leftSole", "rightToePads"];
  assert.deepEqual(beats.map(sites), [FEET, FEET, RIGHT, RIGHT, planted, planted, planted]);
  const half = sum({ value: 0.4, factor: 0.5 });
  assert.deepEqual(["still", "loads", "passes", "plants", "over"].map(delay), [0.2, 0.3, half, half, 0.3]);
});

test("toes tap over a heel that stays, and a whole foot rests after each beat", (): void => {
  const tap = (by: "toes" | "sole") => readSupports(AutoMovieMotionStance.tap({ ...START, id: "taps", side: "right", with: by, count: 2, cycle: 0.4, rests: 0.15 }), "a");
  const toes = tap("toes");
  assert.deepEqual(toes.beats, ["begin", "still", "over", "up0", "tap0", "up1", "tap1", "home", "end"]);
  const heel = [...LEFT, "rightHeel"];
  assert.deepEqual(toes.beats.map(toes.sites), [FEET, FEET, heel, heel, heel, heel, FEET, FEET, FEET]);
  const sole = tap("sole");
  assert.deepEqual(sole.beats, ["begin", "still", "over", "up0", "tap0", "rested0", "up1", "tap1", "rested1", "home", "end"]);
  assert.deepEqual(sole.beats.map(sole.sites), [FEET, FEET, LEFT, LEFT, FEET, LEFT, LEFT, FEET, FEET, FEET, FEET]);
  assert.deepEqual([sole.delay("rested0"), sole.delay("tap0")], [0.15, sum({ value: 0.4, factor: 0.5 })]);
});
