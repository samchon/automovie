import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFindPreparedSegment } from "./prepareFindPreparedSegment";
import { prepareReadPreparedRotation } from "./prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "./prepareReadPreparedVector";

/** Read the wrist or ankle frame in its track's coordinates. */
export function prepareReadPreparedLimbFrame(
  { position, rotation, pivot }: IAutoMovieMotionHumanPreparedLimb,
): (t: number) => IAutoMovieRigidTransform {
  const shared: ((t: number) => number) | undefined = sharedSegment(
    position,
    rotation,
  );
  const point: (t: number) => IAutoMovieVector3 =
    prepareReadPreparedVector(position, shared);
  const turn: (t: number) => IAutoMovieQuaternion =
    prepareReadPreparedRotation(rotation, shared);

  // A prescribed path can have its own cuts. Share only when all interior
  // boundaries agree. Each curve still clamps against its own endpoints.
  function sharedSegment(
    path: IAutoMovieMotionHumanPreparedLimb["position"],
    attitude: IAutoMovieMotionHumanPreparedLimb["rotation"],
  ): ((t: number) => number) | undefined {
    const a: readonly number[] = path.times;
    if (a.length < 4) return undefined;
    const b: readonly number[] = attitude.times;
    if (a.length !== b.length) return undefined;
    for (let i: number = 1; i < a.length - 1; ++i)
      if (a[i] !== b[i]) return undefined;
    const find: (t: number) => number = prepareFindPreparedSegment(path);
    let last: number = NaN;
    let segment: number = 0;
    return (t: number): number => {
      if (t !== last) {
        segment = find(t);
        last = t;
      }
      return segment;
    };
  }
  if (pivot === undefined)
    return (t: number): IAutoMovieRigidTransform => ({
      rotation: turn(t),
      position: point(t),
    });
  return (t: number): IAutoMovieRigidTransform => {
    const rotation: IAutoMovieQuaternion = turn(t);
    const at: IAutoMovieVector3 = point(t);
    return {
      rotation,
      position: AutoMovieCoreVector3.subtract(
        at,
        AutoMovieCoreQuaternion.rotateVector(rotation, pivot),
      ),
    };
  };
}
