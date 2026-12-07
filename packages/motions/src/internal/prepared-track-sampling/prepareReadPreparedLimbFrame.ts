import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadPreparedRotation } from "./prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "./prepareReadPreparedVector";

/** Read the wrist or ankle frame in its track's coordinates. */
export function prepareReadPreparedLimbFrame(
  { position, rotation, pivot }: IAutoMovieMotionHumanPreparedLimb,
): (t: number) => IAutoMovieRigidTransform {
  const point: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(
    position,
  );
  const turn: (t: number) => IAutoMovieQuaternion = prepareReadPreparedRotation(
    rotation,
  );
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
      position: AutoMovieEngineVector3.subtract(
        at,
        AutoMovieEngineQuaternion.rotateVector(rotation, pivot),
      ),
    };
  };
}
