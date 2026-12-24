import type {
  IAutoMovieFrameReference,
  IAutoMovieStagingInterval,
} from "@automovie/interface";

import type { IAutoMovieMotionWay } from "../../primitives/act/IAutoMovieMotionWay";
import type { StatementDraft } from "./StatementDraft";
import { stated } from "./stated";

/** The way of a frame through places in another one. */
export function led(
  id: string,
  interval: IAutoMovieStagingInterval,
  frame: IAutoMovieFrameReference,
  carrier: IAutoMovieFrameReference,
  { points, attitude, pace, round }: IAutoMovieMotionWay,
): StatementDraft {
  return {
    type: "path",
    id,
    during: interval,
    course: stated({
      type: "points" as const,
      frame,
      in: carrier,
      points,
      attitude,
      round,
    }),
    pace,
  };
}
