import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Run a planning step with its refusals' axes prefixed by an arm's key.
 */
export function prefixed<T>(prefix: string, run: () => T): T {
  try {
    return run();
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal)
      throw new AutoMovieMotionHumanRefusal({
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
