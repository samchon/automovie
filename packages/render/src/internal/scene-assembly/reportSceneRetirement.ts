import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IPrimaryFailure } from "../render-modes/IPrimaryFailure";
import { describeRetirementCause } from "./describeRetirementCause";

/**
 * Report completed retirement causes synchronously, without opening another
 * settlement window. The existing restoration policy owns cause order and
 * identity; this reporter supplies aggregate descriptions to callers whose
 * status transport displays Error.message. Opaque empty aggregates and a sole
 * primary cause retain their original object. Description expects an Error's
 * message to be a string: an invalid runtime message with throwing string
 * coercion can still replace the aggregate during the final join.
 */
export function reportSceneRetirement(
  reporting: readonly (() => void)[],
  primary?: IPrimaryFailure,
): void {
  try {
    if (primary === undefined) restoreRenderModeState(reporting);
    else restoreRenderModeState(reporting, primary);
  } catch (error) {
    const causes: unknown[] | undefined =
      error instanceof AggregateError &&
      error !== primary?.error &&
      error.errors.length !== 0
        ? [...error.errors]
        : undefined;
    if (causes === undefined) throw error;
    throw new AggregateError(
      causes,
      "Resource retirement failed: " +
        causes
          .map((cause: unknown): string => describeRetirementCause(cause))
          .join("; "),
    );
  }
}
