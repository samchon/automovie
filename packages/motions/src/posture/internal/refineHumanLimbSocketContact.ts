import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

/*
 * Close the remaining residual at the displayed socket. A projected joint
 * can miss the requested centre even when its orientation has converged.
 * Stop when an update makes no progress and retain the closest placement.
 */
export function refineHumanLimbSocketContact<T>(
  anchor: IAutoMovieVector3,
  contact: IAutoMovieVector3,
  point: IAutoMovieVector3,
  current: T,
  fit: (point: IAutoMovieVector3) => T,
  shown: (value: T) => IAutoMovieRigidTransform,
): { target: IAutoMovieVector3; value: T } {
  let nearest = { target: point, value: current };
  let nearestMiss = Infinity;
  for (let i = 0; i < refineHumanLimbSocketContact.PASSES; ++i) {
    const { position, rotation } = shown(current);
    const socket = AutoMovieEngineVector3.add(
      position,
      AutoMovieEngineQuaternion.rotateVector(rotation, contact),
    );
    const residual = AutoMovieEngineVector3.subtract(anchor, socket);
    const miss = AutoMovieEngineVector3.length(residual);
    if (miss >= nearestMiss) break;
    nearest = { target: point, value: current };
    nearestMiss = miss;
    if (
      miss < refineHumanLimbSocketContact.TOLERANCE ||
      i === refineHumanLimbSocketContact.PASSES - 1
    )
      break;
    point = AutoMovieEngineVector3.add(point, residual);
    current = fit(point);
  }
  return nearest;
}

export namespace refineHumanLimbSocketContact {
  /* Maximum fits per phase. A measured heel-off needed up to eleven. */
  export const PASSES: number = 16;

  /* Twenty micrometres, finer than the contact verdicts. */
  export const TOLERANCE: number = 2e-5;
}
