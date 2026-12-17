import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import { prepareMixPreparedJoint } from "./prepareMixPreparedJoint";
import { prepareReadPreparedTuple } from "./prepareReadPreparedTuple";
import { prepareReadPreparedWeight } from "./prepareReadPreparedWeight";

/** Write one joint into a record owned by the current evaluation. */
export function prepareWritePreparedJoint(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedJoint,
): (t: number, joints: IAutoMovieMotionHumanPosture["joints"]) => void {
  const { bone }: IAutoMovieMotionHumanPreparedJoint = track;
  const angles: (t: number) => readonly [number, number, number] =
    prepareReadPreparedTuple(track.angles);
  const weighted: boolean =
    track.weight !== undefined || track.mask !== undefined;
  if (track.blend === "replace") {
    if (!weighted)
      return (
        t: number,
        joints: IAutoMovieMotionHumanPosture["joints"],
      ): void => {
      joints[bone] = angles(t);
    };
    const weight: (t: number) => number = prepareReadPreparedWeight(track);
    const mix: ReturnType<typeof prepareMixPreparedJoint> =
      prepareMixPreparedJoint(body, bone, true);
    return (
      t: number,
      joints: IAutoMovieMotionHumanPosture["joints"],
    ): void => {
      joints[bone] = mix(joints[bone], angles(t), weight(t));
    };
  }
  const weight: (t: number) => number = prepareReadPreparedWeight(track);
  return (t: number, joints: IAutoMovieMotionHumanPosture["joints"]): void => {
    const read: readonly [number, number, number] = angles(t);
    const part: number = weight(t);
    const current: readonly [number, number, number] | undefined = joints[bone];
    const kept: IAutoMovieJointPose = body.projection.values(
      bone,
      (current !== undefined ? current[0] : 0) + part * read[0],
      (current !== undefined ? current[1] : 0) + part * read[1],
      (current !== undefined ? current[2] : 0) + part * read[2],
    );
    joints[bone] = [kept.flexion ?? 0, kept.abduction ?? 0, kept.twist ?? 0];
  };
}
