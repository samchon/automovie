import { fitRecoveryHomography } from "../image-calibration/fitRecoveryHomography";
import { sampleRecoveryCameraIndices } from "../image-calibration/sampleRecoveryCameraIndices";
import type { IRecoveryPhotoBoardBudget } from "./IRecoveryPhotoBoardBudget";
import type { IRecoveryPhotoBoardFit } from "./IRecoveryPhotoBoardFit";
import type { IRecoveryPhotoCalibrationPolicy } from "./IRecoveryPhotoCalibrationPolicy";
import type { IRecoveryPhotoCorner } from "./IRecoveryPhotoCorner";
import { recoveryPhotoNumericalError } from "./recoveryPhotoNumericalError";

/**
 * Select a deterministic planar consensus and refit its normalized DLT.
 *
 * Use forward pixel error. The inverse homography returns metres, so
 * averaging the two directions would mix units. Sample four corners
 * without replacement after testing the complete fit.
 * https://doi.org/10.1145/358669.358692
 */
export function fitRecoveryPhotoBoard(
  corners: readonly IRecoveryPhotoCorner[],
  view: number,
  policy: IRecoveryPhotoCalibrationPolicy,
  budget: IRecoveryPhotoBoardBudget,
): IRecoveryPhotoBoardFit {
  function fit(
    selected: readonly IRecoveryPhotoCorner[],
  ): readonly number[] | null {
    const result: ReturnType<typeof fitRecoveryHomography> = fitRecoveryHomography(
      selected.map((corner: IRecoveryPhotoCorner) => corner.site),
      selected.map((corner: IRecoveryPhotoCorner) => corner.pixel),
      policy.minimumRatio,
      budget.maxSingularSweeps,
    );
    return result.success ? result.value.matrix : null;
  }
  let best: number[] = [];
  let bestError: number = Infinity;
  for (let trial: number = 0; trial < budget.maxResectionTrials; trial++) {
    const selected: readonly IRecoveryPhotoCorner[] = trial === 0 ? corners :
      sampleRecoveryCameraIndices(corners.length, 4, policy.seed, view, trial)
        .map((index: number): IRecoveryPhotoCorner => corners[index]!);
    const matrix: readonly number[] | null = fit(selected);
    if (matrix === null) continue;
    const m0: number = matrix[0]!;
    const m1: number = matrix[1]!;
    const m2: number = matrix[2]!;
    const m3: number = matrix[3]!;
    const m4: number = matrix[4]!;
    const m5: number = matrix[5]!;
    const m6: number = matrix[6]!;
    const m7: number = matrix[7]!;
    const m8: number = matrix[8]!;
    const indices: number[] = [];
    let total: number = 0;
    for (let i: number = 0; i < corners.length; i++) {
      const corner: IRecoveryPhotoCorner = corners[i]!;
      const sx: number = corner.site[0];
      const sy: number = corner.site[1];
      const q2: number = m6 * sx + m7 * sy + m8;
      if (q2 === 0) continue;
      const q0: number = m0 * sx + m1 * sy + m2;
      const q1: number = m3 * sx + m4 * sy + m5;
      const error: number = Math.hypot(
        q0 / q2 - corner.pixel[0],
        q1 / q2 - corner.pixel[1],
      );
      if (error <= policy.supportPx) {
        indices.push(i);
        total += error;
      }
    }
    if (
      indices.length > best.length ||
      (indices.length === best.length &&
      total < bestError)
    ) {
      best = indices;
      bestError = total;
      if (best.length === corners.length) {
        if (trial === 0) return { homography: matrix, corners, rejected: [] };
        break;
      }
    }
  }
  if (best.length < 4 || best.length < policy.minimumSupport * corners.length)
    throw recoveryPhotoNumericalError("photo-board: insufficient homography support");
  const accepted: IRecoveryPhotoCorner[] = best.map(
    (index: number): IRecoveryPhotoCorner => corners[index]!,
  );
  const homography: readonly number[] | null = fit(accepted);
  if (homography === null)
    throw recoveryPhotoNumericalError("photo-board: degenerate consensus");
  const membership: Set<number> = new Set(best);
  const rejected: number[] = [];
  for (let i: number = 0; i < corners.length; i++)
    if (!membership.has(i)) rejected.push(i);
  return { homography, corners: accepted, rejected };
}
