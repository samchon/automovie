import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IClimbStairsPrintsEntry } from "./IClimbStairsPrintsEntry";
import type { IClimbStairsRockerFoot } from "./IClimbStairsRockerFoot";
import type { IClimbStairsToesFrame } from "./IClimbStairsToesFrame";

/**
 * What the toes' trajectory reads of the climb.
 */
export interface IClimbStairsToesScope {
  /**
   * The climb's length, seconds.
   */
  end: number;

  /**
   * Each foot's prints in order, with the step that brings it.
   */
  prints: Readonly<
    Record<AutoMovieHumanSide, readonly IClimbStairsPrintsEntry[]>
  >;

  /**
   * The standing frame's hips and scheduled feet at a knot second.
   */
  frameAt: (t: number) => IClimbStairsToesFrame;

  /**
   * The right foot's share of the weight at a second.
   */
  rightLoad: (t: number) => number;

  /**
   * Each foot's stair rockers.
   */
  rockers: Record<AutoMovieHumanSide, IClimbStairsRockerFoot>;
}
