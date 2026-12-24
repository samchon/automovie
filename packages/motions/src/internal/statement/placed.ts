import type {
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGoal,
  IAutoMovieStagingInterval,
} from "@automovie/interface";

import { OPEN_TURNS } from "./OPEN_TURNS";
import { windowOf } from "./windowOf";

/** The wish that a frame is at another one. Its attitude is open where `hold` states none. */
export function placed(
  id: string,
  when: IAutoMovieInstantReference | IAutoMovieStagingInterval,
  frame: IAutoMovieFrameReference,
  target: IAutoMovieFrameReference,
  hold?: IAutoMovieDirections,
): Omit<IAutoMovieStagingGoal, "location"> {
  return {
    type: "goal",
    id,
    when: windowOf(when),
    aim: { type: "frame", in: target, frame, hold: { ...OPEN_TURNS, ...hold } },
  };
}
