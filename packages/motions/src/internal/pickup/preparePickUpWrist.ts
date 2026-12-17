import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFindPreparedSegment } from "../prepared-track-sampling/prepareFindPreparedSegment";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { bendPickUpCurve } from "./bendPickUpCurve";
import { preparePickUpBend } from "./preparePickUpBend";

/**
 * Bend a free hand in the same coordinates playback reads.
 *
 * Clinical keys use degrees. A world attitude uses the segment's rotation
 * vector in radians. A pulse in that chart must vanish with its derivative
 * before the next origin takes over (Grassia 1998, exponential maps).
 */
export function preparePickUpWrist(
  track: Pick<IAutoMovieMotionHumanPreparedLimb, "rotation" | "wrist">,
  start: number,
  time: number,
  end: number,
  fixed: boolean = false,
) {
  const degrees: number = 180 / Math.PI;
  const curve: IAutoMovieMotionHumanPreparedCurve = track.wrist ??
    track.rotation;
  const read: IAutoMovieVector3 = prepareReadPreparedVector(curve)(time);
  const find: (t: number) => number = prepareFindPreparedSegment(curve);
  const index: number = find(time);
  const from: number = track.wrist === undefined && index > 0
    ? Math.max(start, curve.times[index]!)
    : start;
  const to: number = track.wrist === undefined && index + 2 < curve.times.length
    ? Math.min(end, curve.times[index + 1]!)
    : end;
  const free: boolean = from < time && time < to;
  const origin: IAutoMovieQuaternion | undefined = curve.origins === undefined
    ? undefined
    : {
        x: curve.origins[index * 4]!,
        y: curve.origins[index * 4 + 1]!,
        z: curve.origins[index * 4 + 2]!,
        w: curve.origins[index * 4 + 3]!,
      };
  function goal(delta: IAutoMovieVector3) {
    if (origin === undefined)
      return { wrist: AutoMovieCoreVector3.addScaled(read, delta, degrees) };
    const vector: IAutoMovieVector3 = AutoMovieCoreVector3.add(read, delta);
    const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      origin,
      AutoMovieCoreQuaternion.prepareAxisAngle(vector)(
        AutoMovieCoreVector3.length(vector) * degrees,
      ),
    );
    return { rotation };
  }
  let prepared: ReturnType<typeof preparePickUpBend> | undefined;
  let charts: number[] | undefined;
  function apply(change: number[]): IAutoMovieMotionHumanPreparedCurve {
    if (prepared !== undefined) return prepared(change);
    const coordinates: IAutoMovieMotionHumanPreparedCurve =
      track.wrist === undefined ? { ...curve, width: 3 } : curve;
    if (!fixed) return bendPickUpCurve(coordinates, from, time, to, change);
    prepared = preparePickUpBend(coordinates, from, time, to, true);
    return prepared(change);
  }
  function bend(
    delta: IAutoMovieVector3,
  ): Pick<IAutoMovieMotionHumanPreparedLimb, "rotation" | "wrist"> {
    if (!free || (delta.x === 0 &&
      delta.y === 0 &&
      delta.z === 0))
      return track;
    const change: number[] = [delta.x, delta.y, delta.z];
    if (track.wrist !== undefined)
      return {
        rotation: track.rotation,
        wrist: apply(change.map((value: number): number => value * degrees)),
      };
    const bent: IAutoMovieMotionHumanPreparedCurve = apply(change);
    if (charts !== undefined)
      return { rotation: { ...bent, width: 4, origins: charts.slice() } };
    const origins: number[] = [];
    for (let i: number = 0; i + 1 < bent.times.length; ++i) {
      const offset: number = 4 * find(bent.times[i]!);
      origins.push(...curve.origins!.slice(offset, offset + 4));
    }
    if (fixed) charts = origins.slice();
    return { rotation: { ...bent, width: 4, origins } };
  }
  return { free, goal, bend };
}
