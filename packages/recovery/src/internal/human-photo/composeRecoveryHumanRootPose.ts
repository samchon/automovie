import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Compose an external camera/PnP world rigid transform `(R_ext, t_ext)` on the
 * left of an articulated Human root pose `(R_0, t_0)` whose bind-pose pelvis
 * origin `bindPivot` (`j_0(theta)`) shifts with anthropometric parameters:
 *   `R_0' = R_ext * R_0`
 *   `t_0' = R_ext * (t_0 + j_0) - j_0 + t_ext`
 *
 * Eliminates up to `2 * ||j_0||` pivot-offset drift under world rotations.
 *
 * Source: `google/GNM@786bc242b0c3` (Apache-2.0),
 * `gnm/prediction/fitter/math.py:300-355`, `pnp_initializer.py:293-305`.
 */
export function composeRecoveryHumanRootPose(
  root: IAutoMovieRigidTransform,
  external: IAutoMovieRigidTransform,
  bindPivot: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  return AutoMovieGeometryRigidTransform.composeRootPivot(
    root,
    external,
    bindPivot,
  );
}
