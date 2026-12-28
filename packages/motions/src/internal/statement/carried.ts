import type { IAutoMovieStagingInterval } from "@automovie/interface";

import type { IAutoMovieMotionCarrier } from "../../primitives/act/IAutoMovieMotionCarrier";
import type { StatementDraft } from "./StatementDraft";

/** The course that moves the frame bearing a body. */
export function carried(
  carrier: IAutoMovieMotionCarrier,
  interval: IAutoMovieStagingInterval,
): StatementDraft {
  return { type: "path", id: "carries", during: interval, ...carrier };
}
