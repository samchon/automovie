import type { IAutoMovieGarmentControl } from "@automovie/interface";

/** Read each place of a cloth from the coordinates of its particles, `width` to a particle. */
export function blendGarmentPlaces(
  places: readonly IAutoMovieGarmentControl.IPlace[],
  row: ArrayLike<number>,
  width: number = 3,
): Float64Array {
  const values: Float64Array = new Float64Array(width * places.length);
  for (const [i, { particles, weights }] of places.entries())
    for (const [k, particle] of particles.entries())
      for (let axis: number = 0; axis < width; ++axis)
        values[width * i +
          axis]! +=
          weights[k]! * row[width * particle +
          axis]!;
  return values;
}
