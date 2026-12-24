import type * as THREE from "three";

/** One mesh of a flow frame and where its vertices are kept. */
export interface IFlowSurface {
  /** The drawn mesh itself, by which two seconds are told to show the same. */
  readonly mesh: THREE.Mesh;

  /**
   * What the vertices of the mesh are joined to. Two seconds with the same text
   * have the same vertices under the same numbers.
   */
  readonly topology: string;

  /** Vertices of one copy. */
  readonly vertices: number;

  /** Copies of an instanced or a batched mesh; one for any other. */
  readonly copies: number;

  /**
   * The member each copy of an instanced mesh stands for, or undefined where a
   * copy keeps its number.
   */
  readonly members: readonly number[] | undefined;

  /** The number of the first copy in the picture of bodies. */
  readonly body: number;

  /** The texel of the first vertex, or -1 where they found no room. */
  readonly offset: number;
}
