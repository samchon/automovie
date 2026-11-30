import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HumanHandShape } from "../../../../../packages/motions/src/posture/internal/HumanHandShape";
import { motionHumanBody } from "../../internal/motionHumanBody";

/**
 * The least spread of index and middle in the victory sign, degrees: #3442's
 * second acceptance line.
 */
const SPREAD: number = 8;

/**
 * The gesture's emblem hands keep their meaning inside the fingers' ranges of
 * motion (#3442): the emblem table a gesture reads (`HumanHandShape.emblem`),
 * clamped by `AutoMovieEngineKinematics.clampPose`.
 *
 * Scenarios:
 *
 * 1. `victory` keeps a spread of at least 8 degrees between the forefinger's and
 *    the middle finger's knuckles after the clamp.
 * 2. `crossed` keeps its cross: the two knuckles turned toward each other, the
 *    other way from `victory`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the victory spread and the crossed fingers under the clamp.
 * @evidence contracts/development/testing.md#behavioral-verification Clamps the emblem hands the gesture law reads on a generated body.
 * @evidence contracts/development/testing.md#independent-expectations A V is read only while the two fingers part by a visible angle, and a cross only while they turn toward each other; a clamp that removes only motion outside the anatomy must keep both.
 */
export function test_motions_everyday_gesture_emblem_rom(): void {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  function clamped(
    joints: Partial<
      Record<AutoMovieHumanoidBone, readonly [number, number, number]>
    >,
  ): Map<AutoMovieHumanoidBone, IAutoMovieJointPose> {
    const pose: IAutoMoviePose = {
      skeleton: body.skeleton.id,
      root: null,
      joints: Object.entries(joints).map(
        ([bone, a]): IAutoMovieJointPose => ({
          bone: bone as AutoMovieHumanoidBone,
          flexion: a![0],
          abduction: a![1],
          twist: a![2],
        }),
      ),
    };
    return new Map(
      AutoMovieEngineKinematics.clampPose(pose, body.skeleton).joints.map(
        (
          j: IAutoMovieJointPose,
        ): [AutoMovieHumanoidBone, IAutoMovieJointPose] => [j.bone, j],
      ),
    );
  }
  function spread(m: Map<AutoMovieHumanoidBone, IAutoMovieJointPose>): number {
    return (
      (m.get("rightMiddleProximal")!.abduction ?? 0) -
      (m.get("rightIndexProximal")!.abduction ?? 0)
    );
  }
  const victory = clamped(HumanHandShape.emblem("right", "victory"));
  const crossed = clamped(HumanHandShape.emblem("right", "crossed"));
  TestValidator.predicate(
    `victory keeps a spread of at least ${SPREAD} degrees (${spread(victory).toFixed(2)})`,
    Math.abs(spread(victory)) >= SPREAD,
  );
  TestValidator.predicate(
    `crossed keeps its cross (${spread(crossed).toFixed(2)})`,
    Math.sign(spread(crossed)) === -Math.sign(spread(victory)) &&
      Math.abs(spread(crossed)) > 0,
  );
}
