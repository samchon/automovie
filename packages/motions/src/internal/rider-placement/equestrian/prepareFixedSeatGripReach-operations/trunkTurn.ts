import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { angle } from "./angle";
import { excursion } from "./excursion";
import { restTurn } from "./restTurn";

/**
 * Maximum deviation of a trunk's lateral axis from its parent's lateral axis.
 */
export function trunkTurn(
  body: IAutoMovieMotionHumanBody,
  bone: IAutoMovieBone,
): number {
  const limit: IAutoMovieJointConstraint | undefined =
    bone.constraint ?? AutoMovieEngineDefaultHumanoidRom[bone.bone];
  if (limit === undefined || limit.swingTwist !== undefined) return Math.PI;
  const a: number = excursion(limit.abduction);
  const t: number = excursion(limit.twist);
  const axes: IAutoMovieJointAxes | undefined =
    body.poseResolution.jointAxes[bone.bone];
  // The proximal twist and abduction turn X about orthogonal axes; sagittal flexion leaves X fixed.
  const sagittal: boolean =
    axes === undefined ||
    (axes.flexion.y === 0 &&
      axes.flexion.z === 0 &&
      axes.twistPlacement !== "distal");
  return (
    restTurn(bone) +
    (sagittal && a <= Math.PI / 2 && t <= Math.PI / 2
      ? angle(Math.cos(a) * Math.cos(t))
      : Math.min(Math.PI, a + t + excursion(limit.flexion)))
  );
}
