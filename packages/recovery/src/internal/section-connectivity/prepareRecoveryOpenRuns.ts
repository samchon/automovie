import type {
  IAutoMovieRecoveryLocalContinuationPreparation,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryOpenContinuation,
} from "@automovie/interface";

import type { IRecoveryOpenRuns } from "./IRecoveryOpenRuns";
import { prepareRecoveryLocalContinuation } from "./prepareRecoveryLocalContinuation";

/**
 * Prepares bidirectional incidence for ordinary saved open runs.
 *
 * Use a complete sidecar and positive physical tolerance. Keeps source section
 * and arc identity, pair order and reversal. Invalid admission throws.
 */
export function prepareRecoveryOpenRuns(
  bundle: IAutoMovieRecoveryMeshSections,
  graph: IAutoMovieRecoveryOpenContinuation,
  operator: "quadratic" | "ruled",
): IRecoveryOpenRuns {
  if (
    (operator !== "quadratic" && operator !== "ruled") ||
    bundle.policy.toleranceMm <= 0
  )
    throw new Error(
      "Explicit interpolation and a positive physical approximation budget required",
    );
  const {
    outgoing,
    incoming,
    starts,
    ends,
    pairs,
    unsupportedGroups,
    unsupportedGroupsWithOpenArcs,
  }: IAutoMovieRecoveryLocalContinuationPreparation.IResult =
    prepareRecoveryLocalContinuation(bundle, graph);
  return {
    outgoing,
    incoming,
    starts,
    ends,
    pairs,
    unsupportedGroups,
    unsupportedGroupsWithOpenArcs,
  };
}
