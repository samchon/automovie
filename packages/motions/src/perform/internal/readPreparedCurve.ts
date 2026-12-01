import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEnginePhysicalRotationVector,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Reads of a prepared curve: the segment by binary search over the key times,
 * then its polynomial by Horner's rule. A read keeps no state, so a second reads
 * one value in any order. Before its first key and after its last the curve
 * holds its end values.
 *
 * Ported from ozz-animation `744eb9d`, `src/animation/runtime/sampling_job.cc`:
 * one key search per track, then one interpolation of each of its values. Its
 * cached key cursor, a state between reads, is left out.
 */

/*
 * A width-1 curve's value at a second.
 */
export function readPreparedScalar(
  curve: IAutoMovieMotionHumanPreparedCurve,
  seconds: number,
): number {
  return component(curve, segment(curve, seconds), 0, 1, seconds);
}

/*
 * A width-3 curve's value at a second.
 */
export function readPreparedVector(
  curve: IAutoMovieMotionHumanPreparedCurve,
  seconds: number,
): IAutoMovieVector3 {
  const s: number = segment(curve, seconds);
  return {
    x: component(curve, s, 0, 3, seconds),
    y: component(curve, s, 1, 3, seconds),
    z: component(curve, s, 2, 3, seconds),
  };
}

/*
 * A width-4 curve's rotation at a second: the segment's origin turned by the
 * exponential of its rotation vector in the origin's own frame,
 * `origin * exp(v)`.
 */
export function readPreparedRotation(
  curve: IAutoMovieMotionHumanPreparedCurve,
  seconds: number,
): IAutoMovieQuaternion {
  const s: number = segment(curve, seconds);
  const origins: readonly number[] = curve.origins!;
  return AutoMovieEngineQuaternion.multiply(
    {
      x: origins[4 * s]!,
      y: origins[4 * s + 1]!,
      z: origins[4 * s + 2]!,
      w: origins[4 * s + 3]!,
    },
    AutoMovieEnginePhysicalRotationVector.exp({
      x: component(curve, s, 0, 3, seconds),
      y: component(curve, s, 1, 3, seconds),
      z: component(curve, s, 2, 3, seconds),
    }),
  );
}

/*
 * The segment that holds a second, the later one at a shared key.
 */
function segment(
  curve: IAutoMovieMotionHumanPreparedCurve,
  seconds: number,
): number {
  return AutoMovieEngineKeyframeSearch.segment(
    curve.times.length,
    (index: number): number => curve.times[index]!,
    seconds,
    "next",
  );
}

/*
 * One value of a segment at a second: its polynomial in the segment's own
 * seconds, held outside the curve's keys.
 */
function component(
  curve: IAutoMovieMotionHumanPreparedCurve,
  segment: number,
  value: number,
  values: number,
  seconds: number,
): number {
  const times: readonly number[] = curve.times;
  const t: number =
    Math.min(Math.max(seconds, times[0]!), times[times.length - 1]!) -
    times[segment]!;
  const first: number = (segment * values + value) * (curve.degree + 1);
  let result: number = curve.coefficients[first + curve.degree]!;
  for (let power: number = curve.degree - 1; power >= 0; --power)
    result = result * t + curve.coefficients[first + power]!;
  return result;
}
