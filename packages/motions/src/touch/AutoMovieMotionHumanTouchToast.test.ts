import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanTouch,
} from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";

describe("toast with held glasses", () => {
  /**
   * Two guests toast with the glasses they hold: each brings its glass to the
   * other's and keeps it.
   *
   * A hand that holds a prop may move only by taking that prop over in a grip
   * window; any other use of it is refused ("highFive needs the right hand,
   * which holds g2"). The gallery's wine toast was refused this way while every
   * unit case toasted without a held glass.
   *
   * Two average men stand 0.6 m apart facing each other, each holding a wine
   * glass in the right hand by its `body` grip from the film's start, and each
   * toasts the other (`highFive` with `prop`).
   *
   * Scenarios:
   *
   * 1. The take plays: neither toast is refused.
   * 2. Each toast keeps its glass held in the right hand when it ends.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the custody rule, the scene it refused and the two guests' setup.
   * @evidence contracts/development/testing.md#behavioral-verification Plays both toasts through the public chain and performance with stock wine glasses held from the start.
   * @evidence contracts/development/testing.md#independent-expectations A toast must play, and the hand that brought a glass must still hold it.
   */
  test("each guest brings the glass it holds to the other's and keeps it", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const glass = (subject: string, holder: string): IAutoMovieMotionHumanProp => ({
      ...AutoMovieMotionHumanObject.prop(
        subject,
        AutoMovieArchetypeDrinkware.create({ kind: "wineGlass" }, 1),
        { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
      ),
      held: { subject: holder, side: "right", site: "body" },
    });
    const a = AutoMovieMotionHumanChain.subject("a").play({
      name: "highFive",
      template: AutoMovieMotionHumanTouch.highFive,
      params: { partner: "b", prop: "g1" },
    });
    const b = AutoMovieMotionHumanChain.subject("b").play({
      name: "highFive",
      template: AutoMovieMotionHumanTouch.highFive,
      params: { partner: "a", prop: "g2" },
    });

    // 1. It plays.
    const performance: AutoMovieMotionHumanPerformance =
      new AutoMovieMotionHumanPerformance({
        seed: "toast-held-glasses",
        performers: [
          { subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } },
          { subject: "b", body, at: { x: 0, y: 0, z: 0.6 }, yaw: 180, proficiency: { type: "level", level: "trained" } },
        ],
        props: [glass("g1", "a"), glass("g2", "b")],
        composition: a.with(b).node,
      });

    // 2. Each toast leaves its glass held in the right hand.
    for (const [subject, prop] of [["a", "g1"], ["b", "g2"]] as const) {
      const toast: IAutoMovieMotionHumanSegment | undefined = performance
        .segments(subject)
        .find((segment: IAutoMovieMotionHumanSegment): boolean => segment.name === "highFive");
      assert.ok(toast !== undefined, `${subject} toasts`);
      assert.ok(
        toast.motion.holds.some(
          (hold: IAutoMovieMotionHumanPreparedHold): boolean => hold.prop === prop && hold.side === "right",
        ),
        `${subject} keeps ${prop} in the right hand`,
      );
    }
  });
});
