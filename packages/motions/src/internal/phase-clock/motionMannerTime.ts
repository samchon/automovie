import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { motionMannerTimeResult } from "./motionMannerTimeResult";

/**
 * A clock performed in a manner: the holds stretched by the hold factor, the
 * fixed spans left as they are and every other span stretched by the tempo.
 * Parameter clock: The action's clock at its natural timing.
 * Parameter modifiers: The manner's modifiers.
 * Parameter spans: The holds and the fixed spans, by the instants that open them.
 * Returns: The clock, with the same instant names.
 * On a named instant the clock lacks.
 */
export function motionMannerTime(
  clock: IAutoMovieMotionClock,
  modifiers: Pick<IAutoMovieMotionManner.IModifiers, "tempo" | "hold">,
  spans: IAutoMovieMotionManner.ISpans = {},
): IAutoMovieMotionClock {
  const result: ReturnType<typeof motionMannerTimeResult> =
    motionMannerTimeResult(clock, modifiers, spans);
  if (!result.success)
    throw new Error(result.errors[0]!.reason, { cause: result });
  return result.value;
}
