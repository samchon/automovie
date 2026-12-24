import type {
  IAutoMovieConicApproximation,
  IAutoMovieRecoveryError,
} from "@automovie/interface";

import { describeRecoverySettings } from "../operation-settings/describeRecoverySettings";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";

/** The options of a conic fit with a meaning in each, and a line about each assumed one. */
export function settleRecoveryConicOptions(
  given: IAutoMovieConicApproximation.IOptions,
): { options: IAutoMovieConicApproximation.IOptions; assumed: string[] } {
  const found: IAutoMovieRecoveryError.IAdmission[] = [];
  const options: IAutoMovieConicApproximation.IOptions = settleRecoverySettings(
    given,
    "$options",
    ["toleranceMm", "maximumArcs", "maximumDepth"],
    found,
  );
  return { options, assumed: describeRecoverySettings(found) };
}
