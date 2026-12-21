import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

import { stepRecoveryMapPose } from "../camera-calibration/stepRecoveryMapPose";
import type { IRecoveryPhotoBoardState } from "./IRecoveryPhotoBoardState";
import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";

/** Update the original lens and each pose in a detached trial state. */
export function stepRecoveryPhotoBoards(
  state: IRecoveryPhotoBoardState,
  step: readonly number[],
): IRecoveryPhotoBoardState | null {
  const shared: number = step.length - 6 * state.poses.length;
  let lens: IRecoveryPhotoLens = state.lens;
  if (shared > 0) {
    const matrix: number[] = [...lens.matrix];
    matrix[0] = matrix[0]! * Math.exp(step[0]!);
    matrix[4] = matrix[4]! * Math.exp(step[1]!);
    matrix[1] = matrix[1]! + step[2]!;
    matrix[2] = matrix[2]! + step[3]!;
    matrix[5] = matrix[5]! + step[4]!;
    // Detects arithmetic overflow after exponential focal-length update.
    if (
      matrix.some((value: number): boolean => Math.abs(value) === Infinity) ||
      matrix[0]! <= 0 ||
      matrix[4]! <= 0
    )
      return null;
    const distortion: [number, number, number, number] | null = lens.distortion === null
      ? null
      : [
          lens.distortion[0] + step[5]!,
          lens.distortion[1] + step[6]!,
          lens.distortion[2] + step[7]!,
          lens.distortion[3] + step[8]!,
        ];
    // Detects arithmetic overflow in the updated distortion coefficients.
    if (
      distortion !== null &&
      distortion.some((value: number): boolean => Math.abs(value) === Infinity)
    )
      return null;
    lens = { matrix, distortion };
  }
  const poses: IAutoMovieRecoveryMapPose[] = [];
  for (const [i, pose] of state.poses.entries()) {
    const offset: number = shared + i * 6;
    const trial: IAutoMovieRecoveryMapPose = stepRecoveryMapPose(
      pose,
      step.slice(offset, offset + 6),
    );
    // Detects arithmetic overflow in the stepped camera pose.
    if (
      trial.rotation.some((value: number): boolean => Math.abs(value) === Infinity) ||
      trial.translation.some((value: number): boolean => Math.abs(value) === Infinity)
    )
      return null;
    poses.push(trial);
  }
  return { lens, poses };
}
