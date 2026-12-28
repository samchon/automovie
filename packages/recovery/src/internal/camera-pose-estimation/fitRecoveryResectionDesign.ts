import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryResectionDesign,
  IAutoMovieRecoveryResectionDesignTrace,
} from "../contracts";

import { createRecoveryPixelRay } from "./createRecoveryPixelRay";
import { solveRecoveryPointPose } from "./solveRecoveryPointPose";

/**
 * Initialize a calibrated camera from world points and their pixels.
 *
 * Three or more points in any arrangement serve that does not leave the camera
 * free to turn, so a flat board or a facade is enough and points on one line are
 * not. The pose is the one closest to the viewing rays. It follows a change of
 * the world's origin, axes and unit.
 *
 * @param points The world points.
 * @param pixels The pixel observation paired with each point.
 * @param inverse The row-major inverse calibration matrix.
 * @param policy The camera map policy, whose design singular ratio admits the
 *   three turns.
 * @param budget The linear entry and singular sweep budget.
 * @param trace A fresh caller-owned trace that receives the stage reached and
 *   the poses found.
 * @returns The best pose, its evidence and the other local minima.
 * @throws For unpaired points, fewer than three points, an exceeded budget, and
 *   points that leave the pose open or in front of no camera.
 */
export function fitRecoveryResectionDesign(
  points: readonly (readonly [number, number, number])[],
  pixels: readonly (readonly [number, number])[],
  inverse: readonly number[],
  policy: IAutoMovieRecoveryCameraMapPolicy,
  budget: IAutoMovieRecoveryCameraMapBudget,
  trace?: IAutoMovieRecoveryResectionDesignTrace,
): IAutoMovieRecoveryResectionDesign {
  if (trace) trace.stage = "admission";
  if (points.length !== pixels.length)
    throw new Error("camera-resection: paired points required");
  const rays: AutoMovieVector3Tuple[] = pixels.map(
    (pixel: readonly [number, number]): AutoMovieVector3Tuple =>
      createRecoveryPixelRay(inverse, pixel),
  );
  if (trace) trace.stage = "search";
  const design: IAutoMovieRecoveryResectionDesign = solveRecoveryPointPose(
    rays,
    points,
    policy.minimumDesignSingularRatio,
    budget,
  );
  if (trace) {
    trace.stage = "complete";
    trace.poses = [design, ...design.alternatives].map(
      (
        { pose }: IAutoMovieRecoveryResectionDesign.IMinimum,
      ): IAutoMovieRecoveryMapPose => structuredClone(pose),
    );
  }
  return design;
}
