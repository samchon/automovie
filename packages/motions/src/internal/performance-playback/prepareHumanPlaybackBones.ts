import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { HumanPerformanceRead } from "../../perform/internal/HumanPerformanceRead";
import type { HumanPerformanceSimulation } from "../../perform/internal/HumanPerformanceSimulation";
import {
  findHumanPerson,
} from "../action-placement";
import { prepareHumanPlaybackBoneDemand } from "./prepareHumanPlaybackBoneDemand";

/** Defer a missing subject's refusal until its bones are sampled. */
export function prepareHumanPlaybackBones(
  state: IAutoMovieMotionHumanPerformanceState,
  windows: readonly HumanPerformanceSimulation.IReading[],
  subject: string,
): (t: number) => IAutoMovieResolvedBones {
  const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
    findHumanPerson(state, subject);
  return person === undefined
    ? HumanPerformanceRead.prepareMissing(state, subject)
    : prepareHumanPlaybackBoneDemand(person, windows)();
}
