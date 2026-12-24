import type {
  IAutoMovieRecoveryAtlasObservationInput,
  IAutoMovieRecoveryError,
} from "@automovie/interface";

import { RECOVERY_METRE_TOLERANCE } from "../operation-settings/RECOVERY_METRE_TOLERANCE";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";

/** The input of an atlas observation with a meaning in every setting of the fit and of the realization. */
export function settleRecoveryAtlasInput(
  given: IAutoMovieRecoveryAtlasObservationInput,
  found: IAutoMovieRecoveryError.IAdmission[],
): IAutoMovieRecoveryAtlasObservationInput {
  return {
    ...settleRecoverySettings(given, "$input", [
      "toleranceMm",
      "maxSpans",
      "cornerDegrees",
      "maxPatchesPerChart",
      "maxIterations",
      "maxObservationRowsPerChart",
      "maxRefinementsPerChart",
      "maxIntervals",
      "maxCharts",
      "physicalGradientLengthMm",
    ], found),
    tessellation: settleRecoverySettings(
      given.tessellation,
      "$input.tessellation",
      ["toleranceMm", "maxCells", "maxVertices"],
      found,
      RECOVERY_METRE_TOLERANCE,
    ),
  };
}
