import type {
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGoal,
  IAutoMovieStagingInterval,
  IAutoMovieStagingTolerance,
} from "@automovie/interface";

import { OPEN_TURNS } from "./OPEN_TURNS";
import { stated } from "./stated";
import { windowOf } from "./windowOf";

/** The wish that a frame is at another one. Its attitude is open where `hold` states none. */
export function placed(
  id: string,
  when: IAutoMovieInstantReference | IAutoMovieStagingInterval,
  frame: IAutoMovieFrameReference,
  target: IAutoMovieFrameReference,
  hold?: IAutoMovieDirections,
  tolerance?: IAutoMovieStagingTolerance,
): Omit<IAutoMovieStagingGoal, "location"> {
  return {
    type: "goal",
    id,
    when: windowOf(when),
    aim: stated({
      type: "frame" as const,
      in: target,
      frame,
      hold: { ...OPEN_TURNS, ...hold },
      tolerance,
    }),
  };
}
