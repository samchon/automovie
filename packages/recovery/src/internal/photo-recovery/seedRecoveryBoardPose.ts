import { AutoMovieGeometryMatrix3 } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMapPose } from "../contracts";

import { decomposeRecoveryMatrix } from "../least-squares/decomposeRecoveryMatrix";
import { recoveryNorm } from "../least-squares/recoveryNorm";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import type { IRecoveryPhotoBoardFit } from "./IRecoveryPhotoBoardFit";
import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";

/**
 * Extract a right-handed pose from K⁻¹H using the visible planar sign.
 *
 * Use the average column length to fix translation units. The third
 * column is a cross product, so the polar projection has positive
 * determinant on every resolved input. Check every retained depth.
 * https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/tr98-71.pdf
 */
export function seedRecoveryBoardPose(
  view: IRecoveryPhotoBoardFit,
  lens: IRecoveryPhotoLens,
  maxSweeps: number,
): IAutoMovieRecoveryMapPose {
  const h: readonly number[] = view.homography;
  const k: readonly number[] = lens.matrix;
  function unproject(i: number): AutoMovieVector3Tuple {
    const z: number = h[i + 6]!;
    const y: number = (h[i + 3]! - k[5]! * z) / k[4]!;
    return [(h[i]! - k[2]! * z - k[1]! * y) / k[0]!, y, z];
  }
  const a: AutoMovieVector3Tuple = unproject(0);
  const b: AutoMovieVector3Tuple = unproject(1);
  const translation: AutoMovieVector3Tuple = unproject(2);
  const [x, y] = view.corners[0]!.site;
  const sign: number = Math.sign(a[2] * x + b[2] * y + translation[2]);
  const scale: number = 2 * sign / (recoveryNorm(a) + recoveryNorm(b));
  // Detects arithmetic overflow in the reciprocal column scale.
  if (Math.abs(scale) === Infinity || scale === 0)
    throw new RecoverySolverRefusal("singular", "photo-board: unresolved board distance");
  for (const vector of [a, b, translation]) {
    for (let i: number = 0; i < 3; i++) vector[i] = vector[i]! * scale;
    // Detects arithmetic overflow when scaling the board pose columns.
    if (vector.some((value: number): boolean => Math.abs(value) === Infinity))
      throw new RecoverySolverRefusal("nonfinite", "photo-board: unrepresentable board frame");
  }
  const c: AutoMovieVector3Tuple = AutoMovieGeometryMatrix3.apply(
    AutoMovieGeometryMatrix3.skew(a),
    b,
  );
  const factor: IAutoMovieSingularDecomposition = decomposeRecoveryMatrix(
    [a, b, c],
    maxSweeps,
  );
  if (factor.numericalRank < 3)
    throw new RecoverySolverRefusal("singular", "photo-board: unresolved pose orientation");
  // [a, b, c] stores the target basis transposed, hence V Uᵀ.
  const rotation: number[] = new Array<number>(9).fill(0);
  for (let i: number = 0; i < 3; i++)
    for (let j: number = 0; j < 3; j++)
      for (let l: number = 0; l < 3; l++)
        rotation[i * 3 +
          j] =
          rotation[i * 3 +
          j]! + factor.rightColumns[l]![i]! * factor.leftColumns[l]![j]!;
  for (const { site } of view.corners)
    if (rotation[6]! * site[0] + rotation[7]! * site[1] + translation[2] <= 0)
      throw new RecoverySolverRefusal("seed", "photo-board: board crosses the camera plane");
  return { rotation, translation };
}
