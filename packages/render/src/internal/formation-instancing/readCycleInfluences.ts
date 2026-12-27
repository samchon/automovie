import type * as THREE from "three";

/**
 * Read the rows of a baked cycle that carry each vertex of a flattened geometry.
 *
 * @returns What visits the rows of one vertex with their shares, or `null` where the
 *   geometry names none.
 */
export function readCycleInfluences(
  geometry: THREE.BufferGeometry,
): ((vertex: number, visit: (row: number, share: number) => void) => void) | null {
  const { automovieRows: rows, automovieShares: shares }: THREE.NormalBufferAttributes =
    geometry.attributes;
  if (rows === undefined || shares === undefined) return null;
  return (vertex, visit): void => {
    for (let i: number = 0; i < 4; ++i) {
      const share: number = shares.getComponent(vertex, i);
      if (share > 0) visit(rows.getComponent(vertex, i), share);
    }
  };
}
