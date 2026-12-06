import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { ICaptureFindingSummary } from "./ICaptureFindingSummary";
import type { ICaptureFindingUncovered } from "./ICaptureFindingUncovered";
import { uncoveredCaptureFindingEpisode } from "./uncoveredCaptureFindingEpisode";

/**
 * Read one audit's first uncovered span among episodes of the same identity.
 */
export function findCaptureFindingUncovered(
  ranges: readonly IAutoMovieInspectionDiagnostics.ICoverageRange[],
  ...summaries: ICaptureFindingSummary[]
): ICaptureFindingUncovered | undefined {
  let result: ICaptureFindingUncovered | undefined;
  for (const summary of summaries)
    for (const episode of summary.episodes) {
      const gap: ICaptureFindingUncovered | undefined =
        uncoveredCaptureFindingEpisode(ranges, episode);
      if (gap === undefined) continue;
      result ??= { cause: gap.cause, uncovered: [] };
      for (const interval of gap.uncovered) result.uncovered.push(interval);
    }
  return result;
}
