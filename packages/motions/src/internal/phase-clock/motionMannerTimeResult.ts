import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { motionClockStretch } from "./motionClockStretch";
import { prepareMotionMannerSpanFactor } from "./prepareMotionMannerSpanFactor";

/** Apply admitted manner factors and check the resulting action clock. */
export function motionMannerTimeResult(
  clock: IAutoMovieMotionClock,
  modifiers: Pick<IAutoMovieMotionManner.IModifiers, "tempo" | "hold">,
  spans: IAutoMovieMotionManner.ISpans,
): ReturnType<typeof motionClockStretch> {
  const fixed: readonly string[] | undefined = spans.fixed;
  const holds: readonly string[] | undefined = spans.holds;
  if (holds !== undefined) for (const name of holds) clock.time(name);
  if (fixed !== undefined) for (const name of fixed) clock.time(name);
  if (modifiers.tempo === 1 && modifiers.hold === 1)
    return { success: true, value: clock };
  return motionClockStretch(
    clock,
    prepareMotionMannerSpanFactor(modifiers, spans),
  );
}
