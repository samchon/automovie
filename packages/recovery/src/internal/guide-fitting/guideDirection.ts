import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IDirection } from "./IDirection";

/** Decode the editable angle, keeping the four coordinate rays exact. */
export function guideDirection(angle: number): IDirection {
  return {
    angle,
    x: Math.abs(angle) === Math.PI / 2 ? 0 : AutoMovieGeometryMath.cos(angle),
    y: angle === Math.PI ? 0 : AutoMovieGeometryMath.sin(angle),
  };
}
