import type { ILooseMesh } from "./ILooseMesh";

/** A mesh that was divided or parted, and where everything in it comes from. */
export interface IMeshChange {
  /** The mesh afterwards. */
  readonly mesh: ILooseMesh;

  /** Three points of the mesh before for each point. */
  readonly points: Uint32Array;

  /** Their weights, together 1. */
  readonly weights: Float64Array;

  /** Cell of the mesh before from which each cell comes. */
  readonly cells: Uint32Array;

  /** Points that were one before and lie on two sides of a cut now. */
  readonly copies: readonly (readonly [number, number])[];
}
