import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStrike,
} from "../index";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../internal/test/motions/motionActionContext";

describe("striking target refusal", () => {
  /**
   * Refuse a targetless staged limb strike on the public target parameter.
   *
   * Scenarios:
   *
   * 1. Knee, close and foot strikes report a parameter refusal on `at` when
   *    the target is `none`.
   */
  test("Refuse a targetless staged limb strike on the public target parameter", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const params: { at: IAutoMovieMotionTarget } = { at: { kind: "none" } };
    const context: IAutoMovieMotionHumanActionContext<typeof params> =
      motionActionContext(body, params);

    for (const [name, prepare] of [
      ["knee", () => AutoMovieMotionHumanStrike.knee(context)],
      [
        "closeStrike",
        () =>
          AutoMovieMotionHumanStrike.closeStrike({
            ...context,
            params: { ...params, technique: "horizontalElbow" },
          }),
      ],
      [
        "footStrike",
        () =>
          AutoMovieMotionHumanStrike.footStrike({
            ...context,
            params: { ...params, technique: "side" },
          }),
      ],
    ] as const) {
      const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
        AutoMovieMotionHumanRefusal,
        prepare,
      );
      assert.deepStrictEqual([refusal?.kind, refusal?.axis, refusal?.value], ["parameter", "at", "none"], `${name} requires a target`);
    }
  });
});

/**
 * Each striker's knee delivery is their own, varied by the take and spread by
 * skill (#4875).
 *
 * Scenarios:
 *
 * 1. The same seed and skill replay the same delivery time.
 * 2. Another take seed draws another delivery time.
 * 3. Over the same six seeds a novice's delivery varies more, relative to its
 *    mean, than an elite's: the drawn scatter is 7 % against 2.5 % of the
 *    round kick's chamber-and-extension time (Gavagan and Sayers 2017).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the drawn delivery, the replay, and the seed and skill dependence.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the public knee template on seeded contexts and reads the plan's reported variations.
 * @evidence contracts/development/testing.md#independent-expectations Replay and seed dependence compare plans with each other; the skill comparison reads each sample's own coefficient of variation, independent of the nominal values.
 */
describe("knee variation", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const target: IAutoMovieMotionTarget = {
    kind: "point",
    frame: "world",
    at: { x: 0, y: 0.9, z: 0.5 },
  };

  /** The drawn delivery of the knee drive, seconds. */
  function delivery(seed: string, p: number): number {
    const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanStrike.knee({
      ...motionActionContext(body, { at: target }, { seed }),
      skill: motionActionContext.skill(p, seed),
    });
    const use = motion.variations?.find((u) => u.key === "kick.delivery");
    assert.ok(use !== undefined, "the knee's delivery is drawn and reported");
    return use.value;
  }

  test("replays the same delivery for the same seed and skill", () => {
    assert.equal(delivery("take", 2 / 3), delivery("take", 2 / 3));
  });

  test("draws another delivery under another take seed", () => {
    assert.notEqual(delivery("take-a", 2 / 3), delivery("take-b", 2 / 3));
  });

  test("scatters a novice's delivery more than an elite's", () => {
    const spread = (p: number): number => {
      const values: number[] = Array.from({ length: 6 }, (_, i: number): number => delivery(`spread-${i}`, p));
      const mean: number = values.reduce((sum: number, v: number): number => sum + v, 0) / values.length;
      const variance: number = values.reduce((sum: number, v: number): number => sum + (v - mean) ** 2, 0) / values.length;
      return Math.sqrt(variance) / mean;
    };
    const novice: number = spread(0);
    const elite: number = spread(1);
    assert.ok(novice > elite, `novice ${novice} elite ${elite}`);
  });
});
