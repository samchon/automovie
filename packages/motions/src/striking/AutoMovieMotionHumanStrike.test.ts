import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFootStrike,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanStrike,
} from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../internal/test/motions/motionActionContext";
import { variationBand } from "../internal/test/motions/variationBand";
import { readMotionFinding } from "../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../internal/test/motions/requireMotionValue";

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
    ] as const) {
      const refusal: ReturnType<typeof readMotionFinding> = readMotionFinding(prepare());
      assert.deepStrictEqual([refusal?.kind, refusal?.axis, refusal?.value], ["parameter", "at", "none"], `${name} requires a target`);
    }
    const foot = readMotionFinding(AutoMovieMotionHumanStrike.footStrike({
      ...context,
      params: { ...params, technique: "side" },
    }));
    assert.deepStrictEqual([foot.kind, foot.path, foot.value], ["parameter", "at", "none"], "footStrike requires a target");
  });
});

/**
 * A foot strike's spin and jump through the public template.
 *
 * Scenarios:
 *
 * 1. A spun hook kick reaches its impact a whole delivery later than the same
 *    take's plain hook, as a spin adds as much again.
 * 2. A jumped side kick keeps the plain kick's impact instant, with the root
 *    at the flight's apex, a quarter of the leg over its takeoff, and the
 *    support foot off the floor.
 */
describe("foot strike spin and jump", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const trunk: IAutoMovieMotionTarget = { kind: "point", frame: "world", at: { x: 0, y: 1, z: 0.8 } };

  /** The plan and its world bones at an action second, for one take. */
  function kick(params: Omit<IAutoMovieMotionHumanFootStrike.IParams, "at">): {
    plan: IAutoMovieMotionHumanPrepared;
    impact: number;
    bones: (t: number) => IAutoMovieResolvedBones;
    height: (t: number) => number;
  } {
    const context = motionActionContext(body, { ...params, at: trunk }, { seed: "foot-strike-options" });
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanStrike.footStrike(context));
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
    const display = motionActionContext.prepareDisplay(body);
    const impact: number | undefined = plan.events.find(({ name }) => name === "impact")?.time;
    assert.ok(impact !== undefined, "the foot strike names its impact");
    return {
      plan,
      impact,
      bones: (t: number) => display(read(t, [], undefined, context.entry.posture)).bones,
      height: (t: number) => read(t, [], undefined, context.entry.posture).root.y,
    };
  }

  /** A bone's world point, copied out of the reused pose. */
  function at(bones: IAutoMovieResolvedBones, bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    const { x, y, z } = bones[AutoMovieCoreBoneIndex[bone]]!.worldPosition;
    return { x, y, z };
  }

  test("a spin adds a whole delivery before the impact", () => {
    const plain = kick({ technique: "hook" });
    const spun = kick({ technique: "hook", spin: true });
    assert.ok(Math.abs(spun.impact - 2 * plain.impact) <= 1e-9, `spun ${spun.impact} s, plain ${plain.impact} s`);
  });

  test("a jump lifts the root a quarter leg at the impact and the support foot off the floor", () => {
    const plain = kick({ technique: "side", leg: "lead" });
    const jumped = kick({ technique: "side", leg: "lead", jump: true });
    assert.ok(Math.abs(jumped.impact - plain.impact) <= 1e-9, `jumped ${jumped.impact} s, plain ${plain.impact} s`);
    // The flight's apex stands over its takeoff, the root where the kick launched.
    const lift: number = jumped.height(jumped.impact) - jumped.height(0);
    const apex: number = 0.25 * (body.measure.thigh + body.measure.shank);
    assert.ok(Math.abs(lift - apex) <= 1e-9, `the root rises ${lift} m against the ${apex} m apex`);
    // The support foot is the one the plain kick keeps lower at its impact.
    const planted: IAutoMovieResolvedBones = plain.bones(plain.impact);
    const support: AutoMovieHumanoidBone = at(planted, "leftFoot").y < at(planted, "rightFoot").y ? "leftFoot" : "rightFoot";
    const raised: number = at(jumped.bones(jumped.impact), support).y - at(plain.bones(plain.impact), support).y;
    assert.ok(raised > 0.5 * apex, `the support foot rises ${raised} m at the impact`);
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
 * 4. At a novice's, a trained and an elite skill each draw lies within the
 *    cited delivery at that skill and its scatter there.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the drawn delivery, the replay, the seed and skill dependence and the cited band.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the public knee template on seeded contexts and reads the plan's reported variations.
 * @evidence contracts/development/testing.md#independent-expectations Replay and seed dependence compare plans with each other; the skill comparison reads each sample's own coefficient of variation; the band is computed from the cited figures written here, not from the plan.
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
    const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanStrike.knee({
      ...motionActionContext(body, { at: target }, { seed }),
      skill: motionActionContext.skill(p, seed),
    }));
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

  test("draws each delivery within the cited delivery's scatter at the skill", () => {
    // Gavagan and Sayers 2017: the round kick's 0.074 s preparation and its
    // chamber and extension, 25 % of the 1.02 s execution, 1.06 times slower
    // at novice, scattered 7 % at novice and 2.5 % at elite.
    const elite: number = 0.074 + 0.25 * 1.02;
    for (const p of [0, 2 / 3, 1]) {
      const [shortest, longest] = variationBand(p, elite * 1.06, elite, [0.07, 0.025]);
      for (let i: number = 0; i < 6; ++i) {
        const drawn: number = delivery(`band-${i}`, p);
        assert.ok(shortest <= drawn && drawn <= longest, `skill ${p}: the drawn ${drawn} s delivery lies within [${shortest}, ${longest}] s`);
      }
    }
  });
});
