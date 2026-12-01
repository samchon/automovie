import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLevel,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePlacePreparedBone } from "./placePreparedBone";
import { prepareReadPreparedWeight } from "./readPreparedWeight";
import { prepareTurnPreparedJoint } from "./turnPreparedJoint";

/*
 * Turn a bone of the posture read by the shortest arc that brings its axis onto
 * the world direction it keeps, by the track's weight of that arc.
 */
export function prepareLayPreparedLevel(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedLevel,
): (
  t: number,
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const { bone, axis, toward }: IAutoMovieMotionHumanPreparedLevel = track;
  const place: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform = preparePlacePreparedBone(body, bone);
  const turn: ReturnType<typeof prepareTurnPreparedJoint> =
    prepareTurnPreparedJoint(body, bone);
  const weight: (t: number) => number = prepareReadPreparedWeight(track);
  return (
    t: number,
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const world: IAutoMovieQuaternion = place(posture).rotation;
    return {
      ...posture,
      joints: {
        ...posture.joints,
        [bone]: turn(
          posture.joints[bone],
          world,
          AutoMovieEngineQuaternion.slerp(
            AutoMovieEngineQuaternion.identity(),
            AutoMovieEngineKinematics.aimRotation(
              AutoMovieEngineQuaternion.rotateVector(world, axis),
              toward,
            ),
            weight(t),
          ),
        ),
      },
    };
  };
}
