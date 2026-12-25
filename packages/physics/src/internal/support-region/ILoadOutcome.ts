import type { IAutoMovieVector3 } from "@automovie/interface";

/** Where a search over contact loads ended. */
export interface ILoadOutcome {
  /** The goal at the loads, without a meaning where it has no end. */
  readonly value: number;

  /** Whether the goal grows without an end. */
  readonly open: boolean;

  /**
   * Place of the total force from the mean of the contacts, metres, or the
   * change of place without an end.
   */
  readonly x: number;
  readonly z: number;

  /** Sum of the forces, as a share of the demanded vertical one. */
  readonly held: number;

  /**
   * What a unit of any further contact force may add to the goal at most. No
   * loads whose forces sum to `s` pass the value by more than `s` times this.
   */
  readonly excess: number;

  /**
   * The plane of the goal. A force `f` at the arm `r` of its contact adds
   * `dot(moment, cross(r, f)) - dot(force, f)`, at most the excess.
   */
  readonly moment: IAutoMovieVector3;
  readonly force: IAutoMovieVector3;
}
