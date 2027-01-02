import type {
  IAutoMovieDirection,
  IAutoMovieInstantReference,
  IAutoMovieStagingGoal,
  IAutoMovieStagingInterval,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import { shifted } from "./shifted";
import { windowOf } from "./windowOf";

/**
 * The wish for the place and the attitude of a frame at a moment or over a time, open where none
 * is stated.
 *
 * @param from When the frame sets out for it. Absent, another wish for the same joints or the
 *   overlap with the target before says it.
 */
export function settled(
  id: string,
  when: IAutoMovieInstantReference | IAutoMovieStagingInterval,
  { frame, in: carrier, place, facing, leans, tips, spread }: IAutoMovieMotionPlacing,
  from?: IAutoMovieInstantReference,
  omitAtArrival?: true,
): Omit<IAutoMovieStagingGoal, "location"> {
  const wanted = (
    value: IAutoMovieStagingNumber | undefined,
  ): IAutoMovieDirection => (value === undefined
    ? { type: "open" }
    : { type: "held", value });
  return {
    type: "goal",
    id,
    when: windowOf(when),
    ...(from === undefined ? {} : {
      approach: omitAtArrival === undefined ? { from } : { from, omitAtArrival },
    }),
    aim: {
      type: "frame",
      // Translate the reference axes without closing any free component of the wish.
      in: place?.along === undefined ? carrier : shifted(carrier, { along: place.along }),
      frame,
      tolerance: spread,
      hold: {
        x: wanted(place?.x),
        y: wanted(place?.y),
        z: wanted(place?.z),
        turnX: wanted(leans),
        turnY: wanted(facing),
        turnZ: wanted(tips),
      },
    },
  };
}
