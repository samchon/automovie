import type { AutoMovieBodySide, IAutoMovieNumberSum } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AutoMovieMotionExercise } from "./AutoMovieMotionExercise";

const START = { id: "set", from: STAGE_START, body: "a", side: "right", still: 0.3 } as const;
const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];

/** What a declared sum without any scale comes to. */
function totalOf(sum: IAutoMovieNumberSum): number {
  return sum.terms.reduce((total, { value }) => {
    assert.ok(typeof value === "number");
    return total + value;
  }, 0);
}

/** The beats and supports of an exercise that is one course. */
const supportsOf = (props: Parameters<typeof AutoMovieMotionExercise.exercise>[0]): readSupports.ISupports =>
  readSupports(findStatement(AutoMovieMotionExercise.exercise(props), "way/goes", "group"), "a");

describe("Exercises by their names", (): void => {
  test.each(SIDES)("in a lunge of the %s side that foot stays whole on the ground, and the other one is on its toes behind", (side): void => {
    const { beats, sites } = supportsOf({ ...START, kind: "reverseLunge", side });
    const low = [...[`${side}Heel`, `${side}ToePads`], `${otherOf(side)}ToePads`].sort();
    assert.ok(beats.includes("low1") && beats.includes("low2"));
    assert.deepEqual([sites("begin"), sites("low1"), sites("low2"), sites("end")], [FEET, low, low, FEET]);
  });

  test("a lunge that alternates changes the foot that stays", (): void => {
    const { sites } = supportsOf({ ...START, kind: "reverseLunge", alternates: true });
    const lowOf = (side: AutoMovieBodySide): readonly string[] => [`${side}Heel`, `${side}ToePads`, `${otherOf(side)}ToePads`].sort();
    assert.deepEqual([sites("low1"), sites("low2")], [lowOf("right"), lowOf("left")]);
  });

  test("uniform standing repetitions lower into a passage repeat cycle, and a stated time leaves the flat course", (): void => {
    const curl = AutoMovieMotionExercise.exercise({ ...START, kind: "curl", count: 3 });
    const cycle = findStatement(curl, "way/reps/way/pass", "cycle");
    assert.deepEqual(cycle.until, { type: "passes", count: 3 });
    // A curl rises for 1 s, stays for 0.2 s, goes back in 1.2 s and rests for 0.3 s. Its pass lies at those seconds out of 2.7 s.
    const places = new Set<number>();
    JSON.stringify(cycle, (_, part) => {
      if (part?.type === "between" && part.of !== undefined) places.add(totalOf(part.share) / totalOf(part.of));
      return part;
    });
    const expected = [1 / 2.7, 1.2 / 2.7, 2.4 / 2.7];
    assert.equal(places.size, expected.length);
    [...places].sort((a, b) => a - b).forEach((place, index) => assertNear(place, expected[index]!, `place ${index} of the pass`, 1e-12));
    assert.deepEqual(curl.statements.flatMap((one) => one.type === "instant" ? [one.id] : []), [
      "begin", "still", "ready", ...[1, 2, 3].flatMap((n) => ["effort", "held", "back", "rest"].map((name) => `${name}${n}`)), "stood", "end",
    ]);

    const { beats, delay } = supportsOf({ ...START, kind: "curl", seconds: { effort1: 1.5 } });
    assert.deepEqual(beats, ["begin", "still", "ready", ...[1, 2].flatMap((n) => ["effort", "held", "back", "rest"].map((name) => `${name}${n}`)), "stood", "end"]);
    assert.deepEqual([delay("effort1"), delay("effort2")], [1.5, 1]);
  });

  test("the heels come up in the effort of a calf raise and are down between two of them and after the last", (): void => {
    const { sites } = supportsOf({ ...START, kind: "calfRaise", count: 2 });
    const toes = ["leftToePads", "rightToePads"];
    // The first effort runs from `ready` to `effort1`, so the heels leave at its begin.
    assert.deepEqual(["still", "ready", "effort1", "back1", "effort2", "back2", "end"].map(sites), [FEET, toes, toes, FEET, toes, FEET, FEET]);
  });

  test("the digits close on a load, whose weight counts for the balance", (): void => {
    const ground = onPart("ground", "top");
    const loads = { hands: { right: "weight" }, arrives: 0.1, closes: 0.2 } as const;
    const way = findStatement(AutoMovieMotionExercise.exercise({ ...START, kind: "curl", ground, loads }), "way", "group");
    assert.deepEqual(way.statements.map(({ id }) => id), ["goes", "reps", "closes", "arms", "rightGrips"]);
    const balanced = findStatement(way, "goes/way", "group").statements.flatMap((one) =>
      one.type === "goal" && one.aim.type === "measure" && one.aim.measure.type === "support" ? [one.aim.measure] : []);
    assert.equal(balanced.length, 1);
    assert.deepEqual(balanced[0]!.bodies, ["a", "weight"]);
  });

  test("a plank bears on both palms and toes, and a seat at a wall on the lower back while it is held", (): void => {
    const plank = supportsOf({ ...START, kind: "plank" });
    assert.deepEqual(plank.sites("held"), ["leftPalm", "leftToePads", "rightPalm", "rightToePads"]);
    const { beats, sites } = supportsOf({ ...START, kind: "wallSit", on: { site: onPart("wall", "face") } });
    assert.deepEqual(beats.filter((beat) => sites(beat).includes("lowerBack")), ["seated"]);
    assert.ok(beats.indexOf("seated") < beats.indexOf("release") && beats.indexOf("release") < beats.indexOf("stood"));
  });
});
