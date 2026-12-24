import type { IAutoMovieDirection, IAutoMovieInstantReference, IAutoMovieStagingGoal, IAutoMovieStagingNumber } from "@automovie/interface";

import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import { OPEN_TURNS } from "./OPEN_TURNS";
import { stated } from "./stated";

/**
 * The wish for the place and the facing of a frame at a moment, open where none is stated.
 *
 * @param from When the frame sets out for it. Absent, another wish for the same joints or the
 *   overlap with the target before says it.
 */
export function settled(
  id: string,
  moment: IAutoMovieInstantReference,
  { frame, in: carrier, place, facing, spread }: IAutoMovieMotionPlacing,
  from?: IAutoMovieInstantReference,
): Omit<IAutoMovieStagingGoal, "location"> {
  const wanted = (value: IAutoMovieStagingNumber | undefined): IAutoMovieDirection => (value === undefined ? { type: "open" } : { type: "held", value });
  return stated({
    type: "goal" as const, id, when: { type: "moment" as const, at: moment }, approach: from === undefined ? undefined : { from },
    aim: {
      type: "frame" as const, in: carrier, frame, tolerance: spread,
      hold: { x: wanted(place?.x), y: wanted(place?.y), z: wanted(place?.z), ...OPEN_TURNS, turnY: wanted(facing) },
    },
  });
}
