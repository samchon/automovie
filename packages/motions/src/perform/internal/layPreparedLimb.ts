import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPreparedLimbJoints } from "./IPreparedLimbJoints";
import { carryPreparedFrame } from "./carryPreparedFrame";
import { closePreparedLimb } from "./closePreparedLimb";
import { mixPreparedJoint } from "./mixPreparedJoint";
import { placePreparedBone } from "./placePreparedBone";
import { readPreparedRotation } from "./readPreparedRotation";
import { readPreparedScalar } from "./readPreparedScalar";
import { readPreparedVector } from "./readPreparedVector";
import { readPreparedWeight } from "./readPreparedWeight";

/*
 * Close a limb of the posture read on its goal's live frame.
 */
export function layPreparedLimb(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  track: IAutoMovieMotionHumanPreparedLimb,
): void {
  const local: IAutoMovieRigidTransform = {
    position: readPreparedVector(track.position, props.seconds),
    rotation: readPreparedRotation(track.rotation, props.seconds),
  };
  const goal: IAutoMovieRigidTransform =
    track.on === undefined
      ? carryPreparedFrame(props, track.source, local)
      : AutoMovieEngineRigidTransform.compose(
          placePreparedBone(props.body, posture, track.on),
          local,
        );
  const closed: IPreparedLimbJoints = closePreparedLimb(
    props.body,
    track.limb,
    placePreparedBone(
      props.body,
      posture,
      props.body.chains[track.limb]!.parent!,
    ),
    {
      position: goal.position,
      rotation: goal.rotation,
      swivel: readPreparedScalar(track.swivel, props.seconds),
      twist: readPreparedScalar(track.twist, props.seconds),
    },
  );
  const share: number = readPreparedWeight(track, props.seconds);
  mixPreparedJoint(
    props,
    posture,
    closed.upper.bone,
    [
      closed.upper.flexion ?? 0,
      closed.upper.abduction ?? 0,
      closed.upper.twist ?? 0,
    ],
    share,
  );
  mixPreparedJoint(
    props,
    posture,
    closed.lower.bone,
    [
      closed.lower.flexion ?? 0,
      closed.lower.abduction ?? 0,
      closed.lower.twist ?? 0,
    ],
    share,
  );
  mixPreparedJoint(
    props,
    posture,
    closed.end.bone,
    [closed.end.flexion ?? 0, closed.end.abduction ?? 0, closed.end.twist ?? 0],
    share,
  );
}
