import type { IAutoMovieMotionError } from "@automovie/interface";

import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { PHASE_END_HINT } from "../phase-clock/PHASE_END_HINT";

/** Check the gait deadline, explaining coincident phase boundaries. */
export function admitLocomotionEnd(
  start: number,
  end: number,
  arrival: number,
): ReturnType<typeof admitHumanNumericRange> {
  const result: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "end",
    end,
    {
      kind: "range",
      minimum: arrival,
      maximum: null,
      unit: "s",
    },
  );
  if (result.success || end !== start) return result;
  return {
    ...result,
    errors: result.errors.map(
      (error: IAutoMovieMotionError): IAutoMovieMotionError => ({
        ...error,
        fix: PHASE_END_HINT,
      }),
    ),
  };
}
