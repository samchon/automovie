import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { lieDownPoses } from "../../../../../packages/motions/src/compose/floor/lieDownPoses";
import { getUp } from "../../../../../packages/motions/src/floor/internal/getUp";
import { lieDown } from "../../../../../packages/motions/src/floor/internal/lieDown";
import { logRoll } from "../../../../../packages/motions/src/floor/internal/logRoll";
import { turnOver } from "../../../../../packages/motions/src/floor/internal/turnOver";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * The floor laws' timing varies with the take's seed through the performer's
 * draws, replays exactly for one seed, and refuses the same way for any seed.
 *
 * On an m-average performer, for a turn over and a log roll from lying on the
 * back, a lie down from standing and a rise from lying on the back:
 *
 * 1. Two seeds give plans of different durations.
 * 2. One seed planned twice gives the same duration and the same posture at
 *    the middle second.
 * 3. A refusal (a negative hold, a zero count of half turns) is raised for
 *    either seed, on the same axis.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the seeded variation, the replay and the seed-free refusal.
 * @evidence contracts/development/testing.md#behavioral-verification The checks plan each law under two seeds and compare durations, postures and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The expectations are relations between the same law's plans: different under different seeds, identical under one seed, refused alike.
 */
export async function test_motions_floor_variation(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const lying: Pick<IAutoMovieMotionHumanEntryState, "posture" | "base"> = {
    posture: {
      ...lieDownPoses.POSES.supine,
      ...AutoMovieMotionHumanPose.lying({ yaw: 0, turn: 0 }),
      root: { x: 0, y: 0.12, z: 0 },
      limbs: {},
    } satisfies IAutoMovieMotionHumanPosture,
    base: { kind: "lying" },
  };
  function plan<P extends object>(
    law: IAutoMovieMotionHumanActionLaw<P>,
    params: P,
    seed: string,
    entry?: Pick<IAutoMovieMotionHumanEntryState, "posture" | "base">,
  ): IAutoMovieMotionHumanActionPlan {
    const context: IAutoMovieMotionHumanActionContext<P> = motionActionContext<P>(
      body,
      params,
      { ...(entry ?? {}), seed },
    );
    return law.plan(context);
  }
  function refusedOn(axis: string, build: () => unknown): boolean {
    try {
      build();
    } catch (error: unknown) {
      return error instanceof AutoMovieMotionHumanRefusal && error.axis === axis;
    }
    return false;
  }
  const cases: readonly [string, (seed: string) => IAutoMovieMotionHumanActionPlan][] = [
    ["turn over", (seed) => plan(turnOver, { to: "lateralLeft" }, seed, lying)],
    [
      "log roll",
      (seed) =>
        plan(logRoll, { toward: "left", type: "halfTurns", halfTurns: 2 }, seed, lying),
    ],
    ["lie down", (seed) => plan(lieDown, { kind: "supine" }, seed)],
    ["get up", (seed) => plan(getUp, {}, seed, lying)],
  ];
  for (const [name, planned] of cases) {
    const a: IAutoMovieMotionHumanActionPlan = planned("a");
    const b: IAutoMovieMotionHumanActionPlan = planned("b");
    const again: IAutoMovieMotionHumanActionPlan = planned("a");
    TestValidator.predicate(`${name}: another seed times it differently`, a.duration !== b.duration);
    TestValidator.predicate(
      `${name}: one seed replays`,
      a.duration === again.duration &&
        JSON.stringify(a.posture(a.duration / 2)) ===
          JSON.stringify(again.posture(again.duration / 2)),
    );
  }
  for (const seed of ["a", "b"])
    TestValidator.predicate(
      `refusals do not depend on the seed (${seed})`,
      refusedOn("hold", () => plan(lieDown, { kind: "supine", hold: -1 }, seed)) &&
        refusedOn("halfTurns", () =>
          plan(logRoll, { toward: "left", type: "halfTurns", halfTurns: 0 }, seed, lying),
        ),
    );
}
