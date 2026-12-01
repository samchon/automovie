import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedFits,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPreparedLimbJoints } from "./IPreparedLimbJoints";
import { closePreparedFit } from "./closePreparedFit";
import { findPreparedFit } from "./findPreparedFit";
import { framePreparedGoal } from "./framePreparedGoal";
import { mixPreparedJoint } from "./mixPreparedJoint";
import { placePreparedBone } from "./placePreparedBone";

/*
 * Close one limb's goal on a body in closed form at its prepared fit, and write
 * its joints on the postures given; nothing where the limb has no fit. A goal
 * that states no rotation leaves the end joint as it is.
 */
export function layPreparedGoal(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  on: IAutoMovieMotionHumanPosture,
  written: readonly IAutoMovieMotionHumanPosture[],
  fits: IAutoMovieMotionHumanPreparedFits,
  limb: AutoMovieHumanLimb,
  goal: IAutoMovieHumanLimbGoal,
  share: number,
): void {
  const fit: IAutoMovieMotionHumanPreparedFits.ILimb | undefined =
    findPreparedFit(fits, limb, props.seconds);
  if (fit === undefined) return;
  const carrier: IAutoMovieRigidTransform | undefined =
    goal.on === undefined
      ? undefined
      : placePreparedBone(props.body, on, goal.on);
  const frame: IAutoMovieRigidTransform = framePreparedGoal(goal);
  const joints: IPreparedLimbJoints = closePreparedFit(
    props.body,
    fit,
    placePreparedBone(props.body, on, props.body.chains[limb]!.parent!),
    carrier === undefined
      ? frame
      : AutoMovieEngineRigidTransform.compose(carrier, frame),
    props.seconds,
  );
  const closed: readonly IAutoMovieJointPose[] =
    goal.rotation === undefined
      ? [joints.upper, joints.lower]
      : [joints.upper, joints.lower, joints.end];
  for (const posture of written)
    for (const joint of closed)
      mixPreparedJoint(
        props,
        posture,
        joint.bone,
        [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0],
        share,
      );
}
