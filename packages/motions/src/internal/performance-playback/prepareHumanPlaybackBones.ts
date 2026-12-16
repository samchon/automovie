import type {
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import {
  findHumanPerson,
} from "../action-placement";
import {
  prepareMissingHumanPerformanceRead,
} from "../human-performance-reading/prepareMissingHumanPerformanceRead";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanSimulationReading } from "../simulation-playback/IHumanSimulationReading";
import { prepareHumanPlaybackBoneDemand } from "./prepareHumanPlaybackBoneDemand";

/** Defer a missing subject's refusal until its bones are sampled. */
export function prepareHumanPlaybackBones(
  state: IHumanPerformanceState,
  windows: readonly IHumanSimulationReading[],
  subject: string,
): (t: number) => IAutoMovieResolvedBones {
  const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
    findHumanPerson(state, subject);
  return person === undefined
    ? prepareMissingHumanPerformanceRead(state, subject)
    : prepareHumanPlaybackBoneDemand(state, person, windows)();
}
