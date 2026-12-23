import { AutoMovieGeometryMatrix3 } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMapDesignFit,
  IAutoMovieRecoveryMapPose,
  IAutoMovieResult,
} from "@automovie/interface";

import { solveRecoveryMapDesign } from "../camera-sparse-fit/solveRecoveryMapDesign";
import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import type { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { refuseRecoveryCameraBudget } from "../operation-results/refuseRecoveryCameraBudget";
import { undecidedRecoveryFinding } from "../operation-results/undecidedRecoveryFinding";
import type { IRecoveryPhotoAnchor } from "./IRecoveryPhotoAnchor";
import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import type { IRecoveryPhotoSeed } from "./IRecoveryPhotoSeed";
import { checkPhotoRotation } from "./checkPhotoRotation";
import { sampleRecoveryPhotoLens } from "./sampleRecoveryPhotoLens";

/**
 * Seed one oriented view from two posed sites, even on a planar subject.
 *
 * With known rotation R, normalized rays r and s and depths d and e,
 * subtract the two pinhole equations to eliminate translation. Solve
 * d r − e s = R (P − Q) by least squares. Average the two implied
 * translations and check both projected endpoints in the original chart.
 * A different orientation or calibration hypothesis needs a new seed.
 *
 * @param chart Admitted pinhole matrix and inverse in the anchor chart.
 * @param rotation Proper row-major world-to-camera rotation for this trial.
 * @param anchors Corresponding sites and pixels in the same order.
 * @param scaleSource Independent scale evidence admitted by the caller.
 *   This seed cannot verify an external measurement.
 * @param minimumRatio Positive conditioning floor for the normalized rays.
 * @param tolerancePx Maximum allowed Euclidean image error at either anchor.
 * @param budget Workspace and Jacobi sweeps for the three-by-two solve.
 * @returns A conditional seed or a diagnostic for this view hypothesis.
 */
export function seedRecoveryPhotoCamera(
  chart: IAutoMovieRecoveryCameraChartCreation.IResult,
  rotation: readonly number[],
  anchors: readonly [IRecoveryPhotoAnchor, IRecoveryPhotoAnchor],
  scaleSource: IRecoveryPhotoSeed["scaleSource"],
  minimumRatio: number,
  tolerancePx: number,
  budget: Pick<IAutoMovieRecoveryCameraMapBudget, "maxSingularSweeps" | "maxLinearEntries">,
): IAutoMovieResult<IRecoveryPhotoSeed, IAutoMovieRecoveryError, null> {
  if (
    minimumRatio <= 0 || minimumRatio > 1 ||
    tolerancePx < 0 ||
    !Number.isSafeInteger(budget.maxSingularSweeps) || budget.maxSingularSweeps < 1 ||
    !Number.isSafeInteger(budget.maxLinearEntries) || budget.maxLinearEntries < 1
  )
    return {
      success: false, value: null,
      errors: [recoveryFinding("$input", "refused", "Check conditioning, pixel tolerance and workspace limits.")],
    };
  // The map solver budgets three data rows and two potential damping rows.
  const entries: number = (3 + 2) * 2;
  if (budget.maxLinearEntries < entries)
    return refuseRecoveryCameraBudget(
      "$input.budget.maxLinearEntries", entries, budget.maxLinearEntries,
      "Insufficient workspace for two camera rays.",
    );
  function refuse(
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IDiagnostic> {
    return {
      success: false,
      value: null,
      errors: [recoveryFinding("$input.anchors", "refused", reason)],
    };
  }
  try {
    const problem: string | null = checkPhotoRotation(rotation);
    if (problem) return refuse(problem);
    const [first, second] = anchors;
    const r: AutoMovieVector3Tuple = AutoMovieGeometryMatrix3.apply(chart.inverse, [
      ...first.pixel,
      1,
    ]);
    const s: AutoMovieVector3Tuple = AutoMovieGeometryMatrix3.apply(chart.inverse, [
      ...second.pixel,
      1,
    ]);
    const p: AutoMovieVector3Tuple = AutoMovieGeometryMatrix3.apply(
      rotation,
      first.site,
    );
    const q: AutoMovieVector3Tuple = AutoMovieGeometryMatrix3.apply(
      rotation,
      second.site,
    );
    const delta: number[] = p.map((v: number, i: number): number => v - q[i]!);
    // Detects arithmetic overflow in the anchor displacement vector.
    if (delta.some((value: number): boolean => Math.abs(value) === Infinity))
      return refuse("Unrepresentable anchor displacement.");
    const scale: number = Math.max(...delta.map(Math.abs));
    if (scale === 0) return refuse("The two anchor sites coincide.");
    const fit: IAutoMovieRecoveryMapDesignFit = solveRecoveryMapDesign(
      r.map((v: number, i: number): number[] => [v, -s[i]!]),
      delta.map((value: number): number => value / scale),
      // Core Jacobi treats directions at 8 ε max(rows, columns) as null.
      Math.max(minimumRatio, 24 * Number.EPSILON),
      0,
      budget,
    );
    const d: number = fit.step[0]! * scale;
    const e: number = fit.step[1]! * scale;
    // Detects arithmetic overflow in the rescaled fitted depths.
    if (Math.abs(d) === Infinity || Math.abs(e) === Infinity)
      return refuse("Unrepresentable fitted depths.");
    if (d <= 0 || e <= 0)
      return refuse("Both anchors must have positive fitted depth.");
    const translation: AutoMovieVector3Tuple = [0, 0, 0];
    for (let i: number = 0; i < 3; i++) {
      const a: number = d * r[i]! - p[i]!;
      const b: number = e * s[i]! - q[i]!;
      // Detects arithmetic overflow in the inferred anchor translations.
      if (Math.abs(a) === Infinity || Math.abs(b) === Infinity)
        return refuse("Unrepresentable anchor translation.");
      translation[i] = a / 2 + b / 2;
    }
    const pose: IAutoMovieRecoveryMapPose = {
      rotation: [...rotation],
      translation,
    };
    let maximumErrorPx: number = 0;
    // The rotated sites are already known. Only pixels enter this test.
    // A derivative in arbitrary site units can overflow at a finite pixel.
    const lens: IRecoveryPhotoLens = { matrix: chart.matrix, distortion: null };
    for (const [anchor, point] of [
      [first, p],
      [second, q],
    ] as const) {
      const depth: number = point[2] + translation[2];
      // Detects arithmetic overflow in the reprojected anchor depth.
      if (depth <= 0 || depth === Infinity)
        return refuse("A seed anchor has invalid camera depth.");
      const [x, y] = sampleRecoveryPhotoLens(
        (point[0] + translation[0]) / depth,
        (point[1] + translation[1]) / depth,
        lens,
      ).pixel;
      const dx: number = x - anchor.pixel[0];
      const dy: number = y - anchor.pixel[1];
      maximumErrorPx = Math.max(maximumErrorPx, Math.hypot(dx, dy));
    }
    // Detects arithmetic overflow in the maximum pixel residual.
    if (maximumErrorPx === Infinity || maximumErrorPx > tolerancePx)
      return refuse("The seed misses an anchor beyond its pixel tolerance.");
    return {
      success: true,
      value: { scaleSource, pose, designRatio: fit.designRatio, maximumErrorPx },
    };
  } catch (error) {
    const refusal: RecoverySolverRefusal | null = readRecoverySolverRefusal(error);
    if (refusal === null) throw error;
    return undecidedRecoveryFinding(
      "$input.anchors",
      { termination: refusal.termination },
      "The rays of the two anchors determine their depths.",
      refusal.message,
      "Use anchors that are farther apart in the photo, or raise the sweep limit.",
    );
  }
}
