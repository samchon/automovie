import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieBone, IAutoMovieJointPose, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../body-kinematics/humanPostureHeadingAngles";
import {
  prepareAssembleSelectedHumanPosture,
} from "../body-kinematics/prepareAssembleSelectedHumanPosture";
import type { IPreparedPostureLaid } from "./IPreparedPostureLaid";
import { prepareMixPreparedJoint } from "./prepareMixPreparedJoint";
import { prepareReadPreparedWeight } from "./prepareReadPreparedWeight";
import type { IOpenTrack as IPrepareLayPreparedPostureOpenTrack } from "./prepare-lay-prepared-posture/IOpenTrack";
import { OPENED_SAMPLE as PREPARE_LAY_PREPARED_POSTURE_OPENED_SAMPLE } from "./prepare-lay-prepared-posture/OPENED_SAMPLE";
import type { IPostureWithSample as IPrepareLayPreparedPosturePostureWithSample } from "./prepare-lay-prepared-posture/IPostureWithSample";

/*
 * Write a motion's root and joints on the posture read, each joint clamped and
 * a bone it leaves out at zero. Its limbs' goals close at its goals'
 * track (`prepareClosePreparedPosture`).
 */
export function prepareLayPreparedPosture(
  body: IAutoMovieMotionHumanBody,
  track: IPrepareLayPreparedPostureOpenTrack,
): (t: number, posture: IAutoMovieMotionHumanPosture) => ILaid {
  const weightAt: (t: number) => number = prepareReadPreparedWeight(track);
  const keepSample: true | undefined =
    track[PREPARE_LAY_PREPARED_POSTURE_OPENED_SAMPLE];
  const root: boolean = track.channels.includes("root");
  const trunk: boolean = track.channels.includes("trunk");
  const mixes: boolean = track.weight !== undefined || track.mask !== undefined;
  const bones: readonly IAutoMovieBone[] = body.skeleton.bones.filter(
    ({ bone }: IAutoMovieBone): boolean =>
      track.channels.includes(motionHumanChannel(bone)),
  );
  const writers: readonly Mix[] = bones.map(({ bone }: IAutoMovieBone): Mix =>
    prepareMixPreparedJoint(body, bone, mixes),
  );
  const assemble: ReturnType<typeof prepareAssembleSelectedHumanPosture> =
    prepareAssembleSelectedHumanPosture(body, bones);
  return (t: number, posture: IAutoMovieMotionHumanPosture): ILaid => {
    const read: IAutoMovieMotionHumanPosture = track.read(t);
    const assembled: ReturnType<typeof assemble> = assemble(read);
    const weight: number = weightAt(t);
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    let written: IPrepareLayPreparedPosturePostureWithSample = {
      ...posture,
      joints,
    };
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
        joints[joint.bone] = writers[i]!(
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
    const laid: IPreparedPostureLaid = { read, assembled, weight };
    if (keepSample) written[PREPARE_LAY_PREPARED_POSTURE_OPENED_SAMPLE] = laid;
    return { posture: written, laid };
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
