import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareClampPreparedJoint } from "./prepareClampPreparedJoint";

/**
 * The angles that turn a placed bone in the world by a rotation R: its own rotation J becomes
 * J W^-1 R W, so its world rotation W becomes R W, clamped into its range
 * (ozz-animation `744eb9d`, `src/animation/runtime/ik_aim_job.cc`).
 */
export function prepareTurnPreparedJoint(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): (
  beneath: readonly [number, number, number] | undefined,
  world: IAutoMovieQuaternion,
  rotation: IAutoMovieQuaternion,
) => readonly [number, number, number] {
  const clamp: (rotation: IAutoMovieQuaternion) => IAutoMovieJointPose =
    prepareClampPreparedJoint(body, bone);
  return (
    beneath: readonly [number, number, number] | undefined,
    world: IAutoMovieQuaternion,
    rotation: IAutoMovieQuaternion,
  ): readonly [number, number, number] => {
    const turned: IAutoMovieJointPose = clamp(
      AutoMovieEngineQuaternion.multiply(
        body.poseResolution.joint({
          bone,
          flexion: beneath?.[0] ?? 0,
          abduction: beneath?.[1] ?? 0,
          twist: beneath?.[2] ?? 0,
        }),
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(world),
          AutoMovieEngineQuaternion.multiply(rotation, world),
        ),
      ),
    );
    return [turned.flexion ?? 0, turned.abduction ?? 0, turned.twist ?? 0];
  };
}
