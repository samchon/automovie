import type {
  AutoMovieRecoveryCurveData,
  AutoMovieRecoveryCurveFormat,
  IAutoMoviePolylineFit,
  IAutoMoviePolylineFitInput,
  IAutoMovieRecoveryObservationOptions,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

import { convertRecoveryCurves } from "../../curves/internal/convertRecoveryCurves";
import { AutoMovieRecoveryBezierFit } from "../../fitting/AutoMovieRecoveryBezierFit";
import {
  type IRecoveryCancellation,
  pollRecoveryCancellation,
} from "../../internal/pollRecoveryCancellation";

/*
 * Fit one caller-ordered polyline through the shared tangent-constrained cubic
 * solver. Closure and correspondence are input facts. The result bounds only
 * the supplied finite polyline, not an unknown continuous surface. Adaptive
 * smooth joins are G1; physical span widths do not imply C1. Hermite conversion
 * retains those widths. Cancellation/progress checkpoints occur before fitting
 * and after basis conversion.
 */
export function observeRecoveryPolyline<
  Format extends AutoMovieRecoveryCurveFormat,
>(
  input: IAutoMoviePolylineFitInput,
  options: Pick<
    IAutoMovieRecoveryObservationOptions<Format>,
    "curveFormat" | "cancelled" | "onProgress"
  >,
): IAutoMovieRecoveryResult<
  AutoMovieRecoveryCurveData<IAutoMoviePolylineFit, Format>
> {
  const operator: IAutoMovieRecoveryResult<never>["operator"] =
    "ordered-polyline-v1";
  const cancellation: IRecoveryCancellation = {
    probe: options.cancelled,
    requested: false,
    callback: false,
  };
  try {
    if (pollRecoveryCancellation(cancellation))
      return {
        operator,
        success: false,
        type: "cancelled",
        diagnostics: ["Cancelled before fitting"],
      };
    if (!input.name.trim())
      return {
        operator,
        success: false,
        type: "refused",
        diagnostics: [
          "A named ordered physical polyline, declared closure/corners and supported coefficient basis are required",
        ],
      };

    options.onProgress?.("polyline-fit", 0, 1);
    if (pollRecoveryCancellation(cancellation))
      return {
        operator,
        success: false,
        type: "cancelled",
        diagnostics: ["Cancelled before fitting"],
      };
    const fit: IAutoMoviePolylineFit = AutoMovieRecoveryBezierFit.fit(input);
    const value: AutoMovieRecoveryCurveData<IAutoMoviePolylineFit, Format> =
      convertRecoveryCurves(fit, options.curveFormat);
    if (pollRecoveryCancellation(cancellation))
      return {
        operator,
        success: false,
        type: "cancelled",
        diagnostics: ["Cancelled before coefficient return"],
      };
    options.onProgress?.("polyline-fit", 1, 1);
    if (pollRecoveryCancellation(cancellation))
      return {
        operator,
        success: false,
        type: "cancelled",
        diagnostics: ["Cancelled before coefficient return"],
      };
    return {
      operator,
      success: true,
      type: fit.toleranceMet ? "complete" : "partial",
      value,
      diagnostics: fit.toleranceMet
        ? []
        : ["The requested finite-polyline tolerance remains unresolved"],
    };
  } catch (error) {
    return {
      operator,
      success: false,
      type: cancellation.requested ? "cancelled" : "failed",
      diagnostics: [error instanceof Error ? error.message : String(error)],
    };
  }
}
