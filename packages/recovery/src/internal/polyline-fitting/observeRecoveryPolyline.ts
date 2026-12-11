import type {
  AutoMovieRecoveryCurveData,
  AutoMovieRecoveryCurveFormat,
  IAutoMoviePolylineFit,
  IAutoMoviePolylineFitInput,
  IAutoMovieRecoveryObservationOptions,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

import { completeRecovery } from "../operation-results/completeRecovery";
import { terminateRecovery } from "../operation-results/terminateRecovery";
import type { IRecoveryCancellation } from "../cancellation/IRecoveryCancellation";
import { pollRecoveryCancellation } from "../cancellation/pollRecoveryCancellation";
import {
  convertRecoveryCurveBundle,
} from "../curve-conversion/convertRecoveryCurveBundle";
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
      return terminateRecovery(operator, "cancelled", ["Cancelled before fitting"]);
    if (!input.name.trim())
      return terminateRecovery(
        operator,
        "refused",
        [
          "A named ordered physical polyline, declared closure/corners and supported coefficient basis are required",
        ],
      );

    options.onProgress?.("polyline-fit", 0, 1);
    if (pollRecoveryCancellation(cancellation))
      return terminateRecovery(operator, "cancelled", ["Cancelled before fitting"]);
    const fit: IAutoMoviePolylineFit = fitRecoveryBezierPolyline(input);
    const value: AutoMovieRecoveryCurveData<IAutoMoviePolylineFit, Format> =
      convertRecoveryCurveBundle(fit, options.curveFormat);
    if (pollRecoveryCancellation(cancellation))
      return terminateRecovery(operator, "cancelled", ["Cancelled before coefficient return"]);
    options.onProgress?.("polyline-fit", 1, 1);
    if (pollRecoveryCancellation(cancellation))
      return terminateRecovery(operator, "cancelled", ["Cancelled before coefficient return"]);
    return completeRecovery(
      operator,
      fit.toleranceMet ? "complete" : "partial",
      value,
      fit.toleranceMet
        ? []
        : ["The requested finite-polyline tolerance remains unresolved"],
    );
  } catch (error) {
    return terminateRecovery(
      operator,
      cancellation.requested ? "cancelled" : "failed",
      [error instanceof Error ? error.message : String(error)],
    );
  }
}
