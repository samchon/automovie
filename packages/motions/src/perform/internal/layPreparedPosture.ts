import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { assembleHumanPosture } from "../../posture/internal/assembleHumanPosture";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import type { IPreparedPostureLaid } from "./IPreparedPostureLaid";
import { mixPreparedJoint } from "./mixPreparedJoint";
import { readPreparedWeight } from "./readPreparedWeight";

/*
 * Write a motion's root and joints on the posture read, each joint clamped and
 * a bone it leaves out at zero. Its limbs' goals close beneath the limbs'
 * tracks (`closePreparedPosture`).
 */
export function layPreparedPosture(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  track: IAutoMovieMotionHumanPreparedPosture,
): IPreparedPostureLaid {
  const read: IAutoMovieMotionHumanPreparedPosture.IRead = track.read(
    props.seconds,
  );
  const assembled: IAutoMovieMotionHumanPosture.IAssembled =
    assembleHumanPosture(props.body, read.posture);
  const share: number = readPreparedWeight(track, props.seconds);
  if (track.channels.includes("root")) {
    const { translation, rotation } = assembled.pose.root!;
    const heading: Pick<
      IAutoMovieMotionHumanPosture,
      "yaw" | "pitch" | "roll"
    > =
      share !== 1
        ? humanPostureHeadingAngles(
            AutoMovieEngineQuaternion.slerp(
              humanPostureHeading(posture),
              rotation,
              share,
            ),
          )
        : read.posture.rotation !== undefined
          ? humanPostureHeadingAngles(rotation)
          : read.posture;
    posture.root =
      share === 1
        ? translation
        : AutoMovieEngineVector3.lerp(posture.root, translation, share);
    posture.yaw = heading.yaw;
    posture.pitch = heading.pitch;
    posture.roll = heading.roll;
  }
  for (const joint of assembled.pose.joints)
    if (track.channels.includes(motionHumanChannel(joint.bone)))
      mixPreparedJoint(
        props,
        posture,
        joint.bone,
        [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0],
        share,
      );
  if (
    track.channels.includes("trunk") &&
    (read.posture.compression !== undefined ||
      posture.compression !== undefined)
  ) {
    const beneath: number = posture.compression ?? 0;
    posture.compression =
      beneath + ((read.posture.compression ?? 0) - beneath) * share;
  }
  return {
    track,
    read,
    assembled,
    share,
    root: posture.root,
    hips: posture.joints.hips,
  };
}
