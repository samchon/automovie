import type { IAutoMoviePhysicalShape } from "@automovie/interface";

/**
 * A shape's half thickness, metres; a hull is not counted.
 */
export function half(shape: IAutoMoviePhysicalShape): number {
  return shape.kind === "sphere" || shape.kind === "capsule"
    ? shape.radius
    : shape.kind === "box"
      ? Math.min(
          shape.halfExtents.x,
          shape.halfExtents.y,
          shape.halfExtents.z,
        )
      : Infinity;
}
