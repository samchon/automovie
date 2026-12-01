import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { HUMAN_POSTURE_LIMBS } from "../../posture/internal/HUMAN_POSTURE_LIMBS";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { refitHumanPosture } from "../../posture/internal/refitHumanPosture";
import type { IPreparedPostureClosed } from "./IPreparedPostureClosed";
import { mixPreparedJoint } from "./mixPreparedJoint";
import { nearPrepared } from "./nearPrepared";

/*
 * Place a closed posture's planted limbs again over a transition's offsets and
 * the range clamp, so neither moves a plant.
 *
 * A toe whose own socket is the plant's contact keeps its angles: the contact
 * is taken for the angle before the offset, and moving that joint would move
 * the held socket even after the ankle's refit. The heel and the ball of the
 * foot ride the foot bone and need no such correction.
 */
export function plantPreparedPosture(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  closed: IPreparedPostureClosed,
): void {
  if (
    HUMAN_POSTURE_LIMBS.every(
      (limb: AutoMovieHumanLimb): boolean => closed.plants[limb] === undefined,
    )
  )
    return;
  for (const side of SIDES) {
    const toes: readonly [number, number, number] | undefined =
      closed.toes[`${side}Toes`];
    if (toes !== undefined && bears(props, closed, side, toes))
      posture.joints[`${side}Toes`] = toes;
  }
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

/*
 * Both sides.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/*
 * Whether a planted foot bears on its toe's own socket, at the toe angle its
 * goal was closed with. Round-off in local placement is let be.
 */
function bears(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  closed: IPreparedPostureClosed,
  side: AutoMovieHumanSide,
  toes: readonly [number, number, number],
): boolean {
  const goal: IAutoMovieHumanLimbGoal | undefined = closed.plants[`${side}Leg`];
  if (
    goal?.contact === undefined ||
    props.body.surfaces.sockets[side === "left" ? "toeLeft" : "toeRight"]
      .bone !== `${side}Toes`
  )
    return false;
  const toe: IAutoMovieVector3 = humanFootOffset(
    props.body,
    side,
    "toe",
    toes[0],
  );
  return (
    Math.hypot(
      toe.x - goal.contact.x,
      toe.y - goal.contact.y,
      toe.z - goal.contact.z,
    ) <= 1e-10
  );
}
