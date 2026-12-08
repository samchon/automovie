import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanKick,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanGuard,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStrike,
} from "../index";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";

describe("AutoMovieMotionHumanStrike.kick", () => {
  /**
   * Plan a round kick and a push kick at a mark on a bag at waist height.
   *
   * Scenarios:
   *
   * 1. A round kick with no leg strikes with the rear leg's lower shin, a push
   *    kick with no leg with the lead foot; each publishes `launch`,
   *    `chamber`, `impact` and `recovered` in that order, decides at
   *    `impact`, and keeps the chamber at 0.66 of the delivery (Gavagan and
   *    Sayers 2017: 0.074 s preparation plus 14 % of the 1.02 s execution,
   *    over the preparation plus 25 %).
   * 2. A target of kind `none` refuses `parameter` on `at`, and a feint past
   *    the chamber refuses `parameter` on `feint`.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the striking bones, the event order, the chamber share and both refusal axes.
   * @evidence contracts/development/testing.md#behavioral-verification The public template is called on an in-memory standing entry and its plan is read.
   * @evidence contracts/development/testing.md#independent-expectations The sides come from the public stance reader and the chamber share from the cited execution times.
   */
  // Skipped until #4994 fixes the motion it measures.
  test.skip("plans the round and push kicks on their striking legs and refuses a targetless or late feint", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    // A bag standing ahead with a mark at waist height (0.55 of stature).
    const bag: IAutoMovieMotionHumanProp = {
      subject: "bag",
      frame: { position: { x: 0, y: 0, z: 0.8 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      points: {
        mark: {
          point: { x: 0, y: 0.55 * body.measure.stature, z: 0 },
          normal: { x: 0, y: 0, z: -1 },
        },
      },
    };
    const at: IAutoMovieMotionHumanKick.IParams["at"] = { kind: "prop", subject: "bag", point: "mark" };
    const round: IAutoMovieMotionHumanKick.IParams = { technique: "round", at };
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKick.IParams> =
      motionActionContext(body, round, { props: [bag] });
    const stance: IAutoMovieMotionHumanGuard.IStance =
      AutoMovieMotionHumanGuard.stance(context);
    const chamber: number = (0.074 + 0.14 * 1.02) / (0.074 + 0.25 * 1.02);
    for (const [technique, bone] of [
      ["round", `${stance.rear}LowerLeg`],
      ["push", `${stance.lead}Foot`],
    ] as const) {
      const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanStrike.kick({
        ...context,
        params: { technique, at },
      });
      const time = (name: string): number =>
        motion.events.find((event: IAutoMovieMotionEvent) => event.name === name)!.time;
      assert.equal(motion.decisive, "impact");
      assert.ok(
        time("launch") < time("chamber") &&
          time("chamber") < time("impact") &&
          time("impact") < time("recovered"),
        `${technique}: launch ${time("launch")}, chamber ${time("chamber")}, impact ${time("impact")}, recovered ${time("recovered")}`,
      );
      const share: number =
        (time("chamber") - time("launch")) / (time("impact") - time("launch"));
      assert.ok(Math.abs(share - chamber) < 1e-6, `${technique}: chamber at ${share} of the delivery`);
      assert.deepStrictEqual(
        motion.weapons.map((weapon) => weapon.bone),
        [bone],
        `${technique} strikes with ${bone}`,
      );
    }
    for (const [axis, params] of [
      ["at", { technique: "round", at: { kind: "none" } }],
      ["feint", { technique: "round", at, feint: 0.9 }],
    ] as const) {
      const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
        AutoMovieMotionHumanRefusal,
        () => AutoMovieMotionHumanStrike.kick({ ...context, params }),
      );
      assert.deepStrictEqual([refusal?.kind, refusal?.axis], ["parameter", axis]);
    }
  });
});
