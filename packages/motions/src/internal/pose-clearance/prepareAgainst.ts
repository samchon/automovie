import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import type { IAgainst } from "./IAgainst";
import type { IShapeDistance } from "./IShapeDistance";

export function prepareAgainst(
  shapes: readonly IAutoMoviePhysicalShape[],
  against: readonly Pick<IAutoMovieMotionHumanColliders.IFramed, "shapes">[],
  prepare: typeof AutoMovieEnginePhysics.preparePhysicalShapePairDistance =
    AutoMovieEnginePhysics.preparePhysicalShapePairDistance,
): IAgainst {
  return against.map((other) =>
    shapes.map((shape) =>
      other.shapes.map((target): IShapeDistance => prepare(shape, target)),
    ),
  );
}
