import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import type { IPrepareMountMaterialSeatContext } from "./IPrepareMountMaterialSeatContext";
import { tread } from "./tread";

/*
 * Prepared mounted pose and its associated contact goals.
 */
/**
 * Whether one side's tread admits the settled rider's level foot: the same
 * finite bearing check the fit makes before it publishes any support, its
 * ball on the tread inside the iron and clear of every other solid of the
 * mount.
 * Parameter body: The measured rider.
 * Parameter support: The named material prepared for this mount.
 * Parameter preferred: The settled posture, with the admitted seat root.
 * Parameter side: The tread's side.
 * Returns: Whether the tread has a bearing foothold.
 */
export function preparePrepareCoupledMountFoothold(
  body: IAutoMovieMotionHumanBody,
  preferred: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
): (support: IPrepareMountMaterialSeatContext) => boolean {
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)({
    ...preferred,
    limbs: {},
  }).pose;
  return (support: IPrepareMountMaterialSeatContext): boolean =>
    tread(body, support, pose, side) !== undefined;
}
