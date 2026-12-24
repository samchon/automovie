import type * as THREE from "three";

/** Where two surfaces pass through one another. */
export interface ISurfaceCut {
  /** Metres of line along which their triangles cross. */
  readonly length: number;

  /** Every edge that passes through the other surface, for each of the two. */
  readonly edges: readonly [ISurfaceCut.IEdges, ISurfaceCut.IEdges];

  /** A point of the line, or null when the surfaces do not cross. */
  readonly point: THREE.Vector3 | null;
}
export namespace ISurfaceCut {
  /** Edges by the smaller and then the larger number of their vertices. */
  export type IEdges = ReadonlyMap<number, ReadonlySet<number>>;
}
