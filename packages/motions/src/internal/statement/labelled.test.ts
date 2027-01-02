import type { IAutoMovieInstantNamed, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionContact } from "../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionSignal } from "../../primitives/pose/AutoMovieMotionSignal";
import { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionStrike } from "../../primitives/target/AutoMovieMotionStrike";
import { findStatement } from "../test/staging/findStatement";
import { misnamed } from "../test/staging/misnamed";
import { secondsOf } from "../test/staging/secondsOf";
import { UNSTATED } from "./UNSTATED";
import { after } from "./after";
import { at } from "./at";
import { labelled } from "./labelled";
import { onPart } from "./onPart";

const TIP = onPart("arm", "tip");
const PAD = onPart("pad", "top");

/** An act of a caller whose moments have the names that builders give to their own. */
const caller = (own: Readonly<Record<string, number>>, act: IAutoMovieStagingGroup): IAutoMovieStagingGroup => ({
  type: "group", id: "scene",
  statements: [
    { type: "instant", id: "begin" },
    ...Object.entries(own).map(([id, second]): IAutoMovieStagingStatement => after(id, at("begin"), second)),
    act,
  ],
});

describe("Names of a builder beside those of its caller", (): void => {
  test("reusing a plan keeps each source and cancellation on its own act", () => {
    const { act } = labelled("Plan");
    const moments = Object.freeze([after("ready", at("start"), 1)]);
    const lasting = Object.freeze([after("rest", at("start"), 2)]);
    const way = Object.freeze([after("moves", at("start"), 0.5)]);
    const write = () => ({ moments, lasting, way });
    const location = { file: "plan.ts", line: 7, column: 3 };
    const first = act({ id: "first", from: at("start"), location, until: at("stop") }, write);
    const second = act({ id: "second", from: at("start") }, write);
    assert.notEqual(first.statements, second.statements);
    for (const group of [first, second]) {
      assert.deepEqual(group.statements.map(({ id }) => id), ["begin", "ready", "rest", "way"]);
      const inner = findStatement(group, "way", "group");
      assert.deepEqual(inner.statements.map(({ id }) => id), ["moves"]);
      assert.deepEqual(inner.until, group === first ? at("stop") : undefined);
      for (const one of [group, ...group.statements, ...inner.statements])
        assert.deepEqual(one.location, group === first ? location : undefined);
    }
    assert.notEqual(findStatement(first, "way", "group").statements, findStatement(second, "way", "group").statements);
  });

  test("what the caller gives is handed on as it is and never read", (): void => {
    let reads: number = 0;
    const from: IAutoMovieInstantNamed = { type: "instant", get id(): string { ++reads; return "begin"; } };
    const until = at("stop");
    const thing = { get deep(): number { ++reads; return 1; } };
    const { act } = labelled("Case");
    let given: { readonly from: unknown; readonly until?: unknown; readonly thing: unknown } | undefined;
    const group = act({ id: "case", from, until, thing }, (props) => {
      given = props;
      return { moments: [], way: [] };
    });
    assert.equal(reads, 0);
    assert.equal(given?.from, from);
    assert.equal(given?.until, until);
    assert.equal(given?.thing, thing);
    const [begin, way] = group.statements;
    assert.ok(begin?.type === "instant" && way?.type === "group");
    assert.equal(begin.bounds?.[0]?.after, from);
    assert.equal(way.until, until);
    assert.deepEqual([group.label, way.label], ["Case", "Case"]);
  });

  test("a moment of the caller with the name of one of the builder keeps its second", (): void => {
    // Every act begins at 1 s, so its own moments of these names come later than those of the caller.
    const cases: readonly (readonly [IAutoMovieStagingGroup, string, number])[] = [
      [AutoMovieMotionPosture.show({ id: "act", from: at("start"), arrives: at("arrival"), lasts: at("end"), bends: [{ coordinate: { body: "arm", of: "turn" }, value: 1 }] }), "arrival", 2],
      [AutoMovieMotionPosture.show({ id: "act", from: at("start"), arrives: at("arrival"), lasts: at("end"), bends: [{ coordinate: { body: "arm", of: "turn" }, value: 1 }] }), "end", 3],
      [AutoMovieMotionContact.hold({ id: "act", from: at("start"), a: TIP, b: PAD, arrives: at("contact"), lasts: at("end"), stance: UNSTATED }), "end", 3],
      [AutoMovieMotionReach.bring({ id: "act", from: at("start"), end: TIP, target: PAD, arrives: at("arrival"), stays: at("end"), stance: UNSTATED }), "end", 3],
      [AutoMovieMotionStrike.strike({
        ...UNSTATED, id: "act", from: at("start"), end: TIP, target: PAD, between: { a: { bodies: ["arm"] }, b: { bodies: ["pad"] } }, law: { type: "pass" }, speed: null,
        windup: { type: "place", turn: { z: -0.2 } }, preparation: at("turn"), delivery: at("contact"), finish: at("end"),
      }), "contact", 2],
    ];
    for (const [act, name, second] of cases) {
      const scene = caller({ start: 1, turn: 1.5, arrival: 2, contact: 2, end: 3 }, act);
      assert.deepEqual(misnamed(scene.statements), []);
      const { bounds } = findStatement(scene, `act/${name}`, "instant");
      assert.deepEqual(bounds?.at(-1)?.after, at(name));
      assert.equal(secondsOf(scene)(`act/begin`), 1);
      assert.equal(secondsOf(scene)(`act/${name}`), second, name);
    }
  });

  test("a course in a course is told by the innermost, so one name serves each beat of its own", (): void => {
    const course = (id: string, seconds: number) => AutoMovieMotionPassage.course({
      id, from: at("begin"), contacts: [], balanced: [],
      beats: [{ name: "low", arrives: seconds, root: null, named: [], joints: [], free: [], turns: null, sets: null }],
    });
    const scene: IAutoMovieStagingGroup = caller({ low: 5 }, { type: "group", id: "both", statements: [course("one", 1), course("two", 2)] });
    assert.deepEqual(misnamed(scene.statements), []);
    assert.deepEqual(["low", "both/one/low", "both/two/low"].map((id) => secondsOf(scene)(id)), [5, 1, 2]);
  });
});

describe("Names that mean nothing where they stand", (): void => {
  const { act, at: own } = labelled("Case");

  test.each([8, 16])("a qualified pass reaches each of %i members only through its own groups", (count) => {
    for (const leaf of ["land", "lost", "land"]) {
      let reads = 0;
      const cycle = {
        type: "cycle", id: "passes", from: own("start"), period: { least: 1, most: 1 }, until: { type: "passes", count: 2 },
        members: Array.from({ length: count }, (_, i) => ({
          phase: 0,
          get statements(): readonly IAutoMovieStagingStatement[] {
            ++reads;
            return [{ type: "group", id: `leg${i}`, statements: [{ type: "instant", id: leaf }] }];
          },
        })),
      } as const;
      const paths = Array.from({ length: count }, (_, i) => `@Case/way/steps/leg${i}/land`);
      const bad = ["@Case/way/steps/leg0/missing", "@Case/way/wrong/leg0/land", "@Other/way/steps/leg0/land", "@Case/way/steps/plain", "@Case/way/twin/leg0/land"];
      const scene: IAutoMovieStagingGroup = {
        type: "group", id: "go", label: "Case", statements: [
          { type: "instant", id: "start" },
          { type: "group", id: "way", statements: [
            { type: "group", id: "steps", statements: [cycle, { type: "instant", id: "plain" }] },
            { type: "group", id: "twin", statements: [cycle, { ...cycle, id: "other" }] },
          ] },
          ...[...paths, ...bad].map((path, i) => after(`check${i}`, { ...at(path), pass: i % 2 ? -1 : 0 }, 0)),
        ],
      };
      assert.deepEqual(misnamed([scene]), leaf === "land" ? bad : [...paths, ...bad]);
      assert.ok(reads <= count * 9, `Read ${reads} member lists for three cycles`);
    }
  });

  test.each([8, 16])("qualified names count %i passes from either end", (count) => {
    for (const total of [count, count - 1, count]) {
      const passes = [-count - 1, -count, -1, 0, 0.5, count - 1, count];
      const names = passes.map((_, i) => `walk/step${i}`);
      const faults = misnamed([
        { type: "instant", id: "start" },
        { type: "group", id: "walk", statements: [{
          type: "cycle", id: "stride", from: at("start"), period: { least: 1, most: 1 }, until: { type: "passes", count: total },
          members: [{ phase: 0, statements: passes.map((_, i) => ({ type: "instant", id: `step${i}` })) }],
        }] },
        ...passes.map((pass, i) => after(`check${i}`, { ...at(names[i]!), pass }, 0)),
      ]);
      const invalid = total === count ? [0, 4, 6] : [0, 1, 4, 5, 6];
      assert.deepEqual(faults, invalid.map((index) => names[index]));
    }
  });

  test("a name of a builder without its label, and one that nobody states", (): void => {
    const unlabelled = act({ id: "case", from: at("begin") }, () => ({ moments: [after("low", own("begin"), 1), after("end", at("low"), 0)], way: [] }));
    assert.deepEqual(misnamed([{ type: "instant", id: "begin" }, unlabelled]), ["low"]);
    assert.deepEqual(misnamed([after("end", at("nowhere"), 0)]), ["nowhere"]);
    assert.deepEqual(misnamed([after("end", at("@Case/low"), 0), unlabelled]), ["@Case/low", "begin", "low"]);
  });

  test("the end that the tracks of a signal add is a name like any other", (): void => {
    const talks = AutoMovieMotionSignal.speak({ id: "talks", from: at("begin"), body: "arm", shapes: { open: [{ of: "turn", value: 5 }] }, owns: [], cues: [{ shape: "open", begin: 0, end: 1 }], change: 0.1, ramp: 0 });
    assert.deepEqual(misnamed([{ type: "instant", id: "begin" }, talks, after("quiet", at("talks/end"), 0), after("lost", at("talks/stop"), 0)]), ["talks/stop"]);
  });

  test("a builder in another one with its label, but not one that the author states in a choice", (): void => {
    const inner = act({ id: "inner", from: at("begin") }, () => ({ moments: [], way: [] }));
    const outer = act({ id: "outer", from: at("begin") }, () => ({ moments: [], way: [{ ...inner }] }));
    const begin: IAutoMovieStagingStatement = { type: "instant", id: "begin" };
    assert.deepEqual(misnamed([begin, outer]), ["inner stands in another Case"]);
    const again = AutoMovieMotionStrike.strike({
      ...UNSTATED, id: "again", from: at("begin"), end: TIP, target: PAD, between: { a: { bodies: ["arm"] }, b: { bodies: ["pad"] } }, law: { type: "pass" }, speed: null,
      windup: { type: "place", turn: { z: -0.2 } }, preparation: 1, delivery: 1, finish: 1,
    });
    assert.deepEqual(misnamed([begin, AutoMovieMotionStrike.outcomes({
      id: "hit", after: at("begin"), latest: at("begin", 1), cases: [{ id: "touch", a: { bodies: ["arm"] }, b: { bodies: ["pad"] }, statements: [again] }], otherwise: [],
    })]), []);
  });
});
