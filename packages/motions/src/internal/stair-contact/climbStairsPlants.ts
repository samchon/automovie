import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import type { IClimbStairsPrintsEntry } from "./IClimbStairsPrintsEntry";
import type { IClimbStairsPlantsFlight } from "./climb-stairs-plants/IClimbStairsPlantsFlight";
import { footPlants } from "./climb-stairs-plants/footPlants";

/**
 * A stair climb's plant windows: each foot bears between its swings, from the
 * tread contact that brings it to a print to the next toe-off that leaves it,
 * on the floor at level 0 and on the flight above it, a flight on a named prop
 * bearing on that prop.
 * Parameter prints: Each foot's prints in order, with the step that brings it.
 * Parameter duration: The climb's length, seconds.
 * Parameter flight: The flight's floor height, its riser, its direction's sign and
 * the prop it belongs to.
 * Returns: The plant windows, as shares of the climb.
 */
export function climbStairsPlants(
  prints: Readonly<
    Record<AutoMovieHumanSide, readonly IClimbStairsPrintsEntry[]>
  >,
  duration: number,
  flight: IClimbStairsPlantsFlight,
): IAutoMovieMotionHumanContactWindow[] {
  return [
    ...footPlants("leftFoot", prints.left, duration, flight),
    ...footPlants("rightFoot", prints.right, duration, flight),
  ];
}
