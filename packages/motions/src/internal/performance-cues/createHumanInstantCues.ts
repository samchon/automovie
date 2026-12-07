import type {
  IAutoMovieMotionHumanCue,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { sortIndexedHumanCues } from "./sortIndexedHumanCues";

/** Read and optionally filter published instants, preserving their order at equal times. */
export function createHumanInstantCues(
  source: IAutoMovieMotionHumanCue.IInstants,
  names?: readonly string[],
): IAutoMovieScheduleCue[] {
  return sortIndexedHumanCues(
    source.instants
      .filter(
        (i: IAutoMovieMotionHumanCue.IInstantsInstant): boolean =>
          names === undefined || names.includes(i.label),
      )
      .map((i: IAutoMovieMotionHumanCue.IInstantsInstant, order: number) => ({
        cue: { name: i.label, time: i.time },
        order,
      })),
  );
}
