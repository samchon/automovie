import type { ICrossedEdge } from "./ICrossedEdge";

/** Where two surfaces go through each other. */
export interface ICrossedSurfaces {
  /** The crossed edges of the first and of the second one. */
  readonly edges: readonly [ReadonlyMap<number, ICrossedEdge>, ReadonlyMap<number, ICrossedEdge>];

  /** Metres of the line along which they cross. */
  readonly line: number;
}
