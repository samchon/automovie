import type { IAutoMovieStagedLoose } from "@automovie/interface";

import type { IPaint } from "./IPaint";

/** Give the points of a part that was cut the paint of the points that they come from. */
export function cutPaint(
  paint: readonly IPaint[],
  { points, weights }: IAutoMovieStagedLoose.IOrigins,
): readonly IPaint[] {
  return paint.map(({ name, size, sides }): IPaint => ({
    name, size,
    sides: sides.map((old): Float32Array => {
      const made: Float32Array = new Float32Array((size * points.length) / 3);
      for (const [at, from] of points.entries())
        for (let part: number = 0; part < size; ++part)
          made[size * Math.floor(at / 3) + part]! += weights[at]! * old[size * from + part]!;
      return made;
    }),
  }));
}
