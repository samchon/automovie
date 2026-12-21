import type { IAutoMovieCompilerUndecided } from "@automovie/interface";

/** Result of a collision-free line-search step-size filter across candidate pairs. */
export interface ICollisionFreeStepSizeResult {
  /** Certified largest collision-free step fraction in `[0, 1]`. */
  readonly alphaMax: number;
  /** Aggregate status across all candidate pairs. */
  readonly status: "clear" | "hit" | "undecided";
  /** Index of the candidate pair that produced the earliest impact, when `status === "hit"`. */
  readonly hitIndex?: number;
  /** Witness when a candidate pair could not certify `[0, alphaMax]`. */
  readonly undecided?: IAutoMovieCompilerUndecided;
}
