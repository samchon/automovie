import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionTargetPerson,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanDominance,
  AutoMovieMotionHumanStageFight,
  AutoMovieMotionHumanTouch,
  AutoMovieMotionHumanVariation,
} from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";
import { syntheticHumanPlan } from "../internal/test/motions/synthetic/syntheticHumanPlan";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

/** Performer `a` before partner `b`, who stands 0.55 m ahead facing it. */
async function facing<P extends object>(
  params: P,
  seed: string = "stage-fight",
): Promise<IAutoMovieMotionHumanActionContext<P>> {
  const body: IAutoMovieMotionHumanBody = await BODY;
  const partner = motionActionContext(body, {}, {
    subject: "b",
    at: { x: 0, y: 0, z: 0.55 },
    yaw: 180,
  });
  return motionActionContext(body, params, {
    seed,
    partners: [
      {
        subject: "b",
        body,
        plan: syntheticHumanPlan({
          duration: 4,
          posture: partner.entry.posture,
        }),
      },
    ],
  });
}

/** The plan's data a row and its base command must share. */
function shape(motion: IAutoMovieMotionHumanPrepared): unknown {
  return {
    end: motion.end,
    decisive: motion.decisive,
    events: motion.events.map(({ name, time }) => [name, time]),
    contacts: motion.contacts.map(({ kind, part, start, end }) => [
      kind,
      part,
      start,
      end,
    ]),
  };
}

/** `b`'s region. */
function on(region: IAutoMovieMotionTargetPerson["region"]): IAutoMovieMotionTargetPerson {
  return { kind: "person", subject: "b", region };
}

/**
 * Each open-hand strike is a touch row.
 *
 * Scenarios:
 *
 * 1. A slap and a backhand plan as one tap of the palm or the hand's back
 *    swung across the cheek.
 * 2. A poke plans as the forefinger's taps, as many as asked.
 * 3. A shove plans as one press of the palm on the sternum.
 * 4. Each row strikes with the performer's dominant hand when none is named.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each row and the touch parameters it fixes.
 * @evidence contracts/development/testing.md#behavioral-verification Each public row is called on an in-memory standing entry facing a standing partner and its plan is read.
 * @evidence contracts/development/testing.md#independent-expectations Each row's plan is compared with the touch command's plan for the parameters written in the test.
 */
describe("AutoMovieMotionHumanStageFight rows", () => {
  // Skipped until #4994: motion-core's arm trajectory planner finds no clear path for
  // a touch on a partner's face or chest at 0.55 m (the forearm through
  // the toucher's own chest, the hand through the partner's forearm).
  test.skip("Each open-hand strike is a touch row", async () => {
    const rows: readonly [
      string,
      (context: IAutoMovieMotionHumanActionContext<never>) => IAutoMovieMotionHumanPrepared,
      Omit<IAutoMovieMotionHumanTouch.IParams, "target">,
      IAutoMovieMotionTargetPerson,
      object,
    ][] = [
      ["slap", AutoMovieMotionHumanStageFight.slap, { effector: "palm", kind: "tap", count: 1, tangent: "across" }, on("cheekLeft"), {}],
      ["backhand", AutoMovieMotionHumanStageFight.backhand, { effector: "handBack", kind: "tap", count: 1, tangent: "across" }, on("cheekRight"), {}],
      ["poke", AutoMovieMotionHumanStageFight.poke, { effector: "forefinger", kind: "tap", count: 2 }, on("chestLeft"), { count: 2 }],
      ["shove", AutoMovieMotionHumanStageFight.shove, { effector: "palm", kind: "press", count: 1 }, on("sternum"), {}],
    ];
    for (const [name, row, fixed, target, given] of rows) {
      const context = await facing({ target, ...given });
      assert.deepEqual(
        shape(row(context as IAutoMovieMotionHumanActionContext<never>)),
        shape(
          AutoMovieMotionHumanTouch.touch({
            ...context,
            params: {
              target,
              ...fixed,
              hand: AutoMovieMotionHumanDominance.hand(context),
            },
          }),
        ),
        name,
      );
    }
  });
});

/**
 * A slap aims within the struck region by the performer's seeded strike
 * offset.
 *
 * Scenarios:
 *
 * 1. Under a manner variation, the slap is the touch aimed at the region's
 *    point moved by the seeded strike offset keyed `slap`.
 * 2. The same seed replays the same plan.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the aim's draw and its replay.
 * @evidence contracts/development/testing.md#behavioral-verification The public row is called on an in-memory entry facing a standing partner and its plan is read.
 * @evidence contracts/development/testing.md#independent-expectations The expected aim is drawn in the test from the public variation owner and laid on the touch.
 */
describe("AutoMovieMotionHumanStageFight aim", () => {
  // Skipped until #4994: motion-core's arm trajectory planner finds no clear path for
  // a touch on a partner's face or chest at 0.55 m (the forearm through
  // the toucher's own chest, the hand through the partner's forearm).
  test.skip("A slap aims within the struck region by the performer's seeded strike offset", async () => {
    const target: IAutoMovieMotionTargetPerson = on("cheekLeft");
    const context = await facing(
      { target, manner: { variation: 1 } },
      "stage-fight-aim",
    );
    const offset = AutoMovieMotionHumanVariation.strike(context, {
      key: "slap",
      radius:
        context.performer("b").body.surfaces.regions.cheekLeft.radius ?? 0,
      scatter: 0,
      manner: { variation: 1 },
    });
    const slap: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanStageFight.slap(context);
    assert.deepEqual(
      shape(slap),
      shape(
        AutoMovieMotionHumanTouch.touch({
          ...context,
          params: {
            target: { ...target, tangent: offset },
            manner: { variation: 1 },
            effector: "palm",
            kind: "tap",
            count: 1,
            tangent: "across",
            hand: AutoMovieMotionHumanDominance.hand(context),
          },
        }),
      ),
    );
    assert.deepEqual(
      shape(AutoMovieMotionHumanStageFight.slap(context)),
      shape(slap),
      "the seed replays",
    );
  });
});
