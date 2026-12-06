import type {
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** The first writer, with fixed prop tracks selected before a live read. */
function prepareBegin(
  self: IHumanPerformanceState,
  owner: IAutoMovieMotionHumanProp,
  articulation: string,
): () => number {
  if (
    (owner.tracks ?? []).some(
      (track: IAutoMovieMotionHumanProp.ITrack): boolean =>
        track.articulation === articulation,
    )
  )
    return (): number => -Infinity;
  return (): number => {
    let first: number = Infinity;
    for (const person of self.people)
      for (const segment of [...person.segments, ...person.overlays])
        for (const drive of segment.motion.drives)
          if (
            drive.prop === owner.subject &&
            drive.articulation === articulation
          )
            first = Math.min(first, segment.offset + drive.travel.times[0]!);
    return first;
  };
}

export { prepareBegin as prepareBeginHumanTether };
