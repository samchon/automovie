import type { IAutoMovieCompilerUndecided } from "@automovie/interface";

/** Result of a collision-free line-search step-size filter across candidate pairs. */
export interface ICollisionFreeStepSizeResult {
  /** Certified step limit in `[0, 1]`, zero when no positive advance is proven. */
  readonly alphaMax: number;
  /** Aggregate status across all candidate pairs. */
  readonly status: "clear" | "hit" | "undecided";
  /** Index of the first pair at the earliest known impact, even if another pair is unresolved. */
  readonly hitIndex?: number;
  /** First witness that could not certify the requested prefix. */
  readonly undecided?: IAutoMovieCompilerUndecided;
}
