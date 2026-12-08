import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import type { IClimbStairsPrintsEntry } from "../IClimbStairsPrintsEntry";
import type { IClimbStairsPlantsFlight } from "./IClimbStairsPlantsFlight";

/**
 * One foot's plant windows.
 */
export function footPlants(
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
