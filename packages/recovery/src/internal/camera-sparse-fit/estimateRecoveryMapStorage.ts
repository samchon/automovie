import { countRecoveryMapCameraUnknowns } from "../camera-calibration/countRecoveryMapCameraUnknowns";
import type { IRecoveryMapSize } from "./IRecoveryMapSize";
import type { IRecoveryMapStorage } from "./IRecoveryMapStorage";

/**
 * State the bytes of the matrices of one damped joint fit from its counts.
 *
 * Each observation gives two rows with the unknowns of all cameras, the three
 * of its landmark and the residual. The elimination of a landmark keeps its
 * triangle and passes the other rows to the cameras, and the damping adds one
 * row for each unknown. The factors of the cameras are the scaled design, its
 * left and its right singular vectors. The headers of the arrays are not
 * included.
 */
export function estimateRecoveryMapStorage(
  { cameras, landmarks, observations, unknowns }: IRecoveryMapSize,
): IRecoveryMapStorage {
  const width: number = unknowns ?? countRecoveryMapCameraUnknowns(cameras);
  const rows: number = 2 * observations;
  const design: number = Float64Array.BYTES_PER_ELEMENT * rows * (width + 4);
  const elimination: number = Float64Array.BYTES_PER_ELEMENT *
    (3 * landmarks * (width + 4) + (rows + width) * (width + 1));
  // The rank is measured on the undamped rows, compressed when they are tall.
  const left: number = rows - 3 * landmarks;
  const solved: number = left >= 2 * width ? width : left;
  const factor: number = Float64Array.BYTES_PER_ELEMENT *
    width *
    (left +
    solved +
    width);
  return { design, elimination, factor, total: design + elimination + factor };
}
