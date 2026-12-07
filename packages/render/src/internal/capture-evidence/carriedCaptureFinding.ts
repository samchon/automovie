import type {
  IAutoMovieCaptureFindingDiff,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

import { compareInspectionFindings } from "../inspection-identity/compareInspectionFindings";
import type { ICaptureFindingCarriedObservations } from "./ICaptureFindingCarriedObservations";
import type { ICaptureFindingSummary } from "./ICaptureFindingSummary";
import type { ICaptureFindingUncovered } from "./ICaptureFindingUncovered";
import { captureFindingChangeOf } from "./captureFindingChangeOf";
import { captureFindingIdentityOf } from "./captureFindingIdentityOf";
import { findCaptureFindingUncovered } from "./findCaptureFindingUncovered";

/**
 * Compare two worst witnesses only across mutually checked episode spans.
 */
export function carriedCaptureFinding(
  old: ICaptureFindingSummary,
  now: ICaptureFindingSummary,
  earlier: readonly IAutoMovieInspectionDiagnostics.ICoverageRange[],
  current: readonly IAutoMovieInspectionDiagnostics.ICoverageRange[],
): IAutoMovieCaptureFindingDiff.IEntry {
  const identity: IAutoMovieCaptureFindingDiff.IIdentity =
    captureFindingIdentityOf(old, now);
  const observations: ICaptureFindingCarriedObservations = {
    earlier: old.worst,
    current: now.worst,
  };

  // The current round is the first place to recheck a missing span.
  const currentGap: ICaptureFindingUncovered | undefined =
    findCaptureFindingUncovered(current, old, now);
  const earlierGap: ICaptureFindingUncovered | undefined =
    findCaptureFindingUncovered(earlier, old, now);
  const gap: ICaptureFindingUncovered | undefined = currentGap ?? earlierGap;
  if (gap !== undefined)
    return {
      ...identity,
      ...observations,
      state: "unmatched",
      cause: gap.cause,
      uncovered: [
        ...(currentGap?.uncovered ?? []),
        ...(earlierGap?.uncovered ?? []),
      ],
    };

  const order: number = compareInspectionFindings(
    now.worst.finding,
    old.worst.finding,
  );
  return {
    ...identity,
    ...observations,
    state: "carried",
    change: captureFindingChangeOf(order),
  };
}
