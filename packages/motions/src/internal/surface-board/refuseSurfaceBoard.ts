import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Format one named refusal from the indicated support affordance.
 */
export function refuseSurfaceBoard(value: string, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "on",
    value,
    feasible: null,
    reason,
    fix: "stage a board with matching support geometry and phase timing",
  });
}
