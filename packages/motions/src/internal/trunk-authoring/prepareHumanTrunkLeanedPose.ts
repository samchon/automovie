import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTrunkPoseAbout } from "../trunk-pose/prepareHumanTrunkPoseAbout";
import { prepareHumanTrunkPoseSettle } from "../trunk-pose/prepareHumanTrunkPoseSettle";
import type { IAuthoredHumanTrunkLean } from "./IAuthoredHumanTrunkLean";
import { prepareHumanTrunkSharedLean } from "./prepareHumanTrunkSharedLean";

/**
 * A posture leaned by a weight of a stated lean along an azimuth, radians.
 */
export function prepareHumanTrunkLeanedPose(
  context: IAutoMovieMotionHumanActionContext,
  props: IAuthoredHumanTrunkLean,
  pivot: IAutoMovieVector3,
): (
  posture: IAutoMovieMotionHumanPosture,
  azimuth: number,
  weight: number,
) => IAutoMovieMotionHumanPosture {
  const { angle, shift } = props;
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const tips: boolean = props.share === "ankles";
  const about: ReturnType<typeof prepareHumanTrunkPoseAbout> =
    prepareHumanTrunkPoseAbout();
  const shared: (
    posture: IAutoMovieMotionHumanPosture,
    forward: number,
    side: number,
  ) => IAutoMovieMotionHumanPosture = prepareHumanTrunkSharedLean(body, props);
  const settle: ReturnType<typeof prepareHumanTrunkPoseSettle> | undefined =
    tips || (props.share === "spine" && shift === 0)
      ? undefined
      : prepareHumanTrunkPoseSettle(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    azimuth: number,
    weight: number,
  ): IAutoMovieMotionHumanPosture => {
    if (weight === 0) return posture;
    const forward: number = angle * weight * Math.cos(azimuth);
    const side: number = angle * weight * Math.sin(azimuth);
    if (tips) return about(posture, pivot, { pitch: forward, roll: -side });
    const leaned: IAutoMovieMotionHumanPosture = shared(posture, forward, side);
    if (settle === undefined) return leaned;
    const travel: number = shift * weight;
    return settle(leaned, {
      x: travel * Math.sin(azimuth),
      y: 0,
      z: travel * Math.cos(azimuth),
    });
  };
}
