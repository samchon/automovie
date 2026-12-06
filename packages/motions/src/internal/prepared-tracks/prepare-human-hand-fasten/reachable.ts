import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Keep the public refusal axis for an unreachable pinch or arm. */
export function reachable<Result>(prepare: () => Result): Result {
  try {
    return prepare();
  } catch (error: unknown) {
    if (!(error instanceof AutoMovieMotionHumanRefusal) || error.axis === "fastener")
      throw error;
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "fastener",
      value: error.value,
      feasible: error.feasible,
      reason: error.reason,
      fix: error.fix,
    });
  }
}
