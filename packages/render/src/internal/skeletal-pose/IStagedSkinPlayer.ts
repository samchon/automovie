import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/** Draws the skins of a body from keys that are solved before the motion plays. */
export interface IStagedSkinPlayer {
  /**
   * Draw the skins at a second. No surface is solved for one of the prepared interval
   * once `ready` has resolved for it. Any other second is solved in the frame.
   *
   * @param bones The placed links of the model at that second.
   * @param side The side that is read where a value jumps. Absent, the right one.
   */
  readonly draw: (
    bones: readonly IAutoMovieResolvedBone[],
    second: number,
    side?: AutoMovieCompilerSide,
  ) => void;

  /** Resolves once every key is solved, or once it is stopped. Rejects when a pose cannot be solved. */
  readonly done: Promise<void>;

  /** Wait until the keys reach from the begin through a second. Rejects as `done` does. */
  readonly ready: (second: number) => Promise<void>;

  /** Wait for the keys no longer. */
  readonly stop: () => void;
}
