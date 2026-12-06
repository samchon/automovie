import * as THREE from "three";

/**
 * Append a world vertex, sampling each source index at its first drawn corner.
 * On a small draw range, keep offsets into the emitted positions instead of
 * allocating pose storage for the full vertex attribute.
 */
export function prepareAppendVertex(
  object: THREE.Mesh,
  point: THREE.Vector3,
  count: number,
  corners: number,
  positions: number[],
): (vertex: number) => void {
  function prepareDense(
    previous?: ReadonlyMap<number, number>,
  ): (vertex: number) => void {
    const posed: Float64Array = new Float64Array(count * 3);
    const read: Uint8Array = new Uint8Array(count);
    if (previous !== undefined)
      for (const [vertex, offset] of previous) {
        posed[vertex * 3] = positions[offset]!;
        posed[vertex * 3 + 1] = positions[offset + 1]!;
        posed[vertex * 3 + 2] = positions[offset + 2]!;
        read[vertex] = 1;
      }
    return (vertex: number): void => {
      if (read[vertex] === 0) {
        object.getVertexPosition(vertex, point).applyMatrix4(
          object.matrixWorld,
        );
        posed[vertex * 3] = point.x;
        posed[vertex * 3 + 1] = point.y;
        posed[vertex * 3 + 2] = point.z;
        read[vertex] = 1;
      }
      positions.push(
        posed[vertex * 3]!,
        posed[vertex * 3 + 1]!,
        posed[vertex * 3 + 2]!,
      );
    };
  }
  // Allow room for map entries before preferring them to packed dense buffers.
  if (!Number.isSafeInteger(count) || count <= 16 * corners)
    return prepareDense();

  const offsets: Map<number, number> = new Map();
  let appendDense: ((vertex: number) => void) | undefined;
  return (vertex: number): void => {
    if (appendDense !== undefined) {
      appendDense(vertex);
      return;
    }
    // Preserve typed-array reads for invalid indices, including a fractional
    // index whose coordinate offset can still reach a previously posed value.
    if (!Number.isInteger(vertex) || vertex < 0 || vertex >= count) {
      appendDense = prepareDense(offsets);
      offsets.clear();
      appendDense(vertex);
      return;
    }
    const offset: number | undefined = offsets.get(vertex);
    if (offset !== undefined) {
      positions.push(
        positions[offset]!,
        positions[offset + 1]!,
        positions[offset + 2]!,
      );
      return;
    }
    object.getVertexPosition(vertex, point).applyMatrix4(object.matrixWorld);
    offsets.set(vertex, positions.length);
    positions.push(+point.x, +point.y, +point.z);
  };
}
