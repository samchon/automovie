import { AutoMovieCorePhysics } from "@automovie/core";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Every collider's bounds at every step.
 */
export function bounds(
  frames: readonly IAutoMovieRigidTransform[],
  shapes: readonly IAutoMoviePhysicalShape[],
): readonly IAutoMoviePhysicalShapeBounds.IResult[] {
  return shapes.flatMap(
    (
      shape: IAutoMoviePhysicalShape,
    ): IAutoMoviePhysicalShapeBounds.IResult[] => {
      const of: ReturnType<
        typeof AutoMovieCorePhysics.preparePhysicalShapeBounds
      > = AutoMovieCorePhysics.preparePhysicalShapeBounds(shape);
      return frames.map(
        (
          pose: IAutoMovieRigidTransform,
        ): IAutoMoviePhysicalShapeBounds.IResult => of(pose),
      );
    },
  );
}
