import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { blendHumanJoint } from "../../posture/internal/blendHumanJoint";
import { writePreparedJoint } from "./writePreparedJoint";

/*
 * Write a joint part of the way from the angles beneath it, as the joint moves
 * and in the body's range; all the way at a share of 1.
 */
export function mixPreparedJoint(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  bone: AutoMovieHumanoidBone,
  angles: readonly [number, number, number],
  share: number,
): void {
  if (share === 1)
    return writePreparedJoint(
      props,
      posture,
      bone,
      angles[0],
      angles[1],
      angles[2],
    );
  const mixed: readonly [number, number, number] = blendHumanJoint(
    props.body,
    bone,
    posture.joints[bone] ?? [0, 0, 0],
    angles,
    share,
  );
  const kept: IAutoMovieJointPose = props.body.projection.values(
    bone,
    mixed[0],
    mixed[1],
    mixed[2],
  );
  writePreparedJoint(
    props,
    posture,
    bone,
    kept.flexion ?? 0,
    kept.abduction ?? 0,
    kept.twist ?? 0,
  );
}
