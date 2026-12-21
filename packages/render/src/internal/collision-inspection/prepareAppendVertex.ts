import * as THREE from "three";

import { hasStockPositions } from "../camera-inspection/hasStockPositions";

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
  world: THREE.Matrix4 = object.matrixWorld,
): (vertex: number) => void {
  const positionAttr = object.geometry.attributes.position;
  const directPositions: ArrayLike<number> | undefined =
    Object.getOwnPropertyDescriptor(object, "geometry")?.get === undefined &&
    hasStockPositions(object) &&
    positionAttr instanceof THREE.BufferAttribute &&
    !positionAttr.normalized &&
    positionAttr.itemSize === 3
      ? positionAttr.array
      : undefined;
  const e: readonly number[] = world.elements;

  function placeVertex(vertex: number): void {
    if (directPositions !== undefined && vertex >= 0 && vertex < count) {
      const o: number = vertex * 3;
      const x: number = directPositions[o]!;
      const y: number = directPositions[o + 1]!;
      const z: number = directPositions[o + 2]!;
      const w: number = 1 / (e[3]! * x + e[7]! * y + e[11]! * z + e[15]!);
      point.x = (e[0]! * x + e[4]! * y + e[8]! * z + e[12]!) * w;
      point.y = (e[1]! * x + e[5]! * y + e[9]! * z + e[13]!) * w;
      point.z = (e[2]! * x + e[6]! * y + e[10]! * z + e[14]!) * w;
      return;
    }
    object.getVertexPosition(vertex, point).applyMatrix4(world);
  }

  function prepareDense(
    previous?: ReadonlyMap<number, number>,
  ): (vertex: number) => void {
    const posed: Float64Array = new Float64Array(count * 3);
    const read: Uint8Array = new Uint8Array(count);
    if (previous !== undefined)
      for (const [vertex, offset] of previous) {
        const v3: number = vertex * 3;
        posed[v3] = positions[offset]!;
        posed[v3 + 1] = positions[offset + 1]!;
        posed[v3 + 2] = positions[offset + 2]!;
        read[vertex] = 1;
      }
    return (vertex: number): void => {
      const v3: number = vertex * 3;
      if (read[vertex] === 0) {
        placeVertex(vertex);
        posed[v3] = point.x;
        posed[v3 + 1] = point.y;
        posed[v3 + 2] = point.z;
        read[vertex] = 1;
      }
      positions.push(posed[v3]!, posed[v3 + 1]!, posed[v3 + 2]!);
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
    placeVertex(vertex);
    offsets.set(vertex, positions.length);
    positions.push(+point.x, +point.y, +point.z);
  };
}
