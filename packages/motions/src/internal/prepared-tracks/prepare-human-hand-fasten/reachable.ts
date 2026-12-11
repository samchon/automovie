import { createHumanMotionAbort, isHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Keep the public refusal axis for an unreachable pinch or arm. */
export function reachable<Result>(prepare: () => Result): Result {
  try {
    return prepare();
  } catch (error: unknown) {
    if (!(isHumanMotionAbort(error)) || error.axis === "fastener")
      throw error;
    throw createHumanMotionAbort({
      kind: "reach",
      axis: "fastener",
      value: error.value,
      feasible: error.feasible,
      reason: error.reason,
      fix: error.fix,
    });
  }
}
