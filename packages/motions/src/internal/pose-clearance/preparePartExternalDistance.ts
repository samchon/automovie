import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { IShapeDistance } from "./IShapeDistance";

export function preparePartExternalDistance(
  shape: IAutoMoviePhysicalShape,
  target: IAutoMoviePhysicalShape,
): IShapeDistance {
  try {
    return AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
      shape,
      target,
    );
  } catch (error) {
    // Keep a pair's error at its first distance read. An absent placed segment
    // never reaches its pairs.
    return (): never => {
      throw error;
    };
  }
}
