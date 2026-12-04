import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { prepareHumanLimbSeeds } from "../../../../../packages/motions/src/internal/action-preparation/prepareHumanLimbSeeds";
import { prepareHumanPlan } from "../../../../../packages/motions/src/internal/action-preparation/prepareHumanPlan";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * Keep both fitted legs on their own joint names when replaying a still window.
 *
 * Scenarios:
 * 1. Prepare independently posed left and right ankle goals from a bent stance.
 * 2. Replay the held fit over straight authored leg joints, in and out of order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the distinct entry legs and the still-window replay.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the static fit and reads it through the evaluator's goals track.
 * @evidence contracts/development/testing.md#independent-expectations Uses the ankles of a separately authored pose as the targets and expected displayed points.
 */
export async function test_motions_perform_prepared_kept_legs(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  const stance: IAutoMovieMotionHumanPosture = {
    ...standing.entry.posture,
    limbs: {},
    joints: {
      ...standing.entry.posture.joints,
      leftUpperLeg: [28, 0, 0],
      leftLowerLeg: [56, 0, 0],
      leftFoot: [28, 0, 0],
      rightUpperLeg: [17, 0, 0],
      rightLowerLeg: [42, 0, 0],
      rightFoot: [25, 0, 0],
    },
  };
  const display = motionActionContext.prepareDisplay(body);
  const { pose, bones: entered } = display(stance);
  function planted(side: AutoMovieHumanSide): IAutoMovieHumanLimbGoal {
    const ankle = entered[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
    return {
      point: ankle.worldPosition,
      rotation: ankle.worldRotation,
      bend: entered[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!.worldPosition,
      planted: true,
    };
  }
  const left: IAutoMovieHumanLimbGoal = planted("left");
  const right: IAutoMovieHumanLimbGoal = planted("right");
  const open: IAutoMovieMotionHumanPosture = {
    ...stance,
    joints: {},
    limbs: { leftLeg: left, rightLeg: right },
  };
  const end: number = 1;
  const plan = {
    end,
    events: [],
    contacts: [],
    legsStill: { start: 0, end },
    posture: (): IAutoMovieMotionHumanPosture => open,
  };
  const fits = prepareHumanLimbSeeds({ ...plan, body, entry: pose });
  assert.ok(fits.legs, "expected a reusable still-leg fit");
  for (const bone of [
    "leftUpperLeg",
    "leftLowerLeg",
    "leftFoot",
    "rightUpperLeg",
    "rightLowerLeg",
    "rightFoot",
  ] as const) {
    const slot: number = body.skeleton.bones.findIndex(
      (joint) => joint.bone === bone,
    );
    assert.equal(fits.legs.joints[slot]?.bone, bone, `kept body slot ${slot}`);
  }

  const base = prepareHumanPlan(plan);
  const phases = AutoMovieMotionHumanPhases.sequence(standing, {
    phases: [{ name: "hold", length: end, fixed: true, event: false }],
  });
  const motion = AutoMovieMotionHumanAuthoring.prepare(standing, {
    phases,
    base: {
      ...base,
      tracks: base.tracks.map((track): IAutoMovieMotionHumanPreparedTrack =>
        track.type === "goals" ? { ...track, fits } : track,
      ),
    },
    parts: [],
  });
  const replay = AutoMovieMotionHumanEvaluator.prepareSample(
    body,
    motion,
    true,
  );
  for (const time of [0.75, 0.25, 0.75]) {
    const shown: IAutoMovieResolvedBones = display(
      replay(time, []).posture,
    ).bones;
    for (const side of ["left", "right"] as const) {
      const foot: number = AutoMovieEngineBoneIndex[`${side}Foot`];
      const miss: number = AutoMovieEngineVector3.distance(
        shown[foot]!.worldPosition,
        entered[foot]!.worldPosition,
      );
      assert.ok(
        miss <= AutoMovieEngineFilmTolerance.SLIP,
        `${side} ankle missed its kept support by ${miss} m at ${time} s`,
      );
    }
  }
}
