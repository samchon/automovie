import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefend,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import { AutoMovieMotionHumanStrike } from "../../striking/AutoMovieMotionHumanStrike";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { STRIKING_DISCIPLINE } from "./STRIKING_DISCIPLINE";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

/**
 * A punch from `a` at `b`'s face, a jab unless `punch` names another or a
 * `row` is placed instead, and `b`'s defence against `against`.
 */
function defend(
  body: IAutoMovieMotionHumanBody,
  params: IAutoMovieMotionHumanDefend.IParams,
  punch: Pick<IAutoMovieMotionHumanPunch.IParams, "technique" | "hand"> = { technique: "straight" },
  row?: "jab",
): IAutoMovieMotionHumanSegment {
  const face: (subject: string) => IAutoMovieMotionTarget = (subject) => ({
    kind: "person",
    subject,
    region: "face",
  });
  const guarded = AutoMovieMotionHumanChain.subject("a").play({
    name: "guard",
    template: AutoMovieMotionHumanStrike.guard,
    params: { duration: 0.8, facing: face("b") },
    anchor: "stance",
  });
  const struck: typeof guarded =
    row === undefined
      ? guarded.play({
          name: "punch",
          template: AutoMovieMotionHumanStrike.punch,
          params: { ...punch, at: face("b") },
          anchor: "jab",
          discipline: STRIKING_DISCIPLINE,
        })
      : guarded.play({
          name: row,
          template: AutoMovieMotionHumanStrike[row],
          params: { at: face("b") },
          anchor: "jab",
          discipline: STRIKING_DISCIPLINE,
        });
  const performance: IAutoMovieMotionHumanPerformance.IView = new AutoMovieMotionHumanPerformance({
    seed: "defend",
    performers: (["a", "b"] as const).map((subject) => ({
      subject,
      body,
      at: { x: 0, y: 0, z: subject === "a" ? 0 : 0.75 },
      yaw: subject === "a" ? 0 : 180,
      proficiency: { type: "level", level: "trained" } as const,
    })),
    composition: struck.with(
      AutoMovieMotionHumanChain.subject("b")
        .play({
          name: "guard",
          template: AutoMovieMotionHumanStrike.guard,
          params: { duration: 0.8, facing: face("a") },
        })
        .play({ name: "defend", template: AutoMovieMotionHumanStrike.defend, params }),
    ).node,
  });
  return performance.segments("b").find((segment) => segment.name === "defend")!;
}

/** An event's second on the defence's clock. */
function at(segment: IAutoMovieMotionHumanSegment, name: string): number {
  const time: number | undefined = segment.motion.events.find((event) => event.name === name)?.time;
  assert.ok(time !== undefined, `no ${name} event`);
  return time;
}

describe("prepareHumanStrikeDefend", () => {
  // A reactive cover is too slow to be even late against a jab, whose
  // preparation shows the least; a rear hook shows more and leaves the time.
  test("sets a late cover after a rear hook's contact, within half its movement", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const late: IAutoMovieMotionHumanSegment = defend(
      body,
      { kind: "cover", against: "jab", outcome: "late" },
      { technique: "hook", hand: "rear" },
    );
    const movement: number = at(late, "set") - at(late, "read");
    const margin: number = at(late, "contact") - at(late, "set");
    assert.ok(movement > 0, `movement ${movement}`);
    assert.ok(margin < 0 && margin > -movement / 2, `margin ${margin} over ${movement}`);
  });

  test("refuses an in-time cover no reaction to a jab can reach", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    assert.throws(
      () => defend(body, { kind: "cover", against: "jab", outcome: "inTime" }),
      (error: unknown) =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis.endsWith("outcome"),
    );
  });

  // A row is read as the strike it fixes: the jab row is the lead straight,
  // whose preparation shows too little for even a late cover.
  test("reads the jab row as the lead straight it fixes", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    for (const row of [undefined, "jab"] as const)
      assert.throws(
        () => defend(body, { kind: "cover", against: "jab", outcome: "late" }, undefined, row),
        (error: unknown) =>
          error instanceof AutoMovieMotionHumanRefusal && error.axis.endsWith("outcome"),
        row ?? "punch",
      );
  });

  test("refuses a defence against an action that is no strike", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    assert.throws(
      () => defend(body, { kind: "cover", against: "stance" }),
      (error: unknown) =>
        error instanceof AutoMovieMotionHumanRefusal ||
        (error instanceof Error && error.message.includes("against")),
    );
  });
});
