import type {
  IAutoMovieRecoveryLocalContinuationPreparation,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryOpenContinuation,
} from "@automovie/interface";
import type { IRecoveryOpenRuns } from "./IRecoveryOpenRuns";
import { prepareRecoveryLocalContinuation } from "./prepareRecoveryLocalContinuation";

/**
 * Prepares outgoing and incoming edges for ordinary open runs.
 *
 * Supply a complete saved sidecar, a positive physical tolerance and the
 * requested quadratic or ruled operator. Each incidence is addressed by its
 * section and arc, and retains the pair order and reversal flag. Unsupported
 * groups remain explicit counts. Invalid admission throws.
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
    pairs,
    unsupportedGroups,
    unsupportedGroupsWithOpenArcs,
  }: IAutoMovieRecoveryLocalContinuationPreparation.IResult =
    prepareRecoveryLocalContinuation(bundle, graph);
  return {
    outgoing,
    incoming,
    pairs,
    unsupportedGroups,
    unsupportedGroupsWithOpenArcs,
  };
}
