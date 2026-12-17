import { type AutoMovieCoreMotionKeyCurve } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanJointTrack } from "../prepareHumanJointTrack";

/** Close once at the stroke and keep the digits fixed until their release. */
export function digitTracks(
  pinch: IAutoMovieMotionHumanHand.IPinched,
  start: number,
  at: number,
  until: number,
  back: number | undefined,
  end: number,
  entry: IAutoMoviePose,
  returned?: IAutoMoviePose,
): IAutoMovieMotionHumanPreparedJoint[] {
  return (Object.keys(pinch.joints) as AutoMovieHumanoidBone[]).map(
    (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint => {
      const [x, y, z] = pinch.joints[bone]!;
      const held: IAutoMovieVector3 = { x, y, z };
      function read(pose: IAutoMoviePose): IAutoMovieVector3 {
        const joint: IAutoMovieJointPose | undefined = pose.joints.find(
          (candidate: IAutoMovieJointPose): boolean => candidate.bone === bone,
        );
        return { x: joint?.flexion ?? 0, y: joint?.abduction ?? 0, z: joint?.twist ?? 0 };
      }
      const angles: AutoMovieCoreMotionKeyCurve.IVectorKey[] = [
        { type: "stop", time: start, value: read(entry) },
        { type: "stop", time: at, value: held },
        { type: "stop", time: until, value: held },
      ];
      if (back !== undefined)
        angles.push({ type: "stop", time: back, value: read(returned!) });
      return prepareHumanJointTrack({ bone, start, end: back ?? end, blend: "replace", angles }, "generatedStops");
    },
  );
}
