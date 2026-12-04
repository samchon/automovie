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

import { motionHumanChannel } from "../../internal/action-channels/motionHumanChannel";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../internal/body-kinematics/humanPostureHeadingAngles";
import {
  prepareAssembleSelectedHumanPosture,
} from "../../internal/body-kinematics/prepareAssembleSelectedHumanPosture";
import type { IPreparedPostureLaid } from "../../internal/prepared-track-sampling/IPreparedPostureLaid";
import { prepareMixPreparedJoint } from "../../internal/prepared-track-sampling/prepareMixPreparedJoint";
import { prepareReadPreparedWeight } from "../../internal/prepared-track-sampling/prepareReadPreparedWeight";

/*
 * Write a motion's root and joints on the posture read, each joint clamped and
 * a bone it leaves out at zero. Its limbs' goals close at its goals'
 * track (`prepareClosePreparedPosture`).
 */
export function prepareLayPreparedPosture(
  body: IAutoMovieMotionHumanBody,
  track: prepareLayPreparedPosture.IOpenTrack,
): (t: number, posture: IAutoMovieMotionHumanPosture) => ILaid {
  const weightAt: (t: number) => number = prepareReadPreparedWeight(track);
  const keepSample: true | undefined =
    track[prepareLayPreparedPosture.OPENED_SAMPLE];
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
    let written: prepareLayPreparedPosture.IPostureWithSample = {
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
    if (keepSample) written[prepareLayPreparedPosture.OPENED_SAMPLE] = laid;
    return { posture: written, laid };
  };
}

/** The sample passed from a temporary fit track to its goal reader. */
export namespace prepareLayPreparedPosture {
  export const OPENED_SAMPLE: unique symbol = Symbol();

  export interface IOpenTrack extends IAutoMovieMotionHumanPreparedPosture {
    [OPENED_SAMPLE]?: true;
  }

  export interface IPostureWithSample extends IAutoMovieMotionHumanPosture {
    [OPENED_SAMPLE]?: IPreparedPostureLaid;
  }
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
