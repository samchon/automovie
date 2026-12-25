/**
 * Read numbers of new points as the weighted means of those of old ones.
 *
 * @param values Numbers of the old points, `width` for each.
 * @param points Three old points for each new one.
 * @param weights Their weights.
 */
export function blendPoints(
  { points, weights }: { readonly points: ArrayLike<number>; readonly weights: ArrayLike<number> },
  values: ArrayLike<number>,
  width: number = 3,
): Float64Array {
  const count: number = points.length / 3;
  const out: Float64Array = new Float64Array(width * count);
  for (let point: number = 0; point < count; ++point)
    for (let corner: number = 3 * point; corner < 3 * point + 3; ++corner) {
      const weight: number = weights[corner];
      if (weight === 0) continue;
      for (let k: number = 0; k < width; ++k)
        out[width * point +
        k] += weight * values[width * points[corner] +
        k];
    }
  return out;
}
