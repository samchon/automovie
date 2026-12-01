import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareMixPreparedJoint } from "./mixPreparedJoint";
import { prepareReadPreparedVector } from "./readPreparedVector";
import { prepareReadPreparedWeight } from "./readPreparedWeight";

/*
 * Write a joint's angles over the posture read, or add them to it.
 */
export function prepareLayPreparedJoint(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedJoint,
): (
  t: number,
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const { bone }: IAutoMovieMotionHumanPreparedJoint = track;
  const angles: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(
    track.angles,
  );
  const weight: (t: number) => number = prepareReadPreparedWeight(track);
  if (track.blend === "replace") {
    const mix: ReturnType<typeof prepareMixPreparedJoint> =
      prepareMixPreparedJoint(
        body,
        bone,
        track.weight !== undefined || track.mask !== undefined,
      );
    return (
      t: number,
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => {
      const read: IAutoMovieVector3 = angles(t);
      return {
        ...posture,
        joints: {
          ...posture.joints,
          [bone]: mix(
            posture.joints[bone],
            [read.x, read.y, read.z],
            weight(t),
          ),
        },
      };
    };
  }
  return (
    t: number,
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const read: IAutoMovieVector3 = angles(t);
    const part: number = weight(t);
    const kept: IAutoMovieJointPose = body.projection.values(
      bone,
      (posture.joints[bone]?.[0] ?? 0) + part * read.x,
      (posture.joints[bone]?.[1] ?? 0) + part * read.y,
      (posture.joints[bone]?.[2] ?? 0) + part * read.z,
    );
    return {
      ...posture,
      joints: {
        ...posture.joints,
        [bone]: [kept.flexion ?? 0, kept.abduction ?? 0, kept.twist ?? 0],
      },
    };
  };
}
