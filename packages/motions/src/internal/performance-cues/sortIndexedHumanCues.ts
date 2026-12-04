import type { IAutoMovieScheduleCue } from "@automovie/interface";

import type { IIndexedHumanCue } from "./IIndexedHumanCue";

/** Sort collected cues by time, breaking ties with their original order. */
export function sortIndexedHumanCues(
  track: IIndexedHumanCue[],
): IAutoMovieScheduleCue[] {
  return track
    .sort((a, b) => a.cue.time - b.cue.time || a.order - b.order)
    .map((each) => each.cue);
}
