/**
 * Bound the indexed vertices and optionally capture their coordinates.
 *
 * A null index list means every vertex is referenced. The copy retains the
 * original vertex numbers for labels, faces and later deformation.
 */
export function measureCrossingExtent(
  positions: ArrayLike<number>,
  usedVertices: Uint32Array | null,
  copy?: Float64Array,
): Float64Array {
  const extent: Float64Array = new Float64Array(6).fill(Infinity, 0, 3).fill(-Infinity, 3);
  const count: number = usedVertices?.length ?? positions.length / 3;
  for (let i: number = 0; i < count; ++i) {
    const at: number = 3 * (usedVertices === null ? i : usedVertices[i]!);
    for (let axis: number = 0; axis < 3; ++axis) {
      const value: number = positions[at + axis]!;
      if (copy !== undefined) copy[at + axis] = value;
      if (value < extent[axis]!) extent[axis] = value;
      if (value > extent[axis + 3]!) extent[axis + 3] = value;
    }
  }
  return extent;
}
