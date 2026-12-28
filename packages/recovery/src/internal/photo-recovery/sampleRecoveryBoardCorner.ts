import type {
  AutoMovieVector2Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMapPose } from "../contracts";

import { transformRecoveryMapPoint } from "../camera-calibration/transformRecoveryMapPoint";
import type { IRecoveryPhotoBoardRay } from "./IRecoveryPhotoBoardRay";
import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import { sampleRecoveryPhotoLens } from "./sampleRecoveryPhotoLens";

/** Score a forward sample without creating camera or point derivatives. */
export function sampleRecoveryBoardCorner(
  site: Readonly<AutoMovieVector2Tuple>,
  pose: IAutoMovieRecoveryMapPose,
  lens: IRecoveryPhotoLens,
): IRecoveryPhotoBoardRay | null {
  const { rotated, camera } = transformRecoveryMapPoint(pose, [
    site[0],
    site[1],
    0,
  ]);
  const depth: number = camera[2];
  // Detects arithmetic overflow in transformed camera depth.
  if (depth <= 0 || depth === Infinity) return null;
  const x: number = camera[0] / depth;
  const y: number = camera[1] / depth;
  return { rotated, depth, x, y, sample: sampleRecoveryPhotoLens(x, y, lens) };
}
