import type { IAutoMovieVector3 } from "@automovie/interface";

/** A number of a drawn model that the channels of its rig add to. */
export interface IDrivenNumber {
  /** What it is while every channel is 0. */
  readonly rest: number;

  /**
   * Draw it.
   *
   * @param gravity Free fall in world axes, metres per second squared, the standard one along
   *   -Y by default. Only what a vessel holds or pours reads it.
   */
  readonly write: (value: number, gravity?: IAutoMovieVector3) => void;
}
