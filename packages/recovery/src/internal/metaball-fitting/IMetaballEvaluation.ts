import type { IMetaballDistance } from "./IMetaballDistance";

/** Distances of a field to every sample, and what they cost. */
export interface IMetaballEvaluation {
  /** Half the sum of the squared residuals, one tolerance being one unit. */
  cost: number;

  /** One distance for each sample. */
  distances: IMetaballDistance[];
}
