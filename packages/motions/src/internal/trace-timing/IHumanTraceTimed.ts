import type {
  IAutoMovieMotionHumanDefault,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanTracePathSpan } from "./IHumanTracePathSpan";
import type { IHumanTracePathTimed } from "./IHumanTracePathTimed";
import type { IHumanTraceSize } from "../trace-placement/IHumanTraceSize";

/**
 * A path laid out and timed over a window: its points in the frame, the
 * pivot a pass's size scales about, the action clock, the pass's
 * size, the defaults it read, and the point in the frame at a second of the
 * window.
 */
export type IHumanTraceTimed = IHumanTraceTimedBase &
  (IHumanTraceOptimalClock | IHumanTraceBeatClock);

interface IHumanTraceTimedBase {
  points: readonly IAutoMovieVector3[];
  pivot: IAutoMovieVector3;
  size: IHumanTraceSize;
  uses: readonly IAutoMovieMotionHumanDefault.IUse[];
  local: (t: number) => IAutoMovieVector3;
}

interface IHumanTraceOptimalClock {
  timed: IHumanTracePathTimed;
  beats?: undefined;
}

interface IHumanTraceBeatClock {
  beats: {
    times: readonly number[];
    stops: readonly number[];
    surfaces: readonly IHumanTracePathSpan[];
  };
}
