/**
 * Which observations share each block of unknowns in a fit over several
 * subjects, frames and views.
 */
export interface IRecoveryPhotoSharingSpec {
  /** Number of subjects, at least 1. */
  readonly persons: number;
  /** Number of frames, at least 1. */
  readonly frames: number;
  /** Number of views, at least 1. */
  readonly views: number;
  /**
   * For each kind of unknown the number of its blocks over subjects, frames and
   * views. An axis has 1, where one block serves all, or the full count, where
   * each has its own.
   *
   * A shape that never changes is `[persons, 1, 1]`, and `[1, 1, 1]` if twins
   * share it. A growing child is `[persons, frames, 1]`. A pose is
   * `[persons, frames, 1]`. Fixed cameras are `[1, 1, views]`, moving ones
   * `[1, frames, views]`, and one lens for all is `[1, 1, 1]`.
   */
  readonly blocks: Readonly<Record<string, readonly [number, number, number]>>;
}
