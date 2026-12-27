import assert from "node:assert/strict";
import { test } from "vitest";

import { sum } from "../../../internal/statement/sum";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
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
  const both = readSupports(AutoMovieMotionStance.into({ ...START, id: "stance", still: 0.3, first: "left", left: { x: 0.1, z: 0.2 }, right: { x: -0.1, z: -0.15 } }), "a");
  // The weight goes over to the first foot between `set0` and `loads1`, while the heel behind comes up.
  assert.deepEqual(both.beats, ["begin", "still", "loads", "lift0", "set0", "loads1", "lift1", "set1", "stance", "end"]);
  const soles = ["leftSole", "rightSole"];
  assert.deepEqual(both.beats.map(both.sites), [FEET, FEET, RIGHT, RIGHT, ["leftSole", "rightToePads"], ["leftSole"], ["leftSole"], soles, soles, soles]);
  const one = readSupports(AutoMovieMotionStance.into({ ...START, id: "stance", still: 0.3, left: { z: 0.2 } }), "a");
  assert.deepEqual(one.beats, ["begin", "still", "loads", "lift0", "set0", "stance", "end"]);
  const landed = ["leftSole", ...RIGHT];
  assert.deepEqual(one.beats.map(one.sites), [FEET, FEET, RIGHT, RIGHT, landed, landed, landed]);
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
  const tap = (by: "toes" | "sole") => {
    const taps = AutoMovieMotionStance.tap(
      by === "toes"
        ? { ...START, id: "taps", side: "right", with: "toes", count: 2, cycle: 0.4, still: 0.3, loads: 0.3, settles: 0.5, lifts: 0.038 }
        : { ...START, id: "taps", side: "right", with: "sole", count: 2, cycle: 0.4, rests: 0.15, still: 0.3, loads: 0.3, settles: 0.5, lifts: 0.19 },
    );
    const names = taps.statements.flatMap(({ type, id }) => (type === "instant" ? [id] : []));
    const [goes, comes] = ["goes", "comes"].map((id) => readSupports(findStatement(taps, `way/${id}`, "group"), "a"));
    const [foot, ...others] = findStatement(taps, "way/beats/way/pass", "cycle").members;
    assert.ok(goes && comes && foot && others.length === 0);
    // The seconds of a pass between which each part of the beating foot is down, out of all that it has.
    const downs = foot.statements.flatMap((one) => {
      if (one.type !== "relation") return [];
      const { from, to } = one.during;
      assert.ok(one.b.type === "offset" && one.b.from.type === "body" && from.type === "between" && to?.type === "between");
      return [[one.b.from.frame, ...[from, to].map(({ share }) => numberOf(share)), ...[from, to].map(({ of }) => numberOf(of))]];
    });
    return { names, seconds: names.map(secondsOf(taps)), goes, comes, downs };
  };
  const near = (seconds: readonly number[], wanted: readonly number[]): void => {
    assert.equal(seconds.length, wanted.length);
    for (const [index, second] of wanted.entries()) assertNear(seconds[index]!, second, `moment ${index}`);
  };
  const toes = tap("toes");
  assert.deepEqual(toes.names, ["begin", "still", "over", "up0", "tap0", "up1", "tap1", "home", "end"]);
  near(toes.seconds, [0, 0.3, 0.6, 0.8, 1, 1.2, 1.4, 1.9, 1.9]);
  assert.deepEqual(["still", "over"].map(toes.goes.sites), [FEET, [...LEFT, "rightHeel"]]);
  assert.deepEqual(toes.downs, []);
  assert.deepEqual(toes.comes.sites("begin"), ["rightToePads"]);
  const sole = tap("sole");
  assert.deepEqual(sole.names, ["begin", "still", "over", "up0", "tap0", "rested0", "up1", "tap1", "rested1", "home", "end"]);
  near(sole.seconds, [0, 0.3, 0.6, 0.8, 1, 1.15, 1.35, 1.55, 1.7, 2.2, 2.2]);
  assert.deepEqual(["still", "over"].map(sole.goes.sites), [FEET, LEFT]);
  assert.deepEqual(sole.downs, RIGHT.map((part) => [part, 0.4, 0.55, 0.55, 0.55]));
  assert.deepEqual(sole.comes.sites("begin"), RIGHT);
});
