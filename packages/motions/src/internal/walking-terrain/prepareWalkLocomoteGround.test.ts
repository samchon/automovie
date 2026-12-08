import { nclose, throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import type {
  IWalkLocomoteGroundContext,
} from "./IWalkLocomoteGroundContext";
import type {
  IWalkLocomoteGroundGround,
} from "./IWalkLocomoteGroundGround";
import type {
  IWalkLocomoteSwingsSwing,
} from "./IWalkLocomoteSwingsSwing";
import type {
  IWalkStepFootScheduled,
} from "../walk-step-schedule/IWalkStepFootScheduled";
import { WALK_TICK } from "../locomotion/WALK_TICK";
import {
  prepareWalkLocomoteGround,
} from "./prepareWalkLocomoteGround";
import { runGait } from "../gait-admission/runGait";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";

/**
 * Ground preparation reads only completed swing claims and keeps each plan independent.
 *
 * Scenarios:
 *
 * 1. The right stance leaves while the left foot is already airborne. Reenter
 *    preparation at the first right stance read, then finish the outer plan.
 * 2. Between both toe-offs and both landings, sample the two plans out of order.
 *    Each pelvis lowers by the larger of its two constant airborne claims,
 *    with two claim evaluations per swing during preparation.
 * 3. A right swing exposed during the first left stance read still refuses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains the swing order, reentrant preparation, double-flight playback, and missing-claim refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the ground preparation owner with a two-swing schedule and reenters it through the authored root reader.
 * @evidence contracts/development/testing.md#independent-expectations The scheduled toe-offs fix the first stance reads. With both feet in flight and rounding disabled, the pelvis lowers by the maximum of the supplied claims and zero.
 */
describe("prepareWalkLocomoteGround", () => {
  test("reads only completed swing claims and keeps each plan independent", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const left: IWalkLocomoteSwingsSwing = {
      side: "left",
      place: 0,
      off: 0.5,
      on: 1.5,
    };
    const right: IWalkLocomoteSwingsSwing = {
      side: "right",
      place: 0,
      off: 0.75,
      on: 1.75,
    };
    const gait: IWalkLocomoteGroundContext["gait"] = runGait("run");
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    function stance(side: AutoMovieHumanSide): IWalkStepFootScheduled {
      return {
        placement: {
          ankle: body.rest[AutoMovieEngineBoneIndex[`${side}Foot`]]!,
          rotation: AutoMovieEngineQuaternion.identity(),
        },
        toes: 0,
      };
    }
    function foot(side: AutoMovieHumanSide, t: number): IWalkStepFootScheduled {
      const { off, on, place }: IWalkLocomoteSwingsSwing =
        side === "left" ? left : right;
      const planted: IWalkStepFootScheduled = stance(side);
      return t < off || t >= on
        ? planted
        : { ...planted, swing: { off, on, place, u: (t - off) / (on - off) } };
    }
    const steps: IWalkLocomoteGroundContext["steps"] = {
      end: 2,
      lastLanding: { left: left.on, right: right.on },
      events: [],
      stances: [],
      opening: { lead: "left", turning: 0, end: 0 },
      rockers: { left: [], right: [] },
      walked: [],
      root: () => origin,
      yaw: () => 0,
      phase: () => 0,
      amount: () => 0,
      foot,
    };
    let outerClaims: number = 0;
    let nestedClaims: number = 0;
    const context: IWalkLocomoteGroundContext = {
      body,
      gait,
      steps,
      root: steps.root,
      pelvis: () => [0, 0, 0],
      claim: (_hip, ankle): number => {
        ++outerClaims;
        return ankle.x < 0 ? 0.04 : 0.02;
      },
      support: undefined,
      scheduled: (side) => () => stance(side),
    };
    function prepare(input: IWalkLocomoteGroundContext): IWalkLocomoteGroundGround {
      return prepareWalkLocomoteGround(input, [left, right], {
        left: [0],
        right: [1],
      });
    }
    const reads: number[] = [];
    let nested: IWalkLocomoteGroundGround | undefined;
    const outer: IWalkLocomoteGroundGround = prepare({
      ...context,
      root: (t) => {
        reads.push(t);
        if (t === right.off - WALK_TICK && nested === undefined)
          nested = prepare({
            ...context,
            claim: (): number => {
              ++nestedClaims;
              return 0.06;
            },
          });
        return origin;
      },
    });
    const first: readonly number[] = [
      left.off - WALK_TICK,
      left.off - 2 * WALK_TICK,
      left.off,
      left.on,
      right.off - WALK_TICK,
      right.off - 2 * WALK_TICK,
      right.off,
      right.on,
    ];
    assert.ok(first.every((t, i) => nclose(reads[i]!, t, 1e-12)) && nested !== undefined, "preparation completes each pair of stance reads before constructing its claim");

    const prepared: number[] = [outerClaims, nestedClaims];
    for (const t of [1.375, 1.125, 1.25, 1.375]) {
      const feet: Record<AutoMovieHumanSide, IWalkStepFootScheduled> = {
        left: foot("left", t),
        right: foot("right", t),
      };
      assert.ok(nclose(outer.settle(t, feet).root.y, -0.04, 1e-3) &&
          nclose(nested!.settle(t, feet).root.y, -0.06, 1e-3), `both plans keep their double-flight lowering at ${t} s`);
    }
    assert.deepStrictEqual([4, 4], prepared, "preparation evaluates both ends of every claim");
    assert.deepStrictEqual(prepared, [
      outerClaims,
      nestedClaims,
    ], "playback reuses the prepared claims");

    assert.ok(throwsError(
        () =>
          prepare({
            ...context,
            steps: {
              ...steps,
              foot: (side, t) =>
                foot(side, side === "right" && t === left.off - WALK_TICK ? 1 : t),
            },
          }),
        "walkLocomoteGround: the right swing from 0.75 s is not prepared.",
      ), "an unprepared future swing refuses at the first stance read");
  });
});
