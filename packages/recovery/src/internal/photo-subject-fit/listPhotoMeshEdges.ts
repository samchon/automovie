import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";

import type { IPhotoMeshEdge } from "./IPhotoMeshEdge";

/** List every edge of a triangle mesh with the triangles beside it. */
export function listPhotoMeshEdges(
  indices: ArrayLike<number>,
): readonly IPhotoMeshEdge[] {
  const edges: Map<number, { from: number; to: number; faces: number[] }> = new Map();
  for (let face: number = 0; 3 * face + 2 < indices.length; face++)
    for (let k: number = 0; k < 3; k++) {
      const a: number = indices[3 * face + k]!;
      const b: number = indices[3 * face + ((k + 1) % 3)]!;
      const key: number = keyRecoveryMeshEdge(a, b);
      const edge: { faces: number[] } | undefined = edges.get(key);
      if (edge) edge.faces.push(face);
      else edges.set(key, { from: a, to: b, faces: [face] });
    }
  return [...edges.values()];
}
