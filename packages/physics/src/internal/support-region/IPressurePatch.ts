import type { IAutoMovieVector3 } from "@automovie/interface";

/** A flat patch that only presses, with what it can press at most. */
export interface IPressurePatch {
  /** World positions of its corners, metres. All patches of a question lie in one plane. */
  readonly corners: readonly IAutoMovieVector3[];

  /** Greatest total force along the normal, newtons. `Infinity` without a limit. */
  readonly most: number;
}
