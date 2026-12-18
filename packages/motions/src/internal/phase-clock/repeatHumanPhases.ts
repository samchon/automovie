import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { declareRepeatedHumanPhases } from "./declareRepeatedHumanPhases";
import { prepareAuthoredHumanPhaseSequenceResult } from "./prepareAuthoredHumanPhaseSequenceResult";

/**
 * Lay out declared repeated legs on the action clock now, keeping the keys
 * that advance.
 *
 * The legs, their names and their keys are the declared ones, and the
 * sequence compiler times them, so a prepared and a declared repeat are laid
 * out in one place. A key that does not advance past the one before it after
 * timing is left out.
 */
export function repeatHumanPhases<Value>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPhases.IRepeatedSpec<Value>,
): IAutoMovieResult<IAutoMovieMotionHumanPhases.IRepeated<Value>, IAutoMovieMotionError, null> {
  const count: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "count",
    props.count,
    { kind: "range", minimum: 1, maximum: null, unit: "", whole: true },
  );
  if (!count.success) return humanValidationFailure(context, count.errors);
  if (props.hold !== undefined) {
    const hold: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      "hold",
      props.hold,
      { kind: "range", minimum: 0, maximum: null, unit: "s" },
    );
    if (!hold.success) return humanValidationFailure(context, hold.errors);
  }
  const declared: IAutoMovieMotionHumanPhases.IRepeatedTiming<Value> =
    declareRepeatedHumanPhases<Value>(props);
  const timed: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<string>> =
    prepareAuthoredHumanPhaseSequenceResult(context, declared.timing.props);
  if (!timed.success) return timed;
  const phases: IAutoMovieMotionHumanPhases<string> = timed.value;
  let previous: number = -Infinity;
  const keys: IAutoMovieMotionHumanPhases.IRepeatedKey<Value>[] = [];
  for (const key of declared.keys) {
    const time: number = phases.time(key.time);
    if (time > previous) keys.push(key);
    previous = time;
  }
  return { ...timed, value: { phases, keys } };
}
