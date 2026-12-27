import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";

import type { IGarmentBind } from "./IGarmentBind";

/**
 * Read the axes of one face of a skin: along its first edge, off the face and
 * across the edge.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the axes of a face, ported
 *
 * @returns Unit axes, or `null` for a face without an area.
 */
export function frameGarmentFace(
  positions: ArrayLike<number>, [a, b, c]: Vector,
): readonly [Vector, Vector, Vector] | null {
  const to = (row: number): Vector => [
    positions[3 * row]! - positions[3 * a]!,
    positions[3 * row + 1]! - positions[3 * a + 1]!,
    positions[3 * row + 2]! - positions[3 * a + 2]!,
  ];
  const edge: Vector = to(b);
  const off: Vector = V.cross(to(c), edge);
  const [length, area]: [number, number] = [
    AutoMovieGeometryMath.hypot(edge[0], edge[1], edge[2]),
    AutoMovieGeometryMath.hypot(off[0], off[1], off[2]),
  ];
  if (length > 0 && area > 0) {
    const along: Vector = [
      edge[0] / length,
      edge[1] / length,
      edge[2] / length,
    ];
    const out: Vector = [off[0] / area, off[1] / area, off[2] / area];
    return [along, out, V.cross(out, along)];
  }
  return null;
}

type Vector = IGarmentBind.Vector;
