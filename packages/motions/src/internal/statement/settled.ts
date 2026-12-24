import type { IAutoMovieDirection, IAutoMovieInstantReference, IAutoMovieStagingGoal, IAutoMovieStagingNumber } from "@automovie/interface";

import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import { OPEN_TURNS } from "./OPEN_TURNS";

/** The wish for the place and the facing of a frame at a moment, open where none is stated. */
export function settled(id: string, moment: IAutoMovieInstantReference, { frame, in: carrier, place, facing, spread }: IAutoMovieMotionPlacing): Omit<IAutoMovieStagingGoal, "location"> {
  const wanted = (value: IAutoMovieStagingNumber | undefined): IAutoMovieDirection => (value === undefined ? { type: "open" } : { type: "held", value });
  return {
    type: "goal", id, when: { type: "moment", at: moment },
    aim: {
      type: "frame", in: carrier, frame, tolerance: spread,
      hold: { x: wanted(place?.x), y: wanted(place?.y), z: wanted(place?.z), ...OPEN_TURNS, turnY: wanted(facing) },
    },
  };
}
