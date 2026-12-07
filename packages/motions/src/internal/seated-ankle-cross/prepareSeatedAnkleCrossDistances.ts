import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Bind signed distances for every carrying and moving collider pair.
 *
 * Index by the two shape slots and return metres. Overlap is negative.
 */
export function prepareSeatedAnkleCrossDistances(
  fixed: readonly IAutoMoviePhysicalShape[],
  moving: readonly IAutoMoviePhysicalShape[],
): ((
  fixed: IAutoMovieRigidTransform,
  moving: IAutoMovieRigidTransform,
) => number)[][] {
  return fixed.map((a: IAutoMoviePhysicalShape) =>
    moving.map((b: IAutoMoviePhysicalShape) =>
      AutoMovieEnginePhysics.preparePhysicalShapePairDistance(a, b),
    ),
  );
}
