import type { AutoMovieBodySide, IAutoMovieNumberSum, IAutoMovieStagingGroup, IAutoMovieStagingNumber } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { footRaised } from "../../../executable/cases/staged/footRaised";
import { footing } from "../../../executable/cases/staged/footing";
import { setCase } from "../../../executable/cases/staged/setCase";
import { softThing } from "../../../executable/cases/staged/softThing";
import { standsOn } from "../../../internal/whole-body/standsOn";

import type { IExerciseCourse } from "../../../internal/exercise/IExerciseCourse";
import { STANDS } from "../../../internal/exercise/STANDS";
import { exerciseBody } from "../../../internal/exercise/exerciseBody";
import { exerciseSet } from "../../../internal/exercise/exerciseSet";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { borneAt } from "../../../internal/test/staging/borneAt";
import { compileActs } from "../../../internal/test/staging/compileActs";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { traceLegLimit } from "../../../internal/test/staging/traceLegLimit";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AutoMovieMotionExercise } from "./AutoMovieMotionExercise";

useStageCompiler();

const START = { id: "set", from: STAGE_START, body: "a", side: "right", still: 0.3 } as const;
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
  const repeat = (rests: readonly IExerciseCourse.IRest[], lifts: readonly IExerciseCourse.ILift[], count: number) => {
    const props = {
      who: { body: "a", stood: STAGE_START }, bodies: ["a"] as const, rests, seconds: undefined,
      set: { count, turns: [{ positions: ["lift", "down", "rest"].map((name) => ({ ...STANDS, name, arrives: 0.5 })), lifts }] },
      arms: Array.from({ length: 3 }, () => ({ ends: [], bends: [] })),
    };
    return exerciseSet(props).beside;
  };

  const rest = (part: string): IExerciseCourse.IRest => ({
    part, since: "fours", sets: null,
    on: (span, lay) => {
      const kept = { type: "kept", at: lay ?? { type: "instant", id: "fours" } } as const;
      return { ...span, a: onPart("ground"), b: onPart("a", part), hold: { x: kept, z: kept } };
    },
  });

  test.each([4, 8])("Group exercise lifts and prepare requested standing inputs once per act, %i parts", (size) => {
    const rests = Array.from({ length: size }, (_, i) => rest(`part${i}`));
    let reads = 0;
    const lifts = Array.from({ length: 2 * size }, (_, i) => ({
      get part() { ++reads; return `part${i % (size - 1)}`; },
      leaves: "lift", comes: "down",
    }));
    assert.deepEqual(repeat([], lifts, 2), []);
    const unused = reads;
    const beside = repeat(rests, lifts, 2);
    assert.equal(beside.at(-1)?.except, undefined);
    assert.equal(beside.reduce((n, row) => n + (row.except?.length ?? 0), 0), 4 * size);
    let shoulders = 0;
    const performers = Array.from({ length: size }, (_, i) => exerciseBody({
      body: { id: `athlete${i}`, names: { get leftUpperArm() { ++shoulders; return `shoulder${i}`; } } },
      stood: STAGE_START, ground: onPart("ground"), side: "right", count: 2,
      alternates: false, expanded: false, order: undefined, on: { site: onPart("ground") },
    }));
    for (const person of performers) assert.equal(person.feet().length, 4);
    const standing = shoulders;
    for (const person of performers) {
      assert.equal(person.shoulders, person.shoulders);
      assert.equal(person.floor, person.floor);
      assert.equal(person.into, person.into);
    }
    assert.deepEqual([unused, reads, standing, shoulders], [0, 2 * size, 0, size]);
  });

  test.each([8, 16])("Declare the first return used by a floor exercise that lifts at the start, %i passes", (count) => {
    for (const side of SIDES) {
      const act = AutoMovieMotionExercise.exercise({ ...START, kind: "birdDog", side, count });
      const knees = findStatement(act, "way/goes/way", "group").statements.flatMap((row) =>
        row.type === "relation" && row.b.type === "offset" && row.b.from.type === "body" && row.b.from.frame?.endsWith("Knee")
          ? [{ part: row.b.from.frame, hold: row.hold, except: row.except }] : []);
      assert.equal(knees.length, 2);
      const trailing = knees.find(({ part }) => part === `${otherOf(side)}Knee`);
      const mark = { type: "kept", at: { type: "instant", id: `@Exercise/reps/way/${side}Back1x0` } };
      assert.deepEqual(trailing?.hold?.x, mark);
      assert.deepEqual(trailing?.hold?.z, mark);
      assert.equal(trailing?.except?.length, count);
    }
    for (const part of ["leftKnee", "rightKnee"]) {
      for (const leaves of ["begin", "lift", null]) {
        for (const lay of [undefined, "down", "rest", "down"]) {
          const contact = { ...rest(part), ...(lay === undefined ? {} : { lay }) };
          const [first] = repeat([contact], leaves === null ? [] : [{ part, leaves, comes: "down" }], count);
          const mark = { type: "kept", at: { type: "instant", id: lay === undefined ? "fours" : `@Exercise/reps/way/${lay}1x0` } };
          assert.deepEqual(first?.hold, { x: mark, z: mark });
          assert.equal(first?.except?.length ?? 0, leaves === null ? 0 : count);
        }
      }
    }
  });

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

  test.each([8, 16, 32])("the clock of %i expanded curls carries no repeated position prefixes", (count): void => {
    const act = AutoMovieMotionExercise.exercise({ ...START, kind: "curl", count, expanded: true, seconds: { effort1: 1.5 } });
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

  test.each([3, 32, 64])("the clock of %i curls states each duration once, including a numbered exception", (count): void => {
    for (const changed of [false, true]) {
      const act = AutoMovieMotionExercise.exercise({
        ...START, kind: "curl", count, ...(changed ? { expanded: true, seconds: { effort1: 1.5 } } : {}),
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
    const body = placeBox({ id: "stand", half: { x: 1, y: 0.05, z: 1 }, mass: null, at: { x: 0, y: 0, z: 0 } });
    for (const missing of [false, true, false]) {
      let reads = 0;
      const seconds: Record<string, number> = { effort: 2 };
      for (let i = 1; i <= count; ++i)
        Object.defineProperty(seconds, `effort${i}`, { enumerable: true, get() { ++reads; return i / 16; } });
      if (missing) seconds.lowr = 0.75;
      const act = AutoMovieMotionExercise.exercise({ ...START, kind: "curl", expanded: true, count, seconds });
      assert.equal(reads, count);
      const when = secondsOf(act);
      for (let i = 1; i <= count; ++i)
        assertNear(when(`effort${i}`) - when(i === 1 ? "ready" : `rest${i - 1}`), i / 16, `effort${i}`, 1e-9);
      // Ask for the timing references alone, without solving a body to find a spelling error.
      const conditions = act.statements.filter((statement) => statement.type === "condition");
      assert.equal(conditions.length, missing ? 1 : 0);
      if (missing) {
        const result = compileActs({ seconds: 1, bodies: [body], statements: [{ ...act, statements: [findStatement(act, "begin", "instant"), ...conditions] }] });
        assert.ok(!result.success);
        assert.ok(result.errors.some(({ reason, path }) => (reason + path).includes("lowr")), JSON.stringify(result.errors));
      }
    }
  });

  test.each([8, 16])("public moments of %i compact curls cannot swallow unused timing overrides", (count) => {
    const seconds = { effort2: 1.5, still: 2, end: 3, lowr: 0.75 };
    const set = AutoMovieMotionExercise.exercise({ ...START, kind: "curl", count, seconds });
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
      const act = AutoMovieMotionExercise.exercise({ ...START, kind: "curl", ...explicit, seconds: { [name]: 1.5 } });
      assert.equal(act.statements.some(({ type }) => type === "condition"), false);
      const read = secondsOf(act);
      assertNear(read(name) - read(first ? "ready" : "rest1"), 1.5, name, 1e-9);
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

    const slower = secondsOf(AutoMovieMotionExercise.exercise({ ...START, kind: "curl", expanded: true, seconds: { effort1: 1.5 } }));
    // The rest of 0.3 s, and then the ways of 1.5 s and of 1 s.
    [["ready", "effort1", 1.5], ["back1", "rest1", 0.3], ["rest1", "effort2", 1]].forEach(([from, to, seconds]) =>
      assertNear(slower(to as string) - slower(from as string), seconds as number, `${from} to ${to}`, 1e-9));
    const each = secondsOf(AutoMovieMotionExercise.exercise({ ...START, kind: "curl", seconds: { effort: 1.5 } }));
    [["ready", "effort1"], ["rest1", "effort2"]].forEach(([from, to]) => assertNear(each(to!) - each(from!), 1.5, `${from} to ${to}`, 1e-9));
  });

  test("the heels come up in the effort of a calf raise and are down between two of them and after the last", (): void => {
    const act = AutoMovieMotionExercise.exercise({ ...START, kind: "calfRaise", count: 2 });
    const sites = sitesOf(act);
    const toes = ["leftToePads", "rightToePads"];
    // The first effort runs from `ready` to `effort1`, so the heels leave at its begin.
    assert.deepEqual(["still", "ready", "effort1", "back1", "effort2", "back2", "end"].map(sites), [FEET, toes, toes, FEET, toes, FEET, FEET]);
    // Resting parts declare one relation each with `except` exclusions rather than splitting into cycle contacts.
    const cycleRelations = findStatement(act, "way/reps/way/pass", "cycle").members.flatMap(({ statements }) => statements.filter((s) => s.type === "relation"));
    assert.equal(cycleRelations.length, 0);
    const goesRelations = findStatement(act, "way/goes/way", "group").statements.filter((s) => s.type === "relation");
    assert.equal(goesRelations.length, 4);
    const heelRelations = goesRelations.filter((s) => s.type === "relation" && s.except !== undefined && s.except.length === 2);
    assert.equal(heelRelations.length, 2);
    // Changing one beat time shifts the exclusion moments and keeps contacts on both sides of each pass.
    const varied = AutoMovieMotionExercise.exercise({ ...START, kind: "calfRaise", count: 2, expanded: true, seconds: { effort1: 1.5 } });
    const atVaried = secondsOf(varied);
    assertNear(atVaried("effort1") - atVaried("ready"), 1.5, "changed first effort", 1e-9);
    assert.deepEqual(["still", "ready", "effort1", "back1", "effort2", "back2", "end"].map(sitesOf(varied)), [FEET, toes, toes, FEET, toes, FEET, FEET]);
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

  const relationIntervals = (
    props: AutoMovieMotionExercise.IOnGround,
    part: string,
  ) => {
    const { played, errors } = drawActs({
      // Skips bend the fingers and jumping jacks open them. The floor rig omits every digit.
      bodies: [placeAthlete("a", "f-average", props.kind === "calfRaise" ? "floor" : "grip")],
      statements: [AutoMovieMotionExercise.exercise(props)],
    });
    const intervals = played.motion.relations
      .filter(({ b }) =>
        b.type === "fixed" && b.body >= 0 && b.site >= 0 &&
        played.motion.bodies[b.body]?.rig.sites[b.site]?.id === part,
      )
      .map(({ interval: { start, end } }) => [start, end] as const);
    return { played, intervals, errors };
  };

  test("compiled calf raises preserve entry and exit holds and a changed beat", (): void => {
    // Calf raise with changed first effort: heel contact stays before ready, between back1 and rest1, and after back2.
    const calf = relationIntervals({ ...START, kind: "calfRaise", count: 2, expanded: true, seconds: { effort1: 1.5 } }, "rightHeel");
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
    const jack = relationIntervals({ ...START, kind: "jumpingJack", count: 2 }, "rightToePads");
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

  test("a compiled skip brings back the supporting heel after landing", (): void => {
    const skip = relationIntervals({ ...START, kind: "skip", order: ["right"] }, "leftHeel");
    assert.equal(skip.intervals.length, 2);
    assertNear(skip.intervals[0]![1], skip.played.second("set/loaded1"), "skip heel leaves at loaded1", 1e-6);
    assertNear(skip.intervals[1]![0], skip.played.second("set/absorbed1"), "skip heel returns at absorbed1", 1e-6);
    assert.deepEqual(skip.errors, [], skip.errors.length ? traceLegLimit(skip.played, "a", "leftUpperLeg", ["leftHeel", "leftToePads"], ["leftLowerLeg", "leftToes"]) : undefined);
  });
});

describe("Prepare fixed case meshes and per person standing references once", () => {
  const at = { x: 0, y: 0, z: 0 };
  const size = { id: "panel", width: 2, length: 4, at, matter: "bunting" } as const;
  const sheet = (body: ReturnType<typeof softThing.cloth>) => {
    assert.ok(body.rig.type === "rig");
    const grid = body.rig.loose?.[0];
    assert.ok(grid?.type === "sheet");
    return grid;
  };

  for (const count of [8, 16]) {
    test(`a different initial shape does not rebuild ${count} triangle grids`, () => {
      let places = 0;
      const begins = (x: number, z: number) => {
        ++places;
        return { x, y: x + z, z };
      };
      const builds = vi.spyOn(Uint32Array, "from");
      const copies = vi.spyOn(Uint32Array.prototype, "slice");
      try {
        const plain = sheet(softThing.cloth(size));
        assert.equal(places, 0);
        assert.equal(plain.begin, undefined);
        const panels = Array.from({ length: count }, () => sheet(softThing.cloth({ ...size, begins })));
        assert.equal(places, count * 81);
        assert.equal(copies.mock.calls.length, count + 1);
        assert.equal(new Set(copies.mock.contexts).size, 1);
        for (const grid of panels) {
          assert.notEqual(grid.triangles, plain.triangles);
          assert.deepEqual(grid.triangles, plain.triangles);
          assert.deepEqual(grid.rest, plain.rest);
          assert.deepEqual(grid.begin?.slice(-3), Float64Array.of(2, 6, 4));
        }
        assert.equal(plain.triangles.length, 384);
        assert.deepEqual(plain.triangles.slice(0, 6), Uint32Array.of(0, 9, 1, 1, 9, 10));
        assert.deepEqual(plain.triangles.slice(-6), Uint32Array.of(70, 79, 71, 71, 79, 80));
        assert.ok(builds.mock.calls.length <= 1, String(builds.mock.calls.length));
      } finally {
        copies.mockRestore();
        builds.mockRestore();
      }
    });

    test(`${count} closed tubes and open sheets keep different edge indices and materials`, () => {
      const ring = { at, breadth: 0.2, depth: 0.3, leans: 0 };
      const copies = vi.spyOn(Uint32Array.prototype, "slice");
      try {
        for (let i = 0; i < count; ++i) {
          const knit = softThing.tube({ id: "tube", matter: "knit", rings: [ring, { ...ring, at: { ...at, z: 1 } }] });
          const flat = softThing.cloth(size);
          const closed = sheet(knit);
          const open = sheet(flat);
          assert.deepEqual(closed.triangles.subarray(42, 48), Uint32Array.of(7, 15, 0, 0, 15, 8));
          assert.deepEqual(open.triangles.subarray(42, 48), Uint32Array.of(7, 16, 8, 8, 16, 17));
          assert.ok(knit.rig.type === "rig" && flat.rig.type === "rig");
          assert.deepEqual(knit.rig.materials, [{ id: "knit", friction: 0.5 }]);
          assert.deepEqual(flat.rig.materials, [{ id: "bunting", friction: 0.3 }]);
        }
        assert.equal(copies.mock.calls.length, 2 * count);
        assert.equal(new Set(copies.mock.contexts).size, 2);
      } finally {
        copies.mockRestore();
      }
    });

    test(`${count} rims have independent anchors, rest positions and winding`, () => {
      const rims = Array.from({ length: count }, () => sheet(softThing.rimmed({ ...size, sites: {} })));
      const first = rims[0]!;
      for (const buffer of [(grid: typeof first) => grid.rest, (grid: typeof first) => grid.triangles,
        (grid: typeof first) => grid.fixed[0]!.points, (grid: typeof first) => grid.fixed[1]!.points]) {
        const rows = rims.map((rim) => buffer(rim));
        assert.equal(new Set(rows).size, count);
        const value = rows[0]![0]!;
        rows[0]![0] = 42;
        assert.equal(rows[1]![0], value);
        rows[0]![0] = value;
        assert.deepEqual(rows[0], rows[1]);
      }
    });

    test(`${count} hip, chest and foot placements share one standing measure per person`, () => {
      const other = standsOn({ body: "b", stood: STAGE_START });
      const distances = new Set<unknown>();
      for (let i = 0; i < count; ++i) {
        const left = i % 2 === 0 ? 0.75 : 0.25;
        const mass = other.massOver({ leftSole: left, rightSole: 1 - left });
        assert.ok(mass.in.type === "between");
        assert.deepEqual(mass.in.members.map(({ weight }) => weight), [left, 1 - left]);
        const support = footing("leftHeel", {}, { from: "begin", to: null, sets: null });
        assert.deepEqual(support.b, onPart("a", "leftHeel"));
        for (const target of [setCase.hipsAt({ x: i }), setCase.chestAt({ z: i }), footRaised("left", { y: i }), mass]) {
          const distance = target.spread.distance;
          assert.ok(typeof distance === "object" && distance !== null && distance.type === "length");
          assert.deepEqual(distance.to, onPart(target === mass ? "b" : "a", "leftSole"));
          distances.add(distance.to);
        }
      }
      assert.equal(distances.size, 2);
    });
  }
});
