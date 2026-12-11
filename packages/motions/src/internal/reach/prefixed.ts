import { createHumanMotionAbort, isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/**
 * Run a planning step with its refusals' axes prefixed by an arm's key.
 */
export function prefixed<T>(prefix: string, run: () => T): T {
  try {
    return run();
  } catch (error) {
    if (isHumanMotionAbort(error))
      throw createHumanMotionAbort({
        kind: error.kind,
        axis: `${prefix}${error.axis}`,
        value: error.value,
        feasible: error.feasible,
        reason: error.reason,
        fix: error.fix,
      });
    throw error;
  }
}
