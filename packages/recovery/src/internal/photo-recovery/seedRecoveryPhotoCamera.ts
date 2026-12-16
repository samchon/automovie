import { AutoMovieCoreMatrix3 } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMapDesignFit,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
  IAutoMovieResult,
} from "@automovie/interface";

import { isRecoveryCameraArithmeticOverflow } from "../camera-calibration/isRecoveryCameraArithmeticOverflow";
import { projectRecoveryMapPoint } from "../camera-calibration/projectRecoveryMapPoint";
import { solveRecoveryMapDesign } from "../camera-sparse-fit/solveRecoveryMapDesign";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import { refuseRecoveryCameraBudget } from "../operation-results/refuseRecoveryCameraBudget";
import type { IRecoveryPhotoAnchor } from "./IRecoveryPhotoAnchor";
import type { IRecoveryPhotoSeed } from "./IRecoveryPhotoSeed";
import { isRecoveryPhotoNumericalError } from "./isRecoveryPhotoNumericalError";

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
  budget: IAutoMovieRecoveryCameraMapBudget,
): IAutoMovieResult<IRecoveryPhotoSeed, IAutoMovieRecoveryError, null> {
  if (
    !(minimumRatio > 0 && minimumRatio <= 1) ||
    !Number.isFinite(tolerancePx) || tolerancePx < 0 ||
    !Number.isSafeInteger(budget.maxSingularSweeps) || budget.maxSingularSweeps < 1 ||
    !Number.isSafeInteger(budget.maxLinearEntries) || budget.maxLinearEntries < 1
  )
    throw new Error("photo-recovery: invalid seed conditioning or pixel tolerance");
  // The map solver budgets three data rows and two potential damping rows.
  const entries: number = (3 + 2) * 2;
  if (budget.maxLinearEntries < entries)
    return refuseRecoveryCameraBudget(
      "$input.budget.maxLinearEntries", entries, budget.maxLinearEntries,
      "Insufficient workspace for two camera rays.",
    );
  function refuse(reason: string): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IDiagnostic> {
    return { success: false, value: null, errors: [recoveryFinding("$input.anchors", "refused", reason)] };
  }
  if (
    !rotation.every(Number.isFinite) ||
    !anchors.every((anchor: IRecoveryPhotoAnchor): boolean =>
      anchor.site.every(Number.isFinite) && anchor.pixel.every(Number.isFinite),
    )
  )
    return refuse("Seed points and orientation must be finite.");
  try {
    // Each three-term dot of unit rows has at most five rounded
    // operations. Allow one additional rounded input per product.
    const precision: number = 8 * Number.EPSILON;
    const gram: number[] = AutoMovieCoreMatrix3.multiply(rotation, AutoMovieCoreMatrix3.transpose(rotation));
    if (gram.some((value: number, i: number): boolean => Math.abs(value - (i % 4 === 0 ? 1 : 0)) > precision))
      return refuse("The camera rotation must have orthonormal rows.");
    if (AutoMovieCoreMatrix3.determinantOfRows([rotation.slice(0, 3), rotation.slice(3, 6), rotation.slice(6)]) <= 0)
      return refuse("The camera rotation must preserve orientation.");
    const [first, second] = anchors;
    const r: AutoMovieVector3Tuple = AutoMovieCoreMatrix3.apply(chart.inverse, [...first.pixel, 1]);
    const s: AutoMovieVector3Tuple = AutoMovieCoreMatrix3.apply(chart.inverse, [...second.pixel, 1]);
    const p: AutoMovieVector3Tuple = AutoMovieCoreMatrix3.apply(rotation, first.site);
    const q: AutoMovieVector3Tuple = AutoMovieCoreMatrix3.apply(rotation, second.site);
    const delta: number[] = p.map((v: number, i: number): number => v - q[i]!);
    if (delta.some(isRecoveryCameraArithmeticOverflow)) return refuse("Unrepresentable anchor displacement.");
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
    if (isRecoveryCameraArithmeticOverflow(d) || isRecoveryCameraArithmeticOverflow(e))
      return refuse("Unrepresentable fitted depths.");
    if (d <= 0 || e <= 0) return refuse("Both anchors must have positive fitted depth.");
    const translation: AutoMovieVector3Tuple = [0, 0, 0];
    for (let i: number = 0; i < 3; i++) {
      const a: number = d * r[i]! - p[i]!;
      const b: number = e * s[i]! - q[i]!;
      if (isRecoveryCameraArithmeticOverflow(a) || isRecoveryCameraArithmeticOverflow(b))
        return refuse("Unrepresentable anchor translation.");
      translation[i] = a / 2 + b / 2;
    }
    const pose: IAutoMovieRecoveryMapPose = { rotation: [...rotation], translation };
    let maximumErrorPx: number = 0;
    for (const anchor of anchors) {
      const projection: IAutoMovieRecoveryMapProjection | null =
        projectRecoveryMapPoint(pose, anchor.site, chart.matrix);
      if (projection === null) return refuse("A seed anchor is behind the camera.");
      const dx: number = projection.pixel[0] - anchor.pixel[0];
      const dy: number = projection.pixel[1] - anchor.pixel[1];
      maximumErrorPx = Math.max(maximumErrorPx, Math.hypot(dx, dy));
    }
    if (isRecoveryCameraArithmeticOverflow(maximumErrorPx) || maximumErrorPx > tolerancePx) return refuse("The seed misses an anchor beyond its pixel tolerance.");
    return { success: true, value: { scaleSource, pose, designRatio: fit.designRatio, maximumErrorPx } };
  } catch (error) {
    if (isRecoveryPhotoNumericalError(error)) return refuse(error.message);
    throw error;
  }
}
