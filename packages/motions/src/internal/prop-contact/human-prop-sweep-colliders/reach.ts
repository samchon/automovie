import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * How far a prop's shapes reach from its frame's origin, metres: the largest
 * over its shapes of the shape's offset and its own bounding radius.
 */
export function reach(shapes: readonly IAutoMoviePhysicalShape[]): number {
  let far: number = 0;
  for (const shape of shapes) {
    const own: number =
      shape.kind === "sphere"
        ? shape.radius
        : shape.kind === "capsule"
          ? shape.halfLength + shape.radius
          : shape.kind === "box"
            ? AutoMovieCoreVector3.length(shape.halfExtents)
            : Math.max(
                0,
                ...shape.points.map((point: IAutoMovieVector3): number =>
                  AutoMovieCoreVector3.length(point),
                ),
              );
    far = Math.max(
      far,
      AutoMovieCoreVector3.length(shape.transform.position) + own,
    );
  }
  return far;
}
