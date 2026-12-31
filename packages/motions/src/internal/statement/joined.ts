import type {
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingInterval,
  IAutoMovieStagingRelation,
} from "@automovie/interface";

import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import { approached } from "./approached";
import { stated } from "./stated";

/** Two frames that stay together for a time, with whatever else is stated about it. */
export function joined(
  id: string,
  interval: IAutoMovieStagingInterval,
  a: IAutoMovieFrameReference,
  b: IAutoMovieFrameReference,
  { hold, begin, end, lead, load, friction, tolerance, closes, cord, except }: Omit<IAutoMovieMotionJoin, "a" | "b"> = {},
  meet: "frames" | "surfaces" = "frames",
  from?: IAutoMovieInstantReference,
): Omit<IAutoMovieStagingRelation, "location"> {
  return stated({
    type: "relation" as const,
    id,
    during: interval,
    a,
    b,
    meet,
    hold,
    begin: from === undefined ? begin : approached(begin, from),
    end,
    lead,
    load,
    friction,
    tolerance,
    closes,
    cord,
    except,
  });
}
