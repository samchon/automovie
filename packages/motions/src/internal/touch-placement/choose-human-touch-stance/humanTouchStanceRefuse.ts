import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * The refusal of a choice none of whose candidates reaches: the first
 * candidate's facts, its reason followed by the others'.
 */
export function humanTouchStanceRefuse(
  first: AutoMovieMotionHumanRefusal,
  all: readonly AutoMovieMotionHumanRefusal[],
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: first.kind,
    axis: first.axis,
    value: first.value,
    feasible: first.feasible,
    reason:
      all.length === 1
        ? first.reason
        : `${first.reason}; no other candidate reaches: ${all
            .slice(1)
            .map((other: AutoMovieMotionHumanRefusal): string => other.reason)
            .join("; ")}`,
    fix: first.fix,
  });
}
