import type {
  IAutoMovieFrameReference,
  IAutoMovieStagingInterval,
  IAutoMovieStagingRelation,
} from "@automovie/interface";

import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import { stated } from "./stated";

/** Two frames that stay together for a time, with whatever else is stated about it. */
export function joined(
  id: string,
  interval: IAutoMovieStagingInterval,
  a: IAutoMovieFrameReference,
  b: IAutoMovieFrameReference,
  { hold, begin, end, lead, load, stiffness, friction, tolerance, closes, cord }: Omit<IAutoMovieMotionJoin, "a" | "b"> = {},
  meet: "frames" | "surfaces" = "frames",
): Omit<IAutoMovieStagingRelation, "location"> {
  return stated({
    type: "relation" as const,
    id,
    during: interval,
    a,
    b,
    meet,
    hold,
    begin,
    end,
    lead,
    load,
    stiffness,
    friction,
    tolerance,
    closes,
    cord,
  });
}
