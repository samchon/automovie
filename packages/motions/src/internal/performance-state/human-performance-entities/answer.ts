import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPerformanceState } from "../IHumanPerformanceState";
import type { IGiven } from "./IGiven";
import { cued } from "./cued";
import { given } from "./given";
import { plan } from "./plan";
import { sameTrack } from "./sameTrack";
import { track } from "./track";

/**
 * The people placed again against the entities planned again on the cues given
 * them; the cues must then be the same.
 */
export function answer(
  input: IAutoMovieMotionHumanPerformance.IInput,
  place: (
    entities: readonly IAutoMovieMotionHumanPerformanceState.IPlannedEntity[],
  ) => IHumanPerformanceState,
  entities: readonly IAutoMovieMotionHumanPerformanceState.IPlannedEntity[],
  ahead: readonly number[],
  cues: readonly IGiven[],
  tracks: ReturnType<typeof track>,
): IHumanPerformanceState {
  plan(entities, ahead, tracks, []);
  const state: IHumanPerformanceState = place(entities);
  const subjects: readonly string[] = cued(cues);
  const again: readonly IGiven[] = given(input, state);
  const againTracks: ReturnType<typeof track> = track(again);
  const againSubjects: readonly string[] = cued(again);
  if (
    againSubjects.length !== subjects.length ||
    subjects.some(
      (subject: string, i: number): boolean =>
        subject !== againSubjects[i] ||
        !sameTrack(againTracks.read(subject), tracks.read(subject)),
    )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "cues",
      value: [...subjects],
      reason:
        "the cues the people give change once the entities answer them, so an aid depends on its own effect",
      fix: "give the cue at a second that does not depend on the cued entity's answer",
    });
  return state;
}
