import type { IElimination } from "./IElimination";

/** An order of elimination with all that it depends on beside the sizes, which it holds itself. */
export interface ILooseLayout {
  /** Whether each node is a condition and no place. */
  readonly conditions: readonly boolean[];

  /** Each two nodes that share a block, once and in rising order: the smaller one times the count of all nodes plus the greater one. */
  readonly joints: Float64Array;

  /** The cache alone owns the joint key. Spans can still share the elimination after eviction. */
  readonly releaseKey?: () => void;

  readonly elimination: IElimination;
}
