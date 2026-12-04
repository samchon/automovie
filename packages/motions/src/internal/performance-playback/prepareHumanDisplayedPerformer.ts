import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import {
  readHumanPerformancePerson,
} from "../human-performance-reading/readHumanPerformancePerson";
import type { IHumanSimulationReading } from "../simulation-playback/IHumanSimulationReading";
import { prepareHumanPlaybackBoneDemand } from "./prepareHumanPlaybackBoneDemand";

/** Bind demand readers to a declared performer; refuse an unknown subject now. */
export function prepareHumanDisplayedPerformer(
  state: IAutoMovieMotionHumanPerformanceState,
  windows: readonly IHumanSimulationReading[],
  subject: string,
): IAutoMovieMotionHumanPerformance.IDisplayedPerformer {
  const person: IAutoMovieMotionHumanSegment.IPerson =
    readHumanPerformancePerson(state, subject);
  return {
    body: person.performer.body,
    prepareBones: prepareHumanPlaybackBoneDemand(person, windows),
  };
}
