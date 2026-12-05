import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * A refusal for a missing input or site.
 */
export function refuse(axis: string, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value: null,
    reason,
    fix: "give the hold the props and sites it reads",
  });
}
