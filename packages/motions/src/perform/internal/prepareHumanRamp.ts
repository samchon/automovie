import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareHumanCurve } from "../../compose/prepared/prepareHumanCurve";

/*
 * A weight that rises from 0 at `from` to 1 over `fade` and falls back to 0
 * over `fade` before `to`, its rate zero at every key. Ramps longer than the
 * window meet at its middle. A side at infinity has no ramp.
 */
export function prepareHumanRamp(
  from: number,
  to: number,
  fade: number,
): IAutoMovieMotionHumanPreparedCurve {
  const ramp: number = Math.min(fade, (to - from) / 2);
  const keys: AutoMovieEngineMotionKeyCurve.IKey[] = [];
  if (ramp > 0 && from > -Infinity)
    keys.push(
      { type: "stop", time: from, value: 0 },
      { type: "stop", time: from + ramp, value: 1 },
    );
  if (ramp > 0 && to < Infinity) {
    if (keys.length === 0 || keys.at(-1)!.time < to - ramp)
      keys.push({ type: "stop", time: to - ramp, value: 1 });
    keys.push({ type: "stop", time: to, value: 0 });
  }
  return prepareHumanCurve({
    type: "scalar",
    keys:
      keys.length === 0 ? [{ type: "stop", time: 0, value: 1 }] : keys,
  });
}
