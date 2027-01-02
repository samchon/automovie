import assert from "node:assert/strict";
import { test } from "vitest";

import { at } from "../../../internal/statement/at";
import { sum } from "../../../internal/statement/sum";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { AutoMovieMotionBow } from "./AutoMovieMotionBow";

const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];
const FRONT = ["leftHeel", "leftToePads"];

test("a bow keeps both feet, leans the trunk by its degrees and keeps the weight where it was", (): void => {
  const { beats, sites, delay, way } = readSupports(AutoMovieMotionBow.bow({
    id: "bows", from: STAGE_START, body: "a", still: 0.3, lowers: 0.7, stays: 0.4, rises: 0.6, degrees: 35, tolerance: 3,
  }), "a");
  assert.deepEqual(beats, ["begin", "still", "low", "left", "risen", "end"]);
  assert.deepEqual(beats.map(sites), beats.map(() => FEET));
  assert.deepEqual(["still", "low", "left", "risen"].map(delay), [0.3, 0.7, 0.4, 0.6]);

  const leans = way.statements.find(({ id }) => id === "leans");
  assert.ok(leans?.type === "goal" && leans.aim.type === "measure" && leans.aim.measure.type === "angle" && leans.aim.measure.a.type === "offset");
  // A goal beside the beats names the moments of the course that states them.
  assert.deepEqual(leans.when, { type: "interval", from: at("@Passage/low"), to: at("@Passage/left"), atCoincidence: "moment" });
  assert.deepEqual(leans.aim.measure.a.by.rotation.turns, [{ axis: "x", degrees: 35 }]);
  assert.deepEqual(leans.aim.within, { least: 0, most: 3 });

  // No mass or support balance statements are emitted; hips hold their standing frame while the trunk leans.
  const weights = way.statements.flatMap((one) =>
    one.type === "goal" && one.when.type === "moment" && one.aim.type === "frame" && one.aim.frame.type === "mass" ? [one.when.at] : []);
  assert.deepEqual(weights, []);
  const hipsAtBow = way.statements.flatMap((one) =>
    one.type === "goal" && one.when.type === "moment" && one.aim.type === "frame" && one.aim.frame.type === "body" && one.aim.frame.frame === undefined ? [one.when.at] : []);
  assert.deepEqual(hipsAtBow, [at("@Passage/low"), at("@Passage/left"), at("@Passage/risen")]);
});

test("a bow measures all four supports and the trunk from the declared stand", (): void => {
  const stood = at("earlier/end");
  const { way } = readSupports(AutoMovieMotionBow.bow({
    id: "bows", from: at("later/end"), stood, body: "a", still: 0.3, lowers: 0.7,
    stays: 0.4, rises: 0.6, degrees: 35, tolerance: 3,
  }), "a");
  const feet = way.statements.flatMap((one) => {
    if (one.type !== "relation") return [];
    assert.ok(one.a.type === "offset" && one.a.from.type === "held");
    assert.deepEqual(one.a.from.at, stood);
    assert.ok(one.a.from.frame.type === "body");
    assert.ok(one.a.from.frame.frame);
    return [one.a.from.frame.frame];
  });
  assert.deepEqual(feet.sort((a, b) => a < b ? -1 : a > b ? 1 : 0), FEET);
  const lean = way.statements.find(({ id }) => id === "leans");
  assert.ok(lean?.type === "goal" && lean.aim.type === "measure" && lean.aim.measure.type === "angle");
  const axis = lean.aim.measure.a;
  assert.ok(axis.type === "offset" && axis.from.type === "held");
  assert.deepEqual(axis.from.at, stood);
});

test("a curtsy stands on the toes of the foot behind while the hips are low, and brings that foot home", (): void => {
  const { beats, sites, delay, way } = readSupports(AutoMovieMotionBow.curtsy({
    id: "curtsies", from: STAGE_START, body: "a", still: 0.2, steps: 0.4, lowers: 0.5, stays: 0.3, rises: 0.5, settles: 0.3,
    behind: "right", sinks: 0.14, back: 0.3, across: 0.16,
  }), "a");
  assert.deepEqual(beats, ["begin", "still", "placed", "low", "left", "risen", "home", "settled", "end"]);
  const behind = [...FRONT, "rightToePads"];
  assert.deepEqual(beats.map(sites), [FEET, FRONT, behind, behind, behind, FRONT, FEET, FEET, FEET]);
  assert.deepEqual(["still", "placed", "low", "left", "risen", "home", "settled"].map(delay), [0.2, 0.4, 0.5, 0.3, 0.5, 0.4, 0.3]);

  const lows = way.statements.flatMap((one) =>
    one.type === "goal" && one.when.type === "moment" && JSON.stringify(one.when.at) === JSON.stringify(at("@Passage/low")) && one.aim.type === "frame" ? [one.aim.hold?.y] : []);
  assert.deepEqual(lows, [{ type: "held", value: limbsOf("a").leg(sum({ value: 0.14, factor: -1 })) }]);
});
