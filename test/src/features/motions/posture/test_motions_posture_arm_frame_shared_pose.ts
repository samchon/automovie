import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HUMAN_ARM_DIMENSIONS } from "../../../../../packages/motions/src/internal/arm-trajectory/kinematics/HUMAN_ARM_DIMENSIONS";
import type { IHumanArmTrajectoryContextProblem } from "../../../../../packages/motions/src/internal/arm-trajectory/kinematics/IHumanArmTrajectoryContextProblem";
import { prepareDecodeHumanArm } from "../../../../../packages/motions/src/internal/arm-placement/prepareDecodeHumanArm";
import { prepareHumanArmSetup } from "../../../../../packages/motions/src/internal/arm-trajectory/kinematics/prepareHumanArmSetup";
import {
  prepareHumanArmTrajectoryContext,
} from "../../../../../packages/motions/src/internal/arm-trajectory/prepareHumanArmTrajectoryContext";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { vclose } from "../../internal/vclose";
import type { IContext as IHumanArmTrajectoryModelContext } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/IContext";

/**
 * A static pair reads one owned skeleton without replacing distinct arm views.
 *
 * Scenarios:
 * 1. Two arms at three keys share the one exact pose placement. Each frame's
 *    shoulder and tip still agree with an independently prepared frame.
 * 2. A separate right-arm base and alternate fingertip pose keep their own
 *    reads. Translating that base moves only the right shoulder.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the shared placement and separately resolved arm and fingertip frames.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares trajectory contexts with independent, shared and explicitly sided poses and checks the reported shoulder and tip frames.
 * @evidence contracts/development/testing.md#independent-expectations Two arms and three keys give six independent reads, and the authored 125 mm translation moves only the independently placed right shoulder.
 */
export async function test_motions_posture_arm_frame_shared_pose(): Promise<void> {
  const original: IAutoMovieMotionHumanBody = await humanFixtureBody(
    "m-average",
  );
  const pose: IAutoMoviePose = motionActionContext(original, {}).entry.pose;
  let reads: number = 0;
  const body: IAutoMovieMotionHumanBody = {
    ...original,
    poseResolution: {
      ...original.poseResolution,
      resolveMap(input) {
        ++reads;
        return original.poseResolution.resolveMap(input);
      },
    },
  };
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  const prepare: ReturnType<typeof prepareHumanArmTrajectoryContext> =
    prepareHumanArmTrajectoryContext(body, sides);
  const coordinates: number[] = new Array<number>(HUMAN_ARM_DIMENSIONS).fill(0);
  const times: readonly number[] = [0, 1, 2];
  const arms: IHumanArmTrajectoryContextProblem["arms"] = sides.map((side) => ({
    side,
    rest: prepareDecodeHumanArm(prepareHumanArmSetup(body, side))(coordinates),
    sites: times.map(() => undefined),
  }));
  const base = { pose, others: [] };
  const problem: IHumanArmTrajectoryContextProblem = {
    body,
    times,
    arms,
    bases: [base, base, base],
    still: true,
  };
  reads = 0;
  const independent: IHumanArmTrajectoryModelContext = prepare(problem);
  TestValidator.equals("each independent arm reads each key", reads, 6);

  reads = 0;
  const placed = { base, bones: body.poseResolution.resolveMap(pose) };
  const shared: IHumanArmTrajectoryModelContext = prepare(
    problem,
    undefined,
    placed,
  );
  TestValidator.equals(
    "the prepared placement serves both arms and all keys",
    reads,
    1,
  );
  TestValidator.predicate(
    "shared placement preserves both frames",
    shared.frames.every((frames, a) =>
      frames.every(
        (frame, k) =>
          sameShoulder(frame, independent.frames[a]![k]!) &&
          vclose(frame.tip, independent.frames[a]![k]!.tip, 1e-12),
      ),
    ),
  );

  const root = pose.root ?? AutoMovieEngineTransform.identity();
  const displacement: number = 0.125;
  const right = {
    ...base,
    pose: {
      ...pose,
      root: {
        ...root,
        translation: {
          ...root.translation,
          x: root.translation.x + displacement,
        },
      },
    },
    tip: pose,
  };
  const sided = { ...base, arms: [base, right] };
  const split: IHumanArmTrajectoryModelContext = prepare(
    { ...problem, bases: [sided, sided, sided] },
    undefined,
    placed,
  );
  TestValidator.equals(
    "the right base and tip each keep three reads",
    reads,
    7,
  );
  TestValidator.predicate(
    "the different base changes only the right shoulder",
    split.frames[0]!.every((frame, k) =>
      sameShoulder(frame, shared.frames[0]![k]!),
    ) &&
      split.frames[1]!.every((frame, k) =>
        sameShoulder(frame, shared.frames[1]![k]!, displacement),
      ),
  );
}

/** Compare displayed shoulders, requiring both frames to have placed one. */
function sameShoulder(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  reference: IAutoMovieMotionHumanArmGeometry.IFrame,
  displacement: number = 0,
): boolean {
  const { shoulder } = reference;
  return (
    frame.shoulder !== undefined &&
    shoulder !== undefined &&
    vclose(frame.shoulder, { ...shoulder, x: shoulder.x + displacement }, 1e-12)
  );
}
