import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import type { IClimbStairsPrintsEntry } from "./IClimbStairsPrintsEntry";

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

/**
 * One foot's plant windows.
 */
function footPlants(
  part: IAutoMovieMotionHumanContactWindow["part"],
  prints: readonly IClimbStairsPrintsEntry[],
  duration: number,
  flight: IClimbStairsPlantsFlight,
): IAutoMovieMotionHumanContactWindow[] {
  return prints.map(
    (
      { print, move }: IClimbStairsPrintsEntry,
      i: number,
    ): IAutoMovieMotionHumanContactWindow => {
      const leaving: number | undefined = prints[i + 1]?.move?.start;
      return {
        part,
        kind: "plant",
        start: move === undefined ? 0 : move.end / duration,
        end: leaving === undefined ? 1 : leaving / duration,
        support:
          print.level === 0
            ? { kind: "ground" }
            : flight.on === undefined
              ? {
                  kind: "ground",
                  height: flight.floor + flight.sign * print.level * flight.riser,
                }
              : { kind: "prop", subject: flight.on },
      };
    },
  );
}

/**
 * The flight's heights and owner.
 */
interface IClimbStairsPlantsFlight {
  /**
   * The flight's floor height, world metres.
   */
  floor: number;

  /**
   * One riser, metres.
   */
  riser: number;

  /**
   * 1 climbing up, -1 down.
   */
  sign: number;

  /**
   * The prop the flight belongs to; none on a fixed flight.
   */
  on?: string;
}
