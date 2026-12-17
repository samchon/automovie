import type { IAutoMovieMotionError } from "@automovie/interface";

import { span } from "../action-placement/span";

/**
 * Prefer a successful spread approach or a single actionable duration
 * refusal. Group pacing matches the final handover by error identity.
 * Keep the first diagnostic if the second fit cannot be retimed.
 */
export function selectPickUpApproach<A extends Approach, B extends Approach>(
  first: A,
  second: B,
): A | B {
  if (second.ok) return second;
  if (second.fitted?.success !== false || second.fitted.errors.length !== 1)
    return first;
  const timing: ReturnType<typeof span> = span(second.fitted.errors[0]);
  return timing !== undefined && timing.needs > timing.had ? second : first;
}

type Approach =
  | { ok: true }
  | {
      ok: false;
      fitted?: { success: true } | { success: false; errors: readonly IAutoMovieMotionError[] };
    };
