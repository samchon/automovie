import type {
  IAutoMovieCaptureFindingDiff,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

import type { ICaptureFindingSummary } from "./ICaptureFindingSummary";
import type { ICaptureFindingUncovered } from "./ICaptureFindingUncovered";
import { captureFindingIdentityOf } from "./captureFindingIdentityOf";
import { findCaptureFindingUncovered } from "./findCaptureFindingUncovered";

/**
 * Classify an identity only one round has against the other round's coverage.
 */
export function loneCaptureFinding(
  summary: ICaptureFindingSummary,
  other: readonly IAutoMovieInspectionDiagnostics.ICoverageRange[],
  holder: "earlier" | "current",
): IAutoMovieCaptureFindingDiff.IEntry {
  const identity: IAutoMovieCaptureFindingDiff.IIdentity =
    captureFindingIdentityOf(summary);
  const gap: ICaptureFindingUncovered | undefined = findCaptureFindingUncovered(
    other,
    summary,
  );
  if (gap !== undefined)
    return holder === "earlier"
      ? {
          ...identity,
          state: "unmatched",
          ...gap,
          earlier: summary.worst,
          current: null,
        }
      : {
          ...identity,
          state: "unmatched",
          ...gap,
          earlier: null,
          current: summary.worst,
        };
  return holder === "earlier"
    ? { ...identity, state: "fixed", earlier: summary.worst, current: null }
    : { ...identity, state: "new", earlier: null, current: summary.worst };
}
