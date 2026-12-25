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
 * Use a complete sidecar. Keeps source section and arc identity, pair order and
 * reversal. Invalid incidence throws.
 */
export function prepareRecoveryOpenRuns(
  bundle: IAutoMovieRecoveryMeshSections,
  graph: IAutoMovieRecoveryOpenContinuation,
): IRecoveryOpenRuns {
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
