import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareHumanCurve } from "../../prepared-tracks/prepareHumanCurve";

/** Preserve the admitted bounds of a machine carriage between its stops. */
export function prepareMachineSlider(
  keys: readonly AutoMovieEngineMotionKeyCurve.IKey[],
): IAutoMovieMotionHumanPreparedCurve {
  if (keys.length < 2 || !keys.every(({ type }): boolean => type === "stop"))
    return prepareHumanCurve({ type: "scalar", keys });
  const times: number[] = keys.map(({ time }): number => time);
  // Flash and Hogan's minimum-jerk polynomial has prescribed endpoint
  // values. Fitting it back from samples can overshoot a slider's strict
  // mechanical stop by an ulp. Retain the stops for bounded playback.
  const coefficients: number[] = [];
  const stops: [number, number, ...number[]] = [keys[0]!.value, keys[1]!.value];
  for (let i: number = 1; i < times.length; ++i) {
    const from: number = keys[i - 1]!.value;
    const to: number = keys[i]!.value;
    const duration: number = times[i]! - times[i - 1]!;
    const cubic: number = (to - from) / duration / duration / duration;
    coefficients.push(
      from,
      0,
      0,
      10 * cubic,
      -15 * cubic / duration,
      6 * cubic / duration / duration,
    );
    if (i > 1) stops.push(to);
  }
  return { times, width: 1, degree: 5, coefficients, stops };
}
