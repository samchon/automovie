import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import type { IClimbStairsPrintsEntry } from "./IClimbStairsPrintsEntry";
import type { IClimbStairsRockerFoot } from "./IClimbStairsRockerFoot";
import { prepareFoot } from "./prepare-climb-stairs-rocker/prepareFoot";

/**
 * Bind rigid stair rocker geometry to each material footprint.
 * Parameter body: The unchanged occupant and its sole sockets.
 * Parameter prints: Each foot's fixed placements at tread contacts.
 * Returns: Each foot's rockers, on its prints and at a swinging placement.
 */
export function prepareClimbStairsRocker(
  body: IAutoMovieMotionHumanBody,
  prints: Readonly<
    Record<AutoMovieHumanSide, readonly IClimbStairsPrintsEntry[]>
  >,
): Record<AutoMovieHumanSide, IClimbStairsRockerFoot> {
  return {
    left: prepareFoot(body, "left", prints.left),
    right: prepareFoot(body, "right", prints.right),
  };
}
