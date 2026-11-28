import type {
  IAutoMovieRecoveryLocalContinuationPreparation,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryOpenContinuation,
} from "@automovie/interface";

import { prepareRecoveryLocalContinuation } from "./prepareRecoveryLocalContinuation";

/*
 * Admit the interpolation policy before adapting the shared continuation map
 * to the public ordinary-run result.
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

type IRecoveryOpenRuns = Omit<
  IAutoMovieRecoveryLocalContinuationPreparation.IResult,
  "key"
>;
