import type { AutoMovieBodySide, IAutoMovieNumberSum, IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { borneAt } from "../../../internal/test/staging/borneAt";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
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

type IProps = Parameters<typeof AutoMovieMotionExercise.exercise>[0];

/** The beats and supports of an exercise that is gone through once. */
const supportsOf = (props: IProps): readSupports.ISupports =>
  readSupports(findStatement(AutoMovieMotionExercise.exercise(props), "way/goes", "group"), "a");

/** What bears the body from a moment of an exercise with repetitions on. */
const sitesOf = (props: IProps | IAutoMovieStagingGroup): ((moment: string) => readonly string[]) => {
  const act = "kind" in props ? AutoMovieMotionExercise.exercise(props) : props;
  return borneAt(act, "a", findStatement(act, "way", "group").statements.flatMap(({ id }) => (["goes", "reps", "closes"].includes(id) ? [`way/${id}`] : [])));
};

describe("Exercises by their names", (): void => {
  test.each(SIDES)("in a lunge of the %s side that foot stays whole on the ground, and the other one is on its toes behind", (side): void => {
    const sites = sitesOf({ ...START, kind: "reverseLunge", side });
    const low = [...[`${side}Heel`, `${side}ToePads`], `${otherOf(side)}ToePads`].sort();
    assert.deepEqual(["begin", "low1", "low2", "end"].map(sites), [FEET, low, low, FEET]);
    // The foot that steps is in the air as the hips are over the other one, and back at the end of a repetition.
    assert.deepEqual(["load1", "home1", "load2", "home2"].map(sites), [low, FEET, low, FEET].map((parts) => (parts === low ? low.filter((part) => part.startsWith(side)) : parts)));
  });

  test("a lunge that alternates changes the foot that stays, and both sides are one pass that comes again", (): void => {
    const lowOf = (side: AutoMovieBodySide): readonly string[] => [`${side}Heel`, `${side}ToePads`, `${otherOf(side)}ToePads`].sort();
    const [right, left] = [lowOf("right"), lowOf("left")];
    const props: IProps = { ...START, kind: "reverseLunge", alternates: true, count: 2 };
    const pairs = AutoMovieMotionExercise.exercise(props);
    const sites = sitesOf(pairs);
    assert.deepEqual([1, 2, 3, 4].map((n) => sites(`low${n}`)), [right, left, right, left]);
    assert.deepEqual(findStatement(pairs, "way/reps/way/pass", "cycle").until, { type: "passes", count: 2 });
    const odd = AutoMovieMotionExercise.exercise({ ...START, kind: "reverseLunge", order: ["right", "left", "right"] });
    assert.deepEqual(["low1", "low2", "low3", "end"].map(sitesOf(odd)), [right, left, right, FEET]);
    assert.deepEqual(findStatement(odd, "way/reps/way/pass", "cycle").until, { type: "passes", count: 1 });
    // Bilateral exercises cannot alternate sides; TypeScript rejects `alternates` on them.
    const rejectBilateral = (): AutoMovieMotionExercise.IOnGround => (
      // @ts-expect-error curl works both arms together and does not accept alternates
      { ...START, kind: "curl", alternates: true }
    );
    assert.equal(typeof rejectBilateral, "function");
  });

  test("the time that a body stands before an exercise may differ by the performer", (): void => {
    const still = { type: "table" as const, by: "skill", rows: [{ at: 0, value: 0.6 }, { at: 1, value: 0.2 }] };
    assert.deepEqual(supportsOf({ ...START, kind: "plank", still }).delay("still"), still);
  });

  test.each([3, 32, 64])("the clock of %i curls states each duration once, including a numbered exception", (count): void => {
    for (const changed of [false, true]) {
      const act = AutoMovieMotionExercise.exercise({
        ...START, kind: "curl", count, ...(changed ? { expanded: true, seconds: { effort1: 1.5 } } : {}),
      });
      const cycle = findStatement(act, "way/reps/way/pass", "cycle");
      const prefixes = new Map<number, IAutoMovieNumberSum>();
      const terms = new Set<IAutoMovieNumberSum.ITerm>();
      const periods = new Set<IAutoMovieNumberSum>();
      // Traverse each shared statement just once, without serializing all its repeated time fields.
      const seen = new Set<object>();
      JSON.stringify(cycle, (_, part) => {
        if (part?.type === "between" && part.of !== undefined) {
          const { share, of }: { share: IAutoMovieNumberSum; of: IAutoMovieNumberSum } = part;
          periods.add(of);
          const key = share.terms.length;
          if (prefixes.has(key)) assert.equal(prefixes.get(key), share);
          prefixes.set(key, share);
          for (const term of share.terms) terms.add(term);
          return undefined;
        }
        if (part !== null && typeof part === "object") {
          if (seen.has(part)) return undefined;
          seen.add(part);
        }
        return part;
      });
      const length: number = changed ? 4 * count : 4;
      assert.deepEqual(cycle.until, { type: "passes", count: changed ? 1 : count });
      assert.deepEqual([terms.size, prefixes.size, periods.size], [length, length, 1]);
      const period = [...periods][0]!;
      assert.equal(prefixes.get(length), period);
      assert.deepEqual(period.terms.map(({ value }) => value), Array.from({ length: length / 4 }, (_, i) =>
        [changed && i === 0 ? 1.5 : 1, 0.2, 1.2, 0.3]).flat());
      assert.equal(act.statements.filter(({ id }) => /^effort\d+$/.test(id)).length, count);
    }
  });

  test("only the named turn changes its time and a foreign beat creates no extra positions", (): void => {
    const props = { ...START, kind: "curl", count: 4 } as const;
    const common = AutoMovieMotionExercise.exercise({ ...props, seconds: { effort: 2, effort5: 7, missing2: 3, effort01: 4 } });
    assert.deepEqual(findStatement(common, "way/reps/way/pass", "cycle").until, { type: "passes", count: 4 });
    const changed = AutoMovieMotionExercise.exercise({ ...props, expanded: true, seconds: { effort: 2, effort2: 1.5, effort4: 1 } });
    assert.deepEqual(findStatement(changed, "way/reps/way/pass", "cycle").until, { type: "passes", count: 1 });
    const once = (seconds: NonNullable<IProps["seconds"]>) => AutoMovieMotionExercise.exercise({ ...props, count: 1, seconds });
    for (const [act, expected] of [[common, [2, 2, 2, 2]], [changed, [2, 1.5, 2, 1]], [once({ effort: 2 }), [2]], [once({ effort: 2, effort1: 1.5 }), [1.5]]] as const) {
      const at = secondsOf(act);
      for (const [i, duration] of expected.entries())
        assertNear(at(`effort${i + 1}`) - at(i === 0 ? "ready" : `rest${i}`), duration, `effort ${i + 1}`, 1e-9);
    }
  });

  test("both feet are in the air twice in each jumping jack and stay down from one to the next", (): void => {
    const sites = sitesOf({ ...START, kind: "jumpingJack", count: 2 });
    assert.deepEqual(["still", "dips1", "takeoffOut1", "flyOut1", "landOut1", "takeoffIn1", "landIn1", "top1", "dips2", "takeoffOut2", "landIn2", "top2", "end"].map(sites),
      [FEET, FEET, [], [], FEET, [], FEET, FEET, FEET, [], FEET, FEET, FEET]);
  });

  test("the shoulders are off the ground in each crunch, and the lower back stays", (): void => {
    const sites = sitesOf({ ...START, kind: "crunch" });
    const [up, down] = [["lowerBack", "seat"], ["headBack", "lowerBack", "seat", "upperBack"]];
    assert.deepEqual(["supine", "curl1", "lower1", "rest1", "held2", "lower2", "end"].map((moment) => sites(moment).filter((part) => !FEET.includes(part))), [up, up, down, up, up, down, down]);
  });

  test("equal repetitions are one pass that comes again, and one with a time of its own is written with the others", (): void => {
    const curl = AutoMovieMotionExercise.exercise({ ...START, kind: "curl", count: 3 });
    const cycle = findStatement(curl, "way/reps/way/pass", "cycle");
    assert.deepEqual(cycle.until, { type: "passes", count: 3 });
    // A curl rises for 1 s, stays for 0.2 s, goes back in 1.2 s and rests for 0.3 s. Its positions lie at those seconds out of 2.7 s, and the last one at the end.
    const places = new Set<number>();
    JSON.stringify(cycle, (_, part) => {
      if (part?.type === "between" && part.of !== undefined) places.add(totalOf(part.share) / totalOf(part.of));
      return part;
    });
    const expected = [1 / 2.7, 1.2 / 2.7, 2.4 / 2.7, 1];
    assert.equal(places.size, expected.length);
    [...places].sort((a, b) => a - b).forEach((place, index) => assertNear(place, expected[index]!, `place ${index} of the pass`, 1e-12));
    assert.deepEqual(curl.statements.flatMap((one) => one.type === "instant" ? [one.id] : []), [
      "begin", "still", "ready", ...[1, 2, 3].flatMap((n) => ["effort", "held", "back", "rest"].map((name) => `${name}${n}`)), "stood", "end",
    ]);

    const slower = secondsOf(AutoMovieMotionExercise.exercise({ ...START, kind: "curl", expanded: true, seconds: { effort1: 1.5 } }));
    // The rest of 0.3 s, and then the ways of 1.5 s and of 1 s.
    [["ready", "effort1", 1.5], ["back1", "rest1", 0.3], ["rest1", "effort2", 1]].forEach(([from, to, seconds]) =>
      assertNear(slower(to as string) - slower(from as string), seconds as number, `${from} to ${to}`, 1e-9));
    const each = secondsOf(AutoMovieMotionExercise.exercise({ ...START, kind: "curl", seconds: { effort: 1.5 } }));
    [["ready", "effort1"], ["rest1", "effort2"]].forEach(([from, to]) => assertNear(each(to!) - each(from!), 1.5, `${from} to ${to}`, 1e-9));
  });

  test("the heels come up in the effort of a calf raise and are down between two of them and after the last", (): void => {
    const sites = sitesOf({ ...START, kind: "calfRaise", count: 2 });
    const toes = ["leftToePads", "rightToePads"];
    // The first effort runs from `ready` to `effort1`, so the heels leave at its begin.
    assert.deepEqual(["still", "ready", "effort1", "back1", "effort2", "back2", "end"].map(sites), [FEET, toes, toes, FEET, toes, FEET, FEET]);
  });

  test("the digits close on a load, whose weight counts for the balance", (): void => {
    const ground = onPart("ground", "top");
    const loads = { hands: { right: "weight" }, arrives: 0.1, closes: 0.2, depth: 0.001, spread: 0.01 } as const;
    const way = findStatement(AutoMovieMotionExercise.exercise({ ...START, kind: "curl", ground, loads }), "way", "group");
    assert.deepEqual(way.statements.map(({ id }) => id), ["goes", "goesArms", "reps", "closes", "closesArms", "rightGrips"]);
    const balanced = findStatement(way, "goes/way", "group").statements.flatMap((one) =>
      one.type === "goal" && one.aim.type === "measure" && one.aim.measure.type === "support" ? [one.aim.measure] : []);
    assert.equal(balanced.length, 1);
    assert.deepEqual(balanced[0]!.bodies, ["a", "weight"]);
    // The grip is as near and as deep as the author says.
    const closing = findStatement(way, "rightGrips/way", "group").statements;
    assert.deepEqual(closing.flatMap((one) => one.type === "meeting" && one.law?.type === "solid" ? [one.law.depth] : []), [0.001]);
    const near = closing.flatMap((one) => one.type === "goal" && one.id.startsWith("closes") && one.aim.type === "measure" ? [one.aim.tolerance] : []);
    assert.deepEqual(near, Array.from({ length: 10 }, () => 0.01));
  });

  test("a plank bears on both palms and toes, and a seat at a wall on the lower back while it is held", (): void => {
    const plank = supportsOf({ ...START, kind: "plank" });
    assert.deepEqual(plank.sites("held"), ["leftPalm", "leftToePads", "rightPalm", "rightToePads"]);
    const { beats, sites } = supportsOf({ ...START, kind: "wallSit", on: { site: onPart("wall", "face") } });
    assert.deepEqual(beats.filter((beat) => sites(beat).includes("lowerBack")), ["seated"]);
    assert.ok(beats.indexOf("seated") < beats.indexOf("release") && beats.indexOf("release") < beats.indexOf("stood"));
  });
});
