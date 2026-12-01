import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { clampPreparedJoint } from "./clampPreparedJoint";
import { writePreparedJoint } from "./writePreparedJoint";

/*
 * Turn a placed bone in the world by a rotation R: its own rotation J becomes
 * J W^-1 R W, so its world rotation W becomes R W, clamped into its range
 * (ozz-animation `744eb9d`, `src/animation/runtime/ik_aim_job.cc`).
 */
export function turnPreparedJoint(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  bone: AutoMovieHumanoidBone,
  world: IAutoMovieQuaternion,
  rotation: IAutoMovieQuaternion,
): void {
  const turned: IAutoMovieJointPose = clampPreparedJoint(
    props.body,
    bone,
    AutoMovieEngineQuaternion.multiply(
      props.body.poseResolution.joint({
        bone,
        flexion: posture.joints[bone]?.[0] ?? 0,
        abduction: posture.joints[bone]?.[1] ?? 0,
        twist: posture.joints[bone]?.[2] ?? 0,
      }),
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(world),
        AutoMovieEngineQuaternion.multiply(rotation, world),
      ),
    ),
  );
  writePreparedJoint(
    props,
    posture,
    bone,
    turned.flexion ?? 0,
    turned.abduction ?? 0,
    turned.twist ?? 0,
  );
}
