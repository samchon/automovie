import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPrepareHumanWarpRootCarry as ICarry } from "./IPrepareHumanWarpRootCarry";

/**
 * A world point carried with the body: turned about the root and shifted.
 */
export function prepareHumanWarpRootCarriedPoint(
  carry: ICarry,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.add(
    AutoMovieCoreVector3.add(
      carry.root.position,
      AutoMovieCoreQuaternion.rotateVector(
        carry.turn,
        AutoMovieCoreVector3.subtract(point, carry.root.position),
      ),
    ),
    carry.shift,
  );
}
