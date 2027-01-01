import { requiredRecoveryCameraTrials } from "../image-calibration/requiredRecoveryCameraTrials";
import { sampleRecoveryCameraIndices } from "../image-calibration/sampleRecoveryCameraIndices";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import type { IRecoveryPhotoBoardBudget } from "./IRecoveryPhotoBoardBudget";
import type { IRecoveryPhotoBoardFit } from "./IRecoveryPhotoBoardFit";
import type { IRecoveryPhotoCalibrationPolicy } from "./IRecoveryPhotoCalibrationPolicy";
import type { IRecoveryPhotoChart } from "./IRecoveryPhotoChart";
import type { IRecoveryPhotoCorner } from "./IRecoveryPhotoCorner";
import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import { fitRecoveryPhotoChart } from "./fitRecoveryPhotoChart";

/**
 * Select a deterministic planar consensus and refit its normalized DLT.
 *
 * A lens that bends straight lines is taken out of the pixels first. The
 * homography then leads to the straight picture with the same matrix.
 * Use forward pixel error. The inverse homography returns metres, so
 * averaging the two directions would mix units. Sample four corners
 * without replacement after testing the complete fit. A sample that fixes no
 * homography, such as three corners on one board line, takes one of the allowed
 * trials but does not count toward the asked confidence.
 * https://doi.org/10.1145/358669.358692
 */
export function fitRecoveryPhotoBoard(
  corners: readonly IRecoveryPhotoCorner[],
  view: number,
  policy: IRecoveryPhotoCalibrationPolicy,
  budget: IRecoveryPhotoBoardBudget,
  lens?: IRecoveryPhotoLens,
): IRecoveryPhotoBoardFit {
  const chart: IRecoveryPhotoChart | null = fitRecoveryPhotoChart(
    corners,
    policy,
    budget,
    lens,
  );
  if (chart === null)
    throw new RecoverySolverRefusal("seed", "photo-board: a corner lies outside the lens");
  let best: number[] = [];
  let bestError: number = Infinity;
  /** Random samples that reach the asked confidence for the best support. */
  let required: number = Infinity;
  /** Random samples that fixed a homography. */
  let sampled: number = 0;
  let draws: number = 0;
  // The first trial fits all corners and is no random sample.
  for (let trial: number = 0; trial < budget.maxResectionTrials && sampled < required; trial++) {
    if (trial > 0) ++draws;
    const selected: readonly number[] = trial === 0 ? [...corners.keys()] :
      sampleRecoveryCameraIndices(corners.length, 4, policy.seed, view, trial);
    const fitted: ReturnType<IRecoveryPhotoChart["fit"]> = chart.fit(selected);
    if (fitted === null) continue;
    if (trial > 0) sampled++;
    const indices: number[] = [];
    let total: number = 0;
    for (const [i, error] of fitted.errors.entries())
      if (error < Infinity && error <= policy.supportPx) {
        indices.push(i);
        total += error;
      }
    if (
      indices.length > best.length ||
      (indices.length === best.length &&
      total < bestError)
    ) {
      best = indices;
      bestError = total;
      if (policy.samplingConfidence !== undefined)
        required = requiredRecoveryCameraTrials(corners.length, best.length, 4, policy.samplingConfidence);
      if (best.length === corners.length) {
        if (trial === 0)
          return { homography: fitted.homography, corners, rejected: [] };
        break;
      }
    }
  }
  // A refit can move corners across the support boundary in both directions.
  // Freeze only a membership that the published homography reproduces.
  const visited: Set<string> = new Set();
  for (let iteration: number = 0; iteration < budget.maxRefinementIterations; ++iteration) {
    if (best.length < 4 || best.length < policy.minimumSupport * corners.length)
      throw new RecoverySolverRefusal("missingEvidence", "photo-board: insufficient homography support");
    const key: string = best.join(",");
    if (visited.has(key))
      throw new RecoverySolverRefusal("stalled", "photo-board: consensus membership cycles");
    visited.add(key);
    const refit: ReturnType<IRecoveryPhotoChart["fit"]> = chart.fit(best);
    if (refit === null)
      throw new RecoverySolverRefusal("singular", "photo-board: degenerate consensus");
    const accepted: number[] = [];
    const rejected: number[] = [];
    for (const [i, error] of refit.errors.entries())
      if (error < Infinity && error <= policy.supportPx) accepted.push(i);
      else rejected.push(i);
    if (accepted.length === best.length && accepted.every((index: number, i: number): boolean => index === best[i])) {
      if (policy.samplingConfidence !== undefined)
        required = requiredRecoveryCameraTrials(corners.length, best.length, 4, policy.samplingConfidence);
      return {
        homography: refit.homography,
        corners: best.map((index: number): IRecoveryPhotoCorner => corners[index]!),
        rejected,
        ...(policy.samplingConfidence !== undefined && rejected.length > 0 && sampled < required
          ? { exhausted: { draws, usable: sampled, required } }
          : {}),
      };
    }
    best = accepted;
  }
  throw new RecoverySolverRefusal("exhausted", "photo-board: consensus did not settle within the refinement limit");
}
