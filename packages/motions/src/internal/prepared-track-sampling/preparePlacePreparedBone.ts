import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePlacePreparedBones } from "./preparePlacePreparedBones";

/**
 * One bone's world frame in a posture whose limbs' joints are written: its own
 * ancestors composed in closed form, so no other bone is placed.
 *
 * Ported from ozz-animation `744eb9d`, MIT,
 * `src/animation/runtime/local_to_model_job.cc`, along one bone's ancestors. A
 * bone's local rotation is its rest times its articulation.
 */
export function preparePlacePreparedBone(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const place: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform[] = preparePlacePreparedBones(body, [bone]);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform =>
    place(posture)[0]!;
}
