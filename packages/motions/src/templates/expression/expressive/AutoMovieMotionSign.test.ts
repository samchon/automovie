import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

import { SIGNS } from "../../../internal/sign/SIGNS";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionSign } from "./AutoMovieMotionSign";

/** Finds a nested statement by id along a chain of groups. */
function findStatement(group: IAutoMovieStagingGroup, ...path: readonly string[]): IAutoMovieStagingStatement {
  let current: IAutoMovieStagingStatement = group;
  for (const id of path) {
    assert.ok(current.type === "group", `expected group before ${id}`);
    const next: IAutoMovieStagingStatement | undefined = current.statements.find((statement) => statement.id === id);
    assert.ok(next !== undefined, `missing statement ${id}`);
    current = next;
  }
  return current;
}

const timesOf = (
  sign: AutoMovieMotionSign.Name | AutoMovieMotionSign.ISign,
  override: Partial<AutoMovieMotionSign.ISign.ITimes> = {},
): AutoMovieMotionSign.IResolvedTimes => ({
  passes: 0, cycle: 0.5, keep: 1, back: 0.5,
  ...(typeof sign === "string" ? SIGNS[sign].times : sign.times),
  ...override,
});

describe("Signs by their names", (): void => {
  let compiler: AutoMovieCompiler | undefined;

  beforeAll((): void => {
    compiler = new AutoMovieCompiler();
  });

  afterAll((): void => {
    compiler?.close();
    compiler = undefined;
  });

  test("pointing with an open palm aims world-up via an aligned palm frame", (): void => {
    const group = AutoMovieMotionSign.point({
      id: "points",
      from: STAGE_START,
      body: "a",
      side: "right",
      with: "palm",
      toward: { type: "body", body: "target" },
      arrives: 0.5,
      lasts: 0.5,
      back: 0.5,
      within: { aim: 3, palmUp: 45 },
    });
    const goal = findStatement(group, "way", "aims1", "way", "points");
    assert.ok(goal.type === "goal");
    assert.ok(goal.aim.type === "measure");
    assert.ok(goal.aim.measure.type === "angle");
    assert.ok(goal.aim.measure.b.type === "aimed");
    assert.deepEqual(goal.aim.measure.b.toward, {
      type: "offset",
      from: { type: "aligned", place: onPart("a", "rightPalm"), attitude: { type: "world" } },
      by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      shift: { y: 1 },
    });
  });

  test("crossFingers joins the middle pad onto the index pad by skin contact", (): void => {
    const meets = SIGNS.crossFingers.near.meets;
    assert.ok(meets !== undefined && meets.length === 1);
    assert.equal(meets[0]!.end, "leadMiddlePad");
    assert.equal(meets[0]!.on, "leadIndexPad");

    const group = AutoMovieMotionSign.give({
      id: "cross",
      from: STAGE_START,
      body: "a",
      side: "right",
      sign: "crossFingers",
      times: timesOf("crossFingers"),
    });
    const contact = findStatement(group, "way", "meetsx0", "way", "holds");
    assert.ok(contact.type === "relation");
    assert.equal(contact.meet, "frames");
    assert.deepEqual(contact.a, onPart("a", "rightIndexPad"));
    assert.deepEqual(contact.b, facing(onPart("a", "rightMiddlePad")));
  });

  test("does not expose lasts and binds an instant reference in times.lasts to leaves", (): void => {
    assert.equal("lasts" in AutoMovieMotionSign, false);

    const group = AutoMovieMotionSign.give({
      id: "shows",
      from: STAGE_START,
      body: "a",
      side: "right",
      sign: "thumbUp",
      times: timesOf("thumbUp", { lasts: at("cue") }),
    });
    const leaves = findStatement(group, "leaves");
    assert.ok(leaves.type === "instant");
    assert.ok(
      leaves.bounds?.some((bound) =>
        bound.after.type === "instant"
        && bound.after.id === "../cue"
        && bound.least === 0
        && bound.most === 0),
    );
  });

  test("a sign that comes back fades by one more authored share each time and is mirrored for a right hand, both as declared factors", (): void => {
    const shake = AutoMovieMotionSign.give({ id: "shakes", from: STAGE_START, body: "a", side: "right", sign: "shake", times: timesOf("shake") });
    const plays = findStatement(shake, "way", "shows", "way", "plays");
    assert.ok(plays.type === "keys");
    const turns = plays.keys.map(({ values }) => values.find(({ of }) => of === "head")?.value);
    assert.deepEqual(turns, [
      0,
      { type: "sum", terms: [{ value: 10, factor: [-1] }] },
      { type: "sum", terms: [{ value: -10, factor: [-1] }] },
      { type: "sum", terms: [{ value: 10, factor: [0.8, -1] }] },
      { type: "sum", terms: [{ value: -10, factor: [0.8, -1] }] },
      { type: "sum", terms: [{ value: 10, factor: [0.8, 0.8, -1] }] },
      0,
    ]);
  });

  test("a sign that ends far leaves after its passes and half a cycle, which stay a declared sum", (): void => {
    const cut = AutoMovieMotionSign.give({ id: "cuts", from: STAGE_START, body: "a", side: "right", sign: "cutTake", times: timesOf("cutTake") });
    const leaves = findStatement(cut, "leaves");
    assert.ok(leaves.type === "instant");
    const after = leaves.bounds?.[0]?.after;
    assert.ok(after?.type === "instant");
    assert.deepEqual(after.offset, { type: "sum", terms: [{ value: 0.54, factor: 2 }, { value: 0.54, factor: 0.5 }] });
  });

  test("lowers signs that repeat into verified goal cycles and keeps interval holds", (): void => {
    const wave = AutoMovieMotionSign.give({ id: "waves", from: STAGE_START, body: "a", side: "right", sign: "wave", times: timesOf("wave") });
    const waveCycle = findStatement(wave, "way", "sways", "way", "pass");
    assert.ok(waveCycle.type === "cycle");
    assert.deepEqual(waveCycle.until, { type: "passes", count: 3 });
    assert.deepEqual(waveCycle.period, { least: 0.38, most: 0.38 });
    // A hold after the cycles spans the whole interval from their end until the hand leaves.
    const holdGoal = findStatement(wave, "way", "holds", "way", "places0x0", "way", "arrives");
    assert.ok(holdGoal.type === "goal");
    assert.equal(holdGoal.when.type, "interval");

    // Oscillating fingers and bends must emit verified `goal`s inside `cycle` (never downgraded to `base`).
    const beckon = AutoMovieMotionSign.give({ id: "beckons", from: STAGE_START, body: "a", side: "right", sign: "beckon", times: timesOf("beckon") });
    const beckonReach = findStatement(beckon, "way", "sways", "way", "pass");
    const beckonFingers = findStatement(beckon, "way", "fingers", "way", "pass");
    assert.ok(beckonReach.type === "cycle");
    assert.ok(beckonFingers.type === "cycle");
    assert.deepEqual(beckonFingers.until, { type: "passes", count: 2 });
    assert.ok(beckonFingers.members[0]!.statements.some((statement) => statement.type === "goal"));
    assert.equal(beckonFingers.members[0]!.statements.some((statement) => statement.type === "base"), false);

    const nodSteady = AutoMovieMotionSign.give({
      id: "nods", from: STAGE_START, body: "a", side: "right", sign: "nod",
      times: timesOf("nod", { passes: 2, keep: 1, lasts: 0, back: 0.3 }), face: { mouthSmileLeft: 0.5, mouthSmileRight: 0.5 },
    });
    const nodCycle = findStatement(nodSteady, "way", "bends", "way", "pass");
    assert.ok(nodCycle.type === "cycle");
    assert.deepEqual(nodCycle.until, { type: "passes", count: 2 });
    assert.ok(nodCycle.members[0]!.statements.some((statement) => statement.type === "goal"));
    assert.equal(nodCycle.members[0]!.statements.some((statement) => statement.type === "base"), false);
    // Steady face keys must hold through `leaves` even when `lasts === 0` before returning over `back`.
    const steadyPlay = findStatement(nodSteady, "way", "shows");
    assert.ok(steadyPlay.type === "group");
    const key2 = steadyPlay.statements.find((statement) => statement.id === "key2");
    assert.ok(key2?.type === "instant" && key2.bounds?.some((bound) => bound.after.type === "instant" && bound.after.id === "../../leaves"));

    const cut = AutoMovieMotionSign.give({ id: "cuts", from: STAGE_START, body: "a", side: "right", sign: "cutTake", times: timesOf("cutTake") });
    const cutCycle = findStatement(cut, "way", "sways", "way", "pass");
    assert.ok(cutCycle.type === "cycle");
    assert.deepEqual(cutCycle.until, { type: "passes", count: 2 });
    const cutTail = findStatement(cut, "way", "tail");
    assert.equal(cutTail.type, "group");
  });

  test("lowered periodic signs compile and play with zero missed statements and hold steady face through cycles", (): void => {
    const person = placePerson({ id: "a", person: "f-average", at: ORIGIN, compiler: compiler! });
    const played = playActs({
      bodies: [{ ...person.body, fixed: true }],
      declarations: [person.declaration],
      compiler: compiler!,
      statements: [
        AutoMovieMotionSign.give({
          id: "nods", from: STAGE_START, body: "a", side: "right", sign: "nod",
          times: timesOf("nod", { passes: 2, keep: 1, lasts: 0, back: 0.3 }), face: { mouthSmileLeft: 0.5, mouthSmileRight: 0.5 },
        }),
      ],
    });
    const missed = played.report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met"));
    assert.deepEqual(missed, []);
    assertNear(played.second("nods/shown"), 0.2, "shown");
    assertNear(played.second("nods/leaves"), 1.0, "leaves");
    assertNear(played.second("nods/end"), 1.3, "end");
    // Mid-cycle (t = 0.7 > shown + back = 0.5): smile must still be held at 0.5 until `leaves`.
    assertNear(played.value("a", "mouthSmileLeft", 0.7), 0.5, "steady smile mid-cycle", 0.02);
    assertNear(played.value("a", "head", 0.2, "flexion"), 9, "nod near", 0.6);
    assertNear(played.value("a", "head", 0.4, "flexion"), 0, "nod far", 0.6);
  });

  test("anchors holds after fingers/end on custom finger-only periodic signs without hand places", (): void => {
    const fingerOnly: AutoMovieMotionSign.ISign = {
      near: { lead: { fingers: { Index: [10, 10, 10] } } },
      far: { lead: { fingers: { Index: [70, 70, 40] } } },
      times: { arrives: 0.3, passes: 2, cycle: 0.4, lasts: 0.2, back: 0.3 },
    };
    const group = AutoMovieMotionSign.give({ id: "taps", from: STAGE_START, body: "a", side: "right", sign: fingerOnly, times: timesOf(fingerOnly) });
    const way = findStatement(group, "way");
    assert.ok(way.type === "group");
    assert.equal(way.statements.some((statement) => statement.id === "sways"), false);
    const fingersCycle = findStatement(group, "way", "fingers", "way", "pass");
    assert.ok(fingersCycle.type === "cycle");
    const holdsBegin = findStatement(group, "way", "holds", "begin");
    assert.ok(holdsBegin.type === "instant");
    assert.ok(holdsBegin.bounds?.some((bound) => bound.after.type === "instant" && bound.after.id === "../fingers/end"));
  });

  test("keeps custom periodic signs on the flat strokes path when far sets fingers that near omits", (): void => {
    const farOnlyFingers: AutoMovieMotionSign.ISign = {
      near: { lead: {} },
      far: { lead: { fingers: { Index: [70, 70, 40] } } },
      times: { arrives: 0.3, passes: 2, cycle: 0.4, lasts: 0, back: 0.3 },
    };
    const group = AutoMovieMotionSign.give({ id: "curls", from: STAGE_START, body: "a", side: "right", sign: farOnlyFingers, times: timesOf(farOnlyFingers) });
    const way = findStatement(group, "way");
    assert.ok(way.type === "group");
    assert.equal(way.statements.some((statement) => statement.id === "sways" || statement.id === "fingers"), false);
    const strokes = findStatement(group, "way", "strokes", "way");
    assert.ok(strokes.type === "group");
    assert.ok(strokes.statements.some((statement) => statement.id === "shape1"));
  });

  test("give plays hand signs with both, toward, and stood through the SDK", (): void => {
    const person = placePerson({ id: "a", person: "f-average", at: ORIGIN, compiler: compiler! });
    const played = playActs({
      seconds: 2.5, bodies: [{ ...person.body, fixed: true }], declarations: [person.declaration], compiler: compiler!,
      statements: [AutoMovieMotionSign.give({
        id: "thumbs", from: { ...STAGE_START, offset: 0.1 }, stood: { ...STAGE_START, offset: 0.1 },
        body: "a", side: "right", both: true, sign: "thumbUp",
        toward: worldAt({ x: 0, y: 1.5, z: 2 }),
        times: timesOf("thumbUp", { arrives: 0.4, lasts: 0.5, back: 0.4 }),
      })],
    });
    assertNear(played.second("thumbs/shown"), 0.5, "shown");
    assertNear(played.second("thumbs/leaves"), 1.0, "leaves");
    assertNear(played.second("thumbs/end"), 1.4, "end");
    for (const side of ["left", "right"] as const) {
      assert.ok(played.frame("a", `${side}Palm`, 0.75).position.y > played.frame("a", `${side}Palm`, 0).position.y + 0.15, `${side} hand raised for both=true thumbUp`);
    }
  });

  test("phrase plays sequential signs through the SDK", (): void => {
    const person = placePerson({ id: "a", person: "f-average", at: ORIGIN, compiler: compiler! });
    const played = playActs({
      seconds: 3, bodies: [{ ...person.body, fixed: true }], declarations: [person.declaration], compiler: compiler!,
      statements: [AutoMovieMotionSign.phrase({
        id: "says", from: STAGE_START, body: "a", side: "right",
        signs: [
          { sign: "thumbUp", times: timesOf("thumbUp", { arrives: 0.4, lasts: 0.4, back: 0.3 }) },
          { sign: "nod", times: timesOf("nod", { arrives: 0.3, passes: 0, lasts: 0.3, back: 0.3 }) },
        ],
      })],
    });
    assertNear(played.second("says/shown0"), 0.4, "shown0");
    assertNear(played.second("says/leaves0"), 0.8, "leaves0");
    assertNear(played.second("says/shown1"), 1.1, "shown1");
    assertNear(played.second("says/leaves1"), 1.4, "leaves1");
    assertNear(played.second("says/end"), 1.7, "end");
  });

  test("point plays each pointing way (index, palm, gun, thumb) through the SDK", (): void => {
    const person = placePerson({ id: "a", person: "f-average", at: ORIGIN, compiler: compiler! });
    const target = worldAt({ x: 0.4, y: 1.4, z: 2 });
    for (const way of ["index", "palm", "gun", "thumb"] as const) {
      const played = playActs({
        seconds: 1.6, bodies: [{ ...person.body, fixed: true }], declarations: [person.declaration], compiler: compiler!,
        statements: [AutoMovieMotionSign.point({
          id: "points", from: STAGE_START, body: "a", side: "right", with: way, toward: target,
          arrives: 0.4, lasts: 0.4, back: 0.4, within: way === "palm" ? { aim: 4, palmUp: 45 } : { aim: 4 },
        })],
      });
      assertNear(played.second("points/stroke0"), 0.4, `${way} stroke0`);
      assertNear(played.second("points/left0"), 0.8, `${way} left0`);
      assertNear(played.second("points/end"), 1.2, `${way} end`);
      assert.ok(played.frame("a", "rightPalm", 0.6).position.y > played.frame("a", "rightPalm", 0).position.y + 0.1, `${way} raises hand`);
    }
  });

  test("size plays through the SDK and separates both palms by the stated metres", (): void => {
    const person = placePerson({ id: "a", person: "f-average", at: ORIGIN, compiler: compiler! });
    const played = playActs({
      seconds: 2.5, bodies: [{ ...person.body, fixed: true }], declarations: [person.declaration], compiler: compiler!,
      statements: [AutoMovieMotionSign.size({
        id: "measures", from: STAGE_START, body: "a", metres: 0.25, to: { metres: 0.45, arrives: 0.5 },
        fingers: "flat", place: { up: 0.1, ahead: 0.45 }, arrives: 0.5, lasts: 0.4, back: 0.4,
      })],
    });
    assertNear(played.second("measures/stroke0"), 0.5, "first size moment");
    assertNear(played.second("measures/stroke1"), 1.0, "second size moment");
    assertNear(played.second("measures/end"), 1.8, "end");
    const width0: number = distanceOf(played.frame("a", "leftPalm", 0.5).position, played.frame("a", "rightPalm", 0.5).position);
    const width1: number = distanceOf(played.frame("a", "leftPalm", 1.2).position, played.frame("a", "rightPalm", 1.2).position);
    assertNear(width0, 0.25, "initial palm separation", 0.03);
    assertNear(width1, 0.45, "updated palm separation", 0.03);
  });
});
