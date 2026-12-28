/**
 * The least and the greatest corner of the vertices that triangles use. Without a triangle the
 * least corner is infinite, so such a box meets nothing.
 */
export function measureCrossingExtent(
  positions: ArrayLike<number>,
  triangles: ArrayLike<number>,
): Float64Array {
  const extent: Float64Array = new Float64Array(6).fill(Infinity, 0, 3).fill(-Infinity, 3, 6);
  for (let i: number = 0; i < triangles.length; ++i)
    for (let axis: number = 0; axis < 3; ++axis) {
      const value: number = positions[3 * triangles[i]! + axis]!;
      if (value < extent[axis]!) extent[axis] = value;
      if (value > extent[axis + 3]!) extent[axis + 3] = value;
    }
  return extent;
}
