import type { IHumanTraceBeatClock } from "./i-human-trace-timed/IHumanTraceBeatClock";
import type { IHumanTraceOptimalClock } from "./i-human-trace-timed/IHumanTraceOptimalClock";
import type { IHumanTraceTimedBase } from "./i-human-trace-timed/IHumanTraceTimedBase";

/**
 * A path laid out and timed over a window: its points in the frame, the
 * pivot a pass's size scales about, the action clock, the pass's
 * size, the defaults it read, and the point in the frame at a second of the
 * window.
 */
export type IHumanTraceTimed = IHumanTraceTimedBase &
  (IHumanTraceOptimalClock | IHumanTraceBeatClock);
