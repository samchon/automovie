import type { IAutoMovieStagedLoose } from "@automovie/interface";

import type { IPaint } from "./IPaint";

/**
 * Give new points the paint of the points that they come from.
 *
 * @reference [libigl](https://github.com/libigl/libigl/blob/fef4d6da/include/igl/barycentric_interpolation.cpp)
 *   uses one weight for each corner of the source simplex.
 */
export function cutPaint(
  paint: readonly IPaint[],
  { points, weights }: IAutoMovieStagedLoose.IOrigins,
  count: number,
): readonly IPaint[] {
  const width: number = points.length / count;
  return paint.map(({ name, size, sides }: IPaint): IPaint => ({
    name, size,
    sides: sides.map((old: Float32Array): Float32Array => {
      const made: Float32Array = new Float32Array(size * count);
      for (const [at, from] of points.entries())
        for (let part: number = 0; part < size; ++part)
          made[size * Math.floor(at / width) + part]! += weights[at]! * old[size * from + part]!;
      return made;
    }),
  }));
}
