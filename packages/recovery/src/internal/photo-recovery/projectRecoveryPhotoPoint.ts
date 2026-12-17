import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
} from "@automovie/interface";

import { projectRecoveryMapPoint } from "../camera-calibration/projectRecoveryMapPoint";
import type { IRecoveryPhotoProjection } from "./IRecoveryPhotoProjection";

/**
 * Project a posed site with the intrinsic freedoms of a photo hypothesis.
 *
 * The pinhole pixel is (fx x + skew y + cx, fy y + cy) on a ray
 * (x,y,1). Differentiate in the original corrected pixel chart.
 * Fixed intrinsics require independent evidence. A focal trial used
 * only for initialization leaves the corresponding columns free.
 *
 * @param pose World-to-camera pose in the point's length units.
 * @param point Posed site in the trial world frame.
 * @param intrinsic Admitted row-major pinhole calibration.
 * @param freedom Fixed gives no columns. Square uses a shared focal
 *   length, cx and cy with verified square pixels and zero skew.
 *   Free uses fx, fy, skew, cx and cy independently.
 * @returns Pixel and derivatives, or null at nonpositive depth.
 * @throws For an inconsistent square chart or unrepresentable projection.
 */
export function projectRecoveryPhotoPoint(
  pose: IAutoMovieRecoveryMapPose,
  point: Readonly<AutoMovieVector3Tuple>,
  intrinsic: readonly number[],
  freedom: "fixed" | "square" | "free",
): IRecoveryPhotoProjection | null {
  if (
    !pose.rotation.every(Number.isFinite) ||
    !pose.translation.every(Number.isFinite) ||
    !point.every(Number.isFinite)
  )
    throw new Error("photo-recovery: finite pose and site required");
  if (
    freedom === "square" &&
    (intrinsic[0] !== intrinsic[4] ||
    intrinsic[1] !== 0)
  )
    throw new Error("photo-recovery: square pixels require tied focal lengths and zero skew");
  const ray: AutoMovieVector2Tuple | undefined = freedom === "fixed"
    ? undefined
    : [0, 0];
  const projection: IAutoMovieRecoveryMapProjection | null = projectRecoveryMapPoint(
    pose,
    point,
    intrinsic,
    ray,
  );
  if (projection === null) return null;
  if (ray === undefined) return { ...projection, intrinsicJacobian: [[], []] };
  const [x, y] = ray;
  return {
    ...projection,
    intrinsicJacobian: freedom === "square"
      ? [
          [x, 1, 0],
          [y, 0, 1],
        ]
      : [
          [x, 0, y, 1, 0],
          [0, y, 0, 0, 1],
        ],
  };
}
