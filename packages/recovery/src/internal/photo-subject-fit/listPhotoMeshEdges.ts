import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";

interface IEdge {
  readonly from: number;
  readonly to: number;

  /** The triangles at the edge. */
  readonly faces: number[];
}

/** Edges by index array, which a model keeps while its topology is the same. */
const KNOWN: WeakMap<object, readonly IEdge[]> = new WeakMap();

/** List every edge of a triangle mesh with the triangles beside it. */
export function listPhotoMeshEdges(
  indices: ArrayLike<number>,
): readonly IEdge[] {
  const known: readonly IEdge[] | undefined = KNOWN.get(indices);
  if (known) return known;
  const edges: Map<number, IEdge> = new Map();
  for (let face: number = 0; 3 * face + 2 < indices.length; face++)
    for (let k: number = 0; k < 3; k++) {
      const a: number = indices[3 * face + k]!;
      const b: number = indices[3 * face + ((k + 1) % 3)]!;
      const key: number = keyRecoveryMeshEdge(a, b);
      const edge: IEdge | undefined = edges.get(key);
      if (edge) edge.faces.push(face);
      else edges.set(key, { from: a, to: b, faces: [face] });
    }
  const list: readonly IEdge[] = [...edges.values()];
  KNOWN.set(indices, list);
  return list;
}
