import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedFits,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieResolvedBones,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import {
  prepareHumanPerformanceBones,
} from "../../../../../packages/motions/src/internal/human-performance-reading/prepareHumanPerformanceBones";
import { prepareClosePreparedPosture } from "../../../../../packages/motions/src/internal/prepared-track-sampling/prepareClosePreparedPosture";
import { prepareLayPreparedPosture } from "../../../../../packages/motions/src/internal/prepared-track-sampling/prepareLayPreparedPosture";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";
import { nclose } from "../../internal/nclose";

/**
 * The displayed goal writer reuses its prepared legs during a still window.
 *
 * Scenarios:
 *
 * 1. A plain read with both leg goals keeps the admitted joint and leg seed
 *    within [0.5, 1.5) action seconds. The arm remains a live goal.
 * 2. Before and at the end of the window the legs fit their live goals.
 * 3. Continuing a nearby frame or supplying only one leg goal bypasses reuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the stored leg joints and seed, window endpoints, continued reads and single-leg control.
 * @evidence contracts/development/testing.md#behavioral-verification Lays and closes a typed prepared posture with a supplied leg fit, then inspects the fitted joints and seeds inside and outside its window.
 * @evidence contracts/development/testing.md#independent-expectations The supplied left upper leg remains at 20 degrees in the still window and retains its seed. The 1.5 s endpoint releases it. Foot and hand goals start at the fixture's displayed joint points.
 */
export async function test_motions_perform_segment_legs(): Promise<void> {
  const { state, context } = await standingPerformanceState();
  const { body, entry } = context;
  const bones: IAutoMovieResolvedBones =
    prepareHumanPerformanceBones(state, "actor")(0);
  const goals: IAutoMovieMotionHumanPosture["limbs"] = {
    leftLeg: goal("leftFoot", "leftLowerLeg"),
    rightLeg: goal("rightFoot", "rightLowerLeg"),
    leftArm: goal("leftHand", "leftLowerArm"),
  };
  function goal(
    end: keyof typeof AutoMovieEngineBoneIndex,
    bend: keyof typeof AutoMovieEngineBoneIndex,
  ): IAutoMovieHumanLimbGoal {
    return {
      point: bones[AutoMovieEngineBoneIndex[end]]!.worldPosition,
      bend: bones[AutoMovieEngineBoneIndex[bend]]!.worldPosition,
    };
  }

  const seed: IAutoMovieSwivelSeed = { swivel: 12, branch: 0 };
  const fits: IAutoMovieMotionHumanPreparedFits = {
    near: () => ({}),
    legs: {
      start: 0.5,
      end: 1.5,
      joints: body.skeleton.bones.map(({ bone }) =>
        bone === "leftUpperLeg"
          ? { bone, flexion: 20, abduction: 1, twist: 2 }
          : undefined,
      ),
      seeds: { leftLeg: seed, rightLeg: null },
    },
  };
  const track: IAutoMovieMotionHumanPreparedPosture = {
    type: "posture",
    name: "legs-still",
    slot: 0,
    over: false,
    channels: ["leftLeg", "rightLeg", "leftArm"],
    driven: ["leftLeg", "rightLeg", "leftArm"],
    start: 0,
    end: 2,
    read: (t) => ({
      ...entry.posture,
      limbs: t === 1.25 ? { leftLeg: goals.leftLeg } : goals,
    }),
  };
  const lay = prepareLayPreparedPosture(body, track);
  const close = prepareClosePreparedPosture(body, track, fits, true);
  function at(t: number, continued = false): ReturnType<typeof close> {
    const { laid, posture } = lay(t, entry.posture);
    return close(t, posture, laid, continued ? {} : undefined);
  }
  const still = at(1);
  TestValidator.predicate(
    "a plain two-leg read keeps the admitted legs and still fits the arm",
    nclose(still.posture.joints.leftUpperLeg![0], 20, 1e-9) &&
      still.closed !== undefined &&
      still.closed.seeds.leftLeg === seed &&
      still.closed.goals.leftArm !== undefined,
  );
  TestValidator.predicate(
    "other reads fit live goals instead of reusing the admitted left leg",
    [at(0.2), at(1.5), at(1, true), at(1.25)].every(
      ({ closed }) => closed !== undefined && closed.seeds.leftLeg !== seed,
    ),
  );
}
