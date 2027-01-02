import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieNumberSum, IAutoMovieStagingGroup, IAutoMovieStagingNumber } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, expectTypeOf, test } from "vitest";

import { FLOOR_EXERCISES } from "../../../internal/exercise/FLOOR_EXERCISES";
import { LEG_EXERCISES } from "../../../internal/exercise/LEG_EXERCISES";
import { ONE_LEG_EXERCISES } from "../../../internal/exercise/ONE_LEG_EXERCISES";
import { STANDING_EXERCISES } from "../../../internal/exercise/STANDING_EXERCISES";
import { THING_EXERCISES } from "../../../internal/exercise/THING_EXERCISES";
import { onPart } from "../../../internal/statement/onPart";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { borneAt } from "../../../internal/test/staging/borneAt";
import { compileActs } from "../../../internal/test/staging/compileActs";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { listedExclusions } from "../../../internal/test/staging/listedExclusions";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { traceLegLimit } from "../../../internal/test/staging/traceLegLimit";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { underFeet } from "../../../internal/whole-body/underFeet";
import { AutoMovieMotionExercise } from "./AutoMovieMotionExercise";

useStageCompiler();

const START = { id: "set", from: STAGE_START, body: "a", ground: underFeet("a", STAGE_START), side: "right", still: 0.3 } as const;
const AGAIN = { ...START, overlap: 0.2 } as const;
const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];

/** What a declared sum without any scale comes to. */
function totalOf(sum: IAutoMovieNumberSum<IAutoMovieStagingNumber>): number {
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
  test.each([8, 16])("each of %i walking lunges releases only the next moving foot", (count) => {
    for (const side of SIDES) for (const kind of ["walkingLunge", "unbrokenWalkingLunge"] as const) {
      const { sites } = supportsOf({ ...START, kind, side, count });
      for (let i = 1; i <= count; ++i) {
        const lead = i % 2 ? side : otherOf(side);
        const standing = [lead + "Heel", lead + "ToePads"];
        assert.deepEqual(sites(`out${i}`), [otherOf(lead) + "ToePads"]);
        assert.deepEqual(sites(`apart${i}`), [...standing, otherOf(lead) + "ToePads"].sort());
        assert.deepEqual(sites(`high${i}`), standing);
        assert.deepEqual(sites(`home${i}`), kind === "walkingLunge" || i === count ? FEET : standing);
      }
      assert.deepEqual(sites("end"), FEET);
    }
  });
  test.each([8, 16])("Declare the first return used by a floor exercise that lifts at the start, %i passes", (count) => {
    for (const side of SIDES) {
      const act = AutoMovieMotionExercise.exercise({ ...AGAIN, kind: "birdDog", side, count });
      const knees = findStatement(act, "way/goes/way", "group").statements.flatMap((row) =>
        row.type === "relation" && row.b.type === "offset" && row.b.from.type === "body" && row.b.from.frame?.endsWith("Knee")
          ? [{ part: row.b.from.frame, hold: row.hold, except: row.except }] : []);
      assert.equal(knees.length, 2);
      const trailing = knees.find(({ part }) => part === `${otherOf(side)}Knee`);
      const mark = { type: "kept", at: { type: "instant", id: `@Exercise/reps/way/${side}Back1x0` } };
      assert.deepEqual(trailing?.hold?.x, mark);
      assert.deepEqual(trailing?.hold?.z, mark);
      // The one lift of a pass is stated once, however often the pass comes.
      assert.deepEqual(trailing?.except?.map(({ every }) => every), ["@Exercise/reps/way/pass"]);
      assert.equal(listedExclusions(act, trailing!.except!).length, count);
    }
  });

  test.each(SIDES)("in a lunge of the %s side that foot stays whole on the ground, and the other one is on its toes behind", (side): void => {
    const sites = sitesOf({ ...AGAIN, kind: "reverseLunge", side, count: 2 });
    const low = [...[`${side}Heel`, `${side}ToePads`], `${otherOf(side)}ToePads`].sort();
    assert.deepEqual(["begin", "low1", "low2", "end"].map(sites), [FEET, low, low, FEET]);
    // The foot that steps is in the air as the hips are over the other one, and back at the end of a repetition.
    assert.deepEqual(["load1", "home1", "load2", "home2"].map(sites), [low, FEET, low, FEET].map((parts) => (parts === low ? low.filter((part) => part.startsWith(side)) : parts)));
  });

  test("a lunge that alternates changes the foot that stays, and both sides are one pass that comes again", (): void => {
    const lowOf = (side: AutoMovieBodySide): readonly string[] => [`${side}Heel`, `${side}ToePads`, `${otherOf(side)}ToePads`].sort();
    const [right, left] = [lowOf("right"), lowOf("left")];
    const props: IProps = { ...AGAIN, kind: "reverseLunge", alternates: true, count: 2 };
    const pairs = AutoMovieMotionExercise.exercise(props);
    const sites = sitesOf(pairs);
    assert.deepEqual([1, 2, 3, 4].map((n) => sites(`low${n}`)), [right, left, right, left]);
    assert.deepEqual(findStatement(pairs, "way/reps/way/pass", "cycle").until, { type: "passes", count: 2 });
    const odd = AutoMovieMotionExercise.exercise({ ...AGAIN, kind: "reverseLunge", order: ["right", "left", "right"] });
    assert.deepEqual(["low1", "low2", "low3", "end"].map(sitesOf(odd)), [right, left, right, FEET]);
    assert.deepEqual(findStatement(odd, "way/reps/way/pass", "cycle").until, { type: "passes", count: 1 });
    // Bilateral exercises cannot alternate sides; TypeScript rejects `alternates` on them.
    const rejectBilateral = (): AutoMovieMotionExercise.IOnGround => (
      // @ts-expect-error curl works both arms together and does not accept alternates
      { ...AGAIN, kind: "curl", count: 2, alternates: true }
    );
    assert.equal(typeof rejectBilateral, "function");
  });

  test("the author says on what ground an exercise is done, how often it comes again and how smoothly", (): void => {
    type IOnGround = AutoMovieMotionExercise.IOnGround;
    type IOnce = typeof START & { readonly kind: "curl" };
    expectTypeOf<IOnce & { count: 2; overlap: 0.2 }>().toExtend<IOnGround>();
    expectTypeOf<IOnce & { order: readonly ["left"]; overlap: 0.2 }>().toExtend<IOnGround>();
    expectTypeOf<Omit<IOnce, "ground"> & { count: 2; overlap: 0.2 }>().not.toExtend<IOnGround>();
    expectTypeOf<IOnce & { overlap: 0.2 }>().not.toExtend<IOnGround>();
    expectTypeOf<IOnce & { count: 2 }>().not.toExtend<IOnGround>();
    expectTypeOf<IOnce & { count: 2; order: readonly ["left"]; overlap: 0.2 }>().not.toExtend<IOnGround>();
    // What is held comes once, and what walks on has no pose to come back to.
    expectTypeOf<typeof START & { kind: "plank" }>().toExtend<IOnGround>();
    expectTypeOf<typeof START & { kind: "plank"; count: 2 }>().not.toExtend<IOnGround>();
    expectTypeOf<typeof START & { kind: "walkingLunge"; count: 2 }>().toExtend<IOnGround>();
    expectTypeOf<typeof START & { kind: "walkingLunge" }>().not.toExtend<IOnGround>();
    for (const overlap of [0, 0.35])
      for (const kind of ["curl", "kettlebellSwing"] as const) {
        const { members, until } = findStatement(AutoMovieMotionExercise.exercise({ ...START, kind, count: 2, overlap }), "way/reps/way/pass", "cycle");
        assert.deepEqual(until, { type: "passes", count: 2 });
        const overlaps = new Set(members.flatMap(({ statements }) => statements.flatMap((one) =>
          one.type === "goal" && one.approach && "overlap" in one.approach ? [one.approach.overlap] : [])));
        assert.deepEqual([...overlaps], [overlap], kind);
      }
  });

  test("every exercise that repeats carries the overlap of its author, and one without it names no repetitions of its own", (): void => {
    const walks = ["walkingLunge", "unbrokenWalkingLunge"];
    const once = ["plank", "sidePlank", "forearmPlank", "hollowHold", "mountainPose", "quietStand", "sunSalutation", "wallSit"];
    const things = Object.keys(THING_EXERCISES);
    const kinds = [...Object.keys({ ...STANDING_EXERCISES, ...LEG_EXERCISES, ...ONE_LEG_EXERCISES, ...FLOOR_EXERCISES }), ...things];
    const repsOf = (kind: string, more: object) => {
      const act = AutoMovieMotionExercise.exercise({ ...START, kind, ...(things.includes(kind) ? { on: { site: onPart("thing", "face") } } : {}), ...more } as IProps);
      const way = findStatement(act, "way", "group");
      return { act, reps: way.statements.find(({ id }) => id === "reps") };
    };
    for (const kind of kinds) {
      const repeats = !walks.includes(kind) && !once.includes(kind);
      const { reps } = repsOf(kind, repeats ? { count: 2, overlap: 0.35 } : walks.includes(kind) ? { count: 2 } : {});
      assert.equal(reps !== undefined, repeats, kind);
      if (!repeats) continue;
      assert.ok(reps?.type === "group", kind);
      const { members } = findStatement(reps, "way/pass", "cycle");
      const overlaps = members.flatMap(({ statements }) => statements.flatMap((one) =>
        one.type === "goal" && one.approach && "overlap" in one.approach ? [one.approach.overlap] : []));
      assert.deepEqual([...new Set(overlaps)], [0.35], kind);
    }
    // The types refuse it. Whoever goes round them gets an end that nothing brings, and no overlap of our own.
    const missing = repsOf("curl", { count: 2 });
    assert.equal(missing.reps, undefined);
    const begin = findStatement(missing.act, "way/closes/begin", "instant");
    assert.deepEqual(begin.bounds?.[0]?.after, { type: "instant", id: "@Exercise/reps/end" });
    assert.doesNotMatch(JSON.stringify(missing.act), /"overlap"/);
  });

  test("the time that a body stands before an exercise may differ by the performer", (): void => {
    const still = { type: "table" as const, by: "skill", rows: [{ at: 0, value: 0.6 }, { at: 1, value: 0.2 }] };
    assert.deepEqual(supportsOf({ ...START, kind: "plank", still }).delay("still"), still);
  });

  test.each([8, 16, 32])("the clock of %i expanded curls carries no repeated position prefixes", (count): void => {
    const act = AutoMovieMotionExercise.exercise({ ...AGAIN, kind: "curl", count, expanded: true, seconds: { effort1: 1.5 } });
    const cycle = findStatement(act, "way/reps/way/pass", "cycle");
    let repeated = 0;
    // Count every time field that the reader visits, even when two fields share the same object.
    JSON.stringify(cycle.members, (_, value) => {
      if (value?.type === "instant" || value?.type === "edge") repeated += value.offset?.terms?.length ?? 0;
      if (value?.type !== "between") return value;
      repeated += (value.share?.terms?.length ?? 0) + (value.of?.terms?.length ?? 0);
      return undefined;
    });
    assert.equal(repeated, 0);
    assert.equal(cycle.period.least, cycle.period.most);
    const read = secondsOf(act);
    assertNear(read(`rest${count}`) - read("ready"), count * 2.7 + 0.5, "last pass end", 1e-9);
  });

  test.each([8, 16])("unnumbered exercise cycles preserve all %i repetitions and lift intervals", (count) => {
    for (const kind of ["curl", "calfRaise"] as const) {
      const numbered = AutoMovieMotionExercise.exercise({ ...AGAIN, kind, count });
      const compact = AutoMovieMotionExercise.exercise({ ...AGAIN, kind, count, numbered: false });
      assert.deepEqual(findStatement(compact, "way/reps/way", "group").statements.map(({ id }) => id), ["pass"]);
      assert.equal(compact.statements.some(({ id }) => /^effort\d+$/.test(id)), false);
      assertNear(secondsOf(compact)("end"), secondsOf(numbered)("end"), "duration");
      const exceptions = (act: IAutoMovieStagingGroup) => {
        const second = secondsOf(act, "way/goes/way");
        return findStatement(act, "way/goes/way", "group").statements.flatMap((one) =>
          one.type === "relation" ? listedExclusions(act, one.except ?? []).map((span) =>
            [second(span.from), second(span.to ?? assert.fail("missing return"))]) : []);
      };
      const lifts = exceptions(compact);
      if (kind === "calfRaise") assert.ok(lifts.length >= count);
      assert.deepEqual(lifts, exceptions(numbered));
    }
  });

  test.each([3, 32, 64])("the clock of %i curls states each duration once, including a numbered exception", (count): void => {
    for (const changed of [false, true]) {
      const act = AutoMovieMotionExercise.exercise({
        ...AGAIN, kind: "curl", count, ...(changed ? { expanded: true, seconds: { effort1: 1.5 } } : {}),
      });
      const cycle = findStatement(act, "way/reps/way/pass", "cycle");
      const length: number = changed ? 4 * count : 4;
      assert.deepEqual(cycle.until, { type: "passes", count: changed ? 1 : count });
      const period = cycle.period.least;
      assert.equal(period, cycle.period.most);
      assert.ok(typeof period === "object" && period.type === "sum");
      assert.equal(new Set(period.terms).size, length);
      // Every position has one arrival. Its goals share that name, and the last one uses the pass edge.
      const names = ["effort", "held", "back", "rest"];
      const positions = cycle.members[0]!.statements.filter((statement) =>
        statement.type === "instant" && /^(effort|held|back|rest)\d+x$/.test(statement.id));
      assert.equal(positions.length, length);
      for (const [index, position] of positions.entries()) {
        assert.equal(position.type, "instant");
        assert.equal(position.id, names[index % 4]! + (Math.floor(index / 4) + 1) + "x");
        const arrival = position.bounds?.[0]?.after;
        if (index === length - 1) {
          assert.ok(arrival?.type === "edge" && arrival.side === "end");
          assert.equal(arrival.statement, "@Passage/pass");
        } else {
          if (index === 0) assert.ok(arrival?.type === "edge" && arrival.side === "begin");
          else assert.ok(arrival?.type === "instant" && arrival.id === "@Passage/" + positions[index - 1]!.id);
          assert.equal(arrival.offset, period.terms[index]!.value);
        }
      }
      assert.deepEqual(period.terms.map(({ value }) => value), Array.from({ length: length / 4 }, (_, i) =>
        [changed && i === 0 ? 1.5 : 1, 0.2, 1.2, 0.3]).flat());
      assert.equal(act.statements.filter(({ id }) => /^effort\d+$/.test(id)).length, count);
    }
  });

  test.each([8, 16])("a misspelt exercise position stays visible beside %i numbered timings", (count) => {
    const body = placeAthlete("a", "f-average", "grip");
    for (const missing of [false, true, false]) {
      let reads = 0;
      const seconds: Record<string, number> = { effort: 2 };
      for (let i = 1; i <= count; ++i)
        Object.defineProperty(seconds, `effort${i}`, { enumerable: true, get() { ++reads; return i / 16; } });
      if (missing) seconds.lowr = 0.75;
      const act = AutoMovieMotionExercise.exercise({ ...AGAIN, kind: "curl", expanded: true, count, seconds });
      assert.equal(reads, count);
      const when = secondsOf(act);
      for (let i = 1; i <= count; ++i)
        assertNear(when(`effort${i}`) - when(i === 1 ? "ready" : `rest${i - 1}`), i / 16, `effort${i}`, 1e-9);
      // Check the actual addresses, independently of whether the exercise publishes its beats.
      const aliases = findStatement(act, "seconds", "group");
      const targets = new Set(aliases.statements.map(({ id }) => id));
      const requests = act.statements.flatMap((statement) =>
        statement.type === "instant" && statement.id.startsWith("timing") ? [statement] : []);
      const names = Object.keys(seconds);
      assert.deepEqual(requests.map((one) => one.bounds?.[0]?.after),
        names.map((name) => ({ type: "instant", id: "@Exercise/seconds/" + name })));
      const unbound = requests.filter((_, i) => !targets.has(names[i]!));
      assert.equal(unbound.length, missing ? 1 : 0);
      for (let i = 1; i <= count; ++i)
        assert.equal(when("seconds/effort" + i), when("effort" + i));
      if (missing) {
        const result = compileActs({ bodies: [body], statements: [act] });
        assert.ok(!result.success);
        assert.ok(result.errors.some(({ reason, path }) => (reason + path).includes("lowr")), JSON.stringify(result.errors));
      }
    }
  });

  test.each([8, 16])("public moments of %i compact curls cannot swallow unused timing overrides", (count) => {
    const seconds = { effort2: 1.5, still: 2, end: 3, lowr: 0.75 };
    const set = AutoMovieMotionExercise.exercise({ ...AGAIN, kind: "curl", count, seconds });
    const cycle = findStatement(set, "way/reps/way/pass", "cycle");
    assert.deepEqual(cycle.until, { type: "passes", count });
    const time = secondsOf(set);
    assertNear(time("effort2") - time("rest1"), 1, "unmodified compact effort", 1e-9);
    const result = compileActs({ bodies: [placeAthlete("a", "f-average", "grip")], statements: [set] });
    assert.ok(!result.success);
    for (const name of Object.keys(seconds)) {
      const target = "seconds/" + name;
      assert.ok(result.errors.some(({ reason, path }) => (reason + path).includes(target)), JSON.stringify(result.errors));
    }
    for (const explicit of [
      { count, expanded: true }, { order: ["left", "right"] as const }, { count: 1 },
    ]) {
      const first = explicit.count === 1;
      const name = first ? "effort1" : "effort2";
      const act = AutoMovieMotionExercise.exercise({ ...AGAIN, kind: "curl", ...explicit, seconds: { [name]: 1.5 } });
      assert.equal(act.statements.some(({ type }) => type === "condition"), false);
      const read = secondsOf(act);
      assertNear(read(name) - read(first ? "ready" : "rest1"), 1.5, name, 1e-9);
      assert.equal(read("timing0"), read(name));
      const privateClock = secondsOf(AutoMovieMotionExercise.exercise({
        ...AGAIN, kind: "curl", ...explicit, numbered: false, seconds: { [name]: 1.5 },
      }));
      assert.equal(privateClock("timing0"), read(name));
    }
  });

  test("only the named turn changes its time and a foreign beat creates no extra positions", (): void => {
    const props = { ...AGAIN, kind: "curl", count: 4 } as const;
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

  test.each(SIDES)("a skip with the %s knee up lands on the opposite toes before the heel", (side) => {
    const act = AutoMovieMotionExercise.exercise({ ...AGAIN, kind: "skip", order: [side] });
    const sites = sitesOf(act);
    const at = secondsOf(act);
    const toes = otherOf(side) + "ToePads";
    const holdOf = (group: IAutoMovieStagingGroup, part: string) => {
      const contacts = findStatement(group, "way/goes/way", "group").statements.flatMap((row) =>
        row.type === "relation" && row.b.type === "offset" && row.b.from.type === "body" && row.b.from.frame === part
          ? [row.hold] : []);
      assert.equal(contacts.length, 1, part);
      assert.ok(contacts[0], part);
      return contacts[0];
    };
    const jack = AutoMovieMotionExercise.exercise({ ...AGAIN, kind: "jumpingJack", count: 1 });
    const heel = otherOf(side) + "Heel";
    assert.deepEqual(holdOf(act, heel), holdOf(jack, heel));
    const standing = holdOf(jack, toes);
    assert.equal(standing.turnY?.type, "bounded");
    assert.equal(standing.turnZ?.type, "bounded");
    const zero = { type: "held", value: 0 };
    const { turnX, ...fixed } = holdOf(act, toes);
    assert.deepEqual(turnX, standing.turnX);
    assert.deepEqual(fixed, { x: zero, y: zero, z: zero, turnY: zero, turnZ: zero });
    assert.ok(turnX?.type === "bounded");
    assert.equal(numberOf(turnX.least), -10);
    assert.equal(numberOf(turnX.most), 10);
    const beats = ["loaded1", "takeoff1", "apex1", "landed1", "absorbed1"];
    assert.deepEqual(beats.map(sites), [[toes], [], [], [toes], [otherOf(side) + "Heel", toes]]);
    for (const [i, second] of [0.55, 0.68, 0.775, 0.87, 1].entries())
      assertNear(at(beats[i]!), second, beats[i]!, 1e-9);
  });

  test("both feet are in the air twice in each jumping jack and stay down from one to the next", (): void => {
    const sites = sitesOf({ ...AGAIN, kind: "jumpingJack", count: 2 });
    assert.deepEqual(["still", "dips1", "takeoffOut1", "flyOut1", "landOut1", "takeoffIn1", "landIn1", "top1", "dips2", "takeoffOut2", "landIn2", "top2", "end"].map(sites),
      [FEET, FEET, [], [], FEET, [], FEET, FEET, FEET, [], FEET, FEET, FEET]);
  });

  test("the shoulders are off the ground in each crunch, and the lower back stays", (): void => {
    const sites = sitesOf({ ...AGAIN, kind: "crunch", count: 2 });
    const [up, down] = [["lowerBack", "seat"], ["headBack", "lowerBack", "seat", "upperBack"]];
    assert.deepEqual(["supine", "curl1", "lower1", "rest1", "held2", "lower2", "end"].map((moment) => sites(moment).filter((part) => !FEET.includes(part))), [up, up, down, up, up, down, down]);
  });

  test("equal repetitions are one pass that comes again, and one with a time of its own is written with the others", (): void => {
    const curl = AutoMovieMotionExercise.exercise({ ...AGAIN, kind: "curl", count: 3 });
    const cycle = findStatement(curl, "way/reps/way/pass", "cycle");
    assert.deepEqual(cycle.until, { type: "passes", count: 3 });
    // A curl rises for 1 s, stays for 0.2 s, goes back in 1.2 s and rests for 0.3 s. Its positions lie at those seconds out of 2.7 s, and the last one at the end.
    const read = secondsOf(curl);
    const period = cycle.period.most;
    assert.ok(typeof period === "object" && period.type === "sum");
    const places = new Set(["effort1", "held1", "back1", "rest1"].map((id) => (read(id) - read("ready")) / totalOf(period)));
    const expected = [1 / 2.7, 1.2 / 2.7, 2.4 / 2.7, 1];
    assert.equal(places.size, expected.length);
    [...places].sort((a, b) => a - b).forEach((place, index) => assertNear(place, expected[index]!, `place ${index} of the pass`, 1e-12));
    assert.deepEqual(curl.statements.flatMap((one) => one.type === "instant" ? [one.id] : []), [
      "begin", "still", "ready", ...[1, 2, 3].flatMap((n) => ["effort", "held", "back", "rest"].map((name) => `${name}${n}`)), "stood", "end",
    ]);

    const slower = secondsOf(AutoMovieMotionExercise.exercise({ ...AGAIN, kind: "curl", count: 2, expanded: true, seconds: { effort1: 1.5 } }));
    // The rest of 0.3 s, and then the ways of 1.5 s and of 1 s.
    [["ready", "effort1", 1.5], ["back1", "rest1", 0.3], ["rest1", "effort2", 1]].forEach(([from, to, seconds]) =>
      assertNear(slower(to as string) - slower(from as string), seconds as number, `${from} to ${to}`, 1e-9));
    const each = secondsOf(AutoMovieMotionExercise.exercise({ ...AGAIN, kind: "curl", count: 2, seconds: { effort: 1.5 } }));
    [["ready", "effort1"], ["rest1", "effort2"]].forEach(([from, to]) => assertNear(each(to!) - each(from!), 1.5, `${from} to ${to}`, 1e-9));
  });

  test("the heels come up in the effort of a calf raise and are down between two of them and after the last", (): void => {
    const act = AutoMovieMotionExercise.exercise({ ...AGAIN, kind: "calfRaise", count: 2 });
    const sites = sitesOf(act);
    const toes = ["leftToePads", "rightToePads"];
    // The first effort runs from `ready` to `effort1`, so the heels leave at its begin.
    assert.deepEqual(["still", "ready", "effort1", "back1", "effort2", "back2", "end"].map(sites), [FEET, toes, toes, FEET, toes, FEET, FEET]);
    // Resting parts declare one relation each with `except` exclusions rather than splitting into cycle contacts.
    const cycleRelations = findStatement(act, "way/reps/way/pass", "cycle").members.flatMap(({ statements }) => statements.filter((s) => s.type === "relation"));
    assert.equal(cycleRelations.length, 0);
    const goesRelations = findStatement(act, "way/goes/way", "group").statements.filter((s) => s.type === "relation");
    assert.equal(goesRelations.length, 4);
    const heelRelations = goesRelations.filter((s) => s.type === "relation" && s.except !== undefined);
    assert.equal(heelRelations.length, 2);
    for (const heel of heelRelations) {
      assert.ok(heel.type === "relation");
      assert.deepEqual(heel.except?.map(({ every }) => every), ["@Exercise/reps/way/pass"]);
      assert.equal(listedExclusions(act, heel.except!).length, 2);
    }
    // Changing one beat time shifts the exclusion moments and keeps contacts on both sides of each pass.
    const varied = AutoMovieMotionExercise.exercise({ ...AGAIN, kind: "calfRaise", count: 2, expanded: true, seconds: { effort1: 1.5 } });
    const atVaried = secondsOf(varied);
    assertNear(atVaried("effort1") - atVaried("ready"), 1.5, "changed first effort", 1e-9);
    assert.deepEqual(["still", "ready", "effort1", "back1", "effort2", "back2", "end"].map(sitesOf(varied)), [FEET, toes, toes, FEET, toes, FEET, FEET]);
  });

  test("an unloaded curl keeps only its performer and an empty timing map adds no clock", () => {
    const props = { ...AGAIN, kind: "curl", count: 2 } as const;
    const plain = AutoMovieMotionExercise.exercise(props);
    const changed = AutoMovieMotionExercise.exercise({ ...props, seconds: { effort: 2 } });
    assert.equal(findStatement(changed, "seconds", "group").statements.some(({ id }) => id === "effort"), true);
    assert.deepEqual(AutoMovieMotionExercise.exercise({ ...props, seconds: {} }), plain);
    assert.equal(plain.statements.some(({ id }) => id === "seconds"), false);
    const way = findStatement(plain, "way", "group");
    assert.deepEqual(way.statements.filter(({ id }) => id.endsWith("Grips")), []);
    const supports = findStatement(way, "goes/way", "group").statements.flatMap((one) =>
      one.type === "goal" && one.aim.type === "measure" && one.aim.measure.type === "support" ? [one.aim.measure.bodies] : []);
    assert.deepEqual(supports, [["a"]]);
  });

  test("a shared bar counts once for balance while each hand keeps its own contacts", () => {
    const arrives = { type: "drawn", law: "even", mean: 0.2, deviation: 0.01, per: "occurrence", key: "grip" } as const;
    const closes = { ...arrives };
    for (const [right, expected] of [["bar", ["a", "bar"]], ["weight", ["a", "bar", "weight"]]] as const) {
      const loads = { hands: { left: "bar", right }, arrives, closes, depth: 0.001, spread: 0.01 };
      const set = AutoMovieMotionExercise.exercise({ ...AGAIN, kind: "curl", count: 2, loads });
      const way = findStatement(set, "way", "group");
      const supports = findStatement(way, "goes/way", "group").statements.flatMap((one) =>
        one.type === "goal" && one.aim.type === "measure" && one.aim.measure.type === "support" ? [one.aim.measure.bodies] : []);
      assert.deepEqual(supports, [expected]);
      assert.deepEqual(way.statements.filter(({ id }) => id.endsWith("Grips")).map(({ id }) => id), ["leftGrips", "rightGrips"]);
      for (const [side, target] of [["left", "bar"], ["right", right]] as const) {
        const hand = findStatement(way, side + "Grips", "group");
        const meet = findStatement(hand, "way/solid", "meeting");
        assert.deepEqual(meet.b.bodies, [target]);
        assert.equal(meet.a.only?.length, 10);
        assert.ok(meet.a.only?.every(({ body, part }) => body === "a" && part.startsWith(side)));
        assert.equal(findStatement(hand, "open", "instant").bounds?.[0]?.prefers, arrives);
        assert.equal(findStatement(hand, "closed", "instant").bounds?.[0]?.prefers, closes);
      }
    }
  });

  test("the digits close on a load, whose weight counts for the balance", (): void => {
    const ground = onPart("ground", "top");
    const loads = { hands: { right: "weight" }, arrives: 0.1, closes: 0.2, depth: 0.001, spread: 0.01 } as const;
    const way = findStatement(AutoMovieMotionExercise.exercise({ ...AGAIN, kind: "curl", count: 2, ground, loads }), "way", "group");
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
    const supports = ["leftPalm", "leftToePads", "rightPalm", "rightToePads"];
    assert.deepEqual(plank.sites("plank"), supports);
    assert.deepEqual(plank.sites("held"), supports);
    assert.equal(plank.delay("held"), 2);
    const { beats, sites, delay } = supportsOf({ ...START, kind: "wallSit", on: { site: onPart("wall", "face") } });
    assert.deepEqual(beats.filter((beat) => sites(beat).includes("lowerBack")), ["seated"]);
    assert.deepEqual(beats.filter((beat) => sites(beat).includes("upperBack")), ["seated"]);
    assert.deepEqual(sites("seated"), ["leftHeel", "leftToePads", "lowerBack", "rightHeel", "rightToePads", "upperBack"]);
    assert.deepEqual(sites("release"), FEET);
    assert.equal(delay("release"), 2);
    assert.ok(beats.indexOf("seated") < beats.indexOf("release") && beats.indexOf("release") < beats.indexOf("stood"));
  });

  const intervalsOf = (played: IPlayedActs, part: string) => {
    // A motion lists its relations in no order of time.
    return played.motion.relations
      .filter(({ b }) =>
        b.type === "fixed" && b.body >= 0 && b.site >= 0 &&
        played.motion.bodies[b.body]?.rig.sites[b.site]?.id === part,
      )
      .map(({ interval: { start, end } }) => [start, end] as const)
      .sort((one, other) => one[0] - other[0]);
  };

  const relationIntervals = (
    props: AutoMovieMotionExercise.IOnGround,
    part: string,
  ) => {
    const { played, errors } = drawActs({
      // Skips bend the fingers and jumping jacks open them. The floor rig omits every digit.
      bodies: [placeAthlete("a", "f-average", props.kind === "calfRaise" ? "floor" : "grip")],
      statements: [AutoMovieMotionExercise.exercise(props)],
    });
    return { played, intervals: intervalsOf(played, part), errors };
  };

  test("compiled calf raises preserve entry and exit holds and a changed beat", (): void => {
    // Calf raise with changed first effort: heel contact stays before ready, between back1 and rest1, and after back2.
    const calf = relationIntervals({ ...AGAIN, kind: "calfRaise", count: 2, expanded: true, seconds: { effort1: 1.5 } }, "rightHeel");
    assertNear(calf.played.second("set/effort1") - calf.played.second("set/ready"), 1.5, "changed effort1", 1e-6);
    assert.equal(calf.intervals.length, 3);
    assertNear(calf.intervals[0]![0], 0, "calf entry start", 1e-6);
    assertNear(calf.intervals[0]![1], calf.played.second("set/ready"), "calf entry end", 1e-6);
    assertNear(calf.intervals[1]![0], calf.played.second("set/back1"), "calf mid start", 1e-6);
    assertNear(calf.intervals[1]![1], calf.played.second("set/rest1"), "calf mid end", 1e-6);
    assertNear(calf.intervals[2]![0], calf.played.second("set/back2"), "calf exit start", 1e-6);
    assert.ok(calf.intervals[2]![1] >= calf.played.second("set/end") - 1e-6);
    assert.deepEqual(calf.errors, []);
  });

  test("compiled jumping jacks preserve both lifts in each pass", (): void => {
    const jack = relationIntervals({ ...AGAIN, kind: "jumpingJack", count: 2 }, "rightToePads");
    assert.equal(jack.intervals.length, 5);
    assertNear(jack.intervals[0]![1], jack.played.second("set/takeoffOut1"), "jack first takeoff", 1e-6);
    assertNear(jack.intervals[1]![0], jack.played.second("set/landOut1"), "jack first landOut", 1e-6);
    assertNear(jack.intervals[1]![1], jack.played.second("set/takeoffIn1"), "jack first takeoffIn", 1e-6);
    assertNear(jack.intervals[2]![0], jack.played.second("set/landIn1"), "jack between passes start", 1e-6);
    assertNear(jack.intervals[2]![1], jack.played.second("set/takeoffOut2"), "jack between passes end", 1e-6);
    assertNear(jack.intervals[3]![0], jack.played.second("set/landOut2"), "second pass lands out", 1e-6);
    assertNear(jack.intervals[3]![1], jack.played.second("set/takeoffIn2"), "second pass jumps in", 1e-6);
    assertNear(jack.intervals[4]![0], jack.played.second("set/landIn2"), "second pass lands in", 1e-6);
    assert.deepEqual(jack.errors, []);
  });

  test.each(SIDES)("a compiled %s-lead skip brings back the supporting heel and keeps its supporting edge on the ground", (lead): void => {
    const support = otherOf(lead);
    const heel = `${support}Heel`;
    const toes = `${support}ToePads`;
    const skip = relationIntervals({ ...AGAIN, kind: "skip", order: [lead] }, heel);
    const played = skip.played;
    const beat = (name: string) => played.second("set/" + name);
    assert.equal(skip.intervals.length, 2);
    assertNear(skip.intervals[0]![1], beat("loaded1"), "skip heel leaves at loaded1", 1e-6);
    assertNear(skip.intervals[1]![0], beat("absorbed1"), "skip heel returns at absorbed1", 1e-6);
    const toeIntervals = intervalsOf(played, toes);
    assert.equal(toeIntervals.length, 2);
    assertNear(toeIntervals[0]![1], beat("takeoff1"), "skip toes leave at takeoff1", 1e-6);
    assertNear(toeIntervals[1]![0], beat("landed1"), "skip toes return at landed1", 1e-6);
    const hipHeight = (name: string) => played.frame("a", null, beat(name)).position.y;
    assert.ok(hipHeight("takeoff1") > hipHeight("loaded1"), "push up from the loaded leg");
    assert.ok(hipHeight("landed1") > hipHeight("absorbed1"), "sink on the landing leg");
    // The supporting toe pad bears throughout support and releases on the flight side.
    const contacts = played.motion.relations.flatMap(({ b }, index) =>
      b.type === "fixed" && b.body >= 0 && b.site >= 0 && played.motion.bodies[b.body]?.rig.sites[b.site]?.id === toes ? [index] : []);
    assert.equal(contacts.length, 2, `contacts of ${toes}`);
    const active = (second: number, side: "left" | "right") => {
      const relations = played.reader.read({ second, side }).relations;
      return contacts.some((index) => relations.includes(index));
    };
    for (const name of ["still", "loaded1", "absorbed1", "end"] as const)
      for (const side of ["left", "right"] as const)
        assert.ok(active(beat(name), side), `${toes} bears at ${name} from the ${side}`);
    assert.ok(active(beat("takeoff1"), "left"), `${toes} still bears just before takeoff`);
    assert.equal(active(beat("takeoff1"), "right"), false, `${toes} released just after takeoff`);
    assert.equal(active(beat("landed1"), "left"), false, `${toes} still free just before landing`);
    assert.ok(active(beat("landed1"), "right"), `${toes} bears just after landing`);
    for (const side of ["left", "right"] as const)
      assert.equal(active(beat("apex1"), side), false, `${toes} is free in flight from the ${side}`);
    // The pad width stays level within 0.5 degrees and both endpoints of its lowest
    // supporting edge lie on the ground plane.
    const toeRelation = played.motion.relations[contacts[0]!]!;
    const relationB = toeRelation.b;
    if (relationB === undefined || relationB.type !== "fixed" || relationB.body < 0 || relationB.site < 0) assert.fail(`${toes} relation is not a fixed site`);
    const staged = played.motion.bodies[relationB.body];
    if (staged === undefined) assert.fail(`${toes} body ${relationB.body} is absent`);
    const declaredSites = staged.rig.rig.sites;
    if (declaredSites === undefined) assert.fail(`${toes} body ${relationB.body} has no declared sites`);
    const declared = declaredSites[relationB.site];
    if (declared === undefined || declared.surface.type !== "patch") assert.fail(`${toes} has no patch`);
    const outline = declared.surface.outline;
    // Keep the original left absorbed1 sample and add the right one, the intervening
    // support beats and interval interiors on both leads. The rectangular patch is
    // paired by common local z and opposite x; both endpoints of the lowest bearing
    // width edge are checked individually on the ground.
    const samples: readonly (readonly [string, number, "left" | "right"])[] = [
      ["still", beat("still"), "right"], ["loaded1", beat("loaded1"), "right"],
      ["takeoff1", beat("takeoff1"), "left"], ["landed1", beat("landed1"), "right"],
      ["absorbed1-left", beat("absorbed1"), "left"], ["absorbed1-right", beat("absorbed1"), "right"],
      ["end", beat("end"), "right"],
      ["still", beat("still"), "left"], ["loaded1", beat("loaded1"), "left"],
      ["landed1", beat("landed1"), "left"], ["end", beat("end"), "left"],
      ["takeoff1", beat("takeoff1"), "right"],
      ...(["left", "right"] as const).flatMap((side) => [
        ["still-loaded1", (beat("still") + beat("loaded1")) / 2, side],
        ["loaded1-takeoff1", (beat("loaded1") + beat("takeoff1")) / 2, side],
        ["landed1-absorbed1", (beat("landed1") + beat("absorbed1")) / 2, side],
        ["absorbed1-end", (beat("absorbed1") + beat("end")) / 2, side],
      ] as const),
    ];
    const edge = samples.map(([name, second, side]) => {
      const bearing = !(name === "landed1" && side === "left" || name === "takeoff1" && side === "right");
      assert.equal(active(second, side), bearing, `${lead} ${name} ${side}`);
      const { position, rotation } = played.frame("a", toes, second, side);
      const width = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 1, y: 0, z: 0 });
      const corners = outline.map(({ x, z }) => {
        const offset = AutoMovieGeometryQuaternion.rotateVector(rotation, { x, y: 0, z });
        return { x: position.x + offset.x, y: position.y + offset.y, z: position.z + offset.z, localX: x, localZ: z };
      });
      const pairs = [...new Set(outline.map(({ z }) => z))].map((localZ) => corners.filter((corner) => corner.localZ === localZ));
      const lowPair = pairs.reduce((a, b) => (Math.min(...a.map(({ y }) => y)) <= Math.min(...b.map(({ y }) => y)) ? a : b));
      return {
        beat: name, side, second, slope: width.y,
        pairs: pairs.map((pair) => pair.map(({ x, y, z, localX, localZ }) => ({ x, y, z, localX, localZ }))),
        supporting: lowPair.map(({ x, y }) => ({ x, y })),
        corners: corners.map(({ y }) => y),
      };
    });
    const failures: string[] = [];
    const widthLimit = Math.sin(0.5 * Math.PI / 180);
    for (const { beat: name, side, slope, pairs, supporting, corners } of edge) {
      assert.equal(pairs.length, 2);
      assert.ok(pairs.flat().every((corner) => Object.values(corner).every(Number.isFinite)), `${lead} ${name} ${side}`);
      if (pairs.some((pair) => pair.length !== 2 || pair[0]!.localX * pair[1]!.localX >= 0)) failures.push(`${lead}-lead ${name} ${side} patch pairs do not have two opposite-x endpoints: ${JSON.stringify(pairs)}`);
      if (supporting.length !== 2) failures.push(`${lead}-lead ${name} ${side} supporting edge has ${supporting.length} endpoints: ${JSON.stringify(supporting)}`);
      const low = Math.min(...corners);
      const label = `${lead}-lead ${name} ${side}`;
      const requireEdge = (accepted: boolean, message: string): void => {
        if (!accepted) failures.push(`${label} ${message}`);
      };
      requireEdge(Math.abs(low) <= 0.001, `lowest corner is ${low} m from the ground`);
      requireEdge(corners.filter((y) => y <= low + 1e-6).length >= 2, "fewer than two corners at the lowest edge");
      requireEdge(Math.abs(slope) <= widthLimit, `pad width slope ${slope} exceeds ${widthLimit}`);
      for (const [index, { y }] of supporting.entries()) {
        requireEdge(Math.abs(y) <= 0.001, `supporting edge endpoint ${index} is ${y} m from the ground`);
      }
      requireEdge(corners.every((y) => y >= -0.001 && y < Infinity), `invalid pad heights ${JSON.stringify(corners)}`);
    }
    const diagnostics = [
      "Toe edge " + JSON.stringify(edge),
      traceLegLimit(played, "a", `${support}UpperLeg`, [heel, toes], [`${support}LowerLeg`, `${support}Toes`]),
    ].join("\n");
    assert.deepEqual([...failures, ...skip.errors.map((error) => `skip error: ${JSON.stringify(error)}`)], [], diagnostics);
  });
});
