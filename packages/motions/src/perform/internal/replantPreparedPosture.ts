import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { HUMAN_POSTURE_LIMBS } from "../../posture/internal/HUMAN_POSTURE_LIMBS";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { refitHumanPosture } from "../../posture/internal/refitHumanPosture";
import type { IPreparedPostureSolved } from "./IPreparedPostureSolved";
import { bearPreparedToes } from "./bearPreparedToes";
import { mixPreparedJoint } from "./mixPreparedJoint";
import { nearPrepared } from "./nearPrepared";

/*
 * Solve a posture's planted limbs again over a transition's offsets and the
 * range clamp, so neither moves a plant.
 */
export function replantPreparedPosture(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  closed: IPreparedPostureSolved,
): void {
  if (
    HUMAN_POSTURE_LIMBS.every(
      (limb: AutoMovieHumanLimb): boolean => closed.plants[limb] === undefined,
    )
  )
    return;
  bearPreparedToes(props.body, posture, closed.plants, closed.toes);
  const clamped: IAutoMoviePose = props.body.projection({
    skeleton: props.body.skeleton.id,
    root: AutoMovieEngineTransform.of(
      posture.root,
      humanPostureHeading(posture),
    ),
    joints: props.body.skeleton.bones.map(
      ({ bone }: IAutoMovieBone): IAutoMovieJointPose => ({
        bone,
        flexion: posture.joints[bone]?.[0] ?? 0,
        abduction: posture.joints[bone]?.[1] ?? 0,
        twist: posture.joints[bone]?.[2] ?? 0,
      }),
    ),
  });
  for (const joint of refitHumanPosture(
    props.body,
    clamped,
    closed.plants,
    nearPrepared(closed.seeds),
  ).pose.joints)
    if (
      HUMAN_POSTURE_LIMBS.some(
        (limb: AutoMovieHumanLimb): boolean =>
          closed.plants[limb] !== undefined &&
          motionHumanChannel(joint.bone) === limb,
      )
    )
      mixPreparedJoint(
        props,
        posture,
        joint.bone,
        [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0],
        closed.share,
      );
}

