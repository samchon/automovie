import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanAdaptiveKnots } from "../posture-curves/prepareHumanAdaptiveKnots";
import { HUMAN_SAMPLED_GAP } from "../posture-curves/sampling/HUMAN_SAMPLED_GAP";

/**
 * Fit the departure from the endpoint chord in eased pose coordinates.
 * The chord carries any uniform translation exactly. Only its residual
 * needs the minimum-jerk fit. An interpolation check is distinct from
 * the subsequent sweep of the displayed body against its supports.
 */
export function prepareSupportCurve(
  sample: (share: number) => readonly number[],
  tolerance: number,
  duration: number,
  first: readonly number[] = sample(0),
  last: readonly number[] = sample(1),
): IAutoMovieResult<(share: number) => readonly number[], IAutoMovieMotionError, null> {
  const finest: number = HUMAN_SAMPLED_GAP / duration;
  const delta = last.map((value, i) => value - first[i]!);
  const zero = first.map(() => 0);
  function chord(i: number, share: number): number {
    return first[i]! + share * delta[i]!;
  }
  const fit = prepareHumanAdaptiveKnots({
    start: 0,
    end: 1,
    finest,
    tolerance: { kind: "absolute", absolute: tolerance },
    evaluate: (share) =>
      share === 0 || share === 1
        ? zero
        : sample(share).map((value, i) => value - chord(i, share)),
  });
  function read(share: number): readonly number[] {
    if (share <= 0) return first;
    if (share >= 1) return last;
    const value = fit.trajectory.position(share);
    for (let i: number = 0; i < value.length; ++i)
      value[i] = value[i]! + chord(i, share);
    return value;
  }
  // AutoKnots stops splitting at the time resolution even for a jump.
  // Read the final interpolant there before accepting a truncated fit.
  for (let i: number = 1; i < fit.times.length; ++i) {
    const a: number = fit.times[i - 1]!;
    const b: number = fit.times[i]!;
    if ((b - a) / 2 >= finest) continue;
    const share: number = a + (b - a) / 2;
    const actual = sample(share);
    const fitted = read(share);
    const error: number = Math.max(
      ...actual.map((value, j) => Math.abs(value - fitted[j]!)),
    );
    if (!(error <= tolerance))
      return refuseHumanMotion({
        kind: "reach", axis: "stances", value: error,
        reason: `support interpolation misses by ${error} m between pose shares ${a} and ${b}`,
        fix: "place a stance at the change of support",
      });
  }
  return { success: true, value: read };
}
