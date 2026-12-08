import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStrikingLegBendBody } from "./IStrikingLegBendBody";

/**
 * Compute the world knee hint offset from the rotated toe axis and shank
 * length.
 */
export function readStrikingLegBendOffset(
  body: IStrikingLegBendBody,
  rotation: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  const toes: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    { x: 0, y: 0, z: 1 },
  );
  return AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.scale(toes, 0.5 * body.measure.shank),
    { x: 0, y: body.measure.shank, z: 0 },
  );
}
