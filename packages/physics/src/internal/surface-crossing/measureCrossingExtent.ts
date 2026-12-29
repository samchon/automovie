/**
 * The least and the greatest corner of the vertices that triangles use. Without a triangle the
 * least corner is infinite, so such a box meets nothing.
 *
 * When `usedVertices` is `null` every vertex in `positions` is referenced, so coordinates are
 * scanned linearly once each; when provided as a deduplicated index list each referenced vertex
 * is visited once; otherwise repeated triangle corners are deduplicated with a visited bitmap.
 */
export function measureCrossingExtent(
  positions: ArrayLike<number>,
  triangles: ArrayLike<number>,
  usedVertices?: Uint32Array | null,
): Float64Array {
  const extent: Float64Array = new Float64Array(6).fill(Infinity, 0, 3).fill(-Infinity, 3, 6);
  if (triangles.length === 0) return extent;
  if (usedVertices === null) {
    const length: number = positions.length;
    for (let at: number = 0; at + 2 < length; at += 3) {
      const x: number = positions[at]!;
      const y: number = positions[at + 1]!;
      const z: number = positions[at + 2]!;
      if (x < extent[0]!) extent[0] = x;
      if (x > extent[3]!) extent[3] = x;
      if (y < extent[1]!) extent[1] = y;
      if (y > extent[4]!) extent[4] = y;
      if (z < extent[2]!) extent[2] = z;
      if (z > extent[5]!) extent[5] = z;
    }
    return extent;
  }
  if (usedVertices !== undefined) {
    for (let i: number = 0; i < usedVertices.length; ++i) {
      const at: number = 3 * usedVertices[i]!;
      const x: number = positions[at]!;
      const y: number = positions[at + 1]!;
      const z: number = positions[at + 2]!;
      if (x < extent[0]!) extent[0] = x;
      if (x > extent[3]!) extent[3] = x;
      if (y < extent[1]!) extent[1] = y;
      if (y > extent[4]!) extent[4] = y;
      if (z < extent[2]!) extent[2] = z;
      if (z > extent[5]!) extent[5] = z;
    }
    return extent;
  }
  const vertexCount: number = Math.floor(positions.length / 3);
  const seen: Uint8Array = new Uint8Array(vertexCount);
  for (let i: number = 0; i < triangles.length; ++i) {
    const vertex: number = triangles[i]!;
    if (seen[vertex] !== 0) continue;
    seen[vertex] = 1;
    const at: number = 3 * vertex;
    const x: number = positions[at]!;
    const y: number = positions[at + 1]!;
    const z: number = positions[at + 2]!;
    if (x < extent[0]!) extent[0] = x;
    if (x > extent[3]!) extent[3] = x;
    if (y < extent[1]!) extent[1] = y;
    if (y > extent[4]!) extent[4] = y;
    if (z < extent[2]!) extent[2] = z;
    if (z > extent[5]!) extent[5] = z;
  }
  return extent;
}
