import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPrepareHumanWarpRootCarry as ICarry } from "./IPrepareHumanWarpRootCarry";

/**
 * A world point carried with the body: turned about the root and shifted.
 */
export function prepareHumanWarpRootCarriedPoint(
  carry: ICarry,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      carry.root.position,
      AutoMovieEngineQuaternion.rotateVector(
        carry.turn,
        AutoMovieEngineVector3.subtract(point, carry.root.position),
      ),
    ),
    carry.shift,
  );
}
