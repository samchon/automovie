import type {
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import {
  prepareMissingHumanPerformanceRead,
} from "../human-performance-reading/prepareMissingHumanPerformanceRead";
import type { IHumanSimulationReading } from "../simulation-playback/IHumanSimulationReading";
import {
  findHumanPerson,
} from "../action-placement";
import { prepareHumanPlaybackBoneDemand } from "./prepareHumanPlaybackBoneDemand";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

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
    : prepareHumanPlaybackBoneDemand(person, windows)();
}
