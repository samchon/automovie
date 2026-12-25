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
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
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
  count: 0, cycle: 0.5, keep: 1, back: 0.5,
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

  test("lowers periodic signs (count > 1) into verified goal cycles, keeps interval holds, and synchronizes fractional counts", (): void => {
    const wave = AutoMovieMotionSign.give({ id: "waves", from: STAGE_START, body: "a", side: "right", sign: "wave", times: timesOf("wave") });
    const waveCycle = findStatement(wave, "way", "sways", "way", "pass");
    assert.ok(waveCycle.type === "cycle");
    assert.deepEqual(waveCycle.until, { type: "passes", count: 3 });
    assert.deepEqual(waveCycle.period, { least: 0.38, most: 0.38 });
    // Hold after cycles (`!hasHalf && lasts !== 0`) must span the full `[cycleEnd, left]` interval.
    const holdGoal = findStatement(wave, "way", "holds", "way", "places0x0", "way", "arrives");
    assert.ok(holdGoal.type === "goal");
    assert.equal(holdGoal.when.type, "interval");

    // Fractional count `1.8` rounds to 4 half-cycles = 2 full cycles, matching `leaves`.
    const fractional = AutoMovieMotionSign.give({ id: "frac", from: STAGE_START, body: "a", side: "right", sign: "wave", times: timesOf("wave", { count: 1.8 }) });
    const fracCycle = findStatement(fractional, "way", "sways", "way", "pass");
    assert.ok(fracCycle.type === "cycle");
    assert.deepEqual(fracCycle.until, { type: "passes", count: 2 });
    const fracWay = findStatement(fractional, "way");
    assert.ok(fracWay.type === "group");
    assert.equal(fracWay.statements.some((statement) => statement.id === "tail"), false);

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
      times: timesOf("nod", { count: 2, keep: 1, lasts: 0, back: 0.3 }), face: { mouthSmileLeft: 0.5, mouthSmileRight: 0.5 },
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
          times: timesOf("nod", { count: 2, keep: 1, lasts: 0, back: 0.3 }), face: { mouthSmileLeft: 0.5, mouthSmileRight: 0.5 },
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
      times: { arrives: 0.3, count: 2, cycle: 0.4, lasts: 0.2, back: 0.3 },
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
      times: { arrives: 0.3, count: 2, cycle: 0.4, lasts: 0, back: 0.3 },
    };
    const group = AutoMovieMotionSign.give({ id: "curls", from: STAGE_START, body: "a", side: "right", sign: farOnlyFingers, times: timesOf(farOnlyFingers) });
    const way = findStatement(group, "way");
    assert.ok(way.type === "group");
    assert.equal(way.statements.some((statement) => statement.id === "sways" || statement.id === "fingers"), false);
    const strokes = findStatement(group, "way", "strokes", "way");
    assert.ok(strokes.type === "group");
    assert.ok(strokes.statements.some((statement) => statement.id === "shape1"));
  });
});
