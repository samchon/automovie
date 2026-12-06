import type {
  AutoMovieRecoveryCurveData,
  AutoMovieRecoveryCurveFormat,
  IAutoMoviePolylineFit,
  IAutoMoviePolylineFitInput,
  IAutoMovieRecoveryObservationOptions,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";
import {
  convertRecoveryCurveBundle,
} from "../curve-conversion/convertRecoveryCurveBundle";
import type { IRecoveryCancellation } from "../cancellation/IRecoveryCancellation";
import { pollRecoveryCancellation } from "../cancellation/pollRecoveryCancellation";
import { fitRecoveryBezierPolyline } from "./fitRecoveryBezierPolyline";

/**
 * Fit one named, ordered millimetre polyline using its declared corners and
 * closure.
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
    const fit: IAutoMoviePolylineFit = fitRecoveryBezierPolyline(input);
    const value: AutoMovieRecoveryCurveData<IAutoMoviePolylineFit, Format> =
      convertRecoveryCurveBundle(
        fit,
        options.curveFormat,
      );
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
