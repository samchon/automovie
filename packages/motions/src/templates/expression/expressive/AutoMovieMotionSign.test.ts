import type { IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SIGNS } from "../../../internal/sign/SIGNS";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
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

describe("Signs by their names", (): void => {
  test("pointing with an open palm aims world-up via an aligned palm frame", (): void => {
    const group = AutoMovieMotionSign.point({
      id: "points",
      from: STAGE_START,
      body: "a",
      side: "right",
      with: "palm",
      toward: { type: "body", body: "target" },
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
      times: { lasts: at("cue") },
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

  test("lowers repeated periodic signs (count > 1) to reach repeat and posture groove cycles", (): void => {
    const wave = AutoMovieMotionSign.give({ id: "waves", from: STAGE_START, body: "a", side: "right", sign: "wave" });
    const waveCycle = findStatement(wave, "way", "sways", "way", "pass");
    assert.ok(waveCycle.type === "cycle");
    assert.deepEqual(waveCycle.until, { type: "passes", count: 3 });
    assert.deepEqual(waveCycle.period, { least: 0.38, most: 0.38 });

    const beckon = AutoMovieMotionSign.give({ id: "beckons", from: STAGE_START, body: "a", side: "right", sign: "beckon" });
    const beckonReach = findStatement(beckon, "way", "sways", "way", "pass");
    const beckonFingers = findStatement(beckon, "way", "fingers", "way", "pass");
    assert.ok(beckonReach.type === "cycle");
    assert.ok(beckonFingers.type === "cycle");
    assert.deepEqual(beckonFingers.until, { type: "passes", count: 2 });

    const nodSteady = AutoMovieMotionSign.give({ id: "nods", from: STAGE_START, body: "a", side: "right", sign: "nod", times: { count: 3, keep: 1 } });
    const nodCycle = findStatement(nodSteady, "way", "bends", "way", "pass");
    assert.ok(nodCycle.type === "cycle");
    assert.deepEqual(nodCycle.until, { type: "passes", count: 3 });

    const cut = AutoMovieMotionSign.give({ id: "cuts", from: STAGE_START, body: "a", side: "right", sign: "cutTake" });
    const cutCycle = findStatement(cut, "way", "sways", "way", "pass");
    assert.ok(cutCycle.type === "cycle");
    assert.deepEqual(cutCycle.until, { type: "passes", count: 2 });
    const cutTail = findStatement(cut, "way", "tail");
    assert.equal(cutTail.type, "group");
  });
});
