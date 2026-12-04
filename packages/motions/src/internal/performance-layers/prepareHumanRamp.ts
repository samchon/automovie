import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";

/**
 * Build smooth boundary fades that meet at the midpoint when needed.
 * An unbounded side holds at full weight.
 */
export function prepareHumanRamp(
  start: number,
  end: number,
  fade: number,
): IAutoMovieMotionHumanPreparedCurve {
  const ramp: number = Math.min(fade, (end - start) / 2);
  const keys: AutoMovieEngineMotionKeyCurve.IKey[] = [];
  if (ramp > 0 && start > -Infinity)
    keys.push(
      { type: "stop", time: start, value: 0 },
      { type: "stop", time: start + ramp, value: 1 },
    );
  if (ramp > 0 && end < Infinity) {
    if (keys.length === 0 || keys.at(-1)!.time < end - ramp)
      keys.push({ type: "stop", time: end - ramp, value: 1 });
    keys.push({ type: "stop", time: end, value: 0 });
  }
  return prepareHumanCurve({
    type: "scalar",
    keys:
      keys.length === 0 ? [{ type: "stop", time: 0, value: 1 }] : keys,
  });
}
