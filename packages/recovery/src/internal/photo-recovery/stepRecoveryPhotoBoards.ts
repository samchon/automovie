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
    const src: readonly number[] = lens.matrix;
    const m0: number = src[0]! * Math.exp(step[0]!);
    const m1: number = src[1]! + step[2]!;
    const m2: number = src[2]! + step[3]!;
    const m4: number = src[4]! * Math.exp(step[1]!);
    const m5: number = src[5]! + step[4]!;
    const matrix: number[] = [
      m0,
      m1,
      m2,
      src[3]!,
      m4,
      m5,
      src[6]!,
      src[7]!,
      src[8]!,
    ];
    // Detects arithmetic overflow after exponential focal-length update.
    if (m0 <= 0 || m4 <= 0) return null;
    for (let k: number = 0; k < 9; k++)
      if (Math.abs(matrix[k]!) === Infinity) return null;
    let distortion: [number, number, number, number] | null = null;
    if (lens.distortion !== null) {
      const d0: number = lens.distortion[0] + step[5]!;
      const d1: number = lens.distortion[1] + step[6]!;
      const d2: number = lens.distortion[2] + step[7]!;
      const d3: number = lens.distortion[3] + step[8]!;
      // Detects arithmetic overflow in the updated distortion coefficients.
      if (
        Math.abs(d0) === Infinity ||
        Math.abs(d1) === Infinity ||
        Math.abs(d2) === Infinity ||
        Math.abs(d3) === Infinity
      )
        return null;
      distortion = [d0, d1, d2, d3];
    }
    lens = { matrix, distortion };
  }
  const poseCount: number = state.poses.length;
  const poses: IAutoMovieRecoveryMapPose[] = new Array<IAutoMovieRecoveryMapPose>(
    poseCount,
  );
  const poseStep: number[] = [0, 0, 0, 0, 0, 0];
  for (let i: number = 0; i < poseCount; i++) {
    const offset: number = shared + i * 6;
    poseStep[0] = step[offset]!;
    poseStep[1] = step[offset + 1]!;
    poseStep[2] = step[offset + 2]!;
    poseStep[3] = step[offset + 3]!;
    poseStep[4] = step[offset + 4]!;
    poseStep[5] = step[offset + 5]!;
    const trial: IAutoMovieRecoveryMapPose = stepRecoveryMapPose(
      state.poses[i]!,
      poseStep,
    );
    // Detects arithmetic overflow in the stepped camera pose.
    const rot: readonly number[] = trial.rotation;
    for (let k: number = 0; k < rot.length; k++)
      if (Math.abs(rot[k]!) === Infinity) return null;
    const tr: readonly number[] = trial.translation;
    if (
      Math.abs(tr[0]!) === Infinity ||
      Math.abs(tr[1]!) === Infinity ||
      Math.abs(tr[2]!) === Infinity
    )
      return null;
    poses[i] = trial;
  }
  return { lens, poses };
}
