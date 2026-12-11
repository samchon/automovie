import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/**
 * The refusal of a choice none of whose candidates reaches: the first
 * candidate's facts, its reason followed by the others'.
 */
export function humanTouchStanceRefuse(
  first: HumanMotionAbort,
  all: readonly HumanMotionAbort[],
): never {
  throw createHumanMotionAbort({
    kind: first.kind,
    axis: first.axis,
    value: first.value,
    feasible: first.feasible,
    reason:
      all.length === 1
        ? first.reason
        : `${first.reason}; no other candidate reaches: ${all
            .slice(1)
            .map((other: HumanMotionAbort): string => other.reason)
            .join("; ")}`,
    fix: first.fix,
  });
}
