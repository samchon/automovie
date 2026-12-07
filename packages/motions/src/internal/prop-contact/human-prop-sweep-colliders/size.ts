import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { width as humanPropSweepCollidersWidth } from "./width";

/**
 * A shape's least thickness, metres: a round shape's diameter, a box's least
 * full extent, a hull's inscribed width (`width`).
 */
export function size(shape: IAutoMoviePhysicalShape): number {
  return shape.kind === "sphere" || shape.kind === "capsule"
    ? 2 * shape.radius
    : shape.kind === "box"
      ? 2 *
        Math.min(
          shape.halfExtents.x,
          shape.halfExtents.y,
          shape.halfExtents.z,
        )
      : humanPropSweepCollidersWidth(shape);
}
