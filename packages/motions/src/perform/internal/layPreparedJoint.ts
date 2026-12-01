import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { mixPreparedJoint } from "./mixPreparedJoint";
import { readPreparedVector } from "./readPreparedVector";
import { readPreparedWeight } from "./readPreparedWeight";
import { writePreparedJoint } from "./writePreparedJoint";

/*
 * Write a joint's angles over the posture read, or add them to it.
 */
export function layPreparedJoint(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  track: IAutoMovieMotionHumanPreparedJoint,
): void {
  const read: IAutoMovieVector3 = readPreparedVector(
    track.angles,
    props.seconds,
  );
  const share: number = readPreparedWeight(track, props.seconds);
  if (track.blend === "replace")
    return mixPreparedJoint(
      props,
      posture,
      track.bone,
      [read.x, read.y, read.z],
      share,
    );
  const kept: IAutoMovieJointPose = props.body.projection.values(
    track.bone,
    (posture.joints[track.bone]?.[0] ?? 0) + share * read.x,
    (posture.joints[track.bone]?.[1] ?? 0) + share * read.y,
    (posture.joints[track.bone]?.[2] ?? 0) + share * read.z,
  );
  writePreparedJoint(
    props,
    posture,
    track.bone,
    kept.flexion ?? 0,
    kept.abduction ?? 0,
    kept.twist ?? 0,
  );
}
