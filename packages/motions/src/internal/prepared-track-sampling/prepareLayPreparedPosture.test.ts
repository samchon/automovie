import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedFits,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieResolvedBones,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";
import {
  prepareHumanPerformanceBones,
} from "../human-performance-reading/prepareHumanPerformanceBones";
import { prepareClosePreparedPosture } from "./prepareClosePreparedPosture";
import { prepareLayPreparedPosture } from "./prepareLayPreparedPosture";
import { standingPerformanceState } from "../test/motions/standingPerformanceState";

/**
 * The displayed goal writer reuses its prepared legs during a still window.
 *
 * Scenarios:
 *
 * 1. A plain read with both leg goals keeps the admitted joint and leg seed
 *    within [0.5, 1.5) action seconds. The arm remains a live goal.
 * 2. Before and at the end of the window the legs fit their live goals.
 * 3. Continuing a nearby frame or supplying only one leg goal bypasses reuse.
 */
describe("prepareLayPreparedPosture", () => {
  test("reuses the prepared legs through a still window", async () => {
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
      end: keyof typeof AutoMovieCoreBoneIndex,
      bend: keyof typeof AutoMovieCoreBoneIndex,
    ): IAutoMovieHumanLimbGoal {
      return {
        point: bones[AutoMovieCoreBoneIndex[end]]!.worldPosition,
        bend: bones[AutoMovieCoreBoneIndex[bend]]!.worldPosition,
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
    assert.ok(nclose(still.posture.joints.leftUpperLeg![0], 20, 1e-9) &&
        still.closed !== undefined &&
        still.closed.seeds.leftLeg === seed &&
        still.closed.goals.leftArm !== undefined, "a plain two-leg read keeps the admitted legs and still fits the arm");
    assert.ok([at(0.2), at(1.5), at(1, true), at(1.25)].every(
        ({ closed }) => closed !== undefined && closed.seeds.leftLeg !== seed,
      ), "other reads fit live goals instead of reusing the admitted left leg");
  });
});
