import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import {
  readHumanPerformancePerson,
} from "../human-performance-reading/readHumanPerformancePerson";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanSimulationReading } from "../simulation-playback/IHumanSimulationReading";
import { prepareHumanPlaybackBoneDemand } from "./prepareHumanPlaybackBoneDemand";

/** Bind demand readers to a declared performer; refuse an unknown subject now. */
export function prepareHumanDisplayedPerformer(
  state: IHumanPerformanceState,
  windows: readonly IHumanSimulationReading[],
  subject: string,
): IAutoMovieMotionHumanPerformance.IDisplayedPerformer {
  const person: IAutoMovieMotionHumanSegment.IPerson =
    readHumanPerformancePerson(state, subject);
  return {
    body: person.performer.body,
    prepareBones: prepareHumanPlaybackBoneDemand(state, person, windows),
  };
}
