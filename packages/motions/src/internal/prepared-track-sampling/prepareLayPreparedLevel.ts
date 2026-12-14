import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLevel,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePlacePreparedBone } from "./preparePlacePreparedBone";
import { prepareReadPreparedWeight } from "./prepareReadPreparedWeight";
import { prepareTurnPreparedJoint } from "./prepareTurnPreparedJoint";

/**
 * Turn a bone of the posture read by the shortest arc that brings its axis onto
 * the world direction it keeps, by the track's weight of that arc. The
 * evaluation owns the posture's joint record.
 */
export function prepareLayPreparedLevel(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedLevel,
): (t: number, posture: IAutoMovieMotionHumanPosture) => void {
  const { bone, axis, toward }: IAutoMovieMotionHumanPreparedLevel = track;
  const place: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform = preparePlacePreparedBone(body, bone);
  const turn: ReturnType<typeof prepareTurnPreparedJoint> =
    prepareTurnPreparedJoint(body, bone);
  const weight: (t: number) => number = prepareReadPreparedWeight(track);
  return (t, posture): void => {
    const world: IAutoMovieQuaternion = place(posture).rotation;
    posture.joints[bone] = turn(
      posture.joints[bone],
      world,
      AutoMovieCoreQuaternion.prepareSlerp(
        AutoMovieCoreQuaternion.identity(),
        AutoMovieCoreMath.prepareRotationBetween(
          AutoMovieCoreQuaternion.rotateVector(world, axis),
        )(toward),
      )(weight(t)),
    );
  };
}
