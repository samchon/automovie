import type { IAutoMovieCaptureFindingDiff } from "@automovie/interface";

import type { ICaptureFindingSummary } from "./ICaptureFindingSummary";

/**
 * The identity with the category that counts: an error when either round's
 * worst is one.
 */
export function captureFindingIdentityOf(
  ...summaries: ICaptureFindingSummary[]
): IAutoMovieCaptureFindingDiff.IIdentity {
  return {
    ...summaries[0]!.identity,
    category: summaries.some(
      (summary: ICaptureFindingSummary): boolean =>
        summary.worst.finding.category === "error",
    )
      ? "error"
      : "warning",
  };
}
