import type { IAutoMovieMotionHumanPreparedTrack } from "@automovie/interface";

import type { IHumanInputSpeed } from "../action-preparation/IHumanInputSpeed";
import type { IHumanTravel } from "./IHumanTravel";
import type { IHumanTravelSpan } from "./IHumanTravelSpan";
import { prepareTravelHumanRoot } from "./prepareTravelHumanRoot";

/**
 * The root's travel over a span.
 */
export function prepareTravelHumanBoneRooted(
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  speeds: readonly IHumanInputSpeed[],
): (span: IHumanTravelSpan) => IHumanTravel {
  const root: (start: number, end: number) => IHumanTravel =
    prepareTravelHumanRoot(tracks, speeds);
  return (span: IHumanTravelSpan): IHumanTravel => root(span.start, span.end);
}
