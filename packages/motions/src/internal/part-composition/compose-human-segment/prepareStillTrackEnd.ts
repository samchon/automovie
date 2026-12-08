import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";

import { isPosture } from "./isPosture";

/**
 * A still declaration belongs to one posture, so it can represent the body
 * only while that posture and its goal closure own every write. Prop tracks
 * write no pose. The film tracks supply the half-open writer windows used by
 * the evaluator, including extension at the action's end.
 */
export function prepareStillTrackEnd(
  motion: Pick<IAutoMovieMotionHumanPrepared, "tracks" | "inputs">,
  start: number,
  end: number,
): number {
  const posture: IAutoMovieMotionHumanPreparedPosture | undefined =
    motion.tracks.find(isPosture);
  if (
    posture === undefined ||
    motion.inputs.length !== 0 ||
    (posture.follows?.length ?? 0) !== 0 ||
    posture.placed !== undefined ||
    posture.preparePlaced !== undefined
  )
    return start;
  for (const track of motion.tracks) {
    if (track.type === "prop") continue;
    if (
      (track !== posture &&
        !(track.type === "goals" && track.slot === posture.slot)) ||
      track.start > start ||
      track.weight !== undefined ||
      track.mask !== undefined
    )
      return start;
    end = Math.min(end, track.end);
  }
  return end;
}
