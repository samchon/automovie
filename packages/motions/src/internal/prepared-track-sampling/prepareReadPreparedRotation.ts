import {
  AutoMovieEnginePhysicalRotationVector,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareFindPreparedSegment } from "./prepareFindPreparedSegment";
import { prepareReadPreparedComponent } from "./prepareReadPreparedComponent";

/**
 * A width-4 curve's rotation at a second: the segment's origin turned by the
 * exponential of its rotation vector in the origin's own frame,
 * `origin * exp(v)`.
 */
export function prepareReadPreparedRotation(
  curve: IAutoMovieMotionHumanPreparedCurve,
): (t: number) => IAutoMovieQuaternion {
  const find: (t: number) => number = prepareFindPreparedSegment(curve);
  const x: (segment: number, t: number) => number =
    prepareReadPreparedComponent(curve, 0);
  const y: (segment: number, t: number) => number =
    prepareReadPreparedComponent(curve, 1);
  const z: (segment: number, t: number) => number =
    prepareReadPreparedComponent(curve, 2);
  const origins: readonly number[] | undefined = curve.origins;
  return (t: number): IAutoMovieQuaternion => {
    const segment: number = find(t);
    return AutoMovieEngineQuaternion.multiply(
      {
        x: origins![4 * segment]!,
        y: origins![4 * segment + 1]!,
        z: origins![4 * segment + 2]!,
        w: origins![4 * segment + 3]!,
      },
      AutoMovieEnginePhysicalRotationVector.exp({
        x: x(segment, t),
        y: y(segment, t),
        z: z(segment, t),
      }),
    );
  };
}
