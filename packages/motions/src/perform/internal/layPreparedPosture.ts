import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { prepareAssembleHumanPosture } from "../../posture/internal/assembleHumanPosture";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import type { IPreparedPostureLaid } from "./IPreparedPostureLaid";
import { prepareMixPreparedJoint } from "./mixPreparedJoint";
import { prepareReadPreparedWeight } from "./readPreparedWeight";

/*
 * Write a motion's root and joints on the posture read, each joint clamped and
 * a bone it leaves out at zero. Its limbs' goals close at its goals'
 * track (`prepareClosePreparedPosture`).
 */
export function prepareLayPreparedPosture(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedPosture,
): (t: number, posture: IAutoMovieMotionHumanPosture) => ILaid {
  const weightAt: (t: number) => number = prepareReadPreparedWeight(track);
  const root: boolean = track.channels.includes("root");
  const trunk: boolean = track.channels.includes("trunk");
  const mixes: boolean = track.weight !== undefined || track.mask !== undefined;
  // By the bone's place in the skeleton, the writer of a joint it writes.
  const writers: readonly (Mix | undefined)[] = body.skeleton.bones.map(
    ({ bone }: IAutoMovieBone): Mix | undefined =>
      track.channels.includes(motionHumanChannel(bone))
        ? prepareMixPreparedJoint(body, bone, mixes)
        : undefined,
  );
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  return (t: number, posture: IAutoMovieMotionHumanPosture): ILaid => {
    const read: IAutoMovieMotionHumanPosture = track.read(t);
    const assembled: IAutoMovieMotionHumanPosture.IAssembled = assemble(read);
    const weight: number = weightAt(t);
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    let written: IAutoMovieMotionHumanPosture = { ...posture, joints };
    if (root) {
      const { translation, rotation } = assembled.pose.root!;
      const heading: Pick<
        IAutoMovieMotionHumanPosture,
        "yaw" | "pitch" | "roll"
      > =
        weight !== 1
          ? humanPostureHeadingAngles(
              AutoMovieEngineQuaternion.prepareSlerp(
                humanPostureHeading(posture),
                rotation,
              )(weight),
            )
          : read.rotation !== undefined
            ? humanPostureHeadingAngles(rotation)
            : read;
      written = {
        ...written,
        root:
          weight === 1
            ? translation
            : AutoMovieEngineVector3.prepareLerp(posture.root, translation)(
                weight,
              ),
        yaw: heading.yaw,
        pitch: heading.pitch,
        roll: heading.roll,
      };
    }
    assembled.pose.joints.forEach(
      (joint: IAutoMovieJointPose, i: number): void => {
        const write: Mix | undefined = writers[i];
        if (write !== undefined)
          joints[joint.bone] = write(
            joints[joint.bone],
            [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0],
            weight,
          );
      },
    );
    if (
      trunk &&
      (read.compression !== undefined || posture.compression !== undefined)
    ) {
      const beneath: number = posture.compression ?? 0;
      written = {
        ...written,
        compression: beneath + ((read.compression ?? 0) - beneath) * weight,
      };
    }
    return { posture: written, laid: { read, assembled, weight } };
  };
}

/*
 * A posture track laid.
 */
interface ILaid {
  /* The posture with its root and joints written. */
  posture: IAutoMovieMotionHumanPosture;

  /* What its goals close from. */
  laid: IPreparedPostureLaid;
}

/*
 * A joint's writer.
 */
type Mix = ReturnType<typeof prepareMixPreparedJoint>;
